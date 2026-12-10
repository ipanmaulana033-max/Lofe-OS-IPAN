import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import { MOOD_LABELS } from '../data/seedData';
import { selectSessionFocusTasks } from '../utils/productivityRules';
import type { AvatarMood, TaskPriority } from '../types/lifeos';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const s = (safe % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  P1: 'bg-[#FFA69E]/20 text-[#FFA69E] border-[#FFA69E]/35',
  P2: 'bg-[#FFD477]/20 text-[#FFD477] border-[#FFD477]/35',
  P3: 'bg-[#8FC5F7]/20 text-[#8FC5F7] border-[#8FC5F7]/35',
  P4: 'bg-white/10 text-[#A9A5C2] border-white/15',
};

export const PomodoroAlwaysOnOverlay: React.FC = () => {
  const {
    profile,
    tasks,
    avatarMood,
    isSpeaking,
    activeFocusTaskId,
    pomodoroTaskIds,
    pomodoroFullscreenOpen,
    focusSecondsLeft,
    focusTotalSeconds,
    focusRunning,
    pomodoroPhase,
    pomodoroCompletedSessions,
    toggleFocusTimer,
    stopFocusTimer,
    closePomodoroFullscreen,
    toggleTaskComplete,
    triggerVoiceLine,
  } = useLifeOs();

  const [nowClock, setNowClock] = useState<string>(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: profile.timezone,
      }).format(new Date());
    } catch {
      return new Date().toTimeString().slice(0, 5);
    }
  });
  const [wakeLockActive, setWakeLockActive] = useState(false);

  // Update real-time Always-On wall clock every 15s
  useEffect(() => {
    if (!pomodoroFullscreenOpen) return;
    const updateClock = () => {
      try {
        setNowClock(
          new Intl.DateTimeFormat('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: profile.timezone,
          }).format(new Date()),
        );
      } catch {
        setNowClock(new Date().toTimeString().slice(0, 5));
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, [pomodoroFullscreenOpen, profile.timezone]);

  // Keep screen awake during Always-On Display focus mode via Screen Wake Lock API
  useEffect(() => {
    if (!pomodoroFullscreenOpen || typeof navigator === 'undefined') return;
    let sentinel: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const requestWakeLock = async () => {
      const api = (
        navigator as unknown as {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        }
      ).wakeLock;
      if (!api || typeof api.request !== 'function') return;
      try {
        const lock = await api.request('screen');
        if (cancelled) {
          void lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !sentinel) {
        void requestWakeLock();
      }
    };

    void requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
      setWakeLockActive(false);
    };
  }, [pomodoroFullscreenOpen]);

  // Lock background page scrolling while AOD overlay is active
  useEffect(() => {
    if (!pomodoroFullscreenOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [pomodoroFullscreenOpen]);

  const sessionTasks = useMemo(
    () => selectSessionFocusTasks(tasks, pomodoroTaskIds, activeFocusTaskId, 5),
    [tasks, pomodoroTaskIds, activeFocusTaskId],
  );

  const completedCount = useMemo(
    () => sessionTasks.filter((t) => t.status === 'done').length,
    [sessionTasks],
  );

  if (!pomodoroFullscreenOpen) return null;

  const progressRatio =
    focusTotalSeconds > 0
      ? Math.min(1, Math.max(0, (focusTotalSeconds - focusSecondsLeft) / focusTotalSeconds))
      : 0;
  const ringRadius = 82;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const aodMood: AvatarMood =
    avatarMood === 'celebrating'
      ? 'celebrating'
      : pomodoroPhase !== 'focus'
        ? 'resting'
        : focusRunning
          ? 'focused'
          : 'encouraging';

  const phaseTitle =
    pomodoroPhase === 'focus'
      ? 'DEEP FOCUS · ALWAYS ON'
      : pomodoroPhase === 'short_break'
        ? 'ISTIRAHAT SINGKAT'
        : 'ISTIRAHAT PANJANG';

  const ringColor =
    pomodoroPhase === 'focus'
      ? '#8172E8'
      : pomodoroPhase === 'short_break'
        ? '#83D5B7'
        : '#FFA69E';

  const handleRequestBrowserFullscreen = () => {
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
      // Ignore unsupported environment
    }
  };

  return (
    <div
      data-testid="pomodoro-aod-fullscreen"
      data-orientation="portrait"
      role="dialog"
      aria-modal="true"
      aria-label="Mode Layar Penuh Always-On Pomodoro Portrait"
      className="fixed inset-0 z-50 bg-[#07060E] text-[#F4F2FA] overflow-y-auto select-none"
    >
      {/* Subtle OLED Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 22%, rgba(129, 114, 232, 0.22) 0%, rgba(131, 213, 183, 0.08) 38%, rgba(7, 6, 14, 0) 70%)',
        }}
      />

      {/* Strict Portrait Frame (Max 430px centered even on landscape monitors) */}
      <div className="relative w-full max-w-[430px] mx-auto min-h-full flex flex-col justify-between px-5 py-5 sm:py-7 gap-4">
        {/* Top Always-On Status Strip */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono-num text-sm font-semibold text-white/90 tabular-nums">
              {nowClock}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-semibold tracking-wide text-[#83D5B7]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#83D5B7] animate-pulse" />
              {wakeLockActive ? 'LAYAR TETAP MENYALA' : 'ALWAYS-ON PORTRAIT'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {typeof document !== 'undefined' && !document.fullscreenElement && (
              <button
                type="button"
                onClick={handleRequestBrowserFullscreen}
                aria-label="Aktifkan layar penuh browser"
                className="p-2 rounded-xl bg-white/[0.06] border border-white/10 text-white/75 hover:text-white transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={closePomodoroFullscreen}
              data-testid="aod-minimize-btn"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-semibold text-white/85 hover:bg-white/[0.12] transition-colors"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Perkecil
            </button>
          </div>
        </header>

        {/* Center Portrait Companion + AOD Clock Ring */}
        <section className="flex flex-col items-center text-center gap-2">
          <CompanionAvatar
            mood={aodMood}
            size="md"
            outfit={profile.avatarOutfit}
            accessory={profile.avatarAccessory}
            showParticles={aodMood === 'celebrating'}
            animated={!profile.reducedMotion}
            isSpeaking={isSpeaking}
            transparentBg
            onPlayVoice={() => triggerVoiceLine(MOOD_LABELS[aodMood].voiceQuote, aodMood)}
          />

          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg viewBox="0 0 192 192" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="96"
                cy="96"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="8"
              />
              <circle
                cx="96"
                cy="96"
                r={ringRadius}
                fill="none"
                stroke={ringColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B5AAFF]">
                {phaseTitle}
              </span>
              <span
                data-testid="aod-countdown"
                className="font-mono-num text-5xl font-bold tracking-tight text-white tabular-nums mt-0.5"
              >
                {formatTimer(focusSecondsLeft)}
              </span>
              <span className="text-[11px] text-white/60 mt-1">
                {focusRunning ? `Sesi #${pomodoroCompletedSessions + 1} · +30 XP` : 'Timer Dijeda'}
              </span>
            </div>
          </div>
        </section>

        {/* Portrait Task List Required in This Pomodoro Window */}
        <section
          aria-label="Daftar tugas fokus dalam sesi Pomodoro"
          className="rounded-3xl bg-white/[0.05] border border-white/10 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-white/90">
                Daftar Task Sesi Fokus
              </h2>
              <p className="text-[11px] text-white/55">
                Centang tugas saat selesai dalam rentang waktu ini
              </p>
            </div>
            <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full bg-[#8172E8]/25 text-[#D2CCFF]">
              {completedCount}/{sessionTasks.length}
            </span>
          </div>

          {sessionTasks.length === 0 ? (
            <div className="rounded-2xl bg-white/[0.03] border border-dashed border-white/10 p-4 text-center">
              <p className="text-xs text-white/65">
                Belum ada tugas terbuka — fokus bebas atau tambahkan tugas baru di Dashboard.
              </p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {sessionTasks.map((task) => {
                const done = task.status === 'done';
                return (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      data-testid={`aod-task-${task.id}`}
                      className={`w-full text-left flex items-start gap-3 p-3 rounded-2xl border transition-colors ${
                        done
                          ? 'bg-[#83D5B7]/10 border-[#83D5B7]/30'
                          : 'bg-white/[0.04] border-white/10 hover:border-[#8172E8]/60'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#83D5B7] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-white/45 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-xs font-semibold leading-snug ${
                            done ? 'line-through text-white/50' : 'text-white/95'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${PRIORITY_STYLE[task.priority]}`}
                          >
                            {task.priority}
                          </span>
                          <span className="text-[10px] text-white/50 truncate">
                            {task.category}
                            {task.estimatedMinutes ? ` · ${task.estimatedMinutes} mnt` : ''}
                          </span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {sessionTasks.length > 0 && completedCount === sessionTasks.length && (
            <div className="rounded-2xl bg-[#83D5B7]/15 border border-[#83D5B7]/30 px-3 py-2 flex items-center gap-2 text-[11px] text-[#83D5B7] font-semibold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Semua target tugas selesai! Tuntaskan timer untuk klaim +30 XP.</span>
            </div>
          )}
        </section>

        {/* Bottom Always-On Portrait Dock */}
        <footer className="flex items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={toggleFocusTimer}
            data-testid="aod-toggle-btn"
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-bold transition-transform active:scale-95"
          >
            {focusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {focusRunning ? 'Jeda' : 'Lanjut'}
          </button>

          <button
            type="button"
            onClick={() => triggerVoiceLine(MOOD_LABELS[aodMood].voiceQuote, aodMood)}
            aria-label="Putar penyemangat anime"
            className="p-3.5 rounded-2xl bg-white/[0.07] border border-white/10 text-[#D2CCFF] hover:bg-white/[0.14]"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={stopFocusTimer}
            data-testid="aod-stop-btn"
            className="inline-flex items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl bg-[#FFA69E]/15 border border-[#FFA69E]/30 text-[#FFA69E] text-xs font-bold hover:bg-[#FFA69E]/25"
          >
            <Square className="w-3.5 h-3.5" />
            Akhiri
          </button>
        </footer>
      </div>
    </div>
  );
};
