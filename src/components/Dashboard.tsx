import { useMemo } from 'react';
import { BADGES, level } from '../lib/game';
import type { Course, Game, HistItem, Progress } from '../types';
import Avatar from './Avatar';
import PageHead from './PageHead';

export default function Dashboard({ game, hist, course, prog, player }: {
  game: Game;
  hist: HistItem[];
  course: Course | null;
  prog: Progress;
  player: { name: string; avatar: string };
}) {
  const rank = level(game.xp);
  const average = hist.length
    ? Math.round(hist.reduce((sum, item) => sum + (item.total ? item.score / item.total : 0), 0) / hist.length * 100)
    : 0;
  const weakTopics = useMemo(() => {
    const counts = new Map<string, number>();
    hist.forEach((item) => item.weak.forEach((topic) => counts.set(topic, (counts.get(topic) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [hist]);
  const recent = [...hist].reverse().slice(0, 5);

  return (
    <>
      <PageHead title="Progress dashboard" sub="A clear view of your learning journey, achievements and next steps." />
      <section className="card mt-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar value={player.avatar} size={58} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-mute">Welcome back,</p>
            <h3 className="truncate text-2xl">{player.name}</h3>
            <p className="text-sm font-semibold text-gold">Level {rank.n} · {rank.title}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-extrabold text-gold">{game.xp}</p>
            <p className="text-xs text-mute">total XP</p>
          </div>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-line">
          <i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${rank.pct}%` }} />
        </div>
        <p className="mt-2 text-xs text-mute">{150 - rank.into} XP until level {rank.n + 1}</p>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Learning statistics">
        <div className="card !mt-0"><p className="text-xs text-mute">Exam attempts</p><p className="mt-1 font-display text-3xl font-extrabold">{hist.length}</p></div>
        <div className="card !mt-0"><p className="text-xs text-mute">Average score</p><p className="mt-1 font-display text-3xl font-extrabold">{hist.length ? `${average}%` : '—'}</p></div>
        <div className="card !mt-0"><p className="text-xs text-mute">Day streak</p><p className="mt-1 font-display text-3xl font-extrabold">🔥 {game.streak}</p></div>
        <div className="card !mt-0"><p className="text-xs text-mute">Badges earned</p><p className="mt-1 font-display text-3xl font-extrabold">{game.badges.length}/{Object.keys(BADGES).length}</p></div>
      </section>

      <section className="card">
        <h3 className="text-2xl">Learning milestones</h3>
        <div className="mt-3 space-y-3">
          {[
            ['First course generated', prog.built],
            ['First lesson completed', prog.lesson],
            ['Boss exam defeated', prog.boss],
          ].map(([label, done]) => (
            <div key={String(label)} className="flex items-center gap-3 rounded-lg bg-night p-3">
              <span className={done ? 'text-mint' : 'text-mute'} aria-hidden="true">{done ? '✓' : '○'}</span>
              <span className={done ? 'font-semibold' : 'text-mute'}>{label}</span>
              <span className="ml-auto text-xs text-mute">{done ? 'Completed' : 'Not yet'}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-mute">Current course: {course?.title ?? 'No active course yet'}</p>
      </section>

      <section className="card">
        <h3 className="text-2xl">Topics to strengthen</h3>
        {weakTopics.length ? (
          <div className="mt-3 space-y-2">
            {weakTopics.map(([topic, count]) => (
              <div key={topic} className="flex items-center justify-between gap-3 rounded-lg border-l-4 border-gold bg-night p-3">
                <span className="font-semibold">{topic}</span>
                <span className="text-xs text-mute">Missed in {count} {count === 1 ? 'attempt' : 'attempts'}</span>
              </div>
            ))}
            <p className="text-xs text-mute">These topics appeared in your incorrect answers. Use Review to practise them again.</p>
          </div>
        ) : <p className="mt-3 text-sm text-mute">No weak topics recorded yet. Complete a boss exam to start tracking what needs more practice.</p>}
      </section>

      <section className="card">
        <h3 className="text-2xl">Recent exam history</h3>
        {recent.length ? (
          <div className="mt-3 space-y-2">
            {recent.map((item, index) => {
              const pct = item.total ? Math.round(item.score / item.total * 100) : 0;
              return (
                <div key={`${item.title}-${item.date}-${index}`} className="rounded-lg bg-night p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b className="min-w-0 flex-1 truncate">{item.title}</b>
                    <span className={pct >= 70 ? 'text-mint' : 'text-coral'}>{item.score}/{item.total} · {pct}%</span>
                  </div>
                  <p className="mt-1 text-xs text-mute">{item.date}{item.mock ? ' · Timed mock' : ' · Boss exam'}</p>
                </div>
              );
            })}
          </div>
        ) : <p className="mt-3 text-sm text-mute">Your exam attempts will appear here after your first boss exam.</p>}
      </section>
    </>
  );
}
