import { FunctionDeclaration, GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { z } from 'zod';
import { detectScheduleConflicts } from '../utils/productivityRules';
import type { AssistantActionResult, AvatarMood } from '../types/lifeos';

const RequestSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  provider: z.enum(['gemini', 'deepseek']).default('gemini'),
  timezone: z.string().trim().min(1).max(64).default('Asia/Jakarta'),
  currentLocalDate: z.string().trim().min(8).max(32),
  displayName: z.string().trim().max(80).default('Rekan'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1500),
      }),
    )
    .max(10)
    .default([]),
  context: z.object({
    tasks: z
      .array(
        z.object({
          title: z.string(),
          priority: z.string(),
          status: z.string(),
          category: z.string(),
          dueDate: z.string().nullable(),
          isDailyFocus: z.boolean(),
        }),
      )
      .max(25)
      .default([]),
    projects: z
      .array(
        z.object({
          name: z.string(),
          category: z.string(),
          nextAction: z.string().nullable(),
          targetDate: z.string().nullable(),
        }),
      )
      .max(15)
      .default([]),
    calendarEvents: z
      .array(
        z.object({
          title: z.string(),
          date: z.string(),
          startTime: z.string(),
          endTime: z.string(),
        }),
      )
      .max(20)
      .default([]),
    publicRoutines: z
      .array(
        z.object({
          name: z.string(),
          localTime: z.string(),
        }),
      )
      .max(10)
      .default([]),
    memories: z
      .array(
        z.object({
          type: z.string(),
          content: z.string(),
        }),
      )
      .max(15)
      .default([]),
  }),
});

const CreateTaskArgsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  priority: z.enum(['P1', 'P2', 'P3', 'P4']).default('P3'),
  category: z.string().trim().min(1).max(60).default('Work'),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dueTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  estimatedMinutes: z.number().int().min(5).max(480).optional(),
  projectName: z.string().trim().max(120).optional(),
});

const CreateProposalArgsSchema = z.object({
  title: z.string().trim().min(1).max(180),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

const SaveMemoryArgsSchema = z.object({
  memoryType: z.enum(['profile', 'routine', 'project', 'preference', 'summary', 'inference']),
  content: z.string().trim().min(1).max(400),
});

const createTaskDeclaration: FunctionDeclaration = {
  name: 'create_task',
  description:
    'Membuat tugas baru saat pengguna jelas meminta membuat tugas atau pengingat to-do. JANGAN mengarang dueDate jika pengguna tidak menyebutkannya.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Judul tugas yang jelas dan ringkas.' },
      priority: {
        type: Type.STRING,
        description: 'Prioritas tugas: P1 (penting & mendesak), P2 (penting), P3 (sedang), P4 (opsional).',
      },
      category: {
        type: Type.STRING,
        description: 'Kategori area hidup, misal Work, Personal Projects, Career & Learning, Health & Routine.',
      },
      dueDate: {
        type: Type.STRING,
        description: 'Tanggal jatuh tempo YYYY-MM-DD hanya jika pengguna menyebutkannya secara eksplisit atau relatif jelas (misal besok).',
      },
      dueTime: {
        type: Type.STRING,
        description: 'Jam HH:MM hanya jika disebut pengguna.',
      },
      estimatedMinutes: {
        type: Type.INTEGER,
        description: 'Estimasi durasi dalam menit jika disebut.',
      },
      projectName: {
        type: Type.STRING,
        description: 'Nama proyek terkait jika ada.',
      },
    },
    required: ['title'],
  },
};

const createScheduleProposalDeclaration: FunctionDeclaration = {
  name: 'create_schedule_proposal',
  description:
    'Membuat USULAN JADWAL kalender (bukan menyimpan langsung). Gunakan saat pengguna ingin menjadwalkan meeting/agenda pada tanggal dan jam tertentu.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Judul agenda.' },
      date: { type: Type.STRING, description: 'Tanggal format YYYY-MM-DD.' },
      startTime: { type: Type.STRING, description: 'Jam mulai format HH:MM (24 jam).' },
      endTime: { type: Type.STRING, description: 'Jam selesai format HH:MM (24 jam). Default +60 menit jika tidak disebut.' },
    },
    required: ['title', 'date', 'startTime', 'endTime'],
  },
};

const saveMemoryDeclaration: FunctionDeclaration = {
  name: 'save_memory_candidate',
  description: 'Menyimpan preferensi eksplisit atau keputusan proyek baru yang bermanfaat jangka panjang.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      memoryType: {
        type: Type.STRING,
        description: 'Salah satu dari: profile, routine, project, preference, summary, inference.',
      },
      content: { type: Type.STRING, description: 'Ringkasan memori terstruktur.' },
    },
    required: ['memoryType', 'content'],
  },
};

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

function buildSystemInstruction(parsed: z.infer<typeof RequestSchema>): string {
  return [
    `Kamu adalah AI Buddy LIFE OS — rekan produktivitas pribadi bergaya anime yang ceria, hangat, suportif, dan bebas rasa bersalah (guilt-free) untuk ${parsed.displayName}.`,
    `Tanggal lokal saat ini: ${parsed.currentLocalDate} (Timezone: ${parsed.timezone}).`,
    `Aturan wajib:`,
    `1. Jawab ringkas, jelas, dalam bahasa Indonesia yang natural dan penuh semangat positif (tanpa terkesan kekanak-kanakan atau menghakimi).`,
    `2. Jika pengguna meminta membuat tugas (misal "Besok saya harus menyiapkan draft KPI 2027"), panggil tool create_task. JANGAN mengarang tanggal atau jam jika tidak disebutkan.`,
    `3. Jika pengguna meminta menjadwalkan agenda di kalender, kamu TIDAK BOLEH mengaku sudah menyimpannya ke kalender. Panggil tool create_schedule_proposal untuk membuat proposal menunggu konfirmasi pengguna. Jika tanggal atau jam masih ambigu, ajukan SATU pertanyaan klarifikasi singkat tanpa memanggil tool.`,
    `4. Berikan alasan singkat pada setiap rekomendasi prioritas.`,
    `5. Jangan pernah mengarang tugas, agenda, atau fakta di luar konteks berikut:`,
    `Konteks Pengguna: ${JSON.stringify(parsed.context)}`,
  ].join('\n');
}

function inferAvatarMood(actions: AssistantActionResult[], text: string): AvatarMood {
  if (actions.some((a) => a.type === 'task.created')) return 'celebrating';
  if (actions.some((a) => a.type === 'schedule.proposed')) return 'thinking';
  if (/istirahat|santai|malam|rehat/i.test(text)) return 'resting';
  if (/fokus|prioritas|langkah/i.test(text)) return 'focused';
  return 'encouraging';
}

function extractShortVoiceLine(text: string): string {
  const clean = text.replace(/[*_`#>-]/g, '').replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const firstTwo = sentences.slice(0, 2).join(' ');
  return firstTwo.slice(0, 180) || 'Yosh! Ayo kita jalani hari ini dengan tenang dan fokus!';
}

export async function handleAssistantRequest(rawBody: unknown): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const parsedResult = RequestSchema.safeParse(rawBody);
  if (!parsedResult.success) {
    return {
      status: 400,
      body: {
        error: 'Permintaan tidak valid.',
        details: parsedResult.error.flatten(),
      },
    };
  }

  const parsed = parsedResult.data;

  if (parsed.provider === 'deepseek') {
    const deepseekKey = process.env.DEEPSEEK_API_KEY;
    if (!deepseekKey) {
      return {
        status: 503,
        body: {
          error:
            'DEEPSEEK_API_KEY belum dikonfigurasi di server. Silakan pilih Gemini sebagai penyedia AI utama.',
        },
      };
    }

    try {
      const dsResponse = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${deepseekKey}`,
        },
        body: JSON.stringify({
          model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
          messages: [
            { role: 'system', content: buildSystemInstruction(parsed) },
            ...parsed.history.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: parsed.message },
          ],
          temperature: 0.4,
        }),
      });

      if (!dsResponse.ok) {
        const errText = await dsResponse.text();
        return {
          status: dsResponse.status,
          body: { error: `DeepSeek API error: ${errText.slice(0, 200)}` },
        };
      }

      const dsJson = (await dsResponse.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const replyText =
        dsJson.choices?.[0]?.message?.content?.trim() ||
        'Maaf, DeepSeek tidak mengembalikan teks respons.';

      return {
        status: 200,
        body: {
          text: replyText,
          provider: 'deepseek',
          actions: [],
          avatarMood: inferAvatarMood([], replyText),
          voiceLine: extractShortVoiceLine(replyText),
        },
      };
    } catch (err) {
      return {
        status: 502,
        body: {
          error: err instanceof Error ? err.message : 'Gagal terhubung ke DeepSeek API.',
        },
      };
    }
  }

  // Primary Gemini Provider
  const ai = getAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error:
          'GEMINI_API_KEY belum tersedia di server. Pastikan kunci API sudah diatur di Settings > Secrets.',
      },
    };
  }

  try {
    const contents = [
      ...parsed.history.map((h) => ({
        role: h.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: h.content }],
      })),
      { role: 'user' as const, parts: [{ text: parsed.message }] },
    ];

    const tools = [
      {
        functionDeclarations: [
          createTaskDeclaration,
          createScheduleProposalDeclaration,
          saveMemoryDeclaration,
        ],
      },
    ];

    const firstResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction: buildSystemInstruction(parsed),
        tools,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const actions: AssistantActionResult[] = [];
    const functionCalls = firstResp.functionCalls ?? [];

    if (functionCalls.length > 0 && firstResp.candidates?.[0]?.content) {
      const toolResponseParts = [];

      for (const call of functionCalls) {
        if (call.name === 'create_task') {
          const valid = CreateTaskArgsSchema.safeParse(call.args);
          if (valid.success) {
            actions.push({ type: 'task.created', task: valid.data });
            toolResponseParts.push({
              functionResponse: {
                id: call.id,
                name: 'create_task',
                response: { ok: true, createdTask: valid.data },
              },
            });
          } else {
            toolResponseParts.push({
              functionResponse: {
                id: call.id,
                name: 'create_task',
                response: { ok: false, error: 'Argumen tugas tidak lengkap.' },
              },
            });
          }
        } else if (call.name === 'create_schedule_proposal') {
          const valid = CreateProposalArgsSchema.safeParse(call.args);
          if (valid.success) {
            const conflictSummary = detectScheduleConflicts(
              valid.data.date,
              valid.data.startTime,
              valid.data.endTime,
              parsed.context.calendarEvents,
            );
            const proposal = {
              ...valid.data,
              conflictSummary: conflictSummary ?? undefined,
            };
            actions.push({ type: 'schedule.proposed', proposal });
            toolResponseParts.push({
              functionResponse: {
                id: call.id,
                name: 'create_schedule_proposal',
                response: {
                  ok: true,
                  proposalStatus: 'pending_user_confirmation',
                  conflictSummary,
                },
              },
            });
          } else {
            toolResponseParts.push({
              functionResponse: {
                id: call.id,
                name: 'create_schedule_proposal',
                response: { ok: false, error: 'Format tanggal/jam usulan jadwal belum lengkap.' },
              },
            });
          }
        } else if (call.name === 'save_memory_candidate') {
          const valid = SaveMemoryArgsSchema.safeParse(call.args);
          if (valid.success) {
            actions.push({ type: 'memory.suggested', memory: valid.data });
            toolResponseParts.push({
              functionResponse: {
                id: call.id,
                name: 'save_memory_candidate',
                response: { ok: true, saved: valid.data },
              },
            });
          }
        }
      }

      if (toolResponseParts.length > 0) {
        const followUp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            ...contents,
            firstResp.candidates[0].content,
            { role: 'user', parts: toolResponseParts },
          ],
          config: {
            systemInstruction: buildSystemInstruction(parsed),
            tools,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        const finalText =
          followUp.text?.trim() ||
          'Siap! Permintaan Anda sudah diproses. Silakan cek kartu tindakan di bawah ini.';
        return {
          status: 200,
          body: {
            text: finalText,
            provider: 'gemini',
            actions,
            avatarMood: inferAvatarMood(actions, finalText),
            voiceLine: extractShortVoiceLine(finalText),
          },
        };
      }
    }

    const replyText =
      firstResp.text?.trim() ||
      'Hai! Saya siap membantu merapikan prioritas atau jadwal Anda hari ini.';

    return {
      status: 200,
      body: {
        text: replyText,
        provider: 'gemini',
        actions,
        avatarMood: inferAvatarMood(actions, replyText),
        voiceLine: extractShortVoiceLine(replyText),
      },
    };
  } catch (err) {
    return {
      status: 500,
      body: {
        error:
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan saat memproses permintaan Gemini.',
      },
    };
  }
}
