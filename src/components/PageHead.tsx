/** Consistent screen heading: gold rule, title, one line of context. */
export default function PageHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="pt-6">
      <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
      <h2 className="text-4xl">{title}</h2>
      {sub && <p className="mt-2 text-mute">{sub}</p>}
    </div>
  );
}
