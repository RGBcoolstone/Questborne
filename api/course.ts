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
  const mode = (req as ApiRequest & { query?: Record<string, string | string[] | undefined> }).query?.mode;
  const notes = text(req.body?.text, 14000).trim();
  if (mode === 'mock') {
    if (notes.length < 80) { res.status(400).json({ error: 'Add more study notes before creating a mock exam.' }); return; }
    try {
      const out = await generateJson(`Create exactly 10 multiple-choice exam questions using ONLY these study notes. Return a JSON array. Each item must be { "q": "Question", "options": ["A","B","C","D"], "answer": 0, "why": "Explanation", "topic": "Topic" }. Use exactly four distinct options and one unambiguous correct answer. Do not test facts missing from the notes. Notes:\\n${notes}`);
      if (!Array.isArray(out) || out.length !== 10 || !out.every(validQuestion)) throw new Error('INVALID_MOCK');
      res.status(200).json(out);
    } catch (error) { fail(res, error, 'Could not create the mock exam. Please try again.'); }
    return;
  }
  const stuck = text(req.body?.stuck, 500).trim();
  const lang = text(req.body?.lang, 30).trim() || 'English';
  if (notes.length < 80 || !stuck) {
    res.status(400).json({ error: 'Add at least a short paragraph of notes and tell the tutor where you are stuck.' });
    return;
  }

  try {
    const course = await generateJson(`You are a patient, precise tutor helping a Nigerian university student learn from their own study material.

Create a focused mini-course based ONLY on the notes provided. Address the student's difficulty directly. Explain in ${lang}, while retaining standard English technical terms.

Return one JSON object with exactly this structure:
{
  "title": "Specific course title",
  "lessons": [
    {
      "title": "Lesson title",
      "explain": "Clear step-by-step explanation with definitions",
      "example": "A worked example grounded in the notes",
      "analogy": "A simple everyday analogy relevant to a Nigerian learner",
      "source": "A short section heading or phrase from the supplied notes, or empty string if not identifiable",
      "quiz": [
        { "q": "Question", "options": ["A", "B", "C", "D"], "answer": 0, "why": "Why the answer is correct" }
      ]
    }
  ],
  "exam": [
    { "q": "Question", "options": ["A", "B", "C", "D"], "answer": 0, "why": "Explanation", "topic": "Topic tested" }
  ]
}

NON-NEGOTIABLE:
- Exactly 3 lessons, in a sensible learning order.
- Exactly 3 quiz questions per lesson and exactly 6 boss-exam questions.
- Every question has 4 distinct options and one unambiguous correct answer (answer is index 0-3).
- Teach before testing: lessons progress from foundational understanding to application.
- Each lesson explanation must be substantial: target 180-250 words, normally 3-5 clear paragraphs.
- Start with a plain-language definition, then explain how or why the concept works in a logical sequence.
- Break complex processes into numbered steps when appropriate; define unfamiliar terms before using them.
- Include important details, conditions, formulas and distinctions present in the notes; do not skip key reasoning.
- The worked example should target 100-150 words and show the method or reasoning step by step.
- The analogy should target 50-80 words, use a familiar everyday situation, and explain where the comparison stops being accurate.
- Each quiz explanation should explain why the correct answer is right and address a tempting wrong choice when useful.
- Avoid repetition, padding, unexplained jargon and one-sentence explanations. Make lessons useful for revision and exam preparation.
- Use examples and explanations, not vague summaries or filler.
- Do not invent facts, definitions, page numbers, references or topics absent from the notes.
- If the notes do not contain enough information to answer the student's stuck point, say so honestly in the lesson explanation and teach only what the notes support.
- Return valid JSON only, without Markdown fences.

STUDENT'S DIFFICULTY:
${stuck}

STUDY NOTES:
${notes}`);

    if (!course || typeof course.title !== 'string' || !Array.isArray(course.lessons) ||
      course.lessons.length !== 3 || !Array.isArray(course.exam) || course.exam.length !== 6) {
      throw new Error('INVALID_COURSE_SHAPE');
    }
    for (const lesson of course.lessons) {
      if (typeof lesson.title !== 'string' || typeof lesson.explain !== 'string' ||
        typeof lesson.example !== 'string' || typeof lesson.analogy !== 'string' ||
        !Array.isArray(lesson.quiz) || lesson.quiz.length !== 3 ||
        !lesson.quiz.every(validQuestion)) throw new Error('INVALID_LESSON_SHAPE');
    }
    if (!course.exam.every(validQuestion)) throw new Error('INVALID_EXAM_SHAPE');
    res.status(200).json(course);
  } catch (error) {
    fail(res, error, 'Gemini could not build a complete course from those notes. Try shorter, clearer notes or try again.');
  }
}
