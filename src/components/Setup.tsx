import { useState } from 'react';
import { buildCourse, extractOfficeText } from '../lib/api';
import { pdfText } from '../lib/pdf';
import type { Course, CourseContext } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';
import Stepper from './Stepper';

const MAX = 14000;
const LANGS = ['English', 'Nigerian Pidgin', 'Yoruba', 'Igbo', 'Hausa'];
const STEPS = ['Your notes', 'Stuck point', 'Build'];

/** Staged disclosure: notes first, then the stuck point, then build. Language hides under "More options". */
export default function Setup({ onCourse }: { onCourse: (c: Course, ctx: CourseContext) => void }) {
  const [step, setStep] = useState(0);
  const [text, setText] = useState('');
  const [stuck, setStuck] = useState('');
  const [lang, setLang] = useState(LANGS[0]);
  const [more, setMore] = useState(false);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      setInfo('Files must be 10 MB or smaller. Split a large document and upload the relevant section.');
      return;
    }
    setInfo('Reading file…');
    try {
      const office = /\.(docx|pptx)$/i.test(f.name);
      const extracted = office ? await extractOfficeText(f) : null;
      const t = /\.pdf$/i.test(f.name) ? await pdfText(f) : office ? extracted!.text : await f.text();
      if (t.replace(/\s/g, '').length < 50) return setInfo('No readable text was found. Scanned PDFs and image-only slides need OCR; paste the text instead.');
      setText(t.slice(0, MAX));
      setInfo(extracted?.truncated || t.length > MAX ? 'Loaded. Only the first part is used to keep it fast.' : 'Loaded.');
    } catch (error) {
      setInfo(error instanceof Error ? error.message : 'Couldn’t read that file. Paste the text instead.');
    }
  };

  const next = () => {
    if (step === 0 && text.trim().length < 80) return setInfo('Add a few lines of notes first (at least a short paragraph).');
    if (step === 1 && !stuck.trim()) return setInfo('Tell the guide where you’re stuck, even in a few words.');
    setInfo('');
    setStep(step + 1);
  };
  const build = async () => {
    setBusy(true);
    setInfo('');
    try {
      const info2 = { text: text.trim(), stuck: stuck.trim(), lang };
      onCourse(await buildCourse(info2), info2);
    } catch (e) {
      setInfo(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Start a quest" sub="Turn your own notes into a course, a quiz and a boss exam." />
      <Stepper steps={STEPS} current={step} />
      <div data-tour="course-builder" className="card fantasy-panel qb-course-builder">
        {step === 0 && (
          <>
            <GuideTip>Paste your notes, or upload a PDF, Word document, PowerPoint or text file. The AI uses the material you provide.</GuideTip>
            <label className="label qb-builder-label" htmlFor="notes">Your notes</label>
            <textarea id="notes" rows={7} className="input qb-notes-input" placeholder="Paste notes here, or upload a PDF below" value={text} onChange={(e) => setText(e.target.value)} />
            <label className="label qb-builder-label" htmlFor="file">Or upload a PDF, Word, PowerPoint or text file</label>
            <input id="file" type="file" accept=".pdf,.txt,.md,.docx,.pptx" className="input qb-file-input" onChange={(e) => onFile(e.target.files?.[0])} />
            <p className="mt-2 text-right text-xs text-mute">{text.length.toLocaleString()} / {MAX.toLocaleString()} characters</p>
          </>
        )}
        {step === 1 && (
          <>
            <GuideTip>The more specific, the better. “I don’t get normalisation in chapter 3” beats “databases”.</GuideTip>
            <label className="label qb-builder-label" htmlFor="stuck">Where are you stuck?</label>
            <textarea id="stuck" rows={3} className="input qb-stuck-input" placeholder="e.g. I don’t understand normalisation in chapter 3" value={stuck} onChange={(e) => setStuck(e.target.value)} />
          </>
        )}
        {step === 2 && (
          <>
            <GuideTip>Ready. Gemini will turn your notes into a guided learning path. You will learn each concept, work through examples, practise, then test your understanding.</GuideTip>
            <div className="fantasy-course-preview qb-builder-preview mb-3 border border-violet/50 bg-night/80 p-4">
              <p className="mb-3 text-xs font-bold tracking-widest text-gold">YOUR LEARNING PATH</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-line bg-white/5 p-3"><span className="text-lg">📖</span><p className="mt-1 font-bold">3 guided lessons</p><p className="text-xs text-mute">Understand the concepts step by step</p></div>
                <div className="rounded-lg border border-line bg-white/5 p-3"><span className="text-lg">🧠</span><p className="mt-1 font-bold">9 practice questions</p><p className="text-xs text-mute">Check understanding after each lesson</p></div>
                <div className="rounded-lg border border-line bg-white/5 p-3"><span className="text-lg">⚔️</span><p className="mt-1 font-bold">6-question boss exam</p><p className="text-xs text-mute">Test what you have learned</p></div>
              </div>
            </div>
            <div className="mb-3 rounded-lg border-l-4 border-gold bg-night p-4 text-sm">
              <p><b>Notes:</b> {text.trim().length.toLocaleString()} characters</p>
              <p><b>Stuck on:</b> {stuck.trim()}</p>
              <p><b>Explained in:</b> {lang}</p>
            </div>
            <button className="mb-3 flex min-h-[36px] items-center text-sm font-bold text-gold underline" aria-expanded={more} onClick={() => setMore(!more)}>
              {more ? 'Hide options' : 'More options: change the language'}
            </button>
            {more && (
              <>
                <label className="label" htmlFor="lang">Explain in</label>
                <select id="lang" className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
                  {LANGS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </>
            )}
          </>
        )}
        {info && <p role="status" className="mb-3 text-sm text-mute">{info}</p>}
        <div className="qb-builder-actions flex flex-wrap gap-3">
          {step > 0 && <button className="btn-alt" disabled={busy} onClick={() => { setInfo(''); setStep(step - 1); }}>Back</button>}
          {step < 2 ? <button className="btn" onClick={next}>Next</button> : <button className="btn" disabled={busy} onClick={build}>{busy ? 'Gemini is building your learning path…' : 'Build my course'}</button>}
        </div>
      </div>
    </>
  );
}
