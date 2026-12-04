import { useState } from 'react';
import { signInWithApple, signInWithGoogle, type Profile } from '../lib/auth';
import { AppleIcon, GoogleIcon } from './BrandIcons';
export default function SocialButtons({onProfile}:{onProfile:(p:Profile)=>void}) {
 const [busy,setBusy]=useState(false); const [err,setErr]=useState('');
 const run=async(provider:'google'|'apple')=>{setBusy(true);setErr('');try{onProfile(provider==='google'?await signInWithGoogle():await signInWithApple());}catch(e){const code=e&&typeof e==='object'&&'code'in e?String((e as {code:unknown}).code):'';setErr(code==='auth/unauthorized-domain'?'Add this website domain to Firebase Authentication → Settings → Authorized domains.':e instanceof Error?e.message:'Sign-in failed.');}finally{setBusy(false);}};
 return <div className="mb-4"><div className="flex flex-wrap items-center gap-3">
 <button type="button" onClick={()=>run('google')} disabled={busy} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#747775] bg-white px-4 py-2.5 text-sm font-semibold text-[#202124] disabled:opacity-60"><GoogleIcon/> {busy?'Connecting…':'Continue with Google'}</button>
 <button type="button" onClick={()=>run('apple')} disabled={busy} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-md border border-[#8C8C8C] bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><AppleIcon/> Continue with Apple</button>
 </div>{err&&<p role="alert" className="mt-2 text-sm font-semibold text-coral">{err}</p>}</div>;
}
