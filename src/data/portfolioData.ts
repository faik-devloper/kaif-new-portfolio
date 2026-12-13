import { resolvePublicAsset } from '../utils/assetUrl';

export interface FeaturedProject {
  id: string;
  title: string;
  subtitle: string;
  status: string;
  url: string;
  summary: string;
  highlights: string[];
  visualTheme: 'racing' | 'math' | 'archive';
}

export interface OtherProject {
  id: string;
  title: string;
  category: 'Game' | 'Prototype' | 'Application';
  status: string;
  url: string;
  description: string;
  disclaimer?: string;
  association?: string;
  size: 'wide' | 'standard';
}

export interface UpcomingProject {
  id: string;
  title: string;
  stage: 'Early Concept' | 'In Development' | 'Upcoming';
  description: string;
  confidential?: boolean;
}

export interface JourneyStep {
  id: string;
  period: string;
  title: string;
  institution: string;
  location: string;
  description: string;
  current?: boolean;
}

export interface SkillGroup {
  id: string;
  title: string;
  levelNote: string;
  items: string[];
}

export interface CertificateItem {
  id: string;
  title: string;
  subtitle: string;
  issuer: string;
  year: string;
  issuedDate: string;
  detail: string;
  width: number;
  height: number;
  thumbWebp480: string;
  thumbWebp800: string;
  thumbFallbackSrc: string;
  imageSrc: string;
  imageAlt: string;
}

export const PERSONAL_PROFILE = {
  brand: 'KAIF',
  title: 'KAIF — BEYOND THE SCREEN',
  headline: 'Building ideas. Creating experiences. Beyond the screen.',
  role: 'Creative Developer · AI-Assisted Project Creator',
  intro:
    "I'm Kaif, a developer passionate about building creative games, applications, and real-world digital solutions. I love turning ideas into interactive experiences and bringing imagination to life through technology.",
  tagline: "Don't just see what I know. Experience what I can create.",
  vision:
    'Focused on continuous learning, creative experimentation, and building the foundation toward launching an independent studio for games and applications.',
  spokenLanguages: ['English', 'Hindi', 'Urdu'],
  contact: {
    email: 'kaifomate@gmail.com',
    github: 'https://github.com/kaifali68791-creator',
    linkedin: 'https://www.linkedin.com/in/kaifa1i/',
    instagram: 'https://www.instagram.com/kaifa1i/',
    whatsappNumber: '+91 9504283875',
    whatsappUrl: 'https://wa.me/919504283875',
  },
};

export const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: 'class-10',
    period: '2024',
    title: 'Class 10 Secondary Education',
    institution: 'Patna Collegiate School',
    location: 'Patna, Bihar',
    description:
      'Completed Class 10 board examinations with First Division standing, building early curiosity in computers and digital problem-solving.',
  },
  {
    id: 'intermediate-transition',
    period: '2024 Transition',
    title: 'Intermediate Studies (PCM) & Pivot',
    institution: 'Higher Secondary Track',
    location: 'Bihar',
    description:
      'Started intermediate studies in Physics, Chemistry, and Mathematics, then made a deliberate decision to pivot toward hands-on technical computing.',
  },
  {
    id: 'relocation',
    period: '2024 — 2025',
    title: 'Relocated for Polytechnic Engineering',
    institution: 'Computer Engineering Track',
    location: 'Andhra Pradesh',
    description:
      'Moved to Andhra Pradesh to pursue a practical diploma in engineering and immerse myself in software, logic, and interactive digital builds.',
  },
  {
    id: 'cme-diploma',
    period: 'Present · 2nd Year, 3rd Semester',
    title: 'Diploma in Computer Engineering (CME)',
    institution: 'Audisankara College of Engineering & Technology (Autonomous)',
    location: 'Andhra Pradesh',
    description:
      'Currently studying Computer Engineering while building games, calculators, web applications, and hackathon prototypes alongside AI-assisted workflows.',
    current: true,
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'languages',
    title: 'Core Programming Exploration',
    levelNote: 'Beginner-level manual coding & foundational syntax',
    items: ['C', 'Python', 'HTML', 'CSS', 'Java', 'JavaScript'],
  },
  {
    id: 'ai-prototyping',
    title: 'AI-Assisted Creation & Rapid Prototyping',
    levelNote: 'Practical workflow & idea-to-prototype execution',
    items: [
      'AI-Assisted Development',
      'ChatGPT & Modern AI Tools',
      'Vibe Coding & Rapid Prototyping',
      'AI Image & Video Generation',
      'AI Presentation Creation',
    ],
  },
  {
    id: 'craft-tools',
    title: 'Design, Versioning & 3D Experimentation',
    levelNote: 'Creative exploration across media & interfaces',
    items: [
      'Git & GitHub Exposure',
      'Basic UI/UX Design',
      'Basic Video Editing',
      'Experimental 3D Modelling',
      'Paint 3D Exploration',
    ],
  },
];

export const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    id: 'apex-velocity',
    title: 'Apex Velocity',
    subtitle: '3D Circuit Car Racing',
    status: 'In Active Development',
    url: 'https://apexvelocitykaif.ai.studio/',
    summary:
      'A 3D circuit car racing game currently under development — built as a flagship interactive driving experience and one of my most visually ambitious projects to date.',
    highlights: [
      '3D circuit racing environment',
      'Interactive driving showcase',
      'Ongoing feature expansion',
    ],
    visualTheme: 'racing',
  },
  {
    id: 'smart-math-solver',
    title: 'Smart Math Solver',
    subtitle: 'Mathematics & Computation Suite',
    status: 'Active Development',
    url: 'https://smart-math-calculator-kaif.onrender.com/',
    summary:
      'A smart calculator and mathematics-solving application crafted to make problem-solving clearer, faster, and accessible across multiple regional languages.',
    highlights: [
      'Basic & scientific calculator with full keyboard support',
      'Smart math solver with direct answers & step-by-step explanations (engine in active development)',
      'Number system converter: decimal, binary, octal, and hexadecimal',
      'Built-in age calculator',
      'In-app support for English, Hindi, Roman Hindi, Telugu, and Roman Telugu',
      'Local-first calculations with optional AI fallback',
    ],
    visualTheme: 'math',
  },
  {
    id: 'kaif-all-projects',
    title: 'KAIF — All Projects',
    subtitle: 'PROJECT DIRECTORY · CONTINUOUSLY UPDATED',
    status: 'Live Showcase',
    url: 'https://kaifali.ai.studio/',
    summary:
      "I love building new things — from websites and applications to games and experimental ideas. Since I work on multiple projects, it's not practical to feature every single one on this portfolio.\n\nThat's why I created a dedicated space to showcase all my work in one place. Whenever I build something new, I'll add its link there so you can always discover my latest creations.",
    highlights: [
      'Explore my projects across games, apps and web experiences.',
      'Discover both featured projects and smaller experiments.',
      'New projects and links will be added as I create them.',
    ],
    visualTheme: 'archive',
  },
];

export const OTHER_PROJECTS: OtherProject[] = [
  {
    id: 'ulpin-3d',
    title: 'ULPIN 3D — Vertical Property Mapping',
    category: 'Prototype',
    status: 'Hackathon Prototype',
    association: 'Team CYBERLEEKS',
    url: 'https://kaifali68791-creator.github.io/ULPIN-3D/',
    description:
      'A hackathon prototype exploring 3D property mapping, building/floor/apartment hierarchies, vertical ownership visualization, an interactive map viewer, dashboard, and simulated ULPIN generation.',
    disclaimer:
      'Prototype notice: Not an official government-issued ULPIN service. All generated ULPIN records and parcel identifiers are simulated.',
    size: 'wide',
  },
  {
    id: 'slingshot',
    title: 'Mini Slingshot Challenge — Friends Edition',
    category: 'Game',
    status: 'Playable Build',
    url: 'https://kaifali68791-creator.github.io/slingshot/',
    description:
      'A lighthearted, physics-inspired slingshot browser game built purely for fun — marking my very first properly playable game.',
    size: 'standard',
  },
  {
    id: 'mindcare',
    title: 'MindCare — Student Wellness Prototype',
    category: 'Prototype',
    status: 'UI Prototype',
    url: 'https://kaifali68791-creator.github.io/mindcare/',
    description:
      'A student mental-wellness support concept featuring mood check-ins, curated wellness resources, and an illustrative counselling interface.',
    disclaimer:
      'Important notice: Not a live counselling service. Appointment forms are not connected to a real service and this is not medical or emergency support.',
    size: 'wide',
  },
  {
    id: 'funny-calculator',
    title: 'Funny Calculator',
    category: 'Application',
    status: 'First App',
    url: 'https://kaifali68791-creator.github.io/funny-calculator/',
    description:
      'My first ever web application — an early experiment in turning basic arithmetic into something playful.',
    size: 'standard',
  },
  {
    id: 'notes-app',
    title: 'Notes App',
    category: 'Application',
    status: 'Utility Build',
    url: 'https://kaifali68791-creator.github.io/notes/',
    description:
      'A clean, straightforward browser notes application created to practice everyday utility workflows.',
    size: 'standard',
  },
];

export const UPCOMING_PROJECTS: UpcomingProject[] = [
  {
    id: 'demo-bio-data',
    title: 'Demo Bio Data',
    stage: 'Early Concept',
    description:
      'A sample version of an earlier biodata and portfolio layout built to demonstrate concepts and gather feedback.',
  },
  {
    id: 'bc-calc',
    title: 'BC Calc',
    stage: 'In Development',
    description:
      'A custom calculator project created for another person. Its unique functionality and internal details remain confidential.',
    confidential: true,
  },
  {
    id: 'resumio',
    title: 'Resumio',
    stage: 'Upcoming',
    description:
      'An upcoming resume and biodata builder designed so users can enter their details and compose clean resumes and biodata.',
  },
  {
    id: 'student-skill-analyzer',
    title: 'Student Skill Analyzer',
    stage: 'Upcoming',
    description:
      'An upcoming student-focused tool aimed at analyzing learners’ skills and offering structured suggestions and future guidance.',
  },
];

export const CERTIFICATES: CertificateItem[] = [
  {
    id: 'sih-internal-2026',
    title: 'Internal Hackathon for SIH 2026',
    subtitle: 'Certificate of Participation · Smart India Hackathon 2026',
    issuer: 'Audisankara College of Engineering & Technology (Autonomous) · ACIC-ASIIC',
    year: '2026',
    issuedDate: '10 September 2026',
    detail:
      'Participated in the Internal Hackathon for SIH 2026 held on 10th September 2026 at Audisankara College of Engineering & Technology, Gudur, in association with Ministry of Education (Government of India), AICTE, and MoE’s Innovation Cell.',
    width: 1292,
    height: 962,
    thumbWebp480: resolvePublicAsset('assets/thumbnails/cert-sih-2026-480w.webp'),
    thumbWebp800: resolvePublicAsset('assets/thumbnails/cert-sih-2026-800w.webp'),
    thumbFallbackSrc: resolvePublicAsset('assets/thumbnails/cert-sih-2026-thumb.jpg'),
    imageSrc: resolvePublicAsset('assets/aistudio/image_a913dd8e.png'),
    imageAlt:
      'Internal Hackathon for SIH 2026 Certificate of Participation awarded to Kaif Ali by Audisankara College of Engineering and Technology on 10 September 2026',
  },
  {
    id: 'codesprint-2026',
    title: 'CodeSprint-2026',
    subtitle: '8-Hours National Level Hackathon · Certificate of Participation',
    issuer: 'Audisankara (Deemed to be University) · ACIC-ASIIC',
    year: '2026',
    issuedDate: '08 August 2026',
    detail:
      'Actively participated in CodeSprint-2026, an 8-hours national level hackathon conducted by Audisankara (Deemed to be University) on 08 August 2026.',
    width: 1188,
    height: 882,
    thumbWebp480: resolvePublicAsset('assets/thumbnails/cert-codesprint-2026-480w.webp'),
    thumbWebp800: resolvePublicAsset('assets/thumbnails/cert-codesprint-2026-800w.webp'),
    thumbFallbackSrc: resolvePublicAsset('assets/thumbnails/cert-codesprint-2026-thumb.jpg'),
    imageSrc: resolvePublicAsset('assets/aistudio/image_c1ba6700.png'),
    imageAlt:
      'CodeSprint-2026 8-Hours National Level Hackathon Certificate of Participation awarded to M. Kaif Ali by Audisankara Deemed to be University on 08 August 2026',
  },
  {
    id: 'bseb-2024',
    title: 'Secondary School Examination, 2024',
    subtitle: 'Official Board Certificate · First Division',
    issuer: 'Bihar School Examination Board (BSEB), Patna',
    year: '2024',
    issuedDate: '01 October 2024',
    detail:
      'Passed the Annual Secondary Examination of the Bihar School Examination Board held in February 2024 from Patna Collegiate School, Patna, placed in First Division.',
    width: 635,
    height: 878,
    thumbWebp480: resolvePublicAsset('assets/thumbnails/cert-bseb-2024-480w.webp'),
    thumbWebp800: resolvePublicAsset('assets/thumbnails/cert-bseb-2024-800w.webp'),
    thumbFallbackSrc: resolvePublicAsset('assets/thumbnails/cert-bseb-2024-thumb.jpg'),
    imageSrc: resolvePublicAsset('assets/aistudio/image_2fb88016.png'),
    imageAlt:
      'Bihar School Examination Board Secondary School Examination 2024 official passing certificate issued to Kaif Ali from Patna Collegiate School in First Division',
  },
  {
    id: 'bseb-provisional-2024',
    title: 'Secondary School Examination, 2024 — Provisional Certificate',
    subtitle: 'Provisional Certificate · First Division',
    issuer: 'Bihar School Examination Board, Patna',
    year: '2024',
    issuedDate: '31 March 2024',
    detail:
      'Provisional certificate confirming passing of the Annual Secondary School Examination, 2024 from Patna Collegiate School, Patna, placed in First Division.',
    width: 981,
    height: 706,
    thumbWebp480: resolvePublicAsset('assets/thumbnails/cert-bseb-provisional-2024-480w.webp'),
    thumbWebp800: resolvePublicAsset('assets/thumbnails/cert-bseb-provisional-2024-800w.webp'),
    thumbFallbackSrc: resolvePublicAsset('assets/thumbnails/cert-bseb-provisional-2024-thumb.jpg'),
    imageSrc: resolvePublicAsset('assets/aistudio/image_0d4c3cc2.png'),
    imageAlt:
      'Bihar School Examination Board Patna Provisional Certificate for Secondary School Examination 2024 issued to Kaif Ali from Patna Collegiate School in First Division',
  },
];
