/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Home,
  MessageSquareText,
  Users,
} from 'lucide-react';
import type {
  AppRoute,
  CbtAttempt,
  CbtQuestion,
  CommunityPost,
  FriendChallenge,
  SavedNote,
  StudentProfile,
  StudyPilotState,
  StudyPlan,
  TutorThread,
  WeaknessAnalysis,
} from './types';
import { DEFAULT_STATE } from './lib/sampleData';
import {
  computeTopicStats,
  generateShortCode,
  loadState,
  saveState,
} from './lib/storage';
import { OverviewView } from './components/OverviewView';
import { NotesView } from './components/NotesView';
import { CbtView } from './components/CbtView';
import { TutorView } from './components/TutorView';
import { PlannerView } from './components/PlannerView';
import { CommunityView } from './components/CommunityView';
import { PlansView } from './components/PlansView';

const NAV_LINKS: Array<{ id: AppRoute; label: string }> = [
  { id: 'notes', label: 'Note Lab' },
  { id: 'cbt', label: 'CBT Exam' },
  { id: 'tutor', label: 'AI Tutor' },
  { id: 'planner', label: 'Planner' },
  { id: 'community', label: 'Community' },
];

export default function App() {
  const [state, setState] = useState<StudyPilotState>(() => loadState());
  const [route, setRoute] = useState<AppRoute>('overview');
  const [communityTab, setCommunityTab] = useState<'challenges' | 'discussions'>('challenges');

  // Cross-module handoff state
  const [pendingSampleNoteId, setPendingSampleNoteId] = useState<string | null>(null);
  const [prefillCbtNote, setPrefillCbtNote] = useState<SavedNote | null>(null);
  const [incomingChallenge, setIncomingChallenge] = useState<FriendChallenge | null>(null);
  const [incomingTutorPrompt, setIncomingTutorPrompt] = useState<{
    subject: string;
    text: string;
  } | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (state.profile.liteMode) {
      document.documentElement.classList.add('lite-mode');
    } else {
      document.documentElement.classList.remove('lite-mode');
    }
  }, [state.profile.liteMode]);

  const topicStats = useMemo(() => computeTopicStats(state.attempts), [state.attempts]);

  const navigate = (
    target: AppRoute,
    options?: { communityTab?: 'challenges' | 'discussions' },
  ) => {
    if (options?.communityTab) {
      setCommunityTab(options.communityTab);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveNote = (note: SavedNote) => {
    setState((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      const nextNotes = exists
        ? prev.notes.map((n) => (n.id === note.id ? note : n))
        : [note, ...prev.notes];
      return { ...prev, notes: nextNotes };
    });
  };

  const handleDeleteNote = (noteId: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
  };

  const handleSaveAttempt = (attempt: CbtAttempt) => {
    setState((prev) => {
      const nextAttempts = [attempt, ...prev.attempts];
      let nextChallenges = prev.challenges;
      if (attempt.challengeCode) {
        nextChallenges = prev.challenges.map((ch) => {
          if (ch.code !== attempt.challengeCode) return ch;
          return {
            ...ch,
            leaderboard: [
              ...ch.leaderboard,
              {
                id: `lb-u-${Date.now()}`,
                name: prev.profile.name,
                institution: prev.profile.institution,
                score: attempt.score,
                total: attempt.total,
                percentage: attempt.percentage,
                timeSeconds: attempt.usedSeconds,
                isUser: true,
                completedAt: attempt.completedAt,
              },
            ],
          };
        });
      }
      return { ...prev, attempts: nextAttempts, challenges: nextChallenges };
    });
  };

  const handleCreateChallengeFromExam = (
    examTitle: string,
    subject: string,
    questions: CbtQuestion[],
    durationMinutes: number,
  ) => {
    const challenge: FriendChallenge = {
      id: `ch-${Date.now()}`,
      code: generateShortCode('SP'),
      title: examTitle,
      subject,
      createdBy: `${state.profile.name} (${state.profile.institution})`,
      timeLimitMinutes: durationMinutes,
      questions,
      leaderboard: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      challenges: [challenge, ...prev.challenges],
    }));
    navigate('community', { communityTab: 'challenges' });
  };

  const handleSaveThread = (thread: TutorThread) => {
    setState((prev) => {
      const exists = prev.tutorThreads.some((t) => t.id === thread.id);
      const nextThreads = exists
        ? prev.tutorThreads.map((t) => (t.id === thread.id ? thread : t))
        : [thread, ...prev.tutorThreads];
      return {
        ...prev,
        tutorThreads: nextThreads.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      };
    });
  };

  const handleDeleteThread = (threadId: string) => {
    setState((prev) => ({
      ...prev,
      tutorThreads: prev.tutorThreads.filter((t) => t.id !== threadId),
    }));
  };

  const handleSaveWeaknessAnalysis = (analysis: WeaknessAnalysis) => {
    setState((prev) => ({ ...prev, weaknessAnalysis: analysis }));
  };

  const handleSaveStudyPlan = (plan: StudyPlan) => {
    setState((prev) => ({ ...prev, studyPlan: plan }));
  };

  const handleToggleSession = (dayIndex: number, sessionId: string) => {
    setState((prev) => {
      if (!prev.studyPlan) return prev;
      const nextDays = prev.studyPlan.days.map((day, dIdx) => {
        if (dIdx !== dayIndex) return day;
        return {
          ...day,
          sessions: day.sessions.map((s) =>
            s.id === sessionId ? { ...s, completed: !s.completed } : s,
          ),
        };
      });
      return {
        ...prev,
        studyPlan: { ...prev.studyPlan, days: nextDays },
      };
    });
  };

  const handleAddChallenge = (challenge: FriendChallenge) => {
    setState((prev) => ({
      ...prev,
      challenges: [challenge, ...prev.challenges],
    }));
  };

  const handleAddPost = (post: CommunityPost) => {
    setState((prev) => ({
      ...prev,
      communityPosts: [post, ...prev.communityPosts],
    }));
  };

  const handleToggleUpvote = (postId: string) => {
    setState((prev) => ({
      ...prev,
      communityPosts: prev.communityPosts.map((p) => {
        if (p.id !== postId) return p;
        const already = Boolean(p.upvotedByUser);
        return {
          ...p,
          upvotedByUser: !already,
          upvotes: Math.max(0, p.upvotes + (already ? -1 : 1)),
        };
      }),
    }));
  };

  const handleAddReply = (postId: string, content: string, isAiHint = false) => {
    setState((prev) => ({
      ...prev,
      communityPosts: prev.communityPosts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          replies: [
            ...p.replies,
            {
              id: `rep-${Date.now()}`,
              author: isAiHint ? 'StudyPilot AI Hint' : prev.profile.name,
              institution: isAiHint ? 'Automated guidance' : prev.profile.institution,
              content,
              isAiHint,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      }),
    }));
  };

  const handleUpdateProfile = (profile: StudentProfile) => {
    setState((prev) => ({ ...prev, profile }));
  };

  const handleClearLocalData = () => {
    setState(DEFAULT_STATE);
    setRoute('overview');
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#DDE3E0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            StudyPilot
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]">
            {NAV_LINKS.map((link) => {
              const active = route === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#047857] underline decoration-[#047857] decoration-2 underline-offset-8'
                      : 'hover:text-[#0F172A]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => navigate('plans')}
            className="rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Plans &amp; Profile
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-20 sm:px-6 md:pb-12 lg:px-8">
        {route === 'overview' && (
          <OverviewView
            state={state}
            topicStats={topicStats}
            onNavigate={navigate}
            onQuickSampleNote={(sampleId) => {
              setPendingSampleNoteId(sampleId);
              navigate('notes');
            }}
          />
        )}

        {route === 'notes' && (
          <NotesView
            notes={state.notes}
            defaultLevel={state.profile.level}
            initialSampleId={pendingSampleNoteId}
            onClearInitialSample={() => setPendingSampleNoteId(null)}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onGenerateCbtFromNote={(note) => {
              setPrefillCbtNote(note);
              navigate('cbt');
            }}
            onAskTutorFromNote={(_title, subject, promptText) => {
              setIncomingTutorPrompt({ subject, text: promptText });
              navigate('tutor');
            }}
          />
        )}

        {route === 'cbt' && (
          <CbtView
            notes={state.notes}
            attempts={state.attempts}
            defaultLevel={state.profile.level}
            prefillNote={prefillCbtNote}
            onClearPrefillNote={() => setPrefillCbtNote(null)}
            incomingChallenge={incomingChallenge}
            onClearIncomingChallenge={() => setIncomingChallenge(null)}
            onSaveAttempt={handleSaveAttempt}
            onCreateChallengeFromExam={handleCreateChallengeFromExam}
            onAskTutor={(subject, prompt) => {
              setIncomingTutorPrompt({ subject, text: prompt });
              navigate('tutor');
            }}
          />
        )}

        {route === 'tutor' && (
          <TutorView
            threads={state.tutorThreads}
            defaultLevel={state.profile.level}
            incomingPrompt={incomingTutorPrompt}
            onClearIncomingPrompt={() => setIncomingTutorPrompt(null)}
            onSaveThread={handleSaveThread}
            onDeleteThread={handleDeleteThread}
          />
        )}

        {route === 'planner' && (
          <PlannerView
            topicStats={topicStats}
            weaknessAnalysis={state.weaknessAnalysis}
            studyPlan={state.studyPlan}
            onSaveWeaknessAnalysis={handleSaveWeaknessAnalysis}
            onSaveStudyPlan={handleSaveStudyPlan}
            onToggleSession={handleToggleSession}
            onNavigate={navigate}
          />
        )}

        {route === 'community' && (
          <CommunityView
            initialTab={communityTab}
            profile={state.profile}
            challenges={state.challenges}
            posts={state.communityPosts}
            onStartChallenge={(challenge) => {
              setIncomingChallenge(challenge);
              navigate('cbt');
            }}
            onAddChallenge={handleAddChallenge}
            onAddPost={handleAddPost}
            onToggleUpvote={handleToggleUpvote}
            onAddReply={handleAddReply}
          />
        )}

        {route === 'plans' && (
          <PlansView
            state={state}
            onUpdateProfile={handleUpdateProfile}
            onClearLocalData={handleClearLocalData}
          />
        )}
      </main>

      {/* Clean Quiet Footer (Desktop & Mobile) */}
      <footer className="hidden border-t border-[#DDE3E0] bg-white md:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-[#64748B] lg:px-8">
          <p>
            StudyPilot · Making quality personalised education accessible, understandable, and affordable.
          </p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('notes')} className="hover:text-[#0F172A] cursor-pointer">
              Note Lab
            </button>
            <button type="button" onClick={() => navigate('cbt')} className="hover:text-[#0F172A] cursor-pointer">
              CBT Simulator
            </button>
            <button type="button" onClick={() => navigate('tutor')} className="hover:text-[#0F172A] cursor-pointer">
              AI Tutor
            </button>
            <button type="button" onClick={() => navigate('plans')} className="hover:text-[#0F172A] cursor-pointer">
              Pricing &amp; Profile
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Compact Bottom Navigation (<= 56px tall, well under 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 flex h-14 items-center justify-around border-t border-[#DDE3E0] bg-white md:hidden"
      >
        {[
          { id: 'overview' as AppRoute, label: 'Home', icon: Home },
          { id: 'notes' as AppRoute, label: 'Notes', icon: BookOpen },
          { id: 'cbt' as AppRoute, label: 'CBT', icon: ClipboardCheck },
          { id: 'tutor' as AppRoute, label: 'Tutor', icon: MessageSquareText },
          { id: 'planner' as AppRoute, label: 'Plan', icon: CalendarClock },
          { id: 'community' as AppRoute, label: 'Peers', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium cursor-pointer ${
                active ? 'text-[#047857]' : 'text-[#64748B]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
