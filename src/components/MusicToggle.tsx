import { musicSupported } from '../lib/music';

/** Small mute / play button. Music is optional and never forced on the player. */
export default function MusicToggle({ on, onToggle, className = '' }: { on: boolean; onToggle: () => void; className?: string }) {
  if (!musicSupported()) return null;
  return (
    <button
      onClick={onToggle}
      aria-pressed={on}
      aria-label={on ? 'Mute music' : 'Play music'}
      className={`inline-flex items-center gap-1.5 rounded-full border border-gold/55 bg-white/5 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white hover:border-gold ${className}`}
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
      <span className="hidden sm:inline">Music</span>
    </button>
  );
}
