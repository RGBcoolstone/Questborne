import type { Game } from '../types';

export const TITLES = ['Fresher', 'Course Rep', 'Scholar', 'Dean’s Lister', 'Valedictorian', 'Professor'];
export const BADGES: Record<string, string> = {
  first: 'First Course',
  perfect: 'Perfect Exam',
  streak3: '3-Day Streak',
  scholar: 'Scholar (Level 3)',
};

export const level = (xp: number) => {
  const n = Math.floor(xp / 150) + 1;
  return { n, title: TITLES[Math.min(n - 1, TITLES.length - 1)], into: xp % 150, pct: ((xp % 150) / 150) * 100 };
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
