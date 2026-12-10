import { enforceAiRateLimit, requireUser } from './_lib/admin.js';
import { fail, generateJson, methodGuard, text, type ApiRequest, type ApiResponse } from './_lib/gemini.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!methodGuard(req, res)) return;
  const user = await requireUser(req).catch(() => null);
  if (!user) return res.status(401).json({ error: 'Sign in to use the Academy tutor.' });
  try {
    if (!(await enforceAiRateLimit(user.uid))) return res.status(429).json({ error: 'You have reached the short-term AI request limit. Please wait a minute and try again.' });
  } catch {
    return res.status(503).json({ error: 'The Academy security check is temporarily unavailable. Please try again shortly.' });
  }
  const title = text(req.body?.title, 200);
  const lesson = text(req.body?.lesson, 4000);
  const answer = text(req.body?.answer, 3000).trim();
  const lang = text(req.body?.lang, 30) || 'English';
  if (!lesson || answer.length < 20) { res.status(400).json({ error: 'Write at least a couple of sentences explaining the idea in your own words.' }); return; }
  try {
    const out = await generateJson(`Act as a supportive but rigorous tutor. Compare the student's explanation with the lesson, identify accurate understanding and gaps, and give actionable feedback in ${lang}. Keep technical terms in English. Return JSON only: { "score": 0, "right": ["..."], "missing": ["..."], "misconceptions": ["..."], "tip": "..." }. Score is an integer from 0 to 10. Do not award points for claims unsupported by the lesson. Lesson: ${title}\\n${lesson}\\nStudent explanation: ${answer}`, 2500);
    res.status(200).json({
      score: Math.max(0, Math.min(10, Math.round(Number(out.score) || 0))),
      right: Array.isArray(out.right) ? out.right.filter((x: unknown) => typeof x === 'string').slice(0, 6) : [],
      missing: Array.isArray(out.missing) ? out.missing.filter((x: unknown) => typeof x === 'string').slice(0, 6) : [],
      misconceptions: Array.isArray(out.misconceptions) ? out.misconceptions.filter((x: unknown) => typeof x === 'string').slice(0, 6) : [],
      tip: text(out.tip, 300),
    });
  } catch (error) { fail(res, error, 'Could not check that explanation. Please try again.'); }
}
