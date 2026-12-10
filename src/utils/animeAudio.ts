import type { AvatarMood } from '../types/lifeos';

let activeUtterance: SpeechSynthesisUtterance | null = null;
let sharedAudioContext: AudioContext | null = null;
let playbackRequestId = 0;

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
  playbackRequestId += 1;
  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

function selectPreferredIndonesianVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;
  const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('id'));
  const preferred =
    idVoices.find((v) => /gadis|ardi|google|natural|damayanti/i.test(v.name)) ||
    idVoices[0];
  return preferred || voices.find((v) => v.default) || voices[0];
}

async function resolveVoicesWithWarmup(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) return immediate;

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 250);
  });
}

export async function speakAnimeVoice(params: {
  text: string;
  mood: AvatarMood;
  enabled: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<{
  source: 'browser-tts' | 'chime-fallback' | 'skipped';
  error?: string;
}> {
  const { text, mood, enabled, onStart, onEnd } = params;
  const cleanText = text.replace(/[*_`#<>]/g, '').trim();
  if (!enabled || !cleanText) {
    onEnd?.();
    return { source: 'skipped' };
  }

  stopAnimeVoice();
  const currentReqId = playbackRequestId;

  // Unlock AudioContext immediately on user gesture so fallback chimes work smoothly
  getAudioContext();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const voices = await resolveVoicesWithWarmup();
    if (currentReqId !== playbackRequestId) {
      return { source: 'skipped' };
    }

    return new Promise((resolve) => {
      let settled = false;
      let started = false;
      const finish = (
        src: 'browser-tts' | 'chime-fallback' | 'skipped',
        err?: string,
      ) => {
        if (settled) return;
        settled = true;
        activeUtterance = null;
        onEnd?.();
        resolve({ source: src, error: err });
      };

      try {
        const utterance = new SpeechSynthesisUtterance(cleanText.slice(0, 280));
        activeUtterance = utterance;
        utterance.lang = 'id-ID';
        const chosenVoice = selectPreferredIndonesianVoice(voices);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }
        utterance.volume = 1.0;
        utterance.pitch = mood === 'sleepy' || mood === 'resting' ? 0.96 : 1.06;
        utterance.rate = mood === 'celebrating' ? 1.04 : 0.98;

        // Guard against sandboxed iframes or browsers without installed TTS voices
        const startGuardTimer = window.setTimeout(() => {
          if (!started && !settled) {
            playAnimeSfx('complete', true);
            finish('chime-fallback');
          }
        }, 1400);

        const safetyTimer = window.setTimeout(() => {
          finish('browser-tts');
        }, 12000);

        utterance.onstart = () => {
          started = true;
          window.clearTimeout(startGuardTimer);
          onStart?.();
        };
        utterance.onend = () => {
          window.clearTimeout(startGuardTimer);
          window.clearTimeout(safetyTimer);
          finish('browser-tts');
        };
        utterance.onerror = () => {
          window.clearTimeout(startGuardTimer);
          window.clearTimeout(safetyTimer);
          playAnimeSfx('complete', true);
          finish('chime-fallback');
        };

        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        playAnimeSfx('complete', true);
        finish('chime-fallback');
      }
    });
  }

  playAnimeSfx('complete', true);
  onEnd?.();
  return { source: 'chime-fallback' };
}
