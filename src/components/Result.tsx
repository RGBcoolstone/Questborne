import type { ExamResult } from '../types';

export default function Result({ res, earned, onAgain, onMock }: { res: ExamResult; earned: number; onAgain: () => void; onMock: () => void }) {
  const won = res.score >= Math.ceil(res.total * 0.7);
  const percent = Math.round((res.score / Math.max(1, res.total)) * 100);
  return (
    <section className={`boss-result ${won ? 'is-victory' : 'is-defeat'}`} aria-live="polite">
      <div className="boss-result-crest" aria-hidden="true">{won ? '♛' : '⚔'}</div>
      <p className="boss-result-eyebrow">{won ? 'TRIAL COMPLETE' : 'THE TRIAL CONTINUES'}</p>
      <h2>{won ? 'Guardian Vanquished' : 'The Guardian Stands'}</h2>
      <p className="boss-result-flavour">{won ? 'Your knowledge held firm. The Academy recognises your mastery.' : 'A setback, not an ending. Study the clues, strengthen your skills, and return.'}</p>
      <div className="boss-result-score">
        <strong>{res.score}<span>/{res.total}</span></strong>
        <div className="boss-result-meter"><i style={{width:`${percent}%`}} /></div>
        <small>{percent}% · 70% required</small>
      </div>
      <p className="boss-result-xp">✦ +{earned} XP earned this course</p>
      {res.weak.length ? (
        <div className="boss-result-review">
          <b>Topics to strengthen</b>
          <div className="boss-result-tags">{res.weak.map((w) => <span key={w}>{w}</span>)}</div>
          <p>Revisit these topics before challenging the Guardian again.</p>
        </div>
      ) : <p className="boss-result-perfect">✧ No weak topics detected. Excellent work.</p>}
      {res.wrong.length > 0 && (
        <div className="boss-result-review-list">
          <h3>Lessons from the battle</h3>
          {res.wrong.map(({ q, a }, i) => (
            <article key={i}>
              <b>{q.q}</b>
              <p className="boss-answer-wrong">Your answer: {a === null ? 'No answer' : q.options[a]}</p>
              <p className="boss-answer-right">Correct answer: {q.options[q.answer]}</p>
              <p>{q.why}</p>
            </article>
          ))}
        </div>
      )}
      <div className="boss-result-actions">
        <button className="btn" onClick={onMock}>⏱ Enter timed trial</button>
        <button className="btn-alt" onClick={onAgain}>Return to Academy</button>
      </div>
    </section>
  );
}
