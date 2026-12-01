import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { api } from '../services/api';
import type { DiscussionThread, UserProfile, ZoomSession } from '../types/app';

interface DiscussionAndZoomProps {
  initialTab: 'discussion' | 'zoom';
  user: UserProfile;
  onBack: () => void;
}

export const DiscussionAndZoom: React.FC<DiscussionAndZoomProps> = ({
  initialTab,
  user,
  onBack,
}) => {
  const [tab, setTab] = useState<'discussion' | 'zoom'>(initialTab);
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [zoomSessions, setZoomSessions] = useState<ZoomSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New discussion thread
  const [chapterTag, setChapterTag] = useState('Bab 1');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [aiReplyingId, setAiReplyingId] = useState<number | null>(null);

  // New Zoom session (teacher only)
  const [zTitle, setZTitle] = useState('');
  const [zTopic, setZTopic] = useState('Bab 1 – Momentum Linear');
  const [zSchedule, setZSchedule] = useState('');
  const [zUrl, setZUrl] = useState('');
  const [zId, setZId] = useState('');
  const [zPass, setZPass] = useState('');
  const [zNotes, setZNotes] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dRes, zRes] = await Promise.all([api.getDiscussions(), api.getZoomSessions()]);
      setThreads(dRes.discussions);
      setZoomSessions(zRes.sessions);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data kelas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createDiscussion({ chapterTag, title: newTitle, body: newBody });
      setNewTitle('');
      setNewBody('');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat topik diskusi.');
    }
  };

  const handleReply = async (id: number) => {
    const body = replyDrafts[id]?.trim();
    if (!body) return;
    try {
      await api.replyDiscussion(id, body);
      setReplyDrafts((prev) => ({ ...prev, [id]: '' }));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim balasan.');
    }
  };

  const handleAiReply = async (id: number) => {
    setAiReplyingId(id);
    setError(null);
    try {
      await api.aiReplyDiscussion(id);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Asisten AI belum dapat merespons.');
    } finally {
      setAiReplyingId(null);
    }
  };

  const handleCreateZoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createZoomSession({
        title: zTitle,
        chapterTopic: zTopic,
        scheduleText: zSchedule,
        meetingUrl: zUrl,
        meetingId: zId,
        passcode: zPass,
        notes: zNotes,
      });
      setZTitle('');
      setZSchedule('');
      setZUrl('');
      setZId('');
      setZPass('');
      setZNotes('');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah kelas Zoom.');
    }
  };

  const handleDeleteZoom = async (id: number) => {
    try {
      await api.deleteZoomSession(id);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus jadwal Zoom.');
    }
  };

  const copyMeetingInfo = (session: ZoomSession) => {
    const text = `Zoom IMPULSIA: ${session.title}\nLink: ${session.meeting_url}\nMeeting ID: ${session.meeting_id || '-'}\nPasscode: ${session.passcode || '-'}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(session.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700">Kolaborasi &amp; Pembelajaran Sinkronus</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {tab === 'discussion' ? 'Kelas Diskusi Fisika' : 'Kelas Online (Zoom Meeting)'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('discussion')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'discussion' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Forum Diskusi
            </button>
            <button
              type="button"
              onClick={() => setTab('zoom')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'zoom' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Zoom Meeting
            </button>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {tab === 'discussion' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Create Thread */}
          <form
            onSubmit={handleCreateThread}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-blue-700">
              <MessageSquare className="w-5 h-5" />
              <h2 className="font-display text-base font-bold text-slate-900">Buat Topik Diskusi</h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topik Materi</label>
              <select
                value={chapterTag}
                onChange={(e) => setChapterTag(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Bab 1">Bab 1 · Momentum Linear</option>
                <option value="Bab 2">Bab 2 · Impuls &amp; F–t</option>
                <option value="Bab 3">Bab 3 · Kekekalan Momentum</option>
                <option value="Bab 4">Bab 4 · Tumbukan &amp; Restitusi</option>
                <option value="Umum">Umum · Simulasi &amp; Tugas</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Pertanyaan</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Misal: Mengapa energi kinetik hilang saat e = 0?"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Isi Diskusi</label>
              <textarea
                rows={4}
                required
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Jelaskan pemikiran atau bagian perhitungan yang ingin Anda diskusikan..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Terbitkan Topik Diskusi
            </button>
          </form>

          {/* Right: Discussion Threads */}
          <div className="lg:col-span-8 space-y-4">
            {loading ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                Memuat diskusi kelas...
              </div>
            ) : threads.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                <p className="font-semibold text-slate-800">Belum ada topik diskusi di kelas ini.</p>
                <p className="text-xs text-slate-500">
                  Ajukan pertanyaan pertama di panel sebelah kiri, lalu teman kelas, dosen, atau Asisten AI dapat menanggapinya.
                </p>
              </div>
            ) : (
              threads.map((th) => (
                <article key={th.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{th.chapter_tag}</span> ·{' '}
                        {th.author_name} ({th.author_role === 'teacher' ? 'Dosen/Guru' : 'Siswa'}) ·{' '}
                        {new Date(th.created_at).toLocaleDateString('id-ID')}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{th.title}</h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAiReply(th.id)}
                      disabled={aiReplyingId === th.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-semibold text-blue-800 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {aiReplyingId === th.id ? 'Menyusun Jawaban...' : 'Minta Penjelasan AI'}
                    </button>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{th.body}</p>

                  {th.replies.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      {th.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                            rep.is_ai
                              ? 'bg-blue-50/70 border-blue-200 text-slate-800'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}
                        >
                          <p className="font-semibold text-slate-900">
                            {rep.author_name}{' '}
                            <span className="font-normal text-slate-500">
                              · {rep.is_ai ? 'Asisten AI' : rep.author_role === 'teacher' ? 'Dosen/Guru' : 'Siswa'}
                            </span>
                          </p>
                          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{rep.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={replyDrafts[th.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [th.id]: e.target.value }))}
                      placeholder="Tulis tanggapan atau jawaban Anda..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleReply(th.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Balas
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Teacher Add Zoom Form */}
          {user.role === 'teacher' && (
            <form
              onSubmit={handleCreateZoom}
              className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-blue-700">
                <Video className="w-5 h-5" />
                <h2 className="font-display text-base font-bold text-slate-900">Buat Jadwal Zoom Meeting</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Pertemuan</label>
                <input
                  type="text"
                  required
                  value={zTitle}
                  onChange={(e) => setZTitle(e.target.value)}
                  placeholder="Kuliah Live: Analisis Tumbukan Lenting"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topik Bab</label>
                <input
                  type="text"
                  required
                  value={zTopic}
                  onChange={(e) => setZTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu &amp; Tanggal</label>
                <input
                  type="text"
                  required
                  value={zSchedule}
                  onChange={(e) => setZSchedule(e.target.value)}
                  placeholder="Senin, 10:00 – 11:30 WIB"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Link Zoom Meeting (https://)</label>
                <input
                  type="url"
                  required
                  value={zUrl}
                  onChange={(e) => setZUrl(e.target.value)}
                  placeholder="https://zoom.us/j/1234567890"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Meeting ID</label>
                  <input
                    type="text"
                    value={zId}
                    onChange={(e) => setZId(e.target.value)}
                    placeholder="894 2014 5520"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Passcode</label>
                  <input
                    type="text"
                    value={zPass}
                    onChange={(e) => setZPass(e.target.value)}
                    placeholder="IMPULSIA"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Persiapan</label>
                <textarea
                  rows={2}
                  value={zNotes}
                  onChange={(e) => setZNotes(e.target.value)}
                  placeholder="Instruksi singkat untuk mahasiswa/siswa..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Simpan &amp; Terbitkan Link Zoom
              </button>
            </form>
          )}

          <div className={`${user.role === 'teacher' ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
            {zoomSessions.map((zs) => (
              <div
                key={zs.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium text-blue-700">
                    {zs.chapter_topic} · {zs.schedule_text}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900">{zs.title}</h3>
                  <p className="text-xs text-slate-600">Pengajar: {zs.teacher_name}</p>
                  {zs.notes && <p className="text-sm text-slate-600 leading-relaxed">{zs.notes}</p>}
                  <div className="flex flex-wrap gap-4 pt-1 text-xs font-mono text-slate-700">
                    {zs.meeting_id && <span>Meeting ID: {zs.meeting_id}</span>}
                    {zs.passcode && <span>Passcode: {zs.passcode}</span>}
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <a
                    href={zs.meeting_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Gabung Zoom Meeting
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyMeetingInfo(zs)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700"
                    >
                      {copiedId === zs.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === zs.id ? 'Tersalin' : 'Salin Info'}
                    </button>
                    {user.role === 'teacher' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteZoom(zs.id)}
                        aria-label="Hapus jadwal Zoom"
                        className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
