import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { INTEREST_OPTIONS, VARK_QUESTIONS, type LearningStyle } from '../data/curriculum';
import { api } from '../services/api';
import type { UserBundle } from '../types/app';

interface LearningStyleSurveyProps {
  bundle: UserBundle;
  onUpdated: (next: UserBundle) => void;
  onBack: () => void;
  onNextChapter1: () => void;
}

export const LearningStyleSurvey: React.FC<LearningStyleSurveyProps> = ({
  bundle,
  onUpdated,
  onBack,
  onNextChapter1,
}) => {
  const [answers, setAnswers] = useState<Record<string, LearningStyle>>(() => {
    try {
      const parsed = bundle.user.questionnaire_json ? JSON.parse(bundle.user.questionnaire_json) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });
  const [interest, setInterest] = useState<string>(bundle.user.interest_topic || INTEREST_OPTIONS[0].id);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const computeDominantStyle = (): LearningStyle => {
    const counts: Record<LearningStyle, number> = { Visual: 0, Auditori: 0, Kinestetik: 0 };
    Object.values(answers).forEach((s) => {
      if (counts[s] !== undefined) counts[s] += 1;
    });
    const sorted = (Object.entries(counts) as [LearningStyle, number][]).sort((a, b) => b[1] - a[1]);
    return sorted[0][1] > 0 ? sorted[0][0] : 'Visual';
  };

  const allAnswered = VARK_QUESTIONS.every((q) => Boolean(answers[q.id]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAnswered) {
      setError('Mohon jawab seluruh 3 pertanyaan gaya belajar terlebih dahulu.');
      return;
    }
    setError(null);
    setSavedMessage(null);
    setSaving(true);
    try {
      const style = computeDominantStyle();
      const updated = await api.saveQuestionnaire({
        learningStyle: style,
        interestTopic: interest,
        answers,
      });
      onUpdated(updated);
      setSavedMessage(
        `Profil adaptif tersimpan! Gaya belajar dominan Anda: ${style} dengan minat konteks ${interest}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kuisioner.');
    } finally {
      setSaving(false);
    }
  };

  const currentStyle = bundle.user.learning_style;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700">Personalisasi Pembelajaran Adaptif</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Kuisioner Gaya Belajar &amp; Peminatan
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Hasil kuisioner digunakan Asisten AI dan Ruang Belajar untuk menyesuaikan rekomendasi modul, video, serta contoh aplikasi fisika.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={onNextChapter1}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white whitespace-nowrap shrink-0"
          >
            Selanjutnya: Bab 1
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {currentStyle && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Profil Aktif Anda: Gaya Belajar {currentStyle} · Minat {bundle.user.interest_topic}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {currentStyle === 'Visual' &&
                  'Rekomendasi Adaptif: Fokuskan pada Peta Konsep, diagram vektor pada modul, dan grafik F–t pada simulasi.'}
                {currentStyle === 'Auditori' &&
                  'Rekomendasi Adaptif: Putar Video Penjelasan dengan narasi suara dan gunakan Forum Diskusi serta AI Tutor.'}
                {currentStyle === 'Kinestetik' &&
                  'Rekomendasi Adaptif: Eksplorasi langsung slider massa & elastisitas pada Lab PhET dan Game Tantangan Tumbukan.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNextChapter1}
            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Mulai Belajar Bab 1
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Bagian A · Identifikasi Gaya Belajar (VARK)
          </h2>
          {VARK_QUESTIONS.map((q, index) => (
            <div key={q.id} className="pt-4 first:pt-0 border-t first:border-t-0 border-slate-100">
              <p className="text-sm font-semibold text-slate-900 mb-3">
                {index + 1}. {q.question}
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.style;
                  return (
                    <button
                      key={opt.style}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.style }))}
                      className={`text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-blue-50 border-blue-600 text-blue-950'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="text-sm">{opt.label}</span>
                      <span className="text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
                        {opt.style}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center gap-2 text-blue-700 mb-1">
            <Compass className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Bagian B · Peminatan Konteks Aplikasi Fisika
            </h2>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Pilih bidang yang paling menarik minat Anda untuk konteks soal dan analogi Asisten AI.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INTEREST_OPTIONS.map((opt) => {
              const selected = interest === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInterest(opt.id)}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    selected
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <p className="text-sm font-bold">{opt.label}</p>
                  <p className={`mt-1 text-xs leading-relaxed ${selected ? 'text-blue-100' : 'text-slate-600'}`}>
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
            {error}
          </div>
        )}
        {savedMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {saving ? 'Menyimpan...' : 'Simpan Profil Gaya Belajar'}
            </button>
            <button
              type="button"
              onClick={onNextChapter1}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              Lanjut ke Bab 1
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
