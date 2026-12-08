import { QUESTS, questsFor } from '../lib/game';
import type { Course, Game, Progress } from '../types';

export default function AdventureMap({ game, course, prog }: { game: Game; course: Course | null; prog: Progress }) {
  const daily = questsFor(game);
  const completed = course
    ? [...new Set((prog.completedLessons?.[course.title] ?? []).filter((index) => index >= 0 && index < course.lessons.length))].length
    : 0;
  const total = course?.lessons.length ?? 0;
  const allLessonsDone = total > 0 && completed >= total;
  const regions = [
    { icon: '🏰', name: 'The Academy Gate', detail: 'Your journey begins here', open: true, done: true },
    { icon: '🌲', name: 'Knowledge Forest', detail: course ? course.title : 'Generate your first course to enter', open: !!course, done: !!course },
    { icon: '📚', name: 'The Study Hall', detail: course ? `${completed} of ${total} lessons mastered` : 'Complete lessons to unlock this region', open: !!course && completed > 0, done: !!course && completed > 0 },
    { icon: '⚔️', name: 'Training Grounds', detail: 'Test your knowledge in the boss trial', open: !!course && allLessonsDone, done: !!prog.boss },
    { icon: '👑', name: 'The Boss Citadel', detail: prog.boss ? 'The boss has been defeated' : 'Prove your mastery to claim this region', open: !!course && allLessonsDone, done: !!prog.boss },
  ];
  const finished = QUESTS.filter((quest) => daily.done.includes(quest.k)).length;

  return (
    <div className="mt-5 space-y-4">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-gold">Your campaign</p>
            <h3 className="mt-1 text-2xl sm:text-3xl">The Academy Realms</h3>
            <p className="mt-1 text-sm text-mute">Every lesson moves your adventure forward.</p>
          </div>
          <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-xs font-bold text-gold">{regions.filter((region) => region.done).length}/{regions.length} regions cleared</span>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-5">
          {regions.map((region, index) => (
            <div key={region.name} className="relative min-w-0 rounded-xl border p-3" style={{ borderColor: region.done ? 'rgba(224,184,74,.55)' : region.open ? 'rgba(139,116,255,.45)' : 'rgba(255,255,255,.09)', background: region.done ? 'rgba(224,184,74,.09)' : region.open ? 'rgba(116,87,245,.10)' : 'rgba(255,255,255,.025)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-2xl" aria-hidden="true">{region.open ? region.icon : '🔒'}</span>
                <span className={region.done ? 'text-xs font-bold text-gold' : region.open ? 'text-xs font-bold text-violet-200' : 'text-xs text-mute'}>{region.done ? 'CLEARED' : region.open ? 'AVAILABLE' : 'LOCKED'}</span>
              </div>
              <p className="mt-3 text-sm font-bold leading-tight">{region.name}</p>
              <p className="mt-1 min-h-10 text-xs leading-relaxed text-mute">{region.detail}</p>
              {index < regions.length - 1 && <span className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 text-gold/70 sm:block">›</span>}
            </div>
          ))}
        </div>
        {course && (
          <div className="mt-4 rounded-xl border border-line bg-night/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-mute">Active campaign</span>
              <span className="text-sm font-bold text-gold">{total ? Math.round(completed / total * 100) : 0}%</span>
            </div>
            <p className="mt-1 truncate font-semibold">{course.title}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold" style={{ width: `${total ? completed / total * 100 : 0}%` }} />
            </div>
            <p className="mt-2 text-xs text-mute">{completed} lessons completed · {Math.max(0, total - completed)} remaining before the boss trial</p>
          </div>
        )}
      </section>

      <section className="card">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-gold">Mission control</p>
            <h3 className="mt-1 text-2xl">Daily quest board</h3>
            <p className="mt-1 text-sm text-mute">Small wins today. Stronger scholar tomorrow.</p>
          </div>
          <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-xs font-bold text-gold">{finished}/{QUESTS.length} completed</span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {QUESTS.map((quest) => {
            const value = Math.min(daily[quest.k], quest.n);
            const done = daily.done.includes(quest.k);
            const pct = Math.round(value / quest.n * 100);
            return (
              <div key={quest.k} className="rounded-xl border border-line bg-night/70 p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xl" aria-hidden="true">{done ? '🏆' : quest.k === 'l' ? '📖' : quest.k === 'c' ? '🎯' : '⚔️'}</span>
                  <span className="text-xs font-bold text-gold">{done ? 'CLAIMED' : `+${quest.xp} XP`}</span>
                </div>
                <p className="mt-2 text-sm font-bold">{quest.title}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-mute"><span>{value}/{quest.n} progress</span><span>{pct}%</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold" style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-mute">Quest progress resets daily. XP rewards are granted automatically when each mission is completed.</p>
      </section>
    </div>
  );
}
