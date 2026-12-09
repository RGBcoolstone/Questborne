import type { Brief, CareerMap, Course, Q } from '../types';

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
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
export const reviewQuiz = (topic: string, text: string) => post<Q[]>('/api/review', { topic, text });
export const explainBack = (p: { title: string; lesson: string; answer: string; lang: string }) => post<Brief>('/api/explain', p);
export const careerPaths = (programme: string) => post<CareerMap>('/api/careers', { programme });

export type TutorReply = { answer: string; followUp: string };
export const askTutor = (p: { title: string; notes: string; question: string; lang: string }) => post<TutorReply>('/api/tutor', p);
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

