import { level } from '../lib/game';
import type { Game } from '../types';

export default function Header({ game }: { game: Game }) {
  const l = level(game.xp);
  return (
    <header className="border-b-4 border-gold bg-navy">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-5 py-2">
        <div className="flex items-center gap-3">
          <img src="/miva-logo.png" alt="Miva Open University" className="h-[54px] w-auto" />
          <span className="h-8 w-px bg-gold/60" />
          <span className="font-serif text-lg font-semibold uppercase tracking-[.3em] text-white">Study Hall</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white" aria-label="Your level and XP">
          <span className="rounded-full bg-red px-3 py-0.5">LV {l.n} · {l.title}</span>
          <span className="h-2 w-16 overflow-hidden rounded bg-white/20">
            <i className="block h-full bg-gradient-to-r from-gold to-white transition-all" style={{ width: `${l.pct}%` }} />
          </span>
          <span className="rounded-full border border-gold/50 px-3 py-0.5">{game.xp} XP</span>
          <span className="rounded-full border border-gold/50 px-3 py-0.5">🔥 {game.streak}</span>
        </div>
      </div>
    </header>
  );
}
