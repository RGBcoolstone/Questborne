import { useRef, useState } from 'react';
import type { Profile } from '../lib/auth';
import { AVATAR_STYLES, diceUrl, randomSeeds } from '../lib/avatars';
import { resizeToAvatar } from '../lib/image';
import type { Player } from '../types';
import Avatar from './Avatar';
import GuideTip from './GuideTip';
import SocialButtons from './SocialButtons';
import Stepper from './Stepper';

type Props = { onStart: (p: Player, email: string) => void; onSocial: (p: Profile) => void; onSignIn: () => void; onBack: () => void };
const STEPS = ['Pick your hero', 'Name your hero', 'Save your progress'];

/** Staged sign-up: one small decision per step instead of one long form. */
export default function Gate({ onStart, onSocial, onSignIn, onBack }: Props) {
  const [step, setStep] = useState(0);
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
  const next = () => {
    if (step === 1 && name.trim().length < 2) return setErr('Pick a player name (2+ letters).');
    setErr('');
    setStep(step + 1);
  };
  const go = () => {
    const e = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setErr('Enter a valid email.');
    onStart({ name: name.trim(), avatar }, e);
  };

  return (
    <>
      <div className="pt-8">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
        <h1 className="text-4xl sm:text-5xl">Create your hero</h1>
        <p className="mt-3 max-w-prose text-mute">Three quick steps, then your first quest begins.</p>
      </div>
      <Stepper steps={STEPS} current={step} />
      <div className="card">
        {step === 0 && (
          <>
            <GuideTip>Choose a look. You can change it later, and you can upload your own photo.</GuideTip>
            <div className="mb-2 mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Avatar style">
              {AVATAR_STYLES.map((s) => (
                <button key={s.id} onClick={() => chooseStyle(s.id)} className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-xs font-semibold ${style === s.id ? 'border-gold bg-gold/15 text-white' : 'border-line text-mute'}`}>
                  {s.label}
                </button>
              ))}
              <button onClick={shuffle} className="inline-flex min-h-[36px] items-center rounded-full border border-line px-3 text-xs font-semibold text-mute hover:border-gold">🎲 Shuffle</button>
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
          </>
        )}
        {step === 1 && (
          <>
            <div className="mb-3 flex items-center gap-3"><Avatar value={avatar} size={56} /><span className="text-mute">Your hero</span></div>
            <GuideTip>This is the name other players see on leaderboards.</GuideTip>
            <label className="label" htmlFor="name">Player name</label>
            <input id="name" maxLength={16} className="input" placeholder="Player name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && next()} />
          </>
        )}
        {step === 2 && (
          <>
            <GuideTip>Sign in with Google or Apple, or just use an email. Either way your progress is saved on this device for now.</GuideTip>
            <SocialButtons onProfile={onSocial} />
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
          </>
        )}
        {err && <p role="alert" className="mb-3 font-semibold text-coral">{err}</p>}
        <div className="flex flex-wrap gap-3">
          {step > 0 && <button className="btn-alt" onClick={() => { setErr(''); setStep(step - 1); }}>Back</button>}
          {step < 2 ? <button className="btn" onClick={next}>Next</button> : <button className="btn" onClick={go}>Start my quest</button>}
        </div>
        <p className="mt-4 text-sm text-mute">
          Already have a hero? <button className="inline-flex min-h-[36px] items-center font-bold text-gold underline" onClick={onSignIn}>Sign in</button>{' · '}
          <button className="inline-flex min-h-[36px] items-center font-bold text-gold underline" onClick={onBack}>Back to home</button>
        </p>
        <p className="mt-1 text-xs text-mute">Demo only: real accounts and email verification come with the backend.</p>
      </div>
    </>
  );
}
