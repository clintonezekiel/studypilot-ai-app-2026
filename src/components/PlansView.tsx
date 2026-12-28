import { useState } from 'react';
import { CheckCircle2, Save, Smartphone, Trash2, User } from 'lucide-react';
import type { AcademicLevel, PlanTier, StudentProfile, StudyPilotState } from '../types';

interface PlansViewProps {
  state: StudyPilotState;
  onUpdateProfile: (profile: StudentProfile) => void;
  onClearLocalData: () => void;
}

const LEVELS: AcademicLevel[] = [
  'Secondary (WAEC / JAMB)',
  'Polytechnic / College (ND / HND)',
  'University (Undergraduate)',
  'Postgraduate / Professional',
];

const PLANS: Array<{
  tier: PlanTier;
  name: string;
  ngn: string;
  usd: string;
  cadence: string;
  summary: string;
  features: string[];
}> = [
  {
    tier: 'free',
    name: 'Free Plan',
    ngn: '₦0',
    usd: '$0',
    cadence: 'forever',
    summary: 'Everything you need to start understanding hard topics faster.',
    features: [
      'Basic AI Note Explanations (PDF, Word & pasted text)',
      '2–10 minute Quick Learning Mode cards',
      'Up to 5 saved notes and starter CBT quizzes',
      'Standard AI Personal Tutor Q&A',
      'Access to Community discussions & Friend Challenges',
    ],
  },
  {
    tier: 'premium',
    name: 'Student Premium',
    ngn: '₦2,500',
    usd: '$2',
    cadence: 'per month',
    summary: 'Full exam readiness for JAMB, WAEC, semester finals, and resits.',
    features: [
      'Higher document upload and CBT generation limits',
      'Advanced AI Tutor with photo-problem reasoning',
      'Full Examination Simulator & detailed topic breakdowns',
      'AI Weakness Detector remediation plans',
      'Adaptive 7-day Personalised Study Planner',
    ],
  },
  {
    tier: 'institutional',
    name: 'Institutional Plan',
    ngn: 'Custom',
    usd: 'Volume',
    cadence: 'per term / year',
    summary: 'Tailored deployment for secondary schools, polytechnics, colleges, and universities.',
    features: [
      'Departmental & course-specific CBT question banks',
      'Instructor review workflows and cohort insights',
      'Low-data optimization for campus networks',
      'Shared study circles and mock exam scheduling',
      'Dedicated onboarding and curriculum alignment',
    ],
  },
];

export function PlansView({ state, onUpdateProfile, onClearLocalData }: PlansViewProps) {
  const [name, setName] = useState(state.profile.name);
  const [institution, setInstitution] = useState(state.profile.institution);
  const [level, setLevel] = useState<AcademicLevel>(state.profile.level);
  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...state.profile,
      name: name.trim() || 'Student',
      institution: institution.trim() || 'Independent Learner',
      level,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2600);
  };

  return (
    <div className="space-y-12 pb-12">
      <header className="space-y-2 border-b border-[#DDE3E0] pb-6">
        <p className="text-sm font-medium text-[#047857]">Profile, data preferences &amp; plans</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
          StudyPilot Plans &amp; Learner Settings
        </h1>
        <p className="max-w-2xl text-[15px] text-[#475569]">
          Built to stay affordable, mobile-friendly, and lightweight on mobile data. Your study notes, CBT scores, and schedules are stored locally in this browser.
        </p>
      </header>

      {/* Profile & Low-Data Preferences */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-xl border border-[#DDE3E0] bg-white p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-[#047857]" />
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">Learner Profile</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-sm font-medium text-[#334155]">
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chinedu Okeke"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-institution" className="block text-sm font-medium text-[#334155]">
                School / Institution
              </label>
              <input
                id="profile-institution"
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g. University of Lagos"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-level" className="block text-sm font-medium text-[#334155]">
              Default academic level
            </label>
            <select
              id="profile-level"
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Save Profile
            </button>
            {savedBanner && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#047857]">
                <CheckCircle2 className="h-4 w-4" />
                Saved to this browser
              </span>
            )}
          </div>
        </form>

        <div className="space-y-6 rounded-xl border border-[#DDE3E0] bg-white p-6 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#047857]" />
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                Low-Data Mode
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#475569]">
              Hide editorial photography across the platform to save mobile bandwidth and speed up page loads on 3G or congested campus networks.
            </p>
            <button
              type="button"
              onClick={() =>
                onUpdateProfile({
                  ...state.profile,
                  liteMode: !state.profile.liteMode,
                })
              }
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                state.profile.liteMode
                  ? 'border-[#047857] bg-[#ECFDF5] text-[#064E3B]'
                  : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#EEF2F0]'
              }`}
            >
              {state.profile.liteMode ? 'Low-Data Mode: On' : 'Low-Data Mode: Off'}
            </button>
          </div>

          <div className="space-y-3 border-t border-[#DDE3E0] pt-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">Local Browser Storage</h3>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Currently storing {state.notes.length} note(s), {state.attempts.length} CBT attempt(s), and{' '}
              {state.tutorThreads.length} tutor thread(s) on this device.
            </p>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Reset local study history
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClearLocalData();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-[#B91C1C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#EEF2F0] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Freemium Plan Cards */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Freemium Business Model Preview
          </h2>
          <p className="text-sm text-[#64748B]">
            Switch tiers below to preview StudyPilot’s student and institutional packaging. No payment is collected in this preview workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const isSelected = state.profile.plan === plan.tier;
            return (
              <div
                key={plan.tier}
                className={`flex flex-col justify-between rounded-xl border bg-white p-6 ${
                  isSelected ? 'border-[#047857]' : 'border-[#DDE3E0]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-[#0F172A]">{plan.name}</h3>
                    {isSelected && (
                      <span className="text-xs font-semibold text-[#047857]">Selected</span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-3xl font-bold tabular-nums text-[#0F172A]">
                      {plan.ngn}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {plan.usd} · {plan.cadence}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#475569]">{plan.summary}</p>
                  <ul className="space-y-2.5 border-t border-[#EEF2F0] pt-4 text-sm text-[#334155]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile({
                      ...state.profile,
                      plan: plan.tier,
                    })
                  }
                  disabled={isSelected}
                  className={`mt-6 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[#ECFDF5] text-[#064E3B] cursor-default'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B] cursor-pointer'
                  }`}
                >
                  {isSelected ? 'Active Preview Tier' : `Switch to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
