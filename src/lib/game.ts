import type { Game, Quests, WeeklyQuests } from '../types';

export const RANKS = ['Rookie', 'Apprentice', 'Scholar', 'Strategist', 'Master', 'Legend'];
export const AVATARS = ['🦁', '🦅', '🐆', '🦊', '🐢', '🦉'];
export const BADGES: Record<string, string> = {
  first: 'First Course',
  perfect: 'Perfect Exam',
  streak3: '3-Day Streak',
  scholar: 'Scholar (Level 3)',
  combo5: 'Combo x5',
  quests: 'Quest Master',
  boss: 'Boss Slayer',
};
export type QKey = 'l' | 'c' | 'e';
export const QUESTS: { k: QKey; title: string; n: number; xp: number }[] = [
  { k: 'l', title: 'Finish 1 lesson', n: 1, xp: 45 },
  { k: 'c', title: 'Get 5 first-time answers right', n: 5, xp: 50 },
  { k: 'e', title: 'Defeat a boss exam', n: 1, xp: 75 },
];

export const level = (xp: number) => {
  const n = Math.floor(xp / 150) + 1;
  return { n, title: RANKS[Math.min(n - 1, RANKS.length - 1)], into: xp % 150, pct: ((xp % 150) / 150) * 100 };
};

const day = (d = new Date()) => d.toLocaleDateString('en-CA');

/** Adds XP, handles the daily streak bonus, level-ups and automatic badges. */
export function applyXP(g: Game, amount: number) {
  const today = day();
  const yesterday = day(new Date(Date.now() - 864e5));
  const next: Game = { ...g, badges: [...g.badges] };
  let gained = amount;
  let bonus = false;
  if (g.last !== today) {
    next.streak = g.last === yesterday ? g.streak + 1 : 1;
    next.last = today;
    gained += 10;
    bonus = true;
  }
  next.xp = g.xp + gained;
  const earned: string[] = [];
  const give = (id: string) => {
    if (!next.badges.includes(id)) {
      next.badges.push(id);
      earned.push(id);
    }
  };
  if (next.streak >= 3) give('streak3');
  if (level(next.xp).n >= 3) give('scholar');
  return { game: next, gained, bonus, earned, leveledUp: level(next.xp).n > level(g.xp).n };
}

/** Today's quest progress; resets automatically each day. */
export const questsFor = (g: Game): Quests => (g.q && g.q.d === day() ? g.q : { d: day(), l: 0, c: 0, e: 0, done: [] });

export function tickQuest(g: Game, k: QKey) {
  const cur = questsFor(g);
  const q: Quests = { ...cur, done: [...cur.done] };
  q[k] += 1;
  const finished = QUESTS.filter((x) => x.k === k && q[k] >= x.n && !q.done.includes(x.k));
  finished.forEach((x) => q.done.push(x.k));
  return { game: { ...g, q }, finished };
}


export const WEEKLY_QUESTS: { k: QKey; title: string; n: number; xp: number }[] = [
  { k: 'l', title: 'Complete 5 lessons', n: 5, xp: 125 },
  { k: 'c', title: 'Answer 25 new questions correctly', n: 25, xp: 175 },
  { k: 'e', title: 'Defeat 2 different boss exams', n: 2, xp: 200 },
];

export const weekKey = (date = new Date()) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const weekday = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};

export const weeklyFor = (g: Game): WeeklyQuests =>
  g.weekly?.w === weekKey() ? g.weekly : { w: weekKey(), l: 0, c: 0, e: 0, done: [], bonusClaimed: false };

export function tickWeekly(g: Game, k: QKey) {
  const weekly = weeklyFor(g);
  const next: WeeklyQuests = { ...weekly, done: [...weekly.done], [k]: weekly[k] + 1 };
  const finished = WEEKLY_QUESTS.filter((item) => item.k === k && next[item.k] >= item.n && !next.done.includes(item.k));
  finished.forEach((item) => next.done.push(item.k));
  const bonus = next.done.length === WEEKLY_QUESTS.length && !next.bonusClaimed;
  if (bonus) next.bonusClaimed = true;
  return { game: { ...g, weekly: next }, finished, bonus };
}
