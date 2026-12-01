import React, { useState } from 'react';
import {
  ArrowRight,
  Atom,
  BarChart3,
  BookOpen,
  Compass,
  FlaskConical,
  Gamepad2,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video,
} from 'lucide-react';
import { CHAPTERS } from './data/curriculum';
import { api, setAuthToken } from './services/api';
import type { AppView, UserBundle } from './types/app';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { AuthScreen } from './components/AuthScreen';
import { ChapterWorkspace } from './components/ChapterWorkspace';
import { CurriculumAndConceptMap } from './components/CurriculumAndConceptMap';
import { DiscussionAndZoom } from './components/DiscussionAndZoom';
import { InteractiveGameQuiz } from './components/InteractiveGameQuiz';
import { LearningStyleSurvey } from './components/LearningStyleSurvey';
import { PhysicsLabSimulation } from './components/PhysicsLabSimulation';
import { ResultsAndFeedback } from './components/ResultsAndFeedback';
import { TeacherManagement } from './components/TeacherManagement';

export default function App() {
  const [bundle, setBundle] = useState<UserBundle | null>(null);
  const [view, setView] = useState<AppView>('dashboard');
  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiContext, setAiContext] = useState('Dashboard Utama IMPULSIA');

  const handleAuthenticated = (nextBundle: UserBundle) => {
    setBundle(nextBundle);
    setView('dashboard');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setBundle(null);
    setAiOpen(false);
  };

  const openChapter = (cid: number) => {
    setActiveChapterId(cid);
    setView('chapter');
  };

  const openAiWithContext = (ctx: string) => {
    setAiContext(ctx);
    setAiOpen(true);
  };

  if (!bundle) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const user = bundle.user;
  const completedPosttests = bundle.essays.filter((e) => e.phase === 'posttest').length;
  const bestGameScore = bundle.gameScores.reduce((max, g) => Math.max(max, g.score), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <Atom className="w-5 h-5 text-blue-700" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">IMPULSIA</span>
          </button>

          {/* Zone 2: 4–5 Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className={`hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 ${
                view === 'dashboard' ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setView('curriculum')}
              className={`hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 ${
                view === 'curriculum' ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              Peta Konsep
            </button>
            <button
              type="button"
              onClick={() => openChapter(activeChapterId)}
              className={`hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 ${
                view === 'chapter' ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              Ruang Belajar
            </button>
            <button
              type="button"
              onClick={() => setView('simulation')}
              className={`hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 ${
                view === 'simulation' ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              Simulasi PhET
            </button>
            <button
              type="button"
              onClick={() => setView('results')}
              className={`hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 ${
                view === 'results' ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              Hasil Belajar
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => openAiWithContext(`Halaman ${view}`)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Asisten AI
            </button>
          </div>
        </div>
      </header>

      {/* Sub-toolbar for secondary workspaces & user session */}
      <div className="bg-slate-100/80 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setView('questionnaire')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                view === 'questionnaire' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kuisioner Gaya Belajar
            </button>
            <button
              type="button"
              onClick={() => setView('game')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                view === 'game' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Game Kuis Interaktif
            </button>
            <button
              type="button"
              onClick={() => setView('discussion')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                view === 'discussion' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kelas Diskusi
            </button>
            <button
              type="button"
              onClick={() => setView('zoom')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                view === 'zoom' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kelas Zoom
            </button>
            {user.role === 'teacher' && (
              <button
                type="button"
                onClick={() => setView('teacher')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                  view === 'teacher'
                    ? 'bg-blue-700 text-white'
                    : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                }`}
              >
                Panel Dosen / Guru
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-slate-600">
            <span>
              <strong className="text-slate-900">{user.name}</strong> ·{' '}
              {user.role === 'teacher' ? 'Dosen/Guru' : user.class_name}
              {user.learning_style ? ` · ${user.learning_style}` : ''}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-red-700 hover:text-red-800 font-semibold whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'dashboard' && (
          <div className="space-y-8">
            {/* Hero Workspace Banner */}
            <section className="bg-slate-900 text-white rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-slate-800">
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
                <div>
                  <p className="text-xs font-medium text-sky-300">
                    IMPULSIA · Impulse and Momentum Learning
                  </p>
                  <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold leading-tight text-balance">
                    Selamat Datang, {user.name}
                  </h1>
                  <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-xl">
                    {user.role === 'teacher'
                      ? 'Pantau perkembangan pretest–posttest mahasiswa/siswa di Bab 1–4, kelola jadwal kelas Zoom, tanggapi diskusi, serta reset kata sandi atau hapus akun peserta tidak berkepentingan.'
                      : user.learning_style
                      ? `Jalur belajar Anda disesuaikan untuk gaya ${user.learning_style} dengan peminatan ${user.interest_topic}. Lanjutkan materi dari pretest esai AI hingga simulasi PhET.`
                      : 'Mulailah dengan meninjau Capaian Pembelajaran & Peta Konsep, lalu isi Kuisioner Gaya Belajar agar Asisten AI dapat menyesuaikan materi Bab 1–4 untuk Anda.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openChapter(1)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
                  >
                    Masuk Ruang Belajar Bab 1
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {user.role === 'student' && !user.learning_style && (
                    <button
                      type="button"
                      onClick={() => setView('questionnaire')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors"
                    >
                      Isi Kuisioner Gaya Belajar
                    </button>
                  )}
                  {user.role === 'teacher' && (
                    <button
                      type="button"
                      onClick={() => setView('teacher')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-blue-700" />
                      Buka Manajemen Siswa
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[240px]">
                <img
                  src="/src/assets/images/hero_physics_collision_1796134074041.jpg"
                  alt="Simulasi Momentum dan Tumbukan IMPULSIA"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/20 to-transparent hidden lg:block" />
              </div>
            </section>

            {/* Full-width 4-KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Ketuntasan Posttest Bab</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {completedPosttests} / 4 Bab
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Gaya Belajar Adaptif</p>
                <p className="mt-1.5 font-display text-xl font-bold text-blue-700">
                  {user.learning_style || 'Belum Diisi'}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Skor Terbaik Game Kuis</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">{bestGameScore} / 100</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Batas Minimal KKTP</p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">75 Poin</p>
              </div>
            </section>

            {/* Ruang Belajar Bab 1 - 4 */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Ruang Belajar Terstruktur (Bab 1 – Bab 4)
                  </h2>
                  <p className="text-sm text-slate-600">
                    Setiap bab memuat Pretest Esai AI, Video Penjelasan, Modul Sub-materi, Simulasi PhET, dan Posttest Esai AI.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('curriculum')}
                  className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap self-start sm:self-auto"
                >
                  Lihat CP, KKTP, &amp; Peta Konsep →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {CHAPTERS.map((ch) => {
                  const pre = bundle.essays.find((e) => e.chapter_id === ch.id && e.phase === 'pretest');
                  const post = bundle.essays.find((e) => e.chapter_id === ch.id && e.phase === 'posttest');
                  return (
                    <div
                      key={ch.id}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-blue-400 transition-colors"
                    >
                      <div>
                        <img
                          src={ch.visualImage}
                          alt={ch.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-cover bg-slate-100"
                        />
                        <div className="p-5 space-y-2">
                          <p className="text-xs font-medium text-blue-700">
                            {ch.code} · {ch.estimatedMinutes} menit
                          </p>
                          <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                            {ch.title}
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed">{ch.subtitle}</p>
                        </div>
                      </div>

                      <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-3">
                        <div className="flex items-center justify-between text-xs font-mono text-slate-600 tabular-nums">
                          <span>Pre: {pre ? pre.total_score : '—'}</span>
                          <span>Post: {post ? post.total_score : '—'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openChapter(ch.id)}
                          className="w-full py-2 px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Buka {ch.code}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quick Feature Tiles */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={() => setView('curriculum')}
                className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-6 space-y-2 transition-colors"
              >
                <Compass className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  CP, Tujuan, KKTP, &amp; Peta Konsep
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tinjau target ketuntasan belajar dan eksplorasi peta konsep interaktif Impuls &amp; Momentum.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setView('questionnaire')}
                className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-6 space-y-2 transition-colors"
              >
                <UserCheck className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Kuisioner Gaya Belajar &amp; Peminatan
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Identifikasi tipe belajar Visual, Auditori, atau Kinestetik untuk adaptasi AI Tutor.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setView('simulation')}
                className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-6 space-y-2 transition-colors"
              >
                <FlaskConical className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Laboratorium Simulasi PhET
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Uji tumbukan lenting hingga tidak lenting dengan vektor momentum dan embed resmi PhET.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setView('game')}
                className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-6 space-y-2 transition-colors"
              >
                <Gamepad2 className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Game &amp; Kuis Interaktif
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tantangan soal cepat dan misi penyetelan slider momentum dengan skor tersimpan.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setView('discussion')}
                className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-6 space-y-2 transition-colors"
              >
                <MessageSquare className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Kelas Diskusi &amp; Forum AI
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Diskusikan persoalan fisika bersama teman sekelas, dosen, dan Asisten AI.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setView('zoom')}
                className="text-left bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-6 space-y-2 transition-colors"
              >
                <Video className="w-5 h-5 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Kelas Online (Zoom Meeting)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Akses jadwal kuliah sinkronus, Meeting ID, Passcode, dan tautan langsung Zoom.
                </p>
              </button>
            </section>
          </div>
        )}

        {view === 'curriculum' && (
          <CurriculumAndConceptMap
            onSelectChapter={openChapter}
            onBackDashboard={() => setView('dashboard')}
            onGoQuestionnaire={() => setView('questionnaire')}
          />
        )}

        {view === 'questionnaire' && (
          <LearningStyleSurvey
            bundle={bundle}
            onUpdated={setBundle}
            onBack={() => setView('curriculum')}
            onNextChapter1={() => openChapter(1)}
          />
        )}

        {view === 'chapter' && (
          <ChapterWorkspace
            chapterId={activeChapterId}
            bundle={bundle}
            onUpdated={setBundle}
            onSelectChapter={openChapter}
            onFinishAllChapters={() => setView('results')}
            onOpenAiTutor={openAiWithContext}
          />
        )}

        {view === 'simulation' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-blue-700">Eksperimen Virtual · PhET &amp; IMPULSIA Engine</p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Laboratorium Simulasi Tumbukan &amp; Momentum
                </h1>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('dashboard')}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  Kembali ke Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setView('game')}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  Lanjut ke Game Kuis →
                </button>
              </div>
            </div>
            <PhysicsLabSimulation />
          </div>
        )}

        {view === 'game' && (
          <InteractiveGameQuiz
            bundle={bundle}
            onUpdated={setBundle}
            onBack={() => setView('simulation')}
            onGoResults={() => setView('results')}
          />
        )}

        {view === 'results' && (
          <ResultsAndFeedback
            bundle={bundle}
            onBack={() => setView('dashboard')}
            onSelectChapter={openChapter}
          />
        )}

        {(view === 'discussion' || view === 'zoom') && (
          <DiscussionAndZoom
            initialTab={view}
            user={user}
            onBack={() => setView('dashboard')}
          />
        )}

        {view === 'teacher' && user.role === 'teacher' && (
          <TeacherManagement onBack={() => setView('dashboard')} />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>IMPULSIA — Impulse and Momentum Learning · Pembelajaran Fisika Adaptif</p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setView('results')} className="hover:text-blue-700 inline-flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5" />
              Rekap Nilai
            </button>
            <button type="button" onClick={() => setView('zoom')} className="hover:text-blue-700">
              Kelas Zoom
            </button>
            <button type="button" onClick={() => openAiWithContext('Bantuan Umum IMPULSIA')} className="hover:text-blue-700">
              Asisten AI
            </button>
          </div>
        </div>
      </footer>

      <AiAssistantDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        contextLabel={aiContext}
        user={user}
      />
    </div>
  );
}
