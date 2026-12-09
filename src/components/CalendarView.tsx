import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calendar as CalendarIcon, Check, Plus, Trash2, X } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import { addDaysToDate } from '../data/seedData';
import { detectScheduleConflicts } from '../utils/productivityRules';

export const CalendarView: React.FC = () => {
  const {
    calendarEvents,
    scheduleProposals,
    profile,
    todayDate,
    createCalendarEvent,
    deleteCalendarEvent,
    confirmScheduleProposal,
    rejectScheduleProposal,
  } = useLifeOs();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');

  const pendingProposals = useMemo(
    () => scheduleProposals.filter((p) => p.status === 'pending'),
    [scheduleProposals],
  );

  const sortedEvents = useMemo(
    () =>
      [...calendarEvents].sort((a, b) =>
        a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date),
      ),
    [calendarEvents],
  );

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToDate(todayDate, i)),
    [todayDate],
  );

  const liveConflict = useMemo(
    () => detectScheduleConflicts(date, startTime, endTime, calendarEvents),
    [date, startTime, endTime, calendarEvents],
  );

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createCalendarEvent({
      title: title.trim(),
      date,
      startTime,
      endTime,
      timezone: profile.timezone,
      location: location.trim() || undefined,
      source: 'manual',
    });
    setTitle('');
    setLocation('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
          Kalender & Jadwal
        </h1>
        <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
          Usulan jadwal dari AI selalu terpisah dan menunggu konfirmasi eksplisit Anda.
        </p>
      </div>

      {/* Pending AI Schedule Proposals */}
      {pendingProposals.length > 0 && (
        <section className="rounded-3xl bg-[#8172E8]/8 dark:bg-[#8172E8]/15 border border-[#8172E8]/35 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CompanionAvatar
                mood="thinking"
                size="xs"
                outfit={profile.avatarOutfit}
                accessory={profile.avatarAccessory}
                animated={!profile.reducedMotion}
              />
              <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
                Usulan Jadwal Menunggu Konfirmasi ({pendingProposals.length})
              </h2>
            </div>
            <span className="text-xs font-medium text-[#8172E8]">
              Belum masuk kalender
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingProposals.map((prop) => (
              <div
                key={prop.id}
                className="rounded-2xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-4 space-y-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#302D42] dark:text-[#F4F2FA]">
                    {prop.title}
                  </p>
                  <p className="font-mono-num text-xs text-[#777487] dark:text-[#A9A5C2] mt-1">
                    {prop.date} · {prop.startTime} - {prop.endTime} ({profile.timezone})
                  </p>
                </div>

                {prop.conflictSummary && (
                  <div className="rounded-xl bg-[#FFA69E]/15 p-2.5 flex items-start gap-2 text-xs text-[#B95047] dark:text-[#FFA69E]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{prop.conflictSummary}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => confirmScheduleProposal(prop.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-xs font-semibold transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Konfirmasi
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectScheduleProposal(prop.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#777487] dark:text-[#A9A5C2] hover:text-[#302D42]"
                  >
                    <X className="w-3.5 h-3.5" />
                    Tolak
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Manual Event Form */}
      <form
        onSubmit={handleCreateEvent}
        className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            maxLength={180}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul agenda baru..."
            aria-label="Judul agenda"
            className="md:col-span-4 px-4 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Tanggal agenda"
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <input
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            aria-label="Jam mulai"
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <input
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            aria-label="Jam selesai"
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Lokasi / Tautan"
            aria-label="Lokasi agenda"
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {liveConflict ? (
            <p className="text-xs text-[#B95047] dark:text-[#FFA69E] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              {liveConflict}
            </p>
          ) : (
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
              Slot waktu tersedia ({profile.timezone})
            </p>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Simpan Agenda
          </button>
        </div>
      </form>

      {/* Desktop 7-Day Week Strip */}
      <section className="hidden lg:grid grid-cols-7 gap-3">
        {weekDays.map((dayStr) => {
          const dayEvents = sortedEvents.filter((e) => e.date === dayStr);
          const isToday = dayStr === todayDate;
          return (
            <div
              key={dayStr}
              className={`rounded-2xl p-3.5 border min-h-[160px] space-y-2.5 ${
                isToday
                  ? 'bg-white dark:bg-[#211F32] border-[#8172E8]'
                  : 'bg-white dark:bg-[#211F32] border-[#EEEAF2] dark:border-[#33304A]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-xs font-bold text-[#302D42] dark:text-[#F4F2FA]">
                  {dayStr.slice(5)}
                </span>
                {isToday && (
                  <span className="text-[11px] font-semibold text-[#8172E8]">Hari Ini</span>
                )}
              </div>
              {dayEvents.length === 0 ? (
                <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">Kosong</p>
              ) : (
                <ul className="space-y-1.5">
                  {dayEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="rounded-xl bg-[#8FC5F7]/18 dark:bg-[#8FC5F7]/15 p-2 text-xs space-y-0.5"
                    >
                      <p className="font-mono-num font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                        {ev.startTime}
                      </p>
                      <p className="text-[#302D42] dark:text-[#F4F2FA] line-clamp-2 font-medium">
                        {ev.title}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      {/* Chronological Agenda List (All Viewports) */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
        <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-[#8FC5F7]" />
          Daftar Agenda Tersimpan
        </h2>

        {sortedEvents.length === 0 ? (
          <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
            Belum ada agenda kalender tersimpan.
          </p>
        ) : (
          <ul className="divide-y divide-[#EEEAF2] dark:divide-[#33304A]">
            {sortedEvents.map((ev) => (
              <li
                key={ev.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                    {ev.title}
                  </p>
                  <p className="text-xs text-[#777487] dark:text-[#A9A5C2] font-mono-num mt-0.5">
                    {ev.date} · {ev.startTime} - {ev.endTime}
                    {ev.location ? ` · ${ev.location}` : ''}
                    {ev.source === 'assistant' ? ' · Dikonfirmasi dari AI' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCalendarEvent(ev.id)}
                  aria-label={`Hapus agenda '${ev.title}'`}
                  className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#777487] hover:text-[#D95D53]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
