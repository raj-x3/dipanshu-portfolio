// All copy lives here. Only verified facts are included: no invented proficiency,
// no invented technologies, and links appear only where a live URL was provided.

export const profile = {
  name: 'Dipanshu Raj',
  tagline: 'Building ideas into digital experiences.',
  role: 'Aspiring Software Developer | Computer Science & AI Student',
  intro:
    "I'm a Computer Science & AI undergraduate exploring software development, artificial intelligence, and the art of building meaningful digital products.",
  about: [
    "I'm a first-year Computer Science & AI student at Newton School of Technology, Rishihood University, passionate about technology and building things that turn ideas into reality.",
    'I enjoy experimenting with web development, exploring artificial intelligence, participating in hackathons, and learning by creating projects.',
    'I believe the best way to understand technology is to build with it.',
  ],
  interests: [
    'Software development',
    'Web development',
    'Artificial intelligence',
    'Building useful digital products',
    'Hackathons',
    'Open-source development',
    'Problem-solving',
  ],
  location: 'Patna, Bihar, India',
  email: 'rajdipanshu346@gmail.com',
  github: 'https://github.com/raj-x3',
  linkedin: 'https://www.linkedin.com/in/dipanshu-raj-67b453426/',
} as const;

export type SkillIcon = 'python' | 'html' | 'css' | 'git' | 'github';

// Only the skills provided as verified. Add a separate `learning` list only with real entries.
export const currentSkills: { name: string; icon: SkillIcon; note: string }[] = [
  { name: 'Python', icon: 'python', note: 'General-purpose language I use for scripting and AI experiments.' },
  { name: 'HTML', icon: 'html', note: 'The structure behind every page I build.' },
  { name: 'CSS', icon: 'css', note: 'Layout, typography and motion for the web.' },
  { name: 'Git', icon: 'git', note: 'Version control for keeping projects organised.' },
  { name: 'GitHub', icon: 'github', note: 'Hosting my code and open-source work.' },
];

export type SkillGroup = {
  category: string;
  code: string;
  items: string[];
  note: string;
};

export const skillGroups: SkillGroup[] = [
  {
    category: 'Languages',
    code: '01 // CORE',
    items: ['JavaScript', 'Python', 'TypeScript'],
    note: 'Primary languages for full-stack web apps, AI experiments, and competitive programming.',
  },
  {
    category: 'Frontend',
    code: '02 // UI',
    items: ['HTML', 'CSS', 'React', 'Vite', 'Next.js'],
    note: 'Editorial interfaces, 3D perspective motion, responsive layouts, and modern React apps.',
  },
  {
    category: 'Backend',
    code: '03 // SERVER',
    items: ['Node.js', 'Express'],
    note: 'REST APIs, AI streaming endpoints, and workflow backends.',
  },
  {
    category: 'Databases',
    code: '04 // DATA',
    items: ['PostgreSQL', 'Prisma', 'Supabase'],
    note: 'Relational schemas, multi-tenant data models, and auth/storage workflows.',
  },
  {
    category: 'AI & LLMs',
    code: '05 // INTELLIGENCE',
    items: ['Gemini', 'Gemma', 'LLM Integrations'],
    note: 'Repository analysis, voice AI companions, and structured evidence-based reporting.',
  },
  {
    category: 'Tools & Security',
    code: '06 // WORKFLOW',
    items: ['Git', 'GitHub', 'Wireshark', 'CyberChef'],
    note: 'Version control, open-source collaboration, packet inspection, and CTF forensics.',
  },
];

export type Project = {
  slug: string;
  title: string;
  kicker: string;
  featured: boolean;
  shortDesc: string;
  paragraphs: string[];
  tech: string[];
  image?: string;
  live?: string;
  github?: string;
};

export const projects: Project[] = [
  {
    slug: 'kisan-setu',
    title: 'KisanSetu',
    kicker: 'Smart India Hackathon · Team Code Crafters',
    featured: true,
    shortDesc: 'Smart agricultural procurement and farmer queue management platform.',
    paragraphs: [
      'Smart agricultural procurement and farmer queue management platform built for the Smart India Hackathon.',
      'Features farmer registration, weight-based slot booking, digital tokens, queue prediction, an officer dashboard, procurement stages, payment tracking, and weather-based rescheduling.',
    ],
    tech: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Prisma'],
    image: '/assets/projects/kisansetu/kisansetu.png',
    live: 'https://kisansetu-app-rose.vercel.app/',
    github: 'https://github.com/raj-x3/kisansetu_app',
  },
  {
    slug: 'leaf-note',
    title: 'Leaf Note',
    kicker: 'Personal Reading Space · Clone & Conquer',
    featured: true,
    shortDesc: 'Book discovery, DOM-paginated ebook reader, and automatic reading progress.',
    paragraphs: [
      'A reading platform and personal archive that brings book discovery, public-domain full-text books, an in-browser reader, automatic reading progress, and private reading memories into one place.',
      'Includes mood and pace filtering, a DOM-paginated reader with custom typography, bookmarks and colour-coded highlights, sequential progress tracking, and a personal library.',
    ],
    tech: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Express', 'Firebase', 'IndexedDB'],
    image: '/assets/projects/leaf-note/leaf-note.png',
    live: 'https://folio-room.onrender.com/',
    github: 'https://github.com/raj-x3/clone-and-conquer-team-kitkat',
  },
  {
    slug: 'last-commit',
    title: 'Last Commit',
    kicker: 'AI Repository Investigator · Open-Source AI',
    featured: true,
    shortDesc: 'AI-powered investigator that analyzes forgotten GitHub repositories.',
    paragraphs: [
      'An AI-powered application that investigates forgotten GitHub repositories and gives code a second life.',
      'Performs repository investigation across commit history, README analysis, issue analysis, evidence collection, and AI-generated reports powered by Gemma.',
    ],
    tech: ['Gemma', 'TypeScript', 'AI Integration'],
    image: '/assets/projects/last-commit/last-commit.png',
    live: 'https://last-commit-du3q.onrender.com',
    github: 'https://github.com/raj-x3/Hacktober-fest-project',
  },
  {
    slug: 'termbridge',
    title: 'TERMBridge',
    kicker: 'B2B Agreement & Payment Platform',
    featured: true,
    shortDesc: 'Multi-tenant commercial agreement, validation, and payment workflow platform.',
    paragraphs: [
      'B2B commercial agreement and payment workflow platform designed for structured business operations.',
      'Supports multi-tenant workflows, document validation, audit events, and payment tracking.',
    ],
    tech: ['Next.js', 'TypeScript', 'Supabase'],
    image: '/assets/projects/termbridge/termbridge.png',
    live: 'https://tear-mbridge.vercel.app/',
    github: 'https://github.com/raj-x3/TEARMbridge',
  },
  {
    slug: 'rex-ai',
    title: 'Rex AI',
    kicker: 'AI Interactive Companion',
    featured: false,
    shortDesc: 'Voice-interactive AI companion with animated character and study timer.',
    paragraphs: [
      'AI-powered interactive companion featuring voice interaction, an animated character, a study timer, and interactive modes.',
    ],
    tech: ['Gemini', 'ElevenLabs', 'Voice AI'],
    image: '/assets/projects/rex-ai/rex-ai.png',
    live: 'https://rexaibi-pi.vercel.app/',
    github: 'https://github.com/raj-x3/rex_aibi',
  },
  {
    slug: 'nova',
    title: 'Nova',
    kicker: 'AI Chat Application',
    featured: false,
    shortDesc: 'Real-time streaming AI chat application built with React and Express.',
    paragraphs: [
      'AI chat application built with real-time AI streaming responses and a clean conversational interface.',
    ],
    tech: ['React', 'Vite', 'Express', 'AI Streaming'],
    image: '/assets/projects/nova/nova.jpg',
    live: 'https://nova-w0kg.onrender.com',
    github: 'https://github.com/raj-x3/nova',
  },
  {
    slug: 'dipanshu-portfolio',
    title: 'Personal Portfolio',
    kicker: 'Interactive 3D Developer Portfolio',
    featured: false,
    shortDesc: 'Editorial portfolio with 3D laptop intro and interactive project gallery.',
    paragraphs: [
      'My personal developer portfolio combining a scroll-scrubbed 3D Three.js laptop intro, smooth scrolling, and editorial project showcases.',
    ],
    tech: ['React', 'TypeScript', 'Three.js', 'GSAP'],
    image: '/assets/projects/portfolio/portfolio.png',
    live: 'https://dipanshu-portfolio-se0i.onrender.com/',
    github: 'https://github.com/raj-x3/dipanshu-portfolio',
  },
  {
    slug: 'papertrail',
    title: 'PaperTrail',
    kicker: 'Research Meets Implementation',
    featured: false,
    shortDesc: 'Connecting academic research papers with their GitHub implementations.',
    paragraphs: [
      'A project focused on connecting research papers with their related GitHub repositories, helping users explore the relationship between research and implementation.',
    ],
    tech: ['Web App', 'Research Discovery'],
    image: '/projects/papertrail.png',
    live: 'https://papertrail-frontend-vbzq.onrender.com/',
  },
];

export const craftoraAchievement = {
  id: 'craftora-clone-and-conquer',
  event: 'Clone & Conquer Hackathon',
  title: 'Craftora – Clone & Conquer Hackathon',
  organiser: 'CRAFTORA',
  hostedBy: 'The Command Centre',
  team: 'KITKAT',
  project: 'Leaf Note',
  date: '12 December 2026',
  credentialId: 'A9MB-CZVY-NRNY-423U',
  verificationUrl: 'https://craftora.tech/verify/A9MB-CZVY-NRNY-423U/',
  statusLabel: '🥈 RUNNER-UP · 2ND PLACE',
} as const;

export type Achievement = {
  id: string;
  title: string;
  status: string;
  context: string;
  points: string[];
  featured?: boolean;
  credentialId?: string;
  verifyLabel?: string;
  image?: string;
  verificationUrl?: string;
};

export const achievements: Achievement[] = [
  {
    id: craftoraAchievement.id,
    title: craftoraAchievement.title,
    status: craftoraAchievement.statusLabel,
    context: `${craftoraAchievement.organiser} · Hosted by ${craftoraAchievement.hostedBy} · Team ${craftoraAchievement.team}`,
    featured: true,
    credentialId: craftoraAchievement.credentialId,
    verifyLabel: 'Verify Achievement',
    points: [
      `Secured 2nd Place (Runner-Up) at the ${craftoraAchievement.event} on ${craftoraAchievement.date}.`,
      `Built ${craftoraAchievement.project} with Team ${craftoraAchievement.team}, an interactive reading space and personal library tracker.`,
    ],
    image: '/assets/certificates/awards/craftora-runner-up/craftora-runner-up.png',
    verificationUrl: craftoraAchievement.verificationUrl,
  },
  {
    id: 'sih-internal-selection',
    title: 'Smart India Hackathon – Internal Selection',
    status: 'SELECTED / QUALIFIED · TOP 65 OF 111',
    context: 'Team: Code Crafters · Rishihood University',
    points: [
      'Qualified in the Top 65 out of 111 competing teams in the college internal selection round.',
      'Led team Code Crafters and developed the KisanSetu prototype for agricultural procurement.',
    ],
    image: '/assets/certificates/awards/sih-internal-qualification/sih-qualified.jpg',
  },
  {
    id: 'hack-the-hunt-3',
    title: 'Hack The Hunt 3.0 – Cybersecurity Treasure Hunt',
    status: 'PARTICIPATED · ROUND 3',
    context: 'Team: PARLEG · Society of Cyber Security · 21 Nov 2026',
    points: [
      'Cleared Round 1 and Round 2 and solved the Round 3 flags in the 8-hour cybersecurity treasure hunt at Rishihood University.',
      'Investigated network traffic and payloads using Wireshark, CyberChef, and hex analysis.',
    ],
    image: '/assets/certificates/participation/hack-the-hunt/hack-the-hunt-3.jpg',
  },
  {
    id: 'chatgpt-ai-quiz-unstop',
    title: 'ChatGPT AI QuizOff – Certificate of Excellence',
    status: 'CERTIFICATE OF EXCELLENCE',
    context: 'Issued through Unstop',
    points: [
      'Awarded a Certificate of Excellence in the ChatGPT AI QuizOff via Unstop.',
    ],
    image: '/assets/certificates/excellence/chatgpt-ai-quizoff/chatgpt-excellence.png',
    verificationUrl: 'https://unstop.com/certificate-preview/d301a6e6-cade-4bc1-af01-329ebdd6181e',
  },
  {
    id: 'codeforces-1000',
    title: 'Codeforces – Competitive Programming',
    status: 'RATING MILESTONE',
    context: '1000 Rating · Div. 3 Contest',
    points: [
      'Achieved a 1000 rating milestone on Codeforces.',
      'Participated in my first Div. 3 contest and solved two problems.',
    ],
  },
];

export type HackathonStatus =
  | 'QUALIFIED'
  | 'WINNER'
  | 'PARTICIPATED'
  | 'SUBMITTED'
  | 'IN DEVELOPMENT'
  | 'LEARNED';

export type Hackathon = {
  id: string;
  event: string;
  organiser: string;
  year: string;
  team?: string;
  project?: string;
  track?: string;
  status: HackathonStatus;
  statusDetail: string;
  description: string;
  contribution: string;
  technologies: string[];
  learned: string;
  liveUrl?: string;
  repoUrl?: string;
  certificateUrl?: string;
};

export const hackathons: Hackathon[] = [
  {
    id: craftoraAchievement.id,
    event: craftoraAchievement.title,
    organiser: `${craftoraAchievement.organiser} · Hosted by ${craftoraAchievement.hostedBy}`,
    year: '2026',
    team: craftoraAchievement.team,
    project: craftoraAchievement.project,
    status: 'WINNER',
    statusDetail: craftoraAchievement.statusLabel,
    description:
      `Secured 2nd Place (Runner-Up) at ${craftoraAchievement.title} on ${craftoraAchievement.date} with ${craftoraAchievement.project}, a personal reading space with an in-browser DOM-paginated ebook reader and automatic reading progress.`,
    contribution:
      `Collaborated in Team ${craftoraAchievement.team} to design and build the reading experience, book discovery, and automatic sequential progress tracking.`,
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Express', 'Firebase'],
    learned:
      'Delivering a polished, user-focused prototype with real DOM pagination and state persistence under hackathon timelines.',
    liveUrl: 'https://folio-room.onrender.com/',
    repoUrl: 'https://github.com/raj-x3/clone-and-conquer-team-kitkat',
    certificateUrl: craftoraAchievement.verificationUrl,
  },
  {
    id: 'smart-india-hackathon',
    event: 'Smart India Hackathon',
    organiser: 'Smart India Hackathon (College Internal Round)',
    year: '2026',
    team: 'Code Crafters',
    project: 'KisanSetu',
    status: 'QUALIFIED',
    statusDetail: 'QUALIFIED – Internal Selection',
    description:
      'Selected through the college internal selection round among 111 competing teams with KisanSetu, a smart agricultural procurement and farmer queue management platform.',
    contribution:
      'Led team Code Crafters and built the KisanSetu prototype covering farmer registration, slot booking, digital tokens, and officer procurement workflows.',
    technologies: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Prisma'],
    learned:
      'Rapid full-stack prototyping under tight deadlines, coordinating a team around a clear problem statement, and designing practical civic/agri-tech workflows.',
    liveUrl: 'https://kisansetu-app-rose.vercel.app/',
    repoUrl: 'https://github.com/raj-x3/kisansetu_app',
  },
  {
    id: 'hack-the-hunt',
    event: 'Hack the Hunt',
    organiser: 'University Cybersecurity Treasure Hunt',
    year: '2026',
    status: 'PARTICIPATED',
    statusDetail: 'PARTICIPATED – Advanced through two rounds',
    description:
      'Cleared Round 1 and Round 2 of the university cybersecurity treasure hunt. Solved the flags in Round 3 before missing the final visual-puzzle clue.',
    contribution:
      'Analyzed network captures, decoded multi-layer payloads, and investigated forensic clues across three competitive rounds.',
    technologies: ['Wireshark', 'CyberChef', 'Hex Editors', 'Network Traffic Analysis'],
    learned:
      'Practical cybersecurity investigation, traffic inspection, decoding techniques, and effective teamwork under time pressure.',
  },
  {
    id: 'hacktoberfest-ghost-in-the-machine',
    event: 'Hacktoberfest – Ghost in the Machine',
    organiser: 'Hacktoberfest · Open-Source AI',
    year: '2026',
    project: 'Last Commit',
    status: 'SUBMITTED',
    statusDetail: 'SUBMITTED / PARTICIPATED',
    description:
      'Built Last Commit, an AI-powered GitHub repository investigation application using Gemma to analyze commit history, READMEs, issues, and repository evidence.',
    contribution:
      'Designed and built the repository investigation pipeline and AI-generated report experience.',
    technologies: ['Gemma', 'TypeScript', 'AI Integration'],
    learned:
      'Combining LLM reasoning with structured GitHub metadata to turn dormant repository history into actionable investigation reports.',
    liveUrl: 'https://last-commit-du3q.onrender.com',
    repoUrl: 'https://github.com/raj-x3/Hacktober-fest-project',
  },
  {
    id: 'flagsmith-hackathon-repairtrace',
    event: 'Flagsmith Hackathon – RepairTrace',
    organiser: 'Flagsmith',
    year: '2026',
    project: 'RepairTrace',
    track: 'Track 1',
    status: 'IN DEVELOPMENT',
    statusDetail: 'IN DEVELOPMENT / PLANNED',
    description:
      'Ongoing Track 1 build focused on meaningful feature-flag integration, a secure backend architecture, and a polished user interface.',
    contribution:
      'Architecting the RepairTrace workflow and integrating feature-flag controls across the application.',
    technologies: ['Feature Flags', 'Flagsmith'],
    learned:
      'Designing progressive feature rollouts and clean flag-driven architecture from the ground up.',
  },
  {
    id: 'data-analytics-hackathon',
    event: 'Data Analytics Hackathon',
    organiser: 'Unstop',
    year: '2026',
    status: 'PARTICIPATED',
    statusDetail: 'PARTICIPATED',
    description: 'Participated in the Data Analytics Hackathon hosted through Unstop.',
    contribution: 'Explored data analysis problem solving and structured analytical presentation.',
    technologies: ['Data Analytics'],
    learned: 'Structuring insights clearly from raw datasets under competition time constraints.',
    certificateUrl: 'https://unstop.com/certificate-preview/4e9caf37-dbee-49e4-8cc3-421846c00bff',
  },
  {
    id: 'portfolio-design-hackathon-2026',
    event: 'Portfolio Design Hackathon 2026',
    organiser: 'Unstop',
    year: '2026',
    status: 'PARTICIPATED',
    statusDetail: 'PARTICIPATED',
    description: 'Participated in the Portfolio Design Hackathon 2026 on Unstop.',
    contribution: 'Designed and presented a personal developer portfolio layout and interaction flow.',
    technologies: ['UI/UX', 'Web Design'],
    learned: 'Balancing editorial hierarchy, visual restraint, and interactive storytelling.',
    certificateUrl: 'https://unstop.com/certificate-preview/3adc1b8c-54c4-4635-af13-49efcd34d674',
  },
  {
    id: 'building-india-case-study-2027',
    event: 'Building India Case Study Competition 2027',
    organiser: 'Unstop',
    year: '2027',
    status: 'PARTICIPATED',
    statusDetail: 'PARTICIPATED',
    description: 'Participated in the Building India Case Study Competition 2027 hosted on Unstop.',
    contribution: 'Analyzed real-world problem statements and structured a practical case-study solution.',
    technologies: ['Case Study', 'Product Thinking'],
    learned: 'Breaking down systemic challenges into actionable product and execution strategies.',
    certificateUrl: 'https://unstop.com/certificate-preview/44cf67c4-b667-478d-8ce1-b5c902acb541',
  },
  {
    id: 'chatgpt-ai-quizoff',
    event: 'ChatGPT AI QuizOff',
    organiser: 'Unstop',
    year: '2026',
    status: 'QUALIFIED',
    statusDetail: 'CERTIFICATE OF EXCELLENCE',
    description: 'Earned both the Certificate of Excellence and Quiz Participation recognition in the ChatGPT AI QuizOff on Unstop.',
    contribution: 'Competed in AI knowledge and applied reasoning challenges.',
    technologies: ['AI Literacy', 'Prompting'],
    learned: 'Sharpening foundational understanding of LLM capabilities, limitations, and practical applications.',
    certificateUrl: 'https://unstop.com/certificate-preview/d301a6e6-cade-4bc1-af01-329ebdd6181e',
  },
  {
    id: 'qiskit-fall-fest-2026-event',
    event: 'Qiskit Fall Fest 2026',
    organiser: 'IBM Quantum',
    year: '2026',
    status: 'PARTICIPATED',
    statusDetail: 'PARTICIPATED · PHYSICAL CERTIFICATE',
    description: 'Participated in Qiskit Fall Fest 2026 organized by IBM Quantum (November 2026).',
    contribution: 'Explored quantum computing fundamentals and Qiskit workflows during the technical event.',
    technologies: ['Quantum Computing', 'Qiskit'],
    learned: 'Core quantum computing concepts, circuits, and how quantum algorithms are structured.',
  },
  {
    id: 'game-on-night-2026',
    event: 'Game On Night: Imagine the Impossible',
    organiser: 'Google Student Ambassador Program 2026 · Rishihood University',
    year: '2026',
    status: 'PARTICIPATED',
    statusDetail: 'PARTICIPATED · PHYSICAL CERTIFICATE',
    description: 'Participated in Game On Night: Imagine the Impossible, conducted under the Google Student Ambassador Program at Rishihood University (November 2026).',
    contribution: 'Engaged in collaborative game design and interactive experience ideation.',
    technologies: ['Game Design', 'Video Games'],
    learned: 'Rapid game-loop ideation, player experience thinking, and creative collaboration.',
  },
];

export type CertificateCategory = 'Winner' | 'Excellence' | 'Participation' | 'Professional';
export type CertificateProofType = 'digital' | 'physical';

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  hostedBy?: string;
  team?: string;
  date?: string;
  category: CertificateCategory;
  subcategory?: string;
  achievement: string;
  credentialId?: string;
  proofType: CertificateProofType;
  skills?: string[];
  description: string;
  /** Place uploaded certificate image/PDF in public/certificates/ and set path here */
  image?: string;
  /** Official verification URL when available; null for physical certificates */
  verificationUrl: string | null;
};

// Maintainable certificate registry: 6 digital credential records + 2 physical certificates.
export const certificates: Certificate[] = [
  {
    id: craftoraAchievement.id,
    title: 'Craftora – Clone & Conquer',
    issuer: craftoraAchievement.organiser,
    hostedBy: craftoraAchievement.hostedBy,
    team: craftoraAchievement.team,
    date: craftoraAchievement.date,
    category: 'Winner',
    achievement: craftoraAchievement.statusLabel,
    credentialId: craftoraAchievement.credentialId,
    proofType: 'digital',
    description:
      `Independently confirmed 2nd Place / Runner-Up finish at ${craftoraAchievement.title}, hosted by ${craftoraAchievement.hostedBy} (Team: ${craftoraAchievement.team}).`,
    image: '/assets/certificates/awards/craftora-runner-up/craftora-runner-up.png',
    verificationUrl: craftoraAchievement.verificationUrl,
  },
  {
    id: 'unstop-chatgpt-ai-quizoff-excellence',
    title: 'ChatGPT AI QuizOff – Certificate of Excellence',
    issuer: 'Unstop',
    category: 'Excellence',
    achievement: 'Certificate of Excellence',
    credentialId: 'd301a6e6-cade-4bc1-af01-329ebdd6181e',
    proofType: 'digital',
    description:
      'Awarded Certificate of Excellence in the ChatGPT AI QuizOff issued through Unstop.',
    image: '/assets/certificates/excellence/chatgpt-ai-quizoff/chatgpt-excellence.png',
    verificationUrl: 'https://unstop.com/certificate-preview/d301a6e6-cade-4bc1-af01-329ebdd6181e',
  },
  {
    id: 'sih-internal-qualification',
    title: 'Smart India Hackathon – Internal Qualification',
    issuer: 'Rishihood University · Arthakram',
    team: 'Code Crafters',
    category: 'Winner',
    subcategory: 'Internal Hackathon Qualification',
    achievement: 'QUALIFIED · Top 65 of 111 Teams',
    proofType: 'digital',
    description:
      'Qualified in the Top 65 out of 111 teams in the Smart India Hackathon internal round at Rishihood University with Team Code Crafters.',
    image: '/assets/certificates/awards/sih-internal-qualification/sih-qualified.jpg',
    verificationUrl: null,
  },
  {
    id: 'unstop-data-analytics-hackathon',
    title: 'Data Analytics Hackathon',
    issuer: 'Unstop',
    category: 'Participation',
    subcategory: 'Participation',
    achievement: 'Participation',
    credentialId: '4e9caf37-dbee-49e4-8cc3-421846c00bff',
    proofType: 'digital',
    description: 'Participated in the Data Analytics Hackathon hosted via Unstop.',
    image: '/assets/certificates/participation/data-analytics/data-analytics.png',
    verificationUrl: 'https://unstop.com/certificate-preview/4e9caf37-dbee-49e4-8cc3-421846c00bff',
  },
  {
    id: 'unstop-building-india-case-study-2027',
    title: 'Building India Case Study Competition 2027',
    issuer: 'Unstop',
    category: 'Participation',
    subcategory: 'Participation',
    achievement: 'Participation',
    credentialId: '44cf67c4-b667-478d-8ce1-b5c902acb541',
    proofType: 'digital',
    description: 'Participated in the Building India Case Study Competition 2027 via Unstop.',
    image: '/assets/certificates/participation/building-india/building-india.png',
    verificationUrl: 'https://unstop.com/certificate-preview/44cf67c4-b667-478d-8ce1-b5c902acb541',
  },
  {
    id: 'unstop-chatgpt-ai-quizoff-participation',
    title: 'ChatGPT AI QuizOff – Participation',
    issuer: 'Unstop',
    category: 'Participation',
    subcategory: 'Quiz Participation',
    achievement: 'Quiz Participation',
    credentialId: 'f333ede6-c1b9-45f7-962a-809539007e04',
    proofType: 'digital',
    description: 'Quiz Participation certificate for the ChatGPT AI QuizOff on Unstop.',
    image: '/assets/certificates/participation/chatgpt-participation/chatgpt-participation.png',
    verificationUrl: 'https://unstop.com/certificate-preview/f333ede6-c1b9-45f7-962a-809539007e04',
  },
  {
    id: 'unstop-portfolio-design-hackathon-2026',
    title: 'Portfolio Design Hackathon 2026',
    issuer: 'Unstop',
    category: 'Participation',
    subcategory: 'Hackathon Participation',
    achievement: 'Hackathon Participation',
    credentialId: '3adc1b8c-54c4-4635-af13-49efcd34d674',
    proofType: 'digital',
    description: 'Participated in the Portfolio Design Hackathon 2026 via Unstop.',
    image: '/assets/certificates/participation/portfolio-design/portfolio-design.png',
    verificationUrl: 'https://unstop.com/certificate-preview/3adc1b8c-54c4-4635-af13-49efcd34d674',
  },
  {
    id: 'qiskit-fall-fest-2026',
    title: 'Qiskit Fall Fest 2026',
    issuer: 'IBM Quantum',
    date: '01 November 2026',
    category: 'Participation',
    subcategory: 'Technical Event Participation',
    achievement: 'PARTICIPATED',
    proofType: 'physical',
    skills: ['Quantum Computing'],
    description:
      'Physical certificate awarded for participating in Qiskit Fall Fest 2026 by IBM Quantum.',
    image: '/assets/certificates/participation/qiskit-fall-fest/qiskit-fall-fest.png',
    verificationUrl: null,
  },
  {
    id: 'game-on-night-imagine-the-impossible',
    title: 'Game On Night: Imagine the Impossible',
    issuer: 'Google Student Ambassador Program 2026',
    date: 'November 2026',
    category: 'Participation',
    subcategory: 'Event Participation',
    achievement: 'PARTICIPATED',
    proofType: 'physical',
    skills: ['Game Design', 'Video Games'],
    description:
      'Physical certificate received for participating in Game On Night: Imagine the Impossible, conducted under the Google Student Ambassador Program at Rishihood University.',
    image: '/assets/certificates/participation/game-on-night/game-on-night.jpg',
    verificationUrl: null,
  },
  {
    id: 'hack-the-hunt-3-cert',
    title: 'Hack The Hunt 3.0 – Certificate of Participation',
    issuer: 'Society of Cyber Security · Rishihood University',
    team: 'PARLEG',
    date: '21 November 2026',
    category: 'Participation',
    subcategory: 'Cybersecurity Treasure Hunt',
    achievement: 'PARTICIPATED',
    proofType: 'digital',
    skills: ['Cybersecurity', 'Wireshark', 'CyberChef'],
    description:
      'Certificate of Participation for completing the 8-hour Hack The Hunt 3.0 cybersecurity treasure hunt with Team PARLEG at Rishihood University.',
    image: '/assets/certificates/participation/hack-the-hunt/hack-the-hunt-3.jpg',
    verificationUrl: null,
  },
];

export const journey: { year: string; text: string }[] = [
  { year: '2026', text: 'Started my B.Tech journey at Newton School of Technology, Rishihood University.' },
  {
    year: '2026',
    text: 'Led team Code Crafters and qualified through Smart India Hackathon internal selection among 111 teams with KisanSetu.',
  },
  { year: '2026', text: 'Explored open-source AI and built Last Commit for Hacktoberfest.' },
  { year: '2026', text: 'Achieved a 1000 rating on Codeforces and explored cybersecurity in Hack the Hunt.' },
];

export type EducationItem = {
  institution: string;
  affiliation?: string;
  degree: string;
  years: string;
  detail: string;
};

export const educationList: EducationItem[] = [
  {
    institution: 'Newton School of Technology',
    affiliation: 'Rishihood University',
    degree: 'B.Tech — Computer Science & Artificial Intelligence',
    years: '2026–2030',
    detail: 'First-year undergraduate · Sonipat, Haryana, India',
  },
  {
    institution: 'Moral Development School',
    degree: 'Class XII — Higher Secondary',
    years: '2024–2026',
    detail: 'Patna, Bihar, India',
  },
];

export const education = educationList[0];
