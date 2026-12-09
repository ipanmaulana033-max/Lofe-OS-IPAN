import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import type { TaskPriority } from '../types/lifeos';

type TaskFilterTab = 'today' | 'upcoming' | 'overdue' | 'completed' | 'all';

export const TasksView: React.FC = () => {
  const {
    tasks,
    projects,
    categories,
    todayDate,
    profile,
    activeFocusTaskId,
    startFocusTimer,
    createTask,
    toggleTaskComplete,
    toggleDailyFocus,
    deleteTask,
  } = useLifeOs();

  const [tab, setTab] = useState<TaskFilterTab>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('all');

  // Create Task form state
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('P2');
  const [category, setCategory] = useState(categories[0] || 'Work');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [isDailyFocus, setIsDailyFocus] = useState(false);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (t.status === 'archived') return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) {
        return false;
      }
      if (projectFilter !== 'all' && t.projectId !== projectFilter) {
        return false;
      }
      if (tab === 'completed') return t.status === 'done';
      if (t.status === 'done') return false;
      if (tab === 'today') return !t.dueDate || t.dueDate === todayDate || t.isDailyFocus;
      if (tab === 'upcoming') return Boolean(t.dueDate && t.dueDate > todayDate);
      if (tab === 'overdue') return Boolean(t.dueDate && t.dueDate < todayDate);
      return true;
    });
  }, [tasks, searchQuery, projectFilter, tab, todayDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createTask({
      title: title.trim(),
      priority,
      category,
      projectId: projectId || undefined,
      dueDate: dueDate || undefined,
      estimatedMinutes: estimatedMinutes ? Number.parseInt(estimatedMinutes, 10) : undefined,
      isDailyFocus,
      source: 'manual',
    });
    setTitle('');
    setDueDate('');
    setEstimatedMinutes('');
    setIsDailyFocus(false);
  };

  const tabs: Array<{ id: TaskFilterTab; label: string }> = [
    { id: 'today', label: 'Hari Ini' },
    { id: 'upcoming', label: 'Mendatang' },
    { id: 'overdue', label: 'Terlewat' },
    { id: 'completed', label: 'Selesai' },
    { id: 'all', label: 'Semua' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Smart To-Do
          </h1>
          <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
            Kelola tugas dengan prioritas P1–P4 dan pilih maksimal 3 Fokus Harian.
          </p>
        </div>
      </div>

      {/* Add Task Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <label className="md:col-span-5 block">
            <span className="sr-only">Judul tugas baru</span>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tambah tugas baru (mis. Siapkan draft KPI 2027)..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA] focus:outline-none focus:ring-2 focus:ring-[#8172E8]"
            />
          </label>

          <label className="md:col-span-2 block">
            <span className="sr-only">Prioritas</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              aria-label="Prioritas tugas"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
            >
              <option value="P1">P1 · Penting & Mendesak</option>
              <option value="P2">P2 · Penting</option>
              <option value="P3">P3 · Sedang</option>
              <option value="P4">P4 · Opsional</option>
            </select>
          </label>

          <label className="md:col-span-2 block">
            <span className="sr-only">Kategori</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Kategori tugas"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-3 block">
            <span className="sr-only">Tanggal jatuh tempo</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Tanggal jatuh tempo opsional"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              aria-label="Pilih proyek terkait"
              className="px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
            >
              <option value="">Tanpa proyek</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={5}
              max={480}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(e.target.value)}
              placeholder="Durasi (menit)"
              aria-label="Estimasi durasi menit"
              className="w-32 px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
            />

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#302D42] dark:text-[#F4F2FA] cursor-pointer">
              <input
                type="checkbox"
                checked={isDailyFocus}
                onChange={(e) => setIsDailyFocus(e.target.checked)}
                className="rounded border-[#EEEAF2] text-[#8172E8] focus:ring-[#8172E8]"
              />
              Jadikan Fokus Harian
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tambah Tugas
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A]">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-[#8172E8] text-white'
                  : 'text-[#777487] dark:text-[#A9A5C2] hover:text-[#302D42] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-[#777487] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tugas..."
              aria-label="Cari tugas"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
            />
          </div>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter proyek"
            className="px-3 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
          >
            <option value="all">Semua Proyek</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Supportive Overdue Companion Header */}
      {tab === 'overdue' && filteredTasks.length > 0 && (
        <div className="rounded-3xl bg-[#FFF7EA] dark:bg-[#211F32] border border-[#FFA69E]/60 p-4 flex items-center gap-4">
          <CompanionAvatar
            mood="encouraging"
            size="sm"
            outfit={profile.avatarOutfit}
            accessory={profile.avatarAccessory}
            animated={!profile.reducedMotion}
          />
          <div>
            <p className="text-sm font-bold text-[#302D42] dark:text-[#F4F2FA]">
              Tidak apa-apa jika beberapa tugas tertunda
            </p>
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
              Pilih satu langkah kecil untuk difokuskan hari ini, atau atur ulang prioritas dengan tenang.
            </p>
          </div>
        </div>
      )}

      {/* Task List */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6">
        {filteredTasks.length === 0 ? (
          <div className="py-10 flex flex-col items-center text-center space-y-3">
            <CompanionAvatar
              mood="neutral"
              size="md"
              outfit={profile.avatarOutfit}
              accessory={profile.avatarAccessory}
              animated={!profile.reducedMotion}
            />
            <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
              Belum ada tugas di tampilan ini
            </h2>
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2] max-w-sm">
              Semua rapi! Tambahkan tugas baru di atas atau beralih ke tab lain.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EEEAF2] dark:divide-[#33304A]">
            {filteredTasks.map((task) => {
              const isDone = task.status === 'done';
              const projName = projects.find((p) => p.id === task.projectId)?.name;
              const isOverdue = !isDone && task.dueDate && task.dueDate < todayDate;
              const isFocusing = activeFocusTaskId === task.id;

              return (
                <li
                  key={task.id}
                  className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={
                        isDone ? `Buka kembali '${task.title}'` : `Selesaikan '${task.title}'`
                      }
                      className="mt-0.5 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full text-[#8172E8] hover:bg-[#8172E8]/10 transition-colors shrink-0"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#83D5B7]" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          isDone
                            ? 'line-through text-[#777487] dark:text-[#A9A5C2]'
                            : 'text-[#302D42] dark:text-[#F4F2FA]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[#777487] dark:text-[#A9A5C2] mt-1 tabular-nums">
                        <span className={task.priority === 'P1' ? 'font-semibold text-[#D95D53]' : ''}>
                          {task.priority}
                        </span>
                        {' · '}
                        {task.category}
                        {projName ? ` · ${projName}` : ''}
                        {task.dueDate ? (
                          <span className={isOverdue ? ' text-[#D95D53] font-medium' : ''}>
                            {' · '}
                            {isOverdue ? `Terlewat (${task.dueDate})` : task.dueDate}
                          </span>
                        ) : (
                          ''
                        )}
                        {task.estimatedMinutes ? ` · ${task.estimatedMinutes} mnt` : ''}
                        {task.source === 'assistant' ? ' · Dibuat AI Buddy' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => startFocusTimer(task.id, task.estimatedMinutes || 25)}
                        aria-label={`Mulai fokus pada '${task.title}'`}
                        className={`min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center transition-colors ${
                          isFocusing
                            ? 'bg-[#8FC5F7]/25 text-[#302D42] dark:text-[#8FC5F7]'
                            : 'text-[#8172E8] hover:bg-[#8172E8]/10'
                        }`}
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleDailyFocus(task.id)}
                      aria-label={
                        task.isDailyFocus
                          ? `Hapus '${task.title}' dari Fokus Harian`
                          : `Jadikan '${task.title}' Fokus Harian`
                      }
                      className={`min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center transition-colors ${
                        task.isDailyFocus
                          ? 'text-[#FFD477] bg-[#FFD477]/15'
                          : 'text-[#777487] hover:text-[#FFD477]'
                      }`}
                    >
                      <Star
                        className="w-4 h-4"
                        fill={task.isDailyFocus ? 'currentColor' : 'none'}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Hapus '${task.title}'`}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#777487] hover:text-[#D95D53] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
