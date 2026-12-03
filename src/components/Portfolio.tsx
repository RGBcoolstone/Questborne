import { useState } from 'react';
import { careerPaths } from '../lib/api';
import { BADGES, level } from '../lib/game';
import type { CareerMap, Course, Game, HistItem } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

export default function Portfolio({ game, hist, course }: { game: Game; hist: HistItem[]; course: Course | null }) {
  const [programme, setProgramme] = useState(course?.title ?? '');
  const [map, setMap] = useState<CareerMap | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const l = level(game.xp);
  const profile = `Questborne Academy profile\nLevel ${l.n} (${l.title}) · ${game.xp} XP · ${game.streak}-day streak\nBadges: ${game.badges.map((b) => BADGES[b]).join(', ') || 'none yet'}\n\nProjects completed:\n${hist.map((h) => `• ${h.title}${h.mock ? ' (mock)' : ''} – exam ${h.score}/${h.total}`).join('\n') || 'none yet'}`;

  const go = async () => {
    if (!programme.trim()) return setErr('Enter your course or programme.');
    setBusy(true);
    setErr('');
    try {
      setMap(await careerPaths(programme.trim()));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t map careers.');
    }
    setBusy(false);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile); setCopied(true); } catch { /* clipboard blocked */ }
  };

  return (
    <>
      <PageHead title="Career and portfolio" sub="See where your course can take you, and keep proof of what you’ve done." />
      <GuideTip>Career paths are ideas to explore, not promises. Check real job listings too.</GuideTip>
      <div className="card">
        <h3 className="text-2xl">Career paths</h3>
        <input className="input mt-2" aria-label="Programme" placeholder="Your course or programme" value={programme} onChange={(e) => setProgramme(e.target.value)} />
        <button className="btn" disabled={busy} onClick={go}>{busy ? 'Mapping…' : 'Show career paths'}</button>
        {err && <p role="alert" className="mt-3 font-semibold text-coral">{err}</p>}
        {map && (
          <div className="mt-4">
            {map.roles.map((r) => (
              <div key={r.role} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
                <b>{r.role}</b><p className="text-sm text-mute">{r.why}</p>
                <div className="mt-1">{r.skills.map((s) => <span key={s} className="mr-1 inline-block rounded-full bg-violet px-3 py-0.5 text-xs font-semibold text-white">{s}</span>)}</div>
              </div>
            ))}
            {map.next_steps.length > 0 && <><b>Next steps</b><ul className="ml-5 list-disc text-sm">{map.next_steps.map((s) => <li key={s}>{s}</li>)}</ul></>}
          </div>
        )}
      </div>
      <div className="card">
        <h3 className="text-2xl">My profile</h3>
        <textarea readOnly rows={8} className="input mt-2" aria-label="Profile text" value={profile} />
        <button className="btn" onClick={copy}>{copied ? 'Copied ✓' : 'Copy profile'}</button>
        <p className="mt-2 text-sm text-mute">A shareable web link comes with accounts.</p>
      </div>
    </>
  );
}
