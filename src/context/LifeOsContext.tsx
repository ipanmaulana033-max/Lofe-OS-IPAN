import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import confetti from 'canvas-confetti';
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  signInWithGooglePopup,
  signOutFirebase,
  testFirestoreConnection,
} from '../lib/firebase';
import { createSeedData, DEFAULT_CATEGORIES, getTodayLocalDate, MOOD_LABELS } from '../data/seedData';
import type {
  AIProvider,
  AssistantActionResult,
  AvatarMood,
  AvatarStyle,
  CalendarEvent,
  ChatMessage,
  CustomReminder,
  DailyReview,
  Habit,
  HabitLog,
  MemoryItem,
  PomodoroDurations,
  PomodoroPhase,
  PomodoroPresetKey,
  Project,
  ScheduleProposal,
  Task,
  UserProfile,
} from '../types/lifeos';
import {
  calculateLevelInfo,
  calculateXpForTask,
  DAILY_QUEST_BONUS_XP,
  DAILY_REVIEW_XP,
  detectScheduleConflicts,
  getBaselineMoodForHour,
  getHourInTimezone,
  getUnlockedCosmetics,
  POMODORO_PRESETS,
  POMODORO_SESSION_XP,
  ROUTINE_CHECKIN_XP,
  selectSessionFocusTasks,
} from '../utils/productivityRules';
import { playAnimeSfx, speakAnimeVoice } from '../utils/animeAudio';
import {
  checkAndTriggerDueReminders,
  registerLifeOsServiceWorker,
  syncRemindersWithServiceWorker,
  triggerCustomReminderNow,
} from '../utils/notificationScheduler';

const DEMO_STORAGE_KEY = 'life_os_demo_state_v1';
const AVATAR_STYLE_STORAGE_KEY = 'life_os_avatar_style_v1';
const POMODORO_STATS_STORAGE_KEY = 'life_os_pomodoro_stats_v1';

interface CachedDemoState {
  profile?: UserProfile;
  categories?: string[];
  projects?: Project[];
  tasks?: Task[];
  calendarEvents?: CalendarEvent[];
  scheduleProposals?: ScheduleProposal[];
  habits?: Habit[];
  customReminders?: CustomReminder[];
  habitLogs?: HabitLog[];
  memories?: MemoryItem[];
  dailyReviews?: DailyReview[];
  dailyQuestAwardedToday?: boolean;
}

function loadDemoCache(): CachedDemoState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedDemoState;
  } catch {
    return null;
  }
}

interface ToastBanner {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

interface LifeOsContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isDemoMode: boolean;
  loading: boolean;
  showOnboarding: boolean;
  profile: UserProfile;
  categories: string[];
  projects: Project[];
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  scheduleProposals: ScheduleProposal[];
  habits: Habit[];
  customReminders: CustomReminder[];
  habitLogs: HabitLog[];
  memories: MemoryItem[];
  dailyReviews: DailyReview[];
  chatMessages: ChatMessage[];
  avatarMood: AvatarMood;
  avatarStyle: AvatarStyle;
  isSpeaking: boolean;
  todayDate: string;
  toasts: ToastBanner[];
  cosmetics: ReturnType<typeof getUnlockedCosmetics>;
  levelInfo: ReturnType<typeof calculateLevelInfo>;
  dailyQuestCompletedCount: number;
  activeFocusTaskId: string | null;
  pomodoroTaskIds: string[];
  pomodoroFullscreenOpen: boolean;
  focusSecondsLeft: number;
  focusTotalSeconds: number;
  focusRunning: boolean;
  pomodoroPhase: PomodoroPhase;
  pomodoroPreset: PomodoroPresetKey;
  pomodoroDurations: PomodoroDurations;
  pomodoroCompletedSessions: number;
  pomodoroTotalMinutesToday: number;
  // Actions
  setAvatarMood: (mood: AvatarMood) => void;
  setAvatarStyle: (style: AvatarStyle) => void;
  triggerVoiceLine: (text: string, mood?: AvatarMood) => void;
  dismissToast: (id: string) => void;
  enterDemoMode: (customName?: string, timezone?: string) => void;
  completeOnboarding: (payload: {
    displayName: string;
    timezone: string;
    categories: string[];
  }) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  // Focus & Pomodoro Timer
  startFocusTimer: (taskId: string | null, minutes?: number) => void;
  toggleFocusTimer: () => void;
  stopFocusTimer: () => void;
  selectPomodoroPreset: (preset: Exclude<PomodoroPresetKey, 'custom'>) => void;
  setCustomPomodoroDurations: (durations: PomodoroDurations) => void;
  switchPomodoroPhase: (phase: PomodoroPhase, autoStart?: boolean) => void;
  resetPomodoroTimer: () => void;
  attachFocusTask: (taskId: string | null) => void;
  togglePomodoroTask: (taskId: string) => void;
  openPomodoroFullscreen: () => void;
  closePomodoroFullscreen: () => void;
  // Task CRUD
  createTask: (input: {
    title: string;
    description?: string;
    category: string;
    priority: Task['priority'];
    projectId?: string;
    dueDate?: string;
    dueTime?: string;
    estimatedMinutes?: number;
    isDailyFocus?: boolean;
    source?: Task['source'];
  }) => Promise<void>;
  updateTask: (taskId: string, patch: Partial<Task>) => Promise<void>;
  toggleTaskComplete: (taskId: string) => Promise<void>;
  toggleDailyFocus: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  // Project CRUD
  createProject: (input: Omit<Project, 'id' | 'userId'>) => Promise<void>;
  updateProjectStatus: (projectId: string, status: Project['status']) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  // Calendar & Proposals
  createCalendarEvent: (input: Omit<CalendarEvent, 'id' | 'userId'>) => Promise<void>;
  deleteCalendarEvent: (eventId: string) => Promise<void>;
  createScheduleProposal: (input: {
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    conflictSummary?: string;
  }) => Promise<void>;
  confirmScheduleProposal: (proposalId: string) => Promise<void>;
  rejectScheduleProposal: (proposalId: string) => Promise<void>;
  // Habits & Routines
  createHabit: (input: Omit<Habit, 'id' | 'userId' | 'streakCount'>) => Promise<void>;
  toggleHabitActive: (habitId: string) => Promise<void>;
  logHabitCheckIn: (habitId: string, status: HabitLog['status']) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  // Custom Scheduled Reminders
  createCustomReminder: (input: Omit<CustomReminder, 'id' | 'userId'>) => Promise<void>;
  addReminderPresetGroup: (items: Array<Omit<CustomReminder, 'id' | 'userId'>>) => Promise<void>;
  toggleCustomReminder: (reminderId: string) => Promise<void>;
  deleteCustomReminder: (reminderId: string) => Promise<void>;
  testCustomReminder: (reminderId: string) => Promise<void>;
  // Memories & Reviews
  createMemory: (input: Omit<MemoryItem, 'id' | 'userId'>) => Promise<void>;
  toggleMemoryActive: (memoryId: string) => Promise<void>;
  deleteMemory: (memoryId: string) => Promise<void>;
  saveDailyReview: (input: Omit<DailyReview, 'id' | 'userId'>) => Promise<void>;
  // Preferences & Avatar
  updatePreferences: (patch: Partial<UserProfile>) => Promise<void>;
  addCategory: (name: string) => void;
  archiveCategory: (name: string) => void;
  // AI Assistant
  sendAssistantMessage: (message: string, providerOverride?: AIProvider) => Promise<void>;
  resetAllDemoData: () => void;
}

const LifeOsContext = createContext<LifeOsContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const LifeOsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSeed = useMemo(() => createSeedData('demo_user'), []);
  const initialDemoCache = useMemo(() => loadDemoCache(), []);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return Boolean(initialDemoCache);
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    return !initialDemoCache;
  });
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<UserProfile>(
    () => initialDemoCache?.profile ?? initialSeed.profile,
  );
  const [categories, setCategories] = useState<string[]>(
    () => (Array.isArray(initialDemoCache?.categories) ? initialDemoCache.categories : DEFAULT_CATEGORIES),
  );
  const [projects, setProjects] = useState<Project[]>(
    () => (Array.isArray(initialDemoCache?.projects) ? initialDemoCache.projects : initialSeed.projects),
  );
  const [tasks, setTasks] = useState<Task[]>(
    () => (Array.isArray(initialDemoCache?.tasks) ? initialDemoCache.tasks : initialSeed.tasks),
  );
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(
    () =>
      Array.isArray(initialDemoCache?.calendarEvents)
        ? initialDemoCache.calendarEvents
        : initialSeed.calendarEvents,
  );
  const [scheduleProposals, setScheduleProposals] = useState<ScheduleProposal[]>(
    () =>
      Array.isArray(initialDemoCache?.scheduleProposals)
        ? initialDemoCache.scheduleProposals
        : initialSeed.scheduleProposals,
  );
  const [habits, setHabits] = useState<Habit[]>(
    () => (Array.isArray(initialDemoCache?.habits) ? initialDemoCache.habits : initialSeed.habits),
  );
  const [customReminders, setCustomReminders] = useState<CustomReminder[]>(
    () =>
      Array.isArray(initialDemoCache?.customReminders)
        ? initialDemoCache.customReminders
        : initialSeed.customReminders,
  );
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>(
    () =>
      Array.isArray(initialDemoCache?.habitLogs) ? initialDemoCache.habitLogs : initialSeed.habitLogs,
  );
  const [memories, setMemories] = useState<MemoryItem[]>(
    () => (Array.isArray(initialDemoCache?.memories) ? initialDemoCache.memories : initialSeed.memories),
  );
  const [dailyReviews, setDailyReviews] = useState<DailyReview[]>(
    () =>
      Array.isArray(initialDemoCache?.dailyReviews)
        ? initialDemoCache.dailyReviews
        : initialSeed.dailyReviews,
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      role: 'assistant',
      content:
        'Halo! Saya pendamping LIFE OS Anda. Saya bisa membantu merapikan tugas, menyusun prioritas hari ini, atau mengusulkan jadwal kalender yang rapi tanpa bentrok.',
      provider: 'gemini',
      avatarMood: 'greeting',
      voiceLine: MOOD_LABELS.greeting.voiceQuote,
      createdAt: new Date().toISOString(),
    },
  ]);

  const [avatarMood, setAvatarMood] = useState<AvatarMood>(() => {
    const tz = initialDemoCache?.profile?.timezone ?? initialSeed.profile.timezone;
    return getBaselineMoodForHour(getHourInTimezone(tz));
  });
  const [avatarStyle, setAvatarStyleState] = useState<AvatarStyle>(() => {
    if (typeof window === 'undefined') return '3d';
    const saved = localStorage.getItem(AVATAR_STYLE_STORAGE_KEY);
    return saved === 'sheet' || saved === 'vector' || saved === '3d' ? saved : '3d';
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toasts, setToasts] = useState<ToastBanner[]>([]);
  const [dailyQuestAwardedToday, setDailyQuestAwardedToday] = useState<boolean>(
    () => Boolean(initialDemoCache?.dailyQuestAwardedToday),
  );
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string | null>(null);
  const [pomodoroTaskIds, setPomodoroTaskIds] = useState<string[]>([]);
  const [pomodoroFullscreenOpen, setPomodoroFullscreenOpen] = useState<boolean>(false);
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('focus');
  const [pomodoroPreset, setPomodoroPreset] = useState<PomodoroPresetKey>('classic');
  const [pomodoroDurations, setPomodoroDurations] = useState<PomodoroDurations>({
    focusMinutes: POMODORO_PRESETS.classic.focusMinutes,
    shortBreakMinutes: POMODORO_PRESETS.classic.shortBreakMinutes,
    longBreakMinutes: POMODORO_PRESETS.classic.longBreakMinutes,
  });
  const [focusTotalSeconds, setFocusTotalSeconds] = useState<number>(25 * 60);
  const [focusSecondsLeft, setFocusSecondsLeft] = useState<number>(25 * 60);
  const [focusRunning, setFocusRunning] = useState<boolean>(false);
  const [pomodoroCompletedSessions, setPomodoroCompletedSessions] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const raw = localStorage.getItem(POMODORO_STATS_STORAGE_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { date?: string; sessions?: number };
      return parsed.date === getTodayLocalDate('Asia/Jakarta') ? parsed.sessions || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [pomodoroTotalMinutesToday, setPomodoroTotalMinutesToday] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const raw = localStorage.getItem(POMODORO_STATS_STORAGE_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { date?: string; minutes?: number };
      return parsed.date === getTodayLocalDate('Asia/Jakarta') ? parsed.minutes || 0 : 0;
    } catch {
      return 0;
    }
  });

  const moodTimerRef = useRef<number | null>(null);

  const setAvatarStyle = useCallback((style: AvatarStyle) => {
    setAvatarStyleState(style);
    try {
      localStorage.setItem(AVATAR_STYLE_STORAGE_KEY, style);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const addToast = useCallback((message: string, tone: ToastBanner['tone'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerConfetti = useCallback(() => {
    const prefersReduced =
      profile.reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (prefersReduced) return;
    confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.7 },
      colors: ['#8172E8', '#FFA69E', '#FFD477', '#83D5B7', '#8FC5F7', '#F4AFCF'],
    });
  }, [profile.reducedMotion]);

  const triggerTransientMood = useCallback(
    (transient: AvatarMood, durationMs: number, settle: AvatarMood = 'neutral') => {
      if (moodTimerRef.current) {
        window.clearTimeout(moodTimerRef.current);
      }
      setAvatarMood(transient);
      moodTimerRef.current = window.setTimeout(() => {
        setAvatarMood(settle);
      }, durationMs);
    },
    [],
  );

  const triggerVoiceLine = useCallback(
    (text: string, mood: AvatarMood = avatarMood) => {
      if (!profile.voiceEnabled) return;
      void speakAnimeVoice({
        text,
        mood,
        enabled: profile.voiceEnabled,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [avatarMood, profile.voiceEnabled],
  );

  // Apply Dark / Light class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.themeMode]);

  // Persist Demo State in localStorage when in demo mode
  useEffect(() => {
    if (!isDemoMode || firebaseUser) return;
    try {
      localStorage.setItem(
        DEMO_STORAGE_KEY,
        JSON.stringify({
          profile,
          categories,
          projects,
          tasks,
          calendarEvents,
          scheduleProposals,
          habits,
          customReminders,
          habitLogs,
          memories,
          dailyReviews,
          dailyQuestAwardedToday,
        }),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [
    isDemoMode,
    firebaseUser,
    profile,
    categories,
    projects,
    tasks,
    calendarEvents,
    scheduleProposals,
    habits,
    customReminders,
    habitLogs,
    memories,
    dailyReviews,
    dailyQuestAwardedToday,
  ]);

  // Register background Service Worker, sync reminders into IndexedDB/SW, & run minute scheduler
  useEffect(() => {
    registerLifeOsServiceWorker();
  }, []);

  useEffect(() => {
    syncRemindersWithServiceWorker({
      customReminders,
      habits,
      timezone: profile.timezone,
      quietHoursStart: profile.quietHoursStart,
      quietHoursEnd: profile.quietHoursEnd,
    });
  }, [
    customReminders,
    habits,
    profile.timezone,
    profile.quietHoursStart,
    profile.quietHoursEnd,
  ]);

  useEffect(() => {
    const speakReminder = (
      title: string,
      body: string,
      speechText: string,
      category?: CustomReminder['category'],
    ) => {
      playAnimeSfx('pop', profile.sfxEnabled);
      addToast(`${title}: ${body}`, 'info');
      if (speechText && profile.voiceEnabled) {
        const mood: AvatarMood =
          category === 'prayer' || category === 'affirmation'
            ? 'encouraging'
            : category === 'workout' || category === 'hydration'
              ? 'active'
              : 'greeting';
        triggerVoiceLine(speechText, mood);
      }
    };

    const runCheck = () => {
      checkAndTriggerDueReminders({
        customReminders,
        habits,
        timezone: profile.timezone,
        quietHoursStart: profile.quietHoursStart,
        quietHoursEnd: profile.quietHoursEnd,
        onInAppNotify: (title, body, speechText, rem) => {
          speakReminder(title, body, speechText, rem.category);
        },
      });
    };
    runCheck();
    const timer = window.setInterval(runCheck, 15000);

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'REMINDER_FIRED' && event.data?.payload) {
        const { title, body, speechText, category } = event.data.payload as {
          title?: string;
          body?: string;
          speechText?: string;
          category?: CustomReminder['category'];
        };
        if (title && body) {
          speakReminder(title, body, speechText || body, category);
        }
      }
    };
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      window.clearInterval(timer);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [
    customReminders,
    habits,
    profile.timezone,
    profile.quietHoursStart,
    profile.quietHoursEnd,
    profile.sfxEnabled,
    profile.voiceEnabled,
    addToast,
    triggerVoiceLine,
  ]);

  const onPomodoroFinishRef = useRef<() => void>(() => {});

  // Pomodoro & Focus Timer countdown
  useEffect(() => {
    if (!focusRunning) return;
    const timer = window.setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          onPomodoroFinishRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [focusRunning]);

  // Firebase Auth listener + startup connection test
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        setIsDemoMode(false);
        setShowOnboarding(false);
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const safeName = (user.displayName || 'Rekan').trim().slice(0, 80) || 'Rekan';
            const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
            const safeTz = detectedTz.slice(0, 64);
            const seed = createSeedData(user.uid, safeName, safeTz);

            // 1. Create parent user document first so subcollection exists() checks pass
            await setDoc(userRef, {
              ...seed.profile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            // 2. Create projects batch next so task projectId exists() checks pass
            const projBatch = writeBatch(db);
            for (const p of seed.projects) {
              const { id: projId, description, targetDate, nextAction, ...projCore } = p;
              projBatch.set(doc(db, 'users', user.uid, 'projects', projId), {
                ...projCore,
                ...(description ? { description: description.slice(0, 1000) } : {}),
                ...(targetDate ? { targetDate: targetDate.slice(0, 32) } : {}),
                ...(nextAction ? { nextAction: nextAction.slice(0, 240) } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await projBatch.commit();

            // 3. Create initial tasks, calendar events, proposals, and habits (<= 10 docs)
            const seedBatch = writeBatch(db);
            for (const t of seed.tasks.slice(0, 3)) {
              const {
                id: taskId,
                subtasks: _st,
                recurrence: _rec,
                projectId,
                description,
                dueDate,
                dueTime,
                estimatedMinutes,
                ...taskCore
              } = t;
              seedBatch.set(doc(db, 'users', user.uid, 'tasks', taskId), {
                ...taskCore,
                ...(projectId ? { projectId } : {}),
                ...(description ? { description: description.slice(0, 2000) } : {}),
                ...(dueDate ? { dueDate: dueDate.slice(0, 32) } : {}),
                ...(dueTime ? { dueTime: dueTime.slice(0, 16) } : {}),
                ...(estimatedMinutes ? { estimatedMinutes: Math.round(estimatedMinutes) } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            for (const e of seed.calendarEvents.slice(0, 2)) {
              const { id: evId, description, location, ...evCore } = e;
              seedBatch.set(doc(db, 'users', user.uid, 'calendarEvents', evId), {
                ...evCore,
                ...(description ? { description: description.slice(0, 1000) } : {}),
                ...(location ? { location: location.slice(0, 200) } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            for (const pr of seed.scheduleProposals.slice(0, 1)) {
              const { id: propId, conflictSummary, ...propCore } = pr;
              seedBatch.set(doc(db, 'users', user.uid, 'scheduleProposals', propId), {
                ...propCore,
                ...(conflictSummary ? { conflictSummary: conflictSummary.slice(0, 400) } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            for (const h of seed.habits.slice(0, 3)) {
              const { id: habId, activeDays: _ad, ...habCore } = h;
              seedBatch.set(doc(db, 'users', user.uid, 'habits', habId), {
                ...habCore,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await seedBatch.commit();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time listeners gated on authReady && firebaseUser
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile((prev) => ({ ...prev, ...(snap.data() as Partial<UserProfile>) }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const makeSub = <T extends { id: string }>(
      subName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
    ) => {
      const path = `users/${uid}/${subName}`;
      const q = query(collection(db, path), where('userId', '==', uid), limit(50));
      return onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
          setter(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, path),
      );
    };

    const unsubs = [
      unsubProfile,
      makeSub<Project>('projects', setProjects),
      makeSub<Task>('tasks', setTasks),
      makeSub<CalendarEvent>('calendarEvents', setCalendarEvents),
      makeSub<ScheduleProposal>('scheduleProposals', setScheduleProposals),
      makeSub<Habit>('habits', setHabits),
      makeSub<CustomReminder>('customReminders', setCustomReminders),
      makeSub<HabitLog>('habitLogs', setHabitLogs),
      makeSub<MemoryItem>('memories', setMemories),
      makeSub<DailyReview>('dailyReviews', setDailyReviews),
    ];

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser]);

  const todayDate = useMemo(() => getTodayLocalDate(profile.timezone), [profile.timezone]);

  const awardXp = useCallback(
    async (delta: number) => {
      if (delta <= 0) return;
      const oldLevel = calculateLevelInfo(profile.xp).level;
      const newXp = profile.xp + delta;
      const newLevel = calculateLevelInfo(newXp).level;

      setProfile((prev) => ({ ...prev, xp: newXp, level: newLevel }));

      if (newLevel > oldLevel) {
        playAnimeSfx('levelup', profile.sfxEnabled);
        triggerConfetti();
        addToast(`Naik ke Level ${newLevel}! Kosmetik baru mungkin terbuka.`, 'success');
        triggerVoiceLine(`Sugoi! Selamat naik ke Level ${newLevel}!`, 'celebrating');
      }

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, path), {
            xp: newXp,
            level: newLevel,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [
      profile.xp,
      profile.sfxEnabled,
      firebaseUser,
      triggerConfetti,
      addToast,
      triggerVoiceLine,
    ],
  );

  const enterDemoMode = useCallback(
    (customName?: string, timezone?: string) => {
      const tz = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
      const seed = createSeedData('demo_user', customName || 'Raka', tz);
      setProfile(seed.profile);
      setProjects(seed.projects);
      setTasks(seed.tasks);
      setCalendarEvents(seed.calendarEvents);
      setScheduleProposals(seed.scheduleProposals);
      setHabits(seed.habits);
      setCustomReminders(seed.customReminders);
      setHabitLogs(seed.habitLogs);
      setMemories(seed.memories);
      setDailyReviews(seed.dailyReviews);
      setIsDemoMode(true);
      setShowOnboarding(false);
      setAvatarMood('greeting');
      playAnimeSfx('complete', true);
      addToast('Selamat datang di LIFE OS! Mode demo aktif.', 'info');
    },
    [addToast],
  );

  const completeOnboarding = useCallback(
    async (payload: { displayName: string; timezone: string; categories: string[] }) => {
      setCategories(payload.categories.length > 0 ? payload.categories : DEFAULT_CATEGORIES);
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, path), {
            displayName: payload.displayName,
            timezone: payload.timezone,
            onboardingCompleted: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        enterDemoMode(payload.displayName, payload.timezone);
      }
      setShowOnboarding(false);
    },
    [firebaseUser, enterDemoMode],
  );

  const signInGoogle = useCallback(async () => {
    try {
      await signInWithGooglePopup();
      addToast('Berhasil terhubung dengan Firebase & Google!', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.',
        'warning',
      );
    }
  }, [addToast]);

  const signOutAccount = useCallback(async () => {
    await signOutFirebase();
    setIsDemoMode(true);
    addToast('Keluar dari akun Google. Beralih ke Mode Demo lokal.', 'info');
  }, [addToast]);

  const createTask = useCallback(
    async (input: {
      title: string;
      description?: string;
      category: string;
      priority: Task['priority'];
      projectId?: string;
      dueDate?: string;
      dueTime?: string;
      estimatedMinutes?: number;
      isDailyFocus?: boolean;
      source?: Task['source'];
    }) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('task');
      const newTask: Task = {
        id,
        userId: uid,
        projectId: input.projectId || '',
        title: input.title.trim().slice(0, 200),
        description: input.description?.trim().slice(0, 2000) || '',
        category: input.category || 'Work',
        status: 'todo',
        priority: input.priority || 'P3',
        dueDate: input.dueDate || '',
        dueTime: input.dueTime || '',
        estimatedMinutes: input.estimatedMinutes,
        isDailyFocus: Boolean(input.isDailyFocus),
        xpAwarded: false,
        source: input.source || 'manual',
      };

      if (firebaseUser) {
        const path = `users/${uid}/tasks/${id}`;
        try {
          const docPayload: Record<string, unknown> = {
            userId: uid,
            title: newTask.title,
            category: newTask.category,
            status: newTask.status,
            priority: newTask.priority,
            isDailyFocus: newTask.isDailyFocus,
            xpAwarded: false,
            source: newTask.source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (newTask.projectId) docPayload.projectId = newTask.projectId;
          if (newTask.description) docPayload.description = newTask.description;
          if (newTask.dueDate) docPayload.dueDate = newTask.dueDate;
          if (newTask.dueTime) docPayload.dueTime = newTask.dueTime;
          if (newTask.estimatedMinutes && Number.isFinite(newTask.estimatedMinutes)) {
            docPayload.estimatedMinutes = Math.min(1440, Math.max(1, Math.round(newTask.estimatedMinutes)));
          }
          await setDoc(doc(db, path), docPayload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setTasks((prev) => [newTask, ...prev]);
      }
      playAnimeSfx('pop', profile.sfxEnabled);
      addToast(`Tugas "${newTask.title}" ditambahkan.`, 'success');
    },
    [firebaseUser, profile.sfxEnabled, addToast],
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<Task>) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}/tasks/${taskId}`;
        try {
          const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.projectId !== undefined) cleanPatch.projectId = patch.projectId;
          if (patch.title !== undefined) cleanPatch.title = patch.title.slice(0, 200);
          if (patch.description !== undefined) cleanPatch.description = patch.description.slice(0, 2000);
          if (patch.category !== undefined) cleanPatch.category = patch.category;
          if (patch.priority !== undefined) cleanPatch.priority = patch.priority;
          if (patch.dueDate !== undefined) cleanPatch.dueDate = patch.dueDate;
          if (patch.dueTime !== undefined) cleanPatch.dueTime = patch.dueTime;
          if (patch.estimatedMinutes !== undefined) {
            cleanPatch.estimatedMinutes = patch.estimatedMinutes;
          }
          await updateDoc(doc(db, path), cleanPatch);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
      }
    },
    [firebaseUser],
  );

  const toggleTaskComplete = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;

      const nextStatus: Task['status'] = target.status === 'done' ? 'todo' : 'done';
      const shouldAwardXp = nextStatus === 'done' && !target.xpAwarded;
      const nextXpAwarded = target.xpAwarded || nextStatus === 'done';

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}/tasks/${taskId}`;
        try {
          await updateDoc(doc(db, path), {
            status: nextStatus,
            xpAwarded: nextXpAwarded,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, status: nextStatus, xpAwarded: nextXpAwarded } : t,
          ),
        );
      }

      if (nextStatus === 'done') {
        const focusTasksAfter = tasks.map((t) =>
          t.id === taskId ? { ...t, status: 'done' as const } : t,
        );
        const focusList = focusTasksAfter.filter((t) => t.isDailyFocus);
        const allThreeDone =
          focusList.length >= 3 && focusList.slice(0, 3).every((t) => t.status === 'done');

        if (allThreeDone && !dailyQuestAwardedToday) {
          setDailyQuestAwardedToday(true);
          playAnimeSfx('quest', profile.sfxEnabled);
          triggerConfetti();
          triggerTransientMood('celebrating', 3000, 'encouraging');
          const earned = (shouldAwardXp ? calculateXpForTask(target.priority) : 0) + DAILY_QUEST_BONUS_XP;
          await awardXp(earned);
          addToast(`Daily Quest 3/3 Tuntas! +${earned} XP`, 'success');
          triggerVoiceLine(MOOD_LABELS.celebrating.voiceQuote, 'celebrating');
        } else {
          playAnimeSfx('complete', profile.sfxEnabled);
          triggerTransientMood('celebrating', 1800, 'neutral');
          if (shouldAwardXp) {
            const xp = calculateXpForTask(target.priority);
            await awardXp(xp);
            addToast(`Tugas selesai! +${xp} XP`, 'success');
          } else {
            addToast('Tugas selesai kembali!', 'success');
          }
        }
      }
    },
    [
      tasks,
      firebaseUser,
      dailyQuestAwardedToday,
      profile.sfxEnabled,
      triggerConfetti,
      triggerTransientMood,
      awardXp,
      addToast,
      triggerVoiceLine,
    ],
  );

  const toggleDailyFocus = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const currentFocusCount = tasks.filter((t) => t.isDailyFocus).length;
      if (!target.isDailyFocus && currentFocusCount >= 3) {
        addToast('Fokus Harian maksimal 3 tugas agar tetap ringan dan terarah.', 'info');
        return;
      }
      const nextVal = !target.isDailyFocus;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/tasks/${taskId}`;
        try {
          await updateDoc(doc(db, path), {
            isDailyFocus: nextVal,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, isDailyFocus: nextVal } : t)),
        );
      }
    },
    [tasks, firebaseUser, addToast],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/tasks/${taskId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      }
      addToast('Tugas dihapus.', 'info');
    },
    [firebaseUser, addToast],
  );

  const createProject = useCallback(
    async (input: Omit<Project, 'id' | 'userId'>) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('proj');
      const project: Project = { ...input, id, userId: uid };
      if (firebaseUser) {
        const path = `users/${uid}/projects/${id}`;
        try {
          const { id: _projId, description, targetDate, nextAction, ...projCore } = project;
          await setDoc(doc(db, path), {
            ...projCore,
            ...(description ? { description: description.slice(0, 1000) } : {}),
            ...(targetDate ? { targetDate: targetDate.slice(0, 32) } : {}),
            ...(nextAction ? { nextAction: nextAction.slice(0, 240) } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setProjects((prev) => [project, ...prev]);
      }
      addToast(`Proyek "${project.name}" dibuat.`, 'success');
    },
    [firebaseUser, addToast],
  );

  const updateProjectStatus = useCallback(
    async (projectId: string, status: Project['status']) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/projects/${projectId}`;
        try {
          await updateDoc(doc(db, path), { status, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, status } : p)));
      }
    },
    [firebaseUser],
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/projects/${projectId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
      }
      addToast('Proyek dihapus.', 'info');
    },
    [firebaseUser, addToast],
  );

  const createCalendarEvent = useCallback(
    async (input: Omit<CalendarEvent, 'id' | 'userId'>) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('ev');
      const event: CalendarEvent = { ...input, id, userId: uid };
      if (firebaseUser) {
        const path = `users/${uid}/calendarEvents/${id}`;
        try {
          await setDoc(doc(db, path), {
            userId: uid,
            title: event.title,
            description: event.description || '',
            date: event.date,
            startTime: event.startTime,
            endTime: event.endTime,
            timezone: event.timezone,
            location: event.location || '',
            source: event.source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setCalendarEvents((prev) => [...prev, event]);
      }
      playAnimeSfx('pop', profile.sfxEnabled);
      addToast(`Agenda "${event.title}" tersimpan di kalender.`, 'success');
    },
    [firebaseUser, profile.sfxEnabled, addToast],
  );

  const deleteCalendarEvent = useCallback(
    async (eventId: string) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/calendarEvents/${eventId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setCalendarEvents((prev) => prev.filter((e) => e.id !== eventId));
      }
      addToast('Agenda dihapus dari kalender.', 'info');
    },
    [firebaseUser, addToast],
  );

  const createScheduleProposal = useCallback(
    async (input: {
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      conflictSummary?: string;
    }) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('prop');
      const conflict =
        input.conflictSummary ??
        detectScheduleConflicts(input.date, input.startTime, input.endTime, calendarEvents) ??
        '';
      const proposal: ScheduleProposal = {
        id,
        userId: uid,
        title: input.title,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        conflictSummary: conflict || undefined,
        status: 'pending',
      };
      if (firebaseUser) {
        const path = `users/${uid}/scheduleProposals/${id}`;
        try {
          await setDoc(doc(db, path), {
            userId: uid,
            title: proposal.title,
            date: proposal.date,
            startTime: proposal.startTime,
            endTime: proposal.endTime,
            ...(proposal.conflictSummary ? { conflictSummary: proposal.conflictSummary } : {}),
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setScheduleProposals((prev) => [proposal, ...prev]);
      }
    },
    [firebaseUser, calendarEvents],
  );

  const confirmScheduleProposal = useCallback(
    async (proposalId: string) => {
      const target = scheduleProposals.find((p) => p.id === proposalId);
      if (!target || target.status !== 'pending') return;

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/scheduleProposals/${proposalId}`;
        try {
          await updateDoc(doc(db, path), {
            status: 'accepted',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setScheduleProposals((prev) =>
          prev.map((p) => (p.id === proposalId ? { ...p, status: 'accepted' } : p)),
        );
      }

      await createCalendarEvent({
        title: target.title,
        date: target.date,
        startTime: target.startTime,
        endTime: target.endTime,
        timezone: profile.timezone,
        source: 'assistant',
      });
      triggerTransientMood('encouraging', 2000, 'neutral');
    },
    [scheduleProposals, firebaseUser, createCalendarEvent, profile.timezone, triggerTransientMood],
  );

  const rejectScheduleProposal = useCallback(
    async (proposalId: string) => {
      const target = scheduleProposals.find((p) => p.id === proposalId);
      if (!target || target.status !== 'pending') return;

      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/scheduleProposals/${proposalId}`;
        try {
          await updateDoc(doc(db, path), {
            status: 'rejected',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setScheduleProposals((prev) =>
          prev.map((p) => (p.id === proposalId ? { ...p, status: 'rejected' } : p)),
        );
      }
      addToast('Usulan jadwal ditolak — kalender tidak berubah.', 'info');
    },
    [scheduleProposals, firebaseUser, addToast],
  );

  const createHabit = useCallback(
    async (input: Omit<Habit, 'id' | 'userId' | 'streakCount'>) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('hab');
      const habit: Habit = { ...input, id, userId: uid, streakCount: 0 };
      if (firebaseUser) {
        const path = `users/${uid}/habits/${id}`;
        try {
          await setDoc(doc(db, path), {
            userId: uid,
            name: habit.name,
            category: habit.category,
            localTime: habit.localTime,
            timezone: habit.timezone,
            isPrivate: habit.isPrivate,
            isActive: habit.isActive,
            isWorkout: Boolean(habit.isWorkout),
            streakCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setHabits((prev) => [...prev, habit]);
      }
      addToast(
        habit.isPrivate
          ? 'Rutinitas privat ditambahkan (notifikasi tetap disamarkan).'
          : `Rutinitas "${habit.name}" ditambahkan.`,
        'success',
      );
    },
    [firebaseUser, addToast],
  );

  const toggleHabitActive = useCallback(
    async (habitId: string) => {
      const target = habits.find((h) => h.id === habitId);
      if (!target) return;
      const nextActive = !target.isActive;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/habits/${habitId}`;
        try {
          await updateDoc(doc(db, path), {
            isActive: nextActive,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setHabits((prev) =>
          prev.map((h) => (h.id === habitId ? { ...h, isActive: nextActive } : h)),
        );
      }
    },
    [habits, firebaseUser],
  );

  const logHabitCheckIn = useCallback(
    async (habitId: string, status: HabitLog['status']) => {
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) return;
      const uid = firebaseUser?.uid || 'demo_user';
      const logId = `log_${habitId}_${todayDate}`;
      const existingLog = habitLogs.find((l) => l.habitId === habitId && l.logDate === todayDate);

      if (firebaseUser) {
        const logPath = `users/${uid}/habitLogs/${logId}`;
        try {
          if (existingLog) {
            await updateDoc(doc(db, logPath), { status });
          } else {
            await setDoc(doc(db, logPath), {
              userId: uid,
              habitId,
              logDate: todayDate,
              status,
              createdAt: serverTimestamp(),
            });
          }
          if (status === 'done' && existingLog?.status !== 'done') {
            await updateDoc(doc(db, `users/${uid}/habits/${habitId}`), {
              streakCount: habit.streakCount + 1,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, logPath);
        }
      } else {
        setHabitLogs((prev) => {
          const filtered = prev.filter((l) => !(l.habitId === habitId && l.logDate === todayDate));
          return [...filtered, { id: logId, userId: uid, habitId, logDate: todayDate, status }];
        });
        if (status === 'done' && existingLog?.status !== 'done') {
          setHabits((prev) =>
            prev.map((h) => (h.id === habitId ? { ...h, streakCount: h.streakCount + 1 } : h)),
          );
        }
      }

      if (status === 'done') {
        playAnimeSfx('complete', profile.sfxEnabled);
        if (habit.isPrivate) {
          setAvatarMood('neutral');
          addToast('Rutinitas pribadi tercatat.', 'success');
        } else if (habit.isWorkout) {
          triggerTransientMood('active', 2600, 'encouraging');
          triggerVoiceLine(MOOD_LABELS.active.voiceQuote, 'active');
          addToast(`Check-in olahraga tercatat! +${ROUTINE_CHECKIN_XP} XP`, 'success');
        } else {
          triggerTransientMood('encouraging', 2000, 'neutral');
          addToast(`Rutinitas "${habit.name}" selesai! +${ROUTINE_CHECKIN_XP} XP`, 'success');
        }
        if (existingLog?.status !== 'done') {
          await awardXp(ROUTINE_CHECKIN_XP);
        }
      } else {
        addToast(status === 'snoozed' ? 'Pengingat ditunda sebentar.' : 'Ditandai dilewati hari ini — tetap santai.', 'info');
      }
    },
    [
      habits,
      habitLogs,
      firebaseUser,
      todayDate,
      profile.sfxEnabled,
      triggerTransientMood,
      triggerVoiceLine,
      addToast,
      awardXp,
    ],
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/habits/${habitId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setHabits((prev) => prev.filter((h) => h.id !== habitId));
      }
    },
    [firebaseUser],
  );

  const createCustomReminder = useCallback(
    async (input: Omit<CustomReminder, 'id' | 'userId'>) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('rem');
      const cleanDays = input.days?.length ? input.days : [1, 2, 3, 4, 5, 6, 7];
      const reminder: CustomReminder = {
        ...input,
        id,
        userId: uid,
        days: cleanDays,
        title: input.title.trim().slice(0, 120),
        message: input.message?.trim().slice(0, 400) || undefined,
        speechText: input.speechText?.trim().slice(0, 300) || undefined,
      };
      if (firebaseUser) {
        const path = `users/${uid}/customReminders/${id}`;
        try {
          await setDoc(doc(db, path), {
            userId: uid,
            title: reminder.title,
            category: reminder.category,
            time: reminder.time,
            days: reminder.days,
            ...(reminder.message ? { message: reminder.message } : {}),
            ...(reminder.speechText ? { speechText: reminder.speechText } : {}),
            isPrivate: reminder.isPrivate,
            ignoreQuietHours: reminder.ignoreQuietHours,
            enabled: reminder.enabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setCustomReminders((prev) => [...prev, reminder]);
      }
      playAnimeSfx('pop', profile.sfxEnabled);
      addToast(
        reminder.isPrivate
          ? `Jadwal pengingat privat (${reminder.time}) disimpan.`
          : `Pengingat "${reminder.title}" pukul ${reminder.time} ditambahkan.`,
        'success',
      );
    },
    [firebaseUser, profile.sfxEnabled, addToast],
  );

  const addReminderPresetGroup = useCallback(
    async (items: Array<Omit<CustomReminder, 'id' | 'userId'>>) => {
      let added = 0;
      for (const item of items) {
        const dup = customReminders.some(
          (existing) => existing.title === item.title && existing.time === item.time,
        );
        if (!dup) {
          await createCustomReminder(item);
          added += 1;
        }
      }
      if (added === 0) {
        addToast('Semua jadwal preset ini sudah ada di daftar Anda.', 'info');
      }
    },
    [customReminders, createCustomReminder, addToast],
  );

  const toggleCustomReminder = useCallback(
    async (reminderId: string) => {
      const target = customReminders.find((r) => r.id === reminderId);
      if (!target) return;
      const next = !target.enabled;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/customReminders/${reminderId}`;
        try {
          await updateDoc(doc(db, path), {
            enabled: next,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setCustomReminders((prev) =>
          prev.map((r) => (r.id === reminderId ? { ...r, enabled: next } : r)),
        );
      }
    },
    [customReminders, firebaseUser],
  );

  const deleteCustomReminder = useCallback(
    async (reminderId: string) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/customReminders/${reminderId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setCustomReminders((prev) => prev.filter((r) => r.id !== reminderId));
      }
      addToast('Jadwal pengingat dihapus.', 'info');
    },
    [firebaseUser, addToast],
  );

  const testCustomReminder = useCallback(
    async (reminderId: string) => {
      const target = customReminders.find((r) => r.id === reminderId);
      if (!target) return;
      await triggerCustomReminderNow(target, todayDate, (title, body, speechText, rem) => {
        playAnimeSfx('pop', profile.sfxEnabled);
        addToast(`${title}: ${body}`, 'info');
        if (speechText) {
          const mood: AvatarMood =
            rem.category === 'prayer' || rem.category === 'affirmation'
              ? 'encouraging'
              : rem.category === 'workout' || rem.category === 'hydration'
                ? 'active'
                : 'greeting';
          void speakAnimeVoice({
            text: speechText,
            mood,
            enabled: true,
            onStart: () => setIsSpeaking(true),
            onEnd: () => setIsSpeaking(false),
          });
        }
      });
    },
    [customReminders, todayDate, profile.sfxEnabled, addToast],
  );

  const getDurationSecondsForPhase = useCallback(
    (phase: PomodoroPhase, durs: PomodoroDurations = pomodoroDurations): number => {
      if (phase === 'short_break') return Math.max(1, durs.shortBreakMinutes) * 60;
      if (phase === 'long_break') return Math.max(1, durs.longBreakMinutes) * 60;
      return Math.max(1, durs.focusMinutes) * 60;
    },
    [pomodoroDurations],
  );

  const switchPomodoroPhase = useCallback(
    (phase: PomodoroPhase, autoStart = false) => {
      const secs = getDurationSecondsForPhase(phase);
      setPomodoroPhase(phase);
      setFocusTotalSeconds(secs);
      setFocusSecondsLeft(secs);
      setFocusRunning(autoStart);
      if (phase === 'focus') {
        setAvatarMood(autoStart ? 'focused' : 'neutral');
      } else {
        setAvatarMood('resting');
      }
      playAnimeSfx('pop', profile.sfxEnabled);
    },
    [getDurationSecondsForPhase, profile.sfxEnabled],
  );

  const selectPomodoroPreset = useCallback(
    (presetKey: Exclude<PomodoroPresetKey, 'custom'>) => {
      const p = POMODORO_PRESETS[presetKey];
      const nextDurations: PomodoroDurations = {
        focusMinutes: p.focusMinutes,
        shortBreakMinutes: p.shortBreakMinutes,
        longBreakMinutes: p.longBreakMinutes,
      };
      setPomodoroPreset(presetKey);
      setPomodoroDurations(nextDurations);
      setFocusRunning(false);
      const secs = getDurationSecondsForPhase(pomodoroPhase, nextDurations);
      setFocusTotalSeconds(secs);
      setFocusSecondsLeft(secs);
      playAnimeSfx('pop', profile.sfxEnabled);
    },
    [getDurationSecondsForPhase, pomodoroPhase, profile.sfxEnabled],
  );

  const setCustomPomodoroDurations = useCallback(
    (durations: PomodoroDurations) => {
      const clean: PomodoroDurations = {
        focusMinutes: Math.min(120, Math.max(1, Math.round(durations.focusMinutes || 25))),
        shortBreakMinutes: Math.min(45, Math.max(1, Math.round(durations.shortBreakMinutes || 5))),
        longBreakMinutes: Math.min(60, Math.max(1, Math.round(durations.longBreakMinutes || 15))),
      };
      setPomodoroPreset('custom');
      setPomodoroDurations(clean);
      setFocusRunning(false);
      const secs = getDurationSecondsForPhase(pomodoroPhase, clean);
      setFocusTotalSeconds(secs);
      setFocusSecondsLeft(secs);
    },
    [getDurationSecondsForPhase, pomodoroPhase],
  );

  const resetPomodoroTimer = useCallback(() => {
    setFocusRunning(false);
    const secs = getDurationSecondsForPhase(pomodoroPhase);
    setFocusTotalSeconds(secs);
    setFocusSecondsLeft(secs);
    setAvatarMood(pomodoroPhase === 'focus' ? 'neutral' : 'resting');
  }, [getDurationSecondsForPhase, pomodoroPhase]);

  const enterBrowserFullscreenPortrait = useCallback(() => {
    if (typeof document === 'undefined') return;
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && typeof el.requestFullscreen === 'function') {
        void Promise.resolve(el.requestFullscreen()).catch(() => {});
      }
      const orientationApi = window.screen?.orientation as
        | { lock?: (orientation: string) => Promise<void> }
        | undefined;
      if (orientationApi && typeof orientationApi.lock === 'function') {
        void Promise.resolve(orientationApi.lock('portrait')).catch(() => {});
      }
    } catch {
      // Safe fallback when browser/iframe blocks native Fullscreen API
    }
  }, []);

  const exitBrowserFullscreenPortrait = useCallback(() => {
    if (typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void Promise.resolve(document.exitFullscreen()).catch(() => {});
      }
      const orientationApi = window.screen?.orientation as
        | { unlock?: () => void }
        | undefined;
      if (orientationApi && typeof orientationApi.unlock === 'function') {
        orientationApi.unlock();
      }
    } catch {
      // Ignore exit errors
    }
  }, []);

  const openPomodoroFullscreen = useCallback(() => {
    setPomodoroFullscreenOpen(true);
    enterBrowserFullscreenPortrait();
  }, [enterBrowserFullscreenPortrait]);

  const closePomodoroFullscreen = useCallback(() => {
    setPomodoroFullscreenOpen(false);
    exitBrowserFullscreenPortrait();
  }, [exitBrowserFullscreenPortrait]);

  const attachFocusTask = useCallback((taskId: string | null) => {
    setActiveFocusTaskId(taskId);
    if (taskId) {
      setPomodoroTaskIds((prev) => (prev.includes(taskId) ? prev : [taskId, ...prev]));
    }
  }, []);

  const togglePomodoroTask = useCallback((taskId: string) => {
    setPomodoroTaskIds((prev) => {
      if (prev.includes(taskId)) {
        const next = prev.filter((id) => id !== taskId);
        setActiveFocusTaskId((cur) => (cur === taskId ? next[0] || null : cur));
        return next;
      }
      setActiveFocusTaskId((cur) => cur || taskId);
      return [...prev, taskId];
    });
  }, []);

  const startFocusTimer = useCallback(
    (taskId: string | null, minutes?: number) => {
      const target = taskId ? tasks.find((t) => t.id === taskId) : undefined;
      const mins = minutes && minutes >= 1 ? Math.min(120, Math.round(minutes)) : target?.estimatedMinutes || pomodoroDurations.focusMinutes;
      const secs = mins * 60;
      setPomodoroPhase('focus');
      setActiveFocusTaskId(taskId);
      setPomodoroTaskIds((prev) => {
        const prevHasOpen = prev.some((id) => {
          const found = tasks.find((t) => t.id === id);
          return found && found.status !== 'done' && found.status !== 'archived';
        });
        if (prev.length > 0 && prevHasOpen) {
          return taskId && !prev.includes(taskId) ? [taskId, ...prev] : prev;
        }
        const initialQueue = selectSessionFocusTasks(tasks, [], taskId, 4);
        return initialQueue.map((t) => t.id);
      });
      setFocusTotalSeconds(secs);
      setFocusSecondsLeft(secs);
      setFocusRunning(true);
      setPomodoroFullscreenOpen(true);
      enterBrowserFullscreenPortrait();
      setAvatarMood('focused');
      playAnimeSfx('pop', profile.sfxEnabled);
      if (target) {
        addToast(`Pomodoro Fokus dimulai untuk "${target.title}".`, 'info');
        triggerVoiceLine(MOOD_LABELS.focused.voiceQuote, 'focused');
      } else {
        addToast(`Sesi Fokus Pomodoro ${mins} menit dimulai!`, 'info');
        triggerVoiceLine(MOOD_LABELS.focused.voiceQuote, 'focused');
      }
    },
    [tasks, pomodoroDurations.focusMinutes, profile.sfxEnabled, addToast, triggerVoiceLine, enterBrowserFullscreenPortrait],
  );

  const toggleFocusTimer = useCallback(() => {
    setFocusRunning((prev) => {
      const next = !prev;
      if (pomodoroPhase === 'focus') {
        setAvatarMood(next ? 'focused' : 'encouraging');
        if (next) {
          setPomodoroFullscreenOpen(true);
          enterBrowserFullscreenPortrait();
        }
      } else {
        setAvatarMood('resting');
      }
      return next;
    });
  }, [pomodoroPhase, enterBrowserFullscreenPortrait]);

  const stopFocusTimer = useCallback(() => {
    setFocusRunning(false);
    setPomodoroFullscreenOpen(false);
    exitBrowserFullscreenPortrait();
    setActiveFocusTaskId(null);
    setPomodoroPhase('focus');
    const secs = pomodoroDurations.focusMinutes * 60;
    setFocusTotalSeconds(secs);
    setFocusSecondsLeft(secs);
    setAvatarMood(getBaselineMoodForHour(getHourInTimezone(profile.timezone)));
  }, [pomodoroDurations.focusMinutes, profile.timezone, exitBrowserFullscreenPortrait]);

  onPomodoroFinishRef.current = () => {
    setFocusRunning(false);
    if (pomodoroPhase === 'focus') {
      const nextSessions = pomodoroCompletedSessions + 1;
      const addedMins = Math.max(1, Math.round(focusTotalSeconds / 60));
      const nextMins = pomodoroTotalMinutesToday + addedMins;
      setPomodoroCompletedSessions(nextSessions);
      setPomodoroTotalMinutesToday(nextMins);
      try {
        localStorage.setItem(
          POMODORO_STATS_STORAGE_KEY,
          JSON.stringify({ date: todayDate, sessions: nextSessions, minutes: nextMins }),
        );
      } catch {
        // Ignore storage quota issues
      }
      playAnimeSfx('quest', profile.sfxEnabled);
      triggerConfetti();
      void awardXp(POMODORO_SESSION_XP);
      addToast(`Sesi Pomodoro #${nextSessions} selesai! +${POMODORO_SESSION_XP} XP`, 'success');
      triggerVoiceLine(MOOD_LABELS.celebrating.voiceQuote, 'celebrating');
      triggerTransientMood('celebrating', 3200, 'resting');
      const nextBreakPhase: PomodoroPhase = nextSessions % 4 === 0 ? 'long_break' : 'short_break';
      const breakSecs = getDurationSecondsForPhase(nextBreakPhase);
      setPomodoroPhase(nextBreakPhase);
      setFocusTotalSeconds(breakSecs);
      setFocusSecondsLeft(breakSecs);
    } else {
      playAnimeSfx('complete', profile.sfxEnabled);
      addToast('Waktu istirahat selesai! Siap lanjut sesi fokus berikutnya.', 'info');
      triggerVoiceLine(MOOD_LABELS.encouraging.voiceQuote, 'encouraging');
      const focusSecs = getDurationSecondsForPhase('focus');
      setPomodoroPhase('focus');
      setFocusTotalSeconds(focusSecs);
      setFocusSecondsLeft(focusSecs);
      setAvatarMood('neutral');
    }
  };

  const createMemory = useCallback(
    async (input: Omit<MemoryItem, 'id' | 'userId'>) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = makeId('mem');
      const mem: MemoryItem = { ...input, id, userId: uid };
      if (firebaseUser) {
        const path = `users/${uid}/memories/${id}`;
        try {
          const { id: _memId, ...memCore } = mem;
          await setDoc(doc(db, path), {
            ...memCore,
            content: memCore.content.slice(0, 600),
            source: memCore.source.slice(0, 60),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setMemories((prev) => [mem, ...prev]);
      }
      addToast('Memori pribadi disimpan.', 'success');
    },
    [firebaseUser, addToast],
  );

  const toggleMemoryActive = useCallback(
    async (memoryId: string) => {
      const target = memories.find((m) => m.id === memoryId);
      if (!target) return;
      const next = !target.isActive;
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/memories/${memoryId}`;
        try {
          await updateDoc(doc(db, path), { isActive: next, updatedAt: serverTimestamp() });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setMemories((prev) =>
          prev.map((m) => (m.id === memoryId ? { ...m, isActive: next } : m)),
        );
      }
    },
    [memories, firebaseUser],
  );

  const deleteMemory = useCallback(
    async (memoryId: string) => {
      if (firebaseUser) {
        const path = `users/${firebaseUser.uid}/memories/${memoryId}`;
        try {
          await deleteDoc(doc(db, path));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      }
      addToast('Memori dihapus.', 'info');
    },
    [firebaseUser, addToast],
  );

  const saveDailyReview = useCallback(
    async (input: Omit<DailyReview, 'id' | 'userId'>) => {
      const uid = firebaseUser?.uid || 'demo_user';
      const id = `rev_${input.reviewDate}`;
      const existing = dailyReviews.find((r) => r.reviewDate === input.reviewDate);
      const review: DailyReview = { ...input, id, userId: uid };
      if (firebaseUser) {
        const path = `users/${uid}/dailyReviews/${id}`;
        try {
          if (existing) {
            await updateDoc(doc(db, path), {
              completedSummary: input.completedSummary || '',
              blockers: input.blockers || '',
              reflection: input.reflection || '',
              tomorrowFocus: input.tomorrowFocus || '',
              energyLevel: input.energyLevel,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, path), {
              userId: uid,
              reviewDate: input.reviewDate,
              completedSummary: input.completedSummary || '',
              blockers: input.blockers || '',
              reflection: input.reflection || '',
              tomorrowFocus: input.tomorrowFocus || '',
              energyLevel: input.energyLevel,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      } else {
        setDailyReviews((prev) => [
          review,
          ...prev.filter((r) => r.reviewDate !== input.reviewDate),
        ]);
      }
      if (!existing) {
        await awardXp(DAILY_REVIEW_XP);
        addToast(`Refleksi harian tersimpan! +${DAILY_REVIEW_XP} XP`, 'success');
      } else {
        addToast('Refleksi harian diperbarui.', 'success');
      }
      triggerTransientMood('resting', 2200, 'neutral');
    },
    [firebaseUser, dailyReviews, awardXp, addToast, triggerTransientMood],
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserProfile>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}`;
        const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
        const profileKeys = [
          'displayName',
          'timezone',
          'locale',
          'preferredAiProvider',
          'workdayStart',
          'workdayEnd',
          'quietHoursStart',
          'quietHoursEnd',
          'onboardingCompleted',
        ] as const;
        const avatarKeys = [
          'avatarOutfit',
          'avatarAccessory',
          'voiceEnabled',
          'sfxEnabled',
          'reducedMotion',
          'themeMode',
        ] as const;

        const hasProfile = profileKeys.some((k) => k in patch);
        const hasAvatar = avatarKeys.some((k) => k in patch);

        if (hasProfile) {
          for (const k of profileKeys) {
            if (patch[k] !== undefined) clean[k] = patch[k];
          }
          try {
            await updateDoc(doc(db, path), clean);
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        }
        if (hasAvatar) {
          const avatarClean: Record<string, unknown> = { updatedAt: serverTimestamp() };
          for (const k of avatarKeys) {
            if (patch[k] !== undefined) avatarClean[k] = patch[k];
          }
          try {
            await updateDoc(doc(db, path), avatarClean);
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        }
      }
    },
    [firebaseUser],
  );

  const addCategory = useCallback((name: string) => {
    const clean = name.trim().slice(0, 50);
    if (!clean) return;
    setCategories((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  }, []);

  const archiveCategory = useCallback((name: string) => {
    setCategories((prev) => (prev.length <= 1 ? prev : prev.filter((c) => c !== name)));
  }, []);

  const sendAssistantMessage = useCallback(
    async (message: string, providerOverride?: AIProvider) => {
      const trimmed = message.trim();
      if (!trimmed) return;
      const userMsg: ChatMessage = {
        id: makeId('msg_u'),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, userMsg]);
      setAvatarMood('thinking');

      const provider = providerOverride ?? profile.preferredAiProvider;
      const sanitizedContext = {
        tasks: tasks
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
        projects: projects
          .filter((p) => p.status === 'active')
          .slice(0, 10)
          .map((p) => ({
            name: p.name,
            category: p.category,
            nextAction: p.nextAction || null,
            targetDate: p.targetDate || null,
          })),
        calendarEvents: calendarEvents.slice(0, 15).map((e) => ({
          title: e.title,
          date: e.date,
          startTime: e.startTime,
          endTime: e.endTime,
        })),
        publicRoutines: habits
          .filter((h) => h.isActive && !h.isPrivate)
          .slice(0, 8)
          .map((h) => ({ name: h.name, localTime: h.localTime })),
        memories: memories
          .filter((m) => m.isActive && !m.isSensitive)
          .slice(0, 10)
          .map((m) => ({ type: m.memoryType, content: m.content })),
      };

      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            provider,
            timezone: profile.timezone,
            currentLocalDate: todayDate,
            displayName: profile.displayName,
            history: chatMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            context: sanitizedContext,
          }),
        });

        const data = (await res.json()) as {
          text?: string;
          error?: string;
          provider?: AIProvider;
          actions?: AssistantActionResult[];
          avatarMood?: AvatarMood;
          voiceLine?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Gagal mendapatkan respons dari AI Buddy.');
        }

        const actions = data.actions ?? [];
        for (const action of actions) {
          if (action.type === 'task.created' && action.task) {
            const matchedProj = action.task.projectName
              ? projects.find((p) =>
                  p.name.toLowerCase().includes(action.task!.projectName!.toLowerCase()),
                )
              : undefined;
            await createTask({
              title: action.task.title,
              priority: action.task.priority,
              category: action.task.category,
              dueDate: action.task.dueDate,
              dueTime: action.task.dueTime,
              estimatedMinutes: action.task.estimatedMinutes,
              projectId: matchedProj?.id,
              source: 'assistant',
            });
          } else if (action.type === 'schedule.proposed' && action.proposal) {
            await createScheduleProposal(action.proposal);
          } else if (action.type === 'memory.suggested' && action.memory) {
            await createMemory({
              memoryType: action.memory.memoryType,
              content: action.memory.content,
              source: 'assistant',
              confidence: 0.85,
              isSensitive: false,
              isActive: true,
            });
          }
        }

        const replyMood = data.avatarMood || 'encouraging';
        const assistantMsg: ChatMessage = {
          id: makeId('msg_a'),
          role: 'assistant',
          content: data.text || 'Siap! Ada lagi yang ingin kita rapikan?',
          provider: data.provider || provider,
          actions,
          avatarMood: replyMood,
          voiceLine: data.voiceLine,
          createdAt: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
        triggerTransientMood(replyMood, 2400, 'neutral');
      } catch (err) {
        const errMessage =
          err instanceof Error ? err.message : 'Koneksi ke server AI sedang terganggu.';
        setChatMessages((prev) => [
          ...prev,
          {
            id: makeId('msg_err'),
            role: 'assistant',
            content: `Maaf, permintaan belum berhasil diproses: ${errMessage}`,
            provider,
            avatarMood: 'neutral',
            createdAt: new Date().toISOString(),
          },
        ]);
        setAvatarMood('neutral');
      }
    },
    [
      profile.preferredAiProvider,
      profile.timezone,
      profile.displayName,
      tasks,
      projects,
      calendarEvents,
      habits,
      memories,
      todayDate,
      chatMessages,
      createTask,
      createScheduleProposal,
      createMemory,
      triggerTransientMood,
    ],
  );

  const resetAllDemoData = useCallback(() => {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    const fresh = createSeedData('demo_user', profile.displayName, profile.timezone);
    setProfile(fresh.profile);
    setProjects(fresh.projects);
    setTasks(fresh.tasks);
    setCalendarEvents(fresh.calendarEvents);
    setScheduleProposals(fresh.scheduleProposals);
    setHabits(fresh.habits);
    setCustomReminders(fresh.customReminders);
    setHabitLogs(fresh.habitLogs);
    setMemories(fresh.memories);
    setDailyReviews(fresh.dailyReviews);
    setDailyQuestAwardedToday(false);
    setFocusRunning(false);
    setActiveFocusTaskId(null);
    addToast('Data demo dikembalikan ke awal.', 'info');
  }, [profile.displayName, profile.timezone, addToast]);

  const levelInfo = useMemo(() => calculateLevelInfo(profile.xp), [profile.xp]);

  const dailyQuestCompletedCount = useMemo(() => {
    const focus = tasks.filter((t) => t.isDailyFocus).slice(0, 3);
    return focus.filter((t) => t.status === 'done').length;
  }, [tasks]);

  const cosmetics = useMemo(() => {
    const completedTasksCount = tasks.filter((t) => t.status === 'done').length;
    const completedDeepFocusCount = tasks.filter(
      (t) => t.status === 'done' && (t.priority === 'P1' || t.priority === 'P2'),
    ).length;
    const routineCheckinsCount = habitLogs.filter((l) => l.status === 'done').length;
    return getUnlockedCosmetics({
      level: levelInfo.level,
      completedTasksCount,
      completedDeepFocusCount,
      routineCheckinsCount,
      dailyQuestsCompleted: dailyQuestAwardedToday || dailyQuestCompletedCount >= 3 ? 1 : 0,
    });
  }, [tasks, habitLogs, levelInfo.level, dailyQuestAwardedToday, dailyQuestCompletedCount]);

  const value: LifeOsContextValue = {
    authReady,
    firebaseUser,
    isDemoMode,
    loading,
    showOnboarding,
    profile,
    categories,
    projects,
    tasks,
    calendarEvents,
    scheduleProposals,
    habits,
    customReminders,
    habitLogs,
    memories,
    dailyReviews,
    chatMessages,
    avatarMood,
    avatarStyle,
    isSpeaking,
    todayDate,
    toasts,
    cosmetics,
    levelInfo,
    dailyQuestCompletedCount,
    activeFocusTaskId,
    pomodoroTaskIds,
    pomodoroFullscreenOpen,
    focusSecondsLeft,
    focusTotalSeconds,
    focusRunning,
    pomodoroPhase,
    pomodoroPreset,
    pomodoroDurations,
    pomodoroCompletedSessions,
    pomodoroTotalMinutesToday,
    setAvatarMood,
    setAvatarStyle,
    triggerVoiceLine,
    dismissToast,
    enterDemoMode,
    completeOnboarding,
    signInGoogle,
    signOutAccount,
    startFocusTimer,
    toggleFocusTimer,
    stopFocusTimer,
    selectPomodoroPreset,
    setCustomPomodoroDurations,
    switchPomodoroPhase,
    resetPomodoroTimer,
    attachFocusTask,
    togglePomodoroTask,
    openPomodoroFullscreen,
    closePomodoroFullscreen,
    createTask,
    updateTask,
    toggleTaskComplete,
    toggleDailyFocus,
    deleteTask,
    createProject,
    updateProjectStatus,
    deleteProject,
    createCalendarEvent,
    deleteCalendarEvent,
    createScheduleProposal,
    confirmScheduleProposal,
    rejectScheduleProposal,
    createHabit,
    toggleHabitActive,
    logHabitCheckIn,
    deleteHabit,
    createCustomReminder,
    addReminderPresetGroup,
    toggleCustomReminder,
    deleteCustomReminder,
    testCustomReminder,
    createMemory,
    toggleMemoryActive,
    deleteMemory,
    saveDailyReview,
    updatePreferences,
    addCategory,
    archiveCategory,
    sendAssistantMessage,
    resetAllDemoData,
  };

  return <LifeOsContext.Provider value={value}>{children}</LifeOsContext.Provider>;
};

export function useLifeOs() {
  const ctx = useContext(LifeOsContext);
  if (!ctx) throw new Error('useLifeOs must be used inside LifeOsProvider');
  return ctx;
}
