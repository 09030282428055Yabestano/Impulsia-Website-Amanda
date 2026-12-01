import React, { useEffect, useState } from 'react';
import { Atom, ArrowRight, Eye, EyeOff, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { api, setAuthToken } from '../services/api';
import type { UserBundle, UserRole } from '../types/app';

interface AuthScreenProps {
  onAuthenticated: (bundle: UserBundle) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [role, setRole] = useState<UserRole>('student');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [bootstrap, setBootstrap] = useState<{ hasTeacher: boolean; requiresAccessCode: boolean } | null>(null);

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [className, setClassName] = useState('Fisika XI-A');
  const [password, setPassword] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    api
      .getBootstrapStatus()
      .then((res) => {
        setBootstrap(res);
      })
      .catch(() => {
        setBootstrap({ hasTeacher: true, requiresAccessCode: false });
      });
  }, []);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError(null);
    if (nextRole === 'teacher' && bootstrap && !bootstrap.hasTeacher) {
      setMode('register');
    } else {
      setMode('login');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ identifier, password, role });
        setAuthToken(res.token);
        onAuthenticated({
          user: res.user,
          essays: res.essays,
          progress: res.progress,
          gameScores: res.gameScores,
        });
      } else {
        const res = await api.register({
          role,
          name,
          identifier,
          className,
          password,
          accessCode: role === 'teacher' ? accessCode : undefined,
        });
        setAuthToken(res.token);
        onAuthenticated({
          user: res.user,
          essays: res.essays,
          progress: res.progress,
          gameScores: res.gameScores,
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat otentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const isFirstTeacherClaim = role === 'teacher' && bootstrap !== null && !bootstrap.hasTeacher && !bootstrap.requiresAccessCode;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl w-full mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Login / Register Form */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                  <Atom className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-display text-xl font-bold tracking-tight text-slate-900">IMPULSIA</span>
                  <p className="text-xs text-slate-500">Impulse and Momentum Learning</p>
                </div>
              </div>
              <span className="text-xs text-slate-500">Portal Akademik Fisika</span>
            </div>

            <div className="mt-6">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
                {mode === 'login' ? 'Masuk ke Ruang Belajar Adaptif' : isFirstTeacherClaim ? 'Aktivasi Akun Dosen / Guru Pertama' : 'Daftar Akun IMPULSIA'}
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {role === 'student'
                  ? 'Akses modul Bab 1–4, simulasi laboratorium PhET, penilaian esai otomatis AI, dan kelas Zoom.'
                  : 'Kelola peserta kelas, pantau hasil pretest–posttest Bab 1–4, atur kelas Zoom, dan reset sandi siswa.'}
              </p>
            </div>

            {/* Role Selector */}
            <div className="mt-6">
              <span className="block text-xs font-medium text-slate-600 mb-2">Pilih Peran Pengguna</span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('student')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    role === 'student'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  Siswa / Mahasiswa
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('teacher')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    role === 'teacher'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Dosen / Guru
                </button>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="mt-5 flex items-center gap-6 border-b border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'login'
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'register'
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {isFirstTeacherClaim ? 'Buat Akun Dosen Pertama' : 'Daftar Baru'}
              </button>
            </div>

            {isFirstTeacherClaim && mode === 'register' && (
              <div className="mt-4 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                Belum ada akun Dosen/Guru terdaftar di server ini. Daftarkan akun Dosen/Guru pertama Anda sekarang untuk mengaktifkan manajemen siswa, reset kata sandi, dan jadwal Zoom.
              </div>
            )}

            {error && (
              <div role="alert" className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={role === 'student' ? 'Contoh: Nadia Kusuma' : 'Contoh: Dr. Hendra Pratama'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>
                  {role === 'student' && (
                    <div>
                      <label htmlFor="auth-class" className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Kelas / Program Studi
                      </label>
                      <input
                        id="auth-class"
                        type="text"
                        required
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        placeholder="Fisika XI-A / Pendidikan Fisika"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label htmlFor="auth-id" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {role === 'student' ? 'NIM / NIS atau Email' : 'NIP / NIDN atau Email Dosen'}
                </label>
                <input
                  id="auth-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={role === 'student' ? '24010045 atau nama@kampus.ac.id' : 'dosen@impulsia.ac.id'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="auth-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && role === 'teacher' && bootstrap?.requiresAccessCode && (
                <div>
                  <label htmlFor="auth-code" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kode Akses Dosen / Guru
                  </label>
                  <input
                    id="auth-code"
                    type="password"
                    required
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Masukkan kode akses institusi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>
                  {loading
                    ? 'Memproses...'
                    : mode === 'login'
                    ? `Masuk sebagai ${role === 'student' ? 'Siswa / Mahasiswa' : 'Dosen / Guru'}`
                    : isFirstTeacherClaim
                    ? 'Aktifkan Akun Dosen Pertama'
                    : 'Daftar & Mulai Belajar'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
            <Lock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <p>
              Lupa kata sandi siswa? Hubungi Dosen/Guru Anda untuk mereset sandi secara langsung melalui Panel Pengajar demi keamanan dan privasi kelas.
            </p>
          </div>
        </div>

        {/* Right: Visual Laboratory Preview */}
        <div className="lg:col-span-6 relative bg-slate-900 min-h-[340px] lg:min-h-full flex flex-col justify-end overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/hero_physics_collision_1796134074041.jpg"
              alt="Ilustrasi laboratorium tumbukan bola momentum Newton pada IMPULSIA"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-sky-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-900/20" />

          <div className="relative z-10 p-8 sm:p-10 text-white">
            <p className="text-xs font-medium text-sky-300 tracking-wide">
              Bab 1 – Bab 4 · Kurikulum Mekanika Linear
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold leading-snug text-balance">
              Eksplorasi Impuls, Momentum, &amp; Dinamika Tumbukan Berbasis AI
            </h2>
            <p className="mt-3 text-sm text-slate-200 leading-relaxed max-w-lg">
              Dilengkapi kuisioner gaya belajar VARK adaptif, penilaian esai pretest dan posttest oleh asisten AI, simulasi interaktif PhET, serta ruang diskusi dan kelas Zoom terintegrasi.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">4 Bab</p>
                <p className="text-xs text-slate-300">Materi Terstruktur</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">PhET Lab</p>
                <p className="text-xs text-slate-300">Simulasi Interaktif</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">AI Tutor</p>
                <p className="text-xs text-slate-300">Penilai Esai &amp; Umpan Balik</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
