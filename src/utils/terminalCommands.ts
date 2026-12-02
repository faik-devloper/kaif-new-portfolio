import {
  FEATURED_PROJECTS,
  OTHER_PROJECTS,
  PERSONAL_PROFILE,
  UPCOMING_PROJECTS,
} from '../data/portfolioData';

export interface TerminalEntry {
  kind: 'output' | 'error' | 'accent';
  text: string;
}

export interface TerminalCommandResult {
  entries: TerminalEntry[];
  action?: 'clear' | 'close' | { navigateSection: string };
}

const SECTION_MAP: Record<string, string> = {
  hero: 'hero',
  about: 'about',
  journey: 'journey',
  education: 'journey',
  skills: 'skills',
  projects: 'projects',
  certificates: 'certificates',
  contact: 'contact',
};

export function runTerminalCommand(rawInput: string): TerminalCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { entries: [] };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').toLowerCase();

  switch (cmd) {
    case 'help':
      return {
        entries: [
          { kind: 'accent', text: 'Available commands:' },
          { kind: 'output', text: '  whoami       — Developer profile & creative vision' },
          { kind: 'output', text: '  projects     — List featured, archive, and upcoming builds' },
          { kind: 'output', text: '  education    — Academic & polytechnic timeline' },
          { kind: 'output', text: '  socials      — Direct contact & social channels' },
          { kind: 'output', text: '  goto <sec>   — Jump to section (about, journey, projects, skills, contact)' },
          { kind: 'output', text: '  clear        — Clear terminal history' },
          { kind: 'output', text: '  exit         — Close terminal overlay' },
        ],
      };

    case 'whoami':
      return {
        entries: [
          { kind: 'accent', text: PERSONAL_PROFILE.title },
          { kind: 'output', text: PERSONAL_PROFILE.role },
          { kind: 'output', text: PERSONAL_PROFILE.intro },
          { kind: 'output', text: `Languages spoken: ${PERSONAL_PROFILE.spokenLanguages.join(' · ')}` },
        ],
      };

    case 'projects':
      return {
        entries: [
          { kind: 'accent', text: 'Featured Works:' },
          ...FEATURED_PROJECTS.map((p) => ({
            kind: 'output' as const,
            text: `  • ${p.title} (${p.status})`,
          })),
          { kind: 'accent', text: 'Other Interactive Builds:' },
          ...OTHER_PROJECTS.map((p) => ({
            kind: 'output' as const,
            text: `  • ${p.title} [${p.category}]`,
          })),
          { kind: 'accent', text: 'Upcoming / Early Stage:' },
          ...UPCOMING_PROJECTS.map((p) => ({
            kind: 'output' as const,
            text: `  • ${p.title} (${p.stage})`,
          })),
        ],
      };

    case 'education':
      return {
        entries: [
          { kind: 'accent', text: 'Education Path:' },
          { kind: 'output', text: '  2024: Class 10 (First Division) — Patna Collegiate School, Patna' },
          { kind: 'output', text: '  Pivot: Discontinued PCM intermediate to pursue applied computing' },
          { kind: 'output', text: '  Present: Diploma in Computer Engineering (2nd Year, 3rd Sem) — Audisankara College, AP' },
        ],
      };

    case 'socials':
      return {
        entries: [
          { kind: 'accent', text: 'Available Channels:' },
          { kind: 'output', text: '  Email · WhatsApp · GitHub · LinkedIn · Instagram' },
          { kind: 'output', text: '  Use the Contact section or type "goto contact" to connect.' },
        ],
      };

    case 'goto': {
      const target = SECTION_MAP[arg];
      if (!target) {
        return {
          entries: [
            {
              kind: 'error',
              text: `Unknown section "${arg || ''}". Try: about, journey, skills, projects, certificates, contact.`,
            },
          ],
        };
      }
      return {
        entries: [{ kind: 'accent', text: `Navigating to #${target}...` }],
        action: { navigateSection: target },
      };
    }

    case 'clear':
      return { entries: [], action: 'clear' };

    case 'exit':
    case 'quit':
      return { entries: [], action: 'close' };

    default:
      return {
        entries: [
          {
            kind: 'error',
            text: `Command not found: "${cmd}". Type "help" for available commands.`,
          },
        ],
      };
  }
}
