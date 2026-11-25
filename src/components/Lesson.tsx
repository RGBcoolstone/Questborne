import type { Lesson as L } from '../types';
import Quiz from './Quiz';

type Props = { lesson: L; index: number; total: number; title: string; onAnswer: (ok: boolean) => void; onNext: () => void };

export default function Lesson({ lesson, index, total, title, onAnswer, onNext }: Props) {
  const last = index === total - 1;
  return (
    <>
      <p className="mt-6 text-sm opacity-70">{title}</p>
      <div className="my-2 h-1.5 overflow-hidden rounded bg-line dark:bg-white/20">
        <i className="block h-full bg-gradient-to-r from-red to-gold transition-all" style={{ width: `${(index / (total + 1)) * 100}%` }} />
      </div>
      <div className="card">
        <h2 className="text-3xl">Lesson {index + 1}: {lesson.title}</h2>
        <p className="mt-3 whitespace-pre-wrap">{lesson.explain}</p>
        <div className="my-3 rounded-lg border-l-4 border-gold bg-ivory p-4 dark:bg-night"><b>Worked example</b><p className="whitespace-pre-wrap">{lesson.example}</p></div>
        <div className="my-3 rounded-lg border-l-4 border-gold bg-ivory p-4 dark:bg-night"><b>Think of it like this</b><p className="whitespace-pre-wrap">{lesson.analogy}</p></div>
        {lesson.source && <p className="text-sm opacity-70">From your notes: {lesson.source}</p>}
      </div>
      <div className="card">
        <h2 className="mb-3 text-3xl">Quick check</h2>
        <Quiz key={index} items={lesson.quiz} instant onAnswer={onAnswer} onDone={onNext} doneLabel={last ? 'Start mini exam' : 'Next lesson'} />
      </div>
    </>
  );
}
