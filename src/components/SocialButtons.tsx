import { useState } from 'react';
import type { FormEvent } from 'react';
import { signInWithApple, signInWithEmail, signInWithGoogle, signUpWithEmail, type Profile } from '../lib/auth';
import { AppleIcon, GoogleIcon } from './BrandIcons';

type Props={onProfile:(p:Profile)=>void;mode:'signin'|'signup';playerName?:string};
export default function SocialButtons({onProfile,mode,playerName=''}:Props) {
 const [busy,setBusy]=useState(false),[err,setErr]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const run=async(provider:'google'|'apple')=>{setBusy(true);setErr('');try{onProfile(provider==='google'?await signInWithGoogle():await signInWithApple());}catch(e){const code=e&&typeof e==='object'&&'code'in e?String((e as {code:unknown}).code):'';setErr(code==='auth/unauthorized-domain'?'Add this website domain to Firebase Authentication → Settings → Authorized domains.':e instanceof Error?e.message:'Sign-in failed.');}finally{setBusy(false);}};
 const submit=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setErr('');try{const p=mode==='signup'?await signUpWithEmail(email,password,playerName):await signInWithEmail(email,password);onProfile(p);}catch(e){const code=e&&typeof e==='object'&&'code'in e?String((e as {code:unknown}).code):'';const messages:Record<string,string>={'auth/email-already-in-use':'An account already uses this email. Sign in instead.','auth/invalid-credential':'Email or password is incorrect.','auth/weak-password':'Use a password with at least 8 characters.','auth/invalid-email':'Enter a valid email address.','auth/user-not-found':'No account found for this email. Create an account first.'};setErr(messages[code]||(e instanceof Error?e.message:'Could not authenticate.'));}finally{setBusy(false);}};
 return <div className="mb-4 space-y-5">
  <div className="flex flex-wrap items-center gap-3">
   <button type="button" onClick={()=>run('google')} disabled={busy} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#747775] bg-white px-4 py-2.5 text-sm font-semibold text-[#202124] disabled:opacity-60"><GoogleIcon/> {busy?'Connecting…':'Continue with Google'}</button>
   <button type="button" onClick={()=>run('apple')} disabled={busy} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#8C8C8C] bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><AppleIcon/> Continue with Apple</button>
  </div>
  <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-mute"><span className="h-px flex-1 bg-line"/><span>or use email</span><span className="h-px flex-1 bg-line"/></div>
  <form onSubmit={submit} className="space-y-2">
   <label className="label" htmlFor="account-email">Email address</label>
   <input id="account-email" className="input" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
   <label className="label" htmlFor="account-password">Password</label>
   <input id="account-password" className="input" type="password" autoComplete={mode==='signup'?'new-password':'current-password'} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/>
   <button className="btn w-full" type="submit" disabled={busy}>{busy?(mode==='signup'?'Creating account…':'Signing in…'):(mode==='signup'?'Create account with email':'Sign in with email')}</button>
  </form>
  {err&&<p role="alert" className="text-sm font-semibold text-coral">{err}</p>}
 </div>;
}
