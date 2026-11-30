import { useEffect, useState } from 'react';
import Logo from './Logo';

const TEXT = 'Study Smarter, Study Better';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const DURATION = 4000;

/** Full-screen intro: the slogan starts scrambled and unscrambles over 4 seconds. */
export default function Splash({ onDone }: { onDone: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [out, setOut] = useState(false);

  const close = () => {
    setOut(true);
    setTimeout(onDone, 600);
  };

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setElapsed(DURATION);
      const id = setTimeout(close, 2000);
      return () => clearTimeout(id);
    }
    const t0 = performance.now();
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const e = now - t0;
      if (now - last > 45) {
        last = now;
        setElapsed(e);
      }
      if (e >= DURATION) {
        setElapsed(DURATION);
        close();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-label="Welcome to Questborne Academy"
      onClick={close}
      className={`fixed inset-0 z-50 grid place-content-center justify-items-center gap-6 bg-deep p-6 text-center transition-opacity duration-500 ${out ? 'pointer-events-none opacity-0' : ''}`}
    >
      <Logo size={112} className="animate-[bob_2.4s_ease-in-out_infinite]" />
      <h1 aria-label={TEXT} className="min-h-[2.3em] max-w-[14ch] text-4xl text-gold sm:text-6xl">
        <span aria-hidden="true">
          {[...TEXT].map((c, i) => {
            const fixed = c === ' ' || c === ',';
            const done = elapsed >= 300 + (i / (TEXT.length - 1)) * 2900;
            return (
              <span key={i} className={done ? 'text-white' : ''}>
                {fixed || done ? c : LETTERS[Math.floor(Math.random() * LETTERS.length)]}
              </span>
            );
          })}
        </span>
      </h1>
      <div className="h-1 w-64 max-w-[70vw] overflow-hidden rounded bg-white/20">
        <i className="block h-full bg-gradient-to-r from-violet to-gold" style={{ width: `${Math.min(100, (elapsed / DURATION) * 100)}%` }} />
      </div>
      <button className="rounded-lg border border-gold/50 px-4 py-1.5 text-sm text-white/70" onClick={close}>
        Skip
      </button>
    </div>
  );
}
