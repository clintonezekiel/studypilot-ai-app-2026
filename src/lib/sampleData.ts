import type {
  CommunityPost,
  FriendChallenge,
  StudentProfile,
  StudyPilotState,
} from '../types';

export const IMAGES = {
  heroDesk: '/src/assets/images/hero_studypilot_desk_1797959520541.jpg',
  noteExplainer: '/src/assets/images/feature_note_explainer_1797959519610.jpg',
  cbtSimulator: '/src/assets/images/feature_cbt_simulator_1797959520810.jpg',
  communityCircle: '/src/assets/images/community_study_circle_1797959520319.jpg',
} as const;

export const SAMPLE_LECTURE_NOTES = [
  {
    id: 'sample-eco-201',
    title: 'ECO 201: Price Elasticity of Demand & Market Revenue',
    subject: 'Economics',
    level: 'University (Undergraduate)' as const,
    text: `Price Elasticity of Demand (PED) measures the degree of responsiveness of the quantity demanded of a good to a change in its own price, holding all other factors constant (ceteris paribus).

Formula:
PED = (% Change in Quantity Demanded) / (% Change in Price)
Using the midpoint (arc) method to avoid directional bias:
PED = [(Q2 - Q1) / ((Q1 + Q2) / 2)] ÷ [(P2 - P1) / ((P1 + P2) / 2)]

Categories of PED:
1. Elastic Demand (|PED| > 1): Consumers respond strongly to price changes. E.g., luxury items, restaurant meals, specific soft drink brands. Raising price causes Total Revenue (TR = P × Q) to fall.
2. Inelastic Demand (|PED| < 1): Quantity demanded changes proportionally less than price. E.g., basic food staples like garri or rice, insulin, electricity, fuel in the short run. Raising price causes Total Revenue to rise.
3. Unitary Elastic Demand (|PED| = 1): Percentage change in quantity equals percentage change in price. Total Revenue remains constant.
4. Perfectly Inelastic (|PED| = 0): Vertical demand curve; quantity demanded does not change regardless of price.
5. Perfectly Elastic (|PED| = ∞): Horizontal demand curve; any price increase drops quantity demanded to zero.

Determinants of Price Elasticity:
- Availability of close substitutes (more substitutes = more elastic).
- Proportion of consumer income spent on the good (higher share = more elastic).
- Necessity vs. luxury status.
- Time horizon (demand becomes more elastic in the long run as buyers adjust).
- Breadth of market definition (narrow brand vs. broad product category).

Tax Incidence Rule:
When government places an indirect tax on a good, the burden of the tax falls more heavily on whichever side of the market is MORE inelastic. If demand is inelastic relative to supply, consumers pay a larger share of the tax through higher retail prices.`,
  },
  {
    id: 'sample-phy-101',
    title: 'PHY 101: Newton’s Laws of Motion & Friction',
    subject: 'Physics',
    level: 'Secondary (WAEC / JAMB)' as const,
    text: `Newton's First Law (Law of Inertia):
A body remains at rest or continues moving at constant velocity in a straight line unless acted upon by a net external force. Inertia depends directly on mass: a loaded trailer has greater inertia than an empty saloon car.

Newton's Second Law:
The rate of change of linear momentum of a body is directly proportional to the applied net force and takes place in the direction of the force.
F_net = Δp / Δt = d(mv)/dt. When mass is constant: F_net = m × a (measured in Newtons, N = kg·m/s²).

Newton's Third Law:
For every action force, there is an equal and opposite reaction force acting on TWO DIFFERENT bodies. Therefore, action and reaction forces never cancel each other out on the same free-body diagram.

Friction:
Friction opposes relative motion (or impending relative motion) between two surfaces in contact.
- Static friction (f_s ≤ μ_s N): Acts before sliding begins; its maximum value is limiting friction f_max = μ_s N.
- Kinetic (dynamic) friction (f_k = μ_k N): Acts during sliding, and usually μ_k < μ_s.
- Normal reaction (N): On a horizontal surface with no vertical applied force, N = mg. On a rough inclined plane tilted at angle θ, N = mg cos θ and the component pulling the object down the slope is mg sin θ.

Equilibrium on an Inclined Plane:
An object just begins to slide down an incline when mg sin θ = μ_s mg cos θ, which simplifies to tan θ = μ_s (the angle of repose).`,
  },
  {
    id: 'sample-chm-101',
    title: 'CHM 101: Atomic Structure, Quantum Numbers & Periodicity',
    subject: 'Chemistry',
    level: 'University (Undergraduate)' as const,
    text: `Modern atomic theory describes electrons not in fixed planetary orbits, but in three-dimensional regions of high probability called orbitals. Each electron in an atom is uniquely defined by four quantum numbers:

1. Principal Quantum Number (n = 1, 2, 3, ...): Determines the main energy level (shell) and approximate size of the orbital. Maximum electrons per shell = 2n².
2. Azimuthal / Angular Momentum Quantum Number (l = 0 to n - 1): Defines the subshell shape. l = 0 (s, spherical), l = 1 (p, dumbbell), l = 2 (d, cloverleaf), l = 3 (f).
3. Magnetic Quantum Number (m_l = -l to +l): Specifies orbital orientation in space. Number of orbitals per subshell = 2l + 1.
4. Spin Quantum Number (m_s = +½ or -½): Indicates intrinsic electron spin direction.

Electron Filling Rules:
- Aufbau Principle: Electrons fill lowest-energy orbitals first (1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p...).
- Pauli Exclusion Principle: No two electrons in the same atom can share all four quantum numbers; an orbital holds at most 2 electrons with opposite spins.
- Hund's Rule of Maximum Multiplicity: Electrons occupy degenerate orbitals singly with parallel spins before pairing up.

Key Exceptions:
Chromium (Z=24): [Ar] 4s¹ 3d⁵ (half-filled d-subshell stability).
Copper (Z=29): [Ar] 4s¹ 3d¹⁰ (fully filled d-subshell stability).

Periodic Trends:
- Atomic radius decreases across a period (increasing effective nuclear charge pulls shells closer) and increases down a group (more shells added).
- First Ionization Energy generally increases across a period and decreases down a group, with notable dips from Be to B (2p vs 2s shielding) and N to O (paired electron repulsion in 2p).
- Electronegativity increases across a period and decreases down a group (Fluorine is highest on the Pauling scale).`,
  },
  {
    id: 'sample-bio-102',
    title: 'BIO 102: Cellular Respiration & ATP Yield',
    subject: 'Biology',
    level: 'Polytechnic / College (ND / HND)' as const,
    text: `Cellular respiration is the controlled biochemical breakdown of glucose to release chemical energy stored as ATP (adenosine triphosphate).

Overall Aerobic Equation:
C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + Energy (approx. 30–32 ATP)

Four Stages of Aerobic Respiration:
1. Glycolysis (occurs in Cytoplasm, does NOT require oxygen):
   Breaks 1 glucose (6C) into 2 pyruvate (3C). Net yield: 2 ATP (substrate-level phosphorylation) and 2 NADH.
2. Link Reaction / Pyruvate Oxidation (Mitochondrial matrix):
   Each pyruvate loses CO₂ and combines with Coenzyme A to form Acetyl-CoA (2C), producing 2 NADH per glucose.
3. Krebs Cycle / Citric Acid Cycle (Mitochondrial matrix):
   Each Acetyl-CoA joins oxaloacetate (4C) to form citrate (6C). Per glucose (2 turns): 2 ATP (GTP), 6 NADH, 2 FADH₂, and 4 CO₂ released.
4. Oxidative Phosphorylation / Electron Transport Chain (Inner mitochondrial membrane):
   NADH and FADH₂ donate high-energy electrons, driving protons (H⁺) into the intermembrane space to create an electrochemical gradient. Protons flow back through ATP synthase (chemiosmosis), producing ~26–28 ATP. Oxygen acts as the final electron acceptor, combining with protons to form water.

Anaerobic Respiration (Fermentation):
Occurs without oxygen so NAD⁺ can be regenerated to keep glycolysis running (only 2 ATP per glucose):
- In animal muscle cells (vigorous exercise): Pyruvate → Lactic acid (causes muscle fatigue).
- In yeast and some plants: Pyruvate → Ethanol + CO₂.`,
  },
];

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Student',
  institution: 'University / Secondary Learner',
  level: 'University (Undergraduate)',
  plan: 'free',
  liteMode: false,
};

export const INITIAL_CHALLENGES: FriendChallenge[] = [
  {
    id: 'ch-jamb-physics',
    code: 'SP-PHY7',
    title: 'Weekend Mechanics Sprint',
    subject: 'Physics',
    createdBy: 'Chidi O. (UNILAG)',
    timeLimitMinutes: 6,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    questions: [
      {
        id: 'chq-1',
        question: 'A 4 kg block rests on a horizontal table with μ_s = 0.35 and μ_k = 0.25 (take g = 10 m/s²). If a horizontal force of 12 N is applied, what is the magnitude of the friction force acting on the block?',
        options: ['10 N', '12 N', '14 N', '2 N'],
        correctIndex: 1,
        explanation: 'First calculate limiting static friction: f_max = μ_s × mg = 0.35 × 40 = 14 N. Since the applied force (12 N) is less than 14 N, the block does NOT move, so static friction matches the applied force at 12 N.',
        difficulty: 'Challenging',
        topic: 'Friction',
        cognitiveLevel: 'Analysis',
      },
      {
        id: 'chq-2',
        question: 'Why do the action and reaction forces in Newton’s third law fail to cancel each other out?',
        options: [
          'Because action is always slightly larger than reaction.',
          'Because they act on two different interacting bodies.',
          'Because gravity always overcomes the reaction force.',
          'Because they act perpendicular to each other.',
        ],
        correctIndex: 1,
        explanation: 'Two forces can only cancel if they act on the same object. Action and reaction always act on different objects in the interaction pair.',
        difficulty: 'Foundational',
        topic: 'Newton’s Laws',
        cognitiveLevel: 'Comprehension',
      },
      {
        id: 'chq-3',
        question: 'A crate placed on a wooden ramp just begins to slide when the ramp is inclined at 30° to the horizontal. What is the coefficient of static friction between the crate and ramp?',
        options: ['0.50', '0.58', '0.87', '1.73'],
        correctIndex: 1,
        explanation: 'At the threshold of sliding down an incline, tan θ = μ_s. Therefore μ_s = tan 30° = 1/√3 ≈ 0.58.',
        difficulty: 'Standard',
        topic: 'Inclined Planes',
        cognitiveLevel: 'Application',
      },
      {
        id: 'chq-4',
        question: 'A 1,500 kg bus accelerates uniformly from 10 m/s to 20 m/s in 5 seconds. What is the net force acting on the bus?',
        options: ['1,500 N', '3,000 N', '6,000 N', '9,000 N'],
        correctIndex: 1,
        explanation: 'Acceleration a = (v - u) / t = (20 - 10) / 5 = 2 m/s². Using F = ma, F = 1,500 × 2 = 3,000 N.',
        difficulty: 'Standard',
        topic: 'Newton’s Second Law',
        cognitiveLevel: 'Application',
      },
      {
        id: 'chq-5',
        question: 'When a moving bus suddenly applies its brakes, standing passengers lean forward. Which property best explains this?',
        options: [
          'Centripetal acceleration',
          'Decreased normal reaction',
          'Inertia of motion',
          'Static friction disappearing',
        ],
        correctIndex: 2,
        explanation: 'Because of Newton’s first law (inertia), the passengers’ upper bodies tend to continue moving forward at the bus’s original velocity even as the bus slows.',
        difficulty: 'Foundational',
        topic: 'Newton’s Laws',
        cognitiveLevel: 'Comprehension',
      },
    ],
    leaderboard: [
      {
        id: 'lb-1',
        name: 'Chidi O.',
        institution: 'UNILAG · Sample Benchmark',
        score: 5,
        total: 5,
        percentage: 100,
        timeSeconds: 142,
        completedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 'lb-2',
        name: 'Amina B.',
        institution: 'ABU Zaria · Sample Benchmark',
        score: 4,
        total: 5,
        percentage: 80,
        timeSeconds: 168,
        completedAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'lb-3',
        name: 'Tunde A.',
        institution: 'OAU Ife · Sample Benchmark',
        score: 4,
        total: 5,
        percentage: 80,
        timeSeconds: 205,
        completedAt: new Date(Date.now() - 3600000 * 14).toISOString(),
      },
    ],
  },
  {
    id: 'ch-eco-elasticity',
    code: 'SP-ECO4',
    title: 'ECO 201 Elasticity Drill',
    subject: 'Economics',
    createdBy: 'Ngozi K. (UI)',
    timeLimitMinutes: 5,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    questions: [
      {
        id: 'che-1',
        question: 'If a sachet water brand increases its price by 10% and total revenue rises, what can we conclude about demand at that price range?',
        options: [
          'Demand is perfectly elastic.',
          'Demand is price inelastic (|PED| < 1).',
          'Demand is unitary elastic.',
          'Demand is price elastic (|PED| > 1).',
        ],
        correctIndex: 1,
        explanation: 'When price and total revenue move in the same direction (price up, revenue up), the percentage drop in quantity demanded is smaller than the percentage rise in price—meaning demand is inelastic.',
        difficulty: 'Standard',
        topic: 'Price Elasticity',
        cognitiveLevel: 'Analysis',
      },
      {
        id: 'che-2',
        question: 'A government places an excise tax on a staple medicine whose demand is highly inelastic while supply is elastic. Who bears the larger burden of the tax?',
        options: [
          'The government entirely',
          'Producers only',
          'Consumers primarily',
          'Distributors equally with suppliers',
        ],
        correctIndex: 2,
        explanation: 'Tax incidence falls more heavily on the more inelastic side of the market. Since patients cannot easily stop buying staple medicine, consumers absorb most of the tax through higher prices.',
        difficulty: 'Standard',
        topic: 'Tax Incidence',
        cognitiveLevel: 'Application',
      },
      {
        id: 'che-3',
        question: 'Which factor generally makes demand for a product MORE price elastic?',
        options: [
          'Very short adjustment time',
          'No close substitutes available',
          'It absorbs a large share of a household budget',
          'It is a medical necessity',
        ],
        correctIndex: 2,
        explanation: 'When a product takes up a larger fraction of income, even a modest percentage price increase feels significant, prompting buyers to search for alternatives.',
        difficulty: 'Foundational',
        topic: 'Determinants of PED',
        cognitiveLevel: 'Comprehension',
      },
      {
        id: 'che-4',
        question: 'Using the midpoint formula, if quantity drops from 100 to 80 units when price rises from ₦200 to ₦250, what is |PED|?',
        options: ['0.67', '1.00', '1.25', '2.00'],
        correctIndex: 1,
        explanation: '%ΔQ = (80−100)/90 = −22.2%. %ΔP = (250−200)/225 = +22.2%. Therefore |PED| = 22.2 / 22.2 = 1.00 (unitary elastic).',
        difficulty: 'Challenging',
        topic: 'Midpoint Formula',
        cognitiveLevel: 'Application',
      },
    ],
    leaderboard: [
      {
        id: 'lbe-1',
        name: 'Ngozi K.',
        institution: 'University of Ibadan · Sample Benchmark',
        score: 4,
        total: 4,
        percentage: 100,
        timeSeconds: 118,
        completedAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'lbe-2',
        name: 'Ibrahim S.',
        institution: 'UNN Nsukka · Sample Benchmark',
        score: 3,
        total: 4,
        percentage: 75,
        timeSeconds: 151,
        completedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      },
    ],
  },
];

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    title: 'How do you quickly remember Chromium and Copper electron configuration exceptions?',
    body: 'I always write Cr as [Ar] 4s2 3d4 during CHM 101 quizzes and lose marks. What mental trick keeps the 4s1 3d5 rule clear under exam pressure?',
    subject: 'Sciences',
    author: 'Kemi A.',
    institution: 'University of Ibadan',
    upvotes: 14,
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    replies: [
      {
        id: 'rep-1',
        author: 'Sadiq M.',
        institution: 'ABU Zaria',
        content: 'Think of "symmetry discount": 3d orbitals prefer being exactly half-full (5) or completely full (10). So Cr (24) and Cu (29) borrow one electron from the nearby 4s orbital to lock in that stability.',
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      },
    ],
  },
  {
    id: 'post-2',
    title: 'Best pacing strategy for JAMB CBT Mathematics when you have 40 questions left?',
    body: 'During my last timed mock I spent 25 minutes stuck on two logarithms and calculus questions and had to guess the last ten. How are you budgeting time per section?',
    subject: 'JAMB / WAEC',
    author: 'Daniel E.',
    institution: 'Lagos State',
    upvotes: 21,
    createdAt: new Date(Date.now() - 86400000 * 1.5).toISOString(),
    replies: [
      {
        id: 'rep-2',
        author: 'Damilola O.',
        institution: 'OAU Ife',
        content: 'Use a two-pass rule: first pass only solve questions you can finish within 60 seconds and flag the heavy algebra ones. You lock in all easy marks early and return with a calm head.',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
  },
  {
    id: 'post-3',
    title: 'Difference between Void and Voidable contracts in Nigerian Law of Contract?',
    body: 'Can someone break down the practical difference with a clear exam-ready example? Textbooks make both sound identical when explaining third-party rights.',
    subject: 'Law & Arts',
    author: 'Favour N.',
    institution: 'UNN Nsukka',
    upvotes: 9,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    replies: [],
  },
];

export const DEFAULT_STATE: StudyPilotState = {
  profile: DEFAULT_PROFILE,
  notes: [],
  attempts: [],
  tutorThreads: [],
  studyPlan: null,
  weaknessAnalysis: null,
  challenges: INITIAL_CHALLENGES,
  communityPosts: INITIAL_COMMUNITY_POSTS,
};
