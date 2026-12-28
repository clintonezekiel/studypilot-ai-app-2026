export type AppRoute = 'overview' | 'notes' | 'cbt' | 'tutor' | 'planner' | 'community' | 'plans';

export type AcademicLevel =
  | 'Secondary (WAEC / JAMB)'
  | 'Polytechnic / College (ND / HND)'
  | 'University (Undergraduate)'
  | 'Postgraduate / Professional';

export type PlanTier = 'free' | 'premium' | 'institutional';

export interface CoreConcept {
  heading: string;
  simpleExplanation: string;
  analogy: string;
  academicDetail: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface NoteExplanation {
  title: string;
  subject: string;
  plainOverview: string;
  coreConcepts: CoreConcept[];
  keyTerms: KeyTerm[];
  formulasOrPrinciples: string[];
  examTips: string[];
  commonMistakes: string[];
  estimatedReadMinutes: number;
}

export interface QuickLessonCard {
  stepTitle: string;
  coreIdea: string;
  memoryAnchor: string;
  checkQuestion: string;
  checkAnswer: string;
}

export interface QuickLesson {
  title: string;
  subject: string;
  durationMinutes: number;
  hook: string;
  cards: QuickLessonCard[];
  threePointSummary: string[];
}

export interface SavedNote {
  id: string;
  title: string;
  subject: string;
  level: AcademicLevel;
  sourcePreview: string;
  fileName?: string;
  explanation?: NoteExplanation;
  quickLesson?: QuickLesson;
  createdAt: string;
}

export type DifficultyLevel = 'Foundational' | 'Standard' | 'Challenging';

export interface CbtQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: DifficultyLevel;
  topic: string;
  cognitiveLevel: string;
}

export interface CbtAttempt {
  id: string;
  examTitle: string;
  subject: string;
  questions: CbtQuestion[];
  answers: Record<string, number>;
  score: number;
  total: number;
  percentage: number;
  durationSeconds: number;
  usedSeconds: number;
  challengeCode?: string;
  completedAt: string;
}

export interface TopicStat {
  key: string;
  subject: string;
  topic: string;
  correct: number;
  attempted: number;
  accuracy: number;
  status: 'strong' | 'developing' | 'weak';
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imagePreview?: string;
  timestamp: string;
}

export interface TutorThread {
  id: string;
  title: string;
  subject: string;
  level: AcademicLevel;
  style: string;
  messages: TutorMessage[];
  updatedAt: string;
}

export interface WeaknessAnalysis {
  overallAssessment: string;
  priorityActions: Array<{
    topic: string;
    whyItMatters: string;
    nextStep: string;
    suggestedDrillMinutes: number;
  }>;
  studyMethodTip: string;
  generatedAt: string;
}

export interface StudySession {
  id: string;
  subject: string;
  topic: string;
  activityType: 'Deep Study' | 'Quick Lesson' | 'CBT Practice' | 'Revision';
  durationMinutes: number;
  completed: boolean;
}

export interface StudyDay {
  dayLabel: string;
  focusTheme: string;
  sessions: StudySession[];
}

export interface StudyPlan {
  id: string;
  planTitle: string;
  examName: string;
  examDate: string;
  dailyHours: number;
  strategyNote: string;
  days: StudyDay[];
  createdAt: string;
}

export interface ChallengeEntry {
  id: string;
  name: string;
  institution: string;
  score: number;
  total: number;
  percentage: number;
  timeSeconds: number;
  isUser?: boolean;
  completedAt: string;
}

export interface FriendChallenge {
  id: string;
  code: string;
  title: string;
  subject: string;
  createdBy: string;
  timeLimitMinutes: number;
  questions: CbtQuestion[];
  leaderboard: ChallengeEntry[];
  createdAt: string;
}

export interface CommunityReply {
  id: string;
  author: string;
  institution: string;
  content: string;
  isAiHint?: boolean;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  title: string;
  body: string;
  subject: string;
  author: string;
  institution: string;
  upvotes: number;
  upvotedByUser?: boolean;
  replies: CommunityReply[];
  createdAt: string;
}

export interface StudentProfile {
  name: string;
  institution: string;
  level: AcademicLevel;
  plan: PlanTier;
  liteMode: boolean;
}

export interface StudyPilotState {
  profile: StudentProfile;
  notes: SavedNote[];
  attempts: CbtAttempt[];
  tutorThreads: TutorThread[];
  studyPlan: StudyPlan | null;
  weaknessAnalysis: WeaknessAnalysis | null;
  challenges: FriendChallenge[];
  communityPosts: CommunityPost[];
}
