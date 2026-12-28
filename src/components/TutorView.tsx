import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  MessageSquareText,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { AcademicLevel, TutorMessage, TutorThread } from '../types';
import { fileToBase64, formatRelativeDate, postJson } from '../lib/storage';
import { RichText } from './RichText';

interface TutorViewProps {
  threads: TutorThread[];
  defaultLevel: AcademicLevel;
  incomingPrompt?: { subject: string; text: string } | null;
  onClearIncomingPrompt?: () => void;
  onSaveThread: (thread: TutorThread) => void;
  onDeleteThread: (threadId: string) => void;
}

const LEVELS: AcademicLevel[] = [
  'Secondary (WAEC / JAMB)',
  'Polytechnic / College (ND / HND)',
  'University (Undergraduate)',
  'Postgraduate / Professional',
];

const STYLES = [
  'Step-by-step',
  'Everyday examples',
  'Socratic hints',
  'Exam-ready summary',
];

const STARTER_QUESTIONS = [
  {
    subject: 'Mathematics',
    prompt: 'Explain how to solve quadratic equations by completing the square, with one worked example.',
  },
  {
    subject: 'Physics',
    prompt: 'Why does an object on an inclined plane have normal reaction N = mg cos θ instead of mg?',
  },
  {
    subject: 'Economics',
    prompt: 'Use a simple Nigerian market example to explain the difference between a shift in demand and movement along the curve.',
  },
  {
    subject: 'Chemistry',
    prompt: 'Explain how to determine oxidation numbers quickly in redox equations.',
  },
];

export function TutorView({
  threads,
  defaultLevel,
  incomingPrompt,
  onClearIncomingPrompt,
  onSaveThread,
  onDeleteThread,
}: TutorViewProps) {
  const [activeThreadId, setActiveThreadId] = useState<string | null>(threads[0]?.id ?? null);
  const [level, setLevel] = useState<AcademicLevel>(defaultLevel);
  const [style, setStyle] = useState(STYLES[0]);
  const [subject, setSubject] = useState('');
  const [input, setInput] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  useEffect(() => {
    if (incomingPrompt) {
      setActiveThreadId(null);
      setSubject(incomingPrompt.subject);
      setInput(incomingPrompt.text);
      onClearIncomingPrompt?.();
    }
  }, [incomingPrompt, onClearIncomingPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.messages.length, loading]);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Attach a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10 MB.');
      return;
    }
    const b64 = await fileToBase64(file);
    setImageFile(file);
    setImagePreview(b64);
    setError(null);
  };

  const handleSend = async (overrideText?: string) => {
    const questionText = (overrideText ?? input).trim();
    if (!questionText && !imagePreview) return;
    if (loading) return;

    setError(null);
    setLoading(true);

    const userMsg: TutorMessage = {
      id: `m-u-${Date.now()}`,
      role: 'user',
      content: questionText || 'Please explain the attached problem image step by step.',
      imagePreview: imagePreview ?? undefined,
      timestamp: new Date().toISOString(),
    };

    const existingMessages = activeThread?.messages ?? [];
    const workingThread: TutorThread = activeThread
      ? {
          ...activeThread,
          level,
          style,
          subject: subject || activeThread.subject,
          messages: [...existingMessages, userMsg],
          updatedAt: new Date().toISOString(),
        }
      : {
          id: `thr-${Date.now()}`,
          title: questionText.slice(0, 56) || 'Image Problem Help',
          subject: subject || 'General Studies',
          level,
          style,
          messages: [userMsg],
          updatedAt: new Date().toISOString(),
        };

    // Persist user message immediately so the UI feels instant
    onSaveThread(workingThread);
    setActiveThreadId(workingThread.id);
    setInput('');
    const sendingImageData = imagePreview;
    const sendingMime = imageFile?.type || 'image/jpeg';
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      const historyForApi = existingMessages.slice(-12).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await postJson<{ reply: string }>('/api/tutor/chat', {
        message: questionText,
        level,
        style,
        subject: workingThread.subject,
        history: historyForApi,
        imageData: sendingImageData || undefined,
        imageMimeType: sendingImageData ? sendingMime : undefined,
      });

      const assistantMsg: TutorMessage = {
        id: `m-a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
      };

      onSaveThread({
        ...workingThread,
        messages: [...workingThread.messages, assistantMsg],
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI tutor right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col justify-between gap-4 border-b border-[#DDE3E0] pb-5 md:flex-row md:items-end">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[#047857]">Adaptive step-by-step academic tutoring</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            AI Personal Tutor
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveThreadId(null);
            setError(null);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#EEF2F0] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Session
        </button>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Saved Conversations */}
        <aside className="rounded-xl border border-[#DDE3E0] bg-white p-4 lg:col-span-4 xl:col-span-3">
          <h2 className="mb-3 font-display text-sm font-semibold text-[#0F172A]">
            Past Tutor Sessions ({threads.length})
          </h2>
          {threads.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#64748B]">
              Ask any question to start a saved session you can revisit before exams.
            </p>
          ) : (
            <ul className="divide-y divide-[#EEF2F0]">
              {threads.map((t) => {
                const selected = activeThread?.id === t.id;
                return (
                  <li key={t.id} className="py-1.5 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveThreadId(t.id);
                          setLevel(t.level);
                          setStyle(t.style);
                          setSubject(t.subject);
                          setError(null);
                        }}
                        className={`flex-1 rounded-lg p-2 text-left transition-colors cursor-pointer ${
                          selected ? 'bg-[#ECFDF5] text-[#064E3B]' : 'hover:bg-[#F6F8F7] text-[#0F172A]'
                        }`}
                      >
                        <p className="line-clamp-2 text-sm font-medium leading-snug">{t.title}</p>
                        <p className="mt-1 text-xs text-[#64748B]">
                          {t.subject} · {formatRelativeDate(t.updatedAt)}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete session ${t.title}`}
                        onClick={() => {
                          onDeleteThread(t.id);
                          if (activeThreadId === t.id) setActiveThreadId(null);
                        }}
                        className="mt-2 rounded p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Main Chat Surface */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-[#DDE3E0] bg-white lg:col-span-8 xl:col-span-9 min-h-[560px]">
          {/* Controls bar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-[#EEF2F0] bg-[#F8FAF9] px-4 py-3">
            <select
              aria-label="Academic level"
              value={level}
              onChange={(e) => setLevel(e.target.value as AcademicLevel)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              {LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>
            <select
              aria-label="Explanation style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              {STYLES.map((st) => (
                <option key={st} value={st}>
                  Style: {st}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (optional)"
              className="w-36 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] sm:w-44"
            />
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-5 overflow-y-auto p-5 md:p-6">
            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center space-y-6 py-8">
                <div className="max-w-lg space-y-2">
                  <MessageSquareText className="h-6 w-6 text-[#047857]" />
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                    What topic feels difficult today?
                  </h2>
                  <p className="text-sm leading-relaxed text-[#475569]">
                    Ask any question in plain English, or attach a photo of a handwritten equation or textbook page. StudyPilot explains step by step without jargon.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {STARTER_QUESTIONS.map((sq) => (
                    <button
                      key={sq.prompt}
                      type="button"
                      onClick={() => {
                        setSubject(sq.subject);
                        handleSend(sq.prompt);
                      }}
                      className="rounded-xl border border-[#DDE3E0] bg-[#F8FAF9] p-4 text-left transition-colors hover:border-[#047857]/50 hover:bg-white cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#047857]">{sq.subject}</p>
                      <p className="mt-1 text-sm leading-snug text-[#334155]">{sq.prompt}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3.5 md:max-w-[82%] ${
                      msg.role === 'user'
                        ? 'bg-[#0F172A] text-white'
                        : 'border border-[#EEF2F0] bg-[#F8FAF9] text-[#0F172A]'
                    }`}
                  >
                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="Attached study problem"
                        className="mb-3 max-h-56 rounded-lg object-contain"
                      />
                    )}
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{msg.content}</p>
                    ) : (
                      <RichText content={msg.content} />
                    )}
                    <p
                      className={`mt-2 text-[11px] ${
                        msg.role === 'user' ? 'text-slate-300' : 'text-[#94A3B8]'
                      }`}
                    >
                      {msg.role === 'user' ? 'You' : 'StudyPilot Tutor'} · {formatRelativeDate(msg.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2.5 rounded-xl border border-[#EEF2F0] bg-[#F8FAF9] px-4 py-3 text-sm text-[#475569] w-fit">
                <Loader2 className="h-4 w-4 animate-spin text-[#047857]" />
                <span>Thinking through the explanation…</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-[#EEF2F0] bg-white p-4">
            {imagePreview && (
              <div className="mb-3 inline-flex items-center gap-2 rounded-lg border border-[#DDE3E0] bg-[#F8FAF9] p-2">
                <img src={imagePreview} alt="Upload preview" className="h-12 w-12 rounded object-cover" />
                <span className="max-w-[160px] truncate text-xs text-[#334155]">
                  {imageFile?.name ?? 'Attached image'}
                </span>
                <button
                  type="button"
                  aria-label="Remove attached image"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="rounded p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2.5"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />
              <button
                type="button"
                aria-label="Attach photo of a problem"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#475569] transition-colors hover:bg-[#EEF2F0] hover:text-[#047857] cursor-pointer"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask a follow-up question or paste a problem..."
                className="max-h-36 flex-1 resize-none rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm leading-relaxed text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
              <button
                type="submit"
                disabled={loading || (!input.trim() && !imagePreview)}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-[#047857] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
