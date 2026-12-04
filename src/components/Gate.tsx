import { useRef,useState } from 'react';
import type { Profile } from '../lib/auth';
import { AVATAR_STYLES,diceUrl,randomSeeds } from '../lib/avatars';
import { resizeToAvatar } from '../lib/image';
import type { Player } from '../types';
import Avatar from './Avatar'; import GuideTip from './GuideTip'; import SocialButtons from './SocialButtons'; import Stepper from './Stepper';
type Props={onStart?:(p:Player,email:string)=>void;onSocial:(p:Profile)=>void;onSignIn:()=>void;onBack:()=>void};
const STEPS=['Pick your hero','Name your hero','Create your account'];
export default function Gate({onSocial,onSignIn,onBack}:Props){
 const [step,setStep]=useState(0),[seeds,setSeeds]=useState<string[]>(()=>randomSeeds()),[style,setStyle]=useState(AVATAR_STYLES[0].id),[avatar,setAvatar]=useState(()=>diceUrl(AVATAR_STYLES[0].id,seeds[0])),[name,setName]=useState(''),[err,setErr]=useState('');
 const file=useRef<HTMLInputElement>(null); const custom=avatar.startsWith('data:');
 const next=()=>{if(step===1&&name.trim().length<2)return setErr('Pick a player name (2+ letters).');setErr('');setStep(step+1);};
 const pick=async(f?:File)=>{if(!f)return;try{setAvatar(await resizeToAvatar(f));setErr('')}catch(e){setErr(e instanceof Error?e.message:'Could not use photo.')}};
 const complete=(p:Profile)=>onSocial({...p,name:name.trim()||p.name,picture:custom?avatar:p.picture});
 return <><div className="pt-8"><div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold"/><h1 className="text-4xl sm:text-5xl">Create your hero</h1><p className="mt-3 max-w-prose text-mute">Choose your look, pick a player name, then secure your progress with a real account.</p></div><Stepper steps={STEPS} current={step}/><div className="card">
 {step===0&&<><GuideTip>Choose a look. You can change it later, or upload your own photo.</GuideTip><div className="mb-2 mt-2 flex flex-wrap gap-2">{AVATAR_STYLES.map(s=><button key={s.id} onClick={()=>{setStyle(s.id);setAvatar(diceUrl(s.id,seeds[0]))}} className={`rounded-full border px-3 py-2 text-xs ${style===s.id?'border-gold text-white':'border-line text-mute'}`}>{s.label}</button>)}<button onClick={()=>{const n=randomSeeds();setSeeds(n);setAvatar(diceUrl(style,n[0]))}} className="rounded-full border border-line px-3 py-2 text-xs">🎲 Shuffle</button></div><div className="mb-4 flex flex-wrap gap-2">{seeds.map(s=>{const u=diceUrl(style,s);return <button key={s} onClick={()=>setAvatar(u)} className={`rounded-xl border-2 p-1 ${avatar===u?'border-gold':'border-line'}`}><Avatar value={u} size={56}/></button>})}<button onClick={()=>file.current?.click()} className={`rounded-xl border-2 p-2 ${custom?'border-gold':'border-line'}`}>{custom?<Avatar value={avatar} size={48}/>: '📷 Photo'}</button><input ref={file} type="file" accept="image/*" hidden onChange={e=>pick(e.target.files?.[0])}/></div></>}
 {step===1&&<><div className="mb-3 flex items-center gap-3"><Avatar value={avatar} size={56}/><span className="text-mute">Your hero</span></div><GuideTip>This is the name shown on your profile.</GuideTip><label className="label" htmlFor="name">Player name</label><input id="name" maxLength={16} className="input" placeholder="Player name" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&next()}/></>}
 {step===2&&<><GuideTip>Sign in with Google or Apple to create your account. Your progress will sync to your account.</GuideTip><SocialButtons onProfile={complete}/></>}
 {err&&<p role="alert" className="mb-3 font-semibold text-coral">{err}</p>}<div className="flex flex-wrap gap-3">{step>0&&<button className="btn-alt" onClick={()=>{setErr('');setStep(step-1)}}>Back</button>}{step<2&&<button className="btn" onClick={next}>Next</button>}</div><p className="mt-4 text-sm text-mute">Already have an account? <button className="font-bold text-gold underline" onClick={onSignIn}>Sign in</button>{' · '}<button className="font-bold text-gold underline" onClick={onBack}>Back to home</button></p></div></>;
}
