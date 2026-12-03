import type { Express, Response } from 'express';
import type { GoogleGenAI } from '@google/genai';

type Q = { q: string; options: string[]; answer: number; why: string; topic?: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const validQ = (q: any): q is Q =>
  !!q && typeof q.q === 'string' && Array.isArray(q.options) && q.options.length === 4 &&
  Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3 && typeof q.why === 'string';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const strings = (v: unknown, max = 6) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, max).map((x) => x.slice(0, 300)) : []);

/** Extra Gemini-powered routes: mock exam, spaced review, explain-it-back, career paths. */
export function registerFeatures(app: Express, ai: GoogleGenAI | null, model: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function askJson(prompt: string): Promise<any> {
    if (!ai) throw new Error('missing key');
    const r = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: 'application/json', maxOutputTokens: 6000, temperature: 0.4 },
    });
    if (!r.text) throw new Error('empty response');
    return JSON.parse(r.text);
  }
  const noKey = (res: Response) => res.status(500).json({ error: 'Server is missing GEMINI_API_KEY.' });
  const failed = (res: Response, what: string) => res.status(502).json({ error: `Couldn’t ${what}. Please try again.` });

  const QUESTION_SHAPE = '{"q":"Question","options":["A","B","C","D"],"answer":0,"why":"Short reason","topic":"Short topic name"}';

  app.post('/api/mock', async (req, res) => {
    const text = str(req.body?.text, 14000);
    if (text.length < 80) return res.status(400).json({ error: 'No notes to build a mock exam from.' });
    if (!ai) return noKey(res);
    try {
      const out = await askJson(`Write a 10-question multiple-choice exam using ONLY the notes below. Never contradict the notes.
Return ONLY a JSON array of exactly 10 objects shaped like ${QUESTION_SHAPE}. Each has exactly 4 options and "answer" is an index 0-3.

NOTES:
${text}`);
      const qs = (Array.isArray(out) ? out : []).filter(validQ);
      if (qs.length < 5) throw new Error('too few valid questions');
      res.json(qs);
    } catch (e) {
      console.error('mock exam failed:', e);
      failed(res, 'build the mock exam');
    }
  });

  app.post('/api/review', async (req, res) => {
    const topic = str(req.body?.topic, 120);
    const text = str(req.body?.text, 14000);
    if (!topic || text.length < 40) return res.status(400).json({ error: 'Missing topic or notes.' });
    if (!ai) return noKey(res);
    try {
      const out = await askJson(`Write 4 multiple-choice questions on the topic "${topic}" using ONLY the notes below.
Return ONLY a JSON array of exactly 4 objects shaped like ${QUESTION_SHAPE}. Each has exactly 4 options and "answer" is an index 0-3.

NOTES:
${text}`);
      const qs = (Array.isArray(out) ? out : []).filter(validQ);
      if (!qs.length) throw new Error('no valid questions');
      res.json(qs);
    } catch (e) {
      console.error('review failed:', e);
      failed(res, 'prepare the review');
    }
  });

  app.post('/api/explain', async (req, res) => {
    const title = str(req.body?.title, 200);
    const lesson = str(req.body?.lesson, 4000);
    const answer = str(req.body?.answer, 3000);
    const lang = str(req.body?.lang, 30) || 'English';
    if (!lesson || answer.trim().length < 20) return res.status(400).json({ error: 'Say a bit more first.' });
    if (!ai) return noKey(res);
    try {
      const out = await askJson(`A student explained a concept in their own words. Compare it with the lesson. Be kind and specific.
Reply in ${lang} (keep technical terms in English).
Return ONLY JSON: {"score":0-10,"right":["..."],"missing":["..."],"misconceptions":["..."],"tip":"one short tip"}

LESSON: ${title}
${lesson}

STUDENT EXPLANATION:
${answer}`);
      res.json({
        score: Math.max(0, Math.min(10, Math.round(Number(out.score) || 0))),
        right: strings(out.right), missing: strings(out.missing), misconceptions: strings(out.misconceptions), tip: str(out.tip, 300),
      });
    } catch (e) {
      console.error('explain failed:', e);
      failed(res, 'check that explanation');
    }
  });

  app.post('/api/careers', async (req, res) => {
    const programme = str(req.body?.programme, 120).trim();
    if (!programme) return res.status(400).json({ error: 'Enter your course or programme.' });
    if (!ai) return noKey(res);
    try {
      const out = await askJson(`A student is studying "${programme}". Suggest 3 realistic entry-level job roles in Nigeria or remote. Do not give salary figures.
Return ONLY JSON: {"roles":[{"role":"...","why":"...","skills":["..."]}],"next_steps":["..."]}`);
      const roles = (Array.isArray(out.roles) ? out.roles : []).slice(0, 3).map((r: { role?: unknown; why?: unknown; skills?: unknown }) => ({
        role: str(r.role, 80), why: str(r.why, 300), skills: strings(r.skills, 5),
      })).filter((r: { role: string }) => r.role);
      if (!roles.length) throw new Error('no roles');
      res.json({ roles, next_steps: strings(out.next_steps, 5) });
    } catch (e) {
      console.error('careers failed:', e);
      failed(res, 'map careers');
    }
  });
}
