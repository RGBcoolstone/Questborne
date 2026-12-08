import { useEffect, useState } from 'react';

type Props = { onDone: () => void };

export default function AcademyEntrance({ onDone }: Props) {
  const [phase, setPhase] = useState<'closed' | 'opening' | 'closing'>('closed');
  useEffect(() => {
    const open = window.setTimeout(() => setPhase('opening'), 1800);
    const close = window.setTimeout(() => setPhase('closing'), 5700);
    const finish = window.setTimeout(onDone, 8000);
    return () => { window.clearTimeout(open); window.clearTimeout(close); window.clearTimeout(finish); };
  }, [onDone]);
  return (
    <div className="academy-entrance" role="status" aria-live="polite" aria-label="Welcome to Questborne Academy">
      <div className="academy-entrance-stars" aria-hidden="true" />
      <div className={`academy-entrance-copy is-${phase}`}>
        <span className="academy-entrance-kicker">QUESTBORNE ACADEMY</span>
        <h1>Welcome to the Academy</h1>
        <p>Your journey begins now.</p>
      </div>
      <div className={`academy-gate-scene is-${phase}`} aria-hidden="true">
        <div className="academy-gate-glow" />
        <div className="academy-gate-left"><span className="academy-gate-emblem">✦</span></div>
        <div className="academy-gate-right"><span className="academy-gate-emblem">✦</span></div>
        <div className="academy-gate-threshold" />
      </div>
      <div className="academy-entrance-footer">LEARN · LEVEL UP · CONQUER</div>
    </div>
  );
}
