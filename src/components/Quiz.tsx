import { useState } from 'react';
import type { Q } from '../types';

type Props = {
  items: Q[];
  instant: boolean;
  onAnswer?: (correct: boolean) => void;
  onDone: (answers: (number | null)[]) => void;
  doneLabel: string;
};

export default function Quiz({ items, instant, onAnswer, onDone, doneLabel }: Props) {
  const [a, setA] = useState<(number | null)[]>(() => items.map(() => null));

  const pick = (qi: number, oi: number) => {
    if (instant && a[qi] !== null) return;
    setA((p) => p.map((x, i) => (i === qi ? oi : x)));
    if (instant) onAnswer?.(oi === items[qi].answer);
  };

  return (
    <div>
      {items.map((it, qi) => {
        const sel = a[qi];
        const shown = instant && sel !== null;
        return (
          <div key={qi} className="mb-5">
            <h3 className="text-xl">{qi + 1}. {it.q}</h3>
            {it.options.map((o, oi) => {
              let c = 'border-line dark:border-white/20';
              if (shown) {
                if (oi === it.answer) c = 'border-green-600 bg-green-100 dark:bg-green-900/40';
                else if (oi === sel) c = 'border-red bg-red/10';
              } else if (sel === oi) c = 'border-navy bg-gold/25 dark:border-gold';
              return (
                <button key={oi} disabled={shown} onClick={() => pick(qi, oi)} className={`mt-2 block w-full rounded-xl border-2 px-4 py-3 text-left transition hover:border-gold ${c}`}>
                  {o}
                </button>
              );
            })}
            {shown && <p className="mt-1 text-sm opacity-80">{sel === it.answer ? 'Correct. ' : 'Not quite. '}{it.why}</p>}
          </div>
        );
      })}
      {a.every((x) => x !== null) && <button className="btn" onClick={() => onDone(a)}>{doneLabel}</button>}
    </div>
  );
}
