import React, { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Send, Sparkles, Volume2, X } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import { CompanionAvatar } from './CompanionAvatar';
import type { AIProvider } from '../types/lifeos';

const SUGGESTED_PROMPTS = [
  'Apa tiga prioritas terbaik hari ini?',
  'Besok saya harus menyiapkan draft KPI 2027.',
  'Jadwalkan review KPI hari Jumat jam 15.00.',
  'Bantu pecah proyek ini menjadi langkah kecil.',
];

export const AiBuddyView: React.FC = () => {
  const {
    profile,
    chatMessages,
    scheduleProposals,
    avatarMood,
    isSpeaking,
    sendAssistantMessage,
    updatePreferences,
    confirmScheduleProposal,
    rejectScheduleProposal,
    triggerVoiceLine,
  } = useLifeOs();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;
    if (!textToSend) setInput('');
    setSending(true);
    try {
      await sendAssistantMessage(text);
    } finally {
      setSending(false);
    }
  };

  const pendingProposals = scheduleProposals.filter((p) => p.status === 'pending');

  return (
    <div className="space-y-5">
      {/* Header with Companion & Provider Selector */}
      <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CompanionAvatar
            mood={sending ? 'thinking' : avatarMood}
            size="sm"
            outfit={profile.avatarOutfit}
            accessory={profile.avatarAccessory}
            animated={!profile.reducedMotion}
            isSpeaking={isSpeaking}
          />
          <div>
            <h1 className="text-lg font-bold text-[#302D42] dark:text-[#F4F2FA] flex items-center gap-2">
              AI Buddy
              <Sparkles className="w-4 h-4 text-[#8172E8]" />
            </h1>
            <p className="text-xs text-[#777487] dark:text-[#A9A5C2]">
              {sending
                ? 'Sedang memikirkan rencana terbaik...'
                : 'Siap mengubah obrolan jadi tugas atau usulan jadwal yang aman.'}
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#777487] dark:text-[#A9A5C2]">
          Model AI:
          <select
            value={profile.preferredAiProvider}
            onChange={(e) =>
              updatePreferences({ preferredAiProvider: e.target.value as AIProvider })
            }
            aria-label="Pilih penyedia AI"
            className="px-3 py-2 rounded-xl bg-[#FFF7EA] dark:bg-[#171524] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-semibold text-[#302D42] dark:text-[#F4F2FA]"
          >
            <option value="gemini">Gemini 4 (Default)</option>
            <option value="deepseek">DeepSeek (Alternatif)</option>
          </select>
        </label>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => handleSend(prompt)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-xs font-medium text-[#302D42] dark:text-[#F4F2FA] hover:border-[#8172E8] transition-colors text-left"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="rounded-3xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] p-5 space-y-4 min-h-[360px] max-h-[540px] overflow-y-auto">
        {chatMessages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <CompanionAvatar
                  mood={msg.avatarMood || 'encouraging'}
                  size="xs"
                  outfit={profile.avatarOutfit}
                  accessory={profile.avatarAccessory}
                  animated={false}
                />
              )}

              <div className={`max-w-xl space-y-2.5 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#8172E8] text-white'
                      : 'bg-[#FFF7EA] dark:bg-[#171524] text-[#302D42] dark:text-[#F4F2FA] border border-[#EEEAF2] dark:border-[#33304A]'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Action Cards returned by verified server tool execution */}
                {msg.actions &&
                  msg.actions.map((act, idx) => {
                    if (act.type === 'task.created' && act.task) {
                      return (
                        <div
                          key={`${msg.id}-act-${idx}`}
                          className="rounded-2xl bg-[#83D5B7]/15 border border-[#83D5B7]/40 p-3.5 flex items-start gap-2.5 text-xs"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#256D52] dark:text-[#83D5B7] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-[#302D42] dark:text-[#F4F2FA]">
                              Tugas dibuat: {act.task.title}
                            </p>
                            <p className="text-[#777487] dark:text-[#A9A5C2] mt-0.5">
                              {act.task.priority} · {act.task.category}
                              {act.task.dueDate ? ` · Jatuh tempo ${act.task.dueDate}` : ' · Tanpa tenggat waktu'}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    if (act.type === 'schedule.proposed' && act.proposal) {
                      const matchingPending = pendingProposals.find(
                        (p) =>
                          p.title === act.proposal!.title && p.date === act.proposal!.date,
                      );
                      return (
                        <div
                          key={`${msg.id}-prop-${idx}`}
                          className="rounded-2xl bg-[#8FC5F7]/15 border border-[#8FC5F7]/45 p-3.5 space-y-2 text-xs"
                        >
                          <p className="font-bold text-[#302D42] dark:text-[#F4F2FA]">
                            Usulan Jadwal: {act.proposal.title}
                          </p>
                          <p className="font-mono-num text-[#777487] dark:text-[#A9A5C2]">
                            {act.proposal.date} · {act.proposal.startTime} - {act.proposal.endTime}
                          </p>
                          {act.proposal.conflictSummary && (
                            <p className="text-[#B95047] dark:text-[#FFA69E] flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              {act.proposal.conflictSummary}
                            </p>
                          )}
                          {matchingPending ? (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => confirmScheduleProposal(matchingPending.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8172E8] text-white font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Konfirmasi
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectScheduleProposal(matchingPending.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-[#777487]"
                              >
                                <X className="w-3.5 h-3.5" />
                                Tolak
                              </button>
                            </div>
                          ) : (
                            <p className="text-[#777487] dark:text-[#A9A5C2]">
                              Sudah diproses di Kalender.
                            </p>
                          )}
                        </div>
                      );
                    }
                    return null;
                  })}

                {!isUser && (
                  <div className="flex items-center gap-3 text-[11px] text-[#777487] dark:text-[#A9A5C2]">
                    <span>Provider: {msg.provider === 'deepseek' ? 'DeepSeek' : 'Gemini'}</span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerVoiceLine(
                          msg.voiceLine || msg.content.slice(0, 160),
                          msg.avatarMood || 'encouraging',
                        )
                      }
                      className="inline-flex items-center gap-1 text-[#8172E8] font-semibold hover:underline"
                    >
                      <Volume2 className="w-3 h-3" />
                      Putar Suara Anime
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-3 text-xs text-[#777487] dark:text-[#A9A5C2]">
            <CompanionAvatar mood="thinking" size="xs" animated />
            <span>AI Buddy sedang menyusun jawaban...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tulis pesan, tugas cepat, atau rencana jadwal..."
          aria-label="Pesan untuk AI Buddy"
          className="flex-1 px-4 py-3 rounded-2xl bg-white dark:bg-[#211F32] border border-[#EEEAF2] dark:border-[#33304A] text-sm text-[#302D42] dark:text-[#F4F2FA] focus:outline-none focus:ring-2 focus:ring-[#8172E8]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#8172E8] hover:bg-[#6E5EE0] disabled:opacity-50 text-white text-sm font-semibold transition-colors"
        >
          <Send className="w-4 h-4" />
          Kirim
        </button>
      </form>
    </div>
  );
};
