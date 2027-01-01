import { useCallback, useEffect, useState } from 'react';

declare global {
  interface Window {
    MivaXConnect?: {
      connect: (options?: { apiBase?: string }) => Promise<string>;
      redirect: (options?: { apiBase?: string; returnTo?: string }) => void;
      sessionFromUrl: () => string | null;
    };
  }
}

type AcademicData = {
  connected: boolean;
  syncedAt?: string;
  academic?: {
    summary: { cgpa: number | string | null; gpa: number | string | null; level: string; programme: string; faculty: string; department: string; standing: string };
    currentSemester: string;
    currentCourses: { code: string; name: string; unit: number | string | null; status: string }[];
    transcript: { level: string; totalGradePoint: number | string | null; semesters: { name: string; type: string; gpa: number | string | null; courses: { code: string; name: string; unit: number | string | null; score: number | string | null; grade: string; status: string }[] }[] }[];
  };
  moodle?: { courses: { id: string; title: string; shortName: string; url: string }[]; completion: { id: string; title: string; completed: boolean | null; progress: number | null }[]; completionAvailable: boolean };
};

const API_BASE = 'https://mivax.marvelly.com.ng';
const sdkUrl = API_BASE + '/connect/mivax-connect.js';

function loadSdk() {
  if (window.MivaXConnect) return Promise.resolve(window.MivaXConnect);
  return new Promise<NonNullable<Window['MivaXConnect']>>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-mivax-sdk]');
    const script = existing || document.createElement('script');
    const done = () => window.MivaXConnect ? resolve(window.MivaXConnect) : reject(new Error('MivaX connection helper did not load.'));
    script.addEventListener('load', done, { once: true });
    script.addEventListener('error', () => reject(new Error('Could not load the MivaX connection helper.')), { once: true });
    if (!existing) { script.src = sdkUrl; script.async = true; script.dataset.mivaxSdk = 'true'; document.head.appendChild(script); }
  });
}

export default function MivaXPanel() {
  const [data, setData] = useState<AcademicData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/mivax', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not sync MivaX.');
      setData(result);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not sync MivaX.'); }
    finally { setBusy(false); }
  }, []);

  const saveSession = useCallback(async (sessionId: string) => {
    const response = await fetch('/api/mivax', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save your MivaX connection.');
    setNotice('Miva account connected securely.');
    await refresh();
  }, [refresh]);

  useEffect(() => {
    let active = true;
    setReady(true);
    void loadSdk().then(sdk => {
      if (!active) return;
      const sessionId = sdk.sessionFromUrl();
      if (sessionId) return saveSession(sessionId);
      return refresh();
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : 'Could not initialise MivaX connection.');
    });
    return () => { active = false; };
  }, [refresh, saveSession]);

  const connect = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const sdk = await loadSdk();
      // Popup flow is preferred on desktop; on mobile the SDK's redirect flow
      // is available from the same action if the popup is blocked.
      try {
        const sessionId = await sdk.connect({ apiBase: API_BASE });
        await saveSession(sessionId);
      } catch (e) {
        if (e instanceof Error && /popup blocked/i.test(e.message)) {
          sdk.redirect({ apiBase: API_BASE, returnTo: window.location.href });
          return;
        }
        throw e;
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'MivaX connection failed.'); }
    finally { setBusy(false); }
  };

  const disconnect = async () => {
    if (!window.confirm('Disconnect MivaX from this Questborne account?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/mivax', { method: 'DELETE', credentials: 'same-origin' });
      if (!response.ok) throw new Error('Could not disconnect MivaX.');
      setData({ connected: false }); setNotice('MivaX has been disconnected.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not disconnect MivaX.'); }
    finally { setBusy(false); }
  };

  if (!ready) return null;
  const academic = data?.academic;
  const summary = academic?.summary;
  return <section className="qb-settings-panel mt-5" aria-labelledby="mivax-heading">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-black uppercase tracking-[.18em] text-gold">Academic bridge</p><h2 id="mivax-heading" className="mt-1 text-xl font-bold text-white">MivaX connection</h2><p className="mt-1 max-w-2xl text-sm text-mute">Bring your Miva academic record and Moodle courses into your private learning dashboard.</p></div>
      <span className={data?.connected ? 'rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1 text-xs font-bold text-emerald-200' : 'rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-mute'}>{data?.connected ? 'Connected' : 'Not connected'}</span>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      {!data?.connected ? <button className="btn" disabled={busy} onClick={() => void connect()}>{busy ? 'Connecting…' : 'Connect Miva account'}</button> : <><button className="btn" disabled={busy} onClick={() => void refresh()}>{busy ? 'Syncing…' : 'Sync academic data'}</button><button className="btn-alt" disabled={busy} onClick={() => void disconnect()}>Disconnect</button></>}
    </div>
    {notice && <p role="status" className="mt-3 text-sm text-emerald-200">{notice}</p>}
    {error && <div role="alert" className="mt-3 rounded-lg border border-rose-300/20 bg-rose-300/5 p-3 text-sm text-rose-200">{error}{/reconnect|expired/i.test(error) && <button className="ml-2 underline" onClick={() => void connect()}>Reconnect</button>}</div>}
    {academic && <div className="mt-5 space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['CGPA',summary?.cgpa],['Current GPA',summary?.gpa],['Level',summary?.level],['Semester',academic.currentSemester]].map(([label,value])=><div key={String(label)} className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[11px] text-mute">{label}</p><p className="mt-1 break-words text-lg font-bold text-white">{value ?? '—'}</p></div>)}
      </div>
      {(summary?.programme || summary?.department || summary?.faculty) && <p className="text-sm text-mute">{[summary.programme,summary.department,summary.faculty].filter(Boolean).join(' · ')}</p>}
      <div><h3 className="font-bold text-white">Current Miva courses</h3>{academic.currentCourses.length ? <ul className="mt-2 grid gap-2 sm:grid-cols-2">{academic.currentCourses.map((course,i)=><li key={course.code || i} className="rounded-lg border border-white/10 bg-black/20 p-3"><b className="text-sm text-white">{course.code || 'Course'}</b><p className="mt-1 text-sm text-mute">{course.name}</p><p className="mt-1 text-xs text-mute">{course.unit ? course.unit + ' credit units' : course.status}</p></li>)}</ul> : <p className="mt-2 text-sm text-mute">No currently enrolled courses were returned.</p>}</div>
      <div><h3 className="font-bold text-white">Moodle courses</h3>{data.moodle?.courses.length ? <ul className="mt-2 space-y-2">{data.moodle.courses.map((course,i)=>{ const completion=data.moodle?.completion.find(item => item.id && item.id === course.id) || data.moodle?.completion.find(item => item.title && item.title === course.title); return <li key={course.id || i} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm text-white"><div className="flex items-center justify-between gap-3"><span>{course.title}{course.shortName && <span className="ml-2 text-xs text-mute">{course.shortName}</span>}</span>{completion?.completed === true && <span className="text-xs text-emerald-200">Complete</span>}</div>{typeof completion?.progress === 'number' && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-300" style={{width: completion.progress + '%'}} /></div>}</li>;})}</ul> : <p className="mt-2 text-sm text-mute">No Moodle courses were returned. You can still use your SIS academic data.</p>}</div>
      {!!academic.transcript.length && <details className="rounded-xl border border-white/10 bg-black/20 p-3"><summary className="cursor-pointer font-bold text-white">Academic transcript</summary><div className="mt-3 space-y-4">{academic.transcript.map((level,i)=><div key={level.level || i}><h4 className="font-semibold text-gold">{level.level}</h4>{level.semesters.map((semester,j)=><div key={semester.name+j} className="mt-2"><p className="text-sm text-white">{semester.name} · GPA {semester.gpa ?? '—'}</p><div className="mt-2 overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="text-mute"><th className="p-2">Course</th><th className="p-2">Units</th><th className="p-2">Score</th><th className="p-2">Grade</th></tr></thead><tbody>{semester.courses.map((course,k)=><tr key={course.code+k} className="border-t border-white/10 text-white/80"><td className="p-2">{course.code} · {course.name}</td><td className="p-2">{course.unit ?? '—'}</td><td className="p-2">{course.score ?? '—'}</td><td className="p-2">{course.grade || '—'}</td></tr>)}</tbody></table></div></div>)}</div>)}</div></details>}
      <p className="text-[11px] text-mute">Last synced {data.syncedAt ? new Date(data.syncedAt).toLocaleString() : 'just now'}. Official academic records are displayed separately from Questborne XP and rewards.</p>
    </div>}
  </section>;
}
