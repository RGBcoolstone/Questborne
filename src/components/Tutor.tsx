import { useEffect, useRef, useState } from 'react';
import { askTutor, type TutorReply } from '../lib/api';
import type { Course } from '../types';
import PageHead from './PageHead';
import GuideTip from './GuideTip';

type Message = { role: 'user' | 'tutor'; text: string };

const STARTERS = [
  'Explain the main idea simply',
  'Give me a practical example',
  'What should I understand before the next lesson?',
];

export default function Tutor({ course, notes, lang }: { course: Course | null; notes: string; lang: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [followUp, setFollowUp] = useState('');
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  const send = async (value = question) => {
    const prompt = value.trim();
    if (!prompt || busy) return;
    setQuestion('');
    setError('');
    setFollowUp('');
    setMessages((current) => [...current, { role: 'user', text: prompt }]);
    setBusy(true);
    try {
      const reply: TutorReply = await askTutor({
        title: course?.title ?? 'General study',
        notes: notes || (course ? course.lessons.map((l) => `${l.title}\n${l.explain}\nExample: ${l.example}`).join('\n\n') : ''),
        question: prompt,
        lang,
      });
      setMessages((current) => [...current, { role: 'tutor', text: reply.answer }]);
      setFollowUp(reply.followUp || '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The tutor could not answer. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="AI study tutor" sub="Ask questions about your active course. The tutor uses your course material as its starting point." />
      <GuideTip>Ask one question at a time. If something is unclear, ask the tutor to explain it more simply or show another example.</GuideTip>
      <section data-tour="study-tutor" className="card" aria-label="Study tutor conversation">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-3">
          <div>
            <p className="font-bold">Questborne Tutor</p>
            <p className="text-xs text-mute">{course?.title ?? 'General study mode'} · {lang}</p>
          </div>
          <span className="chip border-mint/50 text-mint">AI tutor</span>
        </div>
        {messages.length === 0 ? (
          <div className="rounded-xl border border-line bg-night/70 p-4">
            <p className="font-semibold">What are we learning today?</p>
            <p className="mt-1 text-sm text-mute">I’ll explain concepts, work through examples and help you spot gaps. I’ll tell you when your notes don’t cover something.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {STARTERS.map((s) => <button key={s} className="btn-alt text-left text-xs" onClick={() => void send(s)}>{s}</button>)}
            </div>
          </div>
        ) : (
          <div className="max-h-[52vh] space-y-3 overflow-y-auto pr-1" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'ml-6 rounded-2xl rounded-br-sm border border-violet/60 bg-violet/20 p-3' : 'mr-4 rounded-2xl rounded-bl-sm border border-line bg-night p-3'}>
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-widest text-gold">{m.role === 'user' ? 'You' : 'Questborne Tutor'}</p>
                <p className="whitespace-pre-wrap text-base leading-7">{m.text}</p>
              </div>
            ))}
            {busy && <div className="mr-4 rounded-xl border border-line bg-night p-3 text-sm text-mute" role="status">Thinking through your question…</div>}
            <div ref={bottom} />
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-coral">{error}</p>}
        {followUp && !busy && <button className="mt-3 text-left text-sm font-semibold text-cyan underline" onClick={() => void send(followUp)}>Continue: {followUp}</button>}
        <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label className="sr-only" htmlFor="tutor-question">Your question</label>
          <input id="tutor-question" className="input mb-0 min-w-0 flex-1" maxLength={1200} placeholder="Ask your study question…" value={question} onChange={(e) => setQuestion(e.target.value)} />
          <button className="btn" type="submit" disabled={busy || question.trim().length < 3}>{busy ? 'Thinking…' : 'Ask tutor'}</button>
        </form>
        <p className="mt-2 text-xs text-mute">AI can make mistakes. Check important facts against your course materials.</p>
      </section>
    </>
  );
}
