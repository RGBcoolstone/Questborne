import { useEffect, useState } from 'react';
import { EmailAuthProvider, GoogleAuthProvider, OAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, updatePassword, updateProfile } from 'firebase/auth';
import { auth } from '../lib/firebase';
import type { Player } from '../types';
import type { AmbientThemeId } from '../lib/music';

type LinkedDevice = { deviceId: string; name: string; platform: string; createdAt: number; lastSeenAt: number; active: boolean };

type Props = {
  email: string;
  player: Player;
  music: { on: boolean; toggle: () => void; musicVolume: number; sfxVolume: number; ambientStyle: AmbientThemeId; onAmbientStyle: (v:AmbientThemeId)=>void; onMusicVolume: (v:number)=>void; onSfxVolume:(v:number)=>void };
  onName: (name:string)=>void;
  onDelete: (idToken:string)=>Promise<void>;
  onBack: ()=>void;
};

export default function Settings({email,player,music,onName,onDelete,onBack}:Props) {
  const [name,setName]=useState(player.name);
  const [password,setPassword]=useState('');
  const [currentPassword,setCurrentPassword]=useState('');
  const [newPassword,setNewPassword]=useState('');
  const [confirmNewPassword,setConfirmNewPassword]=useState('');
  const [passwordMessage,setPasswordMessage]=useState('');
  const [confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [saved,setSaved]=useState(false);
  const [dangerOpen,setDangerOpen]=useState(false);
  const [devices,setDevices]=useState<LinkedDevice[]>([]);
  const [devicesLoading,setDevicesLoading]=useState(true);
  const [deviceBusy,setDeviceBusy]=useState('');
  const [deviceError,setDeviceError]=useState('');

  async function loadDevices() {
    setDevicesLoading(true);
    setDeviceError('');
    try {
      const response = await fetch('/api/desktop?action=devices', { credentials: 'same-origin' });
      const data = await response.json() as { devices?: LinkedDevice[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not load linked devices.');
      setDevices(data.devices ?? []);
    } catch (reason) {
      setDeviceError(reason instanceof Error ? reason.message : 'Could not load linked devices.');
    } finally { setDevicesLoading(false); }
  }

  useEffect(() => { void loadDevices(); }, []);

  async function revokeDevice(deviceId: string) {
    setDeviceBusy(deviceId);
    setDeviceError('');
    try {
      const response = await fetch('/api/desktop?action=devices&deviceId=' + encodeURIComponent(deviceId), {
        method: 'DELETE', credentials: 'same-origin',
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not revoke this device.');
      setDevices(current => current.map(device => device.deviceId === deviceId ? { ...device, active: false } : device));
    } catch (reason) {
      setDeviceError(reason instanceof Error ? reason.message : 'Could not revoke this device.');
    } finally { setDeviceBusy(''); }
  }

  const saveName=async()=>{
    const user=auth.currentUser;
    const next=name.trim();
    if(!user || !next || next.length>40) return setError('Enter a name between 1 and 40 characters.');
    setBusy(true);setError('');setSaved(false);
    try { await updateProfile(user,{displayName:next}); onName(next); setSaved(true); }
    catch(e){setError(e instanceof Error?e.message:'Could not update your profile.');}
    finally{setBusy(false);}
  };

  const changePassword=async()=>{
    const user=auth.currentUser;
    if(!user) return setError('Your session has expired. Sign in again.');
    if(newPassword.length<8) return setPasswordMessage('Use at least 8 characters for your new password.');
    if(newPassword!==confirmNewPassword) return setPasswordMessage('The new passwords do not match.');
    setBusy(true);setPasswordMessage('');
    try {
      const credential=EmailAuthProvider.credential(user.email||email,currentPassword);
      await reauthenticateWithCredential(user,credential);
      await updatePassword(user,newPassword);
      setCurrentPassword('');setNewPassword('');setConfirmNewPassword('');
      setPasswordMessage('Password changed successfully.');
    } catch(e) {
      const code=(e as {code?:string})?.code;
      if(code==='auth/wrong-password'||code==='auth/invalid-credential') setPasswordMessage('Current password is incorrect.');
      else if(code==='auth/weak-password') setPasswordMessage('Choose a stronger password (at least 8 characters).');
      else if(code==='auth/requires-recent-login') setPasswordMessage('Please sign out and sign in again, then retry.');
      else setPasswordMessage(e instanceof Error?e.message:'Could not change password.');
    } finally {setBusy(false);}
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
      <label className="qb-settings-label mt-4 block">Ambient atmosphere<select className="input mt-2 w-full" value={music.ambientStyle} onChange={e=>music.onAmbientStyle(e.target.value as AmbientThemeId)}><option value="auto">Adaptive — changes with your Academy activity</option><option value="stillwater">Stillwater — quiet, solemn and spacious</option><option value="deepwood">Deepwood — dark, slow fantasy ambience</option><option value="academy">Academy — warm magical study music</option><option value="archives">Archives — reflective library atmosphere</option><option value="wilderness">Wilderness — open-world adventure</option><option value="sanctuary">Sanctuary — calm and restorative</option><option value="training">Training — focused and rhythmic</option><option value="boss">Boss — dramatic encounters</option></select></label>
      <div className="flex items-center justify-between gap-3"><div><b className="text-white">Background music</b><p className="text-xs text-mute">Ambient music between Academy chambers.</p></div><button className="btn-alt" onClick={music.toggle}>{music.on?'Turn off':'Turn on'}</button></div>
      <label className="qb-settings-label mt-5">Music volume <span className="float-right">{music.musicVolume}%</span><input className="mt-2 w-full accent-violet-400" type="range" min="0" max="100" step="5" value={music.musicVolume} onChange={e=>music.onMusicVolume(Number(e.target.value))}/></label>
      <label className="qb-settings-label mt-5">Sound effects <span className="float-right">{music.sfxVolume}%</span><input className="mt-2 w-full accent-violet-400" type="range" min="0" max="100" step="5" value={music.sfxVolume} onChange={e=>music.onSfxVolume(Number(e.target.value))}/></label>
    </section>

    <section className="qb-settings-panel">
      <h2 className="text-xl font-bold text-white">Account security</h2>
      <p className="mt-2 text-sm text-mute">Manage how you sign in to Questborne.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {auth.currentUser?.providerData.map(provider=><span key={provider.providerId} className="rounded-full border border-gold/30 bg-black/20 px-3 py-1.5 text-xs font-bold text-gold">{provider.providerId==='password'?'Email & password':provider.providerId==='google.com'?'Google':provider.providerId==='apple.com'?'Apple':provider.providerId}</span>)}
      </div>
      {auth.currentUser?.providerData.some(provider=>provider.providerId==='password') ? <div className="mt-5 border-t border-white/10 pt-4">
        <h3 className="font-bold text-white">Change password</h3>
        <p className="mt-1 text-xs text-mute">Confirm your current password before setting a new one.</p>
        <div className="mt-3 grid gap-3">
          <label className="qb-settings-label">Current password<input className="input mt-2 w-full" type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label>
          <label className="qb-settings-label">New password<input className="input mt-2 w-full" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label>
          <label className="qb-settings-label">Confirm new password<input className="input mt-2 w-full" type="password" autoComplete="new-password" minLength={8} value={confirmNewPassword} onChange={e=>setConfirmNewPassword(e.target.value)}/></label>
          <button className="btn" disabled={busy||!currentPassword||!newPassword||!confirmNewPassword} onClick={()=>void changePassword()}>{busy?'Updating…':'Update password'}</button>
          {passwordMessage&&<p role="status" className="text-sm text-mute">{passwordMessage}</p>}
        </div>
      </div> : <p className="mt-5 rounded border border-white/10 bg-black/20 p-3 text-sm leading-6 text-mute">This account signs in through {auth.currentUser?.providerData.some(provider=>provider.providerId==='apple.com')?'Apple': 'Google'}. It does not have a separate Questborne password.</p>}
      <p className="mt-4 break-all text-xs text-mute">Account: {email}</p>
    </section>

    <section className="qb-settings-panel">
      <h2 className="text-xl font-bold text-white">Linked desktop devices</h2>
      <p className="mt-2 text-sm leading-6 text-mute">Review devices connected to your Questborne account. Revoking a device blocks its next session refresh and desktop API requests.</p>
      {devicesLoading ? <p className="mt-4 text-sm text-mute">Loading linked devices…</p> : devices.length === 0 ? <p className="mt-4 rounded border border-white/10 bg-black/20 p-3 text-sm text-mute">No desktop devices have been linked yet.</p> : <div className="mt-4 space-y-3">
        {devices.map(device => <article key={device.deviceId} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold text-white">{device.name || 'Questborne Desktop'}</h3><p className="mt-1 text-xs text-mute">{device.platform || 'desktop'} · Linked {new Date(device.createdAt).toLocaleString()}</p><p className="mt-1 text-xs text-mute">Last active {new Date(device.lastSeenAt).toLocaleString()}</p></div>
            <div className="flex items-center gap-3"><span className={device.active ? 'text-xs font-bold text-mint' : 'text-xs font-bold text-rose-200'}>{device.active ? 'Active' : 'Revoked'}</span>{device.active && <button className="qb-danger-button" disabled={deviceBusy === device.deviceId} onClick={() => void revokeDevice(device.deviceId)}>{deviceBusy === device.deviceId ? 'Revoking…' : 'Revoke device'}</button>}</div>
          </div>
        </article>)}
      </div>}
      {deviceError && <p className="mt-3 text-sm text-rose-200" role="alert">{deviceError}</p>}
      <button className="btn-alt mt-4" disabled={devicesLoading} onClick={() => void loadDevices()}>Refresh devices</button>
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
