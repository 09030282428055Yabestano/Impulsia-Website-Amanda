import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const db = new Database(path.resolve(process.cwd(), 'impulsia.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize database tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL CHECK(role IN ('student', 'teacher')),
    name TEXT NOT NULL,
    identifier TEXT NOT NULL UNIQUE,
    class_name TEXT NOT NULL DEFAULT 'Fisika XI-A',
    password_hash TEXT NOT NULL,
    learning_style TEXT,
    interest_topic TEXT,
    questionnaire_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS essay_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL,
    phase TEXT NOT NULL CHECK(phase IN ('pretest', 'posttest')),
    answers_json TEXT NOT NULL,
    total_score INTEGER NOT NULL,
    overall_feedback TEXT NOT NULL,
    submitted_at TEXT NOT NULL,
    UNIQUE(user_id, chapter_id, phase)
  );

  CREATE TABLE IF NOT EXISTS module_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL,
    video_watched INTEGER NOT NULL DEFAULT 0,
    module_completed INTEGER NOT NULL DEFAULT 0,
    simulation_completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, chapter_id)
  );

  CREATE TABLE IF NOT EXISTS game_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL,
    score INTEGER NOT NULL,
    correct_count INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    played_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS discussions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chapter_tag TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS discussion_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discussion_id INTEGER NOT NULL REFERENCES discussions(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    is_ai INTEGER NOT NULL DEFAULT 0,
    author_name TEXT NOT NULL,
    author_role TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS zoom_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    chapter_topic TEXT NOT NULL,
    schedule_text TEXT NOT NULL,
    meeting_url TEXT NOT NULL,
    meeting_id TEXT NOT NULL DEFAULT '',
    passcode TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    teacher_reply TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
`);

// Seed initial curriculum Zoom class reference if empty (no fake accounts)
const zoomCount = db.prepare('SELECT COUNT(*) as count FROM zoom_sessions').get() as { count: number };
if (zoomCount.count === 0) {
  db.prepare(`
    INSERT INTO zoom_sessions (teacher_id, title, chapter_topic, schedule_text, meeting_url, meeting_id, passcode, notes, created_at)
    VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'Sesi Sinkronus: Pendalaman Impuls, Momentum & Analisis Lab PhET',
    'Bab 1 – Bab 4 (Mekanika Linear)',
    'Jumat, 19:30 WIB (Mingguan)',
    'https://zoom.us/j/89420145520',
    '894 2014 5520',
    'IMPULSIA',
    'Siapkan catatan perhitungan koefisien restitusi dan hasil pretest Anda sebelum bergabung.',
    new Date().toISOString()
  );
}

// Security Helpers
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function constantTimeMatch(input: string, expected: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createSession(userId: number): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );
  return rawToken;
}

function validateSafeHttpUrl(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface UserRow {
  id: number;
  role: 'student' | 'teacher';
  name: string;
  identifier: string;
  class_name: string;
  password_hash: string;
  learning_style: string | null;
  interest_topic: string | null;
  questionnaire_json: string | null;
  created_at: string;
}

interface AuthedRequest extends Request {
  user?: Omit<UserRow, 'password_hash'>;
  rawToken?: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada panel Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const rawToken = authHeader.slice(7).trim();
  const tokenHash = hashToken(rawToken);

  const row = db
    .prepare(
      `SELECT u.id, u.role, u.name, u.identifier, u.class_name, u.learning_style, u.interest_topic, u.questionnaire_json, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (Omit<UserRow, 'password_hash'> & { expires_at: number }) | undefined;

  if (!row || row.expires_at < Date.now()) {
    if (row) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    res.status(401).json({ error: 'Sesi telah berakhir atau tidak valid. Silakan masuk kembali.' });
    return;
  }

  req.user = {
    id: row.id,
    role: row.role,
    name: row.name,
    identifier: row.identifier,
    class_name: row.class_name,
    learning_style: row.learning_style,
    interest_topic: row.interest_topic,
    questionnaire_json: row.questionnaire_json,
    created_at: row.created_at,
  };
  req.rawToken = rawToken;
  next();
}

function requireTeacher(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'teacher') {
    res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Dosen / Guru.' });
    return;
  }
  next();
}

function buildUserBundle(userId: number) {
  const user = db
    .prepare(
      'SELECT id, role, name, identifier, class_name, learning_style, interest_topic, questionnaire_json, created_at FROM users WHERE id = ?'
    )
    .get(userId) as Omit<UserRow, 'password_hash'> | undefined;

  if (!user) return null;

  const essays = db
    .prepare('SELECT chapter_id, phase, answers_json, total_score, overall_feedback, submitted_at FROM essay_submissions WHERE user_id = ?')
    .all(userId) as {
    chapter_id: number;
    phase: 'pretest' | 'posttest';
    answers_json: string;
    total_score: number;
    overall_feedback: string;
    submitted_at: string;
  }[];

  const progress = db
    .prepare('SELECT chapter_id, video_watched, module_completed, simulation_completed, updated_at FROM module_progress WHERE user_id = ?')
    .all(userId);

  const gameScores = db
    .prepare('SELECT id, mode, score, correct_count, total_questions, played_at FROM game_scores WHERE user_id = ? ORDER BY played_at DESC LIMIT 20')
    .all(userId);

  return {
    user,
    essays: essays.map((e) => ({
      ...e,
      answers: JSON.parse(e.answers_json),
    })),
    progress,
    gameScores,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Auth bootstrap status
  app.get('/api/auth/bootstrap-status', (_req: Request, res: Response) => {
    const teacherCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'").get() as {
      count: number;
    };
    const configuredAccessCode = (process.env.TEACHER_ACCESS_CODE || '').trim();
    res.json({
      hasTeacher: teacherCount.count > 0,
      requiresAccessCode: configuredAccessCode.length > 0,
    });
  });

  // Register (Student open, Teacher via first-run bootstrap or TEACHER_ACCESS_CODE)
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { role, name, identifier, className, password, accessCode } = req.body ?? {};
    if (role !== 'student' && role !== 'teacher') {
      res.status(400).json({ error: 'Peran pengguna tidak valid.' });
      return;
    }
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter dan maksimal 80 karakter.' });
      return;
    }
    if (typeof identifier !== 'string' || identifier.trim().length < 3 || identifier.trim().length > 80) {
      res.status(400).json({ error: 'NIM/NIS atau Email minimal 3 karakter.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
      return;
    }

    const normalizedId = identifier.trim().toLowerCase();
    const safeClass = typeof className === 'string' && className.trim() ? className.trim().slice(0, 50) : 'Fisika XI-A';

    if (role === 'teacher') {
      const configuredCode = (process.env.TEACHER_ACCESS_CODE || '').trim();
      const teacherCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'").get() as {
        count: number;
      };
      if (configuredCode.length > 0) {
        if (typeof accessCode !== 'string' || !constantTimeMatch(accessCode.trim(), configuredCode)) {
          res.status(403).json({ error: 'Kode akses Dosen/Guru tidak sesuai.' });
          return;
        }
      } else if (teacherCount.count > 0) {
        // Require authenticated teacher token when a teacher already exists and env code isn't configured
        const authHeader = req.headers.authorization;
        let isExistingTeacher = false;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const tokenHash = hashToken(authHeader.slice(7).trim());
          const actor = db
            .prepare(
              `SELECT u.role, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`
            )
            .get(tokenHash) as { role: string; expires_at: number } | undefined;
          if (actor && actor.expires_at > Date.now() && actor.role === 'teacher') {
            isExistingTeacher = true;
          }
        }
        if (!isExistingTeacher) {
          res.status(403).json({
            error:
              'Akun Dosen/Guru utama sudah aktif. Pendaftaran Dosen/Guru tambahan memerlukan kode akses atau didaftarkan oleh Dosen aktif.',
          });
          return;
        }
      }
    }

    const existing = db.prepare('SELECT id FROM users WHERE identifier = ?').get(normalizedId);
    if (existing) {
      res.status(409).json({ error: 'NIM/NIS atau Email tersebut sudah terdaftar. Silakan masuk.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO users (role, name, identifier, class_name, password_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(role, name.trim(), normalizedId, safeClass, passwordHash, now);

    const userId = Number(info.lastInsertRowid);
    const token = createSession(userId);
    res.status(201).json({
      token,
      ...buildUserBundle(userId),
    });
  });

  // Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { identifier, password, role } = req.body ?? {};
    if (typeof identifier !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Masukkan NIM/Email dan kata sandi.' });
      return;
    }
    const normalizedId = identifier.trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE identifier = ?').get(normalizedId) as UserRow | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'NIM/Email atau kata sandi salah.' });
      return;
    }
    if (role && user.role !== role) {
      res.status(403).json({
        error:
          user.role === 'teacher'
            ? 'Akun ini terdaftar sebagai Dosen/Guru. Silakan pilih tab Masuk Dosen/Guru.'
            : 'Akun ini terdaftar sebagai Siswa/Mahasiswa. Silakan pilih tab Masuk Siswa/Mahasiswa.',
      });
      return;
    }

    const token = createSession(user.id);
    res.json({
      token,
      ...buildUserBundle(user.id),
    });
  });

  // Logout
  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.rawToken) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(req.rawToken));
    }
    res.json({ ok: true });
  });

  // Current user bundle
  app.get('/api/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json(buildUserBundle(req.user!.id));
  });

  // Learning style & interest questionnaire
  app.post('/api/questionnaire', requireAuth, (req: AuthedRequest, res: Response) => {
    const { learningStyle, interestTopic, answers } = req.body ?? {};
    const validStyles = ['Visual', 'Auditori', 'Kinestetik'];
    if (!validStyles.includes(learningStyle)) {
      res.status(400).json({ error: 'Gaya belajar tidak valid.' });
      return;
    }
    if (typeof interestTopic !== 'string' || !interestTopic.trim()) {
      res.status(400).json({ error: 'Pilih topik peminatan terlebih dahulu.' });
      return;
    }
    db.prepare(
      'UPDATE users SET learning_style = ?, interest_topic = ?, questionnaire_json = ? WHERE id = ?'
    ).run(learningStyle, interestTopic.trim().slice(0, 60), JSON.stringify(answers ?? {}), req.user!.id);

    res.json(buildUserBundle(req.user!.id));
  });

  // Save module progress
  app.post('/api/progress', requireAuth, (req: AuthedRequest, res: Response) => {
    const { chapterId, videoWatched, moduleCompleted, simulationCompleted } = req.body ?? {};
    const cid = Number(chapterId);
    if (![1, 2, 3, 4].includes(cid)) {
      res.status(400).json({ error: 'Bab tidak valid.' });
      return;
    }

    const existing = db
      .prepare('SELECT * FROM module_progress WHERE user_id = ? AND chapter_id = ?')
      .get(req.user!.id, cid) as
      | { video_watched: number; module_completed: number; simulation_completed: number }
      | undefined;

    const v = videoWatched ? 1 : existing?.video_watched ?? 0;
    const m = moduleCompleted ? 1 : existing?.module_completed ?? 0;
    const s = simulationCompleted ? 1 : existing?.simulation_completed ?? 0;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO module_progress (user_id, chapter_id, video_watched, module_completed, simulation_completed, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, chapter_id) DO UPDATE SET
         video_watched = excluded.video_watched,
         module_completed = excluded.module_completed,
         simulation_completed = excluded.simulation_completed,
         updated_at = excluded.updated_at`
    ).run(req.user!.id, cid, v, m, s, now);

    res.json(buildUserBundle(req.user!.id));
  });

  // Save interactive game / quiz score
  app.post('/api/game-score', requireAuth, (req: AuthedRequest, res: Response) => {
    const { mode, score, correctCount, totalQuestions } = req.body ?? {};
    const safeScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    const safeCorrect = Math.max(0, Math.round(Number(correctCount) || 0));
    const safeTotal = Math.max(1, Math.round(Number(totalQuestions) || 1));

    db.prepare(
      `INSERT INTO game_scores (user_id, mode, score, correct_count, total_questions, played_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      req.user!.id,
      typeof mode === 'string' ? mode.slice(0, 40) : 'Tantangan Tumbukan',
      safeScore,
      safeCorrect,
      safeTotal,
      new Date().toISOString()
    );

    res.json(buildUserBundle(req.user!.id));
  });

  // AI Essay Grader (Pretest & Posttest)
  app.post('/api/ai/grade-essay', requireAuth, async (req: AuthedRequest, res: Response) => {
    const { chapterId, phase, items } = req.body ?? {};
    const cid = Number(chapterId);
    if (![1, 2, 3, 4].includes(cid) || (phase !== 'pretest' && phase !== 'posttest')) {
      res.status(400).json({ error: 'Parameter bab atau fase tes tidak valid.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 5) {
      res.status(400).json({ error: 'Daftar jawaban esai tidak valid.' });
      return;
    }

    for (const item of items) {
      if (typeof item.answer !== 'string' || item.answer.trim().length < 3) {
        res.status(400).json({ error: 'Mohon isi semua jawaban esai sebelum mengirimkan penilaian ke Asisten AI.' });
        return;
      }
    }

    try {
      const ai = getAiClient();
      const studentStyle = req.user!.learning_style || 'Umum';
      const studentInterest = req.user!.interest_topic || 'Fisika Sehari-hari';

      const promptText = `
Anda adalah Asisten AI Penilai Fisika IMPULSIA yang adil, objektif, dan suportif.
Tugas: Nilai jawaban esai ${phase.toUpperCase()} untuk Bab ${cid} materi Impuls, Momentum, dan Tumbukan.
Profil Siswa: Gaya Belajar = ${studentStyle}, Peminatan = ${studentInterest}.

Daftar Soal, Rubrik Kunci, dan Jawaban Siswa:
${items
  .map(
    (it: { questionId: string; question: string; rubric: string; answer: string }, idx: number) => `
Soal ${idx + 1} (ID: ${it.questionId}):
Pertanyaan: ${it.question}
Rubrik Kunci: ${it.rubric}
Jawaban Siswa: ${it.answer.slice(0, 1500)}
`
  )
  .join('\n')}

Aturan Penilaian:
1. Berikan skor bilangan bulat 0-100 untuk masing-masing soal berdasarkan ketepatan konsep fisis, tanda vektor (+/-), satuan, dan penalaran. Jika jawaban ngawur atau tidak nyambung, beri skor rendah (0-25). Jika sebagian benar, beri skor proporsional (40-75). Jika konsep dan hitungan tepat, beri 80-100.
2. Berikan "strength" (poin kekuatan jawaban siswa), "improvement" (hal yang perlu diperbaiki), dan "feedback" (umpan balik spesifik dalam Bahasa Indonesia yang menyesuaikan gaya belajar ${studentStyle}).
3. Hitung "totalScore" sebagai rata-rata skor seluruh soal (0-100), dan tulis "overallFeedback" ringkas yang menyemangati serta mengaitkan konteks ${studentInterest}.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              totalScore: { type: Type.INTEGER, description: 'Rata-rata skor keseluruhan 0 sampai 100' },
              overallFeedback: { type: Type.STRING, description: 'Umpan balik menyeluruh dalam Bahasa Indonesia' },
              evaluations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionId: { type: Type.STRING },
                    score: { type: Type.INTEGER },
                    strength: { type: Type.STRING },
                    improvement: { type: Type.STRING },
                    feedback: { type: Type.STRING },
                  },
                  required: ['questionId', 'score', 'strength', 'improvement', 'feedback'],
                },
              },
            },
            required: ['totalScore', 'overallFeedback', 'evaluations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        totalScore: number;
        overallFeedback: string;
        evaluations: {
          questionId: string;
          score: number;
          strength: string;
          improvement: string;
          feedback: string;
        }[];
      };

      const mergedAnswers = items.map((it: { questionId: string; question: string; answer: string }) => {
        const evalItem = parsed.evaluations?.find((e) => e.questionId === it.questionId);
        return {
          questionId: it.questionId,
          question: it.question,
          answer: it.answer.trim(),
          score: Math.max(0, Math.min(100, Math.round(evalItem?.score ?? parsed.totalScore ?? 0))),
          strength: evalItem?.strength ?? 'Usaha menjawab sudah baik.',
          improvement: evalItem?.improvement ?? 'Perdalam kembali konsep utama bab ini.',
          feedback: evalItem?.feedback ?? parsed.overallFeedback ?? '',
        };
      });

      const finalTotal = Math.max(
        0,
        Math.min(
          100,
          Math.round(mergedAnswers.reduce((acc, a) => acc + a.score, 0) / mergedAnswers.length)
        )
      );
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO essay_submissions (user_id, chapter_id, phase, answers_json, total_score, overall_feedback, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, chapter_id, phase) DO UPDATE SET
           answers_json = excluded.answers_json,
           total_score = excluded.total_score,
           overall_feedback = excluded.overall_feedback,
           submitted_at = excluded.submitted_at`
      ).run(
        req.user!.id,
        cid,
        phase,
        JSON.stringify(mergedAnswers),
        finalTotal,
        parsed.overallFeedback || 'Penilaian selesai.',
        now
      );

      res.json({
        submission: {
          chapter_id: cid,
          phase,
          total_score: finalTotal,
          overall_feedback: parsed.overallFeedback || 'Penilaian selesai.',
          answers: mergedAnswers,
          submitted_at: now,
        },
        ...buildUserBundle(req.user!.id),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses penilaian AI.';
      console.error('AI Essay Grading Error:', err);
      res.status(503).json({ error: msg });
    }
  });

  // AI Tutor Chat Assistant
  app.post('/api/ai/chat', requireAuth, async (req: AuthedRequest, res: Response) => {
    const { message, chapterContext, history } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    try {
      const ai = getAiClient();
      const style = req.user!.learning_style || 'Adaptif';
      const interest = req.user!.interest_topic || 'Kehidupan Sehari-hari';

      const sysInstruction = `Anda adalah "Asisten Belajar IMPULSIA", tutor fisika interaktif yang ramah, jelas, dan adaptif untuk topik Momentum, Impuls, Hukum Kekekalan Momentum, dan Tumbukan.
Profil Pengguna: ${req.user!.name} (${req.user!.role === 'teacher' ? 'Dosen/Guru' : 'Siswa/Mahasiswa'}).
Gaya Belajar Pilihan: ${style}.
Peminatan Konteks: ${interest}.
Konteks Halaman Saat Ini: ${typeof chapterContext === 'string' ? chapterContext : 'Dashboard IMPULSIA'}.

Panduan Menjawab:
- Gunakan Bahasa Indonesia akademik yang mudah dipahami, hangat, dan terstruktur (poin singkat, persamaan jelas seperti p = m·v, I = F·Δt).
- Sesuaikan analogi dengan peminatan "${interest}" dan gaya belajar "${style}" (jika Visual: gambarkan arah vektor/grafik dengan kata-kata; jika Auditori: jelaskan alur sebab-akibat bertahap; jika Kinestetik: sarankan eksperimen di Simulasi Lab PhET IMPULSIA).
- Jangan menjawab di luar topik pembelajaran fisika/kelas secara bertele-tele.`;

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role: string; text: string }) => `${h.role === 'user' ? 'Siswa' : 'Tutor'}: ${String(h.text).slice(0, 500)}`)
            .join('\n')
        : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${recentHistory ? `Riwayat percakapan singkat:\n${recentHistory}\n\n` : ''}Pertanyaan terbaru:\n${message.trim().slice(0, 1500)}`,
        config: {
          systemInstruction: sysInstruction,
        },
      });

      res.json({ reply: response.text ?? 'Maaf, saya belum dapat menyusun jawaban saat ini.' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi Asisten AI.';
      console.error('AI Chat Error:', err);
      res.status(503).json({ error: msg });
    }
  });

  // AI Overall Learning Summary Feedback
  app.post('/api/ai/overall-feedback', requireAuth, async (req: AuthedRequest, res: Response) => {
    const bundle = buildUserBundle(req.user!.id);
    if (!bundle) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    try {
      const ai = getAiClient();
      const summaryData = {
        name: bundle.user.name,
        learningStyle: bundle.user.learning_style || 'Belum mengisi kuisioner',
        interest: bundle.user.interest_topic || 'Umum',
        essays: bundle.essays.map((e) => ({
          bab: e.chapter_id,
          fase: e.phase,
          skor: e.total_score,
        })),
        gameScores: bundle.gameScores.slice(0, 5),
        progress: bundle.progress,
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Berikan laporan umpan balik belajar personal dalam Bahasa Indonesia (maksimal 3 paragraf ringkas dengan poin rekomendasi belajar) berdasarkan rekap data siswa IMPULSIA berikut (KKTP tuntas >= 75):\n${JSON.stringify(summaryData, null, 2)}`,
      });

      res.json({ summary: response.text ?? 'Terus tingkatkan latihan pada setiap bab.' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat ringkasan AI.';
      res.status(503).json({ error: msg });
    }
  });

  // Discussion Forum Routes
  app.get('/api/discussions', requireAuth, (_req: AuthedRequest, res: Response) => {
    const threads = db
      .prepare(
        `SELECT d.id, d.user_id, d.chapter_tag, d.title, d.body, d.created_at, u.name as author_name, u.role as author_role
         FROM discussions d
         JOIN users u ON u.id = d.user_id
         ORDER BY d.created_at DESC`
      )
      .all() as {
      id: number;
      user_id: number;
      chapter_tag: string;
      title: string;
      body: string;
      created_at: string;
      author_name: string;
      author_role: string;
    }[];

    const replies = db
      .prepare(
        `SELECT id, discussion_id, user_id, is_ai, author_name, author_role, body, created_at
         FROM discussion_replies
         ORDER BY created_at ASC`
      )
      .all() as {
      id: number;
      discussion_id: number;
      user_id: number | null;
      is_ai: number;
      author_name: string;
      author_role: string;
      body: string;
      created_at: string;
    }[];

    const result = threads.map((t) => ({
      ...t,
      replies: replies.filter((r) => r.discussion_id === t.id),
    }));

    res.json({ discussions: result });
  });

  app.post('/api/discussions', requireAuth, (req: AuthedRequest, res: Response) => {
    const { chapterTag, title, body } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3 || typeof body !== 'string' || body.trim().length < 3) {
      res.status(400).json({ error: 'Judul dan isi diskusi minimal 3 karakter.' });
      return;
    }
    const safeTag = typeof chapterTag === 'string' && chapterTag.trim() ? chapterTag.trim().slice(0, 20) : 'Umum';
    const info = db
      .prepare('INSERT INTO discussions (user_id, chapter_tag, title, body, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(req.user!.id, safeTag, title.trim().slice(0, 140), body.trim().slice(0, 2000), new Date().toISOString());

    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });

  app.post('/api/discussions/:id/reply', requireAuth, (req: AuthedRequest, res: Response) => {
    const discussionId = Number(req.params.id);
    const { body } = req.body ?? {};
    if (!Number.isInteger(discussionId) || typeof body !== 'string' || body.trim().length < 2) {
      res.status(400).json({ error: 'Balasan tidak boleh kosong.' });
      return;
    }
    const exists = db.prepare('SELECT id FROM discussions WHERE id = ?').get(discussionId);
    if (!exists) {
      res.status(404).json({ error: 'Topik diskusi tidak ditemukan.' });
      return;
    }
    db.prepare(
      `INSERT INTO discussion_replies (discussion_id, user_id, is_ai, author_name, author_role, body, created_at)
       VALUES (?, ?, 0, ?, ?, ?, ?)`
    ).run(
      discussionId,
      req.user!.id,
      req.user!.name,
      req.user!.role,
      body.trim().slice(0, 1500),
      new Date().toISOString()
    );

    res.status(201).json({ ok: true });
  });

  app.post('/api/discussions/:id/ai-reply', requireAuth, async (req: AuthedRequest, res: Response) => {
    const discussionId = Number(req.params.id);
    const thread = db
      .prepare('SELECT id, chapter_tag, title, body FROM discussions WHERE id = ?')
      .get(discussionId) as { id: number; chapter_tag: string; title: string; body: string } | undefined;

    if (!thread) {
      res.status(404).json({ error: 'Topik diskusi tidak ditemukan.' });
      return;
    }

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Anda adalah Asisten AI Fisika di Forum Diskusi IMPULSIA. Berikan jawaban klarifikasi konsep yang ringkas, akurat, dan ramah dalam Bahasa Indonesia untuk diskusi berikut:
Kategori: ${thread.chapter_tag}
Judul: ${thread.title}
Pertanyaan/Pernyataan: ${thread.body}`,
      });

      const aiBody = (response.text ?? 'Silakan tinjau kembali persamaan p = m·v dan hukum kekekalan momentum.').trim();
      db.prepare(
        `INSERT INTO discussion_replies (discussion_id, user_id, is_ai, author_name, author_role, body, created_at)
         VALUES (?, NULL, 1, 'Asisten AI IMPULSIA', 'ai', ?, ?)`
      ).run(discussionId, aiBody, new Date().toISOString());

      res.status(201).json({ ok: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal meminta penjelasan AI.';
      res.status(503).json({ error: msg });
    }
  });

  // Zoom Online Class Routes
  app.get('/api/zoom', requireAuth, (_req: AuthedRequest, res: Response) => {
    const sessions = db
      .prepare(
        `SELECT z.*, COALESCE(u.name, 'Tim Pengajar IMPULSIA') as teacher_name
         FROM zoom_sessions z
         LEFT JOIN users u ON u.id = z.teacher_id
         ORDER BY z.created_at DESC`
      )
      .all();
    res.json({ sessions });
  });

  app.post('/api/zoom', requireAuth, requireTeacher, (req: AuthedRequest, res: Response) => {
    const { title, chapterTopic, scheduleText, meetingUrl, meetingId, passcode, notes } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Judul sesi Zoom minimal 3 karakter.' });
      return;
    }
    const safeUrl = typeof meetingUrl === 'string' ? validateSafeHttpUrl(meetingUrl) : null;
    if (!safeUrl) {
      res.status(400).json({ error: 'Tautan Zoom Meeting wajib menggunakan URL http:// atau https:// yang valid.' });
      return;
    }

    db.prepare(
      `INSERT INTO zoom_sessions (teacher_id, title, chapter_topic, schedule_text, meeting_url, meeting_id, passcode, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      req.user!.id,
      title.trim().slice(0, 120),
      typeof chapterTopic === 'string' ? chapterTopic.trim().slice(0, 80) : 'Semua Bab',
      typeof scheduleText === 'string' && scheduleText.trim() ? scheduleText.trim().slice(0, 80) : 'Sesuai Jadwal Kelas',
      safeUrl,
      typeof meetingId === 'string' ? meetingId.trim().slice(0, 40) : '',
      typeof passcode === 'string' ? passcode.trim().slice(0, 40) : '',
      typeof notes === 'string' ? notes.trim().slice(0, 400) : '',
      new Date().toISOString()
    );

    res.status(201).json({ ok: true });
  });

  app.delete('/api/zoom/:id', requireAuth, requireTeacher, (req: AuthedRequest, res: Response) => {
    const zoomId = Number(req.params.id);
    if (!Number.isInteger(zoomId)) {
      res.status(400).json({ error: 'ID sesi tidak valid.' });
      return;
    }
    db.prepare('DELETE FROM zoom_sessions WHERE id = ?').run(zoomId);
    res.json({ ok: true });
  });

  // Course / Chapter Feedback Routes
  app.get('/api/feedback', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.user!.role === 'teacher') {
      const entries = db
        .prepare(
          `SELECT f.*, u.name as student_name, u.identifier as student_identifier, u.class_name
           FROM feedback_entries f
           JOIN users u ON u.id = f.user_id
           ORDER BY f.created_at DESC`
        )
        .all();
      res.json({ entries });
    } else {
      const entries = db
        .prepare(
          `SELECT f.*, u.name as student_name
           FROM feedback_entries f
           JOIN users u ON u.id = f.user_id
           WHERE f.user_id = ?
           ORDER BY f.created_at DESC`
        )
        .all(req.user!.id);
      res.json({ entries });
    }
  });

  app.post('/api/feedback', requireAuth, (req: AuthedRequest, res: Response) => {
    const { chapterId, rating, comment } = req.body ?? {};
    const cid = Number(chapterId) || 1;
    const safeRating = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    if (typeof comment !== 'string' || comment.trim().length < 3) {
      res.status(400).json({ error: 'Tuliskan umpan balik atau refleksi minimal 3 karakter.' });
      return;
    }
    db.prepare(
      `INSERT INTO feedback_entries (user_id, chapter_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(req.user!.id, cid, safeRating, comment.trim().slice(0, 1000), new Date().toISOString());

    res.status(201).json({ ok: true });
  });

  app.post('/api/feedback/:id/reply', requireAuth, requireTeacher, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const { reply } = req.body ?? {};
    if (!Number.isInteger(id) || typeof reply !== 'string' || reply.trim().length < 2) {
      res.status(400).json({ error: 'Balasan guru tidak boleh kosong.' });
      return;
    }
    db.prepare('UPDATE feedback_entries SET teacher_reply = ? WHERE id = ?').run(reply.trim().slice(0, 1000), id);
    res.json({ ok: true });
  });

  // Teacher Student Management (View All, Reset Password, Delete Unauthorized Student)
  app.get('/api/teacher/students', requireAuth, requireTeacher, (_req: AuthedRequest, res: Response) => {
    const students = db
      .prepare(
        `SELECT id, name, identifier, class_name, learning_style, interest_topic, created_at
         FROM users WHERE role = 'student' ORDER BY created_at DESC`
      )
      .all() as {
      id: number;
      name: string;
      identifier: string;
      class_name: string;
      learning_style: string | null;
      interest_topic: string | null;
      created_at: string;
    }[];

    const allEssays = db
      .prepare('SELECT user_id, chapter_id, phase, total_score, overall_feedback, submitted_at FROM essay_submissions')
      .all() as {
      user_id: number;
      chapter_id: number;
      phase: string;
      total_score: number;
      overall_feedback: string;
      submitted_at: string;
    }[];

    const allProgress = db
      .prepare('SELECT user_id, chapter_id, video_watched, module_completed, simulation_completed FROM module_progress')
      .all() as {
      user_id: number;
      chapter_id: number;
      video_watched: number;
      module_completed: number;
      simulation_completed: number;
    }[];

    const allGames = db
      .prepare('SELECT user_id, MAX(score) as best_score, COUNT(*) as attempts FROM game_scores GROUP BY user_id')
      .all() as { user_id: number; best_score: number; attempts: number }[];

    const enriched = students.map((st) => {
      const essays = allEssays.filter((e) => e.user_id === st.id);
      const progress = allProgress.filter((p) => p.user_id === st.id);
      const game = allGames.find((g) => g.user_id === st.id);
      return {
        ...st,
        essays,
        progress,
        bestGameScore: game?.best_score ?? null,
        gameAttempts: game?.attempts ?? 0,
      };
    });

    res.json({ students: enriched });
  });

  app.post('/api/teacher/students/:id/reset-password', requireAuth, requireTeacher, (req: AuthedRequest, res: Response) => {
    const studentId = Number(req.params.id);
    const { newPassword } = req.body ?? {};
    if (!Number.isInteger(studentId)) {
      res.status(400).json({ error: 'ID siswa tidak valid.' });
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }

    const target = db.prepare('SELECT id, role, name FROM users WHERE id = ?').get(studentId) as
      | { id: number; role: string; name: string }
      | undefined;

    if (!target || target.role !== 'student') {
      res.status(404).json({ error: 'Akun siswa/mahasiswa tidak ditemukan.' });
      return;
    }

    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, studentId);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(studentId);

    res.json({ ok: true, message: `Kata sandi untuk ${target.name} berhasil direset.` });
  });

  app.delete('/api/teacher/students/:id', requireAuth, requireTeacher, (req: AuthedRequest, res: Response) => {
    const studentId = Number(req.params.id);
    if (!Number.isInteger(studentId)) {
      res.status(400).json({ error: 'ID siswa tidak valid.' });
      return;
    }

    const target = db.prepare('SELECT id, role, name FROM users WHERE id = ?').get(studentId) as
      | { id: number; role: string; name: string }
      | undefined;

    if (!target || target.role !== 'student') {
      res.status(404).json({ error: 'Akun siswa/mahasiswa tidak ditemukan.' });
      return;
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(studentId);
    res.json({ ok: true, message: `Akun ${target.name} telah dihapus demi privasi dan keamanan kelas.` });
  });

  // Vite / Static Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IMPULSIA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start IMPULSIA server:', err);
  process.exit(1);
});
