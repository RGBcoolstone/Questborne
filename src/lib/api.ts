import type { Brief, CareerMap, Course, Q } from '../types';
import { auth } from './firebase';

async function ensureServerSession() {
  const user = auth.currentUser;
  if (!user) throw new Error('Your sign-in session has expired. Sign in again to continue.');
  const idToken = await user.getIdToken();
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const result = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(result.error || 'Could not refresh your secure session. Sign in again.');
}

async function post<T>(path: string, body: unknown): Promise<T> {
  await ensureServerSession();
  const r = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? 'Something went wrong.');
  return d as T;
}

export async function buildCourse(p: { text: string; stuck: string; lang: string }): Promise<Course> {
  const d = await post<Course>('/api/course', p);
  if (!Array.isArray(d.lessons) || !Array.isArray(d.exam)) throw new Error('Unexpected response. Try again.');
  return d;
}
export const mockExam = (text: string) => post<Q[]>('/api/mock', { text });
export const reviewQuiz = (topic: string, text: string, missedQuestions: { question: string; options: string[]; correctAnswer: string; explanation: string; chosenAnswer: string | null }[] = [], misconceptions: { id?: string; question: string; chosenAnswer: string | null; correctAnswer: string; explanation: string; occurrences: number; lastSeen: number; masterySessions?: number; masteredAt?: number }[] = []) => post<Q[]>('/api/learning', { action: 'review', topic, text, missedQuestions, misconceptions });
export const explainBack = (p: { title: string; lesson: string; answer: string; lang: string }) => post<Brief>('/api/learning', { ...p, action: 'explain' });
export const careerPaths = (programme: string) => post<CareerMap>('/api/public', { action: 'careers', programme });

export type TutorReply = { answer: string; followUp: string };
export type TutorTurn = { role: 'user' | 'assistant'; text: string };
export type TutorMode = 'chat' | 'explain' | 'example' | 'quiz' | 'summary';
export const askTutor = (p: { title: string; notes: string; question: string; mode?: TutorMode; history?: TutorTurn[]; lang: string; learningContext?: { accuracy: number | null; trend: string; weakTopics: string[]; strengths: string[] }; mivaContext?: { programme?: string; level?: string; cgpa?: number | string | null; currentGpa?: number | string | null; semester?: string; courses?: { code: string; name: string }[]; moodleCourses?: string[] } }) => post<TutorReply>('/api/tutor', p);
export async function extractOfficeText(file: File): Promise<{ text: string; truncated: boolean }> {
  if (file.size > 3 * 1024 * 1024) throw new Error('Keep Word and PowerPoint files under 3 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return post<{ text: string; truncated: boolean }>('/api/extract_office', {
    filename: file.name,
    data: btoa(binary),
  });
}


export type LearningInsights = {
  hasData: boolean;
  message: string;
  overallPercent: number | null;
  attempts: number;
  trend: string;
  strengths: string[];
  weakTopics: { topic: string; misses: number; priority: string }[];
  plan: { day: string; focus: string; duration: string }[];
  recentResults?: { title: string; date: string; percent: number }[];
  topicMastery?: { topic: string; accuracy: number; attempted: number; sessions: number; change: number; level: string }[];
  recommendations?: { topic: string; reason: string; priority: string }[];
};
export const analyseLearningProgress = () =>
  post<LearningInsights>('/api/learning_insights', {});
