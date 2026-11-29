export type Q = { q: string; options: string[]; answer: number; why: string; topic?: string };
export type Lesson = { title: string; explain: string; example: string; analogy: string; source?: string; quiz: Q[] };
export type Course = { title: string; lessons: Lesson[]; exam: Q[] };
export type Quests = { d: string; l: number; c: number; e: number; done: string[] };
export type Game = { xp: number; streak: number; last: string; badges: string[]; q?: Quests };
export type Player = { name: string; avatar: string };
export type ExamResult = { score: number; total: number; wrong: { q: Q; a: number | null }[]; weak: string[] };
