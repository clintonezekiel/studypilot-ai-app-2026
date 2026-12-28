import type { CbtAttempt, StudyPilotState, TopicStat } from '../types';
import { DEFAULT_STATE } from './sampleData';

const STORAGE_KEY = 'studypilot_state_v1';

export function loadState(): StudyPilotState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyPilotState>;
    return {
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      tutorThreads: Array.isArray(parsed.tutorThreads) ? parsed.tutorThreads : [],
      studyPlan: parsed.studyPlan ?? null,
      weaknessAnalysis: parsed.weaknessAnalysis ?? null,
      challenges: Array.isArray(parsed.challenges) && parsed.challenges.length > 0 ? parsed.challenges : DEFAULT_STATE.challenges,
      communityPosts:
        Array.isArray(parsed.communityPosts) && parsed.communityPosts.length > 0
          ? parsed.communityPosts
          : DEFAULT_STATE.communityPosts,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: StudyPilotState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors on older mobile browsers gracefully
  }
}

export function computeTopicStats(attempts: CbtAttempt[]): TopicStat[] {
  const map = new Map<string, { subject: string; topic: string; correct: number; attempted: number }>();

  for (const attempt of attempts) {
    for (const q of attempt.questions) {
      const subject = attempt.subject || 'General';
      const topic = q.topic || subject;
      const key = `${subject}::${topic}`;
      const existing = map.get(key) ?? { subject, topic, correct: 0, attempted: 0 };
      existing.attempted += 1;
      if (attempt.answers[q.id] === q.correctIndex) {
        existing.correct += 1;
      }
      map.set(key, existing);
    }
  }

  return Array.from(map.entries())
    .map(([key, v]) => {
      const accuracy = Math.round((v.correct / Math.max(1, v.attempted)) * 100);
      const status: TopicStat['status'] =
        accuracy >= 75 ? 'strong' : accuracy >= 50 ? 'developing' : 'weak';
      return { key, ...v, accuracy, status };
    })
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted);
}

export function computeAverageAccuracy(attempts: CbtAttempt[]): number {
  if (attempts.length === 0) return 0;
  const totalScore = attempts.reduce((sum, a) => sum + a.score, 0);
  const totalQuestions = attempts.reduce((sum, a) => sum + a.total, 0);
  if (totalQuestions === 0) return 0;
  return Math.round((totalScore / totalQuestions) * 100);
}

export function computeStudyStreakDays(state: StudyPilotState): number {
  const dates = new Set<string>();
  for (const n of state.notes) dates.add(n.createdAt.slice(0, 10));
  for (const a of state.attempts) dates.add(a.completedAt.slice(0, 10));
  for (const t of state.tutorThreads) dates.add(t.updatedAt.slice(0, 10));
  if (dates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 60; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (dates.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function generateShortCode(prefix = 'SP'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let body = '';
  for (let i = 0; i < 4; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${body}`;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}). Please try again.`);
  }
  return data;
}
