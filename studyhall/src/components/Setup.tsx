import { useState } from 'react';
import { buildCourse } from '../lib/api';
import { pdfText } from '../lib/pdf';
import type { Course } from '../types';

const MAX = 14000;
const LANGS = ['English', 'Nigerian Pidgin', 'Yoruba', 'Igbo', 'Hausa'];

export default function Setup({ onCourse }: { onCourse: (c: Course) => void }) {
  const [text, setText] = useState('');
  const [stuck, setStuck] = useState('');
  const [lang, setLang] = useState(LANGS[0]);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const onFile = async (f?: File) => {
    if (!f) return;
    setInfo('Reading file…');
    try {
      const t = /\.pdf$/i.test(f.name) ? await pdfText(f) : await f.text();
      if (t.replace(/\s/g, '').length < 50) return setInfo('No text found. Scanned PDFs aren’t supported yet, so paste the text instead.');
      setText(t.slice(0, MAX));
      setInfo(t.length > MAX ? 'Loaded. Only the first part is used to keep it fast.' : 'Loaded.');
    } catch {
      setInfo('Couldn’t read that file. Paste the text instead.');
    }
  };

  const go = async () => {
    if (text.trim().length < 80 || !stuck.trim()) return setInfo('Add your notes (a few lines at least) and say where you’re stuck.');
    setBusy(true);
    setInfo('Building your course… this can take up to a minute.');
    try {
      onCourse(await buildCourse({ text: text.trim(), stuck: stuck.trim(), lang }));
    } catch (e) {
      setInfo(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  };

  return (
    <>
      <div className="pt-6">
        <div className="mb-4 h-1 w-16 rounded bg-gradient-to-r from-violet to-gold" />
        <h2 className="text-4xl">What do you need help with?</h2>
      </div>
      <div className="card">
        <label className="label" htmlFor="notes">Your notes</label>
        <textarea id="notes" rows={6} className="input" placeholder="Paste notes here, or upload a PDF below" value={text} onChange={(e) => setText(e.target.value)} />
        <label className="label" htmlFor="file">Or upload a PDF or text file</label>
        <input id="file" type="file" accept=".pdf,.txt,.md" className="input" onChange={(e) => onFile(e.target.files?.[0])} />
        <label className="label" htmlFor="stuck">Where are you stuck?</label>
        <textarea id="stuck" rows={2} className="input" placeholder="e.g. I don’t understand normalisation in chapter 3" value={stuck} onChange={(e) => setStuck(e.target.value)} />
        <label className="label" htmlFor="lang">Explain in</label>
        <select id="lang" className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
          {LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <button className="btn" disabled={busy} onClick={go}>{busy ? 'Building…' : 'Build my course'}</button>
        <p role="status" className="mt-3 text-sm text-mute">{info}</p>
      </div>
    </>
  );
}
