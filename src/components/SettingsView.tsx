import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Brain,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import {
  ACCESSORY_CATALOG,
  MOOD_LABELS,
  OUTFIT_CATALOG,
  REMINDER_CATEGORY_LABELS,
  REMINDER_PRESETS,
} from '../data/seedData';
import {
  getNotificationCapabilities,
  sendTestBackgroundNotification,
  type NotificationCapabilities,
} from '../utils/notificationScheduler';
import { PWAInstallButton } from '../hooks/usePWAInstall';
import type { AvatarMood, MemoryItem, ReminderCategory } from '../types/lifeos';

const ALL_MOODS: AvatarMood[] = [
  'neutral',
  'greeting',
  'thinking',
  'encouraging',
  'celebrating',
  'focused',
  'resting',
  'active',
  'sleepy',
];

const WEEKDAY_LABELS = [
  { day: 1, label: 'Sen' },
  { day: 2, label: 'Sel' },
  { day: 3, label: 'Rab' },
  { day: 4, label: 'Kam' },
  { day: 5, label: 'Jum' },
  { day: 6, label: 'Sab' },
  { day: 7, label: 'Min' },
];

export const SettingsView: React.FC = () => {
  const {
    profile,
    firebaseUser,
    cosmetics,
    memories,
    tasks,
    projects,
    calendarEvents,
    habits,
    customReminders,
    avatarMood,
    avatarStyle,
    isSpeaking,
    setAvatarMood,
    setAvatarStyle,
    triggerVoiceLine,
    updatePreferences,
    signInGoogle,
    signOutAccount,
    createMemory,
    toggleMemoryActive,
    deleteMemory,
    createCustomReminder,
    addReminderPresetGroup,
    toggleCustomReminder,
    deleteCustomReminder,
    testCustomReminder,
    resetAllDemoData,
  } = useLifeOs();

  const [previewMood, setPreviewMood] = useState<AvatarMood>(avatarMood);
  const [memType, setMemType] = useState<MemoryItem['memoryType']>('preference');
  const [memContent, setMemContent] = useState('');
  const [memSensitive, setMemSensitive] = useState(false);

  // Notification capabilities
  const [notifCaps, setNotifCaps] = useState<NotificationCapabilities>({
    supported: typeof Notification !== 'undefined',
    permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
    serviceWorkerReady: false,
    periodicSyncSupported: false,
    timestampTriggerSupported: false,
  });

  // Custom scheduled reminder form
  const [remTitle, setRemTitle] = useState('');
  const [remCategory, setRemCategory] = useState<ReminderCategory>('affirmation');
  const [remTime, setRemTime] = useState('06:30');
  const [remDays, setRemDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [remMessage, setRemMessage] = useState('');
  const [remSpeechText, setRemSpeechText] = useState('');
  const [remPrivate, setRemPrivate] = useState(false);
  const [remIgnoreQuiet, setRemIgnoreQuiet] = useState(false);

  useEffect(() => {
    getNotificationCapabilities().then(setNotifCaps);
  }, []);

  const handleTestBackgroundPush = async () => {
    await sendTestBackgroundNotification();
    const updated = await getNotificationCapabilities();
    setNotifCaps(updated);
  };

  const toggleRemDay = (day: number) => {
    setRemDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day].sort((a, b) => a - b),
    );
  };

  const handleAddCustomReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remTime) return;
    await createCustomReminder({
      title: remTitle.trim(),
      category: remCategory,
      time: remTime,
      days: remDays,
      message: remMessage.trim() || undefined,
      speechText: remSpeechText.trim() || undefined,
      isPrivate: remPrivate,
      ignoreQuietHours: remIgnoreQuiet,
      enabled: true,
    });
    setRemTitle('');
    setRemMessage('');
    setRemSpeechText('');
    setRemPrivate(false);
    setRemIgnoreQuiet(false);
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memContent.trim()) return;
    await createMemory({
      memoryType: memType,
      content: memContent.trim(),
      source: 'user',
      confidence: 1,
      isSensitive: memSensitive,
      isActive: true,
    });
    setMemContent('');
    setMemSensitive(false);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile,
      projects,
      tasks,
      calendarEvents,
      habits,
      customReminders,
      memories,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `life-os-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
          Pengaturan, Karakter & Pengingat Terjadwal
        </h1>
        <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
          Atur AI Companion 2D, jadwal pengingat kustom di jam pilihan, notifikasi latar belakang PWA, dan sinkronisasi Firebase.
        </p>
      </div>

      {/* 1. AI Companion Character Studio & Voice Tester */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#302D42] dark:text-[#F4F2FA]">
              Studio Karakter Companion & Suara Seiyuu
            </h2>
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
              Karakter Vinyl-Matte transparan (life_os_companion_user_v1) dalam versi 3D interaktif atau 2D Asset Sheet tanpa terpotong.
            </p>
          </div>
          <div
            role="group"
            aria-label="Pilih gaya tampilan karakter Companion"
            className="inline-flex flex-wrap rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] p-1 gap-1 shrink-0"
          >
            {(
              [
                { id: '3d', label: '3D Transparan' },
                { id: 'sheet', label: '2D Sheet Transparan' },
                { id: 'vector', label: 'Vektor 2D Kostum' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAvatarStyle(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  avatarStyle === opt.id
                    ? 'bg-[#8172E8] text-white'
                    : 'text-[#777487] dark:text-[#A9A5C2] hover:text-[#302D42] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex flex-col items-center text-center gap-3">
            <CompanionAvatar
              mood={previewMood}
              size="hero"
              outfit={profile.avatarOutfit}
              accessory={profile.avatarAccessory}
              showParticles={previewMood === 'celebrating'}
              animated={!profile.reducedMotion}
              isSpeaking={isSpeaking}
              renderMode={avatarStyle}
              transparentBg
              onPlayVoice={() =>
                triggerVoiceLine(MOOD_LABELS[previewMood].voiceQuote, previewMood)
              }
            />
            <div>
              <p className="text-sm font-bold text-[#302D42] dark:text-[#F4F2FA]">
                {MOOD_LABELS[previewMood].title}
              </p>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2] max-w-xs">
                {MOOD_LABELS[previewMood].subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                triggerVoiceLine(MOOD_LABELS[previewMood].voiceQuote, previewMood)
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0] whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4" />
              Tes Suara Web Speech ({previewMood})
            </button>
          </div>

          <div className="lg:col-span-8 space-y-5">
            {/* Visual Mood Gallery (9 States) */}
            <div className="space-y-2.5">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] block">
                Galeri Ekspresi Companion (Klik untuk Pratinjau)
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {ALL_MOODS.map((m) => {
                  const selected = previewMood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setPreviewMood(m);
                        setAvatarMood(m);
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center gap-1.5 transition-colors ${
                        selected
                          ? 'border-[#8172E8] bg-[#8172E8]/10'
                          : 'border-[#EEEAF2] dark:border-[#33304A] bg-[#FFF7EA] dark:bg-[#171524] hover:border-[#8172E8]/60'
                      }`}
                    >
                      <CompanionAvatar
                        mood={m}
                        size="sm"
                        outfit={profile.avatarOutfit}
                        accessory={profile.avatarAccessory}
                        showParticles={false}
                        animated={false}
                        renderMode={avatarStyle === 'vector' ? 'vector' : 'sheet'}
                        transparentBg
                      />
                      <span className="text-[11px] font-semibold text-[#302D42] dark:text-[#F4F2FA] capitalize">
                        {m}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Outfit Selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] block">
                Pilih Pakaian (Aktif di Mode 3D & Vektor Kostum)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {OUTFIT_CATALOG.map((item) => {
                  const unlocked = cosmetics.unlockedOutfits.includes(item.id);
                  const active = profile.avatarOutfit === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        updatePreferences({ avatarOutfit: item.id });
                        if (avatarStyle === 'sheet') {
                          setAvatarStyle('3d');
                        }
                      }}
                      className={`p-3 rounded-2xl border text-left transition-colors ${
                        active
                          ? 'border-[#8172E8] bg-[#8172E8]/10'
                          : unlocked
                            ? 'border-[#EEEAF2] dark:border-[#33304A] bg-[#FFF7EA] dark:bg-[#171524] hover:border-[#8172E8]'
                            : 'border-[#EEEAF2] dark:border-[#33304A] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#302D42] dark:text-[#F4F2FA]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2] mt-0.5">
                        {unlocked ? item.description : `Terkunci: ${item.unlockRequirement}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessory Selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] block">
                Pilih Aksesori
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ACCESSORY_CATALOG.map((item) => {
                  const unlocked = cosmetics.unlockedAccessories.includes(item.id);
                  const active = profile.avatarAccessory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => updatePreferences({ avatarAccessory: item.id })}
                      className={`p-3 rounded-2xl border text-left transition-colors ${
                        active
                          ? 'border-[#8172E8] bg-[#8172E8]/10'
                          : unlocked
                            ? 'border-[#EEEAF2] dark:border-[#33304A] bg-[#FFF7EA] dark:bg-[#171524] hover:border-[#8172E8]'
                            : 'border-[#EEEAF2] dark:border-[#33304A] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#302D42] dark:text-[#F4F2FA]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2] mt-0.5">
                        {unlocked ? item.description : `Terkunci: ${item.unlockRequirement}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Scheduled Custom Reminders & Background PWA Notifications */}
      <section
        className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-5"
        aria-labelledby="custom-reminders-heading"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2
              id="custom-reminders-heading"
              className="text-lg font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2"
            >
              <Bell className="w-4 h-4 text-[#8172E8]" />
              Jadwal Pengingat Kustom & Notifikasi Latar Belakang
            </h2>
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2] mt-0.5">
              Tambahkan pengingat di jam berapa pun (afirmasi positif, sholat, olahraga, minum obat) yang tersinkron ke Service Worker PWA.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={handleTestBackgroundPush}
              className="px-4 py-2 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Aktifkan & Tes Notifikasi Latar Belakang
            </button>
          </div>
        </div>

        {/* Service Worker & Notification Capability Status */}
        <div className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-1.5">
              <CheckCircle2
                className={`w-4 h-4 ${
                  notifCaps.permission === 'granted' && notifCaps.serviceWorkerReady
                    ? 'text-[#83D5B7]'
                    : 'text-[#FFD477]'
                }`}
              />
              Status Notifikasi: {notifCaps.permission} · Service Worker:{' '}
              {notifCaps.serviceWorkerReady ? 'Aktif (PWA Background)' : 'Menyiapkan...'}
            </p>
            <p className="text-[#777487] dark:text-[#A9A5C2]">
              {notifCaps.timestampTriggerSupported
                ? 'Perangkat mendukung Notification Triggers di level OS meskipun browser ditutup.'
                : 'Install aplikasi ke perangkat (Add to Home Screen / PWA) agar Periodic Sync & notifikasi latar belakang berjalan optimal.'}
            </p>
          </div>
        </div>

        {/* 1-Click Presets */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] block">
            Tambah Cepat Preset Jadwal Populer
          </span>
          <div className="flex flex-wrap gap-2">
            {REMINDER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => addReminderPresetGroup(preset.items)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] hover:border-[#8172E8] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#8172E8]" />
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Reminder Form */}
        <form
          onSubmit={handleAddCustomReminder}
          className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              required
              maxLength={120}
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Judul pengingat (mis. Minum Vitamin Malam, Afirmasi Pagi)..."
              aria-label="Judul pengingat kustom"
              className="md:col-span-5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
            />
            <select
              value={remCategory}
              onChange={(e) => setRemCategory(e.target.value as ReminderCategory)}
              aria-label="Kategori pengingat kustom"
              className="md:col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
            >
              {Object.entries(REMINDER_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <input
              type="time"
              required
              value={remTime}
              onChange={(e) => setRemTime(e.target.value)}
              aria-label="Jam pengingat kustom"
              className="md:col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-mono-num text-[#302D42] dark:text-[#F4F2FA]"
            />
            <button
              type="submit"
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Jadwal
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              maxLength={300}
              value={remMessage}
              onChange={(e) => setRemMessage(e.target.value)}
              placeholder="Pesan notifikasi opsional (kosongkan untuk pesan otomatis)..."
              aria-label="Pesan pengingat kustom"
              className="md:col-span-6 px-3.5 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
            />
            <div className="md:col-span-6 flex gap-2">
              <input
                type="text"
                maxLength={300}
                value={remSpeechText}
                onChange={(e) => setRemSpeechText(e.target.value)}
                placeholder="Narasi suara Web Speech (mis. Jangan Lupa Sholat Maghrib)..."
                aria-label="Narasi suara Web Speech pengingat kustom"
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
              />
              <button
                type="button"
                onClick={() => {
                  const preview =
                    remSpeechText.trim() ||
                    remMessage.trim() ||
                    remTitle.trim() ||
                    'Jangan Lupa Sholat Maghrib';
                  triggerVoiceLine(preview, remCategory === 'prayer' ? 'encouraging' : 'greeting');
                }}
                aria-label="Tes narasi suara pengingat"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] hover:border-[#8172E8] text-xs font-semibold text-[#8172E8] shrink-0 whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Tes Suara
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {WEEKDAY_LABELS.map((w) => {
                const active = remDays.includes(w.day);
                return (
                  <button
                    key={w.day}
                    type="button"
                    onClick={() => toggleRemDay(w.day)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#8172E8] text-white border-[#8172E8]'
                        : 'bg-white dark:bg-[#211F32] border-[#EEEAF2] dark:border-[#33304A] text-[#777487]'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#302D42] dark:text-[#F4F2FA]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remPrivate}
                  onChange={(e) => setRemPrivate(e.target.checked)}
                />
                Mode Privat (samarkan di notifikasi)
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remIgnoreQuiet}
                  onChange={(e) => setRemIgnoreQuiet(e.target.checked)}
                />
                Abaikan Quiet Hours (mis. Subuh / Obat)
              </label>
            </div>
          </div>
        </form>

        {/* Active Custom Reminders List */}
        {customReminders.length === 0 ? (
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
            Belum ada jadwal pengingat kustom tersimpan.
          </p>
        ) : (
          <ul className="divide-y divide-[#EEEAF2] dark:divide-[#33304A]">
            {customReminders.map((rem) => (
              <li
                key={rem.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p
                    className={`font-bold flex items-center gap-1.5 ${
                      rem.enabled
                        ? 'text-[#302D42] dark:text-[#F4F2FA]'
                        : 'line-through text-[#777487]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-[#8172E8] shrink-0" />
                    <span className="font-mono-num">{rem.time}</span>
                    <span>·</span>
                    <span className="truncate">
                      {rem.isPrivate ? 'Pengingat Pribadi (Disamarkan)' : rem.title}
                    </span>
                    {rem.isPrivate && <Lock className="w-3 h-3 text-[#777487] shrink-0" />}
                  </p>
                  <p className="text-[#777487] dark:text-[#A9A5C2] mt-0.5 tabular-nums">
                    {REMINDER_CATEGORY_LABELS[rem.category]}
                    {' · '}
                    {rem.days.length === 7
                      ? 'Setiap hari'
                      : rem.days
                          .map((d) => WEEKDAY_LABELS.find((w) => w.day === d)?.label || d)
                          .join(', ')}
                    {rem.ignoreQuietHours ? ' · Abaikan Quiet Hours' : ''}
                  </p>
                  {!rem.isPrivate && (rem.speechText || rem.message) && (
                    <p className="text-[11px] text-[#8172E8] dark:text-[#B5AAFF] mt-1 flex items-center gap-1 truncate">
                      <Volume2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        Suara: &ldquo;{rem.speechText || rem.message}&rdquo;
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => testCustomReminder(rem.id)}
                    aria-label={`Tes suara notifikasi ${rem.title}`}
                    data-testid={`test-reminder-${rem.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#8172E8]/40 bg-[#8172E8]/10 text-[#8172E8] dark:text-[#B5AAFF] text-[11px] font-semibold hover:bg-[#8172E8]/20"
                  >
                    <Volume2 className="w-3 h-3" />
                    Tes
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCustomReminder(rem.id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                      rem.enabled
                        ? 'border-[#83D5B7] bg-[#83D5B7]/15 text-[#256D52] dark:text-[#83D5B7]'
                        : 'border-[#EEEAF2] dark:border-[#33304A] text-[#777487]'
                    }`}
                  >
                    {rem.enabled ? 'Aktif' : 'Nonaktif'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCustomReminder(rem.id)}
                    aria-label={`Hapus jadwal ${rem.title}`}
                    className="p-1 text-[#777487] hover:text-[#D95D53]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Badges Showcase */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2">
          <Award className="w-4 h-4 text-[#FFD477]" />
          Lencana Pencapaian Kosmetik
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {cosmetics.badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl p-3.5 border ${
                b.unlocked
                  ? 'bg-[#FFD477]/15 border-[#FFD477]'
                  : 'bg-[#FFF7EA] dark:bg-[#171524] border-[#EEEAF2] dark:border-[#33304A] opacity-60'
              }`}
            >
              <p className="text-xs font-bold text-[#302D42] dark:text-[#F4F2FA]">{b.title}</p>
              <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2] mt-1">
                {b.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Profile, Audio, Theme, Quiet Hours & Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Preferensi Aplikasi & Akun Firebase
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                Nama Panggilan
              </span>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => updatePreferences({ displayName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                Zona Waktu
              </span>
              <select
                value={profile.timezone}
                onChange={(e) => updatePreferences({ timezone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
              >
                <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="UTC">UTC</option>
              </select>
            </label>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center justify-between text-xs font-medium text-[#302D42] dark:text-[#F4F2FA]">
              <span>Suara Narasi &amp; Penyemangat (Web Speech Gratis)</span>
              <input
                type="checkbox"
                checked={profile.voiceEnabled}
                onChange={(e) => updatePreferences({ voiceEnabled: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-xs font-medium text-[#302D42] dark:text-[#F4F2FA]">
              <span>Efek Suara Interaktif (SFX)</span>
              <input
                type="checkbox"
                checked={profile.sfxEnabled}
                onChange={(e) => updatePreferences({ sfxEnabled: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-xs font-medium text-[#302D42] dark:text-[#F4F2FA]">
              <span>Mode Kurangi Gerakan (Reduced Motion)</span>
              <input
                type="checkbox"
                checked={profile.reducedMotion}
                onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  themeMode: profile.themeMode === 'dark' ? 'light' : 'dark',
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]"
            >
              {profile.themeMode === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-[#FFD477]" />
                  Ganti ke Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#8172E8]" />
                  Ganti ke Dark Mode
                </>
              )}
            </button>

            {firebaseUser ? (
              <button
                type="button"
                onClick={signOutAccount}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFA69E]/20 text-[#B95047] dark:text-[#FFA69E] text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                Keluar ({firebaseUser.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={signInGoogle}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0]"
              >
                <LogIn className="w-4 h-4" />
                Hubungkan Firebase (Google)
              </button>
            )}
          </div>
        </section>

        {/* Quiet Hours & Export */}
        <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Quiet Hours & Ekspor Data
          </h2>
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
            Selama Quiet Hours, pengingat biasa dijeda dan karakter companion masuk ke mode istirahat (Sleepy).
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                Quiet Hours Mulai
              </span>
              <input
                type="time"
                value={profile.quietHoursStart}
                onChange={(e) => updatePreferences({ quietHoursStart: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-mono-num"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                Quiet Hours Selesai
              </span>
              <input
                type="time"
                value={profile.quietHoursEnd}
                onChange={(e) => updatePreferences({ quietHoursEnd: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-mono-num"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]"
            >
              <Download className="w-4 h-4" />
              Ekspor Data JSON
            </button>
            {!firebaseUser && (
              <button
                type="button"
                onClick={resetAllDemoData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFA69E]/20 text-[#B95047] dark:text-[#FFA69E] text-xs font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Data Demo
              </button>
            )}
          </div>
        </section>
      </div>

      {/* 5. Personal Memory Engine */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2">
            <Brain className="w-4 h-4 text-[#8172E8]" />
            Personal Memory Engine
          </h2>
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
            Lihat, aktifkan/nonaktifkan, atau hapus memori terstruktur. Memori sensitif tidak dikirim ke AI.
          </p>
        </div>

        <form onSubmit={handleAddMemory} className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={memType}
            onChange={(e) => setMemType(e.target.value as MemoryItem['memoryType'])}
            aria-label="Jenis memori"
            className="px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs"
          >
            <option value="profile">Profile</option>
            <option value="routine">Routine</option>
            <option value="project">Project</option>
            <option value="preference">Preference</option>
            <option value="summary">Summary</option>
          </select>
          <input
            type="text"
            value={memContent}
            onChange={(e) => setMemContent(e.target.value)}
            placeholder="Catat preferensi atau keputusan proyek..."
            aria-label="Isi memori baru"
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs"
          />
          <label className="inline-flex items-center gap-1.5 text-xs text-[#302D42] dark:text-[#F4F2FA]">
            <input
              type="checkbox"
              checked={memSensitive}
              onChange={(e) => setMemSensitive(e.target.checked)}
            />
            Sensitif
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Simpan
          </button>
        </form>

        <ul className="divide-y divide-[#EEEAF2] dark:divide-[#33304A]">
          {memories.map((mem) => (
            <li
              key={mem.id}
              className="py-3 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <p
                  className={`font-medium ${
                    mem.isActive
                      ? 'text-[#302D42] dark:text-[#F4F2FA]'
                      : 'line-through text-[#777487]'
                  }`}
                >
                  {mem.content}
                </p>
                <p className="text-[#777487] dark:text-[#A9A5C2] mt-0.5 flex items-center gap-1.5">
                  <span>{mem.memoryType}</span>
                  <span>·</span>
                  <span>Sumber: {mem.source}</span>
                  {mem.isSensitive && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-[#8172E8]">
                        <Lock className="w-3 h-3" /> Privat
                      </span>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleMemoryActive(mem.id)}
                  className="px-2.5 py-1 rounded-lg border border-[#EEEAF2] dark:border-[#33304A] text-[#777487]"
                >
                  {mem.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteMemory(mem.id)}
                  aria-label={`Hapus memori ${mem.id}`}
                  className="text-[#777487] hover:text-[#D95D53] p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
