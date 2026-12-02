import { useEffect, useRef, useState } from 'react';
import { X, Terminal } from 'lucide-react';
import { runTerminalCommand, type TerminalEntry } from '../utils/terminalCommands';

interface SecretTerminalProps {
  open: boolean;
  onClose: () => void;
}

interface HistoryLine {
  id: number;
  prompt?: string;
  entries: TerminalEntry[];
}

export function SecretTerminal({ open, onClose }: SecretTerminalProps) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<HistoryLine[]>([
    {
      id: 0,
      entries: [
        { kind: 'accent', text: 'KAIF Interactive Terminal — Optional Explorer' },
        { kind: 'output', text: 'Type "help" to list commands, or "exit" to close.' },
      ],
    },
  ]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cmdText = input.trim();
    if (!cmdText) return;

    const result = runTerminalCommand(cmdText);
    setInput('');

    if (result.action === 'clear') {
      setHistory([]);
      return;
    }

    if (result.action === 'close') {
      onClose();
      return;
    }

    if (result.action && 'navigateSection' in result.action) {
      const targetId = result.action.navigateSection;
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
      onClose();
      return;
    }

    setHistory((prev) => [
      ...prev,
      {
        id: nextId.current++,
        prompt: cmdText,
        entries: result.entries,
      },
    ]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Developer Terminal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
    >
      <div className="w-full max-w-2xl bg-[#08090C] border border-white/15 shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#0D0E12] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-300">
            <Terminal className="w-4 h-4 text-red-500" />
            <span>kaif@beyond-the-screen</span>
          </div>
          <button
            type="button"
            data-sfx="control"
            onClick={onClose}
            aria-label="Close developer terminal"
            className="neon-btn p-1.5 text-zinc-400 border border-transparent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 h-72 overflow-y-auto font-mono text-xs space-y-3">
          {history.map((item) => (
            <div key={item.id} className="space-y-1">
              {item.prompt && (
                <p className="text-zinc-400">
                  <span className="text-red-500 mr-2">$</span>
                  <span className="text-white">{item.prompt}</span>
                </p>
              )}
              {item.entries.map((entry, idx) => (
                <p
                  key={idx}
                  className={`whitespace-pre-wrap leading-relaxed ${
                    entry.kind === 'error'
                      ? 'text-red-400'
                      : entry.kind === 'accent'
                        ? 'text-zinc-100 font-semibold'
                        : 'text-zinc-400'
                  }`}
                >
                  {entry.text}
                </p>
              ))}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="px-4 py-3 border-t border-white/10 bg-[#060608] flex items-center gap-2 font-mono text-xs"
        >
          <label htmlFor="terminal-command-input" className="text-red-500 shrink-0">
            $
          </label>
          <input
            ref={inputRef}
            id="terminal-command-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter command (help, whoami, projects, goto contact)..."
            autoComplete="off"
            className="flex-1 bg-transparent text-white placeholder:text-zinc-600 focus:outline-none"
          />
          <button
            type="submit"
            data-sfx="cta"
            className="neon-btn-cta px-3 py-1.5 text-[11px] font-semibold text-white border border-red-600/50 bg-red-700 hover:bg-red-600"
          >
            <span>Run</span>
          </button>
        </form>
      </div>
    </div>
  );
}
