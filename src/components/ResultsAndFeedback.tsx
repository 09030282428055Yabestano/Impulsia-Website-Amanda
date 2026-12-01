import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Sparkles, TrendingUp, AlertCircle } from 'lucide-react';
import { CHAPTERS } from '../data/curriculum';
import { api } from '../services/api';
import type { FeedbackEntry, UserBundle } from '../types/app';

interface ResultsAndFeedbackProps {
  bundle: UserBundle;
  onBack: () => void;
  onSelectChapter: (chapterId: number) => void;
}

export const ResultsAndFeedback: React.FC<ResultsAndFeedbackProps> = ({
  bundle,
  onBack,
  onSelectChapter,
}) => {
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);

  useEffect(() => {
    api
      .getFeedback()
      .then((res) => setFeedbackList(res.entries))
      .catch(() => {});
  }, []);

  const chapterRows = CHAPTERS.map((ch) => {
    const pre = bundle.essays.find((e) => e.chapter_id === ch.id && e.phase === 'pretest');
    const post = bundle.essays.find((e) => e.chapter_id === ch.id && e.phase === 'posttest');
    const prog = bundle.progress.find((p) => p.chapter_id === ch.id);
    const delta = pre && post ? post.total_score - pre.total_score : null;
    const status =
      post === undefined
        ? 'Belum Posttest'
        : post.total_score >= 90
        ? 'Sangat Berkembang'
        : post.total_score >= 75
        ? 'Tuntas (KKTP)'
        : post.total_score >= 60
        ? 'Mulai Berkembang'
        : 'Perlu Pendampingan';

    return {
      chapter: ch,
      preScore: pre?.total_score ?? null,
      postScore: post?.total_score ?? null,
      delta,
      status,
      videoDone: Boolean(prog?.video_watched),
      moduleDone: Boolean(prog?.module_completed),
      simDone: Boolean(prog?.simulation_completed),
    };
  });

  const posttestScores = chapterRows.map((r) => r.postScore).filter((s): s is number => s !== null);
  const avgPosttest =
    posttestScores.length > 0
      ? Math.round(posttestScores.reduce((a, b) => a + b, 0) / posttestScores.length)
      : 0;
  const bestGame = bundle.gameScores.reduce((max, g) => Math.max(max, g.score), 0);

  // Combined composite mastery (75% posttest average across completed chapters, 25% game score)
  const compositeScore =
    posttestScores.length > 0 || bundle.gameScores.length > 0
      ? Math.round(avgPosttest * 0.75 + bestGame * 0.25)
      : 0;

  const handleGenerateAiFeedback = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await api.getOverallAiFeedback();
      setAiSummary(res.summary);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Gagal membuat evaluasi AI.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700">Laporan Evaluasi Terpadu · Bab 1–4</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Hasil Tes &amp; Rekap Belajar IMPULSIA
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Dashboard
        </button>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Nilai Akhir Gabungan</p>
          <p className="mt-1.5 font-mono text-3xl font-bold text-blue-700 tabular-nums">{compositeScore} / 100</p>
          <p className="mt-1 text-xs text-slate-600">75% Posttest + 25% Kuis Interaktif</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Rata-rata Posttest Bab 1–4</p>
          <p className="mt-1.5 font-mono text-3xl font-bold text-slate-900 tabular-nums">{avgPosttest}</p>
          <p className="mt-1 text-xs text-slate-600">{posttestScores.length} dari 4 bab selesai</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Skor Terbaik Game Kuis</p>
          <p className="mt-1.5 font-mono text-3xl font-bold text-slate-900 tabular-nums">{bestGame}</p>
          <p className="mt-1 text-xs text-slate-600">{bundle.gameScores.length} kali percobaan</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Profil Gaya Belajar</p>
          <p className="mt-1.5 font-display text-xl font-bold text-slate-900">
            {bundle.user.learning_style || 'Belum Diisi'}
          </p>
          <p className="mt-1 text-xs text-slate-600">{bundle.user.interest_topic || 'Umum'}</p>
        </div>
      </div>

      {/* Bab 1-4 Detailed Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-center gap-2 text-blue-700 mb-4">
          <TrendingUp className="w-5 h-5" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Rekapitulasi Pretest, Posttest, &amp; Aktivitas Per Bab
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4">Materi Bab</th>
                <th className="py-3 px-4">Pretest AI</th>
                <th className="py-3 px-4">Posttest AI</th>
                <th className="py-3 px-4">Peningkatan</th>
                <th className="py-3 px-4">Aktivitas</th>
                <th className="py-3 px-4">Status KKTP</th>
                <th className="py-3 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {chapterRows.map((row) => (
                <tr key={row.chapter.id} className="hover:bg-slate-50/70">
                  <td className="py-4 pr-4">
                    <p className="font-semibold text-slate-900">
                      {row.chapter.code}: {row.chapter.title}
                    </p>
                  </td>
                  <td className="py-4 px-4 font-mono tabular-nums text-slate-700">
                    {row.preScore !== null ? row.preScore : '—'}
                  </td>
                  <td className="py-4 px-4 font-mono font-semibold tabular-nums text-slate-900">
                    {row.postScore !== null ? row.postScore : '—'}
                  </td>
                  <td className="py-4 px-4 font-mono tabular-nums">
                    {row.delta !== null ? (
                      <span className={row.delta >= 0 ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                        {row.delta >= 0 ? `+${row.delta}` : row.delta}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {[
                      row.videoDone ? 'Video' : null,
                      row.moduleDone ? 'Modul' : null,
                      row.simDone ? 'Simulasi' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Belum dimulai'}
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      {row.postScore !== null && row.postScore >= 75 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                      )}
                      {row.status}
                    </span>
                  </td>
                  <td className="py-4 pl-4 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectChapter(row.chapter.id)}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Buka Bab
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI Holistic Learning Feedback */}
      <section className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-sky-300" />
            <div>
              <h2 className="font-display text-lg font-bold">Umpan Balik Belajar Adaptif (Asisten AI)</h2>
              <p className="text-xs text-slate-300">
                Analisis menyeluruh perkembangan Anda dari Bab 1 hingga Bab 4 beserta rekomendasi fokus belajar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleGenerateAiFeedback}
            disabled={loadingAi}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            {loadingAi ? 'Menganalisis Hasil...' : 'Buat Evaluasi AI Menyeluruh'}
          </button>
        </div>

        {aiError && (
          <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-400/30 text-xs text-red-200">
            {aiError}
          </div>
        )}

        {aiSummary && (
          <div className="p-5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-slate-100 leading-relaxed whitespace-pre-line">
            {aiSummary}
          </div>
        )}
      </section>

      {/* Student Feedback & Teacher Replies */}
      {feedbackList.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Riwayat Umpan Balik &amp; Tanggapan Guru
          </h2>
          <div className="space-y-3">
            {feedbackList.map((fb) => (
              <div key={fb.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-blue-700">
                    Bab {fb.chapter_id} · Skala Pemahaman {fb.rating}/5
                  </span>
                  <span>{new Date(fb.created_at).toLocaleDateString('id-ID')}</span>
                </div>
                <p className="text-sm text-slate-800">{fb.comment}</p>
                {fb.teacher_reply && (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-950">
                    <span className="font-semibold">Tanggapan Dosen/Guru:</span> {fb.teacher_reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
