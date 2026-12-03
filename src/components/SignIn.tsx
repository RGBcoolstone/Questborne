import { useState } from 'react';
import type { Profile } from '../lib/auth';
import SocialButtons from './SocialButtons';

type Props = { email: string; hasPlayer: boolean; onSuccess: () => void; onSocial: (p: Profile) => void; onSignUp: () => void; onBack: () => void };

/** Demo sign-in: matches the email saved on this device. Real accounts come later. */
export default function SignIn({ email, hasPlayer, onSuccess, onSocial, onSignUp, onBack }: Props) {
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const go = () => {
    const e = v.trim().toLowerCase();
    if (!e || e !== email || !hasPlayer) return setErr('No player found for that email on this device. Sign up first.');
    onSuccess();
  };
  return (
    <>
      <div className="pt-8">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
        <h2 className="text-4xl">Welcome back</h2>
        <p className="mt-2 text-mute">Sign in to carry on where you left off.</p>
      </div>
      <div className="card">
        <SocialButtons onProfile={onSocial} />
        <label className="label" htmlFor="si-email">Email</label>
        <input id="si-email" type="email" className="input" placeholder="you@example.com" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
        <button className="btn" onClick={go}>Sign in</button>
        {err && <p role="alert" className="mt-2 font-semibold text-coral">{err}</p>}
        <p className="mt-3 text-sm text-mute">
          Demo only: no password yet, and players are saved on this device.{' '}
          <button className="inline-flex min-h-[36px] items-center font-bold text-gold underline" onClick={onSignUp}>New here? Sign up</button>{' · '}
          <button className="inline-flex min-h-[36px] items-center font-bold text-gold underline" onClick={onBack}>Back</button>
        </p>
      </div>
    </>
  );
}
