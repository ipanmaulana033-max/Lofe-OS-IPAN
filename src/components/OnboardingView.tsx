import React, { useState } from 'react';
import { ArrowRight, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { CompanionAvatar } from './CompanionAvatar';
import { DEFAULT_CATEGORIES, MOOD_LABELS } from '../data/seedData';
import { useLifeOs } from '../context/LifeOsContext';

export const OnboardingView: React.FC = () => {
  const { completeOnboarding, enterDemoMode, signInGoogle, triggerVoiceLine, isSpeaking } =
    useLifeOs();
  const [displayName, setDisplayName] = useState('Raka');
  const [timezone, setTimezone] = useState(() => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const supported = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura', 'Asia/Singapore'];
    return detected && supported.includes(detected) ? detected : 'Asia/Jakarta';
  });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'Work',
    'Personal Projects',
    'Career & Learning',
    'Health & Routine',
  ]);
  const [submitting, setSubmitting] = useState(false);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat],
    );
  };

  const handleStartDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await completeOnboarding({
        displayName: displayName.trim() || 'Raka',
        timezone,
        categories: selectedCategories,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF7EA] dark:bg-[#171524] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Hero Companion Card */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-8 flex flex-col justify-between items-center text-center">
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-wide text-[#8172E8]">LIFE OS</p>
            <h1 className="text-3xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
              Make Every Day Count.
            </h1>
            <p className="text-sm text-[#777487] dark:text-[#A9A5C2]">
              Pendamping produktivitas pribadi bergaya anime yang menjaga fokus harian, jadwal,
              proyek, dan rutinitas tanpa rasa bersalah.
            </p>
          </div>

          <div className="my-6">
            <CompanionAvatar
              mood="greeting"
              size="hero"
              animated
              isSpeaking={isSpeaking}
              onPlayVoice={() => triggerVoiceLine(MOOD_LABELS.greeting.voiceQuote, 'greeting')}
            />
          </div>

          <div className="w-full rounded-2xl bg-[#FFF7EA] dark:bg-[#2A2740] border border-[#EEEAF2] dark:border-[#3A3756] p-4 text-left space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
              <ShieldCheck className="w-4 h-4 text-[#83D5B7]" />
              Privasi & Kendali Penuh di Tangan Anda
            </div>
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2] leading-relaxed">
              AI boleh membuat tugas saat niat jelas, tetapi tidak akan mengubah kalender tanpa
              persetujuan eksplisit Anda. Rutinitas kesehatan privat tetap disamarkan.
            </p>
          </div>
        </section>

        {/* Right Setup Card */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-6 sm:p-8 flex flex-col justify-between">
          <form onSubmit={handleStartDemo} className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#302D42] dark:text-[#F4F2FA]">
                Atur Profil Awal
              </h2>
              <p className="text-sm text-[#777487] dark:text-[#A9A5C2] mt-1">
                Isi informasi dasar untuk mulai merencanakan hari Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                  Nama Panggilan
                </span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Raka"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA] focus:outline-none focus:ring-2 focus:ring-[#8172E8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]">
                  Zona Waktu (IANA)
                </span>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA] focus:outline-none focus:ring-2 focus:ring-[#8172E8]"
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                  <option value="Asia/Singapore">Asia/Singapore</option>
                  <option value="UTC">UTC</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA] block">
                Area Hidup Pilihan (Dapat diubah kapan saja)
              </span>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#8172E8] text-white border-[#8172E8]'
                          : 'bg-[#FFF7EA] dark:bg-[#171524] text-[#302D42] dark:text-[#F4F2FA] border-[#EEEAF2] dark:border-[#33304A] hover:border-[#8172E8]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#8172E8] hover:bg-[#6E5EE0] text-white text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8172E8]"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                Mulai Mode Demo
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => signInGoogle()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFF7EA] dark:bg-[#2A2740] hover:bg-[#EEEAF2] dark:hover:bg-[#33304A] text-[#302D42] dark:text-[#F4F2FA] border border-[#EEEAF2] dark:border-[#3A3756] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Masuk Google + Firebase
              </button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-[#EEEAF2] dark:border-[#33304A] flex flex-wrap items-center justify-between gap-2 text-xs text-[#777487] dark:text-[#A9A5C2]">
            <span>Firebase Firestore + Gemini 4 AI + Anime Voice</span>
            <button
              type="button"
              onClick={() => enterDemoMode(displayName, timezone)}
              className="text-[#8172E8] font-semibold hover:underline"
            >
              Lewati langsung ke Dashboard
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
