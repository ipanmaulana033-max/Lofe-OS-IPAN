import type {
  AvatarAccessory,
  AvatarMood,
  AvatarOutfit,
  CalendarEvent,
  CustomReminder,
  Habit,
  HabitLog,
  MemoryItem,
  Project,
  RecommendationItem,
  Task,
  TaskPriority,
} from '../types/lifeos';

export const PRIORITY_XP: Record<TaskPriority, number> = {
  P1: 50,
  P2: 35,
  P3: 25,
  P4: 15,
};

export const DAILY_QUEST_BONUS_XP = 100;
export const ROUTINE_CHECKIN_XP = 20;
export const DAILY_REVIEW_XP = 40;
export const POMODORO_SESSION_XP = 30;

export const POMODORO_PRESETS = {
  classic: {
    key: 'classic' as const,
    label: 'Klasik 25/5',
    description: '25 mnt fokus · 5 mnt jeda · 15 mnt jeda panjang',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
  },
  deep: {
    key: 'deep' as const,
    label: 'Deep Work 50/10',
    description: '50 mnt fokus · 10 mnt jeda · 20 mnt jeda panjang',
    focusMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
  },
  sprint: {
    key: 'sprint' as const,
    label: 'Sprint 15/3',
    description: '15 mnt fokus · 3 mnt jeda · 10 mnt jeda panjang',
    focusMinutes: 15,
    shortBreakMinutes: 3,
    longBreakMinutes: 10,
  },
} as const;

export const COMPANION_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_w2i1wyw2i1wyw2i1_6a9774ee.jpeg';
export const COMPANION_SHEET_DIMENSIONS = { width: 2688, height: 1512 } as const;

export interface CompanionMoodSpec {
  id: AvatarMood;
  displayName: string;
  grid: { row: 1 | 2; col: 1 | 2 | 3 | 4 } | null;
  primaryAccent: string;
  secondaryAccent: string;
  auraGradient: [string, string];
  recommendedOutfit: AvatarOutfit;
}

export const COMPANION_MOOD_SPEC: Record<AvatarMood, CompanionMoodSpec> = {
  neutral: {
    id: 'neutral',
    displayName: 'Supportive Neutral (Baseline)',
    grid: { row: 1, col: 1 },
    primaryAccent: '#8172E8',
    secondaryAccent: '#FFF7EA',
    auraGradient: ['#FFF7EA', '#EEEAF2'],
    recommendedOutfit: 'casual_henley',
  },
  greeting: {
    id: 'greeting',
    displayName: 'Cheerful Greeting',
    grid: { row: 1, col: 2 },
    primaryAccent: '#FFD477',
    secondaryAccent: '#8172E8',
    auraGradient: ['#FFF7EA', '#FFD477'],
    recommendedOutfit: 'casual_henley',
  },
  thinking: {
    id: 'thinking',
    displayName: 'Curious Thinking',
    grid: { row: 1, col: 3 },
    primaryAccent: '#8172E8',
    secondaryAccent: '#8FC5F7',
    auraGradient: ['#EEEAF2', '#8FC5F7'],
    recommendedOutfit: 'graphic_tee_olive',
  },
  encouraging: {
    id: 'encouraging',
    displayName: 'Supportive Encouraging',
    grid: { row: 1, col: 4 },
    primaryAccent: '#FFA69E',
    secondaryAccent: '#83D5B7',
    auraGradient: ['#FFF7EA', '#FFA69E'],
    recommendedOutfit: 'graphic_tee_black',
  },
  celebrating: {
    id: 'celebrating',
    displayName: 'Joyful Celebrating',
    grid: { row: 2, col: 1 },
    primaryAccent: '#FFD477',
    secondaryAccent: '#F4AFCF',
    auraGradient: ['#FFD477', '#F4AFCF'],
    recommendedOutfit: 'casual_henley',
  },
  focused: {
    id: 'focused',
    displayName: 'Calm Focused',
    grid: { row: 2, col: 2 },
    primaryAccent: '#8172E8',
    secondaryAccent: '#8FC5F7',
    auraGradient: ['#FFF7EA', '#8172E8'],
    recommendedOutfit: 'casual_henley',
  },
  resting: {
    id: 'resting',
    displayName: 'Cozy Resting',
    grid: { row: 2, col: 3 },
    primaryAccent: '#FFA69E',
    secondaryAccent: '#FFD477',
    auraGradient: ['#FFF7EA', '#FFA69E'],
    recommendedOutfit: 'pastel_cardigan',
  },
  active: {
    id: 'active',
    displayName: 'Energetic Active',
    grid: { row: 2, col: 4 },
    primaryAccent: '#83D5B7',
    secondaryAccent: '#8FC5F7',
    auraGradient: ['#FFF7EA', '#83D5B7'],
    recommendedOutfit: 'sporty_active',
  },
  sleepy: {
    id: 'sleepy',
    displayName: 'Cozy Sleepy',
    grid: null,
    primaryAccent: '#8172E8',
    secondaryAccent: '#8FC5F7',
    auraGradient: ['#EEEAF2', '#8172E8'],
    recommendedOutfit: 'cozy_pajamas',
  },
};

// Measured card geometry inside the 2688x1512 4x2 Asset Sheet
const SHEET_COL_CENTERS: Record<1 | 2 | 3 | 4, number> = {
  1: 400,
  2: 1029,
  3: 1660,
  4: 2290,
};

const SHEET_ROW_CROP_Y: Record<1 | 2, number> = {
  1: 316,
  2: 894,
};

export const SHEET_CROP_WIDTH = 550;
export const SHEET_CROP_HEIGHT = 462;

export function getAssetSheetCropForMood(mood: AvatarMood): {
  x: number;
  y: number;
  cropWidth: number;
  cropHeight: number;
  sheetWidth: number;
  sheetHeight: number;
} | null {
  const spec = COMPANION_MOOD_SPEC[mood];
  if (!spec.grid) return null;
  const centerX = SHEET_COL_CENTERS[spec.grid.col];
  const cropY = SHEET_ROW_CROP_Y[spec.grid.row];
  return {
    x: centerX - SHEET_CROP_WIDTH / 2,
    y: cropY,
    cropWidth: SHEET_CROP_WIDTH,
    cropHeight: SHEET_CROP_HEIGHT,
    sheetWidth: COMPANION_SHEET_DIMENSIONS.width,
    sheetHeight: COMPANION_SHEET_DIMENSIONS.height,
  };
}

export const MORNING_AFFIRMATIONS: string[] = [
  'Hari ini cukup melangkah dengan tenang — setiap progres kecilmu berarti besar.',
  'Kamu tidak perlu sempurna hari ini, cukup hadir dan selesaikan satu fokus utama dulu.',
  'Energi dan waktumu berharga; pilih prioritas terbaik dan beri ruang untuk rehat.',
  'Langkah pelan yang konsisten selalu mengalahkan terburu-buru. Semangat hari ini!',
  'Kamu punya kemampuan menyelesaikan hal penting hari ini dengan kepala jernih.',
];

export function getAffirmationForDate(dateStr: string): string {
  const dayNum = Number.parseInt(dateStr.replace(/-/g, ''), 10);
  const idx = Number.isNaN(dayNum) ? 0 : dayNum % MORNING_AFFIRMATIONS.length;
  return MORNING_AFFIRMATIONS[idx];
}

export function calculateXpForTask(priority: TaskPriority): number {
  return PRIORITY_XP[priority] ?? 25;
}

export function calculateLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  let floor = 0;
  let step = 100;

  while (safeXp >= floor + step && level < 99) {
    floor += step;
    level += 1;
    step += 50;
  }

  const currentLevelXp = safeXp - floor;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / step) * 100));

  return {
    level,
    currentLevelXp,
    nextLevelXp: step,
    progressPercent,
  };
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map((n) => Number.parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isTimeInQuietHours(
  currentTimeHHMM: string,
  quietStartHHMM: string,
  quietEndHHMM: string,
): boolean {
  const cur = parseTimeToMinutes(currentTimeHHMM);
  const start = parseTimeToMinutes(quietStartHHMM);
  const end = parseTimeToMinutes(quietEndHHMM);
  if (start === end) return false;
  if (start < end) {
    return cur >= start && cur < end;
  }
  // Wraps past midnight (e.g., 22:00 .. 06:00)
  return cur >= start || cur < end;
}

export function getDueRemindersForSlot(params: {
  reminders: CustomReminder[];
  currentTimeHHMM: string;
  currentIsoWeekday: number; // 1 (Mon) .. 7 (Sun)
  quietHoursStart: string;
  quietHoursEnd: string;
  alreadyFiredIds?: Set<string>;
}): CustomReminder[] {
  const inQuiet = isTimeInQuietHours(
    params.currentTimeHHMM,
    params.quietHoursStart,
    params.quietHoursEnd,
  );
  return params.reminders.filter((rem) => {
    if (!rem.enabled) return false;
    if (rem.time !== params.currentTimeHHMM) return false;
    if (!rem.days.includes(params.currentIsoWeekday)) return false;
    if (inQuiet && !rem.ignoreQuietHours) return false;
    if (params.alreadyFiredIds?.has(rem.id)) return false;
    return true;
  });
}

export function formatNotificationPayload(
  reminder: Pick<CustomReminder, 'title' | 'category' | 'message' | 'speechText' | 'isPrivate'>,
  dateStr: string,
): { title: string; body: string; speechText: string } {
  if (reminder.isPrivate) {
    return {
      title: 'LIFE OS · Pengingat Rutinitas',
      body: 'Ada jadwal pribadi yang sudah tiba. Buka aplikasi saat Anda siap.',
      speechText: 'Ada jadwal pengingat pribadi yang sudah tiba.',
    };
  }
  if (reminder.category === 'affirmation') {
    const body = reminder.message?.trim() || getAffirmationForDate(dateStr);
    return {
      title: `LIFE OS · ${reminder.title}`,
      body,
      speechText: reminder.speechText?.trim() || body,
    };
  }
  const body =
    reminder.message?.trim() ||
    'Waktunya check-in jadwal yang Anda atur. Make Every Day Count!';
  return {
    title: `LIFE OS · ${reminder.title}`,
    body,
    speechText: reminder.speechText?.trim() || reminder.message?.trim() || reminder.title,
  };
}

export function detectScheduleConflicts(
  date: string,
  startTime: string,
  endTime: string,
  existingEvents: Pick<CalendarEvent, 'title' | 'date' | 'startTime' | 'endTime'>[],
): string | null {
  const newStart = parseTimeToMinutes(startTime);
  const newEnd = parseTimeToMinutes(endTime);
  if (newEnd <= newStart) {
    return 'Waktu selesai harus lebih besar dari waktu mulai.';
  }

  const conflicts = existingEvents.filter((ev) => {
    if (ev.date !== date) return false;
    const evStart = parseTimeToMinutes(ev.startTime);
    const evEnd = parseTimeToMinutes(ev.endTime);
    return newStart < evEnd && newEnd > evStart;
  });

  if (conflicts.length === 0) return null;
  const names = conflicts.map((c) => `${c.title} (${c.startTime}-${c.endTime})`).join(', ');
  return `Bentrok dengan agenda: ${names}`;
}

export function getUnlockedCosmetics(params: {
  level: number;
  completedTasksCount: number;
  completedDeepFocusCount: number;
  routineCheckinsCount: number;
  dailyQuestsCompleted: number;
}): {
  badges: Array<{ id: string; title: string; description: string; unlocked: boolean }>;
  unlockedOutfits: AvatarOutfit[];
  unlockedAccessories: AvatarAccessory[];
} {
  const badges = [
    {
      id: 'badge_first_step',
      title: 'Langkah Pertama',
      description: 'Menyelesaikan tugas pertama di LIFE OS.',
      unlocked: params.completedTasksCount >= 1,
    },
    {
      id: 'badge_daily_quest_1',
      title: 'Fokus Harian 3/3',
      description: 'Menuntaskan ketiga prioritas utama hari ini.',
      unlocked: params.dailyQuestsCompleted >= 1,
    },
    {
      id: 'badge_weekly_consistency_1',
      title: 'Ritme Konsisten',
      description: 'Mencatat minimal 3 check-in rutinitas.',
      unlocked: params.routineCheckinsCount >= 3,
    },
    {
      id: 'badge_deep_focus_5',
      title: 'Penjaga Prioritas',
      description: 'Menyelesaikan 5 tugas P1 atau P2.',
      unlocked: params.completedDeepFocusCount >= 5,
    },
    {
      id: 'badge_level_3',
      title: 'Bintang Level 3',
      description: 'Mencapai Level 3 melalui progres konsisten.',
      unlocked: params.level >= 3,
    },
  ];

  const unlockedOutfits: AvatarOutfit[] = [
    'casual_henley',
    'graphic_tee_black',
    'graphic_tee_olive',
    'sporty_active',
    'cozy_pajamas',
  ];
  if (params.routineCheckinsCount >= 3) {
    unlockedOutfits.push('pastel_cardigan');
  }

  const unlockedAccessories: AvatarAccessory[] = ['round_glasses', 'smartwatch'];
  if (params.completedDeepFocusCount >= 5) {
    unlockedAccessories.push('focus_headphones');
  }
  if (params.level >= 3) {
    unlockedAccessories.push('star_pin');
  }

  return { badges, unlockedOutfits, unlockedAccessories };
}

export function generateRuleBasedRecommendations(
  tasks: Task[],
  events: CalendarEvent[],
  habits: Habit[],
  todayDate: string,
): RecommendationItem[] {
  const openTasks = tasks.filter((t) => t.status !== 'done' && t.status !== 'archived');
  const sorted = [...openTasks].sort((a, b) => {
    const aOverdue = a.dueDate && a.dueDate < todayDate ? 1 : 0;
    const bOverdue = b.dueDate && b.dueDate < todayDate ? 1 : 0;
    if (aOverdue !== bOverdue) return bOverdue - aOverdue;

    const pWeight: Record<TaskPriority, number> = { P1: 4, P2: 3, P3: 2, P4: 1 };
    return pWeight[b.priority] - pWeight[a.priority];
  });

  const recs: RecommendationItem[] = [];
  for (const t of sorted.slice(0, 3)) {
    let reason = `Prioritas ${t.priority} dengan dampak tinggi hari ini.`;
    if (t.dueDate && t.dueDate < todayDate) {
      reason = 'Melewati tanggal target — selesaikan sebentar atau jadwalkan ulang tanpa beban.';
    } else if (t.dueDate === todayDate) {
      reason = `Jatuh tempo hari ini (${t.priority}) dan cocok masuk Fokus Harian.`;
    } else if (t.isDailyFocus) {
      reason = 'Sudah dipilih dalam 3 Fokus Harian Anda.';
    }
    recs.push({
      id: `rec-${t.id}`,
      title: t.title,
      reason,
      stageLabel: 'Saran awal berbasis aturan',
      taskId: t.id,
    });
  }

  if (recs.length === 0 && events.length > 0) {
    recs.push({
      id: 'rec-agenda',
      title: 'Tinjau agenda hari ini dan siapkan 1 tugas ringan',
      reason: 'Daftar tugas sedang kosong, waktu yang pas untuk merencanakan langkah berikutnya.',
      stageLabel: 'Saran awal berbasis aturan',
    });
  }

  if (habits.some((h) => h.isActive && !h.isPrivate)) {
    const firstPublic = habits.find((h) => h.isActive && !h.isPrivate);
    if (firstPublic && recs.length < 3) {
      recs.push({
        id: `rec-habit-${firstPublic.id}`,
        title: `Jaga ritme: ${firstPublic.name}`,
        reason: `Dijadwalkan pukul ${firstPublic.localTime} untuk menjaga keseimbangan kerja dan kesehatan.`,
        stageLabel: 'Saran awal berbasis aturan',
      });
    }
  }

  return recs.slice(0, 3);
}

/**
 * Strips private health/medication routines and sensitive memories before sending context to AI providers.
 */
export function sanitizeContextForAi(params: {
  tasks: Task[];
  projects: Project[];
  events: CalendarEvent[];
  habits: Habit[];
  memories: MemoryItem[];
}) {
  return {
    tasks: params.tasks
      .filter((t) => t.status !== 'archived')
      .slice(0, 20)
      .map((t) => ({
        title: t.title,
        priority: t.priority,
        status: t.status,
        category: t.category,
        dueDate: t.dueDate || null,
        isDailyFocus: t.isDailyFocus,
      })),
    projects: params.projects
      .filter((p) => p.status === 'active')
      .slice(0, 10)
      .map((p) => ({
        name: p.name,
        category: p.category,
        nextAction: p.nextAction || null,
        targetDate: p.targetDate || null,
      })),
    calendarEvents: params.events.slice(0, 15).map((e) => ({
      title: e.title,
      date: e.date,
      startTime: e.startTime,
      endTime: e.endTime,
    })),
    // Privacy guardrail: never expose private health/medication routines to AI
    publicRoutines: params.habits
      .filter((h) => h.isActive && !h.isPrivate)
      .slice(0, 8)
      .map((h) => ({
        name: h.name,
        localTime: h.localTime,
      })),
    memories: params.memories
      .filter((m) => m.isActive && !m.isSensitive)
      .slice(0, 10)
      .map((m) => ({
        type: m.memoryType,
        content: m.content,
      })),
  };
}

export function getHabitCompletionSummary(habits: Habit[], logs: HabitLog[], todayDate: string) {
  const active = habits.filter((h) => h.isActive);
  const doneTodayIds = new Set(
    logs.filter((l) => l.logDate === todayDate && l.status === 'done').map((l) => l.habitId),
  );
  const doneCount = active.filter((h) => doneTodayIds.has(h.id)).length;
  return {
    totalActive: active.length,
    doneToday: doneCount,
    percent: active.length === 0 ? 0 : Math.round((doneCount / active.length) * 100),
  };
}

export function getHourInTimezone(timezone = 'Asia/Jakarta', date = new Date()): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: 'numeric',
      hour12: false,
    }).format(date);
    const parsed = Number.parseInt(formatted, 10);
    if (!Number.isNaN(parsed)) return parsed % 24;
  } catch {
    // Fallback to local time if invalid timezone string
  }
  return date.getHours();
}

export function getTimeAndWeekdayInTimezone(
  timezone = 'Asia/Jakarta',
  date = new Date(),
): { timeHHMM: string; isoWeekday: number; dateStr: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hour12: false,
    }).formatToParts(date);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
    const rawHour = get('hour');
    const hour = rawHour === '24' ? '00' : rawHour.padStart(2, '0');
    const minute = get('minute').padStart(2, '0');
    const dayMap: Record<string, number> = {
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
      Sun: 7,
    };
    return {
      timeHHMM: `${hour}:${minute}`,
      isoWeekday: dayMap[get('weekday')] ?? 1,
      dateStr: `${get('year')}-${get('month')}-${get('day')}`,
    };
  } catch {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const jsDay = date.getDay();
    return {
      timeHHMM: `${hh}:${mm}`,
      isoWeekday: jsDay === 0 ? 7 : jsDay,
      dateStr: date.toISOString().slice(0, 10),
    };
  }
}

export function getBaselineMoodForHour(hour: number): AvatarMood {
  if (hour >= 22 || hour < 5) return 'sleepy';
  if (hour >= 5 && hour < 11) return 'greeting';
  if (hour >= 19 && hour < 22) return 'resting';
  return 'neutral';
}

export function selectSessionFocusTasks(
  tasks: Task[],
  selectedIds: string[],
  activeTaskId: string | null,
  maxDefault = 4,
): Task[] {
  const nonArchived = tasks.filter((t) => t.status !== 'archived');
  const byId = new Map(nonArchived.map((t) => [t.id, t]));

  if (selectedIds.length > 0) {
    const resolved: Task[] = [];
    for (const id of selectedIds) {
      const found = byId.get(id);
      if (found && !resolved.some((r) => r.id === found.id)) {
        resolved.push(found);
      }
    }
    if (resolved.length > 0) return resolved;
  }

  const queue: Task[] = [];
  const pushUnique = (task: Task | undefined) => {
    if (task && !queue.some((q) => q.id === task.id)) {
      queue.push(task);
    }
  };

  if (activeTaskId) {
    pushUnique(byId.get(activeTaskId));
  }

  const priorityRank: Record<TaskPriority, number> = { P1: 4, P2: 3, P3: 2, P4: 1 };
  const open = nonArchived
    .filter((t) => t.status !== 'done')
    .sort((a, b) => {
      if (a.isDailyFocus !== b.isDailyFocus) return a.isDailyFocus ? -1 : 1;
      return priorityRank[b.priority] - priorityRank[a.priority];
    });

  for (const t of open) {
    if (queue.length >= maxDefault) break;
    pushUnique(t);
  }

  return queue;
}

