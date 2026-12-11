import type { Review as R } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

const fmt = (t: number) => new Date(t).toLocaleDateString('en-GB');

export default function Review({ items, onStart }: { items: R[]; onStart: (i: number) => void }) {
  const now = Date.now();
  return (
    <>
      <PageHead title="Spaced review" sub="Your next review depends on how confidently you answer. Strong recall earns longer gaps; difficult topics return sooner." />
      <GuideTip>80% or higher moves a topic to a longer interval. 60–79% schedules another check in two days. Below 60% brings it back tomorrow.</GuideTip>
      <div className="card">
        {items.length ? items.map((r, i) => (
          <div key={`${r.title}-${r.topic}`} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
            <b>{r.topic}</b>
            <p className="text-sm text-mute">{r.title} · {r.due <= now ? 'Due now' : `Due ${fmt(r.due)}`} · round {r.step + 1}/3{r.lastScore !== undefined ? ` · last score ${r.lastScore}%` : ''}</p>
            {!!r.misconceptions?.length && (
              <div className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/5 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-xs uppercase tracking-wider text-amber-200">Recurring learning traps</b>
                  <span className="text-[10px] text-mute">{r.misconceptions.length} tracked patterns</span>
                </div>
                <ul className="mt-2 space-y-2">
                  {r.misconceptions.slice(0, 3).map((pattern, index) => (
                    <li key={`${pattern.question}-${index}`} className="rounded-md bg-black/20 p-2">
                      <p className="text-sm text-white/90">{pattern.question}</p>
                      <p className="mt-1 text-xs text-mute">{pattern.masteredAt ? 'Mastered · confirmed in 2 successful review rounds' : `Repeated ${pattern.occurrences} ${pattern.occurrences === 1 ? 'time' : 'times'} · ${pattern.masterySessions ?? 0}/2 mastery rounds`}</p>
                      {pattern.chosenAnswer && <p className="mt-1 text-xs text-rose-200">Previous choice: {pattern.chosenAnswer}</p>}
                      <p className="mt-1 text-xs text-emerald-200">Correct idea: {pattern.correctAnswer}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <button className="btn mt-3" onClick={() => onStart(i)}>{r.due <= now ? 'Review now' : 'Review early'}</button>
          </div>
        )) : <p className="text-mute">Nothing to review. Weak topics from your boss exams will appear here.</p>}
      </div>
    </>
  );
}
