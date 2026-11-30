import { useRef, useState } from 'react';
import { AVATAR_STYLES, diceUrl, randomSeeds } from '../lib/avatars';
import type { Profile } from '../lib/auth';
import { resizeToAvatar } from '../lib/image';
import type { Player } from '../types';
import Avatar from './Avatar';
import SocialButtons from './SocialButtons';

type Props = { onStart: (p: Player, email: string) => void; onSocial: (p: Profile) => void; onSignIn: () => void; onBack: () => void };

export default function Gate({ onStart, onSocial, onSignIn, onBack }: Props) {
  const [seeds, setSeeds] = useState<string[]>(() => randomSeeds());
  const [style, setStyle] = useState<string>(AVATAR_STYLES[0].id);
  const [avatar, setAvatar] = useState(() => diceUrl(AVATAR_STYLES[0].id, seeds[0]));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const custom = avatar.startsWith('data:');

  const chooseStyle = (id: string) => {
    setStyle(id);
    if (avatar.includes('api.dicebear.com')) {
      const i = seeds.findIndex((s) => avatar === diceUrl(style, s));
      setAvatar(diceUrl(id, seeds[Math.max(i, 0)]));
    }
  };
  const shuffle = () => {
    const next = randomSeeds();
    setSeeds(next);
    setAvatar(diceUrl(style, next[0]));
  };
  const pickPhoto = async (f?: File) => {
    if (!f) return;
    try {
      setAvatar(await resizeToAvatar(f));
      setErr('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t use that image.');
    }
  };

  const go = () => {
    const e = email.trim().toLowerCase();
    if (name.trim().length < 2) return setErr('Pick a player name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setErr('Enter a valid email.');
    onStart({ name: name.trim(), avatar }, e);
  };

  return (
    <>
      <div className="pt-8">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
        <h1 className="text-5xl">Level up your studying.</h1>
        <p className="mt-3 max-w-prose text-mute">Upload your notes, beat the quizzes, earn XP and climb the ranks. Build your player.</p>
      </div>
      <div className="card">
        <SocialButtons onProfile={onSocial} />
        <span className="label">Pick your avatar</span>
        <div className="mb-2 mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Avatar style">
          {AVATAR_STYLES.map((s) => (
            <button key={s.id} onClick={() => chooseStyle(s.id)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${style === s.id ? 'border-gold bg-gold/15 text-white' : 'border-line text-mute'}`}>
              {s.label}
            </button>
          ))}
          <button onClick={shuffle} className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-mute hover:border-gold">🎲 Shuffle</button>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {seeds.map((s) => {
            const url = diceUrl(style, s);
            return (
              <button key={s} aria-label="Choose this avatar" onClick={() => setAvatar(url)} className={`rounded-xl border-2 bg-night p-1 ${avatar === url ? 'border-gold ring-4 ring-gold/30' : 'border-line'}`}>
                <Avatar value={url} size={56} />
              </button>
            );
          })}
          <button aria-label="Upload a photo" onClick={() => file.current?.click()} className={`rounded-xl border-2 bg-night px-3 py-1.5 text-base font-semibold ${custom ? 'border-gold ring-4 ring-gold/30' : 'border-line'}`}>
            {custom ? <Avatar value={avatar} size={48} /> : '📷 Photo'}
          </button>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </div>
        <label className="label" htmlFor="name">Player name</label>
        <input id="name" maxLength={16} className="input" placeholder="Player name" value={name} onChange={(e) => setName(e.target.value)} />
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
        <button className="btn" onClick={go}>Start playing</button>
        {err && <p role="alert" className="mt-2 font-semibold text-coral">{err}</p>}
        <p className="mt-3 text-sm text-mute">Demo only: real accounts and email verification come later.</p>
        <p className="mt-2 text-sm text-mute">
          Already have a player? <button className="font-bold text-gold underline" onClick={onSignIn}>Sign in</button>{' · '}
          <button className="font-bold text-gold underline" onClick={onBack}>Back</button>
        </p>
      </div>
    </>
  );
}
