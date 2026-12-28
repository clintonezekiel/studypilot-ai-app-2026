import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Loader2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  AppRoute,
  StudyPlan,
  TopicStat,
  WeaknessAnalysis,
} from '../types';
import { formatRelativeDate, postJson } from '../lib/storage';

interface PlannerViewProps {
  topicStats: TopicStat[];
  weaknessAnalysis: WeaknessAnalysis | null;
  studyPlan: StudyPlan | null;
  onSaveWeaknessAnalysis: (analysis: WeaknessAnalysis) => void;
  onSaveStudyPlan: (plan: StudyPlan) => void;
  onToggleSession: (dayIndex: number, sessionId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function PlannerView({
  topicStats,
  weaknessAnalysis,
  studyPlan,
  onSaveWeaknessAnalysis,
  onSaveStudyPlan,
  onToggleSession,
  onNavigate,
}: PlannerViewProps) {
  const weakTopics = topicStats.filter((t) => t.status === 'weak');
  const defaultSubjectText = Array.from(
    new Set(topicStats.map((t) => t.subject)),
  ).join(', ');

  const [examName, setExamName] = useState(studyPlan?.examName || 'Semester Examinations');
  const [examDate, setExamDate] = useState(studyPlan?.examDate || '');
  const [dailyHours, setDailyHours] = useState(studyPlan?.dailyHours || 2);
  const [subjectsInput, setSubjectsInput] = useState(
    defaultSubjectText || 'Mathematics, Physics, Chemistry, Use of English',
  );

  const [analyzing, setAnalyzing] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyzeWeaknesses = async () => {
    setError(null);
    setAnalyzing(true);
    try {
      const res = await postJson<{ analysis: Omit<WeaknessAnalysis, 'generatedAt'> }>(
        '/api/weakness/analyze',
        {
          topics: topicStats.map((t) => ({
            subject: t.subject,
            topic: t.topic,
            accuracy: t.accuracy,
            attempted: t.attempted,
          })),
        },
      );
      onSaveWeaknessAnalysis({
        ...res.analysis,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze weaknesses.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const subjects = subjectsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (subjects.length === 0) {
      setError('Enter at least one subject separated by commas.');
      return;
    }

    setPlanning(true);
    try {
      const res = await postJson<{
        plan: {
          planTitle: string;
          strategyNote: string;
          days: Array<{
            dayLabel: string;
            focusTheme: string;
            sessions: Array<{
              subject: string;
              topic: string;
              activityType: 'Deep Study' | 'Quick Lesson' | 'CBT Practice' | 'Revision';
              durationMinutes: number;
            }>;
          }>;
        };
      }>('/api/planner/generate', {
        examName: examName.trim() || 'Upcoming Examinations',
        examDate,
        dailyHours,
        subjects,
        weakTopics: weakTopics.map((w) => `${w.subject} - ${w.topic}`),
      });

      const hydratedPlan: StudyPlan = {
        id: `plan-${Date.now()}`,
        planTitle: res.plan.planTitle || `${examName} Study Plan`,
        examName: examName.trim() || 'Upcoming Examinations',
        examDate,
        dailyHours,
        strategyNote: res.plan.strategyNote || '',
        days: (res.plan.days || []).map((day, dIdx) => ({
          ...day,
          sessions: (day.sessions || []).map((s, sIdx) => ({
            ...s,
            id: `sess-${dIdx}-${sIdx}-${Date.now()}`,
            completed: false,
          })),
        })),
        createdAt: new Date().toISOString(),
      };
      onSaveStudyPlan(hydratedPlan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate study plan.');
    } finally {
      setPlanning(false);
    }
  };

  const totalSessions = studyPlan
    ? studyPlan.days.reduce((sum, d) => sum + d.sessions.length, 0)
    : 0;
  const completedSessions = studyPlan
    ? studyPlan.days.reduce((sum, d) => sum + d.sessions.filter((s) => s.completed).length, 0)
    : 0;
  const planPct = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  return (
    <div className="space-y-12 pb-12">
      <header className="space-y-1.5 border-b border-[#DDE3E0] pb-6">
        <p className="text-sm font-medium text-[#047857]">Weakness Detector &amp; Personalised Study Planner</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          Diagnostics &amp; Study Plan
        </h1>
        <p className="max-w-2xl text-[15px] text-[#475569]">
          Track which topics cost you the most marks in CBT exams, then turn those gaps into a realistic 7-day study schedule built around your free hours.
        </p>
      </header>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Section 1: Weakness Detector */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              Weakness Detector
            </h2>
            <p className="text-sm text-[#475569]">
              Automatically computed from every completed CBT session in your history.
            </p>
          </div>
          {topicStats.length > 0 && (
            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyzeWeaknesses}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <TrendingUp className="h-4 w-4" />
              )}
              {analyzing ? 'Analyzing Results…' : 'Get AI Remediation Plan'}
            </button>
          )}
        </div>

        {topicStats.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#DDE3E0] bg-white p-6 md:flex-row md:items-center">
            <div className="space-y-1">
              <p className="font-display text-lg font-semibold text-[#0F172A]">
                No CBT data to diagnose yet
              </p>
              <p className="text-sm text-[#475569]">
                Complete at least one timed quiz in the CBT Exam Studio so StudyPilot can pinpoint your weak topics.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cbt')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
            >
              Take Diagnostic CBT
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-xl border border-[#DDE3E0] bg-white lg:col-span-7">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DDE3E0] bg-[#F8FAF9] text-xs font-medium text-[#64748B]">
                    <tr>
                      <th className="px-5 py-3">Topic</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3 text-right">Accuracy</th>
                      <th className="px-5 py-3 text-right">Standing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F0]">
                    {topicStats.map((t) => (
                      <tr key={t.key} className="hover:bg-[#F8FAF9]">
                        <td className="px-5 py-3.5 font-medium text-[#0F172A]">{t.topic}</td>
                        <td className="px-4 py-3.5 text-[#475569]">{t.subject}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#0F172A]">
                          {t.accuracy}%{' '}
                          <span className="text-xs text-[#94A3B8]">
                            ({t.correct}/{t.attempted})
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {t.status === 'weak' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C]">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Weak
                            </span>
                          ) : t.status === 'developing' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                              Developing
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Strong
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 lg:col-span-5">
              {weaknessAnalysis ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                      AI Coaching Summary
                    </h3>
                    <span className="text-xs text-[#64748B]">
                      {formatRelativeDate(weaknessAnalysis.generatedAt)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#334155]">
                    {weaknessAnalysis.overallAssessment}
                  </p>
                  <div className="space-y-3 border-t border-[#EEF2F0] pt-4">
                    {weaknessAnalysis.priorityActions.map((act, idx) => (
                      <div key={idx} className="space-y-1 rounded-lg bg-[#F8FAF9] p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#0F172A]">{act.topic}</p>
                          <span className="font-mono text-xs text-[#047857] shrink-0">
                            {act.suggestedDrillMinutes}m drill
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">{act.whyItMatters}</p>
                        <p className="text-xs font-medium text-[#334155] pt-0.5">{act.nextStep}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-[#475569] border-t border-[#EEF2F0] pt-3">
                    <span className="font-semibold text-[#0F172A]">Method tip: </span>
                    {weaknessAnalysis.studyMethodTip}
                  </p>
                </div>
              ) : (
                <div className="flex h-full flex-col justify-center space-y-3 py-6">
                  <Sparkles className="h-6 w-6 text-[#047857]" />
                  <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                    Get prioritized remediation advice
                  </h3>
                  <p className="text-sm leading-relaxed text-[#475569]">
                    Click “Get AI Remediation Plan” to receive focused study drills targeting your lowest-scoring topics first.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Personalised Study Planner */}
      <section className="space-y-6 border-t border-[#DDE3E0] pt-10">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Personalised 7-Day Study Planner
          </h2>
          <p className="text-sm text-[#475569]">
            Balances deep study, quick lessons, and timed CBT drills around your exam date and realistic daily hours.
          </p>
        </div>

        <form
          onSubmit={handleGeneratePlan}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[#DDE3E0] bg-white p-6 md:grid-cols-12 md:items-end"
        >
          <div className="space-y-1.5 md:col-span-3">
            <label htmlFor="plan-exam" className="block text-xs font-medium text-[#475569]">
              Target exam
            </label>
            <input
              id="plan-exam"
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="e.g. JAMB UTME / 200L Finals"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="plan-date" className="block text-xs font-medium text-[#475569]">
              Exam date (optional)
            </label>
            <input
              id="plan-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="plan-hours" className="block text-xs font-medium text-[#475569]">
              Daily study time
            </label>
            <select
              id="plan-hours"
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm"
            >
              {[1, 2, 3, 4, 5, 6].map((h) => (
                <option key={h} value={h}>
                  {h} {h === 1 ? 'hour' : 'hours'} / day
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <label htmlFor="plan-subjects" className="block text-xs font-medium text-[#475569]">
              Subjects (comma-separated)
            </label>
            <input
              id="plan-subjects"
              type="text"
              value={subjectsInput}
              onChange={(e) => setSubjectsInput(e.target.value)}
              placeholder="Maths, Physics, Chemistry"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={planning}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {planning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CalendarClock className="h-4 w-4" />
              )}
              {planning ? 'Building…' : 'Build Plan'}
            </button>
          </div>
        </form>

        {studyPlan && (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                    {studyPlan.planTitle}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {studyPlan.dailyHours}h/day
                    {studyPlan.examDate ? ` · Target date: ${studyPlan.examDate}` : ''}
                    {' · '}Updated {formatRelativeDate(studyPlan.createdAt)}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#047857]">
                  {completedSessions}/{totalSessions} done ({planPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F0]">
                <div
                  className="h-full bg-[#047857] transition-all duration-300"
                  style={{ width: `${planPct}%` }}
                />
              </div>
              {studyPlan.strategyNote && (
                <p className="text-sm leading-relaxed text-[#475569]">{studyPlan.strategyNote}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {studyPlan.days.map((day, dIdx) => (
                <div
                  key={dIdx}
                  className="flex flex-col rounded-xl border border-[#DDE3E0] bg-white p-5"
                >
                  <div className="mb-4 border-b border-[#EEF2F0] pb-3">
                    <p className="font-display text-base font-semibold text-[#0F172A]">
                      {day.dayLabel}
                    </p>
                    <p className="text-xs text-[#64748B]">{day.focusTheme}</p>
                  </div>

                  <ul className="space-y-2.5 flex-1">
                    {day.sessions.map((sess) => (
                      <li key={sess.id}>
                        <button
                          type="button"
                          onClick={() => onToggleSession(dIdx, sess.id)}
                          className={`flex w-full items-start gap-2.5 rounded-lg p-2.5 text-left transition-colors cursor-pointer ${
                            sess.completed
                              ? 'bg-[#ECFDF5]/60 text-[#64748B]'
                              : 'bg-[#F8FAF9] hover:bg-[#EEF2F0] text-[#0F172A]'
                          }`}
                        >
                          {sess.completed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium leading-snug ${
                                sess.completed ? 'line-through' : ''
                              }`}
                            >
                              {sess.topic}
                            </p>
                            <p className="mt-0.5 text-xs text-[#64748B]">
                              {sess.subject} · {sess.activityType} · {sess.durationMinutes}m
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
