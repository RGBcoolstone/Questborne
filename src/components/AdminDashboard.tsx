import { useEffect, useState } from 'react';
import { loadAdminOverview } from '../lib/admin';

export default function AdminDashboard() {
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const refresh = () => {
    setLoading(true); setError('');
    loadAdminOverview().then(data => setTotal(data.totalStudents)).catch(e => setError(e instanceof Error ? e.message : 'Could not load student count.')).finally(() => setLoading(false));
  };
  useEffect(() => { refresh(); }, []);
  return <section className="qb-admin mx-auto mt-7 max-w-4xl space-y-6">
    <header className="qb-admin-hero">
      <p className="text-xs font-black tracking-[.24em] text-gold">COOLSTONE INNOVATES · ADMIN</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl sm:text-4xl">Academy Command Centre</h1><p className="mt-2 text-sm text-mute">Questborne Academy registration overview.</p></div><button className="btn-alt" onClick={refresh} disabled={loading}>↻ Refresh</button></div>
    </header>
    {error && <div role="alert" className="rounded-xl border border-red-400/50 bg-red-950/30 p-4 text-sm text-red-200">{error}</div>}
    <article className="qb-admin-stat mx-auto w-full max-w-xl py-8 text-center">
      <p className="text-sm font-black uppercase tracking-[.2em] text-gold">Total registered students</p>
      <strong className="mt-3 text-5xl sm:text-7xl">{loading && total === null ? '—' : total === null ? '—' : total.toLocaleString()}</strong>
      <small className="mt-3">All student profiles recorded in the Academy database.</small>
    </article>
  </section>;
}
