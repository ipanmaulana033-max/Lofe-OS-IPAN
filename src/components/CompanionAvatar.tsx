import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import type { AvatarAccessory, AvatarMood, AvatarOutfit, AvatarStyle } from '../types/lifeos';
import { MOOD_LABELS } from '../data/seedData';
import {
  COMPANION_MOOD_SPEC,
  COMPANION_SHEET_URL,
  getAssetSheetCropForMood,
} from '../utils/productivityRules';
import { getTransparentSheetCutout } from '../utils/sheetCutout';
import { Companion3D } from './Companion3D';

export interface CompanionAvatarProps {
  mood: AvatarMood;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'hero';
  outfit?: AvatarOutfit;
  accessory?: AvatarAccessory;
  showParticles?: boolean;
  animated?: boolean;
  isSpeaking?: boolean;
  preferVectorRig?: boolean;
  renderMode?: AvatarStyle;
  transparentBg?: boolean;
  onPlayVoice?: () => void;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<CompanionAvatarProps['size']>, number> = {
  xs: 40,
  sm: 64,
  md: 112,
  lg: 180,
  hero: 260,
};

function getOutfitPalette(outfit: AvatarOutfit, mood: AvatarMood) {
  const effective =
    mood === 'active' && outfit === 'casual_henley'
      ? 'sporty_active'
      : mood === 'sleepy' && outfit === 'casual_henley'
        ? 'cozy_pajamas'
        : outfit;

  switch (effective) {
    case 'graphic_tee_black':
      return { shirt: '#202026', accent: '#E2E4EC', collar: '#2E2E38', type: 'tee_black' as const };
    case 'graphic_tee_olive':
      return { shirt: '#394236', accent: '#FFA69E', collar: '#4A5546', type: 'tee_olive' as const };
    case 'sporty_active':
      return { shirt: '#83D5B7', accent: '#FFFFFF', collar: '#302D42', type: 'sporty' as const };
    case 'cozy_pajamas':
      return { shirt: '#8172E8', accent: '#FFF7EA', collar: '#FFF7EA', type: 'pajamas' as const };
    case 'pastel_cardigan':
      return { shirt: '#FFD477', accent: '#FFFFFF', collar: '#FFFFFF', type: 'cardigan' as const };
    case 'casual_henley':
    default:
      return { shirt: '#23222A', accent: '#FFFFFF', collar: '#353440', type: 'henley' as const };
  }
}

function getMoodMotionConfig(mood: AvatarMood, shouldAnimate: boolean) {
  if (!shouldAnimate) {
    return { animate: undefined, transition: undefined };
  }

  switch (mood) {
    case 'greeting':
      return {
        animate: { y: [0, -5, 0], rotate: [0, 1.5, -1, 0] },
        transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'thinking':
      return {
        animate: { y: [0, -3, 0], scale: [1, 1.02, 1] },
        transition: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'encouraging':
      return {
        animate: { y: [0, -4, 0], scale: [1, 1.025, 1] },
        transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'celebrating':
      return {
        animate: { y: [0, -7, 0], scale: [0.97, 1.045, 1] },
        transition: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'focused':
      return {
        animate: { y: [0, -2, 0] },
        transition: { duration: 4.0, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'resting':
      return {
        animate: { rotate: [-1.2, 1.2, -1.2], y: [0, -2, 0] },
        transition: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'active':
      return {
        animate: { y: [0, -6, 0], scale: [1, 1.02, 1] },
        transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'sleepy':
      return {
        animate: { y: [0, -3, 0], rotate: [-1, 1, -1] },
        transition: { duration: 5.0, repeat: Infinity, ease: 'easeInOut' as const },
      };
    case 'neutral':
    default:
      return {
        animate: { y: [0, -3.5, 0] },
        transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' as const },
      };
  }
}

export const CompanionAvatar: React.FC<CompanionAvatarProps> = ({
  mood,
  size = 'md',
  outfit = 'casual_henley',
  accessory = 'round_glasses',
  showParticles = true,
  animated = true,
  isSpeaking = false,
  preferVectorRig = false,
  renderMode,
  transparentBg = true,
  onPlayVoice,
  className = '',
}) => {
  const px = SIZE_MAP[size];
  const systemPrefersReduced = useReducedMotion();
  const shouldAnimate = Boolean(animated && !systemPrefersReduced);

  // Safely read optional context avatarStyle without crashing outside provider (e.g. unit/story tests)
  let contextStyle: AvatarStyle = '3d';
  try {
    const ctx = useLifeOs();
    contextStyle = ctx.avatarStyle;
  } catch {
    contextStyle = '3d';
  }

  const requestedStyle: AvatarStyle = preferVectorRig
    ? 'vector'
    : renderMode ?? contextStyle;

  // Keep WebGL context count minimal: small thumbnails (xs/sm) auto-render transparent 2D cutout unless explicitly forced to 3d
  const effectiveStyle: AvatarStyle =
    requestedStyle === '3d' && (size === 'xs' || size === 'sm') && renderMode !== '3d'
      ? 'sheet'
      : requestedStyle;

  const spec = COMPANION_MOOD_SPEC[mood];
  const moodInfo = MOOD_LABELS[mood];
  const crop = getAssetSheetCropForMood(mood);
  const [imgFailed, setImgFailed] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);

  const use3D = effectiveStyle === '3d' && !webglFailed;
  const useSheetSprite = !use3D && effectiveStyle !== 'vector' && Boolean(crop && !imgFailed);

  useEffect(() => {
    let cancelled = false;
    if (useSheetSprite && crop) {
      getTransparentSheetCutout(mood).then((url) => {
        if (!cancelled) setCutoutUrl(url);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [useSheetSprite, mood, crop]);
  const palette = getOutfitPalette(outfit, mood);
  const hasGlasses = accessory === 'round_glasses' || accessory === 'smartwatch' || !preferVectorRig;

  const isTiny = size === 'xs';
  const showVoiceButton = Boolean(onPlayVoice && !isTiny && size !== 'sm');
  const radiusClass = size === 'xs' ? 'rounded-xl' : size === 'sm' ? 'rounded-2xl' : 'rounded-3xl';
  const motionConfig = getMoodMotionConfig(mood, shouldAnimate);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: px, height: px }}
      data-testid="companion-avatar"
      data-mood={mood}
      data-style={effectiveStyle}
      data-transparent={transparentBg ? 'true' : 'false'}
      data-speaking={isSpeaking ? 'true' : 'false'}
      aria-label={`AI Companion ${spec.displayName}`}
    >
      <div
        className={`w-full h-full ${radiusClass} relative flex items-center justify-center ${
          transparentBg ? 'overflow-visible bg-transparent' : 'overflow-hidden shadow-sm'
        }`}
        style={
          transparentBg
            ? undefined
            : {
                background: `linear-gradient(155deg, ${spec.auraGradient[0]} 0%, ${spec.auraGradient[1]} 100%)`,
                border: `2px solid ${spec.primaryAccent}`,
              }
        }
      >
        {/* Subtle transparent radial aura behind character */}
        {transparentBg && !isTiny && (
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle at 50% 56%, ${spec.primaryAccent}26 0%, ${spec.secondaryAccent}14 48%, transparent 74%)`,
            }}
          />
        )}

        {/* Active TTS Speaking Halo */}
        {isSpeaking && (
          <span
            className={`absolute inset-1 ${radiusClass} border-2 border-[#8172E8] opacity-80 animate-ping pointer-events-none`}
            aria-hidden="true"
          />
        )}

        {use3D ? (
          <div className="relative w-full h-full bg-transparent">
            <Companion3D
              mood={mood}
              outfit={outfit}
              accessory={accessory}
              animated={shouldAnimate}
              isSpeaking={isSpeaking}
              showParticles={showParticles && !isTiny}
              onError={() => setWebglFailed(true)}
            />
          </div>
        ) : (
          <motion.div
            className="relative w-full h-full flex items-end justify-center bg-transparent"
            animate={motionConfig.animate}
            transition={motionConfig.transition}
          >
            {useSheetSprite && crop ? (
              cutoutUrl ? (
                <img
                  src={cutoutUrl}
                  alt={`LIFE OS Companion - ${moodInfo.title}`}
                  draggable={false}
                  className="w-full h-full object-contain object-bottom drop-shadow-sm pointer-events-none"
                />
              ) : (
                <div
                  className="relative w-full h-full overflow-hidden shrink-0"
                  style={{
                    aspectRatio: `${crop.cropWidth} / ${crop.cropHeight}`,
                  }}
                >
                  <img
                    src={COMPANION_SHEET_URL}
                    alt={`LIFE OS Companion - ${moodInfo.title}`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setImgFailed(true)}
                    className="absolute max-w-none pointer-events-none"
                    style={{
                      width: `${(crop.sheetWidth / crop.cropWidth) * 100}%`,
                      height: `${(crop.sheetHeight / crop.cropHeight) * 100}%`,
                      left: `${-(crop.x / crop.cropWidth) * 100}%`,
                      top: `${-(crop.y / crop.cropHeight) * 100}%`,
                    }}
                  />
                </div>
              )
            ) : (
              <svg
                viewBox="0 0 240 240"
                className="w-full h-full drop-shadow-sm"
                role="img"
                aria-label={`Ilustrasi 2D cel-shaded LIFE OS dalam suasana ${moodInfo.title}`}
              >
                {/* Back Hair */}
                <path
                  d="M66 102C64 56 88 30 120 30C152 30 176 56 174 102C174 118 166 128 158 132L82 132C74 128 66 118 66 102Z"
                  fill="#1E1D26"
                  stroke="#1E1D26"
                  strokeWidth="2.5"
                />

                {/* Torso & Outfit (2D Cel-Shaded with uniform #1E1D26 dark-ink outlines) */}
                <g stroke="#1E1D26" strokeWidth="2.5" strokeLinejoin="round">
                  <path d="M68 172C55 186 50 212 50 240L82 240L82 184Z" fill={palette.shirt} />
                  <path d="M172 172C185 186 190 212 190 240L158 240L158 184Z" fill={palette.shirt} />
                  <path d="M64 240C64 188 84 166 120 166C156 166 176 188 176 240Z" fill={palette.shirt} />
                </g>

                {/* Neck + Two-Tone Cel Shadow */}
                <rect
                  x="106"
                  y="140"
                  width="28"
                  height="34"
                  rx="12"
                  fill="#C99674"
                  stroke="#1E1D26"
                  strokeWidth="2.4"
                />
                <path d="M108 144Q120 158 132 144L132 156Q120 166 108 156Z" fill="#AE7B5B" />

                {/* Outfit Details */}
                {palette.type === 'henley' && (
                  <g>
                    <path d="M100 166Q120 180 140 166" fill="none" stroke="#1E1D26" strokeWidth="3.2" />
                    <rect x="115" y="170" width="10" height="44" rx="4" fill="#2E2D39" stroke="#1E1D26" strokeWidth="1.6" />
                    <circle cx="120" cy="180" r="2.6" fill="#B8BEC6" />
                    <circle cx="120" cy="193" r="2.6" fill="#B8BEC6" />
                    <circle cx="120" cy="206" r="2.6" fill="#B8BEC6" />
                  </g>
                )}

                {palette.type === 'tee_black' && (
                  <g>
                    <path d="M100 166Q120 179 140 166" fill="none" stroke="#1E1D26" strokeWidth="3.2" />
                    <polygon points="144,192 153,198 153,209 144,215 135,209 135,198" fill="none" stroke="#E2E4EC" strokeWidth="2.2" />
                  </g>
                )}

                {palette.type === 'tee_olive' && (
                  <g>
                    <path d="M100 166Q120 179 140 166" fill="none" stroke="#1E1D26" strokeWidth="3.2" />
                    <path d="M134 204Q144 194 154 204T168 204" fill="none" stroke="#FFA69E" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}

                {palette.type === 'sporty' && (
                  <g>
                    <path d="M98 166L120 178L142 166" fill="#302D42" stroke="#1E1D26" strokeWidth="2" />
                    <line x1="120" y1="178" x2="120" y2="238" stroke="#FFFFFF" strokeWidth="3" />
                    <path d="M68 190L98 190" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
                    <path d="M142 190L172 190" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
                  </g>
                )}

                {palette.type === 'pajamas' && (
                  <g>
                    <path d="M98 166L120 186L142 166" fill="none" stroke="#FFF7EA" strokeWidth="3.5" strokeLinejoin="round" />
                    <line x1="120" y1="186" x2="120" y2="238" stroke="#FFF7EA" strokeWidth="2.5" />
                    <circle cx="120" cy="200" r="2.6" fill="#FFF7EA" />
                    <circle cx="120" cy="216" r="2.6" fill="#FFF7EA" />
                  </g>
                )}

                {palette.type === 'cardigan' && (
                  <g>
                    <path d="M98 166L120 238L142 166Z" fill="#FFFFFF" stroke="#1E1D26" strokeWidth="1.8" />
                    <path d="M98 166L114 238" stroke="#1E1D26" strokeWidth="2.4" />
                    <path d="M142 166L126 238" stroke="#1E1D26" strokeWidth="2.4" />
                  </g>
                )}

                {accessory === 'star_pin' && (
                  <path
                    d="M95 186L98 192L104 193L99 197L101 203L95 200L89 203L91 197L86 193L92 192Z"
                    fill="#FFD477"
                    stroke="#1E1D26"
                    strokeWidth="1.8"
                  />
                )}

                {/* Ears */}
                <g>
                  <ellipse cx="75" cy="108" rx="8.5" ry="12.5" fill="#C18C69" stroke="#1E1D26" strokeWidth="2.4" />
                  <path d="M75 103Q72 108 75 113" fill="none" stroke="#8C5D40" strokeWidth="1.6" strokeLinecap="round" />
                  <ellipse cx="165" cy="108" rx="8.5" ry="12.5" fill="#C18C69" stroke="#1E1D26" strokeWidth="2.4" />
                  <path d="M165 103Q168 108 165 113" fill="none" stroke="#8C5D40" strokeWidth="1.6" strokeLinecap="round" />
                </g>

                {/* Head & Rounded Jawline */}
                <path
                  d="M78 88C78 56 96 42 120 42C144 42 162 56 162 88C162 120 147 141 128 148C123 150 117 150 112 148C93 141 78 120 78 88Z"
                  fill="#C99674"
                  stroke="#1E1D26"
                  strokeWidth="2.5"
                />

                {/* Forehead Cel Shadow */}
                <path
                  d="M81 84Q100 72 120 84Q140 72 159 84Q158 54 120 46Q82 54 81 84Z"
                  fill="#B98260"
                  opacity="0.32"
                />

                {/* Subtle Cheek Blush */}
                <ellipse cx="94" cy="115" rx="10" ry="5" fill="#FFA69E" opacity="0.45" />
                <ellipse cx="146" cy="115" rx="10" ry="5" fill="#FFA69E" opacity="0.45" />

                {/* Signature Chin & Jawline Stubble Dots */}
                <g fill="#5C4436" opacity="0.55">
                  <circle cx="109" cy="141" r="1.1" />
                  <circle cx="114" cy="144" r="1.1" />
                  <circle cx="120" cy="145" r="1.1" />
                  <circle cx="126" cy="144" r="1.1" />
                  <circle cx="131" cy="141" r="1.1" />
                  <circle cx="117" cy="140" r="1" />
                  <circle cx="123" cy="140" r="1" />
                </g>

                {/* Subtle Nose */}
                <path d="M120 106L118 114Q120 116 123 114" fill="none" stroke="#8C5D40" strokeWidth="2.1" strokeLinecap="round" />

                {/* Eyes & Brows */}
                {mood === 'celebrating' || mood === 'greeting' ? (
                  <g>
                    <path d="M89 101Q99 90 109 101" fill="none" stroke="#1E1D26" strokeWidth="3.6" strokeLinecap="round" />
                    <path d="M131 101Q141 90 151 101" fill="none" stroke="#1E1D26" strokeWidth="3.6" strokeLinecap="round" />
                    <path d="M88 85Q99 79 110 84" fill="none" stroke="#1E1D26" strokeWidth="3.2" strokeLinecap="round" />
                    <path d="M130 84Q141 79 152 85" fill="none" stroke="#1E1D26" strokeWidth="3.2" strokeLinecap="round" />
                  </g>
                ) : mood === 'sleepy' || mood === 'resting' ? (
                  <g>
                    <path d="M89 102Q99 108 109 102" fill="none" stroke="#1E1D26" strokeWidth="3.4" strokeLinecap="round" />
                    <path d="M131 102Q141 108 151 102" fill="none" stroke="#1E1D26" strokeWidth="3.4" strokeLinecap="round" />
                    <path d="M88 88Q99 84 109 88" fill="none" stroke="#1E1D26" strokeWidth="3" strokeLinecap="round" />
                    <path d="M131 88Q141 84 152 88" fill="none" stroke="#1E1D26" strokeWidth="3" strokeLinecap="round" />
                  </g>
                ) : (
                  <g className={shouldAnimate ? 'animate-blink-eye' : ''}>
                    <ellipse cx="99" cy="100" rx="8.8" ry="8.5" fill="#FFFFFF" stroke="#1E1D26" strokeWidth="1.6" />
                    <circle cx={mood === 'thinking' ? 101 : 99} cy={mood === 'thinking' ? 98 : 100} r="6.2" fill="#2B211E" />
                    <circle cx={mood === 'thinking' ? 103 : 101} cy={mood === 'thinking' ? 96 : 98} r="2.3" fill="#FFFFFF" />
                    <ellipse cx="141" cy="100" rx="8.8" ry="8.5" fill="#FFFFFF" stroke="#1E1D26" strokeWidth="1.6" />
                    <circle cx={mood === 'thinking' ? 143 : 141} cy={mood === 'thinking' ? 98 : 100} r="6.2" fill="#2B211E" />
                    <circle cx={mood === 'thinking' ? 145 : 143} cy={mood === 'thinking' ? 96 : 98} r="2.3" fill="#FFFFFF" />
                    <path
                      d={mood === 'thinking' ? 'M88 86Q98 83 108 86' : 'M88 85Q99 80 109 85'}
                      fill="none"
                      stroke="#1E1D26"
                      strokeWidth="3.3"
                      strokeLinecap="round"
                    />
                    <path
                      d={mood === 'thinking' ? 'M131 82Q141 76 152 82' : 'M131 85Q141 80 152 85'}
                      fill="none"
                      stroke="#1E1D26"
                      strokeWidth="3.3"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Signature Thin Round Dark-Rimmed Glasses (#23222A) */}
                {hasGlasses && (
                  <g stroke="#23222A" strokeWidth="2.8" fill="rgba(255,255,255,0.12)">
                    <circle cx="99" cy="100" r="13.5" />
                    <circle cx="141" cy="100" r="13.5" />
                    <line x1="112.5" y1="100" x2="127.5" y2="100" />
                    <line x1="78" y1="98" x2="85.5" y2="100" />
                    <line x1="154.5" y1="100" x2="162" y2="98" />
                  </g>
                )}

                {/* Mouth / Lip-Sync */}
                {isSpeaking ? (
                  <ellipse cx="120" cy="128" rx="9" ry="5.8" fill="#7D3B38" stroke="#1E1D26" strokeWidth="2" />
                ) : mood === 'greeting' || mood === 'celebrating' || mood === 'active' ? (
                  <path d="M106 124Q120 137 134 124Z" fill="#FFFFFF" stroke="#1E1D26" strokeWidth="2.2" strokeLinejoin="round" />
                ) : (
                  <path d="M109 126Q120 133 131 126" fill="none" stroke="#1E1D26" strokeWidth="2.5" strokeLinecap="round" />
                )}

                {/* Center-Parted Black Curtain Bangs */}
                <g>
                  <path
                    d="M72 95C69 54 90 30 120 30C150 30 171 54 168 95C163 78 153 66 144 63C139 78 130 88 123 91C124 76 123 62 120 48C117 62 116 76 117 91C110 88 101 78 96 63C87 66 77 78 72 95Z"
                    fill="#1E1D26"
                    stroke="#1E1D26"
                    strokeWidth="2.2"
                  />
                  <path d="M74 78Q71 102 79 116Q80 96 84 82Z" fill="#1E1D26" />
                  <path d="M166 78Q169 102 161 116Q160 96 156 82Z" fill="#1E1D26" />
                </g>

                {accessory === 'focus_headphones' && (
                  <g>
                    <path d="M71 104C69 48 92 26 120 26C148 26 171 48 169 104" fill="none" stroke="#8172E8" strokeWidth="7" strokeLinecap="round" />
                    <rect x="64" y="92" width="14" height="30" rx="7" fill="#8172E8" stroke="#1E1D26" strokeWidth="2" />
                    <rect x="162" y="92" width="14" height="30" rx="7" fill="#8172E8" stroke="#1E1D26" strokeWidth="2" />
                  </g>
                )}

                {/* Smartwatch & Sleepy Pillow */}
                <rect x="70" y="212" width="13" height="9" rx="2.5" fill="#3A3F3B" stroke="#1E1D26" strokeWidth="1.6" />
                {mood === 'sleepy' && (
                  <g>
                    <path
                      d="M72 216C72 198 92 190 108 196C118 188 134 190 142 198C158 194 170 204 170 220C170 232 158 238 144 238L90 238C78 238 72 228 72 216Z"
                      fill="#FFF7EA"
                      stroke="#1E1D26"
                      strokeWidth="2.4"
                    />
                    <path
                      d="M186 34C178 36 174 44 176 52C178 59 185 63 192 62C184 60 181 52 183 44C184 40 187 36 191 34Z"
                      fill="#FFD477"
                      stroke="#1E1D26"
                      strokeWidth="1.6"
                    />
                    <text x="164" y="82" fill="#8172E8" fontSize="14" fontWeight="700" fontFamily="Poppins, sans-serif">
                      zZz
                    </text>
                  </g>
                )}
              </svg>
            )}
          </motion.div>
        )}

        {/* Optional Pastel Confetti Particles Overlay */}
        {showParticles && shouldAnimate && !isTiny && mood === 'celebrating' && !use3D && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <motion.span
              className="absolute top-3 left-3 w-2.5 h-1.5 rounded-full bg-[#8172E8]"
              animate={{ y: [0, 8, 0], rotate: [0, 120, 240], opacity: [0.9, 1, 0.7] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
            <motion.span
              className="absolute top-4 right-4 w-2 h-2 rounded-full bg-[#FFD477]"
              animate={{ y: [0, -6, 0], scale: [1, 1.35, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            <motion.span
              className="absolute bottom-6 left-4 w-2 h-2 rounded-full bg-[#83D5B7]"
              animate={{ y: [0, -7, 0], opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 1.9, repeat: Infinity }}
            />
            <motion.span
              className="absolute top-1/3 right-2.5 w-2.5 h-1.5 rounded-full bg-[#F4AFCF]"
              animate={{ x: [0, -4, 0], rotate: [15, -45, 15] }}
              transition={{ duration: 1.7, repeat: Infinity }}
            />
          </div>
        )}
      </div>

      {showVoiceButton && (
        <button
          type="button"
          onClick={onPlayVoice}
          aria-label="Putar suara anime pendamping"
          className="absolute -bottom-1.5 -right-1.5 w-10 h-10 rounded-full bg-[#8172E8] hover:bg-[#6E5EE0] text-white shadow-md flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8172E8] focus-visible:ring-offset-2"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
