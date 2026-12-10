import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AvatarAccessory, AvatarMood, AvatarOutfit } from '../types/lifeos';

export interface Companion3DProps {
  mood: AvatarMood;
  outfit?: AvatarOutfit;
  accessory?: AvatarAccessory;
  animated?: boolean;
  isSpeaking?: boolean;
  showParticles?: boolean;
  onError?: () => void;
  className?: string;
}

interface OutfitColors {
  shirt: number;
  secondary: number;
  collar: number;
  type: 'henley' | 'tee_black' | 'tee_olive' | 'sporty' | 'pajamas' | 'cardigan';
}

function getEffectiveOutfitColors(outfit: AvatarOutfit, mood: AvatarMood): OutfitColors {
  const effective: AvatarOutfit =
    mood === 'active' && outfit === 'casual_henley'
      ? 'sporty_active'
      : mood === 'resting' && outfit === 'casual_henley'
        ? 'pastel_cardigan'
        : mood === 'sleepy' && outfit === 'casual_henley'
          ? 'cozy_pajamas'
          : mood === 'thinking' && outfit === 'casual_henley'
            ? 'graphic_tee_olive'
            : mood === 'encouraging' && outfit === 'casual_henley'
              ? 'graphic_tee_black'
              : outfit;

  switch (effective) {
    case 'graphic_tee_black':
      return { shirt: 0x202026, secondary: 0xd6dae6, collar: 0x2b2b36, type: 'tee_black' };
    case 'graphic_tee_olive':
      return { shirt: 0x3b4438, secondary: 0xffa69e, collar: 0x4b5747, type: 'tee_olive' };
    case 'sporty_active':
      return { shirt: 0x83d5b7, secondary: 0xffffff, collar: 0x302d42, type: 'sporty' };
    case 'cozy_pajamas':
      return { shirt: 0x8172e8, secondary: 0xfff7ea, collar: 0xfff7ea, type: 'pajamas' };
    case 'pastel_cardigan':
      return { shirt: 0xffd477, secondary: 0xffffff, collar: 0xffffff, type: 'cardigan' };
    case 'casual_henley':
    default:
      return { shirt: 0x23222a, secondary: 0xcfd4de, collar: 0x343342, type: 'henley' };
  }
}

function createFaceCanvasTexture(mood: AvatarMood): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm vinyl-matte skin base (#C99674)
    ctx.fillStyle = '#C99674';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft cel-shading forehead warmth
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#B98260');
    grad.addColorStop(0.28, '#C99674');
    grad.addColorStop(0.85, '#C48D6A');
    grad.addColorStop(1, '#B37C5B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft coral cheek blush around front face UV (center X ~ 256)
    const drawCheek = (cx: number, cy: number) => {
      const rGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      rGrad.addColorStop(0, mood === 'celebrating' || mood === 'greeting' ? 'rgba(255, 166, 158, 0.45)' : 'rgba(255, 166, 158, 0.28)');
      rGrad.addColorStop(1, 'rgba(255, 166, 158, 0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCheek(192, 302);
    drawCheek(320, 302);

    // Signature chin & jawline stubble dots (#5C4436)
    ctx.fillStyle = 'rgba(72, 48, 36, 0.56)';
    const stubblePoints: Array<[number, number, number]> = [
      [226, 354, 1.7],
      [234, 360, 1.8],
      [244, 364, 1.9],
      [256, 366, 2.0],
      [268, 364, 1.9],
      [278, 360, 1.8],
      [286, 354, 1.7],
      [238, 350, 1.5],
      [250, 354, 1.6],
      [262, 354, 1.6],
      [274, 350, 1.5],
      [248, 373, 1.4],
      [256, 374, 1.4],
      [264, 373, 1.4],
    ];
    for (const [x, y, r] of stubblePoints) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.08);
  shape.bezierCurveTo(0.06, 0.17, 0.2, 0.14, 0.2, 0.02);
  shape.bezierCurveTo(0.2, -0.09, 0.08, -0.17, 0, -0.24);
  shape.bezierCurveTo(-0.08, -0.17, -0.2, -0.09, -0.2, 0.02);
  shape.bezierCurveTo(-0.2, 0.14, -0.06, 0.17, 0, 0.08);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
}

function createStarGeometry(outerR = 0.09, innerR = 0.036): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 4;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
}

function createCrescentMoonGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.14, 0.45, Math.PI * 1.65, false);
  shape.absarc(0.055, 0.03, 0.11, Math.PI * 1.6, 0.4, true);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  });
}

export const Companion3D: React.FC<Companion3DProps> = ({
  mood,
  outfit = 'casual_henley',
  accessory = 'round_glasses',
  animated = true,
  isSpeaking = false,
  showParticles = true,
  onError,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const livePropsRef = useRef({ mood, outfit, accessory, animated, isSpeaking, showParticles });
  livePropsRef.current = { mood, outfit, accessory, animated, isSpeaking, showParticles };

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    // Probe software WebGL renderer (SwiftShader/llvmpipe) to adapt quality & pacing
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const name = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
        return /swiftshader|llvmpipe|software|mesa offscreen/i.test(name);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      onError?.();
      return;
    }

    const width = Math.max(container.clientWidth, 120);
    const height = Math.max(container.clientHeight, 120);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.background = 'transparent';
    renderer.domElement.setAttribute('data-testid', 'companion-3d-canvas');

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null; // Explicitly transparent background!

    const disposables: Array<{ dispose: () => void }> = [];
    if (!isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      disposables.push(envTarget, pmrem);
    }

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(0, 0.25, 5.15);
    camera.lookAt(0, 0.18, 0);

    // Three-point stylized vinyl-matte studio lighting
    const hemiLight = new THREE.HemisphereLight(0xfff7ea, 0xbec9f0, isSoftwareGl ? 1.25 : 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3de, isSoftwareGl ? 1.65 : 1.45);
    keyLight.position.set(2.8, 4.2, 4.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8fc5f7, isSoftwareGl ? 1.05 : 0.9);
    rimLight.position.set(-3.2, 2.2, -2.5);
    scene.add(rimLight);

    // Track disposables
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const outfitColors = getEffectiveOutfitColors(outfit, livePropsRef.current.mood);
    const faceTex = track(createFaceCanvasTexture(livePropsRef.current.mood));
    faceTex.anisotropy = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());

    // Materials (Vinyl-Matte Cel Studio Feel)
    const skinMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: faceTex,
        roughness: 0.6,
        metalness: 0.03,
      }),
    );
    const plainSkinMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xc99674,
        roughness: 0.62,
        metalness: 0.03,
      }),
    );
    const hairMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e1d26,
        roughness: 0.56,
        metalness: 0.08,
      }),
    );
    const glassesFrameMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x23222a,
        roughness: 0.35,
        metalness: 0.4,
      }),
    );
    const glassLensMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        roughness: 0.08,
        metalness: 0.05,
        depthWrite: false,
      }),
    );
    const shirtMat = track(
      new THREE.MeshStandardMaterial({
        color: outfitColors.shirt,
        roughness: 0.68,
        metalness: 0.04,
      }),
    );
    const secondaryShirtMat = track(
      new THREE.MeshStandardMaterial({
        color: outfitColors.secondary,
        roughness: 0.6,
        metalness: 0.08,
      }),
    );
    const eyeScleraMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.25,
      }),
    );
    const eyeIrisMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2a1f1c,
        roughness: 0.18,
      }),
    );
    const darkInkMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e1d26,
        roughness: 0.5,
      }),
    );
    const watchBandMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3a3f3b,
        roughness: 0.45,
        metalness: 0.2,
      }),
    );
    const watchScreenMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x16181c,
        emissive: 0x8fc5f7,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      }),
    );

    // Root Rig
    const root = new THREE.Group();
    scene.add(root);

    // Body Group
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, -0.54, 0);
    root.add(torsoGroup);

    // Main Torso Bust
    const torsoGeo = track(new THREE.CapsuleGeometry(0.42, 0.52, 12, 24));
    const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
    torsoMesh.scale.set(1.16, 1, 0.78);
    torsoGroup.add(torsoMesh);

    // Trousers hint at lower edge
    const hipGeo = track(new THREE.CylinderGeometry(0.45, 0.42, 0.22, 24));
    const hipMat = track(new THREE.MeshStandardMaterial({ color: 0x4b505d, roughness: 0.72 }));
    const hipMesh = new THREE.Mesh(hipGeo, hipMat);
    hipMesh.position.set(0, -0.44, 0);
    hipMesh.scale.set(1.06, 1, 0.78);
    torsoGroup.add(hipMesh);

    // Outfit collar & signature chest details
    const collarGeo = track(new THREE.TorusGeometry(0.22, 0.045, 10, 24));
    const collarMesh = new THREE.Mesh(
      collarGeo,
      track(new THREE.MeshStandardMaterial({ color: outfitColors.collar, roughness: 0.65 })),
    );
    collarMesh.rotation.x = Math.PI / 2 - 0.12;
    collarMesh.position.set(0, 0.42, 0.04);
    torsoGroup.add(collarMesh);

    if (outfitColors.type === 'henley' || outfitColors.type === 'pajamas') {
      const placketGeo = track(new THREE.BoxGeometry(0.08, 0.34, 0.04));
      const placketMesh = new THREE.Mesh(placketGeo, track(new THREE.MeshStandardMaterial({ color: outfitColors.collar, roughness: 0.62 })));
      placketMesh.position.set(0, 0.23, 0.33);
      torsoGroup.add(placketMesh);

      const btnGeo = track(new THREE.SphereGeometry(0.022, 12, 12));
      for (let i = 0; i < 3; i++) {
        const btn = new THREE.Mesh(btnGeo, secondaryShirtMat);
        btn.position.set(0, 0.32 - i * 0.1, 0.355);
        torsoGroup.add(btn);
      }
    } else if (outfitColors.type === 'cardigan') {
      const innerTeeGeo = track(new THREE.BoxGeometry(0.22, 0.56, 0.06));
      const innerTee = new THREE.Mesh(innerTeeGeo, secondaryShirtMat);
      innerTee.position.set(0, 0.12, 0.31);
      torsoGroup.add(innerTee);
    } else if (outfitColors.type === 'sporty') {
      const stripeGeo = track(new THREE.BoxGeometry(0.045, 0.54, 0.04));
      const zipper = new THREE.Mesh(stripeGeo, secondaryShirtMat);
      zipper.position.set(0, 0.14, 0.335);
      torsoGroup.add(zipper);
    } else if (outfitColors.type === 'tee_black' || outfitColors.type === 'tee_olive') {
      const badgeGeo = track(new THREE.OctahedronGeometry(0.075, 0));
      const badge = new THREE.Mesh(badgeGeo, secondaryShirtMat);
      badge.scale.set(1, 1, 0.25);
      badge.position.set(0.18, 0.14, 0.32);
      torsoGroup.add(badge);
    }

    // Optional Golden Quest Star Pin
    if (accessory === 'star_pin') {
      const pinGeo = track(createStarGeometry(0.075, 0.032));
      const pinMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xffd477,
          roughness: 0.28,
          metalness: 0.45,
        }),
      );
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(-0.22, 0.2, 0.32);
      torsoGroup.add(pin);
    }

    // Neck
    const neckGeo = track(new THREE.CylinderGeometry(0.145, 0.165, 0.28, 18));
    const neckMesh = new THREE.Mesh(neckGeo, plainSkinMat);
    neckMesh.position.set(0, 0.54, 0);
    torsoGroup.add(neckMesh);

    // Arms (Left = viewer's right? In standard character space +X is character's left wrist!)
    // Note: in viewer space looking at +Z, +X is viewer's right (character's left arm!).
    const armGeo = track(new THREE.CapsuleGeometry(0.105, 0.46, 10, 18));
    const handGeo = track(new THREE.SphereGeometry(0.11, 14, 14));

    const leftArmGroup = new THREE.Group(); // Character's left arm (+X side) -> carries Smartwatch!
    leftArmGroup.position.set(0.51, 0.32, 0);
    torsoGroup.add(leftArmGroup);

    const leftSleeve = new THREE.Mesh(armGeo, shirtMat);
    leftSleeve.position.set(0.06, -0.24, 0.04);
    leftArmGroup.add(leftSleeve);

    const leftHand = new THREE.Mesh(handGeo, plainSkinMat);
    leftHand.position.set(0.08, -0.54, 0.08);
    leftArmGroup.add(leftHand);

    // Left-wrist Smartwatch (#3A3F3B)
    const watchGroup = new THREE.Group();
    watchGroup.position.set(0.075, -0.43, 0.07);
    const watchBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 16)), watchBandMat);
    watchGroup.add(watchBand);
    const watchFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.11, 0.04)), watchScreenMat);
    watchFace.position.set(0.08, 0, 0.06);
    watchFace.rotation.y = 0.6;
    watchGroup.add(watchFace);
    leftArmGroup.add(watchGroup);

    const rightArmGroup = new THREE.Group(); // Character's right arm (-X side) -> waves, thumbs up, coffee, etc.
    rightArmGroup.position.set(-0.51, 0.32, 0);
    torsoGroup.add(rightArmGroup);

    const rightSleeve = new THREE.Mesh(armGeo, shirtMat);
    rightSleeve.position.set(-0.06, -0.24, 0.04);
    rightArmGroup.add(rightSleeve);

    const rightHand = new THREE.Mesh(handGeo, plainSkinMat);
    rightHand.position.set(-0.08, -0.54, 0.08);
    rightArmGroup.add(rightHand);

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.44, 0.02);
    root.add(headGroup);

    // Head Sphere slightly sculpted like stylized vinyl companion
    const headGeo = track(new THREE.SphereGeometry(0.56, 32, 28));
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.scale.set(1.0, 0.96, 0.92);
    // Align texture center (+X UV 0.5) to face +Z (+90deg Y rotation)
    headMesh.rotation.y = -Math.PI / 2;
    headGroup.add(headMesh);

    // Ears
    const earGeo = track(new THREE.SphereGeometry(0.12, 16, 16));
    const leftEar = new THREE.Mesh(earGeo, plainSkinMat);
    leftEar.scale.set(0.55, 0.92, 0.72);
    leftEar.position.set(0.54, -0.03, -0.02);
    headGroup.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, plainSkinMat);
    rightEar.scale.set(0.55, 0.92, 0.72);
    rightEar.position.set(-0.54, -0.03, -0.02);
    headGroup.add(rightEar);

    // Nose
    const noseGeo = track(new THREE.SphereGeometry(0.048, 14, 14));
    const nose = new THREE.Mesh(noseGeo, plainSkinMat);
    nose.scale.set(0.95, 0.82, 1.12);
    nose.position.set(0, -0.09, 0.525);
    headGroup.add(nose);

    // Center-Parted Black Curtain Bangs (#1E1D26)
    const hairGroup = new THREE.Group();
    headGroup.add(hairGroup);

    // Crown & Back Hair Volume
    const crownCapGeo = track(new THREE.SphereGeometry(0.595, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.62));
    const crownCap = new THREE.Mesh(crownCapGeo, hairMat);
    crownCap.position.set(0, 0.07, -0.04);
    crownCap.rotation.x = -0.28;
    crownCap.scale.set(1.03, 1.04, 1.01);
    hairGroup.add(crownCap);

    const backHairGeo = track(new THREE.SphereGeometry(0.585, 24, 20));
    const backHair = new THREE.Mesh(backHairGeo, hairMat);
    backHair.position.set(0, 0.04, -0.11);
    backHair.scale.set(1.03, 1.04, 0.9);
    hairGroup.add(backHair);

    // Sculpted Curtain Bang Strands (Left & Right swept strands leaving central triangle part)
    const bangGeo = track(new THREE.CapsuleGeometry(0.115, 0.28, 8, 14));
    const sideTuftGeo = track(new THREE.CapsuleGeometry(0.08, 0.24, 8, 12));

    const bangConfigs: Array<[number, number, number, number, number, number]> = [
      // [x, y, z, rotX, rotY, rotZ]
      [-0.17, 0.33, 0.41, 0.36, -0.25, -0.45],
      [0.17, 0.33, 0.41, 0.36, 0.25, 0.45],
      [-0.36, 0.22, 0.3, 0.28, -0.5, -0.35],
      [0.36, 0.22, 0.3, 0.28, 0.5, 0.35],
      [-0.24, 0.48, 0.21, 0.6, -0.1, -0.6],
      [0.24, 0.48, 0.21, 0.6, 0.1, 0.6],
      [0, 0.58, 0.02, 1.25, 0, 0.2],
    ];
    for (const [x, y, z, rx, ry, rz] of bangConfigs) {
      const m = new THREE.Mesh(bangGeo, hairMat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.scale.set(1.08, 1.0, 0.72);
      hairGroup.add(m);
    }

    // Sideburn locks framing ears
    const leftSideburn = new THREE.Mesh(sideTuftGeo, hairMat);
    leftSideburn.position.set(0.49, 0.04, 0.18);
    leftSideburn.rotation.set(0.1, 0, -0.15);
    hairGroup.add(leftSideburn);

    const rightSideburn = new THREE.Mesh(sideTuftGeo, hairMat);
    rightSideburn.position.set(-0.49, 0.04, 0.18);
    rightSideburn.rotation.set(0.1, 0, 0.15);
    hairGroup.add(rightSideburn);

    // Eyes Group (supports both open blinking eyes and curved happy/sleepy arcs)
    const openEyesGroup = new THREE.Group();
    headGroup.add(openEyesGroup);

    const eyeWhiteGeo = track(new THREE.SphereGeometry(0.088, 16, 16));
    const eyePupilGeo = track(new THREE.SphereGeometry(0.058, 14, 14));
    const eyeCatchGeo = track(new THREE.SphereGeometry(0.02, 10, 10));
    const pureWhiteMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

    const createEyeRig = (xPos: number) => {
      const g = new THREE.Group();
      g.position.set(xPos, -0.005, 0.48);
      const sclera = new THREE.Mesh(eyeWhiteGeo, eyeScleraMat);
      sclera.scale.set(1.02, 1.0, 0.52);
      g.add(sclera);

      const iris = new THREE.Mesh(eyePupilGeo, eyeIrisMat);
      iris.position.set(0, 0, 0.028);
      iris.scale.set(1, 1, 0.55);
      g.add(iris);

      const catchLight = new THREE.Mesh(eyeCatchGeo, pureWhiteMat);
      catchLight.position.set(0.022, 0.022, 0.052);
      g.add(catchLight);
      return g;
    };

    const leftEyeRig = createEyeRig(0.195);
    const rightEyeRig = createEyeRig(-0.195);
    openEyesGroup.add(leftEyeRig, rightEyeRig);

    // Happy / Sleepy curved eyelids
    const closedEyesGroup = new THREE.Group();
    headGroup.add(closedEyesGroup);
    const arcGeo = track(new THREE.TorusGeometry(0.075, 0.017, 10, 18, Math.PI));
    const leftClosedArc = new THREE.Mesh(arcGeo, darkInkMat);
    leftClosedArc.position.set(0.195, -0.015, 0.505);
    const rightClosedArc = new THREE.Mesh(arcGeo, darkInkMat);
    rightClosedArc.position.set(-0.195, -0.015, 0.505);
    closedEyesGroup.add(leftClosedArc, rightClosedArc);

    // Eyebrows
    const browGeo = track(new THREE.CapsuleGeometry(0.019, 0.11, 6, 10));
    const leftBrow = new THREE.Mesh(browGeo, darkInkMat);
    leftBrow.position.set(0.195, 0.135, 0.485);
    leftBrow.rotation.z = Math.PI / 2 - 0.08;
    const rightBrow = new THREE.Mesh(browGeo, darkInkMat);
    rightBrow.position.set(-0.195, 0.135, 0.485);
    rightBrow.rotation.z = Math.PI / 2 + 0.08;
    headGroup.add(leftBrow, rightBrow);

    // Thin Round Dark-Rimmed Glasses (#23222A)
    const glassesGroup = new THREE.Group();
    headGroup.add(glassesGroup);
    const rimGeo = track(new THREE.TorusGeometry(0.145, 0.017, 12, 32));
    const lensDiscGeo = track(new THREE.CircleGeometry(0.135, 24));

    const leftRim = new THREE.Mesh(rimGeo, glassesFrameMat);
    leftRim.position.set(0.195, -0.01, 0.542);
    const rightRim = new THREE.Mesh(rimGeo, glassesFrameMat);
    rightRim.position.set(-0.195, -0.01, 0.542);

    const leftLens = new THREE.Mesh(lensDiscGeo, glassLensMat);
    leftLens.position.set(0.195, -0.01, 0.54);
    const rightLens = new THREE.Mesh(lensDiscGeo, glassLensMat);
    rightLens.position.set(-0.195, -0.01, 0.54);

    const bridgeMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 10)), glassesFrameMat);
    bridgeMesh.rotation.z = Math.PI / 2;
    bridgeMesh.position.set(0, 0.0, 0.548);

    const templeGeo = track(new THREE.CylinderGeometry(0.01, 0.01, 0.48, 8));
    const leftTemple = new THREE.Mesh(templeGeo, glassesFrameMat);
    leftTemple.rotation.x = Math.PI / 2;
    leftTemple.position.set(0.35, 0.005, 0.31);
    leftTemple.rotation.z = -0.32;
    const rightTemple = new THREE.Mesh(templeGeo, glassesFrameMat);
    rightTemple.rotation.x = Math.PI / 2;
    rightTemple.position.set(-0.35, 0.005, 0.31);
    rightTemple.rotation.z = 0.32;

    glassesGroup.add(leftRim, rightRim, leftLens, rightLens, bridgeMesh, leftTemple, rightTemple);

    // Mouth (Smile / Open Smile / Speaking)
    const smileGeo = track(new THREE.TorusGeometry(0.082, 0.016, 10, 20, Math.PI));
    const smileMesh = new THREE.Mesh(smileGeo, darkInkMat);
    smileMesh.position.set(0, -0.205, 0.49);
    smileMesh.rotation.z = Math.PI;
    headGroup.add(smileMesh);

    const openMouthMat = track(new THREE.MeshStandardMaterial({ color: 0x7d3b38, roughness: 0.45 }));
    const openMouthMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 14, 12)), openMouthMat);
    openMouthMesh.position.set(0, -0.228, 0.495);
    openMouthMesh.scale.set(1.22, 0.85, 0.45);
    headGroup.add(openMouthMesh);

    // Optional Lavender Focus Headphones
    const headphonesGroup = new THREE.Group();
    const hpMat = track(new THREE.MeshStandardMaterial({ color: 0x8172e8, roughness: 0.38, metalness: 0.15 }));
    const hpBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.61, 0.045, 12, 32, Math.PI * 1.06)), hpMat);
    hpBand.position.set(0, 0.06, -0.02);
    hpBand.rotation.z = -Math.PI * 0.03;
    const hpCupGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 20));
    const hpLeftCup = new THREE.Mesh(hpCupGeo, hpMat);
    hpLeftCup.rotation.z = Math.PI / 2;
    hpLeftCup.position.set(0.61, -0.01, -0.02);
    const hpRightCup = new THREE.Mesh(hpCupGeo, hpMat);
    hpRightCup.rotation.z = Math.PI / 2;
    hpRightCup.position.set(-0.61, -0.01, -0.02);
    headphonesGroup.add(hpBand, hpLeftCup, hpRightCup);
    headGroup.add(headphonesGroup);

    // Mood Props Container
    const propsGroup = new THREE.Group();
    root.add(propsGroup);

    // 1. Focused Laptop Prop (sleek, angled at desk level so chest & face stay fully clear)
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-0.16, -0.86, 0.54);
    laptopGroup.rotation.y = 0.28;
    const aluMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd2e2, roughness: 0.38, metalness: 0.35 }));
    const laptopScreenMat = track(new THREE.MeshStandardMaterial({ color: 0x8fc5f7, emissive: 0x8172e8, emissiveIntensity: 0.32, roughness: 0.25 }));
    const laptopEmblemMat = track(new THREE.MeshStandardMaterial({ color: 0x8172e8, roughness: 0.35 }));

    const laptopBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.024, 0.34)), aluMat);
    laptopBase.position.set(0, 0, -0.02);

    const laptopLid = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.31, 0.024)), aluMat);
    laptopLid.position.set(0, 0.15, 0.16);
    laptopLid.rotation.x = 0.22;

    const laptopGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.5, 0.24)), laptopScreenMat);
    laptopGlow.position.set(0, 0, -0.013);
    laptopGlow.rotation.y = Math.PI;
    laptopLid.add(laptopGlow);

    const laptopLogo = new THREE.Mesh(track(new THREE.CircleGeometry(0.036, 18)), laptopEmblemMat);
    laptopLogo.position.set(0, 0.01, 0.014);
    laptopLid.add(laptopLogo);

    laptopGroup.add(laptopBase, laptopLid);
    propsGroup.add(laptopGroup);

    // 2. Resting Coral Coffee Mug
    const mugGroup = new THREE.Group();
    const coralMat = track(new THREE.MeshStandardMaterial({ color: 0xffa69e, roughness: 0.42 }));
    const mugBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.095, 0.22, 20)), coralMat);
    const mugHandle = new THREE.Mesh(track(new THREE.TorusGeometry(0.06, 0.016, 10, 18, Math.PI)), coralMat);
    mugHandle.rotation.z = -Math.PI / 2;
    mugHandle.position.set(0.1, 0, 0);
    mugGroup.position.set(-0.36, -0.45, 0.52);
    mugGroup.add(mugBody, mugHandle);
    propsGroup.add(mugGroup);

    // 3. Active Mint Water Bottle
    const bottleGroup = new THREE.Group();
    const mintMat = track(new THREE.MeshStandardMaterial({ color: 0x83d5b7, roughness: 0.36 }));
    const bottleBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.095, 0.34, 20)), mintMat);
    const bottleCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 16)), watchBandMat);
    bottleCap.position.set(0, 0.2, 0);
    bottleGroup.position.set(-0.56, -0.32, 0.42);
    bottleGroup.rotation.z = 0.24;
    bottleGroup.add(bottleBody, bottleCap);
    propsGroup.add(bottleGroup);

    // 4. Encouraging Coral Heart
    const heartMesh = new THREE.Mesh(track(createHeartGeometry()), coralMat);
    heartMesh.position.set(-0.78, 0.25, 0.25);
    propsGroup.add(heartMesh);

    // 5. Greeting Sparkle Stars + Thinking Orb + Sleepy Crescent Moon + Celebrating Confetti
    const butterMat = track(new THREE.MeshStandardMaterial({ color: 0xffd477, roughness: 0.32, metalness: 0.2 }));
    const lavenderMat = track(new THREE.MeshStandardMaterial({ color: 0x8172e8, roughness: 0.35 }));
    const pinkMat = track(new THREE.MeshStandardMaterial({ color: 0xf4afcf, roughness: 0.4 }));
    const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xfff7ea, roughness: 0.5 }));

    const star1 = new THREE.Mesh(track(createStarGeometry(0.11, 0.042)), butterMat);
    star1.position.set(-0.82, 0.55, 0.2);
    const star2 = new THREE.Mesh(track(createStarGeometry(0.075, 0.03)), butterMat);
    star2.position.set(0.84, 0.46, 0.2);
    propsGroup.add(star1, star2);

    const thoughtGroup = new THREE.Group();
    const tOrb1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 14, 14)), whiteMat);
    tOrb1.position.set(0.58, 0.58, 0.22);
    const tOrb2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 16, 16)), whiteMat);
    tOrb2.position.set(0.7, 0.72, 0.22);
    const tOrb3 = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 20, 20)), whiteMat);
    tOrb3.scale.set(1.2, 0.85, 0.65);
    tOrb3.position.set(0.86, 0.96, 0.2);
    const tStar = new THREE.Mesh(track(createStarGeometry(0.09, 0.036)), lavenderMat);
    tStar.position.set(0.86, 0.96, 0.34);
    thoughtGroup.add(tOrb1, tOrb2, tOrb3, tStar);
    propsGroup.add(thoughtGroup);

    const moonMesh = new THREE.Mesh(track(createCrescentMoonGeometry()), butterMat);
    moonMesh.position.set(0.82, 0.84, 0.15);
    const pillowMesh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.24, 0.48, 10, 18)), whiteMat);
    pillowMesh.rotation.z = Math.PI / 2;
    pillowMesh.scale.set(1, 1, 0.72);
    pillowMesh.position.set(0, -0.74, 0.42);
    propsGroup.add(moonMesh, pillowMesh);

    const confettiGroup = new THREE.Group();
    const confettiGeo = track(new THREE.BoxGeometry(0.08, 0.04, 0.015));
    const confettiMats = [butterMat, lavenderMat, mintMat, pinkMat];
    const confettiPieces: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
      const angle = (i / 8) * Math.PI * 2;
      c.position.set(Math.cos(angle) * 0.95, 0.35 + (i % 3) * 0.26, Math.sin(angle) * 0.35);
      confettiGroup.add(c);
      confettiPieces.push(c);
    }
    propsGroup.add(confettiGroup);

    // Interactive Pointer Look Tracking
    let targetLookX = 0;
    let targetLookY = 0;
    let currentLookX = 0;
    let currentLookY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetLookX = THREE.MathUtils.clamp(nx, -1, 1);
      targetLookY = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const handlePointerLeave = () => {
      targetLookX = 0;
      targetLookY = 0;
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // Responsive ResizeObserver
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 80);
      const h = Math.max(Math.round(entry.contentRect.height), 80);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Pre-allocated animation state (zero per-frame heap allocations)
    let rafId = 0;
    let softwareTimerId = 0;
    let disposed = false;
    let blinkTimer = 0;
    let lastTime = performance.now();
    let firstFrame = true;
    const gl2 = isSoftwareGl ? renderer.getContext() : null;
    const isWebGL2 = Boolean(gl2 && typeof WebGL2RenderingContext !== 'undefined' && gl2 instanceof WebGL2RenderingContext);

    const renderFrame = (now: number) => {
      if (disposed) return;
      if (firstFrame) {
        firstFrame = false;
        lastTime = now;
      }
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.08));
      lastTime = now;
      const elapsed = now * 0.001;

      const { mood: curMood, accessory: curAcc, animated: curAnim, isSpeaking: curSpeak, showParticles: curParticles } =
        livePropsRef.current;

      // Sync visible mood props & expressions cleanly
      const useClosedEyes = curMood === 'celebrating' || curMood === 'greeting' || curMood === 'resting' || curMood === 'sleepy';
      openEyesGroup.visible = !useClosedEyes;
      closedEyesGroup.visible = useClosedEyes;
      if (curMood === 'resting' || curMood === 'sleepy') {
        leftClosedArc.rotation.z = Math.PI;
        rightClosedArc.rotation.z = Math.PI;
      } else {
        leftClosedArc.rotation.z = 0;
        rightClosedArc.rotation.z = 0;
      }

      const useOpenSmile = curSpeak || curMood === 'greeting' || curMood === 'celebrating' || curMood === 'active';
      smileMesh.visible = !useOpenSmile;
      openMouthMesh.visible = useOpenSmile;
      if (curSpeak && curAnim) {
        openMouthMesh.scale.y = 0.65 + Math.abs(Math.sin(elapsed * 14)) * 0.6;
      } else {
        openMouthMesh.scale.y = 0.85;
      }

      headphonesGroup.visible = curAcc === 'focus_headphones';
      laptopGroup.visible = curMood === 'focused';
      mugGroup.visible = curMood === 'resting';
      bottleGroup.visible = curMood === 'active';
      heartMesh.visible = curMood === 'encouraging';
      star1.visible = curMood === 'greeting' || curMood === 'encouraging';
      star2.visible = curMood === 'greeting';
      thoughtGroup.visible = curMood === 'thinking';
      moonMesh.visible = curMood === 'sleepy';
      pillowMesh.visible = curMood === 'sleepy';
      confettiGroup.visible = Boolean(curParticles && curMood === 'celebrating');

      // Blink every ~3.5s
      if (!useClosedEyes && curAnim) {
        blinkTimer += dt;
        const cycle = blinkTimer % 3.6;
        const blinkScale = cycle > 3.45 ? Math.max(0.12, Math.abs(Math.cos(((cycle - 3.45) / 0.15) * Math.PI))) : 1;
        leftEyeRig.scale.y = blinkScale;
        rightEyeRig.scale.y = blinkScale;
      } else {
        leftEyeRig.scale.y = 1;
        rightEyeRig.scale.y = 1;
      }

      // Smooth pointer look + subtle mood pose
      currentLookX = THREE.MathUtils.damp(currentLookX, targetLookX, 6, dt);
      currentLookY = THREE.MathUtils.damp(currentLookY, targetLookY, 6, dt);

      const floatAmp = curAnim ? (curMood === 'celebrating' ? 0.06 : 0.03) : 0;
      root.position.y = Math.sin(elapsed * 2.1) * floatAmp;

      // Head tilt & rotation per mood
      let targetHeadRotZ = 0;
      let targetHeadRotX = -currentLookY * 0.14;
      let targetHeadRotY = currentLookX * 0.24;

      if (curMood === 'thinking') {
        targetHeadRotZ = -0.1;
        targetHeadRotY += 0.12;
      } else if (curMood === 'focused') {
        targetHeadRotY += 0.08;
        targetHeadRotX += 0.02;
      } else if (curMood === 'sleepy') {
        targetHeadRotZ = 0.08;
        targetHeadRotX += 0.09;
      }

      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadRotX, 7, dt);
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadRotY, 7, dt);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadRotZ, 7, dt);

      // Torso subtle follow
      root.rotation.y = THREE.MathUtils.damp(root.rotation.y, currentLookX * 0.12, 4.5, dt);

      // Arm Poses per Mood
      let lArmZ = 0.08;
      let lArmX = 0;
      let rArmZ = -0.08;
      let rArmX = 0;

      if (curMood === 'greeting') {
        rArmZ = -2.35 + (curAnim ? Math.sin(elapsed * 6.5) * 0.24 : 0);
        rArmX = -0.25;
      } else if (curMood === 'celebrating') {
        lArmZ = 2.45 + (curAnim ? Math.sin(elapsed * 5.2) * 0.12 : 0);
        rArmZ = -2.45 - (curAnim ? Math.sin(elapsed * 5.2) * 0.12 : 0);
      } else if (curMood === 'thinking') {
        rArmX = -1.15;
        rArmZ = -0.58;
      } else if (curMood === 'encouraging') {
        rArmX = -0.95;
        rArmZ = -0.55;
      } else if (curMood === 'focused') {
        lArmX = -0.86;
        lArmZ = 0.16;
        rArmX = -0.86;
        rArmZ = -0.14;
      } else if (curMood === 'resting') {
        rArmX = -0.82;
        rArmZ = -0.45;
      } else if (curMood === 'active') {
        rArmX = -0.85;
        rArmZ = -0.45;
      }

      leftArmGroup.rotation.z = THREE.MathUtils.damp(leftArmGroup.rotation.z, lArmZ, 8, dt);
      leftArmGroup.rotation.x = THREE.MathUtils.damp(leftArmGroup.rotation.x, lArmX, 8, dt);
      rightArmGroup.rotation.z = THREE.MathUtils.damp(rightArmGroup.rotation.z, rArmZ, 8, dt);
      rightArmGroup.rotation.x = THREE.MathUtils.damp(rightArmGroup.rotation.x, rArmX, 8, dt);

      // Animate floating mood props
      if (curAnim) {
        heartMesh.position.y = 0.25 + Math.sin(elapsed * 2.8) * 0.05;
        heartMesh.rotation.y = Math.sin(elapsed * 1.8) * 0.25;
        star1.rotation.z = elapsed * 0.8;
        star2.rotation.z = -elapsed * 0.9;
        thoughtGroup.position.y = Math.sin(elapsed * 2.0) * 0.04;
        moonMesh.position.y = 0.84 + Math.sin(elapsed * 1.5) * 0.04;
        for (let i = 0; i < confettiPieces.length; i++) {
          const piece = confettiPieces[i];
          piece.rotation.x = elapsed * 2.2 + i;
          piece.rotation.y = elapsed * 1.7 + i;
          piece.position.y = 0.35 + ((i % 3) * 0.26) + Math.sin(elapsed * 3.0 + i) * 0.06;
        }
      }

      renderer.render(scene, camera);

      // Frame pacing (hardware RAF vs software-GL fenceSync pacing)
      if (isSoftwareGl && isWebGL2 && gl2) {
        const wgl2 = gl2 as WebGL2RenderingContext;
        const sync = wgl2.fenceSync(wgl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          wgl2.flush();
          const poll = () => {
            if (disposed) {
              wgl2.deleteSync(sync);
              return;
            }
            const status = wgl2.clientWaitSync(sync, 0, 0);
            if (status === wgl2.TIMEOUT_EXPIRED) {
              softwareTimerId = window.setTimeout(poll, 16);
              return;
            }
            wgl2.deleteSync(sync);
            softwareTimerId = window.setTimeout(() => {
              rafId = window.requestAnimationFrame(renderFrame);
            }, 64);
          };
          softwareTimerId = window.setTimeout(poll, 32);
          return;
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    // Paint initial pose synchronously so the canvas is never empty on first frame or mood switch
    renderFrame(performance.now());

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(softwareTimerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [outfit, accessory]);

  if (webglFailed) {
    return null;
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full bg-transparent ${className}`}
      aria-hidden="true"
    />
  );
};
