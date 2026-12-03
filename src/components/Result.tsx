import type { ExamResult } from '../types';

export default function Result({ res, earned, onAgain, onMock }: { res: ExamResult; earned: number; onAgain: () => void; onMock: () => void }) {
  const won = res.score >= Math.ceil(res.total * 0.7);
  return (
    <>
      <div className="card mt-8">
        <p className="text-sm text-mute">{won ? '⚔️ Boss defeated!' : '💀 The boss survived. Review and try again.'}</p>
        <div className="font-display text-7xl font-extrabold text-gold">{res.score}/{res.total}</div>
        <p className="font-semibold text-mint">+{earned} XP earned this course</p>
        {res.weak.length ? (
          <div className="mt-3">
            <b>Weak topics: </b>
            {res.weak.map((w) => <span key={w} className="mr-1 inline-block rounded-full bg-violet px-3 py-0.5 text-xs font-semibold text-white">{w}</span>)}
            <p className="text-sm text-mute">Revisit these in 2 days and again before your exam.</p>
          </div>
        ) : <p className="font-semibold text-mint">No weak topics. Flawless.</p>}
      </div>
      {res.wrong.length > 0 && (
        <div className="card">
          <h3 className="mb-2 text-2xl">What to review</h3>
          {res.wrong.map(({ q, a }, i) => (
            <div key={i} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
              <b>{q.q}</b>
              <p className="font-semibold text-coral">Your answer: {a === null ? 'none' : q.options[a]}</p>
              <p className="font-semibold text-mint">Correct: {q.options[q.answer]}</p>
              <p className="text-sm text-mute">{q.why}</p>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={onMock}>⏱ Timed mock exam</button>
        <button className="btn-alt" onClick={onAgain}>Play again</button>
      </div>
    </>
  );
}
