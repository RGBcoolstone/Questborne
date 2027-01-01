import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
const Sidebar = lazy(() => import('./components/Sidebar'));
const CookieNotice = lazy(() => import('./components/CookieNotice'));
const Busy = lazy(() => import('./components/Busy'));
const Countdown = lazy(() => import('./components/Countdown'));
const Dashboard = lazy(() => import('./components/Dashboard'));
const AdventureMap = lazy(() => import('./components/AdventureMap'));
const Explain = lazy(() => import('./components/Explain'));
const FirstQuest = lazy(() => import('./components/FirstQuest'));
const Gate = lazy(() => import('./components/Gate'));
const Gandalf = lazy(() => import('./components/Gandalf'));
const GuideTip = lazy(() => import('./components/GuideTip'));
const Header = lazy(() => import('./components/Header'));
const Landing = lazy(() => import('./components/Landing'));
const Armory = lazy(() => import('./components/Armory'));
const ClassHall = lazy(() => import('./components/ClassHall'));
const Lesson = lazy(() => import('./components/Lesson'));
const LevelUp = lazy(() => import('./components/LevelUp'));
const Portfolio = lazy(() => import('./components/Portfolio'));
const Quests = lazy(() => import('./components/Quests'));
const Quiz = lazy(() => import('./components/Quiz'));
const Result = lazy(() => import('./components/Result'));
const Review = lazy(() => import('./components/Review'));
const Saved = lazy(() => import('./components/Saved'));
const Setup = lazy(() => import('./components/Setup'));
const SignIn = lazy(() => import('./components/SignIn'));
const Squad = lazy(() => import('./components/Squad'));
const Tutor = lazy(() => import('./components/Tutor'));
const TrainingGrounds = lazy(() => import('./components/TrainingGrounds'));
const Tutorial = lazy(() => import('./components/Tutorial'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const Settings = lazy(() => import('./components/Settings'));
const MivaXPanel = lazy(() => import('./components/MivaXPanel'));
const PresencePanel = lazy(() => import('./components/PresencePanel'));
const DesktopPairingApproval = lazy(() => import('./components/DesktopPairingApproval'));
import { mockExam, reviewQuiz } from './lib/api';
import { checkAdminAccess } from './lib/admin';
import { signOut as firebaseSignOut, subscribeAuth, type Profile } from './lib/auth';
import { readPlayerData, writePlayerData } from './lib/cloud';
import { diceUrl, randomSeeds } from './lib/avatars';
import { BADGES, QUESTS, WEEKLY_QUESTS, applyXP, level, tickQuest, tickWeekly, type QKey } from './lib/game';
import { resizeToAvatar } from './lib/image';
import { playSfx, setMusicVolume, setSfxVolume, startMusic, stopMusic, type AudioCueId, type AmbientThemeId } from './lib/music';
import { load, save } from './lib/storage';
import { TAB_LABEL, TAB_ORDER, UNLOCK_HINT, unlockedTabs, type Tab } from './lib/unlock';
import type { Course, CourseContext, ExamResult, Game, HistItem, Player, Progress, Q, SavedCourse } from './types';

type View = Tab | 'lesson' | 'exam' | 'result' | 'busy' | 'quick' | 'admin' | 'settings' | 'mivax' | 'presence';
type Stored = { course: Course; ctx: CourseContext };

const EMPTY: Game = { xp: 0, streak: 0, last: '', badges: [] };
const NOBODY: Player = { name: '', avatar: diceUrl('adventurer', 'questborne') };
const INTERVALS = [2, 5, 12];

type Misconception = { id?: string; question: string; chosenAnswer: string | null; correctAnswer: string; explanation: string; occurrences: number; lastSeen: number; masterySessions?: number; masteredAt?: number };
const questionSimilarity = (a: string, b: string) => {
  const words = (value: string) => new Set(value.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(word => word.length > 3));
  const left = words(a), right = words(b);
  if (!left.size || !right.size) return 0;
  const overlap = [...left].filter(word => right.has(word)).length;
  return overlap / (left.size + right.size - overlap);
};
const misconceptionId = (question: string) => `mc-${[...question.toLowerCase()].reduce((hash, char) => ((hash * 31) + char.charCodeAt(0)) >>> 0, 7).toString(36)}`;
const updateMisconceptions = (history: Misconception[] = [], misses: Omit<Misconception, 'occurrences' | 'lastSeen'>[]) => {
  const next = [...history];
  misses.forEach(miss => {
    const match = next.find(item => questionSimilarity(item.question, miss.question) >= 0.38);
    if (match) { match.id ||= misconceptionId(match.question); match.occurrences += 1; match.lastSeen = Date.now(); match.chosenAnswer = miss.chosenAnswer; match.correctAnswer = miss.correctAnswer; match.explanation = miss.explanation; match.question = miss.question; match.masterySessions = 0; delete match.masteredAt; }
    else next.push({ ...miss, id: misconceptionId(miss.question), occurrences: 1, lastSeen: Date.now(), masterySessions: 0 });
  });
  return next.sort((a, b) => b.occurrences - a.occurrences || b.lastSeen - a.lastSeen).slice(0, 8);
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function App() {
  const [showTutorial, setShowTutorial] = useState(false);
  const [showMoreNav, setShowMoreNav] = useState(false);
  const [session, setSession] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [auth, setAuth] = useState<'landing' | 'signin' | 'signup'>('landing');
  const [previewLanding, setPreviewLanding] = useState(false);
  const [email, setEmail] = useState<string>(() => load('qb_email', ''));
  const [player, setPlayer] = useState<Player>(() => load('qb_player', NOBODY));
  const [game, setGame] = useState<Game>(() => load('qb_game', EMPTY));
  const stored = useMemo(() => load<Stored | null>('qb_course', null), []);
  const [course, setCourse] = useState<Course | null>(stored?.course ?? null);
  const [ctx, setCtx] = useState<CourseContext>(stored?.ctx ?? { text: '', stuck: '', lang: 'English' });
  const [hist, setHist] = useState<HistItem[]>(() => load('qb_hist', []));
  const [savedList, setSavedList] = useState<SavedCourse[]>(() => load('qb_saved', []));
  const [prog, setProg] = useState<Progress>(() => load('qb_progress', { built: false, lesson: false, boss: false }));
  const [visited, setVisited] = useState<string[]>(() => load('qb_visited', []));
  const [view, setView] = useState<View>('setup');
  const [li, setLi] = useState(0);
  const [res, setRes] = useState<ExamResult | null>(null);
  const [earned, setEarned] = useState(0);
  const [mock, setMock] = useState<{ items: Q[]; end: number } | null>(null);
  const [quick, setQuick] = useState<{ i: number; qs: Q[] } | null>(null);
  const [busy, setBusy] = useState<{ msg: string; err?: string }>({ msg: '' });
  const [toasts, setToasts] = useState<string[]>([]);
  const [levelUp, setLevelUp] = useState<{ n: number; title: string } | null>(null);
  const [musicPref, setMusicPref] = useState<boolean>(() => load('qb_music', true));
  const [appMusic, setAppMusic] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState<number>(() => load('qb_music_volume', 65));
  const [sfxVolume, setSfxVolumeState] = useState<number>(() => load('qb_sfx_volume', 80));
  const [ambientStyle, setAmbientStyle] = useState<AmbientThemeId>(() => load('qb_ambient_style', 'auto'));
  const ref = useRef(game);
  const combo = useRef(0);
  const answers = useRef<(number | null)[]>([]);
  const finishing = useRef(false);

  // Reveal meaningful content as it enters the viewport on every device.
  useEffect(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    const selector = [
      'main > section',
      'main > article',
      'main section',
      'main article',
      '.landing-page > section',
      '.landing-page > div',
      '.landing-page section',
      '.landing-page article',
      '[data-scroll-reveal]'
    ].join(',');

    const reveal = (scope: ParentNode) => {
      const candidates = scope.querySelectorAll<HTMLElement>(selector);
      candidates.forEach((element, index) => {
        if (element.dataset.revealReady || element.closest('.questborne-atlas')) return;
        element.dataset.revealReady = 'true';
        element.classList.add('qb-scroll-reveal');
        if (element.parentElement && element.parentElement.children.length <= 6) {
          element.style.setProperty('--qb-reveal-delay', `${Math.min(index % 4, 3) * 65}ms`);
        }
        observer.observe(element);
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });

    reveal(document);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) {
          if (node.matches(selector)) reveal(node.parentElement ?? node);
          else reveal(node);
        }
      }));
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);

  // ---------- auth / derived ----------
  useEffect(() => {
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowPower = device.connection?.saveData === true
      || (typeof device.deviceMemory === 'number' && device.deviceMemory <= 4)
      || (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4)
      || window.matchMedia('(max-width: 900px)').matches;
    document.documentElement.dataset.performance = lowPower ? 'lite' : 'full';
    return () => { delete document.documentElement.dataset.performance; };
  }, []);

  const signedIn = session && !!userId && EMAIL_RE.test(email) && player.name !== '';

  useEffect(() => {
    let active = true;
    if (!signedIn || !cloudReady) { setIsAdmin(false); return; }
    checkAdminAccess().then(value => { if (active) setIsAdmin(value); });
    return () => { active = false; };
  }, [signedIn, cloudReady, userId]);

  const closeTutorial = () => {
    window.localStorage.setItem('qb_tutorial_seen', '1');
    setShowTutorial(false);
  };

  useEffect(() => subscribeAuth(async (p) => {
    setCloudReady(false);
    if (!p) { setUserId(null); setSession(false); setCloudReady(true); setAuthReady(true); return; }
    setUserId(p.uid); setSession(true); setEmail(p.email);
    const localPlayer = load<Player>('qb_player', NOBODY);
    const localState = { player: localPlayer, game: load<Game>('qb_game', EMPTY), course: load<Stored | null>('qb_course', null), hist: load<HistItem[]>('qb_hist', []), savedList: load<SavedCourse[]>('qb_saved', []), prog: load<Progress>('qb_progress', { built:false, lesson:false, boss:false }), visited: load<string[]>('qb_visited', []) };
    try {
      const remote = await readPlayerData(p.uid);
      const state = remote ?? localState;
      const pendingName = window.localStorage.getItem('qb_pending_player_name');
      const storedPlayer = state.player as Player | undefined;
      const nextPlayer = storedPlayer ? { ...storedPlayer, name: pendingName || storedPlayer.name || p.name } : { name:pendingName || p.name, avatar:p.picture ?? NOBODY.avatar };
      if (pendingName) window.localStorage.removeItem('qb_pending_player_name');
      setPlayer(nextPlayer); setGame((state.game as Game | undefined) ?? EMPTY); ref.current = (state.game as Game | undefined) ?? EMPTY;
      const savedCourse = state.course as Stored | null | undefined; setCourse(savedCourse?.course ?? null); setCtx(savedCourse?.ctx ?? {text:'',stuck:'',lang:'English'});
      setHist((state.hist as HistItem[] | undefined) ?? []); setSavedList((state.savedList as SavedCourse[] | undefined) ?? []);
      setProg((state.prog as Progress | undefined) ?? {built:false,lesson:false,boss:false}); setVisited((state.visited as string[] | undefined) ?? []);
      save('qb_player',nextPlayer); save('qb_game',state.game ?? EMPTY); save('qb_course',savedCourse ?? null); save('qb_hist',state.hist ?? []); save('qb_saved',state.savedList ?? []); save('qb_progress',state.prog ?? {built:false,lesson:false,boss:false}); save('qb_visited',state.visited ?? []);
      if (!remote) await writePlayerData(p.uid,localState,{email:p.email,name:nextPlayer.name,avatar:nextPlayer.avatar});
    } catch (e) { console.error('Questborne cloud sync failed',e); toast('Cloud sync unavailable. Check Firebase setup.'); }
    setCloudReady(true); setView('setup'); setAuthReady(true);
  }), []);

  useEffect(() => {
    if (!userId || !cloudReady) return;
    const state = { player, game, course: course ? {course,ctx} : null, hist, savedList, prog, visited };
    const id = window.setTimeout(() => { void writePlayerData(userId,state,{email,name:player.name,avatar:player.avatar}).catch(e=>console.error('Cloud save failed',e)); },700);
    return () => window.clearTimeout(id);
  }, [userId,cloudReady,player,game,course,ctx,hist,savedList,prog,visited,email]);
  const onLanding = (!signedIn && auth === 'landing') || (signedIn && previewLanding);
  const lvl = level(game.xp);
  const un = unlockedTabs({ hasCourse: !!course, exams: hist.length, level: lvl.n });
  const unKey = TAB_ORDER.filter((t) => un[t]).join(',');
  const prevUn = useRef(unKey);

  // ---------- toasts, music, unlock announcements ----------
  const toast = (...m: string[]) => setToasts((t) => [...t, ...m]);
  useEffect(() => {
    if (!toasts.length) return;
    const id = setTimeout(() => setToasts((t) => t.slice(1)), 2000);
    return () => clearTimeout(id);
  }, [toasts]);

  const wantMusic = signedIn ? appMusic : musicPref;
  useEffect(() => {
    setMusicVolume(musicVolume / 100);
    setSfxVolume(sfxVolume / 100);
  }, [musicVolume, sfxVolume]);
  const contextualMusicTheme: Exclude<AmbientThemeId, 'auto'> = view === 'adventure' ? 'wilderness'
    : view === 'review' || view === 'saved' || view === 'tutor' || view === 'explain' ? 'archives'
    : view === 'training' || view === 'quick' ? 'training'
    : view === 'exam' || view === 'result' ? 'boss'
    : view === 'armory' || view === 'classes' || view === 'portfolio' ? 'sanctuary'
    : 'academy';
  const musicTheme: Exclude<AmbientThemeId, 'auto'> = ambientStyle === 'auto' ? contextualMusicTheme : ambientStyle;
  const changeAmbientStyle = (value: AmbientThemeId) => { setAmbientStyle(value); save('qb_ambient_style', value); };
  useEffect(() => {
    if (wantMusic && musicVolume > 0) startMusic(musicTheme);
    else stopMusic();
  }, [wantMusic, musicVolume, musicTheme]);
  useEffect(() => {
    const onButtonClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest('button');
      if (!button || button.disabled || button.getAttribute('aria-label') === 'Close') return;
      const kind = button.dataset.sfx;
      if (kind) playSfx(kind as AudioCueId);
      else playSfx('click');
    };
    document.addEventListener('click', onButtonClick, true);
    return () => document.removeEventListener('click', onButtonClick, true);
  }, []);
  useEffect(() => () => stopMusic(), []);
  const changeMusicVolume = (value: number) => { setMusicVolumeState(value); save('qb_music_volume', value); };
  const changeSfxVolume = (value: number) => { setSfxVolumeState(value); save('qb_sfx_volume', value); };
  const toggleMusic = () => {
    if (signedIn) return setAppMusic(!appMusic);
    save('qb_music', !musicPref);
    setMusicPref(!musicPref);
  };

  useEffect(() => {
    if (prevUn.current === unKey) return;
    const before = prevUn.current.split(',');
    unKey.split(',').filter((t) => t && !before.includes(t)).forEach((t) => toast(`New feature unlocked: ${TAB_LABEL[t as Tab]}`));
    prevUn.current = unKey;
  }, [unKey]);

  // ---------- game state ----------
  const commit = (g: Game) => {
    ref.current = g;
    setGame(g);
    save('qb_game', g);
  };
  const addXP = (n: number, why: string) => {
    const previousLevel = level(ref.current.xp).n;
    const r = applyXP(ref.current, n);
    const levelsGained = Math.max(0, level(r.game.xp).n - previousLevel);
    if (levelsGained) { r.game.skillPoints = (r.game.skillPoints ?? 0) + levelsGained; playSfx('unlock'); }
    commit(r.game);
    setEarned((e) => e + r.gained);
    toast(`+${r.gained} XP Â· ${why}${r.bonus ? ' + streak bonus' : ''}`, ...r.earned.map((id) => `Badge unlocked: ${BADGES[id]}`));
    if (r.leveledUp) {
      const l = level(r.game.xp);
      setLevelUp({ n: l.n, title: l.title });
    }
  };
  const claimTrainingReward = (tier: string, xp: number, coins: number) => {
    const today = new Date().toLocaleDateString('en-CA');
    const current = ref.current.training?.d === today ? ref.current.training.claimed : [];
    if (current.includes(tier)) return;
    commit({ ...ref.current, coins: (ref.current.coins ?? 0) + coins, training: { d: today, claimed: [...current, tier] } });
    addXP(xp, 'Training Grounds clear');
    toast(`+${coins} Academy coins earned`);
  };
  const buyCosmetic = (id: string, price: number) => {
    const current = ref.current;
    if ((current.inventory ?? []).includes(id)) return toast('You already own this item.');
    if ((current.coins ?? 0) < price) return toast('Not enough Academy coins.');
    commit({ ...current, coins: (current.coins ?? 0) - price, inventory: [...(current.inventory ?? []), id] });
    playSfx('success');
    toast('Relic added to your inventory.');
  };
  const equipCosmetic = (id: string) => {
    if (!(ref.current.inventory ?? []).includes(id)) return;
    commit({ ...ref.current, equipped: id });
    playSfx('equip');
    toast('Cosmetic equipped.');
  };
  const chooseClass = (id: string) => {
    if (ref.current.classId) return toast('Your class choice is already locked in.');
    if (!['scholar','warrior','strategist','inventor'].includes(id)) return;
    commit({ ...ref.current, classId: id, skillPoints: Math.max(ref.current.skillPoints ?? 0, level(ref.current.xp).n) });
    toast('Class chosen. Your first skill point is ready.');
  };
  const unlockSkill = (id: string) => {
    const current = ref.current;
    const trees: Record<string, string[]> = {
      scholar: ['deep-focus','memory-keeper','sage-wisdom'],
      warrior: ['iron-will','boss-breaker','arena-veteran'],
      strategist: ['clear-sight','pattern-reader','grand-tactician'],
      inventor: ['curiosity-core','prototype-mind','arcane-engineer'],
    };
    const tree = trees[current.classId ?? ''];
    if (!tree || !tree.includes(id) || (current.skills ?? []).includes(id) || (current.skillPoints ?? 0) < 1) return;
    const index = tree.indexOf(id);
    if (index > 0 && !(current.skills ?? []).includes(tree[index - 1])) return toast('Unlock the previous skill first.');
    commit({ ...current, skillPoints: (current.skillPoints ?? 0) - 1, skills: [...(current.skills ?? []), id] });
    toast('Skill unlocked. Your class grows stronger.');
  };
  const badge = (id: string) => {
    if (ref.current.badges.includes(id)) return;
    commit({ ...ref.current, badges: [...ref.current.badges, id] });
    toast(`Badge unlocked: ${BADGES[id]}`);
  };
  const quest = (k: QKey) => {
    const daily = tickQuest(ref.current, k);
    commit(daily.game);
    daily.finished.forEach((item) => addXP(item.xp, `Daily quest: ${item.title}`));
    if (daily.game.q && daily.game.q.done.length === QUESTS.length) badge('quests');

    const weekly = tickWeekly(ref.current, k);
    commit(weekly.game);
    weekly.finished.forEach((item) => addXP(item.xp, `Weekly quest: ${item.title}`));
    if (weekly.bonus) {
      commit({ ...ref.current, coins: (ref.current.coins ?? 0) + 100 });
      addXP(150, 'Weekly Quest Master bonus');
      toast('+100 Academy coins · Weekly Quest Master bonus');
    }
  };
  const markProg = (p: Partial<Progress>) => {
    const next = { ...prog, ...p };
    setProg(next);
    save('qb_progress', next);
  };
  const onAnswer = (ok: boolean, questionIndex: number) => {
    playSfx(ok ? 'success' : 'error');
    if (!ok) { combo.current = 0; return; }
    if (!course) return;
    const alreadyCompleted = (prog.completedLessons?.[course.title] ?? []).includes(li);
    if (alreadyCompleted) { combo.current = 0; return; }
    const claim = `${course.title}::${li}::${questionIndex}`;
    const claims = ref.current.answerClaims ?? [];
    if (claims.includes(claim)) { combo.current = 0; return; }
    commit({ ...ref.current, answerClaims: [...claims, claim] });
    combo.current += 1;
    const streak = combo.current;
    addXP(8 + Math.min(streak - 1, 4) * 2, streak > 1 ? `First-clear combo x${streak}` : 'New question mastered');
    quest('c');
    if (streak >= 5) badge('combo5');
  };

  // ---------- courses, exams, reviews ----------
  const onCourse = (c: Course, info: CourseContext) => {
    setCourse(c);
    setCtx(info);
    save('qb_course', { course: c, ctx: info } satisfies Stored);
    setLi(0);
    setEarned(0);
    setMock(null);
    markProg({ built: true });
    setView('lesson');
    const courseClaims = ref.current.courseClaims ?? [];
    if (!courseClaims.includes(c.title)) {
      commit({ ...ref.current, courseClaims: [...courseClaims, c.title] });
      addXP(30, 'First course creation');
    }
    badge('first');
  };
  const openSaved = (s: SavedCourse) => {
    setCourse(s.course);
    const resumeAt = Math.min(Math.max(0, s.lastLesson ?? 0), s.course.lessons.length);
    setLi(Math.min(resumeAt, Math.max(0, s.course.lessons.length - 1)));
    setEarned(0);
    setMock(null);
    setView(resumeAt >= s.course.lessons.length ? 'exam' : 'lesson');
  };
  const saveOffline = () => {
    if (!course) return;
    const kb = Math.max(1, Math.round(JSON.stringify(course).length / 1024));
    const existing = savedList.find((s) => s.course.title === course.title);
    const list = existing
      ? savedList.map((s) => s.id === existing.id ? { ...s, course, kb } : s)
      : [...savedList, { id: course.title, course, date: new Date().toLocaleDateString('en-GB'), kb, lastLesson: li }];
    setSavedList(list);
    save('qb_saved', list);
    toast(`Saved offline Â· â‰ˆ${kb} KB`);
  };
  const duplicateSavedCourse = (source: SavedCourse) => {
    const baseTitle = source.course.title.replace(/\s+\(Copy(?:\s+\d+)?\)$/i, '');
    const existingTitles = new Set(savedList.map((item) => item.course.title.toLowerCase()));
    let title = `${baseTitle} (Copy)`;
    let suffix = 2;
    while (existingTitles.has(title.toLowerCase())) {
      title = `${baseTitle} (Copy ${suffix})`;
      suffix += 1;
    }
    const courseCopy: Course = {
      ...source.course,
      title,
      lessons: source.course.lessons.map((lesson) => ({
        ...lesson,
        quiz: lesson.quiz.map((question) => ({ ...question, options: [...question.options] })),
      })),
      exam: source.course.exam.map((question) => ({ ...question, options: [...question.options] })),
    };
    const copy: SavedCourse = {
      id: `${source.id}-copy-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      course: courseCopy,
      date: new Date().toLocaleDateString('en-GB'),
      kb: Math.max(1, Math.round(JSON.stringify(courseCopy).length / 1024)),
      lastLesson: 0,
      folder: source.folder,
    };
    const next = [...savedList, copy];
    setSavedList(next);
    save('qb_saved', next);
    toast('Course duplicated. Your original is unchanged.');
  };
  const importSavedCourse = (imported: SavedCourse) => {
    const base = imported.course.title.trim() || 'Imported course';
    const titles = new Set(savedList.map((item) => item.course.title.toLowerCase()));
    let title = base;
    let suffix = 2;
    while (titles.has(title.toLowerCase())) {
      title = `${base} (Imported ${suffix})`;
      suffix += 1;
    }
    const courseCopy = { ...imported.course, title };
    const next = [...savedList, { ...imported, course: courseCopy, kb: Math.max(1, Math.round(JSON.stringify(courseCopy).length / 1024)) }];
    setSavedList(next);
    save('qb_saved', next);
    toast('Course imported into your library');
  };
  useEffect(() => {
    if (!signedIn || !cloudReady || !window.location.hash.startsWith('#qb-share=')) return;
    try {
      const encoded = window.location.hash.slice('#qb-share='.length).replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(encoded);
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      const shared = payload?.course;
      if (payload?.format !== 'questborne-share' || payload?.version !== 1 || !shared || typeof shared.title !== 'string' || !Array.isArray(shared.lessons) || !Array.isArray(shared.exam)) {
        throw new Error('This share link is invalid or unsupported.');
      }
      if (JSON.stringify(shared).length > 5 * 1024 * 1024 || !shared.lessons.every((lesson: any) => lesson && typeof lesson.title === 'string' && Array.isArray(lesson.quiz)) || !shared.exam.every((question: any) => question && typeof question.q === 'string' && Array.isArray(question.options) && Number.isInteger(question.answer))) {
        throw new Error('The shared course data is invalid or too large.');
      }
      importSavedCourse({
        id: `shared-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        course: shared,
        date: new Date().toLocaleDateString('en-GB'),
        kb: Math.max(1, Math.round(JSON.stringify(shared).length / 1024)),
        lastLesson: 0,
      });
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setView('saved');
    } catch (error) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      toast(error instanceof Error ? error.message : 'Could not import this share link.');
    }
  }, [signedIn, cloudReady]);
  const updateSavedCourse = (updated: SavedCourse) => {
    const kb = Math.max(1, Math.round(JSON.stringify(updated.course).length / 1024));
    const next = { ...updated, kb };
    setSavedList((current) => {
      const list = current.map((item) => item.id === updated.id ? next : item);
      save('qb_saved', list);
      return list;
    });
    if (course && savedList.find((item) => item.id === updated.id)?.course.title === course.title) {
      setCourse(next.course);
      save('qb_course', { course: next.course, ctx });
    }
    toast('Course changes saved');
  };
  const onNext = () => {
    if (!course) return;
    const completed = prog.completedLessons ?? {};
    const courseLessons = completed[course.title] ?? [];
    if (!courseLessons.includes(li)) {
      addXP(35, 'Lesson mastered');
      quest('l');
      markProg({
        lesson: true,
        completedLessons: { ...completed, [course.title]: [...courseLessons, li] },
      });
    } else {
      markProg({ lesson: true });
    }
    const nextLesson = li < course.lessons.length - 1 ? li + 1 : course.lessons.length;
    const saved = savedList.find((s) => s.id === course.title);
    if (saved) {
      const updated = savedList.map((s) => s.id === course.title ? { ...s, lastLesson: nextLesson } : s);
      setSavedList(updated);
      save('qb_saved', updated);
    }
    if (li < course.lessons.length - 1) setLi(nextLesson);
    else setView('exam');
    window.scrollTo(0, 0);
  };

  const fail = (e: unknown, fallback: string) => setBusy({ msg: '', err: e instanceof Error ? e.message : fallback });
  const startMock = async () => {
    if (!course) return;
    setBusy({ msg: 'Writing your mock examâ€¦' });
    setView('busy');
    try {
      const items = await mockExam(ctx.text || JSON.stringify(course).slice(0, 9000));
      finishing.current = false;
      answers.current = [];
      setMock({ items, end: Date.now() + 8 * 60000 });
      setView('exam');
    } catch (e) {
      fail(e, 'Couldnâ€™t build the mock exam.');
    }
  };
  const finish = (ans: (number | null)[]) => {
    if (!course || finishing.current) return;
    finishing.current = true;
    const items = mock ? mock.items : course.exam;
    const wrong = items.map((q, i) => ({ q, a: ans[i] ?? null })).filter((x) => x.a !== x.q.answer);
    const score = items.length - wrong.length;
    const weak: string[] = [...new Set(wrong.map((x) => x.q.topic ?? 'General'))];
    const topicBuckets = new Map<string, { attempted: number; correct: number }>();
    items.forEach((question, index) => {
      const topic = (question.topic || 'General').trim().slice(0, 100);
      const bucket = topicBuckets.get(topic) ?? { attempted: 0, correct: 0 };
      bucket.attempted += 1;
      if (ans[index] === question.answer) bucket.correct += 1;
      topicBuckets.set(topic, bucket);
    });
    const topicStats = Array.from(topicBuckets, ([topic, stats]) => ({ topic, ...stats }));
    setRes({ score, total: items.length, wrong, weak });
    const item: HistItem = { title: course.title, date: new Date().toLocaleDateString('en-GB'), score, total: items.length, weak, topicStats, mock: !!mock };
    const h = [...hist, item].slice(-30);
    setHist(h);
    save('qb_hist', h);
    const rev = [...(ref.current.rev ?? [])];
    weak.forEach((w) => {
      const topicStat = topicStats.find((stat) => stat.topic === w);
      const accuracy = topicStat && topicStat.attempted ? topicStat.correct / topicStat.attempted : 0;
      const firstDelayDays = accuracy < 0.4 ? 1 : INTERVALS[0];
      const missedQuestions = wrong.filter((item) => (item.q.topic || 'General') === w).slice(0, 8).map((item) => ({
        question: item.q.q,
        options: item.q.options,
        correctAnswer: item.q.options[item.q.answer] ?? '',
        explanation: item.q.why,
        chosenAnswer: item.a === null ? null : item.q.options[item.a] ?? null,
      }));
      const existingIndex = rev.findIndex((item) => item.topic === w && item.title === course.title);
      const updatedReview = { topic: w, title: course.title, due: Date.now() + firstDelayDays * 864e5, step: 0, text: ctx.text.slice(0, 6000), missedQuestions };
      if (existingIndex >= 0) rev[existingIndex] = { ...rev[existingIndex], ...updatedReview, lastScore: undefined, lastReviewed: undefined };
      else rev.push(updatedReview);
    });
    commit({ ...ref.current, rev });
    if (score === items.length) badge('perfect');
    if (score >= Math.ceil(items.length * 0.7)) {
      badge('boss');
      markProg({ boss: true });
      const passedBefore = hist.some((entry) => entry.title === course.title && !entry.mock && entry.score >= Math.ceil(entry.total * 0.7));
      if (!mock && !passedBefore && !(ref.current.examClaims ?? []).includes(course.title)) {
        commit({ ...ref.current, examClaims: [...(ref.current.examClaims ?? []), course.title] });
        addXP(100 + score * 8, 'First boss victory');
        quest('e');
      }
    }
    setMock(null);
    setView('result');
  };
  const startRecommendedTopic = async (topic: string) => {
    const existing = (ref.current.rev ?? []).findIndex(item => item.topic.toLowerCase() === topic.toLowerCase() && item.title === (course?.title ?? 'Recommended study'));
    let index = existing;
    if (index < 0) {
      const matchingLessons = course?.lessons.filter(lesson => lesson.title.toLowerCase().includes(topic.toLowerCase()) || topic.toLowerCase().includes(lesson.title.toLowerCase())) ?? [];
      const lessonText = matchingLessons.map(lesson => `${lesson.title}\n${lesson.explain}\nExample: ${lesson.example}\n${lesson.analogy}`).join('\n\n');
      const sourceText = (lessonText || ctx.text || course?.lessons.map(lesson => `${lesson.title}\n${lesson.explain}\nExample: ${lesson.example}`).join('\n\n') || '').slice(0, 6000);
      if (!sourceText.trim()) { toast('Add course notes before starting a topic session.'); return; }
      const rev = [...(ref.current.rev ?? []), { topic, title: course?.title ?? 'Recommended study', due: Date.now(), step: 0, text: sourceText, missedQuestions: [] }];
      index = rev.length - 1;
      commit({ ...ref.current, rev });
    }
    await startReview(index);
  };
  const startReview = async (i: number) => {
    const r = ref.current.rev?.[i];
    if (!r) return;
    setBusy({ msg: 'Preparing your reviewâ€¦' });
    setView('busy');
    try {
      setQuick({ i, qs: await reviewQuiz(r.topic, r.text || ctx.text, r.missedQuestions ?? [], (r.misconceptions ?? []).filter(m => !m.masteredAt).map(m => ({ ...m, id: m.id || misconceptionId(m.question) }))) });
      setView('quick');
    } catch (e) {
      fail(e, 'Couldnâ€™t prepare the review.');
    }
  };
  const finishReview = (ans: (number | null)[]) => {
    if (!quick) return;
    const good = ans.filter((a, k) => a === quick.qs[k].answer).length;
    const accuracy = quick.qs.length ? good / quick.qs.length : 0;
    const reviewItem = ref.current.rev?.[quick.i];
    const reviewKey = `${reviewItem?.title ?? 'review'}::${reviewItem?.topic ?? quick.i}::${reviewItem?.step ?? 0}`;
    const reviewClaims = ref.current.reviewClaims ?? [];
    if (accuracy >= 0.6 && !reviewClaims.includes(reviewKey)) {
      commit({ ...ref.current, reviewClaims: [...reviewClaims, reviewKey] });
      addXP(35 + 6 * good, 'Revision progress');
    }
    const rev = [...(ref.current.rev ?? [])];
    const r = { ...rev[quick.i], lastScore: Math.round(accuracy * 100), lastReviewed: Date.now() };
    const newlyMissed = quick.qs.map((question, index) => ({ question: question.q, options: question.options, correctAnswer: question.options[question.answer] ?? '', explanation: question.why, chosenAnswer: ans[index] === null || ans[index] === undefined ? null : question.options[ans[index]!] ?? null })).filter((_, index) => ans[index] !== quick.qs[index].answer).slice(0, 8);
    const patterns = (r.misconceptions ?? []).map(pattern => ({ ...pattern, id: pattern.id || misconceptionId(pattern.question) }));
    const tested = new Map<string, boolean[]>();
    quick.qs.forEach((question, index) => {
      if (!question.misconceptionId) return;
      const answersForPattern = tested.get(question.misconceptionId) ?? [];
      answersForPattern.push(ans[index] === question.answer);
      tested.set(question.misconceptionId, answersForPattern);
    });
    const updatedPatterns = patterns.map(pattern => {
      if (pattern.masteredAt || !tested.has(pattern.id!)) return pattern;
      const passed = tested.get(pattern.id!)!.every(Boolean);
      const masterySessions = passed ? (pattern.masterySessions ?? 0) + 1 : 0;
      return { ...pattern, masterySessions, masteredAt: masterySessions >= 2 ? Date.now() : undefined };
    });
    r.misconceptions = updateMisconceptions(updatedPatterns, newlyMissed.map(({ question, chosenAnswer, correctAnswer, explanation }) => ({ question, chosenAnswer, correctAnswer, explanation })));
    const masteredNow = r.misconceptions.filter(pattern => pattern.masteredAt && !updatedPatterns.find(old => old.id === pattern.id)?.masteredAt).length;
    if (masteredNow) toast(masteredNow === 1 ? 'Gandalf: You have overcome a recurring learning trap!' : `Gandalf: You have overcome ${masteredNow} recurring learning traps!`);
    r.missedQuestions = newlyMissed.length ? newlyMissed : accuracy >= 0.8 ? [] : (r.missedQuestions ?? []);
    if (accuracy >= 0.8) {
      r.step += 1;
      if (r.step >= INTERVALS.length) rev.splice(quick.i, 1);
      else {
        r.due = Date.now() + INTERVALS[r.step] * 864e5;
        rev[quick.i] = r;
      }
    } else if (accuracy >= 0.6) {
      r.due = Date.now() + 2 * 864e5;
      rev[quick.i] = r;
    } else {
      r.step = 0;
      r.due = Date.now() + 864e5;
      rev[quick.i] = r;
    }
    commit({ ...ref.current, rev });
    setView('review');
  };

  // ---------- accounts ----------
  const startSession = () => { setView('setup'); };
  const signOut = () => { void firebaseSignOut().then(() => setAuth('landing')).catch((e: unknown) => toast(e instanceof Error ? e.message : 'Could not sign out.')); };
  const deleteAccount = async (idToken: string) => {
    const response = await fetch('/api/delete-account', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new Error(result.error || 'Account deletion failed.');
    await firebaseSignOut();
    ['qb_email','qb_player','qb_game','qb_course','qb_hist','qb_saved','qb_progress','qb_visited','qb_tutorial_seen','qb_pending_player_name'].forEach(key => window.localStorage.removeItem(key));
    setSession(false); setUserId(null); setCloudReady(false); setIsAdmin(false); setAuth('landing'); setView('setup');
  };
  const onSocial = (p: Profile) => {
    if (p.name) window.localStorage.setItem('qb_pending_player_name', p.name);
    const keep = email === p.email && player.avatar.startsWith('data:') ? player.avatar : p.picture || player.avatar || diceUrl('adventurer', randomSeeds(1)[0]);
    const next: Player = { name: p.name || p.email.split('@')[0], avatar: keep };
    setPlayer(next);
    setEmail(p.email);
    save('qb_player', next);
    save('qb_email', p.email);
    startSession();
  };
  const changePhoto = async (f: File) => {
    try {
      const next = { ...player, avatar: await resizeToAvatar(f) };
      setPlayer(next);
      save('qb_player', next);
      toast('Photo updated');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Couldnâ€™t use that image.');
    }
  };

  // ---------- navigation ----------
  const openTab = (t: Tab) => {
    setView(t);
    if (!visited.includes(t)) {
      const v = [...visited, t];
      setVisited(v);
      save('qb_visited', v);
    }
  };
  const nextLocked = TAB_ORDER.find((t) => !un[t]);
  const isTab = (TAB_ORDER as string[]).includes(view);
  // Guided tour may visit locked destinations so every spotlight can show its real page.
  const shown: View = isTab && !un[view as Tab] && !showTutorial ? 'setup' : view;
  const examItems = mock ? mock.items : course?.exam ?? [];

  const desktopPairingCode = new URLSearchParams(window.location.search).get('desktop-pair');
  if (authReady && signedIn && desktopPairingCode) {
    return <Suspense fallback={<div className="min-h-screen grid place-items-center bg-night text-gold">Opening secure device approval…</div>}>
      <DesktopPairingApproval pairingCode={desktopPairingCode} onDone={() => { const url = new URL(window.location.href); url.searchParams.delete('desktop-pair'); window.history.replaceState({}, '', url); setPreviewLanding(false); }} />
    </Suspense>;
  }

  // Wait for Firebase to restore the persisted session before choosing the public or academy screen.
  if (!authReady) {
    return <div className="min-h-screen grid place-items-center bg-night px-6 text-center text-gold" role="status"><div><div className="text-3xl">✦</div><p className="mt-3 font-semibold">Restoring your Academy session…</p></div></div>;
  }

  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center bg-night px-6 text-center text-gold" role="status"><div><div className="text-3xl">✦</div><p className="mt-3 font-semibold">Preparing the Academy…</p><p className="mt-1 text-xs text-mute">Loading this chamber</p></div></div>}>
    <>
      <CookieNotice />
      {onLanding ? (
        <Landing
          onSignUp={() => setAuth('signup')}
          onSignIn={() => setAuth('signin')}
          music={{ on: wantMusic, toggle: toggleMusic }}
          onReturnToAcademy={signedIn ? () => setPreviewLanding(false) : undefined}
        />
      ) : (
        <>
          <Header game={game} player={player} onHome={signedIn ? () => setPreviewLanding(true) : undefined} onSignOut={signedIn ? signOut : undefined} onAdmin={isAdmin ? () => setView('admin') : undefined} onSettings={signedIn ? () => setView('settings') : undefined} music={{ on: wantMusic, toggle: toggleMusic, musicVolume, sfxVolume, onMusicVolume: changeMusicVolume, onSfxVolume: changeSfxVolume }} />
          <main className={`mx-auto px-4 pb-28 sm:px-5 md:pb-16 ${
  signedIn
    ? 'max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-8'
    : 'max-w-3xl'
}`}>
            {!signedIn ? (
              auth === 'signin' ? (
                <SignIn onSocial={onSocial} onSignUp={() => setAuth('signup')} onBack={() => setAuth('landing')} />
              ) : (
                <Gate
                  onSocial={onSocial}
                  onSignIn={() => setAuth('signin')}
                  onBack={() => setAuth('landing')}
                />
              )
            ) : (
              <>
                <nav data-tour="academy-navigation" className="quest-nav lg:col-span-2" aria-label="Main navigation">
                  <div className="quest-nav-inner">
                    {([
                      ['setup', 'Learn'],
                      ['dashboard', 'Progress'],
                      ['adventure', 'Adventure'],
                      ['tutor', 'Gandalf'],
                    ] as const).map(([tab, label]) => (
                      <button key={tab} type="button" aria-current={shown === tab ? 'page' : undefined} onClick={() => { setShowMoreNav(false); openTab(tab); }} className={`quest-nav-item relative rounded-full border px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm ${shown === tab ? 'is-active' : ''}`}>
                        {label}
                        {tab !== 'setup' && !visited.includes(tab) && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-gold shadow-[0_0_10px_#e0b84a]" aria-label="New" />}
                      </button>
                    ))}
                    <button key="mivax" type="button" aria-current={shown === 'mivax' ? 'page' : undefined} onClick={() => { setShowMoreNav(false); setView('mivax'); }} className={`quest-nav-item rounded-full border px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm ${shown === 'mivax' ? 'is-active' : ''}`}>MivaX</button>
                    <button key="presence" type="button" aria-current={shown === 'presence' ? 'page' : undefined} onClick={() => { setShowMoreNav(false); setView('presence'); }} className={`quest-nav-item rounded-full border px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm ${shown === 'presence' ? 'is-active' : ''}`}>Presence</button>
                    <button type="button" aria-expanded={showMoreNav} aria-haspopup="true" aria-current={showMoreNav || (shown !== 'setup' && shown !== 'dashboard' && shown !== 'adventure' && shown !== 'tutor') ? 'page' : undefined} onClick={() => setShowMoreNav((open) => !open)} className={`quest-nav-item quest-nav-more-trigger rounded-full border px-3 py-2 text-xs font-bold sm:px-4 sm:text-sm ${showMoreNav || (shown !== 'setup' && shown !== 'dashboard' && shown !== 'adventure' && shown !== 'tutor') ? 'is-active' : ''}`}>
                      <span aria-hidden="true">☰</span> More
                    </button>
                    {nextLocked && <span className="quest-nav-unlock">🔒 {TAB_LABEL[nextLocked]} · {UNLOCK_HINT[nextLocked]}</span>}
                  </div>
                </nav>
                {showMoreNav && (
                  <div className="quest-nav-more-menu" role="menu" aria-label="More destinations">
                  {TAB_ORDER.filter((t) => !(['setup', 'dashboard', 'adventure', 'tutor'] as Tab[]).includes(t) && un[t]).map((t) => (
                <button key={t} type="button" role="menuitem" onClick={() => { setShowMoreNav(false); openTab(t); }} className={`quest-nav-more-item ${shown === t ? 'is-active' : ''}`}>
                  <span>{TAB_LABEL[t]}</span>
                  {t !== 'setup' && !visited.includes(t) && <span className="quest-nav-new-dot" aria-label="New" />}
                </button>
                  ))}
                  <button type="button" role="menuitem" onClick={() => { setShowMoreNav(false); setShowTutorial(true); }} className="quest-nav-more-item">? Take the tour</button>
                  <button type="button" role="menuitem" aria-current={shown === 'settings' ? 'page' : undefined} onClick={() => { setShowMoreNav(false); setView('settings'); }} className={`quest-nav-more-item ${shown === 'settings' ? 'is-active' : ''}`}>⚙ Settings</button>
                  {isAdmin && <button type="button" role="menuitem" onClick={() => { setShowMoreNav(false); setView('admin'); }} className={`quest-nav-more-item ${shown === 'admin' ? 'is-active' : ''}`}>Academy Command Centre</button>}
                  </div>
                )}
                <div className="min-w-0">
                {shown === 'admin' && isAdmin && <AdminDashboard />}
                {shown === 'mivax' && <div className="pt-5"><div className="mb-5"><p className="text-xs font-black uppercase tracking-[.2em] text-gold">Your academic companion</p><h1 className="mt-2 font-display text-3xl text-white sm:text-4xl">MivaX Academic Bridge</h1><p className="mt-2 max-w-2xl text-sm text-mute">Connect your Miva account to bring approved academic records and Moodle learning activity into Questborne.</p></div><MivaXPanel /></div>}
                {shown === 'presence' && <div className="pt-5"><PresencePanel /></div>}
                {shown === 'settings' && <Settings email={email} player={player} music={{ on: wantMusic, toggle: toggleMusic, musicVolume, sfxVolume, ambientStyle, onAmbientStyle: changeAmbientStyle, onMusicVolume: changeMusicVolume, onSfxVolume: changeSfxVolume }} onName={(name) => { const next = { ...player, name }; setPlayer(next); save('qb_player', next); }} onDelete={deleteAccount} onBack={() => setView('setup')} />}
                {shown === 'setup' && <><FirstQuest prog={prog} /><Setup onCourse={onCourse} /></>}
                {shown === 'dashboard' && <Dashboard game={game} hist={hist} course={course} prog={prog} player={player} onNavigate={openTab} />}
                {shown === 'adventure' && <><div className="pt-5"><p className="text-xs font-bold uppercase tracking-[.22em] text-gold">Explore the world</p><h2 className="mt-1 text-3xl sm:text-4xl">Adventure Map</h2><p className="mt-2 text-sm text-mute">Your learning journey, regions, campaign progress and daily missions.</p></div><AdventureMap game={game} course={course} prog={prog} onNavigate={openTab} /></>}
                {shown === 'quests' && <Quests game={game} player={player} onPhoto={changePhoto} onAvatar={(avatar) => { const next = { ...player, avatar }; setPlayer(next); save('qb_player', next); toast('3D avatar saved to your profile'); }} onName={(name) => { const next = { ...player, name }; setPlayer(next); save('qb_player', next); toast('Player name updated'); }} />}
                {shown === 'training' && <TrainingGrounds course={course} game={game} onReward={claimTrainingReward} />}
                {shown === 'armory' && <Armory game={game} onBuy={buyCosmetic} onEquip={equipCosmetic} />}
                {shown === 'classes' && <ClassHall game={game} onChoose={chooseClass} onUnlock={unlockSkill} />}
                {shown === 'tutor' && <Tutor course={course} notes={ctx.text} lang={ctx.lang} />}
                {shown === 'explain' && course && <Explain course={course} lang={ctx.lang} onScored={(s) => { const claims = ref.current.explainClaims ?? []; if (course && !claims.includes(course.title)) { commit({ ...ref.current, explainClaims: [...claims, course.title] }); addXP(35 + s * 5, 'First explanation mastery'); } else toast('You have already claimed explanation XP for this course. Keep practising!'); }} />}
                {shown === 'review' && <Review items={game.rev ?? []} onStart={startReview} />}
                {shown === 'saved' && <Saved items={savedList} onOpen={openSaved} onUpdate={updateSavedCourse} onDuplicate={duplicateSavedCourse} onImport={importSavedCourse} onDelete={(id) => { const l = savedList.filter((s) => s.id !== id); setSavedList(l); save('qb_saved', l); }} />}
                {shown === 'squad' && <Squad game={game} player={player} userId={userId!} course={course} onNudge={(n) => toast(`Nudge sent to ${n}`)} />}
                {shown === 'portfolio' && <Portfolio game={game} hist={hist} course={course} />}
                {shown === 'busy' && <Busy message={busy.msg} error={busy.err} onBack={() => setView('setup')} />}
                {shown === 'lesson' && course && (
                  <Lesson key={`${course.title}-${li}`} lesson={course.lessons[li]} index={li} total={course.lessons.length} title={course.title} onAnswer={onAnswer} onNext={onNext} onSave={saveOffline} />
                )}
                {shown === 'exam' && course && (
                  <section className="boss-arena mt-8" aria-label={mock ? 'Timed boss challenge' : 'Boss exam'}>
                    <div className="boss-arena-banner">
                      <div className="boss-arena-sigil" aria-hidden="true">⚔</div>
                      <p className="boss-arena-eyebrow">{mock ? 'TRAINING SIMULATION' : 'THE ACADEMY TRIAL'}</p>
                      <h2>{mock ? 'Timed Boss Challenge' : 'The Final Guardian'}</h2>
                      <p className="boss-arena-course">{course.title}</p>
                      <div className="boss-arena-divider"><span>✧</span></div>
                      <p className="boss-arena-lore">{mock ? 'A timed rehearsal. Test your preparation under pressure.' : 'Your lessons have led to this chamber. Prove your mastery and claim your victory.'}</p>
                      <div className="boss-arena-stats">
                        <span><b>{examItems.length}</b> trials</span>
                        <span><b>70%</b> to defeat</span>
                        <span><b>{mock ? 'Timed' : 'No timer'}</b> mode</span>
                      </div>
                    </div>
                    <div className="boss-arena-combat">
                      {mock && <Countdown endsAt={mock.end} onEnd={() => finish(answers.current)} />}
                      <div className="boss-arena-combat-heading"><span>GUARDIAN'S CHALLENGE</span><span>✦ {examItems.length} QUESTIONS</span></div>
                      <GuideTip>You can change an answer until you submit. Score 70% or more to defeat the boss.</GuideTip>
                      <Quiz key={mock ? 'mock' : 'boss'} items={examItems} instant={false} onChange={(a) => { answers.current = a; }} onDone={finish} doneLabel="⚔ Submit final answers" />
                    </div>
                  </section>
                )}
                {shown === 'quick' && quick && (
                  <div className="card mt-8">
                    <h2 className="text-3xl">Review: {game.rev?.[quick.i]?.topic}</h2>
                    <Quiz key={quick.i} items={quick.qs} instant sequential onDone={finishReview} doneLabel="Finish review" />
                  </div>
                )}
                {shown === 'result' && res && <Result res={res} earned={earned} onAgain={() => setView('setup')} onMock={startMock} />}
                </div>
                <Sidebar
                  game={game}
                  player={player}
                  nextUnlock={nextLocked ? TAB_LABEL[nextLocked] : undefined}
                />
              </>
            )}
          </main>
        </>
      )}
      {toasts[0] && (
        <div role="status" className="fixed bottom-6 left-1/2 z-40 w-max max-w-[90vw] -translate-x-1/2 rounded-full border-2 border-gold bg-deep px-6 py-2.5 text-center font-semibold text-white shadow-xl">
          {toasts[0]}
        </div>
      )}
      {signedIn && <Gandalf course={course} notes={ctx.text} lang={ctx.lang} view={view} playerName={player.name} reviewItems={game.rev ?? []} onNavigate={openTab} onStartTopic={startRecommendedTopic} onStartTour={() => setShowTutorial(true)} />}
      {signedIn && showTutorial && <Tutorial onClose={closeTutorial} onNavigate={openTab} />}
      {levelUp && <LevelUp n={levelUp.n} title={levelUp.title} avatar={player.avatar} onClose={() => setLevelUp(null)} />}
    </>
    </Suspense>
  );
}


