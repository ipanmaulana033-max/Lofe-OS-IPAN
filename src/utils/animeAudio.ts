import type { AvatarMood } from '../types/lifeos';

const audioCache = new Map<string, string>();
let activeAudioElement: HTMLAudioElement | null = null;
let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new Ctx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

export function playAnimeSfx(type: 'complete' | 'quest' | 'pop' | 'levelup', enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes =
    type === 'quest' || type === 'levelup'
      ? [523.25, 659.25, 783.99, 1046.5]
      : type === 'complete'
        ? [587.33, 880]
        : [660];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'pop' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.07);

    gain.gain.setValueAtTime(0.001, now + idx * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.07 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.07);
    osc.stop(now + idx * 0.07 + 0.24);
  });
}

export function stopAnimeVoice() {
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakAnimeVoice(params: {
  text: string;
  mood: AvatarMood;
  enabled: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<{ source: 'gemini-tts' | 'browser-tts' | 'skipped' }> {
  const { text, mood, enabled, onStart, onEnd } = params;
  if (!enabled || !text.trim()) {
    onEnd?.();
    return { source: 'skipped' };
  }

  stopAnimeVoice();

  const cacheKey = `${mood}::${text.slice(0, 220)}`;
  let base64Audio = audioCache.get(cacheKey);

  if (!base64Audio) {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 240), mood }),
      });
      if (response.ok) {
        const json = (await response.json()) as { audioBase64?: string };
        if (json.audioBase64) {
          base64Audio = json.audioBase64;
          audioCache.set(cacheKey, base64Audio);
        }
      }
    } catch {
      // Fallback smoothly to browser Web Speech synthesis below
    }
  }

  if (base64Audio) {
    return new Promise((resolve) => {
      const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
      activeAudioElement = audio;
      audio.onplay = () => onStart?.();
      audio.onended = () => {
        if (activeAudioElement === audio) activeAudioElement = null;
        onEnd?.();
        resolve({ source: 'gemini-tts' });
      };
      audio.onerror = () => {
        if (activeAudioElement === audio) activeAudioElement = null;
        onEnd?.();
        resolve({ source: 'skipped' });
      };
      audio.play().catch(() => {
        onEnd?.();
        resolve({ source: 'skipped' });
      });
    });
  }

  // Browser Web Speech fallback for environments without GEMINI_API_KEY
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.pitch = mood === 'sleepy' || mood === 'resting' ? 0.96 : 1.12;
      utterance.rate = mood === 'celebrating' ? 1.08 : 1.02;
      utterance.onstart = () => onStart?.();
      utterance.onend = () => {
        onEnd?.();
        resolve({ source: 'browser-tts' });
      };
      utterance.onerror = () => {
        onEnd?.();
        resolve({ source: 'skipped' });
      };
      window.speechSynthesis.speak(utterance);
    });
  }

  onEnd?.();
  return { source: 'skipped' };
}
