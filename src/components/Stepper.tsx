/** Staged disclosure: shows where the player is in a short, linear task. */
export default function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="qb-stepper my-4 flex items-center gap-2" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
          <span className={`grid h-7 w-7 flex-none place-items-center rounded-full border text-xs font-bold ${i < current ? 'border-gold bg-gold text-deep' : i === current ? 'border-gold text-gold' : 'border-line text-mute'}`}>
            {i < current ? '✓' : i + 1}
          </span>
          <span className={`truncate text-xs font-semibold ${i === current ? 'text-ink' : 'hidden text-mute sm:block'}`}>{s}</span>
          {i < steps.length - 1 && <span className="h-px flex-1 bg-line" />}
        </li>
      ))}
    </ol>
  );
}
