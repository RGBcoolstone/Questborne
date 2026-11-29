import { useEffect, useMemo } from 'react';
import Avatar from './Avatar';

const COLORS = ['#FFC933', '#7C4DFF', '#19D3F3', '#2EE6A6', '#FF5C7A'];

export default function LevelUp({ n, title, avatar, onClose }: { n: number; title: string; avatar: string; onClose: () => void }) {
  useEffect(() => {
    const id = setTimeout(onClose, 3200);
    return () => clearTimeout(id);
  }, [onClose]);
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.6, color: COLORS[i % COLORS.length] })), []);
  return (
    <div role="status" onClick={onClose} className="fixed inset-0 z-[60] grid cursor-pointer place-items-center overflow-hidden bg-deep/80">
      <div className="animate-[boom_.5s_ease-out] text-center">
        <div className="font-display text-5xl font-extrabold text-gold sm:text-6xl">LEVEL UP!</div>
        <div className="font-display text-8xl font-extrabold leading-none text-white sm:text-9xl">LV {n}</div>
        <div className="mt-2 flex items-center justify-center gap-2 text-2xl text-white"><Avatar value={avatar} size={36} />{title}</div>
      </div>
      {bits.map((b, i) => (
        <i key={i} className="absolute -top-4 h-4 w-2.5 animate-[fall_2.4s_linear_forwards] rounded-sm" style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s` }} />
      ))}
    </div>
  );
}
