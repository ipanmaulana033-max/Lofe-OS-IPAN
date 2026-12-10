export type AvatarMood =
  | 'neutral'
  | 'greeting'
  | 'thinking'
  | 'encouraging'
  | 'celebrating'
  | 'focused'
  | 'resting'
  | 'active'
  | 'sleepy';

export type AvatarOutfit =
  | 'casual_henley'
  | 'graphic_tee_black'
  | 'graphic_tee_olive'
  | 'sporty_active'
  | 'cozy_pajamas'
  | 'pastel_cardigan';

export type AvatarAccessory =
  | 'smartwatch'
  | 'round_glasses'
  | 'focus_headphones'
  | 'star_pin';

export type TaskPriority = 'P1' | 'P2' | 'P3' | 'P4';
export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done' | 'archived';
export type TaskSource = 'manual' | 'assistant' | 'recommendation' | 'recurring';
export type AIProvider = 'gemini' | 'deepseek';
export type AccentTone = 'lavender' | 'coral' | 'butter' | 'mint' | 'sky' | 'pink';

export type AvatarStyle = '3d' | 'sheet' | 'vector';

export type PomodoroPhase = 'focus' | 'short_break' | 'long_break';
export type PomodoroPresetKey = 'classic' | 'deep' | 'sprint' | 'custom';

export interface PomodoroDurations {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export type NavSection =
  | 'home'
  | 'tasks'
  | 'pomodoro'
  | 'calendar'
  | 'projects'
  | 'routines'
  | 'assistant'
  | 'insights'
  | 'settings';

export type ReminderCategory =
  | 'affirmation'
  | 'prayer'
  | 'workout'
  | 'medication'
  | 'hydration'
  | 'focus'
  | 'custom';

export interface CustomReminder {
  id: string;
  userId: string;
  title: string;
  category: ReminderCategory;
  time: string; // HH:mm
  days: number[]; // 1=Mon .. 7=Sun
  message?: string;
  speechText?: string;
  isPrivate: boolean;
  ignoreQuietHours: boolean;
  enabled: boolean;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  timezone: string;
  locale: string;
  preferredAiProvider: AIProvider;
  workdayStart: string;
  workdayEnd: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  onboardingCompleted: boolean;
  xp: number;
  level: number;
  avatarOutfit: AvatarOutfit;
  avatarAccessory: AvatarAccessory;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
  reducedMotion: boolean;
  themeMode: 'light' | 'dark';
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category: string;
  status: 'active' | 'paused' | 'completed' | 'archived';
  targetDate?: string;
  nextAction?: string;
  accentTone: AccentTone;
}

export interface TaskSubtask {
  id: string;
  title: string;
  isDone: boolean;
}

export interface Task {
  id: string;
  userId: string;
  projectId?: string;
  title: string;
  description?: string;
  category: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  dueTime?: string;
  estimatedMinutes?: number;
  isDailyFocus: boolean;
  xpAwarded: boolean;
  source: TaskSource;
  subtasks?: TaskSubtask[];
  recurrence?: 'none' | 'daily' | 'weekly';
}

export interface CalendarEvent {
  id: string;
  userId: string;
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  location?: string;
  source: 'manual' | 'assistant';
}

export interface ScheduleProposal {
  id: string;
  userId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  conflictSummary?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  category: string;
  localTime: string;
  activeDays: number[];
  timezone: string;
  isPrivate: boolean;
  isActive: boolean;
  isWorkout?: boolean;
  streakCount: number;
}

export interface HabitLog {
  id: string;
  userId: string;
  habitId: string;
  logDate: string;
  status: 'done' | 'skipped' | 'snoozed';
}

export interface MemoryItem {
  id: string;
  userId: string;
  memoryType: 'profile' | 'routine' | 'project' | 'preference' | 'summary' | 'inference';
  content: string;
  source: string;
  confidence: number;
  isSensitive: boolean;
  isActive: boolean;
}

export interface DailyReview {
  id: string;
  userId: string;
  reviewDate: string;
  completedSummary?: string;
  blockers?: string;
  reflection?: string;
  tomorrowFocus?: string;
  energyLevel: number;
}

export interface AssistantActionResult {
  type: 'task.created' | 'schedule.proposed' | 'memory.suggested';
  task?: {
    title: string;
    priority: TaskPriority;
    category: string;
    dueDate?: string;
    dueTime?: string;
    estimatedMinutes?: number;
    projectName?: string;
  };
  proposal?: {
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    conflictSummary?: string;
  };
  memory?: {
    memoryType: MemoryItem['memoryType'];
    content: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: AIProvider;
  voiceLine?: string;
  avatarMood?: AvatarMood;
  actions?: AssistantActionResult[];
  createdAt: string;
}

export interface RecommendationItem {
  id: string;
  title: string;
  reason: string;
  stageLabel: string;
  taskId?: string;
}
