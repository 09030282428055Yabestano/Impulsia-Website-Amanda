import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Gamepad2, RotateCcw, XCircle } from 'lucide-react';
import { QUIZ_CHALLENGES } from '../data/curriculum';
import { api } from '../services/api';
import type { UserBundle } from '../types/app';

interface InteractiveGameQuizProps {
  bundle: UserBundle;
  onUpdated: (next: UserBundle) => void;
  onBack: () => void;
  onGoResults: () => void;
}

export const InteractiveGameQuiz: React.FC<InteractiveGameQuizProps> = ({
  bundle,
  onUpdated,
  onBack,
  onGoResults,
}) => {
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [sliderV2, setSliderV2] = useState<number>(0);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);

  const challenge = QUIZ_CHALLENGES[idx];

  const handleCheck = () => {
    if (checked) return;
    let ok = false;
    if (challenge.type === 'mcq') {
      if (selectedOpt === null) return;
      ok = selectedOpt === challenge.correctIndex;
    } else if (challenge.targetParams) {
      ok = Math.abs(sliderV2 - challenge.targetParams.correctV2) < 0.2;
    }
    setChecked(true);
    setIsCorrect(ok);
    if (ok) {
      setCorrectCount((c) => c + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = async () => {
    if (idx < QUIZ_CHALLENGES.length - 1) {
      setIdx((i) => i + 1);
      setSelectedOpt(null);
      setSliderV2(0);
      setChecked(false);
      setIsCorrect(false);
    } else {
      setFinished(true);
      const finalScore = Math.round((correctCount / QUIZ_CHALLENGES.length) * 100);
      setSaving(true);
      try {
        const updated = await api.saveGameScore({
          mode: 'Misi Impuls & Tumbukan',
          score: finalScore,
          correctCount,
          totalQuestions: QUIZ_CHALLENGES.length,
        });
        onUpdated(updated);
      } finally {
        setSaving(false);
      }
    }
  };

  const handleRestart = () => {
    setIdx(0);
    setSelectedOpt(null);
    setSliderV2(0);
    setChecked(false);
    setIsCorrect(false);
    setCorrectCount(0);
    setStreak(0);
    setFinished(false);
  };

  const bestScore = bundle.gameScores.reduce((max, g) => Math.max(max, g.score), 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700">Game &amp; Kuis Interaktif · Bab 1–4</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Misi Tantangan Impuls &amp; Tumbukan
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={onGoResults}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white"
          >
            Lihat Rekap Hasil
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Score Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Progres Tantangan</p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {finished ? QUIZ_CHALLENGES.length : idx + 1} / {QUIZ_CHALLENGES.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Runtutan Benar (Streak)</p>
          <p className="mt-1 font-mono text-xl font-bold text-blue-700 tabular-nums">{streak}×</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Skor Terbaik Anda</p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">{bestScore} / 100</p>
        </div>
      </div>

      {finished ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Misi Selesai</h2>
            <p className="mt-1 text-sm text-slate-600">
              Anda menjawab benar {correctCount} dari {QUIZ_CHALLENGES.length} tantangan fisika.
            </p>
            <p className="mt-4 font-mono text-4xl font-bold text-blue-700 tabular-nums">
              {Math.round((correctCount / QUIZ_CHALLENGES.length) * 100)} / 100
            </p>
            {saving && <p className="mt-2 text-xs text-slate-500">Menyimpan skor ke database...</p>}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700"
            >
              <RotateCcw className="w-4 h-4" />
              Mainkan Lagi
            </button>
            <button
              type="button"
              onClick={onGoResults}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
            >
              Buka Rekap Hasil Belajar
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
              <Gamepad2 className="w-4 h-4" />
              Bab {challenge.chapterId} · {challenge.type === 'mcq' ? 'Kuis Konseptual' : 'Misi Slider Simulasi'}
            </span>
            <span className="font-mono tabular-nums">
              Soal {idx + 1} dari {QUIZ_CHALLENGES.length}
            </span>
          </div>

          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
            {challenge.question}
          </h2>

          {challenge.type === 'mcq' && challenge.options ? (
            <div className="space-y-2.5">
              {challenge.options.map((opt, oIdx) => {
                const isSelected = selectedOpt === oIdx;
                const isAnswer = challenge.correctIndex === oIdx;
                let styleClass = 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-400';
                if (checked) {
                  if (isAnswer) styleClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                  else if (isSelected) styleClass = 'bg-red-50 border-red-400 text-red-900';
                } else if (isSelected) {
                  styleClass = 'bg-blue-50 border-blue-600 text-blue-950 font-semibold';
                }

                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelectedOpt(oIdx)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors text-sm flex items-center justify-between gap-3 ${styleClass}`}
                  >
                    <span>
                      {String.fromCharCode(65 + oIdx)}. {opt}
                    </span>
                    {checked && isAnswer && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                    {checked && isSelected && !isAnswer && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            challenge.targetParams && (
              <div className="p-5 rounded-xl bg-slate-900 text-white space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-slate-800">
                    <p className="text-xs text-slate-400">Momentum 1 (p₁)</p>
                    <p className="font-mono text-base font-bold text-sky-300 tabular-nums">
                      +{(challenge.targetParams.m1 * challenge.targetParams.v1).toFixed(1)} kg·m/s
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-800">
                    <p className="text-xs text-slate-400">Momentum 2 (p₂)</p>
                    <p className="font-mono text-base font-bold text-sky-300 tabular-nums">
                      {(challenge.targetParams.m2 * sliderV2).toFixed(1)} kg·m/s
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-blue-800">
                    <p className="text-xs text-blue-200">Total Σp Saat Ini</p>
                    <p className="font-mono text-base font-bold text-white tabular-nums">
                      {(
                        challenge.targetParams.m1 * challenge.targetParams.v1 +
                        challenge.targetParams.m2 * sliderV2
                      ).toFixed(1)}{' '}
                      kg·m/s
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-200 mb-2">
                    <span>Atur Kecepatan Benda 2 (v₂)</span>
                    <span className="font-mono text-sky-300 tabular-nums">{sliderV2.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    disabled={checked}
                    min={challenge.targetParams.minV2}
                    max={challenge.targetParams.maxV2}
                    step={0.5}
                    value={sliderV2}
                    onChange={(e) => setSliderV2(Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>
            )
          )}

          {checked && (
            <div
              className={`p-4 rounded-xl border text-sm ${
                isCorrect
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <p className="font-semibold">
                {isCorrect ? 'Tepat Sekali!' : 'Belum Tepat — Pembahasan:'}
              </p>
              <p className="mt-1 text-xs leading-relaxed">{challenge.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            {!checked ? (
              <button
                type="button"
                onClick={handleCheck}
                disabled={challenge.type === 'mcq' && selectedOpt === null}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold"
              >
                Periksa Jawaban
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                {idx < QUIZ_CHALLENGES.length - 1 ? 'Tantangan Berikutnya' : 'Selesaikan Misi'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
