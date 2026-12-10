import { requireUser } from './_lib/admin.js';
import { fail, generateJson, methodGuard, text, validQuestion, type ApiRequest, type ApiResponse } from './_lib/gemini.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res)) return;
  try { await requireUser(req); } catch { return res.status(401).json({ error: 'Sign in to use the Academy tutor.' }); }
  const topic = text(req.body?.topic, 120).trim();
  const notes = text(req.body?.text, 14000).trim();
  if (!topic || notes.length < 40) { res.status(400).json({ error: 'Missing a review topic or enough study notes.' }); return; }
  try {
    const out = await generateJson(`Create exactly 4 multiple-choice spaced-revision questions on "${topic}" using ONLY the notes below. Return a JSON array of objects shaped { "q": "Question", "options": ["A","B","C","D"], "answer": 0, "why": "Explanation", "topic": "${topic}" }. Four distinct options, one correct answer, index 0-3. Notes:\\n${notes}`);
    if (!Array.isArray(out) || out.length !== 4 || !out.every(validQuestion)) throw new Error('INVALID_REVIEW');
    res.status(200).json(out);
  } catch (error) { fail(res, error, 'Could not prepare this revision set. Please try again.'); }
}
