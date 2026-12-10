import { useEffect, useMemo, useState } from 'react';
import type { Course, Game, Q } from '../types';
import PageHead from './PageHead';

const MODES = [
  { id: 'bronze', name: 'Bronze Trial', icon: '🥉', count: 3, seconds: 90, reward: 30, coins: 15, detail: 'A quick warm-up to sharpen your recall.' },
  { id: 'silver', name: 'Silver Trial', icon: '🥈', count: 5, seconds: 150, reward: 55, coins: 30, detail: 'A longer test of accuracy and consistency.' },
  { id: 'gold', name: 'Gold Trial', icon: '🥇', count: 7, seconds: 210, reward: 80, coins: 50, detail: 'The full challenge. Stay focused under pressure.' },
];
const today = () => new Date().toLocaleDateString('en-CA');
const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function TrainingGrounds({ course, game, onReward }: { course: Course | null; game: Game; onReward: (tier: string, xp: number, coins: number) => void }) {
  const pool = useMemo(() => course ? [...course.lessons.flatMap((lesson) => lesson.quiz), ...course.exam] : [], [course]);
  const [mode, setMode] = useState<typeof MODES[number] | null>(null);
  const [items, setItems] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean; rewarded: boolean } | null>(null);
  const claimed = game.training?.d === today() ? game.training.claimed : [];
  const [runKey, setRunKey] = useState(0);

  function finish(submitted: (number | null)[]) {
    if (!mode || result) return;
    const score = items.reduce((sum, question, index) => sum + (submitted[index] === question.answer ? 1 : 0), 0);
    const passed = score / Math.max(1, items.length) >= 0.7;
    const alreadyClaimed = claimed.includes(mode.id);
    const rewarded = passed && !alreadyClaimed;
    setResult({ score, total: items.length, passed, rewarded });
    if (rewarded) onReward(mode.id, mode.reward, mode.coins);
  }

  useEffect(() => {
    if (!mode || result) return;
    const id = window.setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [mode, result, runKey]);

  useEffect(() => {
    if (mode && remaining === 0 && !result) finish(answers);
  }, [remaining, mode, result, answers]);

  const start = (selected: typeof MODES[number]) => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const questions = shuffled.slice(0, Math.min(selected.count, shuffled.length));
    setMode(selected);
    setItems(questions);
    setAnswers(questions.map(() => null));
    setRemaining(selected.seconds);
    setResult(null);
    setRunKey((key) => key + 1);
  };

  const reset = () => { setMode(null); setItems([]); setAnswers([]); setResult(null); setRemaining(0); };

  return (
    <>
      <PageHead title="Training Grounds" sub="Step into the arena. Master questions from your active course and earn a one-time daily trial reward." />
      {!course ? (
        <section className="card text-center"><p className="text-4xl">⚔️</p><h3 className="mt-2 text-xl font-bold">No campaign selected</h3><p className="mt-2 text-sm text-mute">Build or open a course first. Its lesson quizzes and boss questions will power your training rounds.</p></section>
      ) : !mode ? (
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Choose your trial</p><h3 className="mt-1 text-2xl">{course.title}</h3></div><span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-xs font-bold text-gold">{pool.length} questions available</span></div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {MODES.map((item) => {
              const unavailable = pool.length < item.count;
              const done = claimed.includes(item.id);
              return <div key={item.id} className="rounded-xl border border-line bg-night p-4"><div className="flex items-center justify-between"><span className="text-3xl">{item.icon}</span><span className="text-xs font-bold text-gold">{done ? 'REWARD CLAIMED' : `+${item.reward} XP · +${item.coins} 🪙`}</span></div><h4 className="mt-3 text-lg font-bold">{item.name}</h4><p className="mt-1 min-h-10 text-sm text-mute">{item.detail}</p><p className="mt-3 text-xs text-mute">{item.count} questions · {Math.round(item.seconds / 60)} min limit · 70% to pass</p><button disabled={unavailable} onClick={() => start(item)} className="btn mt-4 w-full disabled:cursor-not-allowed disabled:opacity-40">{unavailable ? `Need ${item.count} questions` : 'Enter trial'}</button></div>;
            })}
          </div>
          <p className="mt-4 text-xs text-mute">Each tier pays once per day. Repeat clears still build practice, but only fresh lesson answers and first boss victories award mastery XP.</p>
        </section>
      ) : result ? (
        <section className="card text-center"><p className="text-5xl">{result.passed ? '🏆' : '🛡️'}</p><p className="mt-3 text-xs font-bold uppercase tracking-[.2em] text-gold">{mode.name} complete</p><h3 className="mt-1 text-3xl font-extrabold">{result.score}/{result.total}</h3><p className="mt-2 text-mute">{result.passed ? 'Trial cleared. Your knowledge held up under pressure.' : 'Not cleared yet. Review the lesson material and challenge the trial again.'}</p>{result.rewarded ? <p className="mt-3 font-bold text-gold">+{mode.reward} XP · +{mode.coins} coins earned</p> : result.passed ? <p className="mt-3 text-sm text-mute">You already claimed today's reward for this trial.</p> : null}<div className="mt-5 flex flex-wrap justify-center gap-2"><button className="btn" onClick={reset}>Back to arena</button><button className="btn-alt" onClick={() => start(mode)}>Retry trial</button></div></section>
      ) : (
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">{mode.name}</p><h3 className="mt-1 text-2xl">{course.title}</h3></div><div className={remaining <= 20 ? 'rounded-xl border border-coral/50 bg-coral/10 px-4 py-2 text-xl font-extrabold text-coral' : 'rounded-xl border border-gold/30 bg-gold/10 px-4 py-2 text-xl font-extrabold text-gold'}>⏱ {formatTime(remaining)}</div></div>
          <div className="mt-5 space-y-6">{items.map((question, index) => <div key={index}><p className="text-xs font-bold uppercase tracking-wider text-mute">Question {index + 1} of {items.length}</p><h4 className="mt-1 text-lg font-bold">{question.q}</h4><div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option, choice) => { const selected = answers[index] === choice; return <button key={choice} type="button" aria-pressed={selected} onClick={() => setAnswers((current) => current.map((value, i) => i === index ? choice : value))} className={selected ? 'flex items-center justify-between gap-3 rounded-xl border-2 border-gold bg-gold/20 p-3 text-left text-sm font-semibold text-gold shadow-[0_0_0_2px_rgba(234,179,8,0.16),0_0_18px_rgba(234,179,8,0.14)] ring-1 ring-gold/40' : 'flex items-center justify-between gap-3 rounded-xl border border-line bg-night p-3 text-left text-sm transition-colors hover:border-gold/60'}><span>{String.fromCharCode(65 + choice)}. {option}</span>{selected && <span className="shrink-0 rounded-full bg-gold px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-night">✓ Selected</span>}</button>; })}</div></div>)}</div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><p className="text-sm text-mute">{answers.filter((answer) => answer !== null).length}/{items.length} answered · 70% required</p><button className="btn" onClick={() => finish(answers)} disabled={answers.some((answer) => answer === null)}>Submit trial</button></div>
        </section>
      )}
    </>
  );
}
