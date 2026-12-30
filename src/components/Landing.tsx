import { useEffect, useState } from 'react';
import { diceUrl } from '../lib/avatars';
import Avatar from './Avatar';
import Logo from './Logo';
import MusicToggle from './MusicToggle';
import { GANDALF_PORTRAIT } from './Gandalf';

function useAcademyStats() {
  const [registered, setRegistered] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    fetch('/api/public-stats').then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (active && Number.isFinite(d.registeredStudents)) setRegistered(d.registeredStudents); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return registered;
}

const STEPS = [
  ['1', 'Upload your notes', 'A PDF, Word, PowerPoint, text file or pasted notes.'],
  ['2', 'Say where you’re stuck', 'Pick a language too: English, Pidgin, Yoruba, Igbo or Hausa.'],
  ['3', 'Learn, quiz, fight the boss', '3 lessons built from your notes, a quiz after each, then a boss exam.'],
];
const FEATURES = [
  ['XP and combos', 'Every right answer earns XP. Chain them for combo bonuses.'],
  ['Daily streaks', 'Study a little every day and keep the flame alive.'],
  ['Quests and badges', 'Three daily goals and seven badges to collect.'],
  ['Boss exams', 'Score 70% or more to defeat the boss.'],
  ['Your own notes', 'Courses are built only from what you upload, with a note on where each idea came from.'],
  ['Review that sticks', 'Weak topics come back later so you actually remember them.'],
];
const RANKS = ['Rookie', 'Appren.', 'Scholar', 'Strateg.', 'Master', 'Legend'];

const DEMO_QUESTIONS = [
  { prompt: 'Which part of a computer carries out instructions?', options: ['CPU', 'Monitor', 'Keyboard', 'Speaker'], answer: 0, explain: 'The CPU (Central Processing Unit) executes program instructions.' },
  { prompt: 'What does RAM mainly provide?', options: ['Permanent storage', 'Temporary working memory', 'Internet access', 'Power supply'], answer: 1, explain: 'RAM temporarily holds data and programs currently in use.' },
  { prompt: 'Which is an example of an input device?', options: ['Monitor', 'Printer', 'Keyboard', 'Projector'], answer: 2, explain: 'A keyboard sends data and commands into the computer.' },
];

function StudyDemo() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [complete, setComplete] = useState(false);
  const q = DEMO_QUESTIONS[index];
  const check = () => {
    if (choice === null || checked) return;
    setChecked(true);
    if (choice === q.answer) setScore((s) => s + 1);
  };
  const next = () => {
    if (index === DEMO_QUESTIONS.length - 1) { setComplete(true); return; }
    setIndex((i) => i + 1); setChoice(null); setChecked(false);
  };
  const restart = () => { setIndex(0); setChoice(null); setChecked(false); setScore(0); setComplete(false); };
  return (
    <section className="landing-demo landing-reveal my-10 grid items-center gap-5 md:grid-cols-[.8fr_1.2fr]">
      <div>
        <p className="mb-2 text-xs font-bold tracking-[3px] text-gold">TRY A MINI LESSON</p>
        <h2 className="text-4xl">Your first XP starts here.</h2>
        <p className="mt-3 text-mute">Take this short Computer Architecture sample. Choose an answer, check it and get instant feedback. This is a preview of the learning loop inside Questborne.</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
          <span className="chip">3 questions</span><span className="chip">Instant feedback</span><span className="chip">Sample only</span>
        </div>
      </div>
      <div className="card landing-quiz-card m-0">
        {complete ? (
          <div className="py-5 text-center">
            <div className="text-4xl">🏆</div><h3 className="mt-3 text-2xl">Sample quest complete!</h3>
            <p className="my-2 text-mute">You got {score} out of {DEMO_QUESTIONS.length} correct.</p>
            <div className="mx-auto my-4 h-2 max-w-xs overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-violet to-gold" style={{ width: `${(score / DEMO_QUESTIONS.length) * 100}%` }} /></div>
            <button className="btn" onClick={restart}>Try again</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 text-xs font-bold text-mute"><span>COMPUTER ARCHITECTURE · SAMPLE</span><span>{index + 1}/{DEMO_QUESTIONS.length}</span></div>
            <div className="my-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${((index + 1) / DEMO_QUESTIONS.length) * 100}%` }} /></div>
            <h3 className="my-5 text-xl">{q.prompt}</h3>
            <div className="grid gap-2">
              {q.options.map((option, i) => (
                <button key={option} disabled={checked} onClick={() => setChoice(i)} className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${choice === i ? 'border-gold bg-violet/25 text-white' : 'border-line bg-night/70 text-mute hover:border-violet'} ${checked && i === q.answer ? 'border-mint bg-mint/10 text-white' : ''} ${checked && choice === i && choice !== q.answer ? 'border-red-400 bg-red-400/10' : ''}`}>
                  <span className="mr-2 text-gold">{String.fromCharCode(65 + i)}.</span>{option}
                </button>
              ))}
            </div>
            {checked && <p className="my-3 rounded-lg border border-line bg-night p-3 text-sm text-mute">{choice === q.answer ? 'Correct! ' : 'Not quite. '}{q.explain}</p>}
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-mute">Score: {score}/{index + (checked ? 1 : 0)}</span>
              {!checked ? <button className="btn" disabled={choice === null} onClick={check}>Check answer</button> : <button className="btn" onClick={next}>{index === DEMO_QUESTIONS.length - 1 ? 'See result' : 'Next question'}</button>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}


type Props = { onSignUp: () => void; onSignIn: () => void; onReturnToAcademy?: () => void; music: { on: boolean; toggle: () => void } };

/** Public landing page shown before sign up or sign in. */
export default function Landing({ onSignUp, onSignIn, onReturnToAcademy, music }: Props) {
  const registeredStudents = useAcademyStats();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    document.body.classList.add('qb-landing-active');
    return () => document.body.classList.remove('qb-landing-active');
  }, []);
  const Buttons = ({ light = false }: { light?: boolean }) => (
    <div className="flex flex-wrap gap-3">
      <button className={light ? 'rounded-xl bg-white px-6 py-3 font-bold text-night' : 'btn'} onClick={onSignUp}>Sign up</button>
      <button className={light ? 'rounded-xl border-2 border-white px-6 py-3 font-bold text-white' : 'btn-alt'} onClick={onSignIn}>Sign in</button>
    </div>
  );
  return (
    <div className="landing-page mx-auto max-w-5xl px-5 pb-24 sm:pb-16">
      <nav className="landing-nav flex items-center justify-between gap-3 py-4" aria-label="Main">
        <a href="#top" className="flex min-w-0 items-center gap-2.5 font-display text-xl font-extrabold sm:text-2xl">
          <Logo />
          <span className="truncate leading-none">Questborne<small className="ml-2 hidden align-middle text-[10px] font-bold tracking-[.35em] text-gold sm:inline">ACADEMY</small></span>
        </a>
        <div id="landing-navigation" className={`landing-nav-links text-sm font-semibold text-mute ${mobileNavOpen ? 'is-open' : ''}`} onClick={() => setMobileNavOpen(false)}>
          <a href="#how-it-works">How it works</a><a href="#features">Features</a><a href="#faq">FAQ</a><a href="https://github.com/RGBcoolstone/Questborne/releases" target="_blank" rel="noreferrer">Desktop app</a>
        </div>
        <div className="landing-nav-actions flex shrink-0 items-center gap-2">
          <button type="button" className="landing-menu-toggle" aria-controls="landing-navigation" aria-expanded={mobileNavOpen} aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setMobileNavOpen(open => !open)}><span aria-hidden="true">{mobileNavOpen ? '✕' : '☰'}</span><span className="sr-only">{mobileNavOpen ? 'Close menu' : 'Menu'}</span></button>
          <MusicToggle on={music.on} onToggle={music.toggle} />
          <a href="https://github.com/RGBcoolstone/Questborne/releases" target="_blank" rel="noreferrer" className="landing-desktop-download hidden lg:inline-flex rounded-xl border border-gold/60 px-3 py-2 text-sm font-bold text-gold transition hover:bg-gold/10">Download desktop app</a>
          <button className="btn-alt px-3 py-2 text-sm" onClick={onSignIn}>Sign in</button>
          <button className="btn whitespace-nowrap px-3 py-2 text-sm" onClick={onSignUp}>Get started</button>
        </div>
      </nav>

      <section id="top" className="landing-hero grid items-center gap-9 py-8 md:grid-cols-[1.08fr_.92fr]">
        <div className="landing-hero-copy">
          <p className="landing-quest-kicker mb-3 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1.5 text-[10px] font-extrabold tracking-[.22em] text-gold"><span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_10px_#65e6b7]" /> YOUR PERSONAL AI-POWERED LEARNING QUEST</p>
          <h1 className="landing-quest-headline max-w-[12ch] text-4xl sm:text-6xl">Your notes. Your quest. <span className="bg-gradient-to-r from-violet via-cyan to-gold bg-clip-text text-transparent">Your next level.</span></h1>
          <p className="my-5 max-w-[48ch] text-lg leading-relaxed text-mute">Stop staring at pages and start mastering ideas. Turn your study materials into clear AI-guided lessons, practical quizzes and boss exams — then build momentum with XP, streaks and daily quests.</p>
          <Buttons />
          <a href="https://github.com/RGBcoolstone/Questborne/releases" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl border border-gold/60 bg-gold/5 px-5 py-3 text-sm font-bold text-gold transition hover:-translate-y-0.5 hover:bg-gold/10"><span aria-hidden="true">↓</span> Download the desktop app <span className="text-xs font-medium text-gold/70">Windows</span></a>
          <div className="landing-wizard-greeting" aria-label="A welcome message from Gandalf, your Questborne guide">
            <div className="landing-wizard-portrait"><img src={GANDALF_PORTRAIT} alt="Gandalf, the Academy's wizard guide" /></div>
            <div className="landing-wizard-speech">
              <span className="landing-wizard-name">GANDALF · ACADEMY GUIDE</span>
              <p>“Welcome, traveller. Bring your notes, and I shall help turn them into a quest worthy of your next level.”</p>
            </div>
            <span className="landing-wizard-spark" aria-hidden="true">✦</span>
          </div>
        </div>
        <div className="card" aria-hidden="true">
          <div className="flex items-center justify-between">
            <span className="chip bg-white/10"><Avatar value={diceUrl('adventurer', 'Amaka')} size={18} /> Amaka</span>
            <span className="chip border-violet bg-violet">LV 2 · Apprentice</span>
          </div>
          <div className="mb-1 mt-4 h-2.5 overflow-hidden rounded bg-line"><i className="block h-full w-[72%] bg-gradient-to-r from-violet to-gold" /></div>
          <p className="mb-3 text-sm text-mute">108 / 150 XP · 🔥 3-day streak</p>
          <div className="my-2 rounded-lg border-l-4 border-gold bg-night p-3 font-bold">✅ Finish 1 lesson</div>
          <div className="my-2 rounded-lg border-l-4 border-gold bg-night p-3"><b>🎯 Get 5 answers right</b><p className="text-sm text-mute">3 / 5</p></div>
          <div className="rounded-xl border-2 border-mint bg-mint/15 px-4 py-2.5">Lets programs talk to each other</div>
          <p className="mt-1.5 text-sm text-mute">Correct! Combo x3 · +14 XP</p>
        </div>
      </section>

      <section className="landing-proof landing-reveal my-3 grid grid-cols-1 gap-2 rounded-2xl border border-white/10 bg-white/[.035] p-3 text-center sm:grid-cols-3 sm:p-4">
        <div className="rounded-xl px-3 py-2"><p className="text-sm font-extrabold text-white">Your material</p><p className="text-xs text-mute">Start with your own notes</p></div>
        <div className="rounded-xl border-y border-white/10 px-3 py-2 sm:border-x sm:border-y-0"><p className="text-sm font-extrabold text-white">Your learning path</p><p className="text-xs text-mute">Lessons, quizzes and review</p></div>
        <div className="rounded-xl px-3 py-2"><p className="text-sm font-extrabold text-white">Your progress</p><p className="text-xs text-mute">XP, ranks and study streaks</p></div>
      </section>

      <section className="landing-community landing-reveal my-8 rounded-2xl border border-gold/35 p-5 sm:p-7">
        <div className="text-center"><p className="text-xs font-black tracking-[.24em] text-gold">OUR ACADEMY COMMUNITY</p><h2 className="mt-2 text-3xl">A growing guild of learners.</h2><p className="mt-2 text-sm text-mute">Real registrations from the Questborne Academy student community.</p></div>
        <div className="mx-auto mt-5 max-w-sm rounded-xl border border-white/10 bg-black/20 px-5 py-6 text-center"><strong className="block text-4xl font-black text-white sm:text-5xl">{registeredStudents === null ? '—' : registeredStudents.toLocaleString()}</strong><span className="mt-2 block text-xs font-bold uppercase tracking-[.18em] text-gold">Registered students</span><span className="mt-2 block text-xs text-mute">{registeredStudents === null ? 'Live community count loading' : 'Learners registered with Questborne'}</span></div>
      </section>

      <section className="landing-section landing-reveal py-8">
        <h2 className="text-4xl">How it works</h2>
        <p className="text-mute">Three steps from a pile of notes to a boss fight.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="card m-0">
              <div className="mb-2 grid h-9 w-9 place-items-center rounded-full bg-violet font-extrabold text-white">{n}</div>
              <h3 className="text-xl">{t}</h3>
              <p className="text-sm text-mute">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <StudyDemo />

      <section className="landing-reveal py-8">
        <h2 className="text-4xl">Built like a game</h2>
        <p className="text-mute">Studying gets a next step, so you come back tomorrow.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {FEATURES.map(([t, d]) => (
            <div key={t} className="card m-0">
              <h3 className="text-xl">{t}</h3>
              <p className="text-sm text-mute">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section landing-reveal grid gap-4 py-4 md:grid-cols-2">
        <div className="card m-0">
          <h3 className="text-xl">Climb the ranks</h3>
          <p className="text-sm text-mute">A new level every 150 XP.</p>
          <div className="mt-3 flex h-32 items-end gap-2">
            {RANKS.map((r, i) => (
              <div key={r} className="flex min-w-0 flex-1 flex-col justify-end gap-1 text-center text-xs font-bold">
                <i className={`block rounded-t-md ${i === RANKS.length - 1 ? 'bg-gold' : 'bg-violet'}`} style={{ height: 22 + i * 16 }} />
                <span className="hidden sm:block">{r}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 flex justify-between text-xs font-semibold text-mute sm:hidden"><span>Rookie</span><span>Legend</span></p>
        </div>
        <div className="card m-0">
          <h3 className="text-xl">Learn in your language</h3>
          <p className="text-sm text-mute">Explanations in English, Nigerian Pidgin, Yoruba, Igbo or Hausa, with everyday analogies.</p>
          <p className="mt-3 rounded-lg border-l-4 border-gold bg-night p-4 font-bold">“An API is like a waiter at a buka: you order, and the food comes back to you.”</p>
        </div>
      </section>


      <section id="faq" className="landing-faq landing-reveal my-10 py-5">
        <h2 className="text-3xl">Questions before your first quest?</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <details className="card m-0"><summary className="cursor-pointer font-bold">Is Questborne actually for studying?</summary><p className="mt-3 text-sm text-mute">Yes. You learn from your own study material through structured lessons, practice questions, explanations and exams. Game mechanics make progress more motivating.</p></details>
          <details className="card m-0"><summary className="cursor-pointer font-bold">Do I need to be a gamer?</summary><p className="mt-3 text-sm text-mute">No. XP, ranks and quests are simply ways to track learning. You can focus on the academic content.</p></details>
          <details className="card m-0"><summary className="cursor-pointer font-bold">Can I use my own notes?</summary><p className="mt-3 text-sm text-mute">Yes. Questborne is designed around material you provide, so your course can follow the topics you need to study.</p></details>
          <details className="card m-0"><summary className="cursor-pointer font-bold">Which languages are supported?</summary><p className="mt-3 text-sm text-mute">The learning experience includes English, Nigerian Pidgin, Yoruba, Igbo and Hausa options.</p></details>
        </div>
      </section>

      <section className="landing-cta landing-reveal my-10 rounded-3xl border border-gold bg-gradient-to-b from-[#5b3fd4] to-[#3f2a94] px-6 py-9 text-center text-white outline outline-1 -outline-offset-8 outline-gold/35">
        <h2 className="text-4xl">Begin your quest</h2>
        <p className="mb-5 mt-1 text-white/80">Pick an avatar, choose a name and start your first course.</p>
        <div className="flex justify-center"><Buttons light /></div>
      </section>
      <footer className="landing-footer mt-12 border-t border-white/10 pb-5 pt-6 text-center">
        <div className="mb-2 flex items-center justify-center gap-2 text-sm font-extrabold tracking-wide text-white/80"><Logo /><span>Questborne Academy</span></div>
        <p className="text-xs text-mute">Learn with purpose. Level up with every lesson.</p>
        <a href="https://github.com/RGBcoolstone/Questborne/releases" target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs font-bold text-gold hover:underline">Download Questborne Desktop ↗</a>
        <p className="mt-4 text-[11px] font-semibold tracking-[.08em] text-gold/75">A CoolStone Innovates project</p>
        <p className="mt-1 text-[10px] text-mute/60">© {new Date().getFullYear()} CoolStone Innovates. All rights reserved.</p>
      </footer>
      {onReturnToAcademy ? <div className="landing-mobile-dock sm:hidden"><button className="landing-dock-signup" onClick={onReturnToAcademy}>↩ Return to Academy</button></div> : <div className="landing-mobile-dock sm:hidden"><button className="landing-dock-signin" onClick={onSignIn}>Sign in</button><button className="landing-dock-signup" onClick={onSignUp}>Begin quest ✦</button></div>}
      {onReturnToAcademy && <div className="fixed bottom-5 right-5 z-[80] hidden sm:block"><button type="button" onClick={onReturnToAcademy} className="rounded-xl border-2 border-gold bg-deep px-5 py-3 font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-violet">↩ Return to Academy</button></div>}
    </div>
  );
}
