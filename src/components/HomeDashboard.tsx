import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Flame,
  Lightbulb,
  Lock,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import { MOOD_LABELS } from '../data/seedData';
import {
  generateRuleBasedRecommendations,
  getHabitCompletionSummary,
  getHourInTimezone,
} from '../utils/productivityRules';
import type { NavSection } from '../types/lifeos';

interface HomeDashboardProps {
  onNavigate: (section: NavSection) => void;
  onOpenQuickCapture: () => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onNavigate,
  onOpenQuickCapture,
}) => {
  const {
    profile,
    tasks,
    projects,
    calendarEvents,
    scheduleProposals,
    habits,
    habitLogs,
    avatarMood,
    isSpeaking,
    todayDate,
    levelInfo,
    dailyQuestCompletedCount,
    activeFocusTaskId,
    focusSecondsLeft,
    focusRunning,
    startFocusTimer,
    toggleFocusTimer,
    stopFocusTimer,
    openPomodoroFullscreen,
    toggleTaskComplete,
    logHabitCheckIn,
    confirmScheduleProposal,
    rejectScheduleProposal,
    triggerVoiceLine,
  } = useLifeOs();

  const focusTasks = useMemo(() => tasks.filter((t) => t.isDailyFocus).slice(0, 3), [tasks]);
  const activeFocusTask = useMemo(
    () => (activeFocusTaskId ? tasks.find((t) => t.id === activeFocusTaskId) : undefined),
    [tasks, activeFocusTaskId],
  );
  const overdueTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'done' && t.status !== 'archived' && t.dueDate && t.dueDate < todayDate),
    [tasks, todayDate],
  );
  const todayEvents = useMemo(
    () =>
      calendarEvents
        .filter((e) => e.date === todayDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [calendarEvents, todayDate],
  );
  const pendingProposals = useMemo(
    () => scheduleProposals.filter((p) => p.status === 'pending'),
    [scheduleProposals],
  );
  const habitSummary = useMemo(
    () => getHabitCompletionSummary(habits, habitLogs, todayDate),
    [habits, habitLogs, todayDate],
  );
  const recommendations = useMemo(
    () => generateRuleBasedRecommendations(tasks, calendarEvents, habits, todayDate),
    [tasks, calendarEvents, habits, todayDate],
  );

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: profile.timezone,
      }).format(new Date());
    } catch {
      return todayDate;
    }
  }, [profile.timezone, todayDate]);

  const greetingText = useMemo(() => {
    const h = getHourInTimezone(profile.timezone);
    if (h < 11) return `Selamat pagi, ${profile.displayName}`;
    if (h < 15) return `Selamat siang, ${profile.displayName}`;
    if (h < 19) return `Selamat sore, ${profile.displayName}`;
    return `Selamat malam, ${profile.displayName}`;
  }, [profile.displayName, profile.timezone]);

  const questPercent = Math.round((dailyQuestCompletedCount / 3) * 100);

  return (
    <div className="space-y-6">
      {/* 1. Greeting Header + Anime Companion + XP Level */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 sm:p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-5 w-full lg:w-auto">
          <CompanionAvatar
            mood={avatarMood}
            size="lg"
            outfit={profile.avatarOutfit}
            accessory={profile.avatarAccessory}
            showParticles={avatarMood === 'celebrating'}
            animated={!profile.reducedMotion}
            isSpeaking={isSpeaking}
            onPlayVoice={() =>
              triggerVoiceLine(MOOD_LABELS[avatarMood].voiceQuote, avatarMood)
            }
          />
          <div className="space-y-2 flex-1 min-w-0">
            <p className="text-xs font-medium text-[#777487] dark:text-[#A9A5C2]">
              {formattedDate} · {profile.timezone}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
              {greetingText}
            </h1>
            <p className="text-sm text-[#777487] dark:text-[#A9A5C2] max-w-xl">
              {MOOD_LABELS[avatarMood].subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  triggerVoiceLine(
                    `Halo ${profile.displayName}! Hari ini ada ${focusTasks.length} prioritas utama dan ${todayEvents.length} agenda. Ayo tuntaskan perlahan!`,
                    avatarMood,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8172E8]/10 text-[#8172E8] dark:bg-[#8172E8]/20 dark:text-[#B5AAFF] text-xs font-semibold hover:bg-[#8172E8]/20 transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Dengar Sapaan Anime
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pomodoro')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-[#302D42] dark:text-[#F4F2FA] text-xs font-semibold hover:border-[#8172E8] transition-colors whitespace-nowrap"
              >
                <Timer className="w-3.5 h-3.5 text-[#8172E8]" />
                Pomodoro Fokus
              </button>
              <button
                type="button"
                onClick={onOpenQuickCapture}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0] transition-colors whitespace-nowrap"
              >
                Quick Capture
              </button>
            </div>
          </div>
        </div>

        {/* Gamification Level Box */}
        <div className="w-full md:w-72 rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
              Level {levelInfo.level} Companion
            </span>
            <span className="font-mono-num text-xs font-semibold text-[#8172E8]">
              {profile.xp} XP
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#EEEAF2] dark:bg-[#2E2B45] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#8172E8] to-[#F4AFCF]"
              initial={false}
              animate={{ width: `${levelInfo.progressPercent}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[#777487] dark:text-[#A9A5C2]">
            <span className="font-mono-num">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
            </span>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-[#8172E8] font-medium hover:underline"
            >
              Studio & Pengingat
            </button>
          </div>
        </div>
      </section>

      {/* Active Focus Timer Bar */}
      {activeFocusTask && (
        <section
          aria-label="Sesi Fokus Aktif"
          className="rounded-3xl bg-[#8FC5F7]/18 dark:bg-[#211F32] border border-[#8FC5F7] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 min-w-0">
            <CompanionAvatar
              mood="focused"
              size="sm"
              outfit={profile.avatarOutfit}
              accessory={profile.avatarAccessory}
              animated={!profile.reducedMotion}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#8172E8]">
                Mode Fokus Aktif · {focusRunning ? 'Berjalan' : 'Dijeda'}
              </p>
              <p className="text-sm font-bold text-[#302D42] dark:text-[#F4F2FA] truncate">
                {activeFocusTask.title}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span className="font-mono-num text-xl font-bold text-[#302D42] dark:text-[#F4F2FA] px-3 py-1 rounded-xl bg-white dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A]">
              {formatTimer(focusSecondsLeft)}
            </span>
            <button
              type="button"
              onClick={toggleFocusTimer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-xs font-semibold"
            >
              {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {focusRunning ? 'Jeda' : 'Lanjutkan'}
            </button>
            <button
              type="button"
              onClick={async () => {
                await toggleTaskComplete(activeFocusTask.id);
                stopFocusTimer();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#83D5B7] text-[#1D4E3B] text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Selesaikan
            </button>
            <button
              type="button"
              onClick={openPomodoroFullscreen}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#8172E8] hover:border-[#8172E8]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Always-On
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pomodoro')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#8172E8] hover:border-[#8172E8]"
            >
              <Timer className="w-3.5 h-3.5" />
              Studio Pomodoro
            </button>
            <button
              type="button"
              onClick={stopFocusTimer}
              aria-label="Hentikan sesi fokus"
              className="p-2 rounded-xl bg-white dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-[#777487] hover:text-[#D95D53]"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 2. Dominant Focal Anchor: Daily Quest (3 Priorities) + Today's Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-5"
          aria-labelledby="daily-quest-heading"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="daily-quest-heading"
                className="text-lg font-bold text-[#302D42] dark:text-[#F4F2FA]"
              >
                Daily Quest — Tiga Prioritas Hari Ini
              </h2>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2] mt-0.5">
                Tuntaskan 3 fokus utama untuk bonus +100 XP tanpa tekanan berlebih.
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono-num text-xl font-bold text-[#8172E8]">
                {dailyQuestCompletedCount}/3
              </span>
              <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2]">Fokus selesai</p>
            </div>
          </div>

          <div className="h-2 rounded-full bg-[#EEEAF2] dark:bg-[#2E2B45] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[#83D5B7]"
              initial={false}
              animate={{ width: `${questPercent}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>

          {focusTasks.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] p-6 text-center space-y-2">
              <p className="text-sm font-medium text-[#302D42] dark:text-[#F4F2FA]">
                Belum ada tugas Fokus Harian yang dipilih
              </p>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
                Tandai hingga 3 tugas di menu Tasks untuk memulai Daily Quest hari ini.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0]"
              >
                Pilih Prioritas di Tasks
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEEAF2] dark:divide-[#33304A]">
              {focusTasks.map((task) => {
                const isDone = task.status === 'done';
                const isFocusing = activeFocusTaskId === task.id;
                return (
                  <li key={task.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={
                        isDone
                          ? `Batalkan selesai untuk '${task.title}'`
                          : `Selesaikan '${task.title}'`
                      }
                      className="mt-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-full text-[#8172E8] hover:bg-[#8172E8]/10 transition-colors"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#83D5B7]" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          isDone
                            ? 'line-through text-[#777487] dark:text-[#A9A5C2]'
                            : 'text-[#302D42] dark:text-[#F4F2FA]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[#777487] dark:text-[#A9A5C2] mt-0.5 tabular-nums">
                        {task.priority} · {task.category}
                        {task.dueTime ? ` · Pukul ${task.dueTime}` : ''}
                        {task.estimatedMinutes ? ` · ${task.estimatedMinutes} menit` : ''}
                      </p>
                    </div>
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => startFocusTimer(task.id, task.estimatedMinutes || 25)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                          isFocusing
                            ? 'bg-[#8FC5F7]/25 text-[#302D42] dark:text-[#8FC5F7]'
                            : 'bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-[#8172E8] hover:border-[#8172E8]'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        Fokus
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {overdueTasks.length > 0 && (
            <div className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#FFA69E]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CompanionAvatar
                  mood="encouraging"
                  size="sm"
                  outfit={profile.avatarOutfit}
                  accessory={profile.avatarAccessory}
                  animated={!profile.reducedMotion}
                />
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                    {overdueTasks.length} tugas melewati tanggal target
                  </p>
                  <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
                    Tidak apa-apa — Anda bisa menjadwalkan ulang atau selesaikan saat sempat.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#8172E8] hover:underline"
              >
                Tinjau Tugas
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>

        {/* Right: Today's Agenda + Pending AI Proposals */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#302D42] dark:text-[#F4F2FA]">
              Agenda Hari Ini
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-[#8172E8] hover:underline inline-flex items-center gap-1"
            >
              Kalender
              <Calendar className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingProposals.length > 0 && (
            <div className="rounded-2xl bg-[#8172E8]/8 dark:bg-[#8172E8]/15 border border-[#8172E8]/30 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#8172E8]">
                Usulan Jadwal AI Menunggu Persetujuan ({pendingProposals.length})
              </p>
              {pendingProposals.slice(0, 1).map((prop) => (
                <div key={prop.id} className="space-y-2">
                  <p className="text-sm font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                    {prop.title}
                  </p>
                  <p className="text-xs text-[#777487] dark:text-[#A9A5C2] font-mono-num">
                    {prop.date} · {prop.startTime} - {prop.endTime}
                  </p>
                  {prop.conflictSummary && (
                    <p className="text-xs text-[#B95047] dark:text-[#FFA69E]">
                      {prop.conflictSummary}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => confirmScheduleProposal(prop.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0]"
                    >
                      Konfirmasi
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectScheduleProposal(prop.id)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-medium text-[#777487] dark:text-[#A9A5C2]"
                    >
                      Tolak
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {todayEvents.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] p-5 text-center space-y-2">
              <p className="text-sm font-medium text-[#302D42] dark:text-[#F4F2FA]">
                Kalender hari ini masih lega
              </p>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
                Tambahkan blok fokus atau minta AI Buddy mengusulkan jadwal.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEEAF2] dark:divide-[#33304A]">
              {todayEvents.map((ev) => (
                <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <span className="font-mono-num text-xs font-semibold text-[#8172E8] pt-0.5 shrink-0">
                    {ev.startTime}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#302D42] dark:text-[#F4F2FA] truncate">
                      {ev.title}
                    </p>
                    <p className="text-xs text-[#777487] dark:text-[#A9A5C2] tabular-nums">
                      {ev.startTime} - {ev.endTime}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 3. Lower Row: Routines + Active Projects + AI Insight */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Routine Check-In */}
        <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
                Rutinitas Hari Ini
              </h2>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2] tabular-nums">
                {habitSummary.doneToday}/{habitSummary.totalActive} selesai ({habitSummary.percent}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('routines')}
              className="text-xs font-semibold text-[#8172E8] hover:underline"
            >
              Kelola
            </button>
          </div>

          <ul className="space-y-2.5">
            {habits
              .filter((h) => h.isActive)
              .slice(0, 4)
              .map((habit) => {
                const done = habitLogs.some(
                  (l) => l.habitId === habit.id && l.logDate === todayDate && l.status === 'done',
                );
                return (
                  <li
                    key={habit.id}
                    className="flex items-center justify-between gap-2 py-2 border-b border-[#EEEAF2] dark:border-[#33304A] last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#302D42] dark:text-[#F4F2FA] truncate flex items-center gap-1.5">
                        {habit.isPrivate && (
                          <Lock className="w-3.5 h-3.5 text-[#777487] shrink-0" />
                        )}
                        <span>
                          {habit.isPrivate ? 'Pengingat rutinitas pribadi' : habit.name}
                        </span>
                      </p>
                      <p className="text-xs text-[#777487] dark:text-[#A9A5C2] font-mono-num">
                        {habit.localTime} · {habit.streakCount}x ritme
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => logHabitCheckIn(habit.id, 'done')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                        done
                          ? 'bg-[#83D5B7]/25 text-[#256D52] dark:text-[#83D5B7]'
                          : 'bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-[#302D42] dark:text-[#F4F2FA] hover:border-[#83D5B7]'
                      }`}
                    >
                      {done ? 'Selesai' : 'Check-in'}
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>

        {/* Active Projects Overview */}
        <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
              Proyek Aktif
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-semibold text-[#8172E8] hover:underline inline-flex items-center gap-1"
            >
              Semua
              <FolderKanban className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="space-y-3">
            {projects
              .filter((p) => p.status === 'active')
              .slice(0, 3)
              .map((proj) => {
                const linked = tasks.filter((t) => t.projectId === proj.id);
                const doneCount = linked.filter((t) => t.status === 'done').length;
                const pct =
                  linked.length === 0 ? 0 : Math.round((doneCount / linked.length) * 100);
                return (
                  <li
                    key={proj.id}
                    className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#302D42] dark:text-[#F4F2FA] truncate">
                        {proj.name}
                      </p>
                      <span className="font-mono-num text-xs text-[#777487] dark:text-[#A9A5C2]">
                        {pct}%
                      </span>
                    </div>
                    <p className="text-xs text-[#777487] dark:text-[#A9A5C2] truncate">
                      {proj.category} · {proj.nextAction || 'Siap ditentukan'}
                    </p>
                  </li>
                );
              })}
          </ul>
        </section>

        {/* AI Buddy Explainable Recommendation */}
        <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[#FFD477]" />
              Rekomendasi Cerdas
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-xs font-semibold text-[#8172E8] hover:underline inline-flex items-center gap-1"
            >
              Chat AI Buddy
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </div>

          <ul className="space-y-3">
            {recommendations.map((rec) => (
              <li
                key={rec.id}
                className="pb-3 border-b border-[#EEEAF2] dark:border-[#33304A] last:border-b-0 last:pb-0 space-y-1"
              >
                <p className="text-xs font-medium text-[#8172E8]">{rec.stageLabel}</p>
                <p className="text-sm font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                  {rec.title}
                </p>
                <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">{rec.reason}</p>
              </li>
            ))}
          </ul>

          <div className="pt-1 flex items-center gap-2 text-xs text-[#777487] dark:text-[#A9A5C2]">
            <Flame className="w-3.5 h-3.5 text-[#FFA69E]" />
            <span>Saran berkembang seiring data aktivitas Anda terkumpul.</span>
            <Clock className="w-3.5 h-3.5 ml-auto" />
          </div>
        </section>
      </div>
    </div>
  );
};
