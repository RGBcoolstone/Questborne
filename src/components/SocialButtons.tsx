import { useState } from 'react';
import type { FormEvent } from 'react';
import { signInWithApple, signInWithDiscord, signInWithEmail, signInWithGoogle, signUpWithEmail, type Profile } from '../lib/auth';
import { GoogleIcon } from './BrandIcons';

type Props={onProfile:(p:Profile)=>void;mode:'signin'|'signup';playerName?:string};
export default function SocialButtons({onProfile,mode,playerName=''}:Props) {
 const [busy,setBusy]=useState(false),[err,setErr]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPassword,setShowPassword]=useState(false);
 const explainError=(e:unknown)=>{
  const code=e&&typeof e==='object'&&'code'in e?String((e as {code:unknown}).code):'';
  const messages:Record<string,string>={
   'auth/unauthorized-domain':'Add this website domain to Firebase Authentication → Settings → Authorized domains.',
   'auth/operation-not-allowed':'Discord sign-in is not enabled yet. Configure the oidc.discord provider in Firebase Authentication.',
   'auth/unsupported-provider':'Discord sign-in is not configured in Firebase Authentication.',
   'auth/popup-closed-by-user':'The sign-in window was closed before authentication finished.',
   'auth/cancelled-popup-request':'Another sign-in window is already open.',
  };
  return messages[code]||(e instanceof Error?e.message:'Sign-in failed.');
 };
 const run=async(provider:'google'|'discord')=>{
  setBusy(true);setErr('');
  try{onProfile(await (provider==='google'?signInWithGoogle():signInWithDiscord()));}
  catch(e){setErr(explainError(e));}
  finally{setBusy(false);}
 };
 const submit=async(e:FormEvent)=>{
  e.preventDefault();setBusy(true);setErr('');
  try{const p=mode==='signup'?await signUpWithEmail(email,password,playerName):await signInWithEmail(email,password);onProfile(p);}
  catch(e){
   const code=e&&typeof e==='object'&&'code'in e?String((e as {code:unknown}).code):'';
   const messages:Record<string,string>={'auth/email-already-in-use':'An account already uses this email. Sign in instead.','auth/invalid-credential':'Email or password is incorrect.','auth/weak-password':'Use a password with at least 8 characters.','auth/invalid-email':'Enter a valid email address.','auth/user-not-found':'No account found for this email. Create an account first.'};
   setErr(messages[code]||(e instanceof Error?e.message:'Could not authenticate.'));
  }finally{setBusy(false);}
 };
 return <div className="mb-4 space-y-5">
  <div className="flex flex-wrap items-center gap-3">
   <button type="button" onClick={()=>run('google')} disabled={busy} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#747775] bg-white px-4 py-2.5 text-sm font-semibold text-[#202124] disabled:opacity-60"><GoogleIcon/> {busy?'Connecting…':'Continue with Google'}</button>
   <button type="button" onClick={()=>run('discord')} disabled={busy} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#5865F2] bg-[#5865F2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4752c4] disabled:opacity-60">
    <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M19.7 5.3A18.5 18.5 0 0015.1 4l-.6 1.2a17 17 0 00-5 0L8.9 4a18.5 18.5 0 00-4.6 1.3C1.4 9.6.6 13.8 1 18a18.7 18.7 0 005.7 2.9l1.2-2a12 12 0 01-1.9-.9l.5-.4a13.3 13.3 0 0011 0l.5.4a12 12 0 01-1.9.9l1.2 2A18.7 18.7 0 0023 18c.5-4.9-.8-9-3.3-12.7zM8.6 15.3c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.8 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>
    {busy?'Connecting…':'Continue with Discord'}
   </button>
  </div>
  <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-mute"><span className="h-px flex-1 bg-line"/><span>or use email</span><span className="h-px flex-1 bg-line"/></div>
  <form onSubmit={submit} className="space-y-2">
   <label className="label" htmlFor="account-email">Email address</label>
   <input id="account-email" className="input" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
   <label className="label" htmlFor="account-password">Password</label>
   <div className="qb-password-wrap">
    <input id="account-password" className="input qb-password-input" type={showPassword?'text':'password'} autoComplete={mode==='signup'?'new-password':'current-password'} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/>
    <button type="button" className="qb-password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} title={showPassword?'Hide password':'Reveal password'}>
     {showPassword ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A11.5 11.5 0 0112 5c5.2 0 8.8 4.7 9.5 6.1a1.7 1.7 0 010 1.8 14 14 0 01-3.2 3.7M6.2 6.3A14.6 14.6 0 002.5 11.1a1.7 1.7 0 000 1.8C3.2 14.3 6.8 19 12 19c1 0 1.9-.2 2.8-.5" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-7 9.5-7 9.5 7 9.5 7-3.4 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/></svg>}
    </button>
   </div>
   <button className="btn w-full" type="submit" disabled={busy}>{busy?(mode==='signup'?'Creating account…':'Signing in…'):(mode==='signup'?'Create account with email':'Sign in with email')}</button>
  </form>
  {err&&<p role="alert" className="text-sm font-semibold text-coral">{err}</p>}
 </div>;
}
