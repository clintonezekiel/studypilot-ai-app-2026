import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  MessageSquareText,
  Trophy,
  Users,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import type { AppRoute, StudyPilotState, TopicStat } from '../types';
import { IMAGES } from '../lib/sampleData';
import { computeAverageAccuracy, computeStudyStreakDays } from '../lib/storage';
import { EditorialImage } from './EditorialImage';

interface OverviewViewProps {
  state: StudyPilotState;
  topicStats: TopicStat[];
  onNavigate: (route: AppRoute, options?: { communityTab?: 'challenges' | 'discussions' }) => void;
  onQuickSampleNote: (sampleId: string) => void;
}

export function OverviewView({
  state,
  topicStats,
  onNavigate,
  onQuickSampleNote,
}: OverviewViewProps) {
  const avgAccuracy = computeAverageAccuracy(state.attempts);
  const streakDays = computeStudyStreakDays(state);
  const weakestTopic = topicStats.find((t) => t.status === 'weak') ?? topicStats[0] ?? null;
  const completedSessions = state.studyPlan
    ? state.studyPlan.days.reduce((sum, d) => sum + d.sessions.filter((s) => s.completed).length, 0)
    : 0;
  const totalSessions = state.studyPlan
    ? state.studyPlan.days.reduce((sum, d) => sum + d.sessions.length, 0)
    : 0;

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Split — Balanced 2-Column */}
      <section className="grid grid-cols-1 items-stretch gap-8 pt-4 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-between space-y-8 lg:col-span-6 lg:py-4">
          <div className="space-y-5">
            <p className="text-sm font-medium text-[#047857]">
              Personal AI tutor for university, polytechnic &amp; secondary learners
            </p>
            <h1 className="max-w-xl text-balance font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#0F172A]">
              Understand better. Learn faster. Score higher.
            </h1>
            <p className="max-w-lg text-[16px] leading-relaxed text-[#475569]">
              Turn lengthy lecture notes and PDFs into plain-language lessons, drill realistic timed CBT exams, pinpoint weak topics, and study smarter with your peers.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explain a Lecture Note
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cbt')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F0] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Take a Timed CBT
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
              <span>PDF &amp; Word (.docx) support</span>
              <span aria-hidden="true">·</span>
              <span>WAEC, JAMB &amp; university courses</span>
              <span aria-hidden="true">·</span>
              <span>Low-data friendly</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-[#DDE3E0] bg-white lg:min-h-[420px]">
            <EditorialImage
              src={IMAGES.heroDesk}
              alt="Nigerian university students studying together at a sunlit library desk with laptops and notebooks"
              fallbackTitle="Focused Academic Study"
              className="h-full w-full"
            />
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Live Progress Strip */}
      <section className="grid grid-cols-2 divide-y divide-[#DDE3E0] rounded-xl border border-[#DDE3E0] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-6">
          <p className="text-xs font-medium text-[#64748B]">Saved Notes</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#0F172A]">
            {state.notes.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {state.notes.length === 0 ? 'Upload PDF, Word, or text' : 'Ready for quick revision'}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#64748B]">CBT Exams Taken</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#0F172A]">
            {state.attempts.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {state.attempts.length === 0 ? 'Timed simulator available' : 'Auto-marked & reviewed'}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#64748B]">Average Accuracy</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#0F172A]">
            {state.attempts.length > 0 ? `${avgAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {weakestTopic ? `Lowest: ${weakestTopic.topic}` : 'Tracked across every topic'}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs font-medium text-[#64748B]">Study Streak</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#0F172A]">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {totalSessions > 0 ? `${completedSessions}/${totalSessions} plan sessions done` : 'Start a plan to stay consistent'}
          </p>
        </div>
      </section>

      {/* Recommended Next Step (Weakness-Aware) */}
      <section className="rounded-xl border border-[#DDE3E0] bg-white p-6 md:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#475569]">
              {weakestTopic && weakestTopic.status === 'weak' ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-[#B45309]" />
                  <span className="text-[#B45309]">Recommended Focus · Weakness Detector</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#047857]" />
                  <span className="text-[#047857]">Quick Start · Try a Nigerian Course Note</span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              {weakestTopic && weakestTopic.status === 'weak'
                ? `Strengthen ${weakestTopic.topic} (${weakestTopic.accuracy}% accuracy)`
                : 'See how StudyPilot turns dense notes into clear lessons'}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#475569]">
              {weakestTopic && weakestTopic.status === 'weak'
                ? `You got ${weakestTopic.correct} out of ${weakestTopic.attempted} questions right in ${weakestTopic.subject} — ${weakestTopic.topic}. Open the Weakness Detector for a tailored remediation action plan or drill a fresh quiz.`
                : 'No PDF handy? Load a pre-built university or WAEC lecture note below to test the AI Note Explainer and 2–10 minute Quick Learning Mode immediately.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            {weakestTopic && weakestTopic.status === 'weak' ? (
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Weakness Detector
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onQuickSampleNote('sample-eco-201')}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EEF2F0] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Load ECO 201
                </button>
                <button
                  type="button"
                  onClick={() => onQuickSampleNote('sample-phy-101')}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EEF2F0] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Load PHY 101
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Core Tools Editorial Grid */}
      <section className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-balance font-display text-3xl font-semibold tracking-tight text-[#0F172A]">
            Every study tool working together in one place
          </h2>
          <p className="text-[15px] leading-relaxed text-[#475569]">
            From decoding tough handouts before class to sitting realistic timed CBT mocks the week of exams.
          </p>
        </div>

        {/* Two featured photo-backed modules */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="group flex flex-col overflow-hidden rounded-xl border border-[#DDE3E0] bg-white text-left transition-colors hover:border-[#047857]/50 cursor-pointer"
          >
            <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#DDE3E0]">
              <EditorialImage
                src={IMAGES.noteExplainer}
                alt="Clean overhead desk with handwritten lecture notes, textbook diagrams, and tablet"
                fallbackTitle="AI Note Explainer"
                className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#64748B]">
                  PDF · Word (.docx) · Pasted Notes
                </p>
                <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                  AI Note Explainer &amp; Quick Learning Mode
                </h3>
                <p className="text-sm leading-relaxed text-[#475569]">
                  Break down dense handouts into plain-language explanations with everyday analogies, or switch to 2–10 minute micro-lessons and active-recall flashcards.
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857]">
                Open Note Lab <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cbt')}
            className="group flex flex-col overflow-hidden rounded-xl border border-[#DDE3E0] bg-white text-left transition-colors hover:border-[#047857]/50 cursor-pointer"
          >
            <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#DDE3E0]">
              <EditorialImage
                src={IMAGES.cbtSimulator}
                alt="Calm student desk with laptop and analog desk clock ready for computer-based exam practice"
                fallbackTitle="AI CBT Exam Simulator"
                className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#64748B]">
                  4 Options · Timed Mode · Detailed Explanations
                </p>
                <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                  AI CBT Generator &amp; Exam Simulator
                </h3>
                <p className="text-sm leading-relaxed text-[#475569]">
                  Generate understanding-focused MCQs directly from your uploaded course notes, take timed exams with question flagging, and review every incorrect choice.
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857]">
                Launch CBT Simulator <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </button>
        </div>

        {/* Clean divider-separated secondary modules */}
        <div className="grid grid-cols-1 divide-y divide-[#DDE3E0] rounded-xl border border-[#DDE3E0] bg-white md:grid-cols-2 md:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <button
            type="button"
            onClick={() => onNavigate('tutor')}
            className="flex flex-col justify-between p-6 text-left transition-colors hover:bg-[#F8FAF9] cursor-pointer"
          >
            <div className="space-y-2.5">
              <MessageSquareText className="h-5 w-5 text-[#047857]" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">AI Personal Tutor</h3>
              <p className="text-sm leading-relaxed text-[#475569]">
                Ask any academic question or snap a textbook problem for calm, step-by-step guidance adapted to your level.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-[#047857]">
              Ask a question <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="flex flex-col justify-between p-6 text-left transition-colors hover:bg-[#F8FAF9] cursor-pointer"
          >
            <div className="space-y-2.5">
              <CalendarClock className="h-5 w-5 text-[#047857]" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">Study Planner</h3>
              <p className="text-sm leading-relaxed text-[#475569]">
                Automatic Weakness Detector plus realistic 7-day study timetables built around your exam dates and free hours.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-[#047857]">
              Build schedule <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('community', { communityTab: 'challenges' })}
            className="flex flex-col justify-between p-6 text-left transition-colors hover:bg-[#F8FAF9] cursor-pointer"
          >
            <div className="space-y-2.5">
              <Trophy className="h-5 w-5 text-[#047857]" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">Friend Challenges</h3>
              <p className="text-sm leading-relaxed text-[#475569]">
                Create shareable CBT challenge codes, compete on leaderboards, and share your scores with classmates on WhatsApp.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-[#047857]">
              Join a sprint <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('community', { communityTab: 'discussions' })}
            className="flex flex-col justify-between p-6 text-left transition-colors hover:bg-[#F8FAF9] cursor-pointer"
          >
            <div className="space-y-2.5">
              <Users className="h-5 w-5 text-[#047857]" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">Study Community</h3>
              <p className="text-sm leading-relaxed text-[#475569]">
                Discuss difficult topics across Nigerian campuses, share exam tips, and request quick AI hints when stuck.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-[#047857]">
              Browse threads <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* Community Highlight Banner */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-[#DDE3E0] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-center space-y-5 p-8 lg:col-span-6 lg:p-10">
          <p className="text-sm font-medium text-[#047857]">Built for peer learning</p>
          <h2 className="text-balance font-display text-2xl font-semibold tracking-tight text-[#0F172A] md:text-3xl">
            Prepare together with friends across universities, polytechnics, and secondary schools
          </h2>
          <p className="text-sm leading-relaxed text-[#475569]">
            Turn any CBT set into a timed friend challenge with an instant invite code, or share hard exam questions in the discussion forum to compare clear explanations.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('community', { communityTab: 'challenges' })}
              className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Challenge Your Friends
            </button>
            <button
              type="button"
              onClick={() => onNavigate('community', { communityTab: 'discussions' })}
              className="rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F0] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Discussions
            </button>
          </div>
        </div>
        <div className="min-h-[240px] lg:col-span-6">
          <EditorialImage
            src={IMAGES.communityCircle}
            alt="Diverse African university students discussing notes together in a bright study lounge"
            fallbackTitle="Student Learning Community"
            className="h-full w-full"
          />
        </div>
      </section>

      {/* Freemium Plans Snapshot */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0F172A]">
              Accessible pricing for every student
            </h2>
            <p className="text-sm text-[#475569]">
              Start free today. Upgrade only when you need higher limits, deeper analytics, or campus-wide access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compare plans &amp; profile
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              tier: 'free',
              name: 'Free Plan',
              price: '₦0',
              cadence: 'forever',
              desc: 'Core AI note explanations, limited uploads, and starter CBT practice sets.',
              points: ['Plain-language note explanations', '2–10 min Quick Learning Mode', 'Timed CBT simulator basics'],
              icon: BookOpen,
            },
            {
              tier: 'premium',
              name: 'Student Premium',
              price: '₦2,500',
              cadence: 'per month',
              desc: 'Built for intensive JAMB, WAEC, and semester exam preparation.',
              points: ['Higher document & CBT limits', 'Full Weakness Detector coaching', 'Priority AI tutor & study plans'],
              icon: Zap,
            },
            {
              tier: 'institutional',
              name: 'Institutional',
              price: 'Custom',
              cadence: 'per campus',
              desc: 'Tailored packages for universities, polytechnics, colleges, and secondary schools.',
              points: ['Cohort & department CBT banks', 'Faculty onboarding & analytics', 'Dedicated low-data deployment'],
              icon: ClipboardCheck,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = state.profile.plan === item.tier;
            return (
              <div
                key={item.tier}
                className={`flex flex-col justify-between rounded-xl border bg-white p-6 ${
                  active ? 'border-[#047857]' : 'border-[#DDE3E0]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-[#047857]" />
                    {active && (
                      <span className="text-xs font-semibold text-[#047857]">Current plan</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#0F172A]">{item.name}</h3>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="font-display text-2xl font-bold tabular-nums text-[#0F172A]">
                        {item.price}
                      </span>
                      <span className="text-xs text-[#64748B]">/ {item.cadence}</span>
                    </div>
                  </div>
                  <p className="text-sm text-[#475569]">{item.desc}</p>
                  <ul className="space-y-2 text-sm text-[#334155]">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('plans')}
                  className="mt-6 w-full rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#EEF2F0] cursor-pointer"
                >
                  {active ? 'Manage preferences' : 'Preview plan'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
