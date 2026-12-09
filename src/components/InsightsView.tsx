import React, { useMemo, useState } from 'react';
import { BarChart3, HeartHandshake, Save } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import { getHabitCompletionSummary } from '../utils/productivityRules';

export const InsightsView: React.FC = () => {
  const { profile, tasks, habits, habitLogs, dailyReviews, todayDate, saveDailyReview } = useLifeOs();

  const existingToday = dailyReviews.find((r) => r.reviewDate === todayDate);
  const [completedSummary, setCompletedSummary] = useState(
    existingToday?.completedSummary || '',
  );
  const [blockers, setBlockers] = useState(existingToday?.blockers || '');
  const [reflection, setReflection] = useState(existingToday?.reflection || '');
  const [tomorrowFocus, setTomorrowFocus] = useState(existingToday?.tomorrowFocus || '');
  const [energyLevel, setEnergyLevel] = useState(existingToday?.energyLevel || 4);

  const stats = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.status !== 'archived');
    const doneCount = activeTasks.filter((t) => t.status === 'done').length;
    const completionRate =
      activeTasks.length === 0 ? 0 : Math.round((doneCount / activeTasks.length) * 100);
    const carryOver = activeTasks.filter(
      (t) => t.status !== 'done' && t.dueDate && t.dueDate < todayDate,
    ).length;
    const routineSummary = getHabitCompletionSummary(habits, habitLogs, todayDate);

    const byCategoryMap = new Map<string, number>();
    for (const t of activeTasks) {
      byCategoryMap.set(t.category, (byCategoryMap.get(t.category) || 0) + 1);
    }
    const maxCat = Math.max(1, ...Array.from(byCategoryMap.values()));
    const workloadByCategory = Array.from(byCategoryMap.entries()).map(([cat, count]) => ({
      cat,
      count,
      pct: Math.round((count / maxCat) * 100),
    }));

    return { completionRate, doneCount, totalTasks: activeTasks.length, carryOver, routineSummary, workloadByCategory };
  }, [tasks, habits, habitLogs, todayDate]);

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveDailyReview({
      reviewDate: todayDate,
      completedSummary: completedSummary.trim(),
      blockers: blockers.trim(),
      reflection: reflection.trim(),
      tomorrowFocus: tomorrowFocus.trim(),
      energyLevel,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
          Insights & Refleksi Harian
        </h1>
        <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
          Ringkasan objektif berbasis data aktual untuk menjaga keseimbangan tanpa menghakimi.
        </p>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-1">
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">Tingkat Penyelesaian</p>
          <p className="font-mono-num text-3xl font-bold text-[#8172E8]">
            {stats.completionRate}%
          </p>
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2] tabular-nums">
            {stats.doneCount} dari {stats.totalTasks} tugas selesai
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-1">
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">Konsistensi Rutinitas</p>
          <p className="font-mono-num text-3xl font-bold text-[#83D5B7]">
            {stats.routineSummary.percent}%
          </p>
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2] tabular-nums">
            {stats.routineSummary.doneToday}/{stats.routineSummary.totalActive} selesai hari ini
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-1">
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">Tugas Carry-Over</p>
          <p className="font-mono-num text-3xl font-bold text-[#FFA69E]">{stats.carryOver}</p>
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
            Bisa dijadwalkan ulang kapan saja
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Workload by Category */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#8172E8]" />
            Distribusi Beban Kerja per Area
          </h2>

          <div className="space-y-3.5">
            {stats.workloadByCategory.map((item) => (
              <div key={item.cat} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#302D42] dark:text-[#F4F2FA]">
                    {item.cat}
                  </span>
                  <span className="font-mono-num text-[#777487] dark:text-[#A9A5C2]">
                    {item.count} tugas
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#EEEAF2] dark:bg-[#2E2B45] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#8FC5F7]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#FFF7EA] dark:bg-[#171524] p-4 text-xs text-[#777487] dark:text-[#A9A5C2] flex items-start gap-2.5">
            <HeartHandshake className="w-4 h-4 text-[#83D5B7] shrink-0 mt-0.5" />
            <span>
              Tidak ada skor moral di sini. Jika hari ini terasa padat, cukup pilih satu langkah kecil dan beri ruang untuk istirahat.
            </span>
          </div>
        </section>

        {/* Daily Review Form */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
          <div className="flex items-center gap-4">
            <CompanionAvatar
              mood="resting"
              size="sm"
              outfit={profile.avatarOutfit}
              accessory={profile.avatarAccessory}
              animated={!profile.reducedMotion}
            />
            <div>
              <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
                Check-In Refleksi Harian ({todayDate})
              </h2>
              <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
                Tarik napas sejenak — catat progres dan rencana esok dengan santai.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveReview} className="space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] block">
                Tingkat Energi Hari Ini (1 = Lelah, 5 = Segar)
              </span>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergyLevel(lvl)}
                    className={`w-10 h-10 rounded-xl font-mono-num text-sm font-bold border transition-colors ${
                      energyLevel === lvl
                        ? 'bg-[#8172E8] text-white border-[#8172E8]'
                        : 'bg-[#FFF7EA] dark:bg-[#171524] border-[#EEEAF2] dark:border-[#33304A] text-[#302D42] dark:text-[#F4F2FA]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                Hal yang berjalan baik hari ini
              </span>
              <textarea
                rows={2}
                value={completedSummary}
                onChange={(e) => setCompletedSummary(e.target.value)}
                placeholder="Mis. Berhasil menyusun kerangka awal KPI..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                  Hambatan / Catatan
                </span>
                <input
                  type="text"
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="Opsional..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                  Fokus Utama Besok
                </span>
                <input
                  type="text"
                  value={tomorrowFocus}
                  onChange={(e) => setTomorrowFocus(e.target.value)}
                  placeholder="1 prioritas esok..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                Refleksi Singkat
              </span>
              <input
                type="text"
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                placeholder="Pelajaran atau rasa syukur hari ini..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
              />
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-semibold transition-colors"
            >
              <Save className="w-4 h-4" />
              Simpan Refleksi (+40 XP)
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
