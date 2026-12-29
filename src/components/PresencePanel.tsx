import { useCallback, useEffect, useState } from 'react';

type PresenceStatus = 'online' | 'studying' | 'gaming' | 'away' | 'invisible';
type Visibility = 'private' | 'friends' | 'public';
type Presence = { status: PresenceStatus; visibility: Visibility; activity: { type: 'game' | 'study'; title: string; platform: string } | null; source: string; startedAt: string; updatedAt: string };
const labels: Record<PresenceStatus, string> = { online: 'Online', studying: 'Studying', gaming: 'Gaming', away: 'Away', invisible: 'Invisible' };

export default function PresencePanel() {
  const [presence, setPresence] = useState<Presence | null>(null);
  const [status, setStatus] = useState<PresenceStatus>('online');
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [game, setGame] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/presence', { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load Presence.');
      const saved = result.presence as Presence | null;
      setPresence(saved);
      if (saved) { setStatus(saved.status); setVisibility(saved.visibility); if (saved.activity?.type === 'game') setGame(saved.activity.title); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load Presence.'); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const save = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/presence', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, visibility, game: status === 'gaming' ? game : undefined }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update Presence.');
      setPresence(result.presence); setNotice('Your Presence settings have been saved.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update Presence.'); }
    finally { setBusy(false); }
  };
  const clear = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/presence', { method: 'DELETE', credentials: 'same-origin' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not clear Presence.');
      setPresence(null); setStatus('online'); setVisibility('private'); setGame(''); setNotice('Presence has been cleared.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not clear Presence.'); }
    finally { setBusy(false); }
  };

  return <section className="qb-settings-panel mt-5" aria-labelledby="presence-heading">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.18em] text-gold">Your activity layer</p><h2 id="presence-heading" className="mt-1 text-2xl font-bold text-white">Questborne Presence</h2><p className="mt-1 max-w-2xl text-sm text-mute">One activity profile shared across your PC, Android phone and Questborne account.</p></div><span className="rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs font-bold text-mute">{presence ? labels[presence.status] : 'Not set up'}</span></div>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="qb-settings-label">Your status<select className="input mt-2 w-full" value={status} onChange={e=>setStatus(e.target.value as PresenceStatus)}>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="qb-settings-label">Who can see it?<select className="input mt-2 w-full" value={visibility} onChange={e=>setVisibility(e.target.value as Visibility)}><option value="private">Only me</option><option value="friends">Friends (when social profiles launch)</option><option value="public">Public profile (when enabled)</option></select></label>
    </div>
    {status === 'gaming' && <label className="qb-settings-label mt-4 block">Game title<input className="input mt-2 w-full" maxLength={80} placeholder="e.g. Minecraft, Wuthering Waves" value={game} onChange={e=>setGame(e.target.value)}/></label>}
    <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4"><p className="text-sm font-bold text-white">Connected-device roadmap</p><ul className="mt-3 space-y-2 text-sm text-mute"><li><b className="text-white">Windows PC companion</b> — planned game detection with explicit permission.</li><li><b className="text-white">Android companion</b> — planned foreground-game detection after you grant Android Usage Access.</li><li><b className="text-white">iOS</b> — manual status only; no unrestricted app detection.</li><li><b className="text-white">Spotify</b> — separate opt-in connection; this manual control does not collect listening data.</li></ul></div>
    {presence?.updatedAt && <p className="mt-3 text-xs text-mute">Last updated {new Date(presence.updatedAt).toLocaleString()} · Source: {presence.source}</p>}
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn" disabled={busy || (status === 'gaming' && !game.trim())} onClick={()=>void save()}>{busy?'Saving…':'Save Presence'}</button><button className="btn-alt" disabled={busy} onClick={()=>void refresh()}>Refresh</button><button className="btn-alt" disabled={busy || !presence} onClick={()=>void clear()}>Clear activity</button></div>
    {notice&&<p role="status" className="mt-3 text-sm text-emerald-200">{notice}</p>}{error&&<p role="alert" className="mt-3 text-sm text-rose-200">{error}</p>}
  </section>;
}
