import { useEffect, useRef, useState } from 'react';
import Gate from './components/Gate';
import Header from './components/Header';
import Landing from './components/Landing';
import Lesson from './components/Lesson';
import LevelUp from './components/LevelUp';
import Quests from './components/Quests';
import Quiz from './components/Quiz';
import Result from './components/Result';
import Setup from './components/Setup';
import SignIn from './components/SignIn';
import Splash from './components/Splash';
import { BADGES, QUESTS, applyXP, level, tickQuest, type QKey } from './lib/game';
import type { Profile } from './lib/auth';
import { resizeToAvatar } from './lib/image';
import { diceUrl, randomSeeds } from './lib/avatars';
import { load, save } from './lib/storage';
import type { Course, ExamResult, Game, Player } from './types';

type View = 'setup' | 'quests' | 'lesson' | 'exam' | 'result';
const EMPTY: Game = { xp: 0, streak: 0, last: '', badges: [] };
const NOBODY: Player = { name: '', avatar: diceUrl('adventurer', 'questborne') };

export default function App() {
  const [splash, setSplash] = useState(true);
  const [session, setSession] = useState<boolean>(() => load('sh_session', false));
  const [auth, setAuth] = useState<'landing' | 'signin' | 'signup'>('landing');
  const [email, setEmail] = useState(() => load('sh_email', ''));
  const [player, setPlayer] = useState<Player>(() => load('sh_player', NOBODY));
  const [game, setGame] = useState<Game>(() => load('sh_game', EMPTY));
  const [view, setView] = useState<View>('setup');
  const [course, setCourse] = useState<Course | null>(null);
  const [li, setLi] = useState(0);
  const [res, setRes] = useState<ExamResult | null>(null);
  const [earned, setEarned] = useState(0);
  const [toasts, setToasts] = useState<string[]>([]);
  const [levelUp, setLevelUp] = useState<{ n: number; title: string } | null>(null);
  const ref = useRef(game);
  const combo = useRef(0);

  useEffect(() => {
    if (!toasts.length) return;
    const id = setTimeout(() => setToasts((t) => t.slice(1)), 2000);
    return () => clearTimeout(id);
  }, [toasts]);

  const toast = (...m: string[]) => setToasts((t) => [...t, ...m]);
  const commit = (g: Game) => {
    ref.current = g;
    setGame(g);
    save('sh_game', g);
  };
  const addXP = (n: number, why: string) => {
    const r = applyXP(ref.current, n);
    commit(r.game);
    setEarned((e) => e + r.gained);
    toast(`+${r.gained} XP · ${why}${r.bonus ? ' + streak bonus' : ''}`, ...r.earned.map((id) => `Badge unlocked: ${BADGES[id]}`));
    if (r.leveledUp) {
      const l = level(r.game.xp);
      setLevelUp({ n: l.n, title: l.title });
    }
  };
  const badge = (id: string) => {
    if (ref.current.badges.includes(id)) return;
    commit({ ...ref.current, badges: [...ref.current.badges, id] });
    toast(`Badge unlocked: ${BADGES[id]}`);
  };
  const quest = (k: QKey) => {
    const t = tickQuest(ref.current, k);
    commit(t.game);
    t.finished.forEach((x) => addXP(x.xp, `Quest: ${x.title}`));
    if (t.game.q && t.game.q.done.length === QUESTS.length) badge('quests');
  };

  const onAnswer = (ok: boolean) => {
    if (!ok) {
      combo.current = 0;
      return addXP(2, 'Nice try');
    }
    combo.current += 1;
    const c = combo.current;
    addXP(10 + Math.min(c - 1, 5) * 2, c > 1 ? `Combo x${c}` : 'Correct answer');
    quest('c');
    if (c >= 5) badge('combo5');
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
    if (score >= Math.ceil(course.exam.length * 0.7)) {
      badge('boss');
      quest('e');
    }
    setView('result');
  };

  const signedIn = session && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && player.name !== '';
  const onLanding = !signedIn && auth === 'landing';
  const startSession = () => { save('sh_session', true); setSession(true); setView('setup'); };
  const signOut = () => { save('sh_session', false); setSession(false); setAuth('landing'); };
  const onSocial = (p: Profile) => {
    const keep = email === p.email && player.avatar.startsWith('data:') ? player.avatar : p.picture || player.avatar || diceUrl('adventurer', randomSeeds(1)[0]);
    const next: Player = { name: p.name || p.email.split('@')[0], avatar: keep };
    setPlayer(next);
    setEmail(p.email);
    save('sh_player', next);
    save('sh_email', p.email);
    startSession();
  };
  const changePhoto = async (f: File) => {
    try {
      const next = { ...player, avatar: await resizeToAvatar(f) };
      setPlayer(next);
      save('sh_player', next);
      toast('Photo updated');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Couldn’t use that image.');
    }
  };
  const tabs: [View, string][] = [['setup', 'Learn'], ['quests', 'Quests']];

  return (
    <>
      {splash && <Splash onDone={() => setSplash(false)} />}
      {!onLanding && <Header game={game} player={player} onSignOut={signedIn ? signOut : undefined} />}
      {onLanding ? (
        <Landing onSignUp={() => setAuth('signup')} onSignIn={() => setAuth('signin')} />
      ) : (
      <main className="mx-auto max-w-3xl px-5 pb-16">
        {!signedIn ? (
          auth === 'signin' ? (
            <SignIn email={email} hasPlayer={player.name !== ''} onSuccess={startSession} onSocial={onSocial} onSignUp={() => setAuth('signup')} onBack={() => setAuth('landing')} />
          ) : (
            <Gate
              onStart={(p, e) => { setPlayer(p); setEmail(e); save('sh_player', p); save('sh_email', e); startSession(); }}
              onSocial={onSocial}
              onSignIn={() => setAuth('signin')}
              onBack={() => setAuth('landing')}
            />
          )
        ) : (
          <>
            {(view === 'setup' || view === 'quests') && (
              <nav className="mt-4 flex gap-2" aria-label="Sections">
                {tabs.map(([v, label]) => (
                  <button key={v} aria-current={view === v} onClick={() => setView(v)} className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold ${view === v ? 'border-violet bg-violet text-white' : 'border-line text-ink'}`}>
                    {label}
                  </button>
                ))}
              </nav>
            )}
            {view === 'quests' ? (
              <Quests game={game} player={player} onPhoto={changePhoto} />
            ) : view === 'setup' || !course ? (
              <Setup onCourse={onCourse} />
            ) : view === 'lesson' ? (
              <Lesson
                lesson={course.lessons[li]}
                index={li}
                total={course.lessons.length}
                title={course.title}
                onAnswer={onAnswer}
                onNext={() => {
                  addXP(20, 'Lesson complete');
                  quest('l');
                  if (li < course.lessons.length - 1) setLi(li + 1);
                  else setView('exam');
                  window.scrollTo(0, 0);
                }}
              />
            ) : view === 'exam' ? (
              <div className="card mt-8">
                <h2 className="text-3xl">Boss exam ⚔️</h2>
                <p className="mb-4 text-sm text-mute">Answer all {course.exam.length} questions, then submit. Score 70% to win.</p>
                <Quiz items={course.exam} instant={false} onDone={finish} doneLabel="Submit exam" />
              </div>
            ) : res ? (
              <Result res={res} earned={earned} onAgain={() => setView('setup')} />
            ) : null}
          </>
        )}
      </main>
      )}
      {toasts[0] && (
        <div role="status" className="fixed bottom-6 left-1/2 z-40 w-max max-w-[90vw] -translate-x-1/2 rounded-full border-2 border-gold bg-deep px-6 py-2.5 text-center font-semibold text-white shadow-xl">
          {toasts[0]}
        </div>
      )}
      {levelUp && <LevelUp n={levelUp.n} title={levelUp.title} avatar={player.avatar} onClose={() => setLevelUp(null)} />}
    </>
  );
}
