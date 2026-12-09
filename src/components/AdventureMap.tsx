import { useState } from 'react';
import { QUESTS, questsFor } from '../lib/game';
import type { Course, Game, Progress } from '../types';
import type { Tab } from '../lib/unlock';

type Region = { id: string; icon: string; name: string; detail: string; x: number; y: number; open: boolean; done: boolean; description: string; destination: Tab; action: string };

export default function AdventureMap({ game, course, prog, onNavigate }: { game: Game; course: Course | null; prog: Progress; onNavigate: (tab: Tab) => void }) {
  const daily = questsFor(game);
  const completed = course
    ? [...new Set((prog.completedLessons?.[course.title] ?? []).filter((index) => index >= 0 && index < course.lessons.length))].length
    : 0;
  const total = course?.lessons.length ?? 0;
  const allLessonsDone = total > 0 && completed >= total;
  const regions: Region[] = [
    { id: 'gate', icon: '🏰', name: 'Academy Gate', detail: 'Your journey begins', x: 12, y: 72, open: true, done: true, description: 'Return to the Academy entrance to create a new course, upload your notes, and choose your next learning campaign.', destination: 'setup', action: 'Enter the Academy' },
    { id: 'forest', icon: '🌲', name: 'Knowledge Forest', detail: course ? course.title : 'Create a course to enter', x: 31, y: 39, open: !!course, done: !!course, description: course ? 'Your active course lives here. Continue exploring its lessons and build your knowledge one mission at a time.' : 'The forest is waiting. Create your first course from notes to reveal this region.', destination: 'setup', action: course ? 'Open learning' : 'Create a course' },
    { id: 'hall', icon: '📚', name: 'Study Hall', detail: course ? `${completed}/${total} lessons mastered` : 'Complete lessons to unlock', x: 51, y: 67, open: !!course && completed > 0, done: !!course && completed > 0, description: course ? `You have completed ${completed} of ${total} lessons in ${course.title}. Review your progress and identify what to master next.` : 'Study Hall opens when you begin a course and complete your first lesson.', destination: 'dashboard', action: 'View progress' },
    { id: 'training', icon: '⚔️', name: 'Training Grounds', detail: 'Face the trials', x: 70, y: 35, open: !!course && allLessonsDone, done: !!prog.boss, description: allLessonsDone ? 'Your lessons are complete. Sharpen your skills with timed challenges before facing the final guardian.' : 'Finish every lesson in your active campaign to unlock the training trials.', destination: 'training', action: 'Enter Training Grounds' },
    { id: 'citadel', icon: '👑', name: 'Boss Citadel', detail: prog.boss ? 'The guardian is defeated' : 'Prove your mastery', x: 88, y: 67, open: !!course && allLessonsDone, done: !!prog.boss, description: prog.boss ? 'The guardian has fallen. Your campaign victory is recorded. Start another course to conquer a new realm.' : 'The final guardian awaits. Complete every lesson, then take on the boss exam to prove your mastery.', destination: 'dashboard', action: 'View campaign' },
  ];
  const [selectedId, setSelectedId] = useState('gate');
  const [zoom, setZoom] = useState(1);
  const selected = regions.find((r) => r.id === selectedId) ?? regions[0];
  const finished = QUESTS.filter((quest) => daily.done.includes(quest.k)).length;

  return (
    <div className="mt-5 space-y-5">
      <section className="overflow-hidden rounded-2xl border border-gold/20 bg-[#10131b] shadow-2xl">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.28em] text-amber-300">World atlas · Realm I</p>
            <h3 className="mt-1 font-display text-2xl text-white sm:text-3xl">The Academy Realms</h3>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">Select a landmark to inspect it, reveal its mission, and travel there.</p>
          </div>
          <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-xs font-bold text-amber-200">{regions.filter((r) => r.done).length}/{regions.length} landmarks cleared</span>
        </div>

        <div data-tour="adventure-map" className="relative isolate min-h-[430px] overflow-hidden bg-[#182b2b] sm:min-h-[540px]" aria-label="Interactive illustrated fantasy world map">
          <div className="absolute inset-0 origin-center transition-transform duration-300" style={{ transform: `scale(${zoom})` }}>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">
              <defs>
                <linearGradient id="atlas-ground" x2="0" y2="1"><stop stopColor="#29443b"/><stop offset="1" stopColor="#172d2c"/></linearGradient>
                <linearGradient id="atlas-water" x2="1" y2="1"><stop stopColor="#235b69"/><stop offset="1" stopColor="#163c51"/></linearGradient>
                <pattern id="atlas-grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#d6c69a" strokeOpacity=".055" strokeWidth="1"/></pattern>
                <filter id="atlas-glow"><feGaussianBlur stdDeviation="9"/></filter>
              </defs>
              <rect width="1000" height="600" fill="url(#atlas-ground)"/><rect width="1000" height="600" fill="url(#atlas-grid)"/>
              <path d="M0 0H280L230 95 300 155 205 220 255 315 160 390 210 485 125 600H0Z" fill="#344d3b"/>
              <path d="M690 0H1000V600H835L785 510 860 420 790 330 875 235 805 145Z" fill="#344c3b"/>
              <path d="M0 450Q140 390 245 455T455 490Q570 510 660 440T1000 455V600H0Z" fill="#203c32"/>
              <path d="M350 0Q430 90 390 170T450 300Q510 390 450 600H620Q680 500 615 390T620 190Q650 90 590 0Z" fill="url(#atlas-water)" opacity=".9"/>
              <path d="M0 120Q115 65 205 130T365 150M650 80Q765 20 880 105T1000 95M0 540Q130 485 240 540M730 560Q840 495 1000 545" fill="none" stroke="#8aa58a" strokeOpacity=".28" strokeWidth="3"/>
              <g fill="#56734d" stroke="#9caf78" strokeOpacity=".3" strokeWidth="2"><path d="M45 55l30-40 30 40-30 55zM130 80l25-36 28 36-28 48zM790 55l34-46 35 46-35 60zM900 150l27-40 30 40-30 55zM80 360l32-44 34 44-34 60zM850 390l30-42 32 42-32 56z"/><path d="M330 420l20-32 22 32-22 38zM675 495l24-35 26 35-26 44z"/></g>
              <g fill="#a7b77b" opacity=".55"><circle cx="80" cy="180" r="4"/><circle cx="160" cy="260" r="3"/><circle cx="760" cy="220" r="4"/><circle cx="910" cy="300" r="3"/><circle cx="300" cy="520" r="3"/><circle cx="720" cy="100" r="3"/></g>
              <path d="M120 432C170 390 205 360 310 365S420 445 505 395 600 275 700 285 795 385 885 400" fill="none" stroke="#382c20" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" opacity=".7"/>
              <path d="M120 432C170 390 205 360 310 365S420 445 505 395 600 275 700 285 795 385 885 400" fill="none" stroke="#c5a875" strokeWidth="23" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M120 432C170 390 205 360 310 365S420 445 505 395 600 275 700 285 795 385 885 400" fill="none" stroke="#e4d1a5" strokeWidth="2" strokeDasharray="3 15" strokeLinecap="round"/>
              <g fill="#d6c18d" opacity=".8" fontSize="13" fontFamily="serif" letterSpacing="4"><text x="40" y="30">THE WESTERN MARCHES</text><text x="700" y="575">EASTERN HIGHLANDS</text></g>
              <g fill="#d9c99b" opacity=".5"><path d="M520 45l-12 32 12-8 12 8z"/><text x="520" y="96" textAnchor="middle" fontSize="12">N</text></g>
              <circle cx="505" cy="395" r="52" fill="#d8a84e" opacity=".12" filter="url(#atlas-glow)"/>
            </svg>
            {regions.map((region) => (
              <button key={region.id} type="button" aria-pressed={selectedId === region.id} aria-label={`Select ${region.name}`} onClick={() => setSelectedId(region.id)} className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center outline-none focus-visible:ring-4 focus-visible:ring-amber-300/80 rounded-xl" style={{ left: `${region.x}%`, top: `${region.y}%` }}>
                <span className={`relative mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-2xl shadow-xl transition-all duration-200 sm:h-16 sm:w-16 sm:text-3xl ${selectedId === region.id ? 'scale-110 ring-4 ring-amber-300/40' : 'hover:scale-105'} ${region.done ? 'border-amber-300 bg-[#49391f] shadow-amber-400/20' : region.open ? 'border-violet-300 bg-[#30294a] shadow-violet-400/20' : 'border-slate-500/70 bg-slate-900/90'}`}>
                  {region.open ? region.icon : '🔒'}
                  {region.done && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-amber-200 bg-amber-400 text-[10px] text-black">✓</span>}
                </span>
                <span className="mt-1.5 block w-24 rounded-lg border border-black/30 bg-[#10151c]/90 px-1.5 py-1 shadow-lg sm:w-32 sm:px-2">
                  <span className="block text-[10px] font-black leading-tight text-white sm:text-xs">{region.name}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[8px] leading-tight text-slate-300 sm:text-[10px]">{region.detail}</span>
                  <span className={`mt-1 block text-[8px] font-black tracking-wider sm:text-[9px] ${region.done ? 'text-amber-300' : region.open ? 'text-violet-300' : 'text-slate-500'}`}>{region.done ? 'CLEARED' : region.open ? 'DISCOVERED' : 'UNEXPLORED'}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/45 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-amber-100/80 backdrop-blur sm:bottom-5 sm:left-5 sm:text-[10px]">✦ Questborne · Explorer's chart</div>
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-white/10 bg-black/55 p-1 backdrop-blur">
            <button type="button" onClick={() => setZoom((z) => Math.max(.9, +(z - .1).toFixed(1)))} className="h-7 w-7 rounded-full text-white hover:bg-white/15" aria-label="Zoom out">−</button>
            <span className="min-w-10 text-center text-[9px] font-bold text-white">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.3, +(z + .1).toFixed(1)))} className="h-7 w-7 rounded-full text-white hover:bg-white/15" aria-label="Zoom in">+</button>
            <button type="button" onClick={() => { setZoom(1); setSelectedId('gate'); }} className="rounded-full px-2 py-1 text-[9px] font-bold text-amber-200 hover:bg-white/15">Reset</button>
          </div>
          <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[9px] font-bold tracking-wider text-white/80 backdrop-blur sm:left-5 sm:top-5">MAP 01 / 05</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/20 px-4 py-3 text-[10px] text-slate-400 sm:px-6"><span>✦ Gold = cleared · Violet = accessible · Grey = sealed</span><span>Tap a landmark to explore it.</span></div>
      </section>

      <section className="rounded-2xl border border-amber-300/25 bg-gradient-to-br from-[#211d27] to-[#11151b] p-4 shadow-xl sm:p-5" aria-live="polite">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-2xl">{selected.open ? selected.icon : '🔒'}</span><div><p className="text-[9px] font-black uppercase tracking-[.24em] text-amber-300">Selected landmark</p><h4 className="text-xl font-black text-white">{selected.name}</h4></div></div>
          <span className={`rounded-full border px-3 py-1 text-[9px] font-black tracking-wider ${selected.done ? 'border-amber-300/30 bg-amber-300/10 text-amber-200' : selected.open ? 'border-violet-300/30 bg-violet-300/10 text-violet-200' : 'border-slate-500/30 bg-slate-500/10 text-slate-300'}`}>{selected.done ? 'CLEARED' : selected.open ? 'AVAILABLE' : 'SEALED'}</span>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{selected.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onNavigate(selected.destination)} disabled={!selected.open && selected.id !== 'gate'} className="rounded-xl border border-amber-300/40 bg-amber-300 px-4 py-2.5 text-xs font-black text-[#17130d] transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-40">{selected.open || selected.id === 'gate' ? selected.action : 'Complete earlier missions to unlock'}</button>
          <button type="button" onClick={() => setSelectedId('gate')} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/5">Back to starting point</button>
        </div>
      </section>

      {course && <section className="rounded-2xl border border-violet-300/20 bg-violet-400/5 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[.24em] text-violet-200">Active campaign</p><h4 className="mt-1 text-lg font-bold">{course.title}</h4></div><span className="text-lg font-black text-amber-300">{total ? Math.round(completed / total * 100) : 0}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><i className="block h-full rounded-full bg-gradient-to-r from-violet-400 to-amber-300" style={{ width: `${total ? completed / total * 100 : 0}%` }} /></div><p className="mt-2 text-xs text-slate-400">{completed} lessons completed · {Math.max(0, total - completed)} remaining before the boss trial</p></section>}

      <section className="card">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-gold">Mission control</p><h3 className="mt-1 text-2xl">Daily quest board</h3><p className="mt-1 text-sm text-mute">Small wins today. Stronger scholar tomorrow.</p></div><span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-xs font-bold text-gold">{finished}/{QUESTS.length} completed</span></div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">{QUESTS.map((quest) => { const value = Math.min(daily[quest.k], quest.n); const done = daily.done.includes(quest.k); const pct = Math.round(value / quest.n * 100); return <div key={quest.k} className="rounded-xl border border-line bg-night/70 p-3"><div className="flex items-start justify-between gap-2"><span className="text-xl" aria-hidden="true">{done ? '🏆' : quest.k === 'l' ? '📖' : quest.k === 'c' ? '🎯' : '⚔️'}</span><span className="text-xs font-bold text-gold">{done ? 'CLAIMED' : `+${quest.xp} XP`}</span></div><p className="mt-2 text-sm font-bold">{quest.title}</p><div className="mt-3 flex items-center justify-between text-xs text-mute"><span>{value}/{quest.n} progress</span><span>{pct}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold" style={{ width: `${pct}%` }} /></div></div>; })}</div>
        <p className="mt-3 text-xs text-mute">Quest progress resets daily. XP rewards are granted automatically when each mission is completed.</p>
      </section>
    </div>
  );
}
