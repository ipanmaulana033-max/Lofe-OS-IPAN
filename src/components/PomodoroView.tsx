import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Coffee,
  Flame,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import { MOOD_LABELS } from '../data/seedData';
import { POMODORO_PRESETS, POMODORO_SESSION_XP, selectSessionFocusTasks } from '../utils/productivityRules';
import type { AvatarMood, PomodoroPhase } from '../types/lifeos';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const s = (safe % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const PHASE_META: Record<
  PomodoroPhase,
  { label: string; badge: string; ringColor: string; hint: string }
> = {
  focus: {
    label: 'Sesi Fokus',
    badge: 'Deep Focus',
    ringColor: '#8172E8',
    hint: 'Fokus penuh pada satu target tanpa gangguan. Selesaikan sesi untuk +30 XP.',
  },
  short_break: {
    label: 'Istirahat Singkat',
    badge: 'Rehat 5 Mnt',
    ringColor: '#83D5B7',
    hint: 'Regangkan bahu, minum air, dan beri jeda mata sebelum putaran berikutnya.',
  },
  long_break: {
    label: 'Istirahat Panjang',
    badge: 'Rehat Panjang',
    ringColor: '#FFA69E',
    hint: 'Putaran ke-4 selesai! Nikmati jeda lebih panjang agar energi pulih sepenuhnya.',
  },
};

export const PomodoroView: React.FC = () => {
  const {
    profile,
    tasks,
    avatarMood,
    avatarStyle,
    isSpeaking,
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
    startFocusTimer,
    toggleFocusTimer,
    resetPomodoroTimer,
    selectPomodoroPreset,
    setCustomPomodoroDurations,
    switchPomodoroPhase,
    togglePomodoroTask,
    openPomodoroFullscreen,
    toggleTaskComplete,
    triggerVoiceLine,
  } = useLifeOs();

  const [showCustomEditor, setShowCustomEditor] = useState(false);
  const [customFocus, setCustomFocus] = useState(pomodoroDurations.focusMinutes);
  const [customShort, setCustomShort] = useState(pomodoroDurations.shortBreakMinutes);
  const [customLong, setCustomLong] = useState(pomodoroDurations.longBreakMinutes);

  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'done' && t.status !== 'archived'),
    [tasks],
  );
  const sessionTasks = useMemo(
    () => selectSessionFocusTasks(tasks, pomodoroTaskIds, activeFocusTaskId, 4),
    [tasks, pomodoroTaskIds, activeFocusTaskId],
  );
  const activeTask = sessionTasks[0];

  const phaseMeta = PHASE_META[pomodoroPhase];
  const progressRatio =
    focusTotalSeconds > 0
      ? Math.min(1, Math.max(0, (focusTotalSeconds - focusSecondsLeft) / focusTotalSeconds))
      : 0;
  const circleRadius = 112;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference * (1 - progressRatio);

  const companionMood: AvatarMood = useMemo(() => {
    if (avatarMood === 'celebrating') return 'celebrating';
    if (pomodoroPhase !== 'focus') return 'resting';
    if (focusRunning) return 'focused';
    return avatarMood === 'focused' ? 'encouraging' : 'neutral';
  }, [avatarMood, pomodoroPhase, focusRunning]);

  const companionQuote = useMemo(() => {
    if (pomodoroPhase !== 'focus') {
      return MOOD_LABELS.resting.voiceQuote;
    }
    if (focusRunning) {
      return activeTask
        ? `Tetap tenang dan fokus di "${activeTask.title}". Aku menemani di sini!`
        : MOOD_LABELS.focused.voiceQuote;
    }
    return 'Pilih tugas atau langsung tekan Mulai Fokus saat Anda siap!';
  }, [pomodoroPhase, focusRunning, activeTask]);

  const handlePrimaryToggle = () => {
    if (pomodoroPhase === 'focus' && !focusRunning && focusSecondsLeft === focusTotalSeconds) {
      const mins = Math.max(1, Math.round(focusTotalSeconds / 60));
      startFocusTimer(activeFocusTaskId, mins);
      return;
    }
    toggleFocusTimer();
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomPomodoroDurations({
      focusMinutes: customFocus,
      shortBreakMinutes: customShort,
      longBreakMinutes: customLong,
    });
    setShowCustomEditor(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Daily Pomodoro Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Pomodoro Focus Studio
          </h1>
          <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
            Kerja terstruktur bersama Companion {avatarStyle === '3d' ? '3D' : '2D'} dengan jeda sehat dan hadiah +{POMODORO_SESSION_XP} XP per sesi.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="rounded-2xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] px-3.5 py-2.5 text-center">
            <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2]">Sesi Hari Ini</p>
            <p className="font-mono-num text-lg font-bold text-[#8172E8]" data-testid="pomodoro-sessions-count">
              {pomodoroCompletedSessions}
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] px-3.5 py-2.5 text-center">
            <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2]">Menit Fokus</p>
            <p className="font-mono-num text-lg font-bold text-[#302D42] dark:text-[#F4F2FA]">
              {pomodoroTotalMinutesToday}m
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] px-3.5 py-2.5 text-center">
            <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2]">Siklus</p>
            <div className="flex items-center justify-center gap-1.5 mt-1.5" aria-label="Indikator 4 siklus Pomodoro">
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pomodoroCompletedSessions % 4 || (pomodoroCompletedSessions > 0 && pomodoroCompletedSessions % 4 === 0);
                return (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      filled ? 'bg-[#83D5B7]' : 'bg-[#EEEAF2] dark:bg-[#33304A]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Focus Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Timer Ring + Phase Controls */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 flex flex-col justify-between gap-6">
          {/* Phase Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] p-1 border border-[#EEEAF2] dark:border-[#33304A] gap-1">
              {(['focus', 'short_break', 'long_break'] as PomodoroPhase[]).map((phase) => {
                const active = pomodoroPhase === phase;
                return (
                  <button
                    key={phase}
                    type="button"
                    onClick={() => switchPomodoroPhase(phase, false)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#8172E8] text-white shadow-xs'
                        : 'text-[#777487] dark:text-[#A9A5C2] hover:text-[#302D42] dark:hover:text-white'
                    }`}
                  >
                    {PHASE_META[phase].label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openPomodoroFullscreen}
                data-testid="open-aod-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#8172E8]/12 text-[#8172E8] dark:text-[#B5AAFF] text-xs font-semibold hover:bg-[#8172E8]/20"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Always-On
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomFocus(pomodoroDurations.focusMinutes);
                  setCustomShort(pomodoroDurations.shortBreakMinutes);
                  setCustomLong(pomodoroDurations.longBreakMinutes);
                  setShowCustomEditor((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] hover:border-[#8172E8]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#8172E8]" />
                Durasi Kustom
              </button>
            </div>
          </div>

          {showCustomEditor && (
            <form
              onSubmit={handleApplyCustom}
              className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#777487]">Fokus (mnt)</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={customFocus}
                  onChange={(e) => setCustomFocus(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-mono-num"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#777487]">Jeda Singkat</span>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={customShort}
                  onChange={(e) => setCustomShort(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-mono-num"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#777487]">Jeda Panjang</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={customLong}
                  onChange={(e) => setCustomLong(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-mono-num"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0]"
              >
                Terapkan
              </button>
            </form>
          )}

          {/* Circular Countdown Ring */}
          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative w-64 h-64 flex items-center justify-center">
              <svg
                viewBox="0 0 260 260"
                className="w-full h-full -rotate-90"
                role="progressbar"
                aria-valuenow={Math.round(progressRatio * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Timer ${phaseMeta.label}`}
              >
                <circle
                  cx="130"
                  cy="130"
                  r={circleRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-[#EEEAF2] dark:text-[#2E2B45]"
                />
                <circle
                  cx="130"
                  cy="130"
                  r={circleRadius}
                  fill="none"
                  stroke={phaseMeta.ringColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circleCircumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8172E8]">
                  {phaseMeta.badge}
                </span>
                <span
                  data-testid="pomodoro-countdown"
                  className="font-mono-num text-5xl font-bold text-[#302D42] dark:text-[#F4F2FA] mt-1 tabular-nums"
                >
                  {formatTimer(focusSecondsLeft)}
                </span>
                <span className="text-xs text-[#777487] dark:text-[#A9A5C2] mt-1.5">
                  {focusRunning ? 'Sedang berjalan...' : 'Siap dimulai'}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#777487] dark:text-[#A9A5C2] text-center max-w-md mt-2">
              {phaseMeta.hint}
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-testid="pomodoro-primary-btn"
              onClick={handlePrimaryToggle}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-bold shadow-sm transition-transform active:scale-95"
            >
              {focusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {focusRunning
                ? 'Jeda Timer'
                : pomodoroPhase === 'focus'
                  ? 'Mulai Fokus'
                  : 'Mulai Istirahat'}
            </button>

            <button
              type="button"
              onClick={resetPomodoroTimer}
              aria-label="Reset waktu Pomodoro"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] hover:border-[#8172E8]"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>

            <button
              type="button"
              onClick={() =>
                switchPomodoroPhase(
                  pomodoroPhase === 'focus' ? 'short_break' : 'focus',
                  false,
                )
              }
              aria-label="Lewati ke fase berikutnya"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] hover:border-[#8172E8]"
            >
              {pomodoroPhase === 'focus' ? (
                <>
                  <Coffee className="w-4 h-4 text-[#83D5B7]" />
                  Mode Rehat
                </>
              ) : (
                <>
                  <SkipForward className="w-4 h-4 text-[#8172E8]" />
                  Lanjut Fokus
                </>
              )}
            </button>
          </div>

          {/* Preset Selector */}
          <div className="pt-2 border-t border-[#EEEAF2] dark:border-[#33304A] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(['classic', 'deep', 'sprint'] as const).map((key) => {
              const p = POMODORO_PRESETS[key];
              const active = pomodoroPreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectPomodoroPreset(key)}
                  className={`p-3 rounded-2xl border text-left transition-colors ${
                    active
                      ? 'border-[#8172E8] bg-[#8172E8]/10'
                      : 'border-[#EEEAF2] dark:border-[#33304A] bg-[#FFF7EA] dark:bg-[#171524] hover:border-[#8172E8]/60'
                  }`}
                >
                  <p className="text-xs font-bold text-[#302D42] dark:text-[#F4F2FA]">
                    {p.label}
                  </p>
                  <p className="text-[11px] text-[#777487] dark:text-[#A9A5C2] mt-0.5">
                    {p.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Transparent 3D Companion + Active Task Link */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 flex flex-col items-center text-center gap-3 flex-1 justify-center">
            <CompanionAvatar
              mood={companionMood}
              size="hero"
              outfit={profile.avatarOutfit}
              accessory={profile.avatarAccessory}
              renderMode={pomodoroFullscreenOpen ? 'sheet' : undefined}
              showParticles={companionMood === 'celebrating'}
              animated={!profile.reducedMotion && !pomodoroFullscreenOpen}
              isSpeaking={isSpeaking}
              transparentBg
              onPlayVoice={() => triggerVoiceLine(companionQuote, companionMood)}
            />
            <div className="space-y-1.5 max-w-xs">
              <p className="text-sm font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#8172E8]" />
                {MOOD_LABELS[companionMood].title}
              </p>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2] leading-relaxed">
                &ldquo;{companionQuote}&rdquo;
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerVoiceLine(companionQuote, companionMood)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8172E8]/12 text-[#8172E8] dark:text-[#B5AAFF] text-xs font-semibold hover:bg-[#8172E8]/20"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Semangati Saya
            </button>
          </div>

          {/* Linked Session Tasks Checklist */}
          <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#8172E8]" />
                Daftar Task Sesi Ini
              </h2>
              <span className="text-[11px] font-semibold text-[#8172E8]">
                {pomodoroTaskIds.length > 0
                  ? `${pomodoroTaskIds.length} dipilih`
                  : `${sessionTasks.length} otomatis`}
              </span>
            </div>

            {openTasks.length === 0 ? (
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
                Semua tugas sudah selesai! Anda tetap bisa memulai sesi fokus bebas.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {openTasks.slice(0, 8).map((t) => {
                  const selected = pomodoroTaskIds.includes(t.id);
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => togglePomodoroTask(t.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors ${
                          selected
                            ? 'border-[#8172E8] bg-[#8172E8]/10'
                            : 'border-[#EEEAF2] dark:border-[#33304A] bg-[#FFF7EA] dark:bg-[#171524] hover:border-[#8172E8]/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {selected ? (
                            <CheckCircle2 className="w-4 h-4 text-[#8172E8] shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#777487] shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] truncate">
                            {t.title}
                          </span>
                        </span>
                        <span className="text-[10px] font-semibold text-[#777487] dark:text-[#A9A5C2] shrink-0 flex items-center gap-1">
                          {t.isDailyFocus && <Flame className="w-3 h-3 text-[#FFA69E]" />}
                          {t.priority}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {activeTask && activeTask.status !== 'done' && (
              <button
                type="button"
                onClick={() => toggleTaskComplete(activeTask.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#83D5B7]/20 text-[#1E5C45] dark:text-[#83D5B7] text-xs font-semibold hover:bg-[#83D5B7]/30"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Tandai &ldquo;{activeTask.title}&rdquo; Selesai
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
