import React, { useState } from 'react';
import { Check, Clock, Eye, EyeOff, Lock, Pause, Play, Plus, SkipForward, Trash2 } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';

export const RoutinesView: React.FC = () => {
  const {
    habits,
    habitLogs,
    categories,
    profile,
    todayDate,
    createHabit,
    toggleHabitActive,
    logHabitCheckIn,
    deleteHabit,
  } = useLifeOs();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Health & Routine');
  const [localTime, setLocalTime] = useState('17:30');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isWorkout, setIsWorkout] = useState(false);
  const [revealPrivateIds, setRevealPrivateIds] = useState<Record<string, boolean>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createHabit({
      name: name.trim(),
      category,
      localTime,
      activeDays: [1, 2, 3, 4, 5, 6, 7],
      timezone: profile.timezone,
      isPrivate,
      isActive: true,
      isWorkout,
    });
    setName('');
    setIsPrivate(false);
    setIsWorkout(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <CompanionAvatar
          mood="active"
          size="md"
          outfit={profile.avatarOutfit}
          accessory={profile.avatarAccessory}
          animated={!profile.reducedMotion}
        />
        <div>
          <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Kebiasaan & Rutinitas
          </h1>
          <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
            Ritme harian yang fleksibel. Rutinitas privat tidak pernah dikirim ke AI dan tampil aman di notifikasi.
          </p>
        </div>
      </div>

      {/* Add Habit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama rutinitas (mis. Olahraga sore, Pengingat malam)..."
            aria-label="Nama rutinitas baru"
            className="md:col-span-5 px-4 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Kategori rutinitas"
            className="md:col-span-4 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="time"
            required
            value={localTime}
            onChange={(e) => setLocalTime(e.target.value)}
            aria-label="Jam pengingat rutinitas"
            className="md:col-span-3 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#302D42] dark:text-[#F4F2FA] cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="rounded border-[#EEEAF2] text-[#8172E8]"
              />
              Rutinitas Privat (samarkan detail obat/kesehatan)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#302D42] dark:text-[#F4F2FA] cursor-pointer">
              <input
                type="checkbox"
                checked={isWorkout}
                onChange={(e) => setIsWorkout(e.target.checked)}
                className="rounded border-[#EEEAF2] text-[#83D5B7]"
              />
              Aktivitas Fisik / Olahraga
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Simpan Rutinitas
          </button>
        </div>
      </form>

      {/* Routines List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {habits.map((habit) => {
          const todayLog = habitLogs.find(
            (l) => l.habitId === habit.id && l.logDate === todayDate,
          );
          const isRevealed = Boolean(revealPrivateIds[habit.id]);
          const displayName =
            habit.isPrivate && !isRevealed ? 'Pengingat rutinitas pribadi' : habit.name;

          return (
            <article
              key={habit.id}
              className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {habit.isPrivate && <Lock className="w-4 h-4 text-[#8172E8] shrink-0" />}
                    <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] truncate">
                      {displayName}
                    </h2>
                  </div>
                  <p className="text-xs text-[#777487] dark:text-[#A9A5C2] font-mono-num">
                    Pukul {habit.localTime} · {habit.category} · Ritme {habit.streakCount}x
                    {!habit.isActive ? ' · Dijeda' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {habit.isPrivate && (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealPrivateIds((prev) => ({
                          ...prev,
                          [habit.id]: !prev[habit.id],
                        }))
                      }
                      aria-label={isRevealed ? 'Sembunyikan detail privat' : 'Tampilkan detail privat'}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#777487] hover:text-[#8172E8]"
                    >
                      {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleHabitActive(habit.id)}
                    aria-label={habit.isActive ? `Jeda ${displayName}` : `Aktifkan ${displayName}`}
                    className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#777487] hover:text-[#8172E8]"
                  >
                    {habit.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHabit(habit.id)}
                    aria-label={`Hapus ${displayName}`}
                    className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#777487] hover:text-[#D95D53]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EEEAF2] dark:border-[#33304A]">
                <button
                  type="button"
                  onClick={() => logHabitCheckIn(habit.id, 'done')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    todayLog?.status === 'done'
                      ? 'bg-[#83D5B7] text-[#1D4E3B]'
                      : 'bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-[#302D42] dark:text-[#F4F2FA] hover:border-[#83D5B7]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {todayLog?.status === 'done' ? 'Selesai Hari Ini' : 'Check-in Selesai'}
                </button>
                <button
                  type="button"
                  onClick={() => logHabitCheckIn(habit.id, 'snoozed')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    todayLog?.status === 'snoozed'
                      ? 'bg-[#FFD477]/30 border-[#FFD477] text-[#302D42] dark:text-[#F4F2FA]'
                      : 'border-[#EEEAF2] dark:border-[#33304A] text-[#777487] dark:text-[#A9A5C2]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Snooze
                </button>
                <button
                  type="button"
                  onClick={() => logHabitCheckIn(habit.id, 'skipped')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    todayLog?.status === 'skipped'
                      ? 'bg-[#EEEAF2] dark:bg-[#2D2A42] text-[#302D42] dark:text-[#F4F2FA]'
                      : 'border-[#EEEAF2] dark:border-[#33304A] text-[#777487] dark:text-[#A9A5C2]'
                  }`}
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Lewati
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
