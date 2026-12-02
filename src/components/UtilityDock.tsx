import { ArrowUp, Music, Pause, Terminal, Volume2, VolumeX } from 'lucide-react';

interface UtilityDockProps {
  visible: boolean;
  musicPlaying: boolean;
  muted: boolean;
  volume: number;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onOpenTerminal: () => void;
}

export function UtilityDock({
  visible,
  musicPlaying,
  muted,
  volume,
  onToggleMusic,
  onToggleMute,
  onVolumeChange,
  onOpenTerminal,
}: UtilityDockProps) {
  if (!visible) return null;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-center gap-1.5 bg-[#0B0C10]/95 border border-white/15 px-2.5 py-1.5 shadow-xl">
      <button
        type="button"
        data-magnetic
        data-sfx="control"
        onClick={onToggleMusic}
        aria-label={musicPlaying ? 'Pause ambient music' : 'Play ambient music'}
        aria-pressed={musicPlaying}
        className="neon-btn group inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 border border-transparent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        {musicPlaying ? (
          <Pause className="w-3.5 h-3.5 text-red-500 transition-transform duration-200 group-hover:scale-110" />
        ) : (
          <Music className="w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 group-hover:scale-110 group-hover:text-red-400" />
        )}
        <span className="hidden sm:inline">{musicPlaying ? 'On' : 'Audio'}</span>
      </button>

      <button
        type="button"
        data-magnetic
        data-sfx="control"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        aria-pressed={muted}
        className="neon-btn group p-1.5 text-zinc-300 border border-transparent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        {muted ? (
          <VolumeX className="w-3.5 h-3.5 text-red-400 transition-transform duration-200 group-hover:scale-110" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 group-hover:text-red-400" />
        )}
      </button>

      <input
        type="range"
        min={0}
        max={100}
        value={muted ? 0 : Math.round(volume * 100)}
        onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
        aria-label="Floating ambient audio volume"
        className="hidden sm:block w-14 accent-red-600 cursor-pointer"
      />

      <button
        type="button"
        data-magnetic
        data-sfx="control"
        onClick={onOpenTerminal}
        aria-label="Open developer terminal"
        className="neon-btn group p-1.5 text-zinc-300 border border-transparent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        <Terminal className="w-3.5 h-3.5 text-red-500 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
      </button>

      <span aria-hidden="true" className="w-px h-4 bg-white/15 mx-0.5" />

      <button
        type="button"
        data-magnetic
        data-sfx="control"
        onClick={scrollToTop}
        aria-label="Back to top"
        className="neon-btn group p-1.5 text-zinc-200 border border-transparent hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        <ArrowUp className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" />
      </button>
    </div>
  );
}
