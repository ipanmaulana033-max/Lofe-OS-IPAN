const CACHE_NAME = 'life-os-cache-v5';
const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/assets/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/assets/aistudio/Gemini_Generated_Image_w2i1wyw2i1wyw2i1_6a9774ee.jpeg',
];

const DB_NAME = 'life-os-reminders-db';
const DB_VERSION = 1;
const STORE_CONFIG = 'config';
const STORE_FIRED = 'fired';

const AFFIRMATIONS = [
  'Hari ini cukup melangkah dengan tenang — setiap progres kecilmu berarti besar.',
  'Kamu tidak perlu sempurna hari ini, cukup hadir dan selesaikan satu fokus utama dulu.',
  'Energi dan waktumu berharga; pilih prioritas terbaik dan beri ruang untuk rehat.',
  'Langkah pelan yang konsisten selalu mengalahkan terburu-buru. Semangat hari ini!',
  'Kamu punya kemampuan menyelesaikan hal penting hari ini dengan kepala jernih.',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Never cache Vite dev modules or source files so preview always reflects latest edits
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t')
  ) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/') || caches.match(req)),
    );
    return;
  }

  // Network-first with offline cache fallback so updates always appear immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/'))),
  );
});

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CONFIG)) {
        db.createObjectStore(STORE_CONFIG);
      }
      if (!db.objectStoreNames.contains(STORE_FIRED)) {
        db.createObjectStore(STORE_FIRED);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(storeName, key) {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(undefined);
  });
}

async function idbSet(storeName, key, val) {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(val, key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

function parseMinutes(hhmm) {
  const parts = String(hhmm || '00:00').split(':');
  return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
}

function inQuietHours(hhmm, start, end) {
  const c = parseMinutes(hhmm);
  const s = parseMinutes(start);
  const e = parseMinutes(end);
  if (s === e) return false;
  if (s < e) return c >= s && c < e;
  return c >= s || c < e;
}

function getLocalClock(timezone) {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone || 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hour12: false,
    }).formatToParts(now);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    const rawHour = get('hour');
    const hh = rawHour === '24' ? '00' : rawHour.padStart(2, '0');
    const mm = get('minute').padStart(2, '0');
    const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
    return {
      timeHHMM: `${hh}:${mm}`,
      isoWeekday: map[get('weekday')] || 1,
      dateStr: `${get('year')}-${get('month')}-${get('day')}`,
    };
  } catch {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const d = now.getDay();
    return {
      timeHHMM: `${hh}:${mm}`,
      isoWeekday: d === 0 ? 7 : d,
      dateStr: now.toISOString().slice(0, 10),
    };
  }
}

function buildPayload(rem, dateStr) {
  if (rem.isPrivate) {
    return {
      title: 'LIFE OS · Pengingat Rutinitas',
      body: 'Ada jadwal pribadi yang sudah tiba. Buka aplikasi saat Anda siap.',
      speechText: 'Ada jadwal pengingat pribadi yang sudah tiba.',
    };
  }
  if (rem.category === 'affirmation') {
    const idx = parseInt(dateStr.replace(/-/g, ''), 10) % AFFIRMATIONS.length;
    const body = (rem.message && rem.message.trim()) || AFFIRMATIONS[idx || 0];
    return {
      title: `LIFE OS · ${rem.title}`,
      body,
      speechText: (rem.speechText && rem.speechText.trim()) || body,
    };
  }
  const body = (rem.message && rem.message.trim()) || 'Waktunya check-in jadwal yang Anda atur.';
  return {
    title: `LIFE OS · ${rem.title}`,
    body,
    speechText: (rem.speechText && rem.speechText.trim()) || (rem.message && rem.message.trim()) || rem.title,
  };
}

async function scheduleTimestampTriggers(config) {
  if (typeof self.TimestampTrigger === 'undefined') return;
  if (!config || !Array.isArray(config.reminders)) return;

  try {
    const existing = await self.registration.getNotifications({ includeTriggered: true });
    for (const n of existing) {
      if (n.tag && n.tag.startsWith('lifeos-scheduled-')) n.close();
    }
  } catch {
    // Ignore unsupported includeTriggered
  }

  const clock = getLocalClock(config.timezone);
  const nowMs = Date.now();
  const [curH, curM] = clock.timeHHMM.split(':').map(Number);
  const curTotalMin = curH * 60 + curM;

  for (const rem of config.reminders) {
    if (!rem.enabled || !rem.time) continue;
    const [rH, rM] = rem.time.split(':').map(Number);
    const remTotalMin = rH * 60 + rM;
    let deltaMin = remTotalMin - curTotalMin;
    if (deltaMin <= 0) deltaMin += 24 * 60;
    const targetMs = nowMs + deltaMin * 60 * 1000;
    const payload = buildPayload(rem, clock.dateStr);
    try {
      await self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `lifeos-scheduled-${rem.id}`,
        renotify: true,
        showTrigger: new self.TimestampTrigger(targetMs),
        data: { url: '/', reminderId: rem.id },
      });
    } catch {
      // TimestampTrigger not active in this browser session
    }
  }
}

async function checkAndFireDueReminders(graceMinutes = 10) {
  const config = await idbGet(STORE_CONFIG, 'schedule');
  if (!config || !Array.isArray(config.reminders)) return;
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return;

  const clock = getLocalClock(config.timezone);
  const inQuiet = inQuietHours(clock.timeHHMM, config.quietHoursStart, config.quietHoursEnd);
  const curMin = parseMinutes(clock.timeHHMM);

  for (const rem of config.reminders) {
    if (!rem.enabled) continue;
    if (Array.isArray(rem.days) && !rem.days.includes(clock.isoWeekday)) continue;
    if (inQuiet && !rem.ignoreQuietHours) continue;

    const remMin = parseMinutes(rem.time);
    const diff = curMin - remMin;
    if (diff < 0 || diff > graceMinutes) continue;

    const firedKey = `${rem.id}::${clock.dateStr}`;
    const already = await idbGet(STORE_FIRED, firedKey);
    if (already) continue;

    await idbSet(STORE_FIRED, firedKey, true);
    const payload = buildPayload(rem, clock.dateStr);
    await self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `lifeos-rem-${rem.id}`,
      renotify: true,
      data: { url: '/', reminderId: rem.id, speechText: payload.speechText },
    });

    const openClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of openClients) {
      client.postMessage({
        type: 'REMINDER_FIRED',
        payload: {
          reminderId: rem.id,
          category: rem.category,
          title: payload.title,
          body: payload.body,
          speechText: payload.speechText,
        },
      });
    }
  }
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SYNC_REMINDERS' && data.payload) {
    event.waitUntil(
      idbSet(STORE_CONFIG, 'schedule', data.payload)
        .then(() => scheduleTimestampTriggers(data.payload))
        .then(() => checkAndFireDueReminders(1)),
    );
  } else if (data.type === 'TEST_BACKGROUND_NOTIFICATION') {
    const title = (data.payload && data.payload.title) || 'LIFE OS · Pengingat Latar Belakang Aktif';
    const body =
      (data.payload && data.payload.body) ||
      'Notifikasi Service Worker siap mengirim pengingat afirmasi, sholat, olahraga, atau obat meski tab tidak dibuka.';
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'lifeos-test-notif',
        renotify: true,
        data: { url: '/' },
      }),
    );
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'life-os-reminder-sync') {
    event.waitUntil(checkAndFireDueReminders(20));
  }
});

self.addEventListener('push', (event) => {
  let title = 'LIFE OS · Pengingat Jadwal';
  let body = 'Ada pengingat harian yang menunggumu di LIFE OS.';
  try {
    if (event.data) {
      const json = event.data.json();
      if (json.title) title = json.title;
      if (json.body) body = json.body;
    }
  } catch {
    if (event.data) body = event.data.text() || body;
  }
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'lifeos-push',
      renotify: true,
      data: { url: '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    }),
  );
});
