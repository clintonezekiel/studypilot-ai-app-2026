import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Share2,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  AcademicLevel,
  CbtAttempt,
  CbtQuestion,
  FriendChallenge,
  SavedNote,
} from '../types';
import {
  fileToBase64,
  formatRelativeDate,
  formatTimer,
  postJson,
} from '../lib/storage';

interface ActiveExam {
  examTitle: string;
  subject: string;
  questions: CbtQuestion[];
  durationSeconds: number;
  challengeCode?: string;
}

interface CbtViewProps {
  notes: SavedNote[];
  attempts: CbtAttempt[];
  defaultLevel: AcademicLevel;
  prefillNote?: SavedNote | null;
  onClearPrefillNote?: () => void;
  incomingChallenge?: FriendChallenge | null;
  onClearIncomingChallenge?: () => void;
  onSaveAttempt: (attempt: CbtAttempt) => void;
  onCreateChallengeFromExam: (examTitle: string, subject: string, questions: CbtQuestion[], durationMinutes: number) => void;
  onAskTutor: (subject: string, prompt: string) => void;
}

const LEVELS: AcademicLevel[] = [
  'Secondary (WAEC / JAMB)',
  'Polytechnic / College (ND / HND)',
  'University (Undergraduate)',
  'Postgraduate / Professional',
];

const QUICK_TOPICS = [
  { subject: 'Mathematics', topic: 'Logarithms, Indices & Quadratic Equations' },
  { subject: 'Physics', topic: 'Newton’s Laws, Work, Energy & Power' },
  { subject: 'Chemistry', topic: 'Atomic Structure, Bonding & Mole Concept' },
  { subject: 'Economics', topic: 'Price Elasticity, Demand & Market Structures' },
  { subject: 'Biology', topic: 'Cellular Respiration & Genetics' },
  { subject: 'Use of English', topic: 'Comprehension, Concord & Clause Structure' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function CbtView({
  notes,
  attempts,
  defaultLevel,
  prefillNote,
  onClearPrefillNote,
  incomingChallenge,
  onClearIncomingChallenge,
  onSaveAttempt,
  onCreateChallengeFromExam,
  onAskTutor,
}: CbtViewProps) {
  // Phase state
  const [phase, setPhase] = useState<'setup' | 'exam' | 'report'>('setup');

  // Setup state
  const [sourceMode, setSourceMode] = useState<'topic' | 'note' | 'material'>('topic');
  const [selectedNoteId, setSelectedNoteId] = useState<string>(notes[0]?.id ?? '');
  const [subject, setSubject] = useState('Economics');
  const [topic, setTopic] = useState('Price Elasticity of Demand & Market Structures');
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [level, setLevel] = useState<AcademicLevel>(defaultLevel);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active exam state
  const [activeExam, setActiveExam] = useState<ActiveExam | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  // Report state
  const [activeReport, setActiveReport] = useState<CbtAttempt | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const examStartRef = useRef<number>(Date.now());

  // Handle prefilled note from Note Lab
  useEffect(() => {
    if (prefillNote) {
      setSourceMode('note');
      setSelectedNoteId(prefillNote.id);
      setSubject(prefillNote.subject);
      setTopic(prefillNote.title);
      setLevel(prefillNote.level);
      setPhase('setup');
      setError(null);
      onClearPrefillNote?.();
    }
  }, [prefillNote, onClearPrefillNote]);

  // Handle incoming Friend Challenge launch
  useEffect(() => {
    if (incomingChallenge) {
      const durationSec = Math.max(60, incomingChallenge.timeLimitMinutes * 60);
      setActiveExam({
        examTitle: incomingChallenge.title,
        subject: incomingChallenge.subject,
        questions: incomingChallenge.questions,
        durationSeconds: durationSec,
        challengeCode: incomingChallenge.code,
      });
      setAnswers({});
      setFlagged({});
      setCurrentIndex(0);
      setSecondsLeft(durationSec);
      setConfirmSubmit(false);
      examStartRef.current = Date.now();
      setPhase('exam');
      onClearIncomingChallenge?.();
    }
  }, [incomingChallenge, onClearIncomingChallenge]);

  const submitExam = useCallback(() => {
    if (!activeExam) return;
    const usedSeconds = Math.min(
      activeExam.durationSeconds,
      Math.max(1, Math.round((Date.now() - examStartRef.current) / 1000)),
    );
    let score = 0;
    for (const q of activeExam.questions) {
      if (answers[q.id] === q.correctIndex) score += 1;
    }
    const total = activeExam.questions.length;
    const attempt: CbtAttempt = {
      id: `att-${Date.now()}`,
      examTitle: activeExam.examTitle,
      subject: activeExam.subject,
      questions: activeExam.questions,
      answers,
      score,
      total,
      percentage: Math.round((score / Math.max(1, total)) * 100),
      durationSeconds: activeExam.durationSeconds,
      usedSeconds,
      challengeCode: activeExam.challengeCode,
      completedAt: new Date().toISOString(),
    };
    onSaveAttempt(attempt);
    setActiveReport(attempt);
    setConfirmSubmit(false);
    setPhase('report');
  }, [activeExam, answers, onSaveAttempt]);

  // Live countdown timer during active exam
  useEffect(() => {
    if (phase !== 'exam' || !activeExam) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, activeExam]);

  useEffect(() => {
    if (phase === 'exam' && secondsLeft === 0 && activeExam) {
      submitExam();
    }
  }, [phase, secondsLeft, activeExam, submitExam]);

  // Keyboard shortcuts during exam
  useEffect(() => {
    if (phase !== 'exam' || !activeExam || confirmSubmit) return;
    const currentQ = activeExam.questions[currentIndex];
    if (!currentQ) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'a') setAnswers((prev) => ({ ...prev, [currentQ.id]: 0 }));
      else if (key === 'b') setAnswers((prev) => ({ ...prev, [currentQ.id]: 1 }));
      else if (key === 'c') setAnswers((prev) => ({ ...prev, [currentQ.id]: 2 }));
      else if (key === 'd') setAnswers((prev) => ({ ...prev, [currentQ.id]: 3 }));
      else if (key === 'f') setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
      else if (key === 'n' || e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(activeExam.questions.length - 1, i + 1));
      } else if (key === 'p' || e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, activeExam, currentIndex, confirmSubmit]);

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const payload: Record<string, unknown> = {
        count: questionCount,
        difficulty,
        level,
        subject: subject.trim() || 'General Studies',
        topic: topic.trim(),
      };

      if (sourceMode === 'note') {
        const note = notes.find((n) => n.id === selectedNoteId);
        if (!note) {
          throw new Error('Select a saved note first or switch to Topic mode.');
        }
        payload.subject = note.subject;
        payload.topic = note.title;
        payload.text = note.sourcePreview || note.explanation?.plainOverview || note.title;
      } else if (sourceMode === 'material') {
        if (selectedFile) {
          payload.fileName = selectedFile.name;
          payload.fileMimeType = selectedFile.type || '';
          payload.fileData = await fileToBase64(selectedFile);
        }
        if (pastedText.trim()) {
          payload.text = pastedText.trim();
        }
        if (!selectedFile && !pastedText.trim()) {
          throw new Error('Upload a document or paste lecture content first.');
        }
      } else if (!topic.trim()) {
        throw new Error('Enter a topic or pick one of the quick suggestions below.');
      }

      const res = await postJson<{
        examTitle: string;
        subject: string;
        questions: CbtQuestion[];
      }>('/api/cbt/generate', payload);

      const durationSec = Math.max(60, durationMinutes * 60);
      setActiveExam({
        examTitle: res.examTitle,
        subject: res.subject,
        questions: res.questions,
        durationSeconds: durationSec,
      });
      setAnswers({});
      setFlagged({});
      setCurrentIndex(0);
      setSecondsLeft(durationSec);
      setConfirmSubmit(false);
      examStartRef.current = Date.now();
      setPhase('exam');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate CBT questions.');
    } finally {
      setGenerating(false);
    }
  };

  if (phase === 'exam' && activeExam) {
    const currentQ = activeExam.questions[currentIndex];
    const answeredCount = Object.keys(answers).length;
    const flaggedCount = Object.values(flagged).filter(Boolean).length;
    const isLowTime = secondsLeft <= 120;

    return (
      <div className="space-y-6 pb-12">
        {/* Exam Top Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE3E0] bg-white px-5 py-4">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[#64748B]">
              {activeExam.subject}
              {activeExam.challengeCode ? ` · Challenge ${activeExam.challengeCode}` : ' · Examination Simulator'}
            </p>
            <h1 className="font-display text-lg font-bold text-[#0F172A]">{activeExam.examTitle}</h1>
          </div>

          <div className="flex items-center gap-4">
            <div
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-sm font-semibold tabular-nums ${
                isLowTime
                  ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#DDE3E0] bg-[#F6F8F7] text-[#0F172A]'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(secondsLeft)}</span>
              {isLowTime && <span className="text-xs font-sans font-medium">Low time</span>}
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
            >
              Submit Exam
            </button>
          </div>
        </div>

        {/* Inline Submit Confirmation */}
        {confirmSubmit && (
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="font-display text-base font-semibold text-[#92400E]">
                Submit your exam now?
              </p>
              <p className="text-sm text-[#78350F]">
                Answered {answeredCount} of {activeExam.questions.length} questions
                {flaggedCount > 0 ? ` · ${flaggedCount} flagged for review` : ''}.
                {answeredCount < activeExam.questions.length && ' Unanswered questions will be marked incorrect.'}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="rounded-lg border border-[#F59E0B] bg-white px-4 py-2 text-sm font-medium text-[#92400E] cursor-pointer"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Active Question Card */}
          <div className="space-y-6 rounded-xl border border-[#DDE3E0] bg-white p-6 md:p-8 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F0] pb-4">
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <span className="font-mono font-semibold text-[#0F172A]">
                  Question {currentIndex + 1} / {activeExam.questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentQ.topic}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQ.difficulty}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFlagged((prev) => ({
                    ...prev,
                    [currentQ.id]: !prev[currentQ.id],
                  }))
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  flagged[currentQ.id]
                    ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]'
                    : 'border-[#CBD5E1] text-[#475569] hover:bg-[#F6F8F7]'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged[currentQ.id] ? 'Flagged' : 'Flag for review'}
              </button>
            </div>

            <p className="text-lg font-medium leading-relaxed text-[#0F172A]">
              {currentQ.question}
            </p>

            <div className="space-y-3">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = answers[currentQ.id] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))}
                    className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#047857] bg-[#ECFDF5] text-[#064E3B]'
                        : 'border-[#DDE3E0] bg-white text-[#0F172A] hover:bg-[#F6F8F7]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                        isSelected
                          ? 'bg-[#047857] text-white'
                          : 'bg-[#EEF2F0] text-[#475569]'
                      }`}
                    >
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="text-[15px] leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F0] pt-5">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#EEF2F0] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <span className="hidden text-xs text-[#94A3B8] sm:inline">
                Shortcuts: A–D select · N/P navigate · F flag
              </span>

              {currentIndex < activeExam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(activeExam.questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
                >
                  Finish &amp; Review
                </button>
              )}
            </div>
          </div>

          {/* Question Palette Grid */}
          <aside className="space-y-4 rounded-xl border border-[#DDE3E0] bg-white p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                Question Navigator
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#64748B]">
                {answeredCount}/{activeExam.questions.length} done
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeExam.questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isFlagged = Boolean(flagged[q.id]);
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ''}${isFlagged ? ', flagged' : ''}`}
                    className={`relative flex h-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : isFlagged
                        ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]'
                        : isAnswered
                        ? 'border-[#047857]/40 bg-[#ECFDF5] text-[#064E3B]'
                        : 'border-[#DDE3E0] bg-white text-[#475569] hover:bg-[#F6F8F7]'
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && !isCurrent && (
                      <span className="sr-only">flagged</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 border-t border-[#EEF2F0] pt-4 text-xs text-[#64748B]">
              <p>Active: dark outline · Answered: green · Flagged: amber · Empty: white</p>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if (phase === 'report' && activeReport) {
    // Topic breakdown inside this exam
    const topicBreakdownMap = new Map<string, { correct: number; total: number }>();
    for (const q of activeReport.questions) {
      const entry = topicBreakdownMap.get(q.topic) ?? { correct: 0, total: 0 };
      entry.total += 1;
      if (activeReport.answers[q.id] === q.correctIndex) entry.correct += 1;
      topicBreakdownMap.set(q.topic, entry);
    }
    const topicBreakdown = Array.from(topicBreakdownMap.entries()).map(([t, v]) => ({
      topic: t,
      ...v,
      pct: Math.round((v.correct / Math.max(1, v.total)) * 100),
    }));

    return (
      <div className="space-y-8 pb-12">
        <header className="flex flex-col justify-between gap-4 border-b border-[#DDE3E0] pb-6 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-[#047857]">
              Performance Report · {activeReport.subject}
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0F172A]">
              {activeReport.examTitle}
            </h1>
            <p className="text-xs text-[#64748B]">
              Completed {formatRelativeDate(activeReport.completedAt)} · Time used {formatTimer(activeReport.usedSeconds)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onCreateChallengeFromExam(
                  activeReport.examTitle,
                  activeReport.subject,
                  activeReport.questions,
                  Math.max(5, Math.round(activeReport.durationSeconds / 60)),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#EEF2F0] whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              Challenge Friends
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveReport(null);
                setPhase('setup');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              New CBT Exam
            </button>
          </div>
        </header>

        {/* Summary KPI row */}
        <section className="grid grid-cols-2 divide-y divide-[#DDE3E0] rounded-xl border border-[#DDE3E0] bg-white md:grid-cols-4 md:divide-x md:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Score</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
              {activeReport.score}/{activeReport.total}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Accuracy</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
              {activeReport.percentage}%
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Time Used</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A]">
              {formatTimer(activeReport.usedSeconds)}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-[#64748B]">Standing</p>
            <p className="mt-1 font-display text-xl font-semibold text-[#0F172A]">
              {activeReport.percentage >= 75
                ? 'Exam Ready'
                : activeReport.percentage >= 50
                ? 'Developing'
                : 'Needs Review'}
            </p>
          </div>
        </section>

        {/* Topic accuracy */}
        <section className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Accuracy by Topic
          </h2>
          <div className="space-y-4">
            {topicBreakdown.map((item) => {
              const barColor =
                item.pct >= 75
                  ? 'bg-[#047857]'
                  : item.pct >= 50
                  ? 'bg-[#D97706]'
                  : 'bg-[#DC2626]';
              const label =
                item.pct >= 75 ? 'Strong' : item.pct >= 50 ? 'Developing' : 'Weak';
              return (
                <div key={item.topic} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[#0F172A]">{item.topic}</span>
                    <span className="font-mono text-xs tabular-nums text-[#475569]">
                      {item.correct}/{item.total} ({item.pct}%) · {label}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F0]">
                    <div className={`h-full ${barColor}`} style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Question-by-question review */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#0F172A]">
            Detailed Answer Review
          </h2>
          <div className="space-y-4">
            {activeReport.questions.map((q, idx) => {
              const chosen = activeReport.answers[q.id];
              const isCorrect = chosen === q.correctIndex;
              const isUnanswered = chosen === undefined;
              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-[#047857]">
                          <CheckCircle2 className="h-4 w-4" />
                          Correct
                        </span>
                      ) : isUnanswered ? (
                        <span className="inline-flex items-center gap-1 text-[#B45309]">
                          <AlertTriangle className="h-4 w-4" />
                          Unanswered
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B91C1C]">
                          <XCircle className="h-4 w-4" />
                          Incorrect
                        </span>
                      )}
                      <span className="text-[#94A3B8]">·</span>
                      <span className="font-normal text-[#64748B]">
                        Q{idx + 1} · {q.topic} · {q.difficulty}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutor(
                          activeReport.subject,
                          `Please walk me through this CBT question step by step:\n\n"${q.question}"\n\nOptions:\n${q.options
                            .map((o, i) => `${OPTION_LETTERS[i]}. ${o}`)
                            .join('\n')}\n\n${
                            !isUnanswered
                              ? `I picked ${OPTION_LETTERS[chosen]} (${q.options[chosen]}), but the correct answer is ${OPTION_LETTERS[q.correctIndex]}. Why?`
                              : `I skipped this one. How do I recognize and solve it quickly next time?`
                          }`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Ask AI Tutor
                    </button>
                  </div>

                  <p className="text-[16px] font-medium leading-relaxed text-[#0F172A]">
                    {q.question}
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isRight = optIdx === q.correctIndex;
                      const isPickedWrong = chosen === optIdx && !isRight;
                      return (
                        <div
                          key={optIdx}
                          className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
                            isRight
                              ? 'border-[#047857]/40 bg-[#ECFDF5] text-[#064E3B]'
                              : isPickedWrong
                              ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                              : 'border-[#EEF2F0] bg-[#F8FAF9] text-[#475569]'
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold pt-0.5">
                            {OPTION_LETTERS[optIdx]}.
                          </span>
                          <span className="flex-1">{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-lg bg-[#F6F8F7] p-4 text-sm leading-relaxed text-[#334155]">
                    <span className="font-semibold text-[#0F172A]">Explanation: </span>
                    {q.explanation}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Setup Phase
  return (
    <div className="space-y-10 pb-12">
      <header className="space-y-1.5 border-b border-[#DDE3E0] pb-6">
        <p className="text-sm font-medium text-[#047857]">AI CBT Question Generator &amp; Examination Simulator</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          CBT Exam Studio
        </h1>
        <p className="max-w-2xl text-[15px] text-[#475569]">
          Generate exam-grade multiple-choice questions that test real understanding, practice under a realistic countdown timer, and receive detailed explanations.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="space-y-6 rounded-xl border border-[#DDE3E0] bg-white p-6 md:p-8 lg:col-span-8">
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Source Segmented Control */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#334155]">Question source</p>
            <div className="inline-flex flex-wrap rounded-lg bg-[#EEF2F0] p-1">
              {[
                { id: 'topic', label: 'Course / Topic' },
                { id: 'note', label: `Saved Note (${notes.length})` },
                { id: 'material', label: 'Upload / Paste' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSourceMode(tab.id as 'topic' | 'note' | 'material')}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    sourceMode === tab.id
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {sourceMode === 'topic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="cbt-subject" className="block text-sm font-medium text-[#334155]">
                    Subject / Course
                  </label>
                  <input
                    id="cbt-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Physics, CHM 101, Government"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cbt-topic" className="block text-sm font-medium text-[#334155]">
                    Topic focus
                  </label>
                  <input
                    id="cbt-topic"
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Thermodynamics, Elasticity, Algebra"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#64748B]">Quick exam topics:</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TOPICS.map((qt) => (
                    <button
                      key={qt.topic}
                      type="button"
                      onClick={() => {
                        setSubject(qt.subject);
                        setTopic(qt.topic);
                      }}
                      className="rounded-lg border border-[#DDE3E0] bg-[#F8FAF9] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
                    >
                      {qt.subject}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {sourceMode === 'note' && (
            <div className="space-y-2">
              {notes.length === 0 ? (
                <p className="rounded-lg bg-[#F6F8F7] p-4 text-sm text-[#475569]">
                  You haven’t saved any notes yet. Visit Note Lab to explain a handout, or switch to Topic / Upload mode above.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="cbt-note-select" className="block text-sm font-medium text-[#334155]">
                    Choose a saved lecture note
                  </label>
                  <select
                    id="cbt-note-select"
                    value={selectedNoteId}
                    onChange={(e) => setSelectedNoteId(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  >
                    {notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title} ({n.subject})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {sourceMode === 'material' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAF9] p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <Upload className="h-5 w-5 text-[#047857]" />
                  <span className="text-sm text-[#334155]">
                    {selectedFile ? selectedFile.name : 'Upload PDF, Word (.docx), or TXT handout'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#EEF2F0] cursor-pointer"
                >
                  Choose File
                </button>
              </div>
              <textarea
                rows={5}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Or paste your course notes directly here..."
                className="w-full rounded-lg border border-[#CBD5E1] p-3.5 text-sm focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
            </div>
          )}

          {/* Exam Configuration */}
          <div className="grid grid-cols-2 gap-4 border-t border-[#EEF2F0] pt-5 sm:grid-cols-4">
            <div className="space-y-1.5">
              <label htmlFor="cbt-count" className="block text-xs font-medium text-[#475569]">
                Questions
              </label>
              <select
                id="cbt-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums"
              >
                {[5, 10, 15, 20].map((c) => (
                  <option key={c} value={c}>
                    {c} MCQs
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cbt-diff" className="block text-xs font-medium text-[#475569]">
                Difficulty
              </label>
              <select
                id="cbt-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              >
                <option value="Mixed">Mixed</option>
                <option value="Foundational">Foundational</option>
                <option value="Standard">Standard</option>
                <option value="Challenging">Challenging</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cbt-time" className="block text-xs font-medium text-[#475569]">
                Timer
              </label>
              <select
                id="cbt-time"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums"
              >
                {[5, 10, 15, 20, 30, 45].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cbt-level" className="block text-xs font-medium text-[#475569]">
                Level
              </label>
              <select
                id="cbt-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as AcademicLevel)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
              >
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 sm:w-auto cursor-pointer"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {generating ? 'Generating Exam Questions…' : 'Generate & Start CBT Exam'}
          </button>
        </section>

        {/* Recent Attempts History */}
        <aside className="rounded-xl border border-[#DDE3E0] bg-white p-5 lg:col-span-4">
          <h2 className="mb-3 font-display text-base font-semibold text-[#0F172A]">
            Recent CBT History ({attempts.length})
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm leading-relaxed text-[#64748B]">
              Every completed CBT exam is saved here and feeds directly into your Weakness Detector.
            </p>
          ) : (
            <ul className="divide-y divide-[#EEF2F0]">
              {attempts.slice(0, 8).map((att) => (
                <li key={att.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReport(att);
                      setPhase('report');
                    }}
                    className="flex w-full items-start justify-between gap-3 text-left transition-colors hover:text-[#047857] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#0F172A]">{att.examTitle}</p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {att.subject} · {formatRelativeDate(att.completedAt)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#0F172A] shrink-0">
                      {att.percentage}%
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
