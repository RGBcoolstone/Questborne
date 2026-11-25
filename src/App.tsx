import { useEffect, useRef, useState } from 'react';
import Gate from './components/Gate';
import Header from './components/Header';
import Lesson from './components/Lesson';
import Quiz from './components/Quiz';
import Result from './components/Result';
import Setup from './components/Setup';
import Splash from './components/Splash';
import { BADGES, applyXP, level } from './lib/game';
import { load, save } from './lib/storage';
import type { Course, ExamResult, Game } from './types';

type View = 'setup' | 'lesson' | 'exam' | 'result';
const EMPTY: Game = { xp: 0, streak: 0, last: '', badges: [] };

export default function App() {
  const [splash, setSplash] = useState(true);
  const [email, setEmail] = useState(() => load('mh_email', ''));
  const [game, setGame] = useState<Game>(() => load('mh_game', EMPTY));
  const [view, setView] = useState<View>('setup');
  const [course, setCourse] = useState<Course | null>(null);
  const [li, setLi] = useState(0);
  const [res, setRes] = useState<ExamResult | null>(null);
  const [earned, setEarned] = useState(0);
  const [toasts, setToasts] = useState<string[]>([]);
  const ref = useRef(game);

  useEffect(() => {
    if (!toasts.length) return;
    const id = setTimeout(() => setToasts((t) => t.slice(1)), 2000);
    return () => clearTimeout(id);
  }, [toasts]);

  const commit = (g: Game) => {
    ref.current = g;
    setGame(g);
    save('mh_game', g);
  };
  const addXP = (n: number, why: string) => {
    const r = applyXP(ref.current, n);
    commit(r.game);
    setEarned((e) => e + r.gained);
    const msgs = [`+${r.gained} XP · ${why}${r.bonus ? ' + streak bonus' : ''}`];
    if (r.leveledUp) msgs.push(`Level up! ${level(r.game.xp).title}`);
    r.earned.forEach((id) => msgs.push(`Badge unlocked: ${BADGES[id]}`));
    setToasts((t) => [...t, ...msgs]);
  };
  const badge = (id: string) => {
    if (ref.current.badges.includes(id)) return;
    commit({ ...ref.current, badges: [...ref.current.badges, id] });
    setToasts((t) => [...t, `Badge unlocked: ${BADGES[id]}`]);
  };

  const onCourse = (c: Course) => {
    setCourse(c);
    setLi(0);
    setEarned(0);
    setView('lesson');
    addXP(15, 'Course built');
    badge('first');
  };

  const finish = (answers: (number | null)[]) => {
    if (!course) return;
    const wrong = course.exam.map((q, i) => ({ q, a: answers[i] })).filter((x) => x.a !== x.q.answer);
    const score = course.exam.length - wrong.length;
    setRes({ score, total: course.exam.length, wrong, weak: [...new Set(wrong.map((x) => x.q.topic ?? 'General'))] });
    addXP(50 + 10 * score, 'Exam complete');
    if (score === course.exam.length) badge('perfect');
    setView('result');
  };

  const signedIn = /@miva\.edu\.ng$/i.test(email);

  return (
    <>
      {splash && <Splash onDone={() => setSplash(false)} />}
      <Header game={game} />
      <main className="mx-auto max-w-3xl px-5 pb-16">
        {!signedIn ? (
          <Gate onEmail={(e) => { setEmail(e); save('mh_email', e); }} />
        ) : view === 'setup' || !course ? (
          <Setup onCourse={onCourse} />
        ) : view === 'lesson' ? (
          <Lesson
            lesson={course.lessons[li]}
            index={li}
            total={course.lessons.length}
            title={course.title}
            onAnswer={(ok) => addXP(ok ? 10 : 2, ok ? 'Correct answer' : 'Nice try')}
            onNext={() => {
              addXP(20, 'Lesson complete');
              if (li < course.lessons.length - 1) setLi(li + 1);
              else setView('exam');
              window.scrollTo(0, 0);
            }}
          />
        ) : view === 'exam' ? (
          <div className="card mt-8">
            <h2 className="text-3xl">Mini exam</h2>
            <p className="mb-4 text-sm opacity-70">Answer all {course.exam.length} questions, then submit.</p>
            <Quiz items={course.exam} instant={false} onDone={finish} doneLabel="Submit exam" />
          </div>
        ) : res ? (
          <Result res={res} earned={earned} onAgain={() => setView('setup')} />
        ) : null}
      </main>
      {toasts[0] && (
        <div role="status" className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border-2 border-gold bg-navy px-6 py-2.5 font-semibold text-white shadow-xl">
          {toasts[0]}
        </div>
      )}
    </>
  );
}
