import type { Review as R } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

const fmt = (t: number) => new Date(t).toLocaleDateString('en-GB');

export default function Review({ items, onStart }: { items: R[]; onStart: (i: number) => void }) {
  const now = Date.now();
  return (
    <>
      <PageHead title="Spaced review" sub="Weak topics come back after 2, 5 and 12 days so they stick." />
      <GuideTip>Start with the topics that are due now. Short reviews beat long cramming.</GuideTip>
      <div className="card">
        {items.length ? items.map((r, i) => (
          <div key={`${r.title}-${r.topic}`} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
            <b>{r.topic}</b>
            <p className="text-sm text-mute">{r.title} · {r.due <= now ? 'Due now' : `Due ${fmt(r.due)}`} · round {r.step + 1}/3</p>
            <button className="btn mt-2" onClick={() => onStart(i)}>{r.due <= now ? 'Review now' : 'Review early'}</button>
          </div>
        )) : <p className="text-mute">Nothing to review. Weak topics from your boss exams will appear here.</p>}
      </div>
    </>
  );
}
