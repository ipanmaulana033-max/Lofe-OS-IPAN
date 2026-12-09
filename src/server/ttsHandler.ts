import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(280),
  mood: z.string().trim().max(32).default('encouraging'),
});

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
      body: { audioBase64: null, fallback: true },
    };
  }

  const cleanText = parsed.data.text.replace(/[*_`#<>]/g, '').trim();

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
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

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return {
        status: 200,
        body: { audioBase64: null, fallback: true },
      };
    }

    return {
      status: 200,
      body: {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      },
    };
  } catch {
    return {
      status: 200,
      body: { audioBase64: null, fallback: true },
    };
  }
}
