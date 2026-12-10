import { useState } from 'react';
import { EmailAuthProvider, GoogleAuthProvider, OAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, updateProfile } from 'firebase/auth';
import { auth } from '../lib/firebase';
import type { Player } from '../types';

type Props = {
  email: string;
  player: Player;
  music: { on: boolean; toggle: () => void; musicVolume: number; sfxVolume: number; onMusicVolume: (v:number)=>void; onSfxVolume:(v:number)=>void };
  onName: (name:string)=>void;
  onDelete: (idToken:string)=>Promise<void>;
  onBack: ()=>void;
};

export default function Settings({email,player,music,onName,onDelete,onBack}:Props) {
  const [name,setName]=useState(player.name);
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [saved,setSaved]=useState(false);
  const [dangerOpen,setDangerOpen]=useState(false);

  const saveName=async()=>{
    const user=auth.currentUser;
    const next=name.trim();
    if(!user || !next || next.length>40) return setError('Enter a name between 1 and 40 characters.');
    setBusy(true);setError('');setSaved(false);
    try { await updateProfile(user,{displayName:next}); onName(next); setSaved(true); }
    catch(e){setError(e instanceof Error?e.message:'Could not update your profile.');}
    finally{setBusy(false);}
  };

  const deleteAccount=async()=>{
    const user=auth.currentUser;
    if(!user) return setError('Your session has expired. Sign in again.');
    if(confirm!=='DELETE') return setError('Type DELETE exactly to confirm.');
    setBusy(true);setError('');
    try {
      const providers=user.providerData.map(p=>p.providerId);
      if(providers.includes('password')) {
        if(!password) throw new Error('Enter your current password to verify your identity.');
        const credential=EmailAuthProvider.credential(user.email||email,password);
        await reauthenticateWithCredential(user,credential);
      } else {
        const provider=providers.includes('apple.com')?new OAuthProvider('apple.com'):new GoogleAuthProvider();
        await reauthenticateWithPopup(user,provider);
      }
      const token=await user.getIdToken(true);
      await onDelete(token);
    } catch(e) {
      const code=(e as {code?:string})?.code;
      if(code==='auth/wrong-password'||code==='auth/invalid-credential') setError('The password was not accepted. Try again.');
      else if(code==='auth/popup-closed-by-user') setError('Verification was cancelled. Your account has not been deleted.');
      else setError(e instanceof Error?e.message:'Account deletion failed. Your account has not been deleted.');
    } finally {setBusy(false);}
  };

  return <section className="qb-settings mt-6 space-y-5">
    <div className="qb-settings-hero">
      <p className="text-xs font-black uppercase tracking-[.22em] text-gold">Academy configuration</p>
      <h1 className="mt-2 font-display text-3xl text-white sm:text-4xl">Settings</h1>
      <p className="mt-2 max-w-2xl text-sm text-mute">Manage your player identity, sound preferences and account security.</p>
    </div>

    <section className="qb-settings-panel">
      <div className="mb-4"><h2 className="text-xl font-bold text-white">Player profile</h2><p className="text-sm text-mute">Your Academy identity.</p></div>
      <label className="qb-settings-label">Display name<input className="input mt-2 w-full" value={name} maxLength={40} onChange={e=>{setName(e.target.value);setSaved(false);}} /></label>
      <label className="qb-settings-label mt-4">Account email<input className="input mt-2 w-full opacity-70" value={email} readOnly /></label>
      <button className="btn mt-4" disabled={busy||!name.trim()||name.trim()===player.name} onClick={()=>void saveName()}>{busy?'Saving…':'Save profile'}</button>
      {saved&&<p role="status" className="mt-2 text-sm text-mint">Profile updated.</p>}
      {error&&!dangerOpen&&<p role="alert" className="mt-2 text-sm text-rose-200">{error}</p>}
    </section>

    <section className="qb-settings-panel">
      <div className="mb-4"><h2 className="text-xl font-bold text-white">Sound & ambience</h2><p className="text-sm text-mute">Tune the Academy audio to your environment.</p></div>
      <div className="flex items-center justify-between gap-3"><div><b className="text-white">Background music</b><p className="text-xs text-mute">Ambient music between Academy chambers.</p></div><button className="btn-alt" onClick={music.toggle}>{music.on?'Turn off':'Turn on'}</button></div>
      <label className="qb-settings-label mt-5">Music volume <span className="float-right">{music.musicVolume}%</span><input className="mt-2 w-full accent-violet-400" type="range" min="0" max="100" step="5" value={music.musicVolume} onChange={e=>music.onMusicVolume(Number(e.target.value))}/></label>
      <label className="qb-settings-label mt-5">Sound effects <span className="float-right">{music.sfxVolume}%</span><input className="mt-2 w-full accent-violet-400" type="range" min="0" max="100" step="5" value={music.sfxVolume} onChange={e=>music.onSfxVolume(Number(e.target.value))}/></label>
    </section>

    <section className="qb-settings-panel">
      <h2 className="text-xl font-bold text-white">Security</h2>
      <p className="mt-2 text-sm leading-6 text-mute">Your account uses Firebase Authentication and a secure server session. If you signed in with Google or Apple, manage your password with that provider.</p>
      <p className="mt-3 break-all text-xs text-mute">Signed in as {email}</p>
    </section>

    <section className="qb-settings-danger">
      <h2 className="text-xl font-bold text-rose-200">Delete account</h2>
      <p className="mt-2 text-sm leading-6 text-rose-100/70">Permanently delete your Questborne sign-in and cloud-saved player profile, progress, courses and exam history. This cannot be undone.</p>
      {!dangerOpen?<button className="qb-danger-button mt-4" onClick={()=>{setDangerOpen(true);setError('');}}>Delete my account</button>:<div className="mt-4 space-y-3">
        <p className="text-sm font-semibold text-rose-100">Verify your identity, then type DELETE to confirm.</p>
        {auth.currentUser?.providerData.some(p=>p.providerId==='password')&&<label className="qb-settings-label">Current password<input className="input mt-2 w-full" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>}
        <label className="qb-settings-label">Confirmation phrase<input className="input mt-2 w-full" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Type DELETE"/></label>
        <div className="flex flex-wrap gap-2"><button className="qb-danger-button" disabled={busy||confirm!=='DELETE'} onClick={()=>void deleteAccount()}>{busy?'Verifying…':'Permanently delete account'}</button><button className="btn-alt" disabled={busy} onClick={()=>{setDangerOpen(false);setPassword('');setConfirm('');setError('');}}>Cancel</button></div>
      </div>}
      {error&&<p role="alert" className="mt-3 text-sm text-rose-200">{error}</p>}
    </section>
    <button className="btn-alt" onClick={onBack}>← Back to Academy</button>
  </section>;
}
