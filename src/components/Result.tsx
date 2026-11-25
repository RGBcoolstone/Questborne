import type { ExamResult } from '../types';

export default function Result({ res, earned, onAgain }: { res: ExamResult; earned: number; onAgain: () => void }) {
  return (
    <>
      <div className="card mt-8">
        <p className="text-sm opacity-70">Mini exam result</p>
        <div className="font-serif text-7xl font-bold text-red">{res.score}/{res.total}</div>
        <p className="font-semibold text-green-600">+{earned} XP earned this course</p>
        {res.weak.length ? (
          <div className="mt-3">
            <b>Weak topics: </b>
            {res.weak.map((w) => <span key={w} className="mr-1 inline-block rounded-full bg-navy px-3 py-0.5 text-xs font-semibold text-white">{w}</span>)}
            <p className="text-sm opacity-70">Revisit these in 2 days and again before your exam.</p>
          </div>
        ) : <p className="font-semibold text-green-600">No weak topics. Nice work.</p>}
      </div>
      {res.wrong.length > 0 && (
        <div className="card">
          <h3 className="mb-2 text-2xl">What to review</h3>
          {res.wrong.map(({ q, a }, i) => (
            <div key={i} className="my-3 rounded-lg border-l-4 border-gold bg-ivory p-4 dark:bg-night">
              <b>{q.q}</b>
              <p className="font-semibold text-red">Your answer: {a === null ? 'none' : q.options[a]}</p>
              <p className="font-semibold text-green-600">Correct: {q.options[q.answer]}</p>
              <p className="text-sm opacity-80">{q.why}</p>
            </div>
          ))}
        </div>
      )}
      <button className="btn" onClick={onAgain}>Study something else</button>
    </>
  );
}
