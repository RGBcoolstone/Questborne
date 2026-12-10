import { enforceAiRateLimit, requireUser } from './_lib/admin.js';
import { fail, generateJson, methodGuard, text, validQuestion, type ApiRequest, type ApiResponse } from './_lib/gemini.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res)) return;
  const user = await requireUser(req).catch(() => null);
  if (!user) return res.status(401).json({ error: 'Sign in to use the Academy tutor.' });
  try {
    if (!(await enforceAiRateLimit(user.uid))) return res.status(429).json({ error: 'You have reached the short-term AI request limit. Please wait a minute and try again.' });
  } catch {
    return res.status(503).json({ error: 'The Academy security check is temporarily unavailable. Please try again shortly.' });
  }
  const notes = text(req.body?.text, 14000).trim();
  if (notes.length < 80) { res.status(400).json({ error: 'Add more study notes before creating a mock exam.' }); return; }
  try {
    const out = await generateJson(`Create exactly 10 multiple-choice exam questions using ONLY these study notes. Return a JSON array. Each item must be { "q": "Question", "options": ["A","B","C","D"], "answer": 0, "why": "Explanation", "topic": "Topic" }. Use exactly four distinct options and one unambiguous correct answer. Do not test facts missing from the notes. Notes:\\n${notes}`);
    if (!Array.isArray(out) || out.length !== 10 || !out.every(validQuestion)) throw new Error('INVALID_MOCK');
    res.status(200).json(out);
  } catch (error) { fail(res, error, 'Could not create the mock exam. Please try again.'); }
}
