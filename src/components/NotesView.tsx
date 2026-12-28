import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Plus,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import type {
  AcademicLevel,
  NoteExplanation,
  QuickLesson,
  SavedNote,
} from '../types';
import { SAMPLE_LECTURE_NOTES } from '../lib/sampleData';
import { fileToBase64, formatRelativeDate, postJson } from '../lib/storage';

interface NotesViewProps {
  notes: SavedNote[];
  defaultLevel: AcademicLevel;
  initialSampleId?: string | null;
  onClearInitialSample?: () => void;
  onSaveNote: (note: SavedNote) => void;
  onDeleteNote: (noteId: string) => void;
  onGenerateCbtFromNote: (note: SavedNote) => void;
  onAskTutorFromNote: (title: string, subject: string, promptText: string) => void;
}

const LEVELS: AcademicLevel[] = [
  'Secondary (WAEC / JAMB)',
  'Polytechnic / College (ND / HND)',
  'University (Undergraduate)',
  'Postgraduate / Professional',
];

export function NotesView({
  notes,
  defaultLevel,
  initialSampleId,
  onClearInitialSample,
  onSaveNote,
  onDeleteNote,
  onGenerateCbtFromNote,
  onAskTutorFromNote,
}: NotesViewProps) {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id ?? null);
  const [resultTab, setResultTab] = useState<'deep' | 'quick'>('deep');

  // Input form state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState<AcademicLevel>(defaultLevel);
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [quickMinutes, setQuickMinutes] = useState<2 | 5 | 10>(5);

  const [isComposing, setIsComposing] = useState(notes.length === 0);
  const [loadingMode, setLoadingMode] = useState<'deep' | 'quick' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Interactive Quick Learning card state
  const [cardIndex, setCardIndex] = useState(0);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [masteredCards, setMasteredCards] = useState<Record<number, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeNote = notes.find((n) => n.id === selectedNoteId) ?? null;

  useEffect(() => {
    if (initialSampleId) {
      const sample = SAMPLE_LECTURE_NOTES.find((s) => s.id === initialSampleId);
      if (sample) {
        setTitle(sample.title);
        setSubject(sample.subject);
        setLevel(sample.level);
        setPastedText(sample.text);
        setSelectedFile(null);
        setIsComposing(true);
        setError(null);
      }
      onClearInitialSample?.();
    }
  }, [initialSampleId, onClearInitialSample]);

  useEffect(() => {
    setCardIndex(0);
    setRevealAnswer(false);
    setMasteredCards({});
  }, [selectedNoteId, resultTab]);

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_LECTURE_NOTES.find((s) => s.id === sampleId);
    if (!sample) return;
    setTitle(sample.title);
    setSubject(sample.subject);
    setLevel(sample.level);
    setPastedText(sample.text);
    setSelectedFile(null);
    setIsComposing(true);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds the 10 MB upload limit. Try splitting long textbooks by chapter.');
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    setError(null);
  };

  const buildPayload = async (overrideText?: string) => {
    const payload: Record<string, unknown> = {
      title: title.trim(),
      subject: subject.trim(),
      level,
      text: overrideText ?? pastedText.trim(),
    };
    if (selectedFile && !overrideText) {
      payload.fileName = selectedFile.name;
      payload.fileMimeType = selectedFile.type || '';
      payload.fileData = await fileToBase64(selectedFile);
    }
    return payload;
  };

  const handleExplain = async (existingNote?: SavedNote) => {
    setError(null);
    setLoadingMode('deep');
    try {
      const payload = existingNote
        ? {
            title: existingNote.title,
            subject: existingNote.subject,
            level: existingNote.level,
            text: existingNote.sourcePreview,
          }
        : await buildPayload();

      const res = await postJson<{ explanation: NoteExplanation; sourcePreview: string }>(
        '/api/notes/explain',
        payload,
      );

      if (existingNote) {
        const updated: SavedNote = {
          ...existingNote,
          title: res.explanation.title || existingNote.title,
          subject: res.explanation.subject || existingNote.subject,
          explanation: res.explanation,
        };
        onSaveNote(updated);
        setSelectedNoteId(updated.id);
      } else {
        const created: SavedNote = {
          id: `note-${Date.now()}`,
          title: res.explanation.title || title.trim() || 'Untitled Lecture Note',
          subject: res.explanation.subject || subject.trim() || 'General Studies',
          level,
          sourcePreview: res.sourcePreview || pastedText.slice(0, 6000),
          fileName: selectedFile?.name,
          explanation: res.explanation,
          createdAt: new Date().toISOString(),
        };
        onSaveNote(created);
        setSelectedNoteId(created.id);
      }
      setIsComposing(false);
      setResultTab('deep');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to explain note.');
    } finally {
      setLoadingMode(null);
    }
  };

  const handleQuickLesson = async (existingNote?: SavedNote) => {
    setError(null);
    setLoadingMode('quick');
    try {
      const payload = existingNote
        ? {
            title: existingNote.title,
            subject: existingNote.subject,
            level: existingNote.level,
            text: existingNote.sourcePreview,
            minutes: quickMinutes,
          }
        : { ...(await buildPayload()), minutes: quickMinutes };

      const res = await postJson<{ quickLesson: QuickLesson; sourcePreview: string }>(
        '/api/notes/quick-lesson',
        payload,
      );

      if (existingNote) {
        const updated: SavedNote = {
          ...existingNote,
          quickLesson: res.quickLesson,
        };
        onSaveNote(updated);
        setSelectedNoteId(updated.id);
      } else {
        const created: SavedNote = {
          id: `note-${Date.now()}`,
          title: res.quickLesson.title || title.trim() || 'Quick Study Lesson',
          subject: res.quickLesson.subject || subject.trim() || 'General Studies',
          level,
          sourcePreview: res.sourcePreview || pastedText.slice(0, 6000),
          fileName: selectedFile?.name,
          quickLesson: res.quickLesson,
          createdAt: new Date().toISOString(),
        };
        onSaveNote(created);
        setSelectedNoteId(created.id);
      }
      setIsComposing(false);
      setResultTab('quick');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build quick lesson.');
    } finally {
      setLoadingMode(null);
    }
  };

  const quickCards = activeNote?.quickLesson?.cards ?? [];
  const currentCard = quickCards[cardIndex];
  const masteredCount = Object.values(masteredCards).filter(Boolean).length;

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col justify-between gap-4 border-b border-[#DDE3E0] pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-[#047857]">AI Note Explainer &amp; Quick Learning Mode</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Note Lab
          </h1>
          <p className="max-w-2xl text-[15px] text-[#475569]">
            Upload PDFs, Word (.docx) handouts, textbook photos, or paste notes to receive simple, rigorous explanations and 2–10 minute micro-lessons.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsComposing(true);
            setError(null);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Lecture Note
        </button>
      </header>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Sidebar: Saved Library & Quick Samples */}
        <aside className="space-y-6 lg:col-span-4 xl:col-span-3">
          <div className="rounded-xl border border-[#DDE3E0] bg-white p-4">
            <h2 className="mb-3 font-display text-sm font-semibold text-[#0F172A]">
              Saved Notes ({notes.length})
            </h2>
            {notes.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#64748B]">
                Your explained notes and quick lessons will appear here for offline revision.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF2F0]">
                {notes.map((note) => {
                  const selected = !isComposing && activeNote?.id === note.id;
                  return (
                    <li key={note.id} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedNoteId(note.id);
                            setIsComposing(false);
                            setError(null);
                            if (note.explanation) setResultTab('deep');
                            else if (note.quickLesson) setResultTab('quick');
                          }}
                          className={`flex-1 rounded-lg p-2 text-left transition-colors cursor-pointer ${
                            selected ? 'bg-[#ECFDF5] text-[#064E3B]' : 'hover:bg-[#F6F8F7] text-[#0F172A]'
                          }`}
                        >
                          <p className="line-clamp-2 text-sm font-medium leading-snug">{note.title}</p>
                          <p className="mt-1 text-xs text-[#64748B]">
                            {note.subject} · {formatRelativeDate(note.createdAt)}
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${note.title}`}
                          onClick={() => {
                            onDeleteNote(note.id);
                            if (selectedNoteId === note.id) {
                              setSelectedNoteId(null);
                              setIsComposing(true);
                            }
                          }}
                          className="mt-2 rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#DDE3E0] bg-white p-4">
            <h2 className="mb-1 font-display text-sm font-semibold text-[#0F172A]">
              Try Sample Course Notes
            </h2>
            <p className="mb-3 text-xs text-[#64748B]">
              One-click handouts from common Nigerian university &amp; WAEC courses.
            </p>
            <div className="space-y-1.5">
              {SAMPLE_LECTURE_NOTES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(sample.id)}
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-transparent px-2.5 py-2 text-left text-xs transition-colors hover:border-[#DDE3E0] hover:bg-[#F6F8F7] cursor-pointer"
                >
                  <div>
                    <p className="font-medium text-[#0F172A]">{sample.title}</p>
                    <p className="mt-0.5 text-[#64748B]">{sample.subject}</p>
                  </div>
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="space-y-6 lg:col-span-8 xl:col-span-9">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {isComposing || !activeNote ? (
            <div className="space-y-6 rounded-xl border border-[#DDE3E0] bg-white p-6 md:p-8">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                  Upload or paste your study material
                </h2>
                <p className="text-sm text-[#475569]">
                  Supported: PDF, Word (.docx), TXT, Markdown, or a clear photo of textbook notes (max 10 MB).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-1">
                  <label htmlFor="note-title" className="block text-sm font-medium text-[#334155]">
                    Title (optional)
                  </label>
                  <input
                    id="note-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Thermodynamics Ch. 3"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-1">
                  <label htmlFor="note-subject" className="block text-sm font-medium text-[#334155]">
                    Subject (optional)
                  </label>
                  <input
                    id="note-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Physics, Economics"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-1">
                  <label htmlFor="note-level" className="block text-sm font-medium text-[#334155]">
                    Academic level
                  </label>
                  <select
                    id="note-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as AcademicLevel)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                  >
                    {LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* File Upload Zone */}
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAF9] p-5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDE3E0] bg-white text-[#047857]">
                      {selectedFile ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">
                        {selectedFile ? selectedFile.name : 'Attach a document or lecture handout'}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {selectedFile
                          ? `${(selectedFile.size / 1024).toFixed(0)} KB · Ready to analyse`
                          : 'PDF, Word (.docx), TXT, Markdown, JPG, PNG, or WEBP'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F0] whitespace-nowrap cursor-pointer"
                    >
                      {selectedFile ? 'Replace File' : 'Choose File'}
                    </button>
                    {selectedFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="note-textarea" className="block text-sm font-medium text-[#334155]">
                  Paste lecture notes or textbook passage
                </label>
                <textarea
                  id="note-textarea"
                  rows={8}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste your lecture notes here, or add specific instructions alongside your uploaded PDF/Word file..."
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white p-3.5 text-sm leading-relaxed text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                />
              </div>

              {/* Action Bar */}
              <div className="flex flex-col justify-between gap-4 border-t border-[#EEF2F0] pt-5 md:flex-row md:items-center">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#64748B]">Quick lesson length:</span>
                  <div className="inline-flex rounded-lg bg-[#EEF2F0] p-1">
                    {([2, 5, 10] as const).map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setQuickMinutes(min)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          quickMinutes === min
                            ? 'bg-white text-[#0F172A] shadow-sm'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        {min} min
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={loadingMode !== null}
                    onClick={() => handleQuickLesson()}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F0] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {loadingMode === 'quick' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4 text-[#047857]" />
                    )}
                    {loadingMode === 'quick' ? 'Building Lesson…' : `Quick ${quickMinutes}-Min Mode`}
                  </button>

                  <button
                    type="button"
                    disabled={loadingMode !== null}
                    onClick={() => handleExplain()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {loadingMode === 'deep' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <BookOpen className="h-4 w-4" />
                    )}
                    {loadingMode === 'deep' ? 'Explaining Note…' : 'Explain Clearly'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Active Saved Note Workspace */
            <div className="space-y-6">
              <div className="rounded-xl border border-[#DDE3E0] bg-white p-6">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span>{activeNote.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeNote.level}</span>
                      {activeNote.fileName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{activeNote.fileName}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                      {activeNote.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onGenerateCbtFromNote(activeNote)}
                      className="rounded-lg bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
                    >
                      Generate CBT Questions
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutorFromNote(
                          activeNote.title,
                          activeNote.subject,
                          `Help me understand "${activeNote.title}" better. What is the single hardest part students usually get wrong in exams, and can you walk me through an example?`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#EEF2F0] whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Ask AI Tutor
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F0] pt-4">
                  <div className="inline-flex rounded-lg bg-[#EEF2F0] p-1">
                    <button
                      type="button"
                      onClick={() => setResultTab('deep')}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        resultTab === 'deep'
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      Deep Explanation
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultTab('quick')}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        resultTab === 'quick'
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      Quick Learning Mode
                    </button>
                  </div>

                  {resultTab === 'quick' && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#64748B]">Length:</span>
                      {([2, 5, 10] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setQuickMinutes(m)}
                          className={`rounded px-2 py-1 font-medium cursor-pointer ${
                            quickMinutes === m
                              ? 'bg-[#ECFDF5] text-[#064E3B]'
                              : 'text-[#64748B] hover:text-[#0F172A]'
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {resultTab === 'deep' ? (
                activeNote.explanation ? (
                  <div className="space-y-6">
                    {/* Overview */}
                    <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                          Plain-Language Overview
                        </h3>
                        <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                          <Clock className="h-3.5 w-3.5" />
                          {activeNote.explanation.estimatedReadMinutes} min read
                        </span>
                      </div>
                      <p className="text-[15px] leading-relaxed text-[#334155]">
                        {activeNote.explanation.plainOverview}
                      </p>
                    </div>

                    {/* Core Concepts */}
                    <div className="rounded-xl border border-[#DDE3E0] bg-white p-6">
                      <h3 className="mb-5 font-display text-lg font-semibold text-[#0F172A]">
                        Core Concepts Breakdown
                      </h3>
                      <div className="divide-y divide-[#EEF2F0]">
                        {activeNote.explanation.coreConcepts.map((concept, idx) => (
                          <article key={idx} className="space-y-3 py-5 first:pt-0 last:pb-0">
                            <h4 className="font-display text-base font-semibold text-[#0F172A]">
                              {String(idx + 1).padStart(2, '0')}. {concept.heading}
                            </h4>
                            <p className="text-[15px] leading-relaxed text-[#334155]">
                              {concept.simpleExplanation}
                            </p>
                            <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
                              <div className="rounded-lg bg-[#F6F8F7] p-4">
                                <p className="text-xs font-semibold text-[#047857]">Everyday analogy</p>
                                <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                                  {concept.analogy}
                                </p>
                              </div>
                              <div className="rounded-lg bg-[#F6F8F7] p-4">
                                <p className="text-xs font-semibold text-[#0F172A]">Academic precision</p>
                                <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                                  {concept.academicDetail}
                                </p>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>

                    {/* Formulas & Key Terms */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-4">
                        <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                          Key Terms Glossary
                        </h3>
                        <dl className="divide-y divide-[#EEF2F0]">
                          {activeNote.explanation.keyTerms.map((item, idx) => (
                            <div key={idx} className="py-3 first:pt-0 last:pb-0">
                              <dt className="text-sm font-semibold text-[#0F172A]">{item.term}</dt>
                              <dd className="mt-1 text-sm leading-relaxed text-[#475569]">
                                {item.definition}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>

                      <div className="space-y-6">
                        {activeNote.explanation.formulasOrPrinciples.length > 0 && (
                          <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-3">
                            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                              Formulas &amp; Core Principles
                            </h3>
                            <ul className="space-y-2 font-mono text-[13px] leading-relaxed text-[#0F172A]">
                              {activeNote.explanation.formulasOrPrinciples.map((f, idx) => (
                                <li key={idx} className="rounded-lg bg-[#F6F8F7] px-3 py-2">
                                  {f}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-4">
                          <div>
                            <h3 className="font-display text-base font-semibold text-[#0F172A]">
                              Exam Tips
                            </h3>
                            <ul className="mt-2 space-y-2 text-sm text-[#334155]">
                              {activeNote.explanation.examTips.map((tip, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="border-t border-[#EEF2F0] pt-4">
                            <h3 className="font-display text-base font-semibold text-[#0F172A]">
                              Common Pitfalls to Avoid
                            </h3>
                            <ul className="mt-2 space-y-2 text-sm text-[#334155]">
                              {activeNote.explanation.commonMistakes.map((m, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                                  <span>{m}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#DDE3E0] bg-white p-8 text-center space-y-4">
                    <BookOpen className="mx-auto h-7 w-7 text-[#047857]" />
                    <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                      No Deep Explanation generated yet
                    </h3>
                    <p className="mx-auto max-w-md text-sm text-[#475569]">
                      Generate a full plain-language breakdown with analogies, key terms, and exam pitfalls from this saved note.
                    </p>
                    <button
                      type="button"
                      disabled={loadingMode !== null}
                      onClick={() => handleExplain(activeNote)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
                    >
                      {loadingMode === 'deep' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                      {loadingMode === 'deep' ? 'Explaining…' : 'Generate Deep Explanation'}
                    </button>
                  </div>
                )
              ) : activeNote.quickLesson ? (
                <div className="space-y-6">
                  {/* Micro-Lesson Header + Progress */}
                  <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[#047857]">
                        {activeNote.quickLesson.durationMinutes}-minute Quick Learning Session
                      </p>
                      <span className="font-mono text-xs tabular-nums text-[#64748B]">
                        Mastered {masteredCount} / {quickCards.length} cards
                      </span>
                    </div>
                    <p className="text-[15px] text-[#334155]">{activeNote.quickLesson.hook}</p>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F0]">
                      <div
                        className="h-full bg-[#047857] transition-all duration-300"
                        style={{
                          width: `${quickCards.length > 0 ? Math.round(((cardIndex + 1) / quickCards.length) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Interactive Lesson Card */}
                  {currentCard && (
                    <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 md:p-8 space-y-6">
                      <div className="flex items-center justify-between text-xs text-[#64748B]">
                        <span className="font-mono tabular-nums">
                          Card {cardIndex + 1} of {quickCards.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMasteredCards((prev) => ({
                              ...prev,
                              [cardIndex]: !prev[cardIndex],
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            masteredCards[cardIndex]
                              ? 'border-[#047857] bg-[#ECFDF5] text-[#064E3B]'
                              : 'border-[#CBD5E1] text-[#475569] hover:bg-[#F6F8F7]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {masteredCards[cardIndex] ? 'Understood' : 'Mark understood'}
                        </button>
                      </div>

                      <div className="space-y-3">
                        <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                          {currentCard.stepTitle}
                        </h3>
                        <p className="text-[16px] leading-relaxed text-[#334155]">
                          {currentCard.coreIdea}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#F6F8F7] p-4">
                        <p className="text-xs font-semibold text-[#047857]">Memory anchor</p>
                        <p className="mt-1 text-sm leading-relaxed text-[#0F172A]">
                          {currentCard.memoryAnchor}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-[#EEF2F0] pt-5">
                        <p className="text-sm font-semibold text-[#0F172A]">
                          Active recall check: {currentCard.checkQuestion}
                        </p>
                        {revealAnswer ? (
                          <div className="rounded-lg bg-[#ECFDF5] p-4 text-sm leading-relaxed text-[#064E3B]">
                            {currentCard.checkAnswer}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRevealAnswer(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EEF2F0] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Reveal answer
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-[#EEF2F0] pt-5">
                        <button
                          type="button"
                          disabled={cardIndex === 0}
                          onClick={() => {
                            setCardIndex((i) => Math.max(0, i - 1));
                            setRevealAnswer(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#EEF2F0] disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={cardIndex >= quickCards.length - 1}
                          onClick={() => {
                            setCardIndex((i) => Math.min(quickCards.length - 1, i + 1));
                            setRevealAnswer(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-40 cursor-pointer"
                        >
                          Next Card
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Three-Point Summary */}
                  <div className="rounded-xl border border-[#DDE3E0] bg-white p-6 space-y-3">
                    <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                      3-Point Exam Summary
                    </h3>
                    <ol className="space-y-2.5 text-sm leading-relaxed text-[#334155]">
                      {activeNote.quickLesson.threePointSummary.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="font-mono text-xs font-semibold text-[#047857] pt-0.5">
                            0{idx + 1}
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="pt-3">
                      <button
                        type="button"
                        disabled={loadingMode !== null}
                        onClick={() => handleQuickLesson(activeNote)}
                        className="text-xs font-semibold text-[#047857] hover:underline cursor-pointer"
                      >
                        {loadingMode === 'quick' ? 'Regenerating…' : `Regenerate as ${quickMinutes}-min lesson`}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#DDE3E0] bg-white p-8 text-center space-y-4">
                  <Zap className="mx-auto h-7 w-7 text-[#047857]" />
                  <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                    Convert this note into a {quickMinutes}-minute Quick Lesson
                  </h3>
                  <p className="mx-auto max-w-md text-sm text-[#475569]">
                    StudyPilot distils the material into bite-sized micro-lesson cards with memory anchors and active-recall checks.
                  </p>
                  <button
                    type="button"
                    disabled={loadingMode !== null}
                    onClick={() => handleQuickLesson(activeNote)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
                  >
                    {loadingMode === 'quick' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4" />
                    )}
                    {loadingMode === 'quick' ? 'Creating Quick Lesson…' : `Build ${quickMinutes}-Min Lesson`}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
