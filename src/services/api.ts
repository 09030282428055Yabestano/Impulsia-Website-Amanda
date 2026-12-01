import type {
  DiscussionThread,
  FeedbackEntry,
  StudentSummary,
  UserBundle,
  UserRole,
  ZoomSession,
} from '../types/app';

// Session token held strictly in memory (never stored in localStorage/sessionStorage)
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const api = {
  getBootstrapStatus: () =>
    apiFetch<{ hasTeacher: boolean; requiresAccessCode: boolean }>('/api/auth/bootstrap-status'),

  register: (payload: {
    role: UserRole;
    name: string;
    identifier: string;
    className: string;
    password: string;
    accessCode?: string;
  }) =>
    apiFetch<{ token: string } & UserBundle>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string; role: UserRole }) =>
    apiFetch<{ token: string } & UserBundle>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getMe: () => apiFetch<UserBundle>('/api/me'),

  saveQuestionnaire: (payload: {
    learningStyle: 'Visual' | 'Auditori' | 'Kinestetik';
    interestTopic: string;
    answers: Record<string, string>;
  }) =>
    apiFetch<UserBundle>('/api/questionnaire', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProgress: (payload: {
    chapterId: number;
    videoWatched?: boolean;
    moduleCompleted?: boolean;
    simulationCompleted?: boolean;
  }) =>
    apiFetch<UserBundle>('/api/progress', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveGameScore: (payload: {
    mode: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
  }) =>
    apiFetch<UserBundle>('/api/game-score', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  gradeEssay: (payload: {
    chapterId: number;
    phase: 'pretest' | 'posttest';
    items: { questionId: string; question: string; rubric: string; answer: string }[];
  }) =>
    apiFetch<{ submission: UserBundle['essays'][number] } & UserBundle>('/api/ai/grade-essay', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  chatAi: (payload: {
    message: string;
    chapterContext: string;
    history: { role: 'user' | 'ai'; text: string }[];
  }) =>
    apiFetch<{ reply: string }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOverallAiFeedback: () =>
    apiFetch<{ summary: string }>('/api/ai/overall-feedback', {
      method: 'POST',
    }),

  getDiscussions: () => apiFetch<{ discussions: DiscussionThread[] }>('/api/discussions'),

  createDiscussion: (payload: { chapterTag: string; title: string; body: string }) =>
    apiFetch<{ id: number }>('/api/discussions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  replyDiscussion: (id: number, body: string) =>
    apiFetch<{ ok: boolean }>(`/api/discussions/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  aiReplyDiscussion: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/discussions/${id}/ai-reply`, {
      method: 'POST',
    }),

  getZoomSessions: () => apiFetch<{ sessions: ZoomSession[] }>('/api/zoom'),

  createZoomSession: (payload: {
    title: string;
    chapterTopic: string;
    scheduleText: string;
    meetingUrl: string;
    meetingId: string;
    passcode: string;
    notes: string;
  }) =>
    apiFetch<{ ok: boolean }>('/api/zoom', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteZoomSession: (id: number) =>
    apiFetch<{ ok: boolean }>(`/api/zoom/${id}`, {
      method: 'DELETE',
    }),

  getFeedback: () => apiFetch<{ entries: FeedbackEntry[] }>('/api/feedback'),

  submitFeedback: (payload: { chapterId: number; rating: number; comment: string }) =>
    apiFetch<{ ok: boolean }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  replyFeedback: (id: number, reply: string) =>
    apiFetch<{ ok: boolean }>(`/api/feedback/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply }),
    }),

  getTeacherStudents: () => apiFetch<{ students: StudentSummary[] }>('/api/teacher/students'),

  resetStudentPassword: (studentId: number, newPassword: string) =>
    apiFetch<{ ok: boolean; message: string }>(`/api/teacher/students/${studentId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  deleteStudent: (studentId: number) =>
    apiFetch<{ ok: boolean; message: string }>(`/api/teacher/students/${studentId}`, {
      method: 'DELETE',
    }),
};
