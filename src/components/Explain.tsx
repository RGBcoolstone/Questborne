import { useRef, useState } from 'react';
import { explainBack } from '../lib/api';
import type { Brief, Course } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

const List = ({ items }: { items: string[] }) => <ul className="my-1 ml-5 list-disc text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;

export default function Explain({ course, lang, onScored }: { course: Course; lang: string; onScored: (score: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState('');
  const [brief, setBrief] = useState<Brief | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [listening, setListening] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rec = useRef<any>(null);
  const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;

  const mic = () => {
    if (listening) return rec.current?.stop();
    const r = new SR();
    r.lang = navigator.language || 'en-US';
    r.onresult = (e: { results: { 0: { transcript: string } }[] }) => setText((t) => (t ? t + ' ' : '') + e.results[e.results.length - 1][0].transcript);
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };

  const check = async () => {
    if (text.trim().length < 20) return setErr('Say a bit more first.');
    const L = course.lessons[idx];
    setBusy(true);
    setErr('');
    try {
      const b = await explainBack({ title: L.title, lesson: L.explain, answer: text.trim(), lang });
      setBrief(b);
      onScored(b.score);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t check that.');
    }
    setBusy(false);
  };

  return (
    <>
      <PageHead title="Explain it back" sub="Teach it in your own words. Speaking counts too." />
      <GuideTip>Pretend you are teaching a friend. If you can explain it simply, you understand it.</GuideTip>
      <div className="card">
        <label className="label" htmlFor="concept">Concept</label>
        <select id="concept" className="input" value={idx} onChange={(e) => { setIdx(+e.target.value); setBrief(null); }}>
          {course.lessons.map((l, i) => <option key={l.title} value={i}>{l.title}</option>)}
        </select>
        <textarea rows={5} className="input" aria-label="Your explanation" placeholder="Explain it like you’re teaching a friend…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap gap-3">
          {SR && <button className="btn-alt" onClick={mic}>{listening ? '⏹ Stop' : '🎤 Speak'}</button>}
          <button className="btn" disabled={busy} onClick={check}>{busy ? 'Checking…' : 'Check my explanation'}</button>
        </div>
        {err && <p role="alert" className="mt-3 font-semibold text-coral">{err}</p>}
        {brief && (
          <div className="mt-4" role="status">
            <div className="font-display text-6xl font-extrabold text-gold">{brief.score}/10</div>
            <b className="text-mint">You got right</b><List items={brief.right} />
            <b className="text-coral">Missing</b><List items={brief.missing} />
            {brief.misconceptions.length > 0 && <><b>Misconceptions</b><List items={brief.misconceptions} /></>}
            <p className="mt-2 text-sm text-mute">{brief.tip}</p>
          </div>
        )}
      </div>
    </>
  );
}
