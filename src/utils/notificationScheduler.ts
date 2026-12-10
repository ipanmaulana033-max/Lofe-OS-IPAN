import type { CustomReminder, Habit } from '../types/lifeos';
import {
  formatNotificationPayload,
  getDueRemindersForSlot,
  getTimeAndWeekdayInTimezone,
} from './productivityRules';

const FIRED_STORAGE_KEY = 'life_os_fired_reminders_v1';
const DB_NAME = 'life-os-reminders-db';
const DB_VERSION = 1;
const STORE_CONFIG = 'config';

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export interface NotificationCapabilities {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  serviceWorkerReady: boolean;
  periodicSyncSupported: boolean;
  timestampTriggerSupported: boolean;
}

export async function registerLifeOsServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (!swRegistrationPromise) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshedForSwUpdate = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !refreshedForSwUpdate) {
        refreshedForSwUpdate = true;
        window.location.reload();
      }
    });

    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then(async (reg) => {
        reg.update().catch(() => {});
        try {
          const periodicSync = (
            reg as unknown as {
              periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
            }
          ).periodicSync;
          if (periodicSync) {
            await periodicSync.register('life-os-reminder-sync', {
              minInterval: 15 * 60 * 1000,
            });
          }
        } catch {
          // Periodic Background Sync permission requires PWA install or browser support
        }
        return reg;
      })
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export async function getNotificationCapabilities(): Promise<NotificationCapabilities> {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const permission = supported ? Notification.permission : 'unsupported';
  const reg = await registerLifeOsServiceWorker();
  const timestampTriggerSupported =
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'showTrigger' in (Notification.prototype as object);
  const periodicSyncSupported = Boolean(reg && 'periodicSync' in reg);

  return {
    supported,
    permission,
    serviceWorkerReady: Boolean(reg),
    periodicSyncSupported,
    timestampTriggerSupported,
  };
}

function loadFiredForDate(dateStr: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as { dateStr?: string; ids?: string[] };
    if (parsed.dateStr !== dateStr || !Array.isArray(parsed.ids)) return new Set();
    return new Set(parsed.ids);
  } catch {
    return new Set();
  }
}

function saveFiredForDate(dateStr: string, ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify({ dateStr, ids: Array.from(ids) }));
  } catch {
    // Ignore storage error
  }
}

function writeScheduleToIdb(payload: unknown): Promise<void> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CONFIG)) {
          db.createObjectStore(STORE_CONFIG);
        }
        if (!db.objectStoreNames.contains('fired')) {
          db.createObjectStore('fired');
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(STORE_CONFIG, 'readwrite');
        tx.objectStore(STORE_CONFIG).put(payload, 'schedule');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function buildCombinedReminders(
  customReminders: CustomReminder[],
  habits: Habit[],
): CustomReminder[] {
  const fromHabits: CustomReminder[] = habits
    .filter((h) => h.isActive && h.localTime)
    .map((h) => ({
      id: `habit_rem_${h.id}`,
      userId: h.userId,
      title: h.isPrivate ? 'Rutinitas Pribadi' : h.name,
      category: h.isWorkout ? 'workout' : h.isPrivate ? 'medication' : 'custom',
      time: h.localTime,
      days: h.activeDays?.length ? h.activeDays : [1, 2, 3, 4, 5, 6, 7],
      message: h.isPrivate
        ? undefined
        : `Pengingat rutinitas ${h.category} (${h.localTime}).`,
      isPrivate: h.isPrivate,
      ignoreQuietHours: false,
      enabled: h.isActive,
    }));

  return [...customReminders, ...fromHabits];
}

export async function syncRemindersWithServiceWorker(params: {
  customReminders: CustomReminder[];
  habits: Habit[];
  timezone: string;
  quietHoursStart: string;
  quietHoursEnd: string;
}) {
  const combined = buildCombinedReminders(params.customReminders, params.habits);
  const payload = {
    reminders: combined,
    timezone: params.timezone,
    quietHoursStart: params.quietHoursStart,
    quietHoursEnd: params.quietHoursEnd,
    updatedAt: Date.now(),
  };

  await writeScheduleToIdb(payload);

  const reg = await registerLifeOsServiceWorker();
  const target = reg?.active || navigator.serviceWorker?.controller;
  if (target) {
    target.postMessage({ type: 'SYNC_REMINDERS', payload });
  }
}

export async function dispatchNotificationThroughSw(title: string, body: string, tag: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const reg = await registerLifeOsServiceWorker();
  if (reg && 'showNotification' in reg) {
    await reg.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag,
      data: { url: '/' },
    });
    return;
  }
  new Notification(title, { body, icon: '/pwa-192x192.png', tag });
}

export async function sendTestBackgroundNotification() {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return false;
  }
  const reg = await registerLifeOsServiceWorker();
  const target = reg?.active || navigator.serviceWorker?.controller;
  if (target) {
    target.postMessage({
      type: 'TEST_BACKGROUND_NOTIFICATION',
      payload: {
        title: 'LIFE OS · Pengingat Latar Belakang Aktif',
        body: 'Jadwal afirmasi, sholat, olahraga, dan obat siap dikirim via Service Worker.',
      },
    });
    return true;
  }
  await dispatchNotificationThroughSw(
    'LIFE OS · Pengingat Aktif',
    'Notifikasi terjadwal siap berjalan.',
    'lifeos-test',
  );
  return true;
}

export async function triggerCustomReminderNow(
  rem: CustomReminder,
  dateStr: string,
  onInAppNotify?: (
    title: string,
    body: string,
    speechText: string,
    reminder: CustomReminder,
  ) => void,
) {
  const payload = formatNotificationPayload(rem, dateStr);
  onInAppNotify?.(payload.title, payload.body, payload.speechText, rem);
  await dispatchNotificationThroughSw(payload.title, payload.body, `lifeos-rem-${rem.id}`);
}

export async function checkAndTriggerDueReminders(params: {
  customReminders: CustomReminder[];
  habits: Habit[];
  timezone: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  onInAppNotify?: (
    title: string,
    body: string,
    speechText: string,
    reminder: CustomReminder,
  ) => void;
}) {
  const { timeHHMM, isoWeekday, dateStr } = getTimeAndWeekdayInTimezone(params.timezone);
  const alreadyFired = loadFiredForDate(dateStr);
  const combined = buildCombinedReminders(params.customReminders, params.habits);

  const due = getDueRemindersForSlot({
    reminders: combined,
    currentTimeHHMM: timeHHMM,
    currentIsoWeekday: isoWeekday,
    quietHoursStart: params.quietHoursStart,
    quietHoursEnd: params.quietHoursEnd,
    alreadyFiredIds: alreadyFired,
  });

  if (due.length === 0) return;

  for (const rem of due) {
    alreadyFired.add(rem.id);
    const payload = formatNotificationPayload(rem, dateStr);
    params.onInAppNotify?.(payload.title, payload.body, payload.speechText, rem);
    await dispatchNotificationThroughSw(payload.title, payload.body, `lifeos-rem-${rem.id}`);
  }
  saveFiredForDate(dateStr, alreadyFired);
}
