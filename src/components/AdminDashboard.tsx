import { useEffect, useState } from 'react';
import { loadAdminOverview, type AdminOverview } from '../lib/admin';

export default function AdminDashboard() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const refresh = () => {
    setLoading(true); setError('');
    loadAdminOverview().then(setData).catch(e => setError(e instanceof Error ? e.message : 'Could not load admin data.')).finally(() => setLoading(false));
  };
  useEffect(() => { refresh(); }, []);
  const students = (data?.students ?? []).filter(s => `${s.name} ${s.email}`.toLowerCase().includes(query.toLowerCase()));
  return <section className="qb-admin mx-auto mt-7 max-w-6xl space-y-6">
    <header className="qb-admin-hero">
      <p className="text-xs font-black tracking-[.24em] text-gold">COOLSTONE INNOVATES · CONTROL ROOM</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl sm:text-4xl">Academy Command Centre</h1><p className="mt-2 text-sm text-mute">Private operational overview for Questborne administrators.</p></div><button className="btn-alt" onClick={refresh} disabled={loading}>↻ Refresh data</button></div>
    </header>
    {error && <div role="alert" className="rounded-xl border border-red-400/50 bg-red-950/30 p-4 text-sm text-red-200">{error}</div>}
    {loading && <p className="text-sm text-mute">Loading live academy records…</p>}
    {data && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Registered students', data.totalStudents.toLocaleString(), 'All student profiles in Firestore'],
          ['Active · 7 days', data.activeStudentsLast7Days.toLocaleString(), 'Among the latest 100 updated profiles'],
          ['Courses tracked', data.coursesCreatedInLatest100.toLocaleString(), 'Current + saved courses, latest 100'],
          ['Exam attempts', data.examsInLatest100.toLocaleString(), 'Recorded in latest 100 profiles'],
        ].map(([label, value, hint]) => <article key={label} className="qb-admin-stat"><p>{label}</p><strong>{value}</strong><small>{hint}</small></article>)}
      </div>
      <section className="qb-admin-panel">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Student directory</h2><p className="text-xs text-mute">Latest {data.students.length} profiles. Student emails are visible only to authorised admins.</p></div><input className="input mb-0 mt-0 max-w-sm" placeholder="Search name or email…" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs uppercase tracking-wider text-gold"><tr><th className="p-3">Student</th><th className="p-3">XP</th><th className="p-3">Streak</th><th className="p-3">Courses</th><th className="p-3">Exams</th><th className="p-3">Last active</th></tr></thead><tbody>{students.map(s => <tr key={s.id} className="border-t border-white/10"><td className="p-3"><b>{s.name}</b><span className="block text-xs text-mute">{s.email || 'No email recorded'}</span></td><td className="p-3 tabular-nums">{s.xp.toLocaleString()}</td><td className="p-3">{s.streak} days</td><td className="p-3">{s.courseCount}</td><td className="p-3">{s.examCount}</td><td className="p-3 text-xs text-mute">{s.lastActive ? new Date(s.lastActive).toLocaleString() : '—'}</td></tr>)}</tbody></table>{students.length === 0 && <p className="p-5 text-center text-sm text-mute">No matching students.</p>}</div>
        {data.students.length >= data.listLimit && <p className="mt-3 text-xs text-mute">Showing the latest {data.listLimit} records. Total registration count is separate.</p>}
      </section>
    </>}
  </section>;
}
