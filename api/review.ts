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
  const topic = text(req.body?.topic, 120).trim();
  const notes = text(req.body?.text, 14000).trim();
  const rawMisses = Array.isArray(req.body?.missedQuestions) ? req.body.missedQuestions.slice(0, 8) : [];
  const missedQuestions = rawMisses.map((item: unknown) => {
    if (!item || typeof item !== 'object') return null;
    const value = item as Record<string, unknown>;
    const options = Array.isArray(value.options) ? value.options.slice(0, 4).map((option) => text(option, 240)) : [];
    return {
      question: text(value.question, 500),
      options,
      correctAnswer: text(value.correctAnswer, 240),
      explanation: text(value.explanation, 700),
      chosenAnswer: value.chosenAnswer === null ? null : text(value.chosenAnswer, 240),
    };
  }).filter((item): item is { question: string; options: string[]; correctAnswer: string; explanation: string; chosenAnswer: string | null } =>
    !!item && !!item.question && !!item.correctAnswer && item.options.length >= 2,
  );
  if (!topic || notes.length < 40) { res.status(400).json({ error: 'Missing a review topic or enough study notes.' }); return; }
  try {
    const focus = missedQuestions.length
      ? `Prior missed questions and the concepts they test (diagnostic evidence; write fresh questions, do not copy them verbatim): ${JSON.stringify(missedQuestions)}`
      : 'No saved missed questions. Reinforce the core ideas in the topic.';
    const out = await generateJson(`Create exactly 4 multiple-choice spaced-revision questions on "${topic}" using ONLY the notes below. ${focus} Prioritise the specific concepts behind the learner's mistakes. If a chosen answer is shown, address the misconception it reveals without repeating the same question. Return a JSON array of objects shaped { "q": "Question", "options": ["A","B","C","D"], "answer": 0, "why": "Explanation", "topic": "${topic}" }. Four distinct options, one correct answer, index 0-3. Notes:\\n${notes}`);
    if (!Array.isArray(out) || out.length !== 4 || !out.every(validQuestion)) throw new Error('INVALID_REVIEW');
    res.status(200).json(out);
  } catch (error) { fail(res, error, 'Could not prepare this revision set. Please try again.'); }
}
