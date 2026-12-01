export type UserRole = 'student' | 'teacher';

export type AppView =
  | 'dashboard'
  | 'curriculum'
  | 'questionnaire'
  | 'chapter'
  | 'simulation'
  | 'game'
  | 'results'
  | 'discussion'
  | 'zoom'
  | 'teacher';

export interface UserProfile {
  id: number;
  role: UserRole;
  name: string;
  identifier: string;
  class_name: string;
  learning_style: 'Visual' | 'Auditori' | 'Kinestetik' | null;
  interest_topic: string | null;
  questionnaire_json: string | null;
  created_at: string;
}

export interface GradedEssayAnswer {
  questionId: string;
  question: string;
  answer: string;
  score: number;
  strength: string;
  improvement: string;
  feedback: string;
}

export interface EssaySubmission {
  chapter_id: number;
  phase: 'pretest' | 'posttest';
  total_score: number;
  overall_feedback: string;
  answers: GradedEssayAnswer[];
  submitted_at: string;
}

export interface ModuleProgress {
  chapter_id: number;
  video_watched: number;
  module_completed: number;
  simulation_completed: number;
  updated_at: string;
}

export interface GameScore {
  id: number;
  mode: string;
  score: number;
  correct_count: number;
  total_questions: number;
  played_at: string;
}

export interface UserBundle {
  user: UserProfile;
  essays: EssaySubmission[];
  progress: ModuleProgress[];
  gameScores: GameScore[];
}

export interface DiscussionReply {
  id: number;
  discussion_id: number;
  user_id: number | null;
  is_ai: number;
  author_name: string;
  author_role: string;
  body: string;
  created_at: string;
}

export interface DiscussionThread {
  id: number;
  user_id: number;
  chapter_tag: string;
  title: string;
  body: string;
  created_at: string;
  author_name: string;
  author_role: string;
  replies: DiscussionReply[];
}

export interface ZoomSession {
  id: number;
  teacher_id: number | null;
  teacher_name: string;
  title: string;
  chapter_topic: string;
  schedule_text: string;
  meeting_url: string;
  meeting_id: string;
  passcode: string;
  notes: string;
  created_at: string;
}

export interface FeedbackEntry {
  id: number;
  user_id: number;
  chapter_id: number;
  rating: number;
  comment: string;
  teacher_reply: string;
  created_at: string;
  student_name: string;
  student_identifier?: string;
  class_name?: string;
}

export interface StudentSummary {
  id: number;
  name: string;
  identifier: string;
  class_name: string;
  learning_style: string | null;
  interest_topic: string | null;
  created_at: string;
  essays: {
    chapter_id: number;
    phase: 'pretest' | 'posttest';
    total_score: number;
    overall_feedback: string;
    submitted_at: string;
  }[];
  progress: {
    chapter_id: number;
    video_watched: number;
    module_completed: number;
    simulation_completed: number;
  }[];
  bestGameScore: number | null;
  gameAttempts: number;
}
