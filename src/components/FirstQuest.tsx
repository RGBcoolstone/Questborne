import type { Progress } from '../types';

const STEPS: { key: keyof Progress; label: string; hint: string }[] = [
  { key: 'built', label: 'Build your first course', hint: 'Add your notes and say where you’re stuck.' },
  { key: 'lesson', label: 'Finish a lesson', hint: 'Learn it, see it, prove it.' },
  { key: 'boss', label: 'Defeat the boss exam', hint: 'Score 70% or more.' },
];

/** Onboarding checklist. It disappears once finished, so veterans never see it. */
export default function FirstQuest({ prog }: { prog: Progress }) {
  const done = STEPS.filter((s) => prog[s.key]).length;
  if (done === STEPS.length) return null;
  const next = STEPS.find((s) => !prog[s.key])!;
  return (
    <div className="card" aria-label="Your first quest">
      <div className="flex items-center justify-between">
        <h3 className="text-xl">Your first quest</h3>
        <span className="chip">{done}/{STEPS.length}</span>
      </div>
      <div className="my-3 h-2.5 overflow-hidden rounded bg-line">
        <i className="block h-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${(done / STEPS.length) * 100}%` }} />
      </div>
      <ul className="space-y-1 text-sm">
        {STEPS.map((s) => (
          <li key={s.key} className={prog[s.key] ? 'text-mute line-through' : s === next ? 'font-bold text-ink' : 'text-mute'}>
            {prog[s.key] ? '✅' : s === next ? '👉' : '⬜'} {s.label}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-mute">Next: {next.hint}</p>
    </div>
  );
}
