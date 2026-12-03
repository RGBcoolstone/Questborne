import { level } from '../lib/game';
import type { Game, Player } from '../types';
import Avatar from './Avatar';
import Logo from './Logo';
import MusicToggle from './MusicToggle';

export default function Header({ game, player, onSignOut, music }: { game: Game; player: Player; onSignOut?: () => void; music?: { on: boolean; toggle: () => void } }) {
  const l = level(game.xp);
  return (
    <header className="border-b-2 border-gold bg-deep shadow-[0_3px_0_-1px_#070920,0_4px_0_-1px_rgba(224,184,74,.25)]">
      <div className="mx-auto flex max-w-3xl flex-col items-start gap-2 px-5 py-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-wider text-white">
          <Logo />
          <span className="leading-none">Questborne<small className="ml-2 hidden align-middle text-[10px] font-bold tracking-[.35em] text-gold sm:inline">ACADEMY</small></span>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-label="Your level and XP">
          {player.name && <span className="chip bg-white/10"><Avatar value={player.avatar} size={18} /> {player.name}</span>}
          <span className="chip border-violet bg-violet">LV {l.n} · {l.title}</span>
          <span className="h-2 w-16 overflow-hidden rounded bg-white/20">
            <i className="block h-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${l.pct}%` }} />
          </span>
          <span className="chip">{game.xp} XP</span>
          <span className="chip">🔥 {game.streak}</span>
          {music && <MusicToggle on={music.on} onToggle={music.toggle} />}
          {onSignOut && <button className="chip min-h-[36px] cursor-pointer bg-transparent" onClick={onSignOut}>Sign out</button>}
        </div>
      </div>
    </header>
  );
}
