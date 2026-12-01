import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import type { FeedbackEntry, StudentSummary } from '../types/app';

interface TeacherManagementProps {
  onBack: () => void;
}

export const TeacherManagement: React.FC<TeacherManagementProps> = ({ onBack }) => {
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackEntry[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<StudentSummary | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<StudentSummary | null>(null);

  // Feedback reply drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, fRes] = await Promise.all([api.getTeacherStudents(), api.getFeedback()]);
      setStudents(sRes.students);
      setFeedbacks(fRes.entries);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data kelas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setError(null);
    setNotice(null);
    try {
      const res = await api.resetStudentPassword(resetTarget.id, newPassword);
      setNotice(res.message);
      setResetTarget(null);
      setNewPassword('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mereset kata sandi siswa.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError(null);
    setNotice(null);
    try {
      const res = await api.deleteStudent(deleteTarget.id);
      setNotice(res.message);
      setDeleteTarget(null);
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus akun siswa.');
    }
  };

  const handleSendFeedbackReply = async (id: number) => {
    const reply = replyDrafts[id]?.trim();
    if (!reply) return;
    try {
      await api.replyFeedback(id, reply);
      setReplyDrafts((prev) => ({ ...prev, [id]: '' }));
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim tanggapan guru.');
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.identifier.toLowerCase().includes(search.toLowerCase()) ||
      s.class_name.toLowerCase().includes(search.toLowerCase())
  );

  const getScore = (st: StudentSummary, chId: number, phase: 'pretest' | 'posttest') =>
    st.essays.find((e) => e.chapter_id === chId && e.phase === phase)?.total_score ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700">Panel Dosen / Guru · Privasi &amp; Monitoring Kelas</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Manajemen Siswa, Reset Sandi, &amp; Evaluasi Kelas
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

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Summary KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Siswa / Mahasiswa Terdaftar</p>
          <p className="mt-1.5 font-mono text-3xl font-bold text-slate-900 tabular-nums">{students.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Sudah Mengisi Gaya Belajar</p>
          <p className="mt-1.5 font-mono text-3xl font-bold text-blue-700 tabular-nums">
            {students.filter((s) => Boolean(s.learning_style)).length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Umpan Balik Masuk</p>
          <p className="mt-1.5 font-mono text-3xl font-bold text-slate-900 tabular-nums">{feedbacks.length}</p>
        </div>
      </div>

      {/* Student Roster & Admin Actions */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-blue-700">
            <Users className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Daftar Peserta Didik &amp; Kontrol Keamanan Akun
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIM/Email, kelas..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 py-8 text-center">Memuat data peserta didik...</p>
        ) : filteredStudents.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Belum ada akun siswa/mahasiswa yang sesuai pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Nama &amp; Identitas</th>
                  <th className="py-3 px-3">Kelas</th>
                  <th className="py-3 px-3">Gaya Belajar</th>
                  <th className="py-3 px-3">Bab 1 (Pre/Post)</th>
                  <th className="py-3 px-3">Bab 2 (Pre/Post)</th>
                  <th className="py-3 px-3">Bab 3 (Pre/Post)</th>
                  <th className="py-3 px-3">Bab 4 (Pre/Post)</th>
                  <th className="py-3 px-3">Kuis</th>
                  <th className="py-3 pl-4 text-right">Keamanan &amp; Sandi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-sm text-slate-900">{st.name}</p>
                      <p className="text-slate-500 font-mono">{st.identifier}</p>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">{st.class_name}</td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                      {st.learning_style || 'Belum diisi'}
                    </td>
                    {[1, 2, 3, 4].map((cid) => (
                      <td key={cid} className="py-3.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {getScore(st, cid, 'pretest') ?? '—'} / {getScore(st, cid, 'posttest') ?? '—'}
                      </td>
                    ))}
                    <td className="py-3.5 px-3 font-mono tabular-nums font-semibold text-blue-700">
                      {st.bestGameScore !== null ? st.bestGameScore : '—'}
                    </td>
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(st);
                            setNewPassword('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Reset Sandi
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Student Feedback Inbox */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-blue-700">
          <MessageSquare className="w-5 h-5" />
          <h2 className="font-display text-lg font-bold text-slate-900">Umpan Balik &amp; Refleksi Siswa</h2>
        </div>
        {feedbacks.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada umpan balik masuk dari siswa.</p>
        ) : (
          <div className="space-y-3">
            {feedbacks.map((fb) => (
              <div key={fb.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-900">
                    {fb.student_name} ({fb.class_name}) · Bab {fb.chapter_id} · Skala {fb.rating}/5
                  </span>
                  <span>{new Date(fb.created_at).toLocaleDateString('id-ID')}</span>
                </div>
                <p className="text-sm text-slate-700">{fb.comment}</p>
                {fb.teacher_reply ? (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-950">
                    <span className="font-semibold">Tanggapan Anda:</span> {fb.teacher_reply}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[fb.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [fb.id]: e.target.value }))}
                      placeholder="Berikan tanggapan atau arahan belajar..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendFeedbackReply(fb.id)}
                      className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                    >
                      Balas
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-center gap-2 text-blue-700">
              <KeyRound className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold text-slate-900">Reset Kata Sandi Siswa</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Atur kata sandi baru untuk <strong>{resetTarget.name}</strong> ({resetTarget.identifier}). Sesi login lama siswa ini akan dihentikan otomatis.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi Baru (min. 6 karakter)</label>
              <input
                type="text"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Contoh: impulsia2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Simpan Sandi Baru
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Student Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-lg">
            <div className="flex items-center gap-2 text-red-700">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold text-slate-900">Hapus Akun Siswa</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus akun <strong>{deleteTarget.name}</strong> ({deleteTarget.identifier})? Tindakan ini bersifat permanen untuk menjaga privasi dan keamanan kelas dari peserta tidak berkepentingan.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Ya, Hapus Akun
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
