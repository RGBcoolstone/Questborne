import { useState } from 'react';
import { BADGES, QUESTS, level, questsFor } from '../lib/game';
import type { Game, Player } from '../types';
import Avatar from './Avatar';
import AvatarForge from './AvatarForge';

export default function Quests({ game, player, onPhoto, onName, onAvatar }: { game: Game; player: Player; onPhoto: (f: File) => void; onName:(name:string)=>void; onAvatar:(avatar:string)=>void }) {
  const q = questsFor(game);
  const l = level(game.xp);
  const [name,setName]=useState(player.name);
  const [nameError,setNameError]=useState('');
  const saveName=()=>{const value=name.trim();if(value.length<2){setNameError('Use at least 2 characters.');return;}onName(value);setNameError('');};
  return (
    <>
      <div className="pt-6">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
        <h2 className="text-4xl">Daily quests</h2>
        <p className="mt-2 text-mute">Complete all three today for the Quest Master badge. They reset every day.</p>
      </div>
      <div className="card">
        {QUESTS.map((x) => {
          const v = Math.min(q[x.k], x.n);
          const ok = q.done.includes(x.k);
          return (
            <div key={x.k} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
              <b>{ok ? '✅ ' : '🎯 '}{x.title}</b>
              <p className="text-sm text-mute">{v} / {x.n} · reward +{x.xp} XP</p>
              <div className="mt-2 h-2.5 overflow-hidden rounded bg-line">
                <i className="block h-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${(v / x.n) * 100}%` }} />
              </div>
            </div>
          );
        })}
        <p className="text-sm text-mute">Tip: correct answers in a row build a combo for bonus XP.</p>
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
      <AvatarForge value={player.avatar} onSave={onAvatar} />
    </>
  );
}
