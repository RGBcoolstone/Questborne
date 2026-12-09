import { useState } from 'react';
import type { Lesson as L } from '../types';
import GuideTip from './GuideTip';
import Quiz from './Quiz';

type Props = { lesson: L; index: number; total: number; title: string; onAnswer: (ok: boolean, questionIndex: number) => void; onNext: () => void; onSave: () => void };
const STAGES = ['Learn it', 'See it', 'Prove it'];

/** Each lesson is three short stages, so players meet one idea at a time. */
export default function Lesson({ lesson, index, total, title, onAnswer, onNext, onSave }: Props) {
  const [stage, setStage] = useState(0);
  const [tools, setTools] = useState(false);
  const last = index === total - 1;
  const listen = () => {
    try {
      if (speechSynthesis.speaking) return speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(`${lesson.title}. ${lesson.explain} Example. ${lesson.example}`));
    } catch { /* speech not supported */ }
  };
  return (
    <>
      <p className="mt-6 text-sm text-mute">{title} · Lesson {index + 1} of {total}</p>
      <div className="my-2 h-1.5 overflow-hidden rounded bg-line">
        <i className="block h-full bg-gradient-to-r from-violet to-gold transition-all" style={{ width: `${((index + (stage + 1) / 3) / (total + 1)) * 100}%` }} />
      </div>
      <ol className="qb-lesson-stages my-3 flex gap-2" aria-label="Lesson stages">
        {STAGES.map((s, i) => (
          <li key={s} aria-current={i === stage ? 'step' : undefined} className={`rounded-full border px-3 py-1 text-xs font-bold ${i === stage ? 'border-gold bg-gold/15 text-white' : i < stage ? 'border-gold/50 text-gold' : 'border-line text-mute'}`}>
            {i < stage ? '✓ ' : ''}{s}
          </li>
        ))}
      </ol>
      <div className="card fantasy-lesson-book qb-lesson-book">\n        <div className="fantasy-lesson-kicker"><span>✧</span> ACADEMY ARCHIVES <span>✧</span></div>
        <h2 className="fantasy-lesson-title">{lesson.title}</h2>
        {stage === 0 && (
          <>
            <div className="fantasy-lesson-reading"><p className="whitespace-pre-wrap text-base leading-8">{lesson.explain}</p></div>
            <GuideTip>Read this once, then move on. You will see an example next.</GuideTip>
            <button className="btn" onClick={() => setStage(1)}>Next: see it</button>
          </>
        )}
        {stage === 1 && (
          <>
            <div className="my-3 fantasy-lesson-example"><b>✦ Worked example</b><p className="mt-2 whitespace-pre-wrap text-base leading-7">{lesson.example}</p></div>
            <div className="my-3 fantasy-lesson-analogy"><b>◇ Think of it like this</b><p className="mt-2 whitespace-pre-wrap text-base leading-7">{lesson.analogy}</p></div>
            {lesson.source && <p className="text-sm text-mute">From your notes: {lesson.source}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              <button className="btn-alt" onClick={() => setStage(0)}>Back</button>
              <button className="btn" onClick={() => setStage(2)}>Next: prove it</button>
            </div>
          </>
        )}
        {stage === 2 && (
          <>
            <GuideTip>Answer the questions carefully. First-time correct answers earn mastery XP; repeat attempts help you practise without farming rewards.</GuideTip>
            <Quiz key={index} items={lesson.quiz} instant onAnswer={onAnswer} onDone={onNext} doneLabel={last ? 'Fight the boss ⚔️' : 'Next lesson'} />
          </>
        )}
      </div>
      <div className="mb-4">
        <button className="inline-flex min-h-[36px] items-center text-sm font-bold text-gold underline" aria-expanded={tools} onClick={() => setTools(!tools)}>{tools ? 'Hide tools' : 'More tools'}</button>
        {tools && (
          <div className="mt-2 flex flex-wrap gap-3">
            <button className="btn-alt" onClick={listen}>🔊 Listen</button>
            <button className="btn-alt" onClick={onSave}>⬇ Save offline</button>
          </div>
        )}
      </div>
    </>
  );
}
