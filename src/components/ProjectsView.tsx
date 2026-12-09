import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import type { AccentTone, Project } from '../types/lifeos';

export const ProjectsView: React.FC = () => {
  const {
    profile,
    projects,
    tasks,
    categories,
    createProject,
    updateProjectStatus,
    deleteProject,
    addCategory,
    archiveCategory,
  } = useLifeOs();

  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Work');
  const [nextAction, setNextAction] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('lavender');
  const [newCategoryName, setNewCategoryName] = useState('');

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createProject({
      name: name.trim(),
      category,
      status: 'active',
      nextAction: nextAction.trim() || undefined,
      targetDate: targetDate || undefined,
      accentTone,
    });
    setName('');
    setNextAction('');
    setTargetDate('');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    addCategory(newCategoryName);
    setNewCategoryName('');
  };

  const TONE_DOT: Record<AccentTone, string> = {
    lavender: 'bg-[#8172E8]',
    coral: 'bg-[#FFA69E]',
    butter: 'bg-[#FFD477]',
    mint: 'bg-[#83D5B7]',
    sky: 'bg-[#8FC5F7]',
    pink: 'bg-[#F4AFCF]',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <CompanionAvatar
          mood="focused"
          size="sm"
          outfit={profile.avatarOutfit}
          accessory={profile.avatarAccessory}
          animated={!profile.reducedMotion}
        />
        <div>
          <h1 className="text-2xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Proyek & Area Hidup
          </h1>
          <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
            Kelompokkan tujuan lintas pekerjaan dan proyek pribadi dengan estimasi progres dari tugas terkait.
          </p>
        </div>
      </div>

      {/* Add Project Form */}
      <form
        onSubmit={handleCreateProject}
        className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama proyek baru..."
            aria-label="Nama proyek baru"
            className="md:col-span-4 px-4 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Kategori proyek"
            className="md:col-span-3 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            maxLength={240}
            value={nextAction}
            onChange={(e) => setNextAction(e.target.value)}
            placeholder="Langkah berikutnya..."
            aria-label="Langkah berikutnya"
            className="md:col-span-3 px-4 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            aria-label="Target tanggal proyek"
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#777487] dark:text-[#A9A5C2]">Aksen pastel:</span>
            {(['lavender', 'coral', 'butter', 'mint', 'sky', 'pink'] as AccentTone[]).map(
              (tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setAccentTone(tone)}
                  aria-label={`Pilih warna ${tone}`}
                  className={`w-6 h-6 rounded-full ${TONE_DOT[tone]} ${
                    accentTone === tone ? 'ring-2 ring-offset-2 ring-[#302D42] dark:ring-white' : ''
                  }`}
                />
              ),
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Buat Proyek
          </button>
        </div>
      </form>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((proj) => {
          const linked = tasks.filter((t) => t.projectId === proj.id);
          const doneCount = linked.filter((t) => t.status === 'done').length;
          const estPct = linked.length === 0 ? 0 : Math.round((doneCount / linked.length) * 100);

          return (
            <article
              key={proj.id}
              className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${TONE_DOT[proj.accentTone]}`} />
                    <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA] truncate">
                      {proj.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteProject(proj.id)}
                    aria-label={`Hapus proyek '${proj.name}'`}
                    className="text-[#777487] hover:text-[#D95D53] p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
                  {proj.category} · {proj.status}
                  {proj.targetDate ? ` · Target ${proj.targetDate}` : ''}
                </p>

                {proj.description && (
                  <p className="text-xs text-[#302D42] dark:text-[#D9D6EC] leading-relaxed">
                    {proj.description}
                  </p>
                )}

                {proj.nextAction && (
                  <p className="text-xs font-medium text-[#302D42] dark:text-[#F4F2FA]">
                    Langkah lanjut: {proj.nextAction}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#EEEAF2] dark:border-[#33304A]">
                <div className="flex items-center justify-between text-xs text-[#777487] dark:text-[#A9A5C2]">
                  <span>Estimasi progres ({doneCount}/{linked.length} tugas)</span>
                  <span className="font-mono-num font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                    {estPct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EEEAF2] dark:bg-[#2E2B45] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${TONE_DOT[proj.accentTone]}`}
                    style={{ width: `${estPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label className="text-xs text-[#777487] dark:text-[#A9A5C2] flex items-center gap-2">
                    Status:
                    <select
                      value={proj.status}
                      onChange={(e) =>
                        updateProjectStatus(proj.id, e.target.value as Project['status'])
                      }
                      aria-label={`Status proyek ${proj.name}`}
                      className="px-2 py-1 rounded-lg bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
                    >
                      <option value="active">Aktif</option>
                      <option value="paused">Dijeda</option>
                      <option value="completed">Selesai</option>
                      <option value="archived">Diarsipkan</option>
                    </select>
                  </label>
                  <FolderKanban className="w-4 h-4 text-[#777487]" />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Editable Categories Section */}
      <section className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#302D42] dark:text-[#F4F2FA]">
            Kategori Area Hidup (Dapat Diubah)
          </h2>
          <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
            Tambahkan atau hapus kategori agar sesuai dengan kebutuhan pribadi dan pekerjaan Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div
              key={cat}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-medium text-[#302D42] dark:text-[#F4F2FA]"
            >
              <span>{cat}</span>
              {categories.length > 1 && (
                <button
                  type="button"
                  onClick={() => archiveCategory(cat)}
                  aria-label={`Hapus kategori ${cat}`}
                  className="text-[#777487] hover:text-[#D95D53]"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="flex gap-2 max-w-sm">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Tambah kategori baru..."
            aria-label="Nama kategori baru"
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs text-[#302D42] dark:text-[#F4F2FA]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#8172E8] text-white text-xs font-semibold hover:bg-[#6E5EE0]"
          >
            Tambah
          </button>
        </form>
      </section>
    </div>
  );
};
