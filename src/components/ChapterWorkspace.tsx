import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Lightbulb,
  MessageSquarePlus,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CHAPTERS } from '../data/curriculum';
import { api } from '../services/api';
import type { EssaySubmission, UserBundle } from '../types/app';
import { AnimatedVideoPlayer } from './AnimatedVideoPlayer';
import { ConceptAnimationCard } from './ConceptAnimationCard';
import { PhysicsLabSimulation } from './PhysicsLabSimulation';

type StageKey = 'pretest' | 'video' | 'module' | 'simulation' | 'posttest';

const STAGES: { key: StageKey; label: string }[] = [
  { key: 'pretest', label: '1. Pretest Esai (AI)' },
  { key: 'video', label: '2. Video Penjelasan' },
  { key: 'module', label: '3. Modul Materi' },
  { key: 'simulation', label: '4. Simulasi PhET' },
  { key: 'posttest', label: '5. Posttest Esai (AI)' },
];

interface ChapterWorkspaceProps {
  chapterId: number;
  bundle: UserBundle;
  onUpdated: (next: UserBundle) => void;
  onSelectChapter: (chapterId: number) => void;
  onFinishAllChapters: () => void;
  onOpenAiTutor: (contextText: string) => void;
}

export const ChapterWorkspace: React.FC<ChapterWorkspaceProps> = ({
  chapterId,
  bundle,
  onUpdated,
  onSelectChapter,
  onFinishAllChapters,
  onOpenAiTutor,
}) => {
  const chapter = CHAPTERS.find((c) => c.id === chapterId) ?? CHAPTERS[0];
  const [stage, setStage] = useState<StageKey>('pretest');
  const [subModuleIndex, setSubModuleIndex] = useState(0);

  // Essay answers state
  const [preAnswers, setPreAnswers] = useState<Record<string, string>>({});
  const [postAnswers, setPostAnswers] = useState<Record<string, string>>({});
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  // Chapter feedback state
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [fbSaved, setFbSaved] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);

  // Reset stage & sub-module ONLY when switching chapter
  useEffect(() => {
    setStage('pretest');
    setSubModuleIndex(0);
    setGradeError(null);
    setFbSaved(false);
    setFbError(null);
    setFbComment('');
  }, [chapter.id]);

  // Sync saved essay drafts without resetting current stage
  useEffect(() => {
    const existingPre = bundle.essays.find((e) => e.chapter_id === chapter.id && e.phase === 'pretest');
    if (existingPre) {
      const preMap: Record<string, string> = {};
      existingPre.answers.forEach((a) => {
        preMap[a.questionId] = a.answer;
      });
      setPreAnswers(preMap);
    } else {
      setPreAnswers({});
    }

    const existingPost = bundle.essays.find((e) => e.chapter_id === chapter.id && e.phase === 'posttest');
    if (existingPost) {
      const postMap: Record<string, string> = {};
      existingPost.answers.forEach((a) => {
        postMap[a.questionId] = a.answer;
      });
      setPostAnswers(postMap);
    } else {
      setPostAnswers({});
    }
  }, [chapter.id, bundle.essays]);

  const pretestSubmission: EssaySubmission | undefined = bundle.essays.find(
    (e) => e.chapter_id === chapter.id && e.phase === 'pretest'
  );
  const posttestSubmission: EssaySubmission | undefined = bundle.essays.find(
    (e) => e.chapter_id === chapter.id && e.phase === 'posttest'
  );
  const progressRow = bundle.progress.find((p) => p.chapter_id === chapter.id);

  const stageIndex = STAGES.findIndex((s) => s.key === stage);

  const handlePrevStage = () => {
    if (stage === 'module' && subModuleIndex > 0) {
      setSubModuleIndex((i) => i - 1);
      return;
    }
    if (stageIndex > 0) {
      const prevStage = STAGES[stageIndex - 1].key;
      setStage(prevStage);
      if (prevStage === 'module') {
        setSubModuleIndex(chapter.subModules.length - 1);
      }
    } else if (chapter.id > 1) {
      onSelectChapter(chapter.id - 1);
    }
  };

  const handleNextStage = async () => {
    if (stage === 'video' && !progressRow?.video_watched) {
      api.updateProgress({ chapterId: chapter.id, videoWatched: true }).then(onUpdated).catch(() => {});
    }
    if (stage === 'module') {
      if (subModuleIndex < chapter.subModules.length - 1) {
        setSubModuleIndex((i) => i + 1);
        return;
      }
      if (!progressRow?.module_completed) {
        api.updateProgress({ chapterId: chapter.id, moduleCompleted: true }).then(onUpdated).catch(() => {});
      }
    }
    if (stage === 'simulation' && !progressRow?.simulation_completed) {
      api.updateProgress({ chapterId: chapter.id, simulationCompleted: true }).then(onUpdated).catch(() => {});
    }

    if (stageIndex < STAGES.length - 1) {
      const nextStage = STAGES[stageIndex + 1].key;
      setStage(nextStage);
      if (nextStage === 'module') {
        setSubModuleIndex(0);
      }
    } else if (chapter.id < 4) {
      onSelectChapter(chapter.id + 1);
    } else {
      onFinishAllChapters();
    }
  };

  const handleSubmitEssay = async (phase: 'pretest' | 'posttest') => {
    const questions = phase === 'pretest' ? chapter.pretestQuestions : chapter.posttestQuestions;
    const answerMap = phase === 'pretest' ? preAnswers : postAnswers;

    const items = questions.map((q) => ({
      questionId: q.id,
      question: q.prompt,
      rubric: q.rubric,
      answer: answerMap[q.id] || '',
    }));

    setGrading(true);
    setGradeError(null);
    try {
      const res = await api.gradeEssay({
        chapterId: chapter.id,
        phase,
        items,
      });
      onUpdated({
        user: res.user,
        essays: res.essays,
        progress: res.progress,
        gameScores: res.gameScores,
      });
    } catch (err: unknown) {
      setGradeError(err instanceof Error ? err.message : 'Gagal menilai esai dengan Asisten AI.');
    } finally {
      setGrading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbError(null);
    setFbSaved(false);
    if (fbComment.trim().length < 3) {
      setFbError('Mohon tuliskan umpan balik minimal 3 karakter.');
      return;
    }
    try {
      await api.submitFeedback({
        chapterId: chapter.id,
        rating: fbRating,
        comment: fbComment,
      });
      setFbSaved(true);
      setFbComment('');
    } catch (err: unknown) {
      setFbError(err instanceof Error ? err.message : 'Gagal menyimpan umpan balik.');
    }
  };

  const activeSubModule = chapter.subModules[subModuleIndex] ?? chapter.subModules[0];
  const adaptiveTip =
    bundle.user.learning_style === 'Visual'
      ? 'Mode Adaptif Visual: Perhatikan arah panah vektor dan ilustrasi diagram pada modul ini.'
      : bundle.user.learning_style === 'Auditori'
      ? 'Mode Adaptif Auditori: Putar narasi suara pada video dan diskusikan konsep dengan Asisten AI.'
      : bundle.user.learning_style === 'Kinestetik'
      ? 'Mode Adaptif Kinestetik: Segera uji nilai massa dan kecepatan pada tab Simulasi PhET setelah membaca rumus.'
      : 'Lengkapi kuisioner gaya belajar untuk mengaktifkan rekomendasi adaptif.';

  return (
    <div className="space-y-6">
      {/* Chapter Switcher + Title Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChapter(ch.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  ch.id === chapter.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {ch.code}: {ch.title.split('&')[0].trim()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenAiTutor(`${chapter.code} - ${chapter.title} (Tahap: ${stage})`)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Tanya Asisten AI
          </button>
        </div>

        <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">
              {chapter.code} · {chapter.estimatedMinutes} menit · {adaptiveTip}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {chapter.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{chapter.objective}</p>
          </div>
        </div>

        {/* 5-Stage Learning Path Stepper */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-2">
          {STAGES.map((st) => {
            const active = st.key === stage;
            const done =
              (st.key === 'pretest' && Boolean(pretestSubmission)) ||
              (st.key === 'video' && Boolean(progressRow?.video_watched)) ||
              (st.key === 'module' && Boolean(progressRow?.module_completed)) ||
              (st.key === 'simulation' && Boolean(progressRow?.simulation_completed)) ||
              (st.key === 'posttest' && Boolean(posttestSubmission));

            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setStage(st.key)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-blue-700 text-white border-blue-700'
                    : done
                    ? 'bg-blue-50/70 text-blue-900 border-blue-200 hover:border-blue-400'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{st.label}</span>
                  {done && !active && <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Content */}
      {stage === 'pretest' || stage === 'posttest' ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-blue-700">
                <ClipboardCheck className="w-5 h-5" />
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {stage === 'pretest' ? `Pretest Esai ${chapter.code}` : `Posttest Esai ${chapter.code}`}
                </h2>
              </div>
              <p className="text-sm text-slate-600 mt-1">
                {stage === 'pretest'
                  ? 'Jawablah pertanyaan awal berikut sesuai pemahaman Anda. Asisten AI akan menilai dan memberikan umpan balik personal.'
                  : 'Evaluasi akhir bab dalam bentuk esai. Asisten AI akan menilai ketepatan konsep serta membandingkan kemajuan Anda.'}
              </p>
            </div>

            {(stage === 'pretest' ? pretestSubmission : posttestSubmission) && (
              <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-right shrink-0">
                <p className="text-xs text-blue-700 font-medium">Nilai Esai AI</p>
                <p className="font-mono text-2xl font-bold text-blue-900 tabular-nums">
                  {(stage === 'pretest' ? pretestSubmission : posttestSubmission)!.total_score} / 100
                </p>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {(stage === 'pretest' ? chapter.pretestQuestions : chapter.posttestQuestions).map((q, idx) => {
              const map = stage === 'pretest' ? preAnswers : postAnswers;
              const setMap = stage === 'pretest' ? setPreAnswers : setPostAnswers;
              const sub = stage === 'pretest' ? pretestSubmission : posttestSubmission;
              const gradedItem = sub?.answers.find((a) => a.questionId === q.id);

              return (
                <div key={q.id} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                      Soal {idx + 1}. {q.prompt}
                    </p>
                    {gradedItem && (
                      <span className="font-mono text-sm font-bold text-blue-700 tabular-nums whitespace-nowrap shrink-0">
                        Skor: {gradedItem.score}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    Petunjuk: {q.hint}
                  </p>
                  <textarea
                    rows={4}
                    value={map[q.id] || ''}
                    onChange={(e) => setMap((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Tuliskan penjelasan dan langkah perhitungan Anda secara lengkap..."
                    className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />

                  {gradedItem && (
                    <div className="p-4 rounded-xl bg-white border border-blue-200 space-y-2 text-xs">
                      <p className="font-semibold text-blue-900">Umpan Balik Asisten AI:</p>
                      <p className="text-slate-700 leading-relaxed">{gradedItem.feedback}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div>
                          <span className="font-semibold text-emerald-700">Kelebihan:</span>{' '}
                          <span className="text-slate-600">{gradedItem.strength}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-amber-700">Perlu Diperkuat:</span>{' '}
                          <span className="text-slate-600">{gradedItem.improvement}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {gradeError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {gradeError}
            </div>
          )}

          {(stage === 'pretest' ? pretestSubmission : posttestSubmission) && (
            <div className="p-5 rounded-xl bg-blue-950 text-white space-y-1.5">
              <p className="text-xs font-medium text-sky-300">Ringkasan Evaluasi AI ({stage.toUpperCase()})</p>
              <p className="text-sm text-slate-100 leading-relaxed">
                {(stage === 'pretest' ? pretestSubmission : posttestSubmission)!.overall_feedback}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleSubmitEssay(stage)}
              disabled={grading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {grading
                ? 'Asisten AI Sedang Menilai...'
                : (stage === 'pretest' ? pretestSubmission : posttestSubmission)
                ? 'Kirim Ulang & Nilai dengan AI'
                : 'Kirim Jawaban untuk Dinilai AI'}
            </button>
          </div>
        </div>
      ) : stage === 'video' ? (
        <div className="space-y-4">
          <AnimatedVideoPlayer
            title={chapter.videoTitle}
            scenes={chapter.videoScenes}
            onWatchedComplete={() => {
              api.updateProgress({ chapterId: chapter.id, videoWatched: true }).then(onUpdated).catch(() => {});
            }}
          />
        </div>
      ) : stage === 'module' ? (
        <div className="space-y-6">
          {/* Sub-module Pagination Tabs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-blue-700">
                <BookOpen className="w-5 h-5" />
                <h2 className="font-display text-xl font-bold text-slate-900">{activeSubModule.title}</h2>
              </div>
              <div className="flex items-center gap-1.5">
                {chapter.subModules.map((sm, idx) => (
                  <button
                    key={sm.id}
                    type="button"
                    onClick={() => setSubModuleIndex(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      idx === subModuleIndex
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Sub-materi {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <motion.div
              key={activeSubModule.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-7 space-y-5">
                <p className="text-sm text-slate-700 leading-relaxed">{activeSubModule.summary}</p>

                <div className="p-5 rounded-xl bg-blue-50 border border-blue-200">
                  <p className="text-xs font-semibold text-blue-700">Persamaan Kunci</p>
                  <p className="mt-1 font-mono text-xl font-bold text-blue-950">{activeSubModule.keyFormula}</p>
                  <p className="mt-1.5 text-xs text-slate-600">{activeSubModule.formulaNote}</p>
                </div>

                {activeSubModule.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-2">
                    <h3 className="font-display text-base font-bold text-slate-900">{sec.heading}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{sec.content}</p>
                    {sec.highlight && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800">
                        Catatan Penting: {sec.highlight}
                      </div>
                    )}
                  </div>
                ))}

                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={chapter.visualImage}
                    alt={`Ilustrasi konsep ${chapter.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <ConceptAnimationCard chapterId={chapter.id} subModuleId={activeSubModule.id} />

                <div className="p-5 rounded-xl bg-slate-900 text-white space-y-3">
                  <p className="text-xs font-medium text-sky-300">Contoh Soal Terbimbing</p>
                  <p className="text-sm text-slate-100 leading-relaxed">{activeSubModule.workedExample.problem}</p>
                  <div className="pt-2 border-t border-white/15 space-y-1.5 text-xs">
                    <p className="font-semibold text-slate-300">Diketahui:</p>
                    {activeSubModule.workedExample.known.map((k, i) => (
                      <p key={i} className="font-mono text-sky-200">
                        {k}
                      </p>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-white/15 space-y-1 text-xs">
                    <p className="font-semibold text-slate-300">Penyelesaian:</p>
                    {activeSubModule.workedExample.steps.map((st, i) => (
                      <p key={i} className="text-slate-200">
                        {i + 1}. {st}
                      </p>
                    ))}
                  </div>
                  <div className="p-3 rounded-lg bg-blue-700 text-xs font-semibold text-white">
                    Hasil Akhir: {activeSubModule.workedExample.answer}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Chapter Feedback Box */}
          <form onSubmit={handleSubmitFeedback} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-blue-700">
              <MessageSquarePlus className="w-5 h-5" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Umpan Balik &amp; Refleksi Pembelajaran {chapter.code}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="text-xs font-semibold text-slate-600">Tingkat Pemahaman Anda (1–5):</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFbRating(n)}
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-colors ${
                      fbRating === n ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={fbComment}
                onChange={(e) => {
                  setFbComment(e.target.value);
                  setFbSaved(false);
                  setFbError(null);
                }}
                placeholder="Tuliskan bagian yang paling jelas atau yang masih membingungkan untuk guru..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Kirim Umpan Balik
              </button>
            </div>
            {fbError && (
              <p className="text-xs font-medium text-red-700">{fbError}</p>
            )}
            {fbSaved && (
              <p className="text-xs font-medium text-emerald-700">
                Umpan balik tersimpan dan dapat dibaca oleh Dosen/Guru Anda.
              </p>
            )}
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <PhysicsLabSimulation
            initialPreset={chapter.simPreset}
            onExperimentRecorded={() => {
              api
                .updateProgress({ chapterId: chapter.id, simulationCompleted: true })
                .then(onUpdated)
                .catch(() => {});
            }}
          />
        </div>
      )}

      {/* Persistent Bottom Next & Back Navigation */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={handlePrevStage}
          disabled={chapter.id === 1 && stage === 'pretest'}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-sm font-semibold text-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Sebelumnya (Back)
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          {stage === 'video' && <PlayCircle className="w-4 h-4 text-blue-700" />}
          {stage === 'simulation' && <FlaskConical className="w-4 h-4 text-blue-700" />}
          <span>
            {chapter.code} · Langkah {stageIndex + 1} dari {STAGES.length}
            {stage === 'module' ? ` (Sub-materi ${subModuleIndex + 1}/${chapter.subModules.length})` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextStage}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
        >
          <span>
            {stage === 'posttest'
              ? chapter.id < 4
                ? `Lanjut ke Bab ${chapter.id + 1}`
                : 'Lihat Hasil Belajar Bab 1–4'
              : 'Selanjutnya (Next)'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
