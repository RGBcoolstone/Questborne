
import { QUESTS, level, questsFor } from '../lib/game';
import type { Game, Player } from '../types';
import Avatar from './Avatar';

export default function Sidebar({
  game,
  player,
  nextUnlock,
}: {
  game: Game;
  player: Player;
  nextUnlock?: string;
}) {
  const l = level(game.xp);
  const q = questsFor(game);

  return (
    <aside aria-label="Player status" className="sticky top-24 hidden self-start lg:block">
      <div className="card mt-4">
        <div className="flex items-center gap-3">
          <Avatar value={player.avatar} size={56} />
          <div className="min-w-0">
            <b className="block whitespace-normal break-words font-display text-lg leading-tight">{player.name}</b>
            <span className="text-sm text-mute">LV {l.n} · {l.title}</span>
          </div>
        </div>
        <div className="my-3 h-2.5 overflow-hidden rounded bg-line">
          <i
            className="block h-full bg-gradient-to-r from-violet to-gold"
            style={{ width: `${l.pct}%` }}
          />
        </div>
        <p className="text-xs text-mute">
          {150 - l.into} XP to level {l.n + 1} · 🔥 {game.streak}-day streak
        </p>
      </div>

      <div className="card">
        <h3 className="mb-2 text-lg">Today’s quests</h3>
        <div className="space-y-3">
          {QUESTS.map((x) => {
            const v = Math.min(q[x.k], x.n);
            const done = q.done.includes(x.k);

            return (
              <div key={x.k} className="flex items-center justify-between gap-3 text-sm">
                <span className={done ? 'text-mute line-through' : ''}>
                  {done ? '✅' : '🎯'} {x.title}
                </span>
                <span className="text-xs text-mute">
                  {v}/{x.n}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {nextUnlock && (
        <p className="rounded-xl border border-dashed border-line p-3 text-xs text-mute">
          🔒 Next unlock: {nextUnlock}
        </p>
      )}
    </aside>
  );
}
