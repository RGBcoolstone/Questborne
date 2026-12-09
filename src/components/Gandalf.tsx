import { useEffect, useRef, useState } from 'react';
import { askTutor, type TutorReply } from '../lib/api';
import type { Course } from '../types';
import type { Tab } from '../lib/unlock';

type Props = {
  course: Course | null;
  notes: string;
  lang: string;
  view: string;
  playerName: string;
  onNavigate: (tab: Tab) => void;
  onStartTour: () => void;
};

type Line = { role: 'wizard' | 'you'; text: string };

const GUIDE: Record<string, { title: string; text: string; actions: { label: string; tab: Tab }[] }> = {
  setup: { title: 'Your adventure begins here', text: 'Bring your notes or choose a subject. I can turn your material into a guided course, then walk with you through every lesson.', actions: [{ label: 'Create a course', tab: 'setup' }, { label: 'See your progress', tab: 'dashboard' }] },
  dashboard: { title: 'Your academy at a glance', text: 'Your dashboard tracks your learning progress, XP, achievements and exam history. Consistency beats cramming, young scholar.', actions: [{ label: 'Open quests', tab: 'quests' }, { label: 'Explore the map', tab: 'adventure' }] },
  adventure: { title: 'Choose your next destination', text: 'The map is your learning world. Explore regions, follow your course path and take on challenges as you grow.', actions: [{ label: 'View quests', tab: 'quests' }, { label: 'Enter training', tab: 'training' }] },
  lesson: { title: 'Study one idea at a time', text: 'Read the explanation, inspect the example, then attempt the lesson questions. Ask me to simplify anything that feels unclear.', actions: [{ label: 'Ask me a question', tab: 'tutor' }, { label: 'Review later', tab: 'review' }] },
  exam: { title: 'Prepare before the boss fight', text: 'Read each question carefully. Aim to understand why an answer is right, not just memorise it. You need 70% to defeat the boss.', actions: [{ label: 'Study with me', tab: 'tutor' }, { label: 'Training Grounds', tab: 'training' }] },
  quests: { title: 'Small missions, real progress', text: 'Daily and weekly quests reward meaningful study actions. Complete lessons, answer questions and challenge yourself consistently.', actions: [{ label: 'Adventure map', tab: 'adventure' }, { label: 'Back to learning', tab: 'setup' }] },
  tutor: { title: 'The study chamber', text: 'Ask me to explain a concept, make a worked example, quiz you, or identify gaps in your understanding. I use your active course as context.', actions: [{ label: 'Continue learning', tab: 'setup' }, { label: 'Review weak topics', tab: 'review' }] },
  training: { title: 'Sharpen your skills', text: 'Training challenges use questions from your active course. Clear a tier to earn XP and Academy coins; rewards are limited daily.', actions: [{ label: 'Ask for a revision', tab: 'tutor' }, { label: 'Open course', tab: 'setup' }] },
};

const FALLBACK = { title: 'Welcome to Questborne', text: 'I am Gandalf, your academy guide and study companion. I can show you around, explain how features work, and help you understand your course material.', actions: [{ label: 'Start learning', tab: 'setup' as Tab }, { label: 'Explore the map', tab: 'adventure' as Tab }] };

export default function Gandalf({ course, notes, lang, view, playerName, onNavigate, onStartTour }: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'guide' | 'study'>('guide');
  const [messages, setMessages] = useState<Line[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [followUp, setFollowUp] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const guide = GUIDE[view] ?? FALLBACK;

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  const ask = async (value = question) => {
    const prompt = value.trim();
    if (!prompt || busy) return;
    setQuestion('');
    setError('');
    setFollowUp('');
    setMessages(current => [...current, { role: 'you', text: prompt }]);
    setBusy(true);
    try {
      const reply: TutorReply = await askTutor({
        title: course?.title ?? 'General study',
        notes: notes || (course ? course.lessons.map(lesson => `${lesson.title}\n${lesson.explain}\nExample: ${lesson.example}`).join('\n\n') : ''),
        question: prompt,
        lang,
      });
      setMessages(current => [...current, { role: 'wizard', text: reply.answer }]);
      setFollowUp(reply.followUp || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'I could not reach the study archives. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gandalf-root">
      {open && (
        <section className="gandalf-panel" role="dialog" aria-label="Gandalf academy guide">
          <div className="gandalf-heading">
            <div className="gandalf-avatar" aria-hidden="true"><span>✧</span><b>G</b></div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-extrabold text-white">Gandalf</p>
              <p className="text-[11px] text-violet-100/75">Your academy guide · Study companion</p>
            </div>
            <button className="gandalf-close" onClick={() => setOpen(false)} aria-label="Close Gandalf">×</button>
          </div>
          <div className="gandalf-tabs">
            <button className={mode === 'guide' ? 'active' : ''} onClick={() => setMode('guide')}>Guide me</button>
            <button className={mode === 'study' ? 'active' : ''} onClick={() => setMode('study')}>Study with me</button>
          </div>
          {mode === 'guide' ? (
            <div className="gandalf-body">
              <p className="text-xs font-bold uppercase tracking-[.16em] text-gold">A word from the wizard</p>
              <h3 className="mt-2 font-display text-xl font-bold text-white">{guide.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/75">{playerName ? `${playerName}, ` : ''}{guide.text}</p>
              <div className="mt-4 grid gap-2">
                {guide.actions.map(action => <button key={action.label} className="gandalf-action" onClick={() => { onNavigate(action.tab); setOpen(false); }}>{action.label}<span>↗</span></button>)}
                <button className="gandalf-action secondary" onClick={() => { setOpen(false); onStartTour(); }}>Take the academy tour <span>✦</span></button>
              </div>
              <p className="mt-4 text-[10px] text-white/40">Guidance changes as you explore the academy.</p>
            </div>
          ) : (
            <div className="gandalf-body">
              <div className="mb-3 rounded-xl border border-violet-300/20 bg-violet-400/10 p-3">
                <p className="font-semibold text-white">The study chamber</p>
                <p className="mt-1 text-xs leading-5 text-white/65">{course ? `Studying: ${course.title}` : 'General study mode — create a course to give me your notes.'} Ask for a clear explanation, examples, revision questions or feedback.</p>
              </div>
              <div className="gandalf-messages" aria-live="polite">
                {messages.length === 0 && <div className="rounded-xl bg-white/5 p-3 text-sm text-white/70">Well met, scholar. What shall we unravel today?</div>}
                {messages.map((line, index) => <div key={index} className={line.role === 'you' ? 'gandalf-user-line' : 'gandalf-answer-line'}><b>{line.role === 'you' ? 'You' : 'Gandalf'}</b><p>{line.text}</p></div>)}
                {busy && <p className="text-xs text-violet-100/70" role="status">Gandalf is consulting the archives…</p>}
                <div ref={bottom} />
              </div>
              {error && <p role="alert" className="mt-2 text-xs text-rose-300">{error}</p>}
              {followUp && !busy && <button className="mt-2 text-left text-xs text-violet-200 underline" onClick={() => void ask(followUp)}>Continue: {followUp}</button>}
              <div className="mt-3 flex gap-2">
                <input className="gandalf-input" value={question} maxLength={1200} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void ask(); }} placeholder="Ask your wizard…" aria-label="Ask Gandalf a study question" />
                <button className="gandalf-send" disabled={busy || question.trim().length < 3} onClick={() => void ask()} aria-label="Send question">➤</button>
              </div>
              <p className="mt-2 text-[10px] text-white/40">AI guidance can make mistakes. Verify important facts with your notes.</p>
            </div>
          )}
        </section>
      )}
      {!open && <div className="gandalf-nudge" aria-hidden="true">Need a hand, scholar?</div>}
      <button className={`gandalf-orb ${open ? 'is-open' : ''}`} onClick={() => setOpen(value => !value)} aria-label={open ? 'Close Gandalf guide' : 'Open Gandalf guide'} aria-expanded={open}>
        <span className="gandalf-orb-stars">✦</span><span className="gandalf-orb-letter">G</span><span className="gandalf-orb-glow" />
      </button>
    </div>
  );
}
