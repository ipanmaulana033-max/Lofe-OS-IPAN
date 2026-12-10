import React, { useState } from 'react';
import {
  BarChart3,
  Bot,
  Calendar,
  CheckSquare,
  FolderKanban,
  Home,
  Menu,
  Moon,
  Plus,
  Repeat,
  Settings,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LifeOsProvider, useLifeOs } from './context/LifeOsContext';
import { OnboardingView } from './components/OnboardingView';
import { HomeDashboard } from './components/HomeDashboard';
import { TasksView } from './components/TasksView';
import { PomodoroView } from './components/PomodoroView';
import { PomodoroAlwaysOnOverlay } from './components/PomodoroAlwaysOnOverlay';
import { CalendarView } from './components/CalendarView';
import { ProjectsView } from './components/ProjectsView';
import { RoutinesView } from './components/RoutinesView';
import { AiBuddyView } from './components/AiBuddyView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { CompanionAvatar } from './components/CompanionAvatar';
import { OfflineIndicator, PWAInstallButton } from './hooks/usePWAInstall';
import type { NavSection, TaskPriority } from './types/lifeos';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'pomodoro', label: 'Pomodoro', icon: Timer },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'routines', label: 'Routines', icon: Repeat },
  { id: 'assistant', label: 'AI Buddy', icon: Bot },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const LifeOsShell: React.FC = () => {
  const {
    showOnboarding,
    loading,
    profile,
    firebaseUser,
    categories,
    avatarMood,
    isSpeaking,
    toasts,
    dismissToast,
    createTask,
    updatePreferences,
    signInGoogle,
  } = useLifeOs();

  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('P2');
  const [quickCategory, setQuickCategory] = useState(categories[0] || 'Work');
  const [quickFocus, setQuickFocus] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF7EA] dark:bg-[#171524] flex items-center justify-center p-6">
        <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-8 flex flex-col items-center gap-4">
          <CompanionAvatar mood="thinking" size="md" animated />
          <p className="text-sm font-medium text-[#777487] dark:text-[#A9A5C2]">
            Menyiapkan ruang kerja LIFE OS...
          </p>
        </div>
      </div>
    );
  }

  if (showOnboarding) {
    return <OnboardingView />;
  }

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await createTask({
      title: quickTitle.trim(),
      priority: quickPriority,
      category: quickCategory,
      isDailyFocus: quickFocus,
      source: 'manual',
    });
    setQuickTitle('');
    setQuickFocus(false);
    setQuickOpen(false);
  };

  const renderSection = () => {
    switch (activeNav) {
      case 'home':
        return (
          <HomeDashboard
            onNavigate={setActiveNav}
            onOpenQuickCapture={() => setQuickOpen(true)}
          />
        );
      case 'tasks':
        return <TasksView />;
      case 'pomodoro':
        return <PomodoroView />;
      case 'calendar':
        return <CalendarView />;
      case 'projects':
        return <ProjectsView />;
      case 'routines':
        return <RoutinesView />;
      case 'assistant':
        return <AiBuddyView />;
      case 'insights':
        return <InsightsView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF7EA] dark:bg-[#171524] text-[#302D42] dark:text-[#F4F2FA] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#211F32] border-r border-[#EEEAF2] dark:border-[#33304A] p-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <CompanionAvatar
              mood={avatarMood}
              size="xs"
              outfit={profile.avatarOutfit}
              accessory={profile.avatarAccessory}
              animated={!profile.reducedMotion}
              isSpeaking={isSpeaking}
            />
            <div>
              <span className="font-display text-lg font-bold tracking-tight block leading-none">
                LIFE OS
              </span>
              <span className="text-[11px] text-[#777487] dark:text-[#A9A5C2]">
                Make Every Day Count
              </span>
            </div>
          </div>

          <nav aria-label="Navigasi utama" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#8172E8] text-white'
                      : 'text-[#777487] dark:text-[#A9A5C2] hover:bg-[#FFF7EA] dark:hover:bg-[#171524] hover:text-[#302D42] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#EEEAF2] dark:border-[#33304A]">
          {!firebaseUser ? (
            <button
              type="button"
              onClick={signInGoogle}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#8172E8] hover:border-[#8172E8]"
            >
              Sinkronkan ke Firebase
            </button>
          ) : (
            <p className="px-2 text-xs text-[#777487] dark:text-[#A9A5C2] truncate">
              Tersinkron · {profile.displayName}
            </p>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-8">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-[#FFF7EA]/90 dark:bg-[#171524]/90 backdrop-blur-md border-b border-[#EEEAF2] dark:border-[#33304A] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="lg:hidden font-display text-base font-bold whitespace-nowrap">
              LIFE OS
            </span>
            <span className="hidden lg:inline text-sm font-semibold text-[#777487] dark:text-[#A9A5C2] whitespace-nowrap">
              {NAV_ITEMS.find((n) => n.id === activeNav)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  themeMode: profile.themeMode === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Ubah tema terang atau gelap"
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] flex items-center justify-center text-[#302D42] dark:text-[#F4F2FA]"
            >
              {profile.themeMode === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FFD477]" />
              ) : (
                <Moon className="w-4 h-4 text-[#8172E8]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Catat Cepat
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto p-4 sm:p-6 lg:p-8">
          {renderSection()}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 items, <= 64px height) */}
      <nav
        aria-label="Navigasi seluler"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#211F32]/95 backdrop-blur-md border-t border-[#EEEAF2] dark:border-[#33304A] grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'tasks', label: 'Tasks', icon: CheckSquare },
            { id: 'calendar', label: 'Calendar', icon: Calendar },
            { id: 'assistant', label: 'AI', icon: Bot },
          ] as Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveNav(item.id);
                setMoreSheetOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-[#8172E8]' : 'text-[#777487] dark:text-[#A9A5C2]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreSheetOpen((v) => !v)}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            ['pomodoro', 'projects', 'routines', 'insights', 'settings'].includes(activeNav)
              ? 'text-[#8172E8]'
              : 'text-[#777487] dark:text-[#A9A5C2]'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet */}
      {moreSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/40 flex items-end"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#211F32] p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Menu Lainnya</p>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                aria-label="Tutup menu lainnya"
                className="p-2 text-[#777487]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter((i) =>
                ['pomodoro', 'projects', 'routines', 'insights', 'settings'].includes(i.id),
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMoreSheetOpen(false);
                    }}
                    className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm font-semibold"
                  >
                    <Icon className="w-4 h-4 text-[#8172E8]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick Capture Modal */}
      {quickOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQuickOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-capture-title"
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="quick-capture-title" className="text-lg font-bold">
                Catat Cepat Tugas
              </h2>
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                aria-label="Tutup catat cepat"
                className="p-2 rounded-xl text-[#777487] hover:text-[#302D42]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <input
                type="text"
                required
                autoFocus
                maxLength={200}
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Apa yang perlu dikerjakan?"
                aria-label="Judul tugas cepat"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={quickPriority}
                  onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
                  aria-label="Prioritas cepat"
                  className="px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs"
                >
                  <option value="P1">P1 · Penting & Mendesak</option>
                  <option value="P2">P2 · Penting</option>
                  <option value="P3">P3 · Sedang</option>
                  <option value="P4">P4 · Opsional</option>
                </select>
                <select
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value)}
                  aria-label="Kategori cepat"
                  className="px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickFocus}
                  onChange={(e) => setQuickFocus(e.target.checked)}
                />
                Masukkan ke Fokus Harian (Daily Quest)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0]"
                >
                  Simpan Tugas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Always-On Portrait Fullscreen Focus Overlay */}
      <PomodoroAlwaysOnOverlay />

      {/* Offline Indicator */}
      <OfflineIndicator />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-[60] space-y-2 max-w-xs w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto rounded-2xl bg-[#302D42] dark:bg-white text-white dark:text-[#302D42] px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3"
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Tutup notifikasi"
                className="opacity-75 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LifeOsProvider>
        <LifeOsShell />
      </LifeOsProvider>
    </ErrorBoundary>
  );
}
