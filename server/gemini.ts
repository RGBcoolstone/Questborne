import type { GoogleGenAI } from '@google/genai';

/** A problem with a message that is safe to show the player. */
export class UserFacingError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Q = { q: string; options: string[]; answer: number; why: string; topic?: string };
type Lesson = { title: string; explain: string; example: string; analogy: string; source?: string; quiz: Q[] };
export type Course = { title: string; lessons: Lesson[]; exam: Q[] };

export const keyLooksValid = (key?: string) => !!key && key.startsWith('AIza');

const stripFences = (t: string) => t.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();

/** Calls Gemini and returns parsed JSON, with clear errors for every way it can go wrong. */
export async function generateJson(ai: GoogleGenAI, model: string, prompt: string, maxOutputTokens = 16000): Promise<unknown> {
  const r = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { responseMimeType: 'application/json', maxOutputTokens, temperature: 0.4 },
  });
  const text = r.text;
  if (!text) {
    const blocked = r.promptFeedback?.blockReason;
    const reason = r.candidates?.[0]?.finishReason;
    throw new UserFacingError(502, blocked ? `Gemini blocked that request (${blocked}). Try different notes.` : `Gemini returned no text${reason ? ` (finish reason: ${reason})` : ''}. Try again, or use shorter notes.`);
  }
  try {
    return JSON.parse(stripFences(text));
  } catch {
    throw new UserFacingError(502, 'Gemini’s reply was not valid JSON (it may have been cut off). Try again, or use shorter notes.');
  }
}

/** Turns any Gemini or network failure into a message that says what to fix. */
export function friendlyGeminiError(e: unknown, model: string): { status: number; message: string } {
  if (e instanceof UserFacingError) return { status: e.status, message: e.message };
  const raw = e instanceof Error ? e.message : String(e);
  const status = typeof (e as { status?: unknown })?.status === 'number' ? (e as { status: number }).status : 0;
  if (/API key|API_KEY_INVALID|API_KEY_/i.test(raw) || (status === 400 && /key/i.test(raw))) {
    return { status: 502, message: 'Gemini rejected the API key. Create a key in Google AI Studio (it starts with “AIza”), put it in .env as GEMINI_API_KEY, and restart the server.' };
  }
  if (status === 401 || status === 403) return { status: 502, message: 'Gemini refused the request (permission or billing). Check that your key is allowed to use the Gemini API.' };
  if (status === 404 || /not found|is not supported/i.test(raw)) {
    return { status: 502, message: `Gemini can’t use the model “${model}”. Open http://localhost:8787/api/models to see the models your key can use, then set GEMINI_MODEL in .env.` };
  }
  if (status === 429) return { status: 429, message: 'Gemini says you are over quota or going too fast. Wait a minute and try again.' };
  if (status >= 500) return { status: 503, message: 'Gemini is busy right now. Try again in a moment.' };
  if (/fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|network/i.test(raw)) return { status: 502, message: 'The server can’t reach Google. Check your internet connection or proxy.' };
  const detail = process.env.NODE_ENV === 'production' ? '' : ` (${raw.slice(0, 160)})`;
  return { status: 502, message: `Couldn’t build that${detail}.` };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const validQ = (q: any): q is Q =>
  !!q && typeof q.q === 'string' && Array.isArray(q.options) && q.options.length === 4 && q.options.every((o: unknown) => typeof o === 'string') &&
  Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3;

const s = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);

/**
 * Accepts what Gemini really returns (sometimes 2 lessons, 5 exam questions, a missing field) and
 * tidies it into the shape the app expects. Returns null only if nothing usable came back.
 */
export function normalizeCourse(raw: unknown): Course | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c = raw as any;
  if (!c || !Array.isArray(c.lessons)) return null;
  const fixQ = (q: Q): Q => ({ q: q.q, options: q.options, answer: q.answer, why: s(q.why, 'See your notes.'), topic: s(q.topic) || undefined });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lessons: Lesson[] = c.lessons.slice(0, 3).map((l: any) => ({
    title: s(l?.title, 'Lesson'), explain: s(l?.explain), example: s(l?.example), analogy: s(l?.analogy), source: s(l?.source) || undefined,
    quiz: (Array.isArray(l?.quiz) ? l.quiz.filter(validQ) : []).slice(0, 3).map(fixQ),
  })).filter((l: Lesson) => l.explain && l.quiz.length > 0);
  if (!lessons.length) return null;
  const exam = (Array.isArray(c.exam) ? c.exam.filter(validQ) : []).slice(0, 6).map(fixQ);
  const fallbackExam = lessons.flatMap((l) => l.quiz.map((q) => ({ ...q, topic: q.topic ?? l.title }))).slice(0, 6);
  return { title: s(c.title, 'Your course'), lessons, exam: exam.length >= 3 ? exam : fallbackExam };
}
