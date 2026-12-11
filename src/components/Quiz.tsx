import { useState } from 'react';
import type { Q } from '../types';

type Props = {
  items: Q[];
  instant: boolean;
  onAnswer?: (correct: boolean, questionIndex: number) => void;
  onChange?: (answers: (number | null)[]) => void;
  onDone: (answers: (number | null)[]) => void;
  doneLabel: string;
  sequential?: boolean;
};

export default function Quiz({ items, instant, onAnswer, onChange, onDone, doneLabel, sequential = false }: Props) {
  const [a, setA] = useState<(number | null)[]>(() => items.map(() => null));
  const [step, setStep] = useState(0);

  const pick = (qi: number, oi: number) => {
    if (instant && a[qi] !== null) return;
    const next = a.map((x, i) => (i === qi ? oi : x));
    setA(next);
    onChange?.(next);
    if (instant) onAnswer?.(oi === items[qi].answer, qi);
  };

  if (sequential) {
    const qi = step;
    const it = items[qi];
    if (!it) return null;
    const sel = a[qi];
    const shown = sel !== null;
    return (
      <div className="qb-quiz">
        <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-mute">
          <span>Revision question {qi + 1} of {items.length}</span>
          <span>{Math.round(((qi + (shown ? 1 : 0)) / items.length) * 100)}%</span>
        </div>
        <div className="qb-quiz-question mb-5">
          <h3 className="text-xl">{qi + 1}. {it.q}</h3>
          {it.options.map((o, oi) => {
            let c = 'border-line bg-night';
            if (shown) {
              if (oi === it.answer) c = 'border-mint bg-mint/15';
              else if (oi === sel) c = 'border-coral bg-coral/15';
            } else if (sel === oi) c = 'border-gold bg-gold/15';
            return (
              <button key={oi} type="button" aria-pressed={sel === oi} disabled={shown} onClick={() => pick(qi, oi)} className={`qb-quiz-option mt-2 flex w-full items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition hover:border-gold ${c} ${sel === oi && !shown ? 'is-selected' : ''}`}>
                <span>{o}</span>
                {sel === oi && !shown && <span className="qb-quiz-selected-tag">✓ SELECTED</span>}
              </button>
            );
          })}
          {shown && (
            <div className="mt-4 rounded-xl border border-gold/40 bg-night p-4" role="status">
              <p className={`font-bold ${sel === it.answer ? 'text-mint' : 'text-coral'}`}>{sel === it.answer ? 'Correct answer!' : 'Not quite — let’s learn from it.'}</p>
              {sel !== it.answer && <p className="mt-2 text-sm"><b>Correct answer:</b> {it.options[it.answer]}</p>}
              <p className="mt-2 text-sm text-mute"><b>Why:</b> {it.why}</p>
            </div>
          )}
        </div>
        {shown && (
          <button className="btn" onClick={() => {
            if (qi === items.length - 1) onDone(a);
            else setStep(qi + 1);
          }}>{qi === items.length - 1 ? doneLabel : 'Continue to next question →'}</button>
        )}
      </div>
    );
  }

  return (
    <div className="qb-quiz">
      {items.map((it, qi) => {
        const sel = a[qi];
        const shown = instant && sel !== null;
        return (
          <div key={qi} className="qb-quiz-question mb-5">
            <h3 className="text-xl">{qi + 1}. {it.q}</h3>
            {it.options.map((o, oi) => {
              let c = 'border-line bg-night';
              if (shown) {
                if (oi === it.answer) c = 'border-mint bg-mint/15';
                else if (oi === sel) c = 'border-coral bg-coral/15';
              } else if (sel === oi) c = 'border-gold bg-gold/15';
              return (
                <button key={oi} type="button" aria-pressed={sel === oi} disabled={shown} onClick={() => pick(qi, oi)} className={`qb-quiz-option mt-2 flex w-full items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition hover:border-gold ${c} ${sel === oi && !shown ? 'is-selected' : ''}`}>
                  <span>{o}</span>
                  {sel === oi && !shown && <span className="qb-quiz-selected-tag">✓ SELECTED</span>}
                </button>
              );
            })}
            {shown && <p className="mt-1 text-sm text-mute">{sel === it.answer ? 'Correct. ' : 'Not quite. '}{it.why}</p>}
          </div>
        );
      })}
      {a.every((x) => x !== null) && <button className="btn" onClick={() => onDone(a)}>{doneLabel}</button>}
    </div>
  );
}
