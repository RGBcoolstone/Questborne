import { useState } from 'react';
import type { Q } from '../types';

type Props = {
  items: Q[];
  instant: boolean;
  onAnswer?: (correct: boolean, questionIndex: number) => void;
  onChange?: (answers: (number | null)[]) => void;
  onDone: (answers: (number | null)[]) => void;
  doneLabel: string;
};

export default function Quiz({ items, instant, onAnswer, onChange, onDone, doneLabel }: Props) {
  const [a, setA] = useState<(number | null)[]>(() => items.map(() => null));

  const pick = (qi: number, oi: number) => {
    if (instant && a[qi] !== null) return;
    const next = a.map((x, i) => (i === qi ? oi : x));
    setA(next);
    onChange?.(next);
    if (instant) onAnswer?.(oi === items[qi].answer, qi);
  };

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
