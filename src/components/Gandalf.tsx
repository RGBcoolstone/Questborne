import { useEffect, useRef, useState } from 'react';
import { analyseLearningProgress, askTutor, type LearningInsights, type TutorReply } from '../lib/api';
import type { Course, Review } from '../types';
import type { Tab } from '../lib/unlock';

type Props = {
  course: Course | null;
  notes: string;
  lang: string;
  view: string;
  playerName: string;
  reviewItems: Review[];
  onNavigate: (tab: Tab) => void;
  onStartTopic: (topic: string) => void;
  onStartTour: () => void;
};

type Line = { role: 'wizard' | 'you'; text: string };
type TutorMode = 'chat' | 'explain' | 'example' | 'quiz' | 'summary';

export const GANDALF_PORTRAIT = 'data:image/jpeg;base64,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';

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

export default function Gandalf({ course, notes, lang, view, playerName, reviewItems, onNavigate, onStartTopic, onStartTour }: Props) {
  const [open, setOpen] = useState(false);
  const [mivaContext, setMivaContext] = useState<{ summary?: { cgpa?: number | string | null; gpa?: number | string | null; level?: string; programme?: string }; semester?: string; courses?: { code: string; name: string }[]; moodleCourses?: string[] } | null>(null);
  const [mode, setMode] = useState<'guide' | 'study'>('guide');
  const [messages, setMessages] = useState<Line[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [insights, setInsights] = useState<LearningInsights | null>(null);
  const [insightBusy, setInsightBusy] = useState(false);
  const [insightError, setInsightError] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(() => window.localStorage.getItem('qb_gandalf_auto_speak') === 'true');
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(() => Number(window.localStorage.getItem('qb_gandalf_voice_volume') ?? 85));
  const bottom = useRef<HTMLDivElement>(null);
  const guide = GUIDE[view] ?? FALLBACK;

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const update = () => setSpeaking(window.speechSynthesis.speaking);
    window.speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, []);

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !text.trim() || muted) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(voice => /en-GB/i.test(voice.lang)) ?? voices.find(voice => /^en/i.test(voice.lang));
    if (englishVoice) utterance.voice = englishVoice;
    utterance.lang = englishVoice?.lang ?? 'en-GB';
    utterance.rate = 0.88;
    utterance.pitch = 0.82;
    utterance.volume = Math.max(0, Math.min(1, voiceVolume / 100));
    utterance.onstart = () => { setSpeaking(true); setPaused(false); };
    utterance.onend = () => { setSpeaking(false); setPaused(false); };
    utterance.onerror = () => { setSpeaking(false); setPaused(false); };
    window.speechSynthesis.speak(utterance);
  };

  const toggleAutoSpeak = () => {
    setAutoSpeak(current => {
      const next = !current;
      window.localStorage.setItem('qb_gandalf_auto_speak', String(next));
      return next;
    });
  };

  useEffect(() => {
    if (!autoSpeak || !open) return;
    const latest = messages[messages.length - 1];
    if (mode === 'study' && latest?.role === 'wizard') speak(latest.text);
    else if (mode === 'guide') speak(`${guide.title}. ${playerName ? playerName + ', ' : ''}${guide.text}`);
  }, [autoSpeak, open, mode, view, messages.length]);

  const analyseProgress = async () => {
    if (insightBusy) return;
    setInsightBusy(true);
    setInsightError('');
    try {
      const result = await analyseLearningProgress();
      setInsights(result);
    } catch (e) {
      setInsightError(e instanceof Error ? e.message : 'Gandalf could not analyse your progress.');
    } finally {
      setInsightBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/mivax', { credentials: 'same-origin', cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(result => {
      if (!active || !result?.connected) return;
      setMivaContext({ summary: result.academic?.summary, semester: result.academic?.currentSemester, courses: result.academic?.currentCourses?.slice(0, 12) ?? [], moodleCourses: result.moodle?.courses?.slice(0, 12).map((item: { title: string }) => item.title) ?? [] });
    }).catch(() => { /* MivaX is optional; Gandalf remains usable without it. */ });
    return () => { active = false; };
  }, []);

  const ask = async (value = question, mode: TutorMode = 'chat') => {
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
        mode,
        history: messages.slice(-8).map(line => ({ role: line.role === 'you' ? 'user' as const : 'assistant' as const, text: line.text })),
        lang,
        learningContext: insights ? { accuracy: insights.overallPercent, trend: insights.trend, weakTopics: insights.weakTopics.map(item => item.topic), strengths: insights.strengths } : undefined,
        mivaContext: mivaContext ? { programme: mivaContext.summary?.programme, level: mivaContext.summary?.level, cgpa: mivaContext.summary?.cgpa, currentGpa: mivaContext.summary?.gpa, semester: mivaContext.semester, courses: mivaContext.courses?.map(item => ({ code: item.code, name: item.name })), moodleCourses: mivaContext.moodleCourses } : undefined,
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
            <div className="gandalf-avatar" aria-hidden="true"><img src={GANDALF_PORTRAIT} alt="" /></div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-extrabold text-white">Gandalf</p>
              <p className="text-[11px] text-violet-100/75">Your academy guide · Study companion</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button className="gandalf-close" onClick={() => { stopSpeaking(); setOpen(false); }} aria-label="Close Gandalf">×</button>
              <button className="gandalf-close" onClick={() => { stopSpeaking(); setOpen(false); }} aria-label="Close Gandalf">×</button>
            </div>
          </div>
          <div className="gandalf-tabs">
            <button className={mode === 'guide' ? 'active' : ''} onClick={() => setMode('guide')}>Guide me</button>
            <button className={mode === 'study' ? 'active' : ''} onClick={() => setMode('study')}>Study with me</button>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
            <button type="button" className="rounded-lg border border-white/15 px-2 py-1.5 text-[10px] text-white/75 hover:bg-white/10" onClick={toggleAutoSpeak} aria-pressed={autoSpeak}>{autoSpeak ? 'Auto voice on' : 'Auto voice off'}</button>
            <button type="button" className="rounded-lg border border-amber-200/25 px-2 py-1.5 text-[10px] text-amber-100 hover:bg-amber-200/10" onClick={() => speak(mode === 'guide' ? `${guide.title}. ${playerName ? playerName + ', ' : ''}${guide.text}` : [...messages].reverse().find(line => line.role === 'wizard')?.text ?? 'Well met, scholar. What shall we unravel today?')}>Replay voice</button>
            <button type="button" disabled={!speaking && !paused} className="rounded-lg border border-white/15 px-2 py-1.5 text-[10px] text-white/75 disabled:opacity-35" onClick={() => { if (!('speechSynthesis' in window)) return; if (paused) { window.speechSynthesis.resume(); setPaused(false); } else { window.speechSynthesis.pause(); setPaused(true); } }}>{paused ? 'Resume' : 'Pause'}</button>
            <button type="button" disabled={!speaking && !paused} className="rounded-lg border border-white/15 px-2 py-1.5 text-[10px] text-white/75 disabled:opacity-35" onClick={stopSpeaking}>Stop</button>
            <button type="button" className="rounded-lg border border-white/15 px-2 py-1.5 text-[10px] text-white/75" onClick={() => { setMuted(value => { const next = !value; if (next) stopSpeaking(); return next; }); }}>{muted ? 'Unmute' : 'Mute'}</button>
            <label className="ml-auto flex items-center gap-2 text-[10px] text-white/55">Volume <input aria-label="Gandalf voice volume" type="range" min="0" max="100" value={voiceVolume} className="w-16 accent-amber-300" onChange={event => { const value = Number(event.target.value); setVoiceVolume(value); window.localStorage.setItem('qb_gandalf_voice_volume', String(value)); }} /></label>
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
              <div className="gandalf-quick-actions" aria-label="Quick study actions">
                <button type="button" className="gandalf-quick-action" disabled={busy} onClick={() => void ask('Explain the most important concept in my current study material in very simple terms.', 'explain')}>
                  <span aria-hidden="true">✧</span> Explain simply
                </button>
                <button type="button" className="gandalf-quick-action" disabled={busy} onClick={() => void ask('Show me a practical worked example from my current study material.', 'example')}>
                  <span aria-hidden="true">◇</span> Give an example
                </button>
                <button type="button" className="gandalf-quick-action" disabled={busy} onClick={() => void ask('Start a quiz on my current study material.', 'quiz')}>
                  <span aria-hidden="true">⚔</span> Quiz me
                </button>
                <button type="button" className="gandalf-quick-action" disabled={busy} onClick={() => void ask('Create concise revision notes from my current study material.', 'summary')}>
                  <span aria-hidden="true">▤</span> Summarise
                </button>
                <button type="button" className="gandalf-quick-action" disabled={busy} onClick={() => {
                  const topics = insights?.weakTopics.map(item => item.topic) ?? [];
                  const target = topics.length ? topics.join(', ') : 'the most important concepts in my current course';
                  void ask(`Give me an adaptive practice question focused on ${target}. Ask one question at a time, wait for my answer, then explain any mistake and adjust the next question's difficulty.`, 'quiz');
                }}>
                  <span aria-hidden="true">✦</span> Adaptive practice
                </button>
              </div>
              {!!reviewItems.length && <section className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-950/20 p-3"><div className="flex items-center justify-between gap-2"><b className="text-xs uppercase tracking-wider text-cyan-100">Revision schedule</b><span className="text-[10px] text-white/55">{reviewItems.filter(item => item.due <= Date.now()).length} due now</span></div><ul className="mt-2 space-y-1.5">{[...reviewItems].sort((a,b) => a.due-b.due).slice(0,3).map(item => <li key={`${item.title}-${item.topic}`} className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 truncate text-white/80">{item.topic}</span><span className={item.due <= Date.now() ? "shrink-0 text-amber-200" : "shrink-0 text-white/45"}>{item.due <= Date.now() ? "Due now" : new Date(item.due).toLocaleDateString()}</span></li>)}</ul><button type="button" className="gandalf-action secondary mt-3 w-full" onClick={() => onNavigate('review')}>Open revision chamber</button></section>}
              <button type="button" className="gandalf-action secondary mt-3 w-full" disabled={insightBusy} onClick={() => void analyseProgress()}>
                {insightBusy ? 'Reading your learning record…' : '✦ Analyse my learning progress'}
              </button>
              {insightError && <p role="alert" className="mt-2 text-xs text-rose-300">{insightError}</p>}
              {insights && (
                <section className="mt-3 rounded-xl border border-gold/25 bg-black/25 p-3" aria-live="polite">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold">Gandalf’s learning report</p>
                  <p className="mt-1 text-xs leading-5 text-white/65">{insights.message}</p>
                  {insights.hasData && <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-xl text-white">{insights.overallPercent}%</b><p className="text-[10px] text-white/55">Overall accuracy</p></div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-sm capitalize text-white">{insights.trend}</b><p className="text-[10px] text-white/55">{insights.attempts} exam attempts</p></div>
                  </div>}
                  {!!insights.strengths.length && <div className="mt-3"><b className="text-xs text-emerald-200">Strengths</b><ul className="mt-1 list-disc pl-4 text-xs leading-5 text-white/75">{insights.strengths.map(item => <li key={item}>{item}</li>)}</ul></div>}
                  {!!insights.weakTopics.length && <div className="mt-3"><b className="text-xs text-amber-200">Topics to strengthen</b><ul className="mt-1 space-y-1 text-xs text-white/75">{insights.weakTopics.map(item => <li key={item.topic}>{item.topic} <span className="text-white/40">· {item.misses} recorded misses</span></li>)}</ul></div>}
                  {!insights.topicMastery?.length && <p className="mt-3 rounded-lg bg-white/5 p-2 text-xs leading-5 text-white/55">Topic mastery tracking starts with your next exam. Older records contain overall scores but not the per-topic breakdown needed for a fair mastery estimate.</p>}
                  {!!insights.topicMastery?.length && <div className="mt-3"><b className="text-xs text-cyan-200">Topic mastery over time</b><ul className="mt-2 space-y-2">{insights.topicMastery.map(item => <li key={item.topic} className="rounded-lg bg-white/5 p-2"><div className="flex items-center justify-between gap-2"><span className="min-w-0 truncate text-xs text-white/85">{item.topic}</span><b className="shrink-0 text-xs text-white">{item.accuracy}% · {item.level}</b></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300" style={{ width: `${item.accuracy}%` }} /></div><p className="mt-1 text-[10px] text-white/45">{item.attempted} questions · {item.sessions} sessions · {item.change > 0 ? '+' : ''}{item.change} pts across recorded sessions</p></li>)}</ul></div>}
                  {!!insights.recentResults?.length && <div className="mt-3"><b className="text-xs text-sky-200">Recent exam progress</b><ul className="mt-1 space-y-1 text-xs text-white/75">{insights.recentResults.map((item, index) => <li key={`${item.date}-${index}`} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate">{item.title}</span><b className="shrink-0 text-white">{item.percent}%</b></li>)}</ul></div>}
                  {!!insights.recommendations?.length && <div className="mt-3 rounded-lg border border-amber-200/15 bg-amber-200/5 p-2.5"><b className="text-xs text-amber-100">Your next best study targets</b><ul className="mt-2 space-y-2">{insights.recommendations.map((item, index) => <li key={item.topic} className="flex items-start gap-2"><span className="mt-0.5 text-amber-200">{index + 1}.</span><span className="min-w-0 flex-1"><b className="text-xs text-white">{item.topic}</b><span className="block text-[10px] leading-4 text-white/55">{item.reason}</span></span><span className={item.priority === 'high' ? 'shrink-0 text-[9px] uppercase text-rose-200' : 'shrink-0 text-[9px] uppercase text-white/40'}>{item.priority}</span><button type="button" className="shrink-0 rounded-lg border border-amber-200/30 px-2 py-1 text-[10px] font-semibold text-amber-100 hover:bg-amber-200/10" onClick={() => onStartTopic(item.topic)}>Study topic</button></li>)}</ul><button type="button" className="gandalf-action secondary mt-3 w-full" onClick={() => onNavigate('review')}>Work on scheduled weak areas</button></div>}
                  <div className="mt-3"><b className="text-xs text-violet-200">Suggested study rhythm</b><ul className="mt-1 space-y-2 text-xs text-white/75">{insights.plan.map((item, index) => <li key={index}><span className="font-semibold text-white">{item.day} · {item.duration}</span><br />{item.focus}</li>)}</ul></div>
                </section>
              )}
              <div className="gandalf-messages" aria-live="polite">
                {messages.length === 0 && <div className="rounded-xl bg-white/5 p-3 text-sm text-white/70">Well met, scholar. What shall we unravel today? <button type="button" className="ml-2 text-[10px] font-semibold text-amber-200 underline" onClick={() => speak('Well met, scholar. What shall we unravel today?')}>Hear greeting</button></div>}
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
      <button data-tour="gandalf-companion" className={`gandalf-orb ${open ? 'is-open' : ''}`} onClick={() => setOpen(value => !value)} aria-label={open ? 'Close Gandalf guide' : 'Open Gandalf guide'} aria-expanded={open}>
        <img className="gandalf-orb-portrait" src={GANDALF_PORTRAIT} alt="" /><span className="gandalf-orb-stars">✦</span><span className="gandalf-orb-glow" />
      </button>
    </div>
  );
}
