import type { Course } from '../types';

export async function buildCourse(p: { text: string; stuck: string; lang: string }): Promise<Course> {
  const r = await fetch('/api/course', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? 'Something went wrong.');
  if (!Array.isArray(d.lessons) || !Array.isArray(d.exam)) throw new Error('Unexpected response. Try again.');
  return d as Course;
}
