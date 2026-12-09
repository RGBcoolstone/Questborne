import { useEffect, useRef, useState } from 'react';
import { level } from '../lib/game';
import type { Game, Player } from '../types';
import Avatar from './Avatar';
import Logo from './Logo';
import MusicToggle from './MusicToggle';

type Props = { game: Game; player: Player; onSignOut?: () => void; music?: { on: boolean; toggle: () => void; musicVolume?: number; sfxVolume?: number; onMusicVolume?: (value: number) => void; onSfxVolume?: (value: number) => void } };

const ITEM = 'flex min-h-[40px] w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-ink hover:bg-white/10';

/**
 * One compact row on every screen size: brand, level and XP, then a profile button.
 * Secondary controls (streak, music, sign out) live one level down in the profile menu.
 */
export default function Header({ game, player, onSignOut, music }: Props) {
  const l = level(game.xp);
  const signedIn = !!onSignOut;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b-2 border-gold bg-deep shadow-[0_3px_0_-1px_#070920,0_4px_0_-1px_rgba(224,184,74,.25)]">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2 sm:px-5 lg:max-w-5xl">
        <div className="flex flex-none items-center gap-2 font-display text-xl font-extrabold tracking-wider text-white sm:text-2xl">
          <Logo size={40} />
          <span className="hidden leading-none min-[420px]:inline">
            Questborne<small className="ml-2 hidden text-[10px] font-bold tracking-[.35em] text-gold md:inline">ACADEMY</small>
          </span>
        </div>

        {signedIn ? (
          <div className="flex min-w-0 flex-1 items-center gap-2" aria-label="Your level and XP">
            <span className="chip flex-none border-violet bg-violet">
              LV {l.n}<span className="hidden sm:inline"> · {l.title}</span>
            </span>
            <span className="h-2 min-w-[24px] flex-1 overflow-hidden rounded bg-white/20 sm:max-w-[220px]">
              <i className="block h-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${l.pct}%` }} />
            </span>
            <span className="chip hidden flex-none sm:inline-block">{game.xp} XP</span>
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {signedIn ? (
          <div ref={box} className="relative flex-none">
            <button
              aria-expanded={open}
              aria-haspopup="menu"
              onClick={() => setOpen(!open)}
              className="flex min-h-[40px] items-center gap-2 rounded-full border border-gold/55 bg-white/5 py-1 pl-1 pr-3 text-sm font-semibold text-white hover:border-gold"
            >
              <Avatar value={player.avatar} size={30} />
              <span className="hidden max-w-[8rem] truncate sm:inline">{player.name}</span>
              <span aria-hidden="true" className="text-xs">▾</span>
            </button>
            {open && (
              <div role="menu" aria-label="Player menu" className="absolute right-0 top-full z-40 mt-2 w-60 rounded-xl border border-gold/55 bg-panel p-2 shadow-xl">
                <div className="px-3 py-2">
                  <b className="block">{player.name}</b>
                  <span className="text-xs text-mute">LV {l.n} · {l.title}</span>
                </div>
                <div className="mx-3 mb-2 flex gap-2">
                  <span className="chip">{game.xp} XP</span>
                  <span className="chip">🔥 {game.streak}-day</span>
                </div>
                {music && (
                  <button role="menuitem" className={ITEM} onClick={music.toggle}>
                    <span aria-hidden="true">{music.on ? '🔊' : '🔇'}</span>
                    {music.on ? 'Mute music' : 'Play music'}
                  </button>
                )}
                {music && (
                  <div className="mx-3 my-2 space-y-3 rounded-lg border border-white/10 bg-black/15 p-3" aria-label="Audio settings">
                    <label className="block text-xs font-semibold text-ink">Background music <span className="float-right text-mute">{music.musicVolume ?? 65}%</span>
                      <input aria-label="Background music volume" className="mt-2 w-full accent-violet-400" type="range" min="0" max="100" step="5" value={music.musicVolume ?? 65} onChange={e=>music.onMusicVolume?.(Number(e.target.value))} />
                    </label>
                    <label className="block text-xs font-semibold text-ink">Sound effects <span className="float-right text-mute">{music.sfxVolume ?? 80}%</span>
                      <input aria-label="Sound effects volume" className="mt-2 w-full accent-violet-400" type="range" min="0" max="100" step="5" value={music.sfxVolume ?? 80} onChange={e=>music.onSfxVolume?.(Number(e.target.value))} />
                    </label>
                  </div>
                )}
                <button role="menuitem" className={ITEM} onClick={() => { setOpen(false); onSignOut?.(); }}>
                  <span aria-hidden="true">↩</span> Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          music && <MusicToggle on={music.on} onToggle={music.toggle} />
        )}
      </div>
    </header>
  );
}
