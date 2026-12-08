import type { Game } from '../types';
import PageHead from './PageHead';

const CLASSES = [
  { id: 'scholar', name: 'Scholar', icon: '🧙', motto: 'Master knowledge. Build lasting understanding.', focus: 'Knowledge & mastery', skills: [{id:'deep-focus',name:'Deep Focus',desc:'+10% XP from lesson completion.',cost:1},{id:'memory-keeper',name:'Memory Keeper',desc:'Unlock a bonus review quest.',cost:1,needs:'deep-focus'},{id:'sage-wisdom',name:'Sage Wisdom',desc:'Earn the Scholar title.',cost:1,needs:'memory-keeper'}] },
  { id: 'warrior', name: 'Warrior', icon: '⚔️', motto: 'Face every challenge. Stand firm at the boss gate.', focus: 'Challenges & exams', skills: [{id:'iron-will',name:'Iron Will',desc:'Unlock the Iron Will profile title.',cost:1},{id:'boss-breaker',name:'Boss Breaker',desc:'Unlock a boss-slayer badge variant.',cost:1,needs:'iron-will'},{id:'arena-veteran',name:'Arena Veteran',desc:'Unlock the Arena Veteran title.',cost:1,needs:'boss-breaker'}] },
  { id: 'strategist', name: 'Strategist', icon: '🏹', motto: 'Find patterns. Solve problems with precision.', focus: 'Reasoning & problem-solving', skills: [{id:'clear-sight',name:'Clear Sight',desc:'Unlock the Clear Sight title.',cost:1},{id:'pattern-reader',name:'Pattern Reader',desc:'Unlock a reasoning profile emblem.',cost:1,needs:'clear-sight'},{id:'grand-tactician',name:'Grand Tactician',desc:'Unlock the Grand Tactician title.',cost:1,needs:'pattern-reader'}] },
  { id: 'inventor', name: 'Inventor', icon: '🔮', motto: 'Experiment boldly. Turn ideas into working things.', focus: 'Projects & creativity', skills: [{id:'curiosity-core',name:'Curiosity Core',desc:'Unlock the Curious Maker title.',cost:1},{id:'prototype-mind',name:'Prototype Mind',desc:'Unlock a maker profile emblem.',cost:1,needs:'curiosity-core'},{id:'arcane-engineer',name:'Arcane Engineer',desc:'Unlock the Arcane Engineer title.',cost:1,needs:'prototype-mind'}] },
];
export default function ClassHall({ game, onChoose, onUnlock }: { game: Game; onChoose: (id: string) => void; onUnlock: (id: string) => void }) {
  const selected = CLASSES.find((item) => item.id === game.classId);
  const unlocked = game.skills ?? [];
  const points = game.skillPoints ?? 0;
  return (
    <>
      <PageHead title="The Hall of Classes" sub="Choose the path that reflects how you want to learn. Earn skill points as you level up and unlock your class mastery." />
      {!selected ? <section className="card">
        <div className="rounded-xl border border-gold/30 bg-gold/10 p-4"><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Your first decision</p><h3 className="mt-1 text-2xl font-bold">Choose your class</h3><p className="mt-1 text-sm text-mute">Your class shapes your identity and skill tree. This choice is permanent, so choose the path you want to grow into.</p></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CLASSES.map((item) => <article key={item.id} className="rounded-xl border border-line bg-night p-4"><span className="text-4xl">{item.icon}</span><h4 className="mt-2 text-xl font-bold">{item.name}</h4><p className="mt-1 text-sm text-gold">{item.focus}</p><p className="mt-2 text-sm text-mute">{item.motto}</p><button className="btn mt-4 w-full" onClick={() => onChoose(item.id)}>Choose {item.name}</button></article>)}
        </div>
      </section> : <>
        <section className="card"><div className="flex flex-wrap items-center gap-4"><div className="grid h-16 w-16 place-items-center rounded-2xl border border-gold/30 bg-gold/10 text-4xl">{selected.icon}</div><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Your class</p><h3 className="text-2xl font-extrabold">{selected.name}</h3><p className="text-sm text-mute">{selected.motto}</p></div><div className="rounded-xl border border-gold/30 bg-gold/10 px-4 py-2 text-center"><p className="text-xs text-mute">Skill points</p><p className="text-2xl font-extrabold text-gold">{points} ✦</p></div></div></section>
        <section className="card"><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Your progression path</p><h3 className="mt-1 text-2xl">Skill tree</h3><p className="mt-1 text-sm text-mute">One skill point is awarded each time you gain a level. Unlock skills in sequence.</p>
          <div className="mt-5 space-y-3">{selected.skills.map((skill,index) => {
            const has = unlocked.includes(skill.id);
            const ready = !skill.needs || unlocked.includes(skill.needs);
            const canBuy = !has && ready && points >= skill.cost;
            return <div key={skill.id} className="relative rounded-xl border border-line bg-night p-4"><div className="flex items-start gap-3"><div className={has?'grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gold bg-gold/15 text-xl':'grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-deep text-xl'}>{has?'✓':index+1}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className="font-bold">{skill.name}</h4>{has&&<span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">UNLOCKED</span>}</div><p className="mt-1 text-sm text-mute">{skill.desc}</p>{skill.needs&&!ready&&<p className="mt-2 text-xs text-mute">Requires: {selected.skills.find((x)=>x.id===skill.needs)?.name}</p>}</div><button disabled={!canBuy} className="btn-alt shrink-0 px-3 py-2 text-xs disabled:opacity-40" onClick={()=>onUnlock(skill.id)}>{has?'Unlocked':'Unlock · '+skill.cost+' ✦'}</button></div></div>;
          })}</div>
        </section>
      </>}
    </>
  );
}