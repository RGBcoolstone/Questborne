import { lazy, Suspense, useState } from 'react';
import { BADGES, QUESTS, WEEKLY_QUESTS, level, questsFor, weeklyFor } from '../lib/game';
import type { Game, Player } from '../types';
import Avatar from './Avatar';
const AvatarForge = lazy(() => import('./AvatarForge'));

export default function Quests({ game, player, onPhoto, onName, onAvatar }: { game: Game; player: Player; onPhoto: (f: File) => void; onName:(name:string)=>void; onAvatar:(avatar:string)=>void }) {
  const q = questsFor(game);
  const weekly = weeklyFor(game);
  const l = level(game.xp);
  const [name,setName]=useState(player.name);
  const [nameError,setNameError]=useState('');
  const saveName=()=>{const value=name.trim();if(value.length<2){setNameError('Use at least 2 characters.');return;}onName(value);setNameError('');};
  return (
    <div data-tour="quest-board">
      <div className="pt-6">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
        <h2 className="text-4xl">Daily quests</h2>
        <p className="mt-2 text-mute">Complete all three today for the Quest Master badge. They reset every day.</p>
      </div>
      <div className="card fantasy-panel">
        {QUESTS.map((x) => {
          const v = Math.min(q[x.k], x.n);
          const ok = q.done.includes(x.k);
          return (
            <div key={x.k} className="fantasy-quest-row my-3 border-l-4 border-gold bg-night p-4">
              <b>{ok ? '✅ ' : '🎯 '}{x.title}</b>
              <p className="text-sm text-mute">{v} / {x.n} · reward +{x.xp} XP</p>
              <div className="mt-2 h-2.5 overflow-hidden rounded bg-line">
                <i className="block h-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${(v / x.n) * 100}%` }} />
              </div>
            </div>
          );
        })}
        <p className="text-sm text-mute">Only first-time correct answers count toward your answer quests. Revisit old questions to practise, not farm XP.</p>
      </div>
      <div className="card mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-xs font-black uppercase tracking-[.2em] text-gold">Weekly campaign</p><h3 className="mt-1 text-2xl">The long game</h3></div>
          <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-bold text-gold">{weekly.done.length}/{WEEKLY_QUESTS.length} objectives</span>
        </div>
        <p className="mt-2 text-sm text-mute">Fresh objectives every Monday. Complete all three for an extra 150 XP and 100 Academy coins.</p>
        {WEEKLY_QUESTS.map((item) => {
          const value = Math.min(weekly[item.k], item.n);
          const complete = weekly.done.includes(item.k);
          return (
            <div key={item.k} className="fantasy-quest-row mt-4 border border-line bg-night p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><b>{complete ? '✓ ' : '◇ '}{item.title}</b><span className="text-xs font-bold text-gold">+{item.xp} XP</span></div>
              <div className="mt-2 flex items-center justify-between text-xs text-mute"><span>{value} / {item.n}</span><span>{complete ? 'Completed' : 'In progress'}</span></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold" style={{ width: `${(value / item.n) * 100}%` }} /></div>
            </div>
          );
        })}
        {weekly.bonusClaimed && <p className="mt-3 text-sm font-bold text-gold">🏆 Weekly completion bonus claimed.</p>}
      </div>
      <div className="card">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar value={player.avatar} size={52} />
          <h3 className="text-2xl">Level {l.n} · {l.title}</h3>
          <label className="btn-alt ml-auto cursor-pointer px-3 py-1.5 text-sm">
            Change photo
            <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])} />
          </label>
        </div>
        <label className="label mt-4 block" htmlFor="quest-player-name">Player name</label>
        <div className="flex flex-wrap gap-2">
          <input id="quest-player-name" className="input mb-0 min-w-0 flex-1" maxLength={16} value={name} onChange={e=>setName(e.target.value)} />
          <button className="btn-alt" type="button" onClick={saveName}>Save name</button>
        </div>
        {nameError&&<p role="alert" className="mt-2 text-sm text-coral">{nameError}</p>}
        <div className="my-3 h-3 overflow-hidden rounded bg-line">
          <i className="block h-full bg-gradient-to-r from-violet to-gold" style={{ width: `${l.pct}%` }} />
        </div>
        <p className="mb-3 text-sm text-mute">{150 - l.into} XP to level {l.n + 1}.</p>
        {Object.entries(BADGES).map(([id, name]) => {
          const has = game.badges.includes(id);
          return <span key={id} className={`mr-2 mt-1 inline-block rounded-xl px-3.5 py-1.5 text-sm font-bold ${has ? 'bg-gradient-to-br from-gold to-amber-200 text-deep' : 'bg-line text-mute'}`}>{has ? '🏅 ' : '🔒 '}{name}</span>;
        })}
      </div>
      <Suspense fallback={<div className="card text-sm text-mute" role="status">Preparing the 3D character atelier…</div>}>
        <AvatarForge value={player.avatar} onSave={onAvatar} />
      </Suspense>
    </div>
  );
}
