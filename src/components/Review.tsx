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
            <button className="btn mt-2" onClick={() => onStart(i)}>{r.due <= now ? 'Review now' : 'Review early'}</button>
          </div>
        )) : <p className="text-mute">Nothing to review. Weak topics from your boss exams will appear here.</p>}
      </div>
    </>
  );
}
