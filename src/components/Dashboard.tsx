import { useMemo } from 'react';
import { BADGES, level } from '../lib/game';
import type { Course, Game, HistItem, Progress } from '../types';
import type { Tab } from '../lib/unlock';
import Avatar from './Avatar';
import AdventureMap from './AdventureMap';
import PageHead from './PageHead';

export default function Dashboard({ game, hist, course, prog, player, onNavigate }: {
  game: Game;
  hist: HistItem[];
  course: Course | null;
  prog: Progress;
  player: { name: string; avatar: string };
  onNavigate: (tab: Tab) => void;
}) {
  const rank = level(game.xp);
  const completedLessons = course
    ? [...new Set((prog.completedLessons?.[course.title] ?? []).filter((index) => index >= 0 && index < course.lessons.length))].length
    : 0;
  const lessonTotal = course?.lessons.length ?? 0;
  const lessonPct = lessonTotal ? Math.round(completedLessons / lessonTotal * 100) : 0;
  const totalQuestions = hist.reduce((sum, item) => sum + item.total, 0);
  const correctAnswers = hist.reduce((sum, item) => sum + item.score, 0);
  const average = hist.length ? Math.round(hist.reduce((sum, item) => sum + (item.total ? item.score / item.total : 0), 0) / hist.length * 100) : 0;
  const best = hist.reduce((top, item) => Math.max(top, item.total ? Math.round(item.score / item.total * 100) : 0), 0);
  const mockAttempts = hist.filter((item) => item.mock).length;
  const weakTopics = useMemo(() => {
    const counts = new Map<string, number>();
    hist.forEach((item) => item.weak.forEach((topic) => counts.set(topic, (counts.get(topic) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [hist]);
  const recent = [...hist].slice(-6);
  const recentHistory = [...hist].reverse().slice(0, 5);
  const earnedBadges = game.badges.filter((id) => BADGES[id]);

  return (
    <div className="qb-dashboard">
      <PageHead title="Progress dashboard" sub="Your learning stats, milestones and the areas worth strengthening next." />

      <section data-tour="dashboard-progress" className="card qb-dashboard-hero mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar value={player.avatar} size={60} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-mute">Welcome back,</p>
            <h3 className="truncate text-2xl">{player.name}</h3>
            <p className="text-sm font-semibold text-gold">Level {rank.n} · {rank.title}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-extrabold text-gold">{game.xp.toLocaleString()}</p>
            <p className="text-xs text-mute">total XP earned</p>
          </div>
        </div>
        <div className="mt-5 h-3 overflow-hidden rounded-full bg-line">
          <i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold transition-all duration-700" style={{ width: `${rank.pct}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-mute">
          <span>{rank.into} / 150 XP this level</span>
          <span>{150 - rank.into} XP to level {rank.n + 1}</span>
        </div>
      </section>

      <section className="qb-dashboard-actions mt-4 grid gap-3 sm:grid-cols-3" aria-label="Study shortcuts">
        <button type="button" className="qb-dashboard-action qb-dashboard-action-primary" onClick={() => onNavigate('setup')}>
          <span className="qb-dashboard-action-icon" aria-hidden="true">✦</span>
          <span className="min-w-0 text-left"><b className="block">Continue learning</b><small className="block">{course ? course.title : 'Build your first course'}</small></span>
          <span className="ml-auto" aria-hidden="true">›</span>
        </button>
        <button type="button" className="qb-dashboard-action" onClick={() => onNavigate('tutor')}>
          <span className="qb-dashboard-action-icon" aria-hidden="true">☼</span>
          <span className="min-w-0 text-left"><b className="block">Ask Gandalf</b><small className="block">Get help with a difficult topic</small></span>
          <span className="ml-auto" aria-hidden="true">›</span>
        </button>
        <button type="button" className="qb-dashboard-action" onClick={() => onNavigate('quests')}>
          <span className="qb-dashboard-action-icon" aria-hidden="true">⚑</span>
          <span className="min-w-0 text-left"><b className="block">View daily quests</b><small className="block">Keep your study momentum</small></span>
          <span className="ml-auto" aria-hidden="true">›</span>
        </button>
      </section>

      <AdventureMap game={game} course={course} prog={prog} onNavigate={onNavigate} />

      <section className="qb-dashboard-stats mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Learning statistics">
        {[
          { label: 'Exam attempts', value: hist.length.toString(), note: `${mockAttempts} timed mock` },
          { label: 'Average score', value: hist.length ? `${average}%` : '—', note: 'Average per attempt' },
          { label: 'Best score', value: hist.length ? `${best}%` : '—', note: 'Personal best' },
          { label: 'Day streak', value: `🔥 ${game.streak}`, note: 'Consecutive active days' },
        ].map((stat) => (
          <div key={stat.label} className="card qb-dashboard-stat !mt-0">
            <p className="text-xs text-mute">{stat.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold">{stat.value}</p>
            <p className="mt-1 text-[11px] text-mute">{stat.note}</p>
          </div>
        ))}
      </section>

      <section className="card qb-dashboard-panel">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-2xl">Performance overview</h3>
            <p className="mt-1 text-sm text-mute">Based on your recorded exam attempts.</p>
          </div>
          <p className="text-sm font-semibold text-gold">{correctAnswers}/{totalQuestions} correct answers</p>
        </div>
        {recent.length ? (
          <>
            <div className="mt-5 flex h-36 items-end gap-2 sm:gap-3" aria-label="Recent exam scores">
              {recent.map((item, index) => {
                const pct = item.total ? Math.round(item.score / item.total * 100) : 0;
                return (
                  <div key={`${item.title}-${item.date}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs font-bold">{pct}%</span>
                    <div className="flex h-24 w-full items-end overflow-hidden rounded-t-md bg-line">
                      <i className="block w-full rounded-t-md bg-gradient-to-t from-violet to-gold transition-all duration-700" style={{ height: `${Math.max(pct, 3)}%` }} />
                    </div>
                    <span className="w-full truncate text-center text-[10px] text-mute">{item.date}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-mute">Showing your latest {recent.length} attempts, oldest to newest.</p>
          </>
        ) : (
          <div className="mt-4 rounded-xl bg-night p-5 text-center">
            <p className="text-3xl">📊</p>
            <p className="mt-2 font-semibold">Your score trend starts here</p>
            <p className="mt-1 text-sm text-mute">Complete a boss exam or timed mock to see your performance chart.</p>
          </div>
        )}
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
        <div className="mt-4 rounded-xl border border-line bg-night p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-mute">Current course progress</p>
              <p className="mt-1 truncate font-semibold">{course?.title ?? 'No active course yet'}</p>
            </div>
            {course && <p className="font-display text-xl font-extrabold text-gold">{lessonPct}%</p>}
          </div>
          {course ? (
            <>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line">
                <i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold transition-all duration-700" style={{ width: `${lessonPct}%` }} />
              </div>
              <p className="mt-2 text-xs text-mute">{completedLessons} of {lessonTotal} lessons completed</p>
            </>
          ) : <p className="mt-2 text-xs text-mute">Generate or open a course to start tracking lesson completion.</p>}
        </div>
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-2xl">Topics to strengthen</h3>
          <span className="text-xs text-mute">From incorrect exam answers</span>
        </div>
        {weakTopics.length ? (
          <div className="mt-3 space-y-2">
            {weakTopics.map(([topic, count]) => (
              <div key={topic} className="flex items-center justify-between gap-3 rounded-lg border-l-4 border-gold bg-night p-3">
                <span className="font-semibold">{topic}</span>
                <span className="shrink-0 text-xs text-mute">Missed in {count} {count === 1 ? 'attempt' : 'attempts'}</span>
              </div>
            ))}
            <p className="text-xs text-mute">Use Review or ask the AI Tutor to explain these topics again.</p>
          </div>
        ) : <p className="mt-3 text-sm text-mute">No weak topics recorded yet. Complete an exam to start tracking what needs more practice.</p>}
      </section>

      <section className="card">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-2xl">Achievements</h3>
          <span className="text-sm font-semibold text-gold">{earnedBadges.length}/{Object.keys(BADGES).length} unlocked</span>
        </div>
        {earnedBadges.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {earnedBadges.map((id) => (
              <span key={id} className="rounded-full border border-gold/40 bg-gold/10 px-3 py-2 text-sm font-semibold text-gold">🏅 {BADGES[id]}</span>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-mute">Your first achievement is waiting. Generate a course and start learning.</p>}
      </section>

      <section className="card">
        <h3 className="text-2xl">Recent exam history</h3>
        {recentHistory.length ? (
          <div className="mt-3 space-y-2">
            {recentHistory.map((item, index) => {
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
        ) : <p className="mt-3 text-sm text-mute">Your exam attempts will appear here after your first exam.</p>}
      </section>
    </div>
  );
}
