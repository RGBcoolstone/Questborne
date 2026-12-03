import type { ReactNode } from 'react';

/** The Guide: one short, contextual hint per screen so players always know the next step. */
export default function GuideTip({ children, action }: { children: ReactNode; action?: { label: string; onClick: () => void } }) {
  return (
    <div role="note" className="my-3 flex items-start gap-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm">
      <span aria-hidden="true" className="grid h-8 w-8 flex-none place-items-center rounded-full bg-deep text-lg">🧭</span>
      <div className="flex-1 pt-1"><b className="text-gold">Guide:</b> {children}</div>
      {action && <button className="btn-alt min-h-[36px] px-3 py-1 text-xs" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}
