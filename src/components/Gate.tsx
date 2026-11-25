import { useState } from 'react';

export default function Gate({ onEmail }: { onEmail: (e: string) => void }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const submit = () => {
    const e = v.trim().toLowerCase();
    if (!/^[^\s@]+@miva\.edu\.ng$/.test(e)) return setErr('Use your @miva.edu.ng email.');
    onEmail(e);
  };
  return (
    <>
      <div className="pt-8">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-red to-gold" />
        <h1 className="text-5xl">Stuck on a topic? We’ll build you a course.</h1>
        <p className="mt-3 max-w-prose opacity-70">Upload your notes, say where you’re lost, and get a short course with quizzes and a mini exam.</p>
      </div>
      <div className="card">
        <label className="label" htmlFor="email">Miva email</label>
        <input id="email" type="email" className="input" placeholder="you@miva.edu.ng" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <button className="btn" onClick={submit}>Continue</button>
        {err && <p role="alert" className="mt-2 font-semibold text-red">{err}</p>}
        <p className="mt-3 text-sm opacity-70">Demo only: real email verification comes before launch.</p>
      </div>
    </>
  );
}
