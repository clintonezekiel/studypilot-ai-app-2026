import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import type {
  CbtQuestion,
  CommunityPost,
  FriendChallenge,
  StudentProfile,
} from '../types';
import {
  formatRelativeDate,
  formatTimer,
  generateShortCode,
  postJson,
} from '../lib/storage';

interface CommunityViewProps {
  initialTab?: 'challenges' | 'discussions';
  profile: StudentProfile;
  challenges: FriendChallenge[];
  posts: CommunityPost[];
  onStartChallenge: (challenge: FriendChallenge) => void;
  onAddChallenge: (challenge: FriendChallenge) => void;
  onAddPost: (post: CommunityPost) => void;
  onToggleUpvote: (postId: string) => void;
  onAddReply: (postId: string, content: string, isAiHint?: boolean) => void;
}

const SUBJECT_FILTERS = [
  'All',
  'Sciences',
  'Mathematics',
  'Engineering',
  'Social Sciences',
  'Law & Arts',
  'JAMB / WAEC',
];

export function CommunityView({
  initialTab = 'challenges',
  profile,
  challenges,
  posts,
  onStartChallenge,
  onAddChallenge,
  onAddPost,
  onToggleUpvote,
  onAddReply,
}: CommunityViewProps) {
  const [activeTab, setActiveTab] = useState<'challenges' | 'discussions'>(initialTab);

  // Challenges state
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showCreateChallenge, setShowCreateChallenge] = useState(false);
  const [newChTitle, setNewChTitle] = useState('');
  const [newChSubject, setNewChSubject] = useState('Physics');
  const [newChTopic, setNewChTopic] = useState('');
  const [newChMinutes, setNewChMinutes] = useState(5);
  const [creatingCh, setCreatingCh] = useState(false);
  const [createChError, setCreateChError] = useState<string | null>(null);

  // Discussions state
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [showNewPost, setShowNewPost] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postSubject, setPostSubject] = useState('Sciences');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [hintLoadingId, setHintLoadingId] = useState<string | null>(null);
  const [communityError, setCommunityError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    const cleaned = joinCode.trim().toUpperCase();
    const match = challenges.find((c) => c.code.toUpperCase() === cleaned);
    if (!match) {
      setJoinError(`No local challenge found with code "${cleaned}". Try SP-PHY7 or SP-ECO4, or create a new challenge below.`);
      return;
    }
    onStartChallenge(match);
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateChError(null);
    if (!newChTopic.trim()) {
      setCreateChError('Enter a topic so StudyPilot can generate challenge questions.');
      return;
    }
    setCreatingCh(true);
    try {
      const res = await postJson<{
        examTitle: string;
        subject: string;
        questions: CbtQuestion[];
      }>('/api/cbt/generate', {
        subject: newChSubject.trim() || 'General Studies',
        topic: newChTopic.trim(),
        count: 5,
        difficulty: 'Standard',
        level: profile.level,
      });
      const created: FriendChallenge = {
        id: `ch-${Date.now()}`,
        code: generateShortCode('SP'),
        title: newChTitle.trim() || res.examTitle,
        subject: res.subject || newChSubject,
        createdBy: `${profile.name} (${profile.institution})`,
        timeLimitMinutes: newChMinutes,
        questions: res.questions,
        leaderboard: [],
        createdAt: new Date().toISOString(),
      };
      onAddChallenge(created);
      setNewChTitle('');
      setNewChTopic('');
      setShowCreateChallenge(false);
    } catch (err) {
      setCreateChError(err instanceof Error ? err.message : 'Unable to create challenge.');
    } finally {
      setCreatingCh(false);
    }
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postBody.trim()) return;
    const post: CommunityPost = {
      id: `post-${Date.now()}`,
      title: postTitle.trim(),
      body: postBody.trim(),
      subject: postSubject,
      author: profile.name,
      institution: profile.institution,
      upvotes: 1,
      upvotedByUser: true,
      replies: [],
      createdAt: new Date().toISOString(),
    };
    onAddPost(post);
    setPostTitle('');
    setPostBody('');
    setShowNewPost(false);
  };

  const handleAiHint = async (post: CommunityPost) => {
    setCommunityError(null);
    setHintLoadingId(post.id);
    try {
      const res = await postJson<{ hint: string }>('/api/community/hint', {
        subject: post.subject,
        question: `${post.title}\n\n${post.body}`,
      });
      onAddReply(post.id, res.hint, true);
    } catch (err) {
      setCommunityError(err instanceof Error ? err.message : 'Could not fetch AI hint.');
    } finally {
      setHintLoadingId(null);
    }
  };

  const filteredPosts =
    subjectFilter === 'All'
      ? posts
      : posts.filter((p) => p.subject === subjectFilter);

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col justify-between gap-4 border-b border-[#DDE3E0] pb-6 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-[#047857]">Peer competition &amp; academic collaboration</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            Challenges &amp; Community
          </h1>
          <p className="max-w-2xl text-[15px] text-[#475569]">
            Compete in timed CBT sprints with friends or discuss challenging questions with learners across subjects.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EEF2F0] p-1 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('challenges')}
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'challenges'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            Friend Challenges
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('discussions')}
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'discussions'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            Study Discussions
          </button>
        </div>
      </header>

      {activeTab === 'challenges' ? (
        <div className="space-y-8">
          {/* Join or Create Bar */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleJoinByCode}
              className="space-y-3 rounded-xl border border-[#DDE3E0] bg-white p-6 lg:col-span-7"
            >
              <label htmlFor="join-code" className="block font-display text-base font-semibold text-[#0F172A]">
                Join a challenge with code
              </label>
              <div className="flex flex-wrap gap-2.5">
                <input
                  id="join-code"
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Enter code (e.g. SP-PHY7)"
                  className="flex-1 min-w-[180px] rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
                >
                  Enter Sprint
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              {joinError && <p className="text-xs text-[#B91C1C]">{joinError}</p>}
            </form>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#DDE3E0] bg-white p-6 lg:col-span-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Host your own CBT challenge
                </h2>
                <p className="mt-1 text-sm text-[#475569]">
                  Generate 5 understanding-focused questions and get a shareable invite code.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateChallenge((v) => !v)}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {showCreateChallenge ? 'Close Form' : 'Create Challenge'}
              </button>
            </div>
          </div>

          {showCreateChallenge && (
            <form
              onSubmit={handleCreateChallenge}
              className="space-y-4 rounded-xl border border-[#047857]/40 bg-white p-6"
            >
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                New Friend Challenge
              </h3>
              {createChError && (
                <p className="text-sm text-[#B91C1C]">{createChError}</p>
              )}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <input
                  type="text"
                  value={newChTitle}
                  onChange={(e) => setNewChTitle(e.target.value)}
                  placeholder="Challenge title (optional)"
                  className="rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={newChSubject}
                  onChange={(e) => setNewChSubject(e.target.value)}
                  placeholder="Subject (e.g. Biology)"
                  className="rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={newChTopic}
                  onChange={(e) => setNewChTopic(e.target.value)}
                  placeholder="Topic (e.g. Genetics & DNA)"
                  className="rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                />
                <select
                  value={newChMinutes}
                  onChange={(e) => setNewChMinutes(Number(e.target.value))}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm"
                >
                  {[4, 5, 8, 10].map((m) => (
                    <option key={m} value={m}>
                      {m} min timer
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={creatingCh}
                className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
              >
                {creatingCh ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trophy className="h-4 w-4" />
                )}
                {creatingCh ? 'Generating Challenge…' : 'Create & Publish Locally'}
              </button>
            </form>
          )}

          {/* Challenge Rooms */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {challenges.map((ch) => {
              const sorted = [...ch.leaderboard].sort(
                (a, b) => b.percentage - a.percentage || a.timeSeconds - b.timeSeconds,
              );
              const inviteMsg = `Join my StudyPilot CBT challenge "${ch.title}" (${ch.subject})! Code: ${ch.code} · ${ch.questions.length} questions in ${ch.timeLimitMinutes} min.`;

              return (
                <article
                  key={ch.id}
                  className="flex flex-col justify-between space-y-5 rounded-xl border border-[#DDE3E0] bg-white p-6"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs text-[#64748B]">
                          {ch.subject} · {ch.questions.length} MCQs · {ch.timeLimitMinutes} min · by {ch.createdBy}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                          {ch.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(`code-${ch.id}`, ch.code)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE3E0] bg-[#F6F8F7] px-3 py-1.5 font-mono text-xs font-semibold text-[#0F172A] hover:border-[#047857] cursor-pointer"
                      >
                        {copiedKey === `code-${ch.id}` ? (
                          <Check className="h-3.5 w-3.5 text-[#047857]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                        )}
                        {copiedKey === `code-${ch.id}` ? 'Copied' : ch.code}
                      </button>
                    </div>

                    {/* Leaderboard Table */}
                    <div className="overflow-hidden rounded-lg border border-[#EEF2F0]">
                      <div className="bg-[#F8FAF9] px-3.5 py-2 text-xs font-medium text-[#64748B]">
                        Leaderboard
                      </div>
                      {sorted.length === 0 ? (
                        <p className="px-3.5 py-4 text-xs text-[#64748B]">
                          No scores yet — take the sprint to set the first benchmark!
                        </p>
                      ) : (
                        <ul className="divide-y divide-[#EEF2F0]">
                          {sorted.slice(0, 5).map((entry, idx) => (
                            <li
                              key={entry.id}
                              className={`flex items-center justify-between px-3.5 py-2.5 text-sm ${
                                entry.isUser ? 'bg-[#ECFDF5]/60' : ''
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="font-mono text-xs font-semibold text-[#64748B] w-5">
                                  #{idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-[#0F172A]">
                                    {entry.name} {entry.isUser ? '(You)' : ''}
                                  </p>
                                  <p className="truncate text-[11px] text-[#64748B]">
                                    {entry.institution}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right font-mono text-xs tabular-nums shrink-0 pl-2">
                                <p className="font-semibold text-[#0F172A]">{entry.percentage}%</p>
                                <p className="text-[#64748B]">{formatTimer(entry.timeSeconds)}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onStartChallenge(ch)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
                    >
                      Start Challenge
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(`share-${ch.id}`, inviteMsg)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#EEF2F0] whitespace-nowrap cursor-pointer"
                    >
                      {copiedKey === `share-${ch.id}` ? 'Invite Copied' : 'Copy Invite'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="text-xs text-[#64748B]">
            Note: In local-only storage mode, sample peer entries act as practice benchmarks and your created challenges and results stay saved on this device.
          </p>
        </div>
      ) : (
        /* Discussions Tab */
        <div className="space-y-6">
          {communityError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{communityError}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {SUBJECT_FILTERS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    subjectFilter === subj
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white border border-[#DDE3E0] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowNewPost((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white hover:bg-[#065F46] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {showNewPost ? 'Cancel' : 'New Question'}
            </button>
          </div>

          {showNewPost && (
            <form
              onSubmit={handleCreatePost}
              className="space-y-4 rounded-xl border border-[#047857]/40 bg-white p-6"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Write a clear academic question or tip title"
                  className="sm:col-span-2 rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm"
                />
                <select
                  value={postSubject}
                  onChange={(e) => setPostSubject(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm"
                >
                  {SUBJECT_FILTERS.filter((s) => s !== 'All').map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                placeholder="Share the context, formula, or what part is confusing you..."
                className="w-full rounded-lg border border-[#CBD5E1] p-3.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] cursor-pointer"
              >
                Post to Community
              </button>
            </form>
          )}

          <div className="space-y-5">
            {filteredPosts.length === 0 ? (
              <div className="rounded-xl border border-[#DDE3E0] bg-white p-8 text-center text-sm text-[#64748B]">
                No discussions under {subjectFilter} yet. Start the first thread above!
              </div>
            ) : (
              filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="space-y-4 rounded-xl border border-[#DDE3E0] bg-white p-6"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-medium text-[#047857]">{post.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.institution}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeDate(post.createdAt)}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                      {post.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-[#334155]">{post.body}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 border-b border-[#EEF2F0] pb-4 text-xs">
                    <button
                      type="button"
                      onClick={() => onToggleUpvote(post.id)}
                      className={`inline-flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                        post.upvotedByUser
                          ? 'text-[#047857]'
                          : 'text-[#475569] hover:text-[#047857]'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{post.upvotes} helpful</span>
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{post.replies.length} replies</span>
                    </span>
                    <button
                      type="button"
                      disabled={hintLoadingId === post.id}
                      onClick={() => handleAiHint(post)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0369A1] hover:underline disabled:opacity-60 cursor-pointer"
                    >
                      {hintLoadingId === post.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {hintLoadingId === post.id ? 'Drafting hint…' : 'Request AI Hint'}
                    </button>
                  </div>

                  {/* Replies */}
                  {post.replies.length > 0 && (
                    <div className="space-y-3 pl-3 sm:pl-4">
                      {post.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`rounded-lg p-3.5 text-sm ${
                            rep.isAiHint
                              ? 'border border-[#BAE6FD] bg-[#F0F9FF]'
                              : 'bg-[#F6F8F7]'
                          }`}
                        >
                          <p className="text-xs text-[#64748B]">
                            <span className="font-semibold text-[#0F172A]">{rep.author}</span>
                            {' · '}
                            {rep.institution}
                            {' · '}
                            {formatRelativeDate(rep.createdAt)}
                          </p>
                          <p className="mt-1.5 leading-relaxed text-[#334155]">{rep.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Reply */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = (replyDrafts[post.id] ?? '').trim();
                      if (!text) return;
                      onAddReply(post.id, text, false);
                      setReplyDrafts((prev) => ({ ...prev, [post.id]: '' }));
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={replyDrafts[post.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Write a helpful explanation or reply..."
                      className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#047857] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EEF2F0] shrink-0 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Reply
                    </button>
                  </form>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
