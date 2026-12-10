import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(280),
  mood: z.string().trim().max(32).default('encouraging'),
});

const serverAudioCache = new Map<string, string>();
const MAX_SERVER_CACHE_ENTRIES = 32;
let rateLimitedUntilMs = 0;

function cacheServerAudio(key: string, wavBase64: string) {
  if (serverAudioCache.has(key)) {
    serverAudioCache.delete(key);
  } else if (serverAudioCache.size >= MAX_SERVER_CACHE_ENTRIES) {
    const oldestKey = serverAudioCache.keys().next().value;
    if (oldestKey) serverAudioCache.delete(oldestKey);
  }
  serverAudioCache.set(key, wavBase64);
}

let cachedTtsAi: GoogleGenAI | null = null;
function getTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedTtsAi) {
    // speechMetadata and speechConfig require apiVersion: "v1beta"
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

function getStyleForMood(mood: string): string {
  switch (mood) {
    case 'celebrating':
      return 'Ecstatic, bright, cheerful young male anime protagonist voice actor (seiyuu style), joyful celebration tone, warm Indonesian.';
    case 'greeting':
      return 'Warm, bright, energetic morning anime companion voice actor (seiyuu style), friendly smiling tone, clear Indonesian.';
    case 'resting':
    case 'sleepy':
      return 'Gentle, calm, soothing young male anime companion voice actor, relaxed evening warmth, soft Indonesian.';
    case 'thinking':
      return 'Curious, playful, thoughtful young male anime companion voice actor, warm conversational Indonesian.';
    default:
      return 'Cheerful, encouraging, warm young male anime companion voice actor (seiyuu style), expressive Indonesian.';
  }
}

function ensureWavBase64(base64Data: string, mimeType?: string): string {
  const rawBuf = Buffer.from(base64Data, 'base64');
  const hasRiffHeader =
    rawBuf.length >= 12 &&
    rawBuf.toString('ascii', 0, 4) === 'RIFF' &&
    rawBuf.toString('ascii', 8, 12) === 'WAVE';
  if (hasRiffHeader) {
    return base64Data;
  }

  // Wrap raw L16 PCM (default 24kHz mono 16-bit LE) into a standard RIFF WAV container
  const rateMatch = mimeType?.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = rawBuf.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, rawBuf]).toString('base64');
}

export async function handleTtsRequest(rawBody: unknown): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const parsed = TtsRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: { error: 'Teks suara tidak valid.' },
    };
  }

  const ttsAi = getTtsClient();
  if (!ttsAi) {
    return {
      status: 200,
      body: {
        code: 'MISSING_API_KEY',
        error: 'Layanan suara Gemini belum dikonfigurasi (GEMINI_API_KEY tidak tersedia).',
        audioBase64: null,
        fallback: true,
      },
    };
  }

  const cleanText = parsed.data.text.replace(/[*_`#<>]/g, '').trim();
  const cacheKey = `${parsed.data.mood}::${cleanText}`;

  const cachedWav = serverAudioCache.get(cacheKey);
  if (cachedWav) {
    return {
      status: 200,
      body: {
        audioBase64: cachedWav,
        mimeType: 'audio/wav',
        cached: true,
      },
    };
  }

  if (Date.now() < rateLimitedUntilMs) {
    return {
      status: 200,
      body: {
        code: 'QUOTA_EXCEEDED',
        error:
          'Kuota harian gratis suara Gemini TTS (10/hari) sedang penuh. Aktifkan API key berbayar di Settings > Secrets atau gunakan suara browser.',
        audioBase64: null,
        fallback: true,
      },
    };
  }

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: getStyleForMood(parsed.data.mood),
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const inlinePart = parts.find((part) => Boolean(part.inlineData?.data));
    const base64Audio = inlinePart?.inlineData?.data;
    const mimeType = inlinePart?.inlineData?.mimeType;

    if (!base64Audio) {
      return {
        status: 200,
        body: {
          code: 'EMPTY_AUDIO',
          error: 'Model suara tidak mengembalikan data audio, beralih ke suara browser.',
          audioBase64: null,
          fallback: true,
        },
      };
    }

    const wavBase64 = ensureWavBase64(base64Audio, mimeType);
    cacheServerAudio(cacheKey, wavBase64);

    return {
      status: 200,
      body: {
        audioBase64: wavBase64,
        mimeType: 'audio/wav',
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal memproses suara Gemini TTS.';
    const isQuotaExceeded =
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      /quota exceeded/i.test(msg);

    if (isQuotaExceeded) {
      rateLimitedUntilMs = Date.now() + 5 * 60 * 1000;
      console.warn('[TTS Quota]: Free tier daily limit reached; switching clients to fallback.');
      return {
        status: 200,
        body: {
          code: 'QUOTA_EXCEEDED',
          error:
            'Kuota harian gratis suara Gemini TTS (10/hari) telah tercapai. Anda bisa memakai API key berbayar di Settings > Secrets.',
          audioBase64: null,
          fallback: true,
        },
      };
    }

    const isKeyError =
      msg.includes('403') ||
      msg.includes('PERMISSION_DENIED') ||
      msg.includes('API_KEY_INVALID');

    if (isKeyError) {
      console.warn('[TTS Auth]: API key permission or validity issue.');
      return {
        status: 200,
        body: {
          code: 'API_KEY_ISSUE',
          error: 'Periksa API key Gemini Anda di panel Settings > Secrets.',
          audioBase64: null,
          fallback: true,
        },
      };
    }

    console.warn('[TTS Warning]:', msg);
    return {
      status: 200,
      body: {
        code: 'UPSTREAM_UNAVAILABLE',
        error: 'Layanan suara Gemini sedang sibuk, beralih ke suara browser.',
        audioBase64: null,
        fallback: true,
      },
    };
  }
}
