import type {
  AvatarAccessory,
  AvatarMood,
  AvatarOutfit,
  CalendarEvent,
  CustomReminder,
  DailyReview,
  Habit,
  HabitLog,
  MemoryItem,
  Project,
  ReminderCategory,
  ScheduleProposal,
  Task,
  UserProfile,
} from '../types/lifeos';

export const DEFAULT_CATEGORIES = [
  'Work',
  'Personal Projects',
  'Career & Learning',
  'Health & Routine',
  'Personal & Family',
  'Admin & Finance',
];

export const REMINDER_CATEGORY_LABELS: Record<ReminderCategory, string> = {
  affirmation: 'Afirmasi Positif',
  prayer: 'Ibadah / Sholat',
  workout: 'Olahraga / Gerak',
  medication: 'Obat / Suplemen',
  hydration: 'Minum Air / Rehat',
  focus: 'Fokus / Belajar',
  custom: 'Lainnya',
};

export const REMINDER_PRESETS: Array<{
  label: string;
  items: Array<Omit<CustomReminder, 'id' | 'userId'>>;
}> = [
  {
    label: 'Afirmasi Pagi (06:30)',
    items: [
      {
        title: 'Afirmasi Positif Pagi',
        category: 'affirmation',
        time: '06:30',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: 'Hari ini cukup melangkah dengan tenang — setiap progres kecilmu berarti besar.',
        speechText: 'Selamat pagi! Hari ini cukup melangkah dengan tenang, setiap progres kecilmu berarti besar.',
        isPrivate: false,
        ignoreQuietHours: false,
        enabled: true,
      },
    ],
  },
  {
    label: 'Jadwal Sholat 5 Waktu',
    items: [
      {
        title: 'Sholat Subuh',
        category: 'prayer',
        time: '04:40',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: 'Waktunya Subuh dengan tenang dan penuh syukur.',
        speechText: 'Jangan Lupa Sholat Subuh',
        isPrivate: false,
        ignoreQuietHours: true,
        enabled: true,
      },
      {
        title: 'Sholat Dzuhur',
        category: 'prayer',
        time: '12:00',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: 'Sejenak jeda dari pekerjaan untuk Dzuhur.',
        speechText: 'Jangan Lupa Sholat Dzuhur',
        isPrivate: false,
        ignoreQuietHours: false,
        enabled: true,
      },
      {
        title: 'Sholat Ashar',
        category: 'prayer',
        time: '15:15',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: 'Waktunya Ashar — segarkan kembali energi sore.',
        speechText: 'Jangan Lupa Sholat Ashar',
        isPrivate: false,
        ignoreQuietHours: false,
        enabled: true,
      },
      {
        title: 'Sholat Maghrib',
        category: 'prayer',
        time: '18:00',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: 'Waktunya Maghrib dan transisi menuju malam yang tenang.',
        speechText: 'Jangan Lupa Sholat Maghrib',
        isPrivate: false,
        ignoreQuietHours: false,
        enabled: true,
      },
      {
        title: 'Sholat Isya',
        category: 'prayer',
        time: '19:15',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: 'Waktunya Isya sebelum istirahat malam.',
        speechText: 'Jangan Lupa Sholat Isya',
        isPrivate: false,
        ignoreQuietHours: false,
        enabled: true,
      },
    ],
  },
  {
    label: 'Olahraga Sore (17:30)',
    items: [
      {
        title: 'Olahraga / Peregangan 20 Menit',
        category: 'workout',
        time: '17:30',
        days: [1, 3, 5, 6],
        message: 'Yosh! Waktunya bergerak sebentar agar badan tetap bugar.',
        speechText: 'Waktunya olahraga dan peregangan dua puluh menit agar badan tetap bugar!',
        isPrivate: false,
        ignoreQuietHours: false,
        enabled: true,
      },
    ],
  },
  {
    label: 'Minum Obat / Vitamin (20:30)',
    items: [
      {
        title: 'Minum Obat & Suplemen',
        category: 'medication',
        time: '20:30',
        days: [1, 2, 3, 4, 5, 6, 7],
        message: '',
        isPrivate: true,
        ignoreQuietHours: true,
        enabled: true,
      },
    ],
  },
];

export const OUTFIT_CATALOG: Array<{
  id: AvatarOutfit;
  label: string;
  description: string;
  unlockRequirement?: string;
}> = [
  {
    id: 'casual_henley',
    label: 'Everyday Black Henley',
    description: 'Henley hitam lengan panjang 3 kancing putih & chino abu.',
  },
  {
    id: 'graphic_tee_black',
    label: 'Classic Graphic Black Tee',
    description: 'Kaos hitam santai dengan emblem geometris perak.',
  },
  {
    id: 'graphic_tee_olive',
    label: 'Cafe Olive Graphic Tee',
    description: 'Kaos hijau zaitun bergaya kafe dengan aksen coral.',
  },
  {
    id: 'sporty_active',
    label: 'Pastel Mint Activewear',
    description: 'Atasan olahraga pastel mint & putih untuk rutinitas aktif.',
  },
  {
    id: 'cozy_pajamas',
    label: 'Lavender Cloud Pajamas',
    description: 'Piyama katun lavender lembut untuk waktu istirahat malam.',
  },
  {
    id: 'pastel_cardigan',
    label: 'Butter Cream Cozy Knit',
    description: 'Kardigan rajut kuning mentega hangat di atas kaos putih.',
    unlockRequirement: 'Selesaikan 3 check-in rutinitas',
  },
];

export const ACCESSORY_CATALOG: Array<{
  id: AvatarAccessory;
  label: string;
  description: string;
  unlockRequirement?: string;
}> = [
  {
    id: 'round_glasses',
    label: 'Thin Ink Glasses',
    description: 'Kacamata bulat tipis bingkai gelap khas karakter LIFE OS.',
  },
  {
    id: 'smartwatch',
    label: 'Daily Smartwatch',
    description: 'Smartwatch persegi khas di pergelangan tangan kiri.',
  },
  {
    id: 'focus_headphones',
    label: 'Lavender Focus Headphones',
    description: 'Headphone over-ear pastel lavender untuk sesi deep work.',
    unlockRequirement: 'Selesaikan 5 tugas P1/P2',
  },
  {
    id: 'star_pin',
    label: 'Golden Quest Star Pin',
    description: 'Pin bintang emas pencapaian misi harian.',
    unlockRequirement: 'Capai Level 3',
  },
];

export const MOOD_LABELS: Record<AvatarMood, { title: string; subtitle: string; voiceQuote: string }> = {
  neutral: {
    title: 'Supportive Neutral',
    subtitle: 'Tenang, suportif, siap mendampingi tanpa tekanan.',
    voiceQuote: 'Santai saja, kita atur langkah berikutnya satu per satu ya.',
  },
  greeting: {
    title: 'Cheerful Greeting',
    subtitle: 'Sapaan pagi penuh semangat untuk memulai hari.',
    voiceQuote: 'Ohayou! Selamat pagi! Ayo jadikan hari ini penuh arti bersama!',
  },
  thinking: {
    title: 'Curious Thinking',
    subtitle: 'Menyusun rencana, ide, dan memeriksa jadwal.',
    voiceQuote: 'Hmm, coba kita cek slot waktu terbaik supaya agendamu tidak bentrok.',
  },
  encouraging: {
    title: 'Supportive Encouraging',
    subtitle: 'Memberi semangat saat jadwal padat atau lanjutkan progres.',
    voiceQuote: 'Ganbare! Kamu sudah melangkah sejauh ini, satu prioritas kecil dulu pasti beres!',
  },
  celebrating: {
    title: 'Joyful Celebrating',
    subtitle: 'Merayakan tugas selesai dan pencapaian Quest Harian!',
    voiceQuote: 'Yatta! Keren banget! Misi prioritasmu berhasil dituntaskan!',
  },
  focused: {
    title: 'Calm Focused',
    subtitle: 'Mode fokus tenang untuk menyelesaikan pekerjaan utama.',
    voiceQuote: 'Mode fokus aktif. Mari selesaikan tugas utama dengan tenang dan rapi.',
  },
  resting: {
    title: 'Cozy Resting',
    subtitle: 'Waktunya rehat sejenak dan menikmati waktu sore/malam.',
    voiceQuote: 'Kerja bagus hari ini. Yuk seduh minuman hangat dan istirahat sejenak.',
  },
  active: {
    title: 'Energetic Active',
    subtitle: 'Semangat bergerak dan menjaga kebugaran tubuh.',
    voiceQuote: 'Yosh! Waktunya gerak badan biar energi tetap segar dan seimbang!',
  },
  sleepy: {
    title: 'Cozy Sleepy',
    subtitle: 'Pengingat lembut untuk wind-down dan tidur cukup.',
    voiceQuote: 'Sudah malam nih, yuk matikan notifikasi dan istirahat yang nyenyak ya.',
  },
};

export function getTodayLocalDate(timezone = 'Asia/Jakarta'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    return parts;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function addDaysToDate(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function createSeedData(userId: string, displayName = 'Raka', timezone = 'Asia/Jakarta') {
  const today = getTodayLocalDate(timezone);
  const yesterday = addDaysToDate(today, -1);
  const tomorrow = addDaysToDate(today, 1);
  const friday = addDaysToDate(today, 3);

  const profile: UserProfile = {
    userId,
    displayName,
    timezone,
    locale: 'id-ID',
    preferredAiProvider: 'gemini',
    workdayStart: '09:00',
    workdayEnd: '17:30',
    quietHoursStart: '22:00',
    quietHoursEnd: '06:00',
    onboardingCompleted: true,
    xp: 125,
    level: 2,
    avatarOutfit: 'casual_henley',
    avatarAccessory: 'round_glasses',
    voiceEnabled: true,
    sfxEnabled: true,
    reducedMotion: false,
    themeMode: 'light',
  };

  const projects: Project[] = [
    {
      id: 'proj_hr_kpi',
      userId,
      name: 'Evaluasi KPI & Pelatihan 2027',
      description: 'Koordinasi penyusunan indikator kinerja lintas cabang dan jadwal training Q1.',
      category: 'Work',
      status: 'active',
      targetDate: addDaysToDate(today, 14),
      nextAction: 'Finalisasi draft KPI bersama koordinator cabang',
      accentTone: 'lavender',
    },
    {
      id: 'proj_life_os',
      userId,
      name: 'Eksperimen Produk Digital',
      description: 'Pengembangan prototipe produk sampingan & dokumentasi desain.',
      category: 'Personal Projects',
      status: 'active',
      targetDate: addDaysToDate(today, 21),
      nextAction: 'Review feedback pengguna awal',
      accentTone: 'coral',
    },
    {
      id: 'proj_career',
      userId,
      name: 'Sertifikasi People Analytics',
      description: 'Modul pembelajaran mingguan untuk penguatan kompetensi HR data.',
      category: 'Career & Learning',
      status: 'active',
      targetDate: addDaysToDate(today, 30),
      nextAction: 'Selesaikan modul 3 tentang retensi talenta',
      accentTone: 'sky',
    },
  ];

  const tasks: Task[] = [
    {
      id: 'task_1',
      userId,
      projectId: 'proj_hr_kpi',
      title: 'Siapkan kerangka draft KPI 2027',
      description: 'Susun poin metrik utama untuk departemen operasional dan HRGA.',
      category: 'Work',
      status: 'todo',
      priority: 'P1',
      dueDate: today,
      dueTime: '11:00',
      estimatedMinutes: 45,
      isDailyFocus: true,
      xpAwarded: false,
      source: 'manual',
      subtasks: [
        { id: 'st1', title: 'Kumpulkan catatan evaluasi Q4', isDone: true },
        { id: 'st2', title: 'Rangkum 5 KPI prioritas', isDone: false },
      ],
    },
    {
      id: 'task_2',
      userId,
      projectId: 'proj_life_os',
      title: 'Rapikan daftar ide fitur prototipe minggu ini',
      description: 'Pilih dua eksperimen paling berdampak dengan usaha terukur.',
      category: 'Personal Projects',
      status: 'todo',
      priority: 'P2',
      dueDate: today,
      estimatedMinutes: 30,
      isDailyFocus: true,
      xpAwarded: false,
      source: 'assistant',
    },
    {
      id: 'task_3',
      userId,
      projectId: 'proj_career',
      title: 'Pelajari modul 3 People Analytics (20 menit)',
      category: 'Career & Learning',
      status: 'todo',
      priority: 'P2',
      dueDate: today,
      estimatedMinutes: 20,
      isDailyFocus: true,
      xpAwarded: false,
      source: 'recommendation',
    },
    {
      id: 'task_4',
      userId,
      projectId: 'proj_hr_kpi',
      title: 'Konfirmasi daftar peserta training cabang Bandung',
      category: 'Work',
      status: 'todo',
      priority: 'P2',
      dueDate: yesterday,
      estimatedMinutes: 15,
      isDailyFocus: false,
      xpAwarded: false,
      source: 'manual',
    },
    {
      id: 'task_5',
      userId,
      title: 'Perbarui catatan belanja kebutuhan rumah bulanan',
      category: 'Admin & Finance',
      status: 'todo',
      priority: 'P3',
      dueDate: tomorrow,
      estimatedMinutes: 15,
      isDailyFocus: false,
      xpAwarded: false,
      source: 'manual',
    },
  ];

  const calendarEvents: CalendarEvent[] = [
    {
      id: 'ev_1',
      userId,
      title: 'Sinkronisasi Mingguan Tim HRGA',
      description: 'Koordinasi kepatuhan dan jadwal onboarding cabang.',
      date: today,
      startTime: '10:00',
      endTime: '11:00',
      timezone,
      location: 'Ruang Rapat Lantai 2 / Meet',
      source: 'manual',
    },
    {
      id: 'ev_2',
      userId,
      title: 'Sesi Fokus: Draft KPI & Review',
      date: today,
      startTime: '13:30',
      endTime: '14:30',
      timezone,
      source: 'manual',
    },
    {
      id: 'ev_3',
      userId,
      title: 'Koordinasi Vendor Training',
      date: friday,
      startTime: '14:30',
      endTime: '15:30',
      timezone,
      source: 'manual',
    },
  ];

  const scheduleProposals: ScheduleProposal[] = [
    {
      id: 'prop_1',
      userId,
      title: 'Review Draft KPI 2027 bersama Manajer',
      date: friday,
      startTime: '15:00',
      endTime: '16:00',
      conflictSummary: 'Bentrok dengan agenda: Koordinasi Vendor Training (14:30-15:30)',
      status: 'pending',
    },
  ];

  const habits: Habit[] = [
    {
      id: 'hab_morning',
      userId,
      name: 'Review 3 Prioritas Pagi',
      category: 'Work',
      localTime: '08:30',
      activeDays: [1, 2, 3, 4, 5],
      timezone,
      isPrivate: false,
      isActive: true,
      isWorkout: false,
      streakCount: 4,
    },
    {
      id: 'hab_workout',
      userId,
      name: 'Olahraga / Jalan Cepat 25 Menit',
      category: 'Health & Routine',
      localTime: '17:45',
      activeDays: [1, 3, 5, 6],
      timezone,
      isPrivate: false,
      isActive: true,
      isWorkout: true,
      streakCount: 2,
    },
    {
      id: 'hab_private_meds',
      userId,
      name: 'Suplemen & Obat Malam (Privat)',
      category: 'Health & Routine',
      localTime: '21:00',
      activeDays: [1, 2, 3, 4, 5, 6, 7],
      timezone,
      isPrivate: true,
      isActive: true,
      isWorkout: false,
      streakCount: 6,
    },
  ];

  const customReminders: CustomReminder[] = [
    {
      id: 'rem_morning_affirmation',
      userId,
      title: 'Afirmasi Positif Pagi',
      category: 'affirmation',
      time: '06:30',
      days: [1, 2, 3, 4, 5, 6, 7],
      message: 'Hari ini cukup melangkah dengan tenang — setiap progres kecilmu berarti besar.',
      speechText: 'Selamat pagi! Hari ini cukup melangkah dengan tenang, setiap progres kecilmu berarti besar.',
      isPrivate: false,
      ignoreQuietHours: false,
      enabled: true,
    },
    {
      id: 'rem_hydration_break',
      userId,
      title: 'Minum Air & Istirahat Mata',
      category: 'hydration',
      time: '10:30',
      days: [1, 2, 3, 4, 5],
      message: 'Ambil segelas air minum dan regangkan bahu sejenak.',
      speechText: 'Jangan lupa minum air putih dan istirahatkan mata sejenak ya.',
      isPrivate: false,
      ignoreQuietHours: false,
      enabled: true,
    },
  ];

  const habitLogs: HabitLog[] = [
    {
      id: `log_hab_morning_${today}`,
      userId,
      habitId: 'hab_morning',
      logDate: today,
      status: 'done',
    },
    {
      id: `log_hab_workout_${yesterday}`,
      userId,
      habitId: 'hab_workout',
      logDate: yesterday,
      status: 'done',
    },
  ];

  const memories: MemoryItem[] = [
    {
      id: 'mem_1',
      userId,
      memoryType: 'profile',
      content: 'Jam fokus terbaik untuk pekerjaan strategis adalah pukul 09.00 hingga 11.30 WIB.',
      source: 'user',
      confidence: 1,
      isSensitive: false,
      isActive: true,
    },
    {
      id: 'mem_2',
      userId,
      memoryType: 'preference',
      content: 'Menyukai ringkasan tugas singkat dengan alasan prioritas yang jelas.',
      source: 'user',
      confidence: 1,
      isSensitive: false,
      isActive: true,
    },
    {
      id: 'mem_3',
      userId,
      memoryType: 'routine',
      content: 'Rutinitas malam bersifat privat — tampilkan pengingat generik di notifikasi.',
      source: 'user',
      confidence: 1,
      isSensitive: true,
      isActive: true,
    },
  ];

  const dailyReviews: DailyReview[] = [
    {
      id: `rev_${yesterday}`,
      userId,
      reviewDate: yesterday,
      completedSummary: 'Menyelesaikan rekap absensi bulanan dan merapikan catatan KPI.',
      blockers: 'Menunggu konfirmasi data peserta dari satu cabang.',
      reflection: 'Membatasi fokus ke 3 tugas utama membuat sore hari terasa lebih lega.',
      tomorrowFocus: 'Mulai kerangka draft KPI 2027 di pagi hari.',
      energyLevel: 4,
    },
  ];

  return {
    profile,
    projects,
    tasks,
    calendarEvents,
    scheduleProposals,
    habits,
    customReminders,
    habitLogs,
    memories,
    dailyReviews,
  };
}
