import { useEffect, useRef, useState } from 'react';

export default function Countdown({ endsAt, onEnd }: { endsAt: number; onEnd: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
  const cb = useRef(onEnd);
  cb.current = onEnd;
  useEffect(() => {
    const id = setInterval(() => {
      const l = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        clearInterval(id);
        cb.current();
      }
    }, 500);
    return () => clearInterval(id);
  }, [endsAt]);
  return <div role="timer" className="my-2 font-display text-5xl font-extrabold text-gold">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>;
}
