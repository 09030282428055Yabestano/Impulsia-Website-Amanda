import React, { useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { api } from '../services/api';
import type { UserProfile } from '../types/app';

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  contextLabel: string;
  user: UserProfile;
}

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  open,
  onClose,
  contextLabel,
  user,
}) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([
    {
      role: 'ai',
      text: `Halo ${user.name}! Saya Asisten Belajar IMPULSIA. Silakan tanyakan rumus, contoh soal, atau konsep Impuls, Momentum, dan Tumbukan.${
        user.learning_style ? ` Penjelasan saya telah disesuaikan untuk gaya belajar ${user.learning_style}.` : ''
      }`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await api.chatAi({
        message: trimmed,
        chapterContext: contextLabel,
        history: nextHistory,
      });
      setMessages((prev) => [...prev, { role: 'ai', text: res.reply }]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text:
            err instanceof Error
              ? `Kendala koneksi AI: ${err.message}`
              : 'Maaf, Asisten AI sedang tidak dapat dihubungi.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40">
      <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        <div className="px-5 py-4 bg-blue-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-sky-200" />
            <div>
              <h2 className="font-display text-base font-bold">Asisten Belajar AI IMPULSIA</h2>
              <p className="text-[11px] text-blue-100 truncate max-w-[260px]">Konteks: {contextLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup asisten AI"
            className="p-1.5 rounded-lg hover:bg-blue-600 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'ml-auto bg-blue-700 text-white'
                  : 'mr-auto bg-white border border-slate-200 text-slate-800'
              }`}
            >
              {m.text}
            </div>
          ))}
          {loading && (
            <div className="mr-auto bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-500">
              Menyusun penjelasan fisika...
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-200 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanyakan konsep momentum atau tumbukan..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Kirim pertanyaan"
            className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
