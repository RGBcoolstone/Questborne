
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { registerFeatures } from './features';

const app = express();
app.use(express.json({ limit: '1mb' }));

const KEY = process.env.GEMINI_API_KEY?.trim();

if (KEY && !KEY.startsWith('AIza') && !KEY.startsWith('AQ.')) {
  console.warn('GEMINI_API_KEY has an unrecognised format. Google AI Studio keys may start with AIza or AQ.');
}
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-3.8-flash';

const ai = KEY ? new GoogleGenAI({ apiKey: KEY }) : null;

app.post('/api/course', async (req, res) => {
  const { text, stuck, lang } = (req.body ?? {}) as Record<string, unknown>;

  if (
    typeof text !== 'string' ||
    text.length < 80 ||
    typeof stuck !== 'string' ||
    !stuck.trim()
  ) {
    return res.status(400).json({
      error: 'Add your notes and say where you are stuck.',
    });
  }

  if (!ai) {
    return res.status(500).json({
      error: 'Server is missing GEMINI_API_KEY.',
    });
  }

  const prompt = `You are a patient tutor for a Nigerian university student.

Using ONLY the supplied notes, build a short course on the topic where the student is stuck.

Student is stuck on: ${stuck.slice(0, 500)}

Write explanations in: ${
    typeof lang === 'string' ? lang.slice(0, 30) : 'English'
  } (keep technical terms in English).

Return a JSON object with exactly this structure:

{
  "title": "Course title",
  "lessons": [
    {
      "title": "Lesson title",
      "explain": "Clear explanation",
      "example": "Practical example",
      "analogy": "A Nigerian everyday analogy",
      "source": "Page or section of the notes",
      "quiz": [
        {
          "q": "Question",
          "options": ["A", "B", "C", "D"],
          "answer": 0,
          "why": "Explanation"
        }
      ]
    }
  ],
  "exam": [
    {
      "q": "Exam question",
      "options": ["A", "B", "C", "D"],
      "answer": 0,
      "why": "Explanation",
      "topic": "Topic tested"
    }
  ]
}

STRICT REQUIREMENTS:
- Exactly 3 lessons.
- Exactly 3 quiz questions per lesson.
- Exactly 6 exam questions covering all lessons.
- Every question must have exactly 4 options.
- Answers must be integer indices from 0 to 3.
- Never contradict the supplied notes.
- Do not invent source page numbers.
- If a detail is not covered by the notes, do not present it as a fact.
- Return valid JSON only. No Markdown fences or extra commentary.

NOTES:
${text.slice(0, 14000)}`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        maxOutputTokens: 6000,
        temperature: 0.4,
      },
    });

    const output = response.text;

    if (!output) {
      throw new Error('Gemini returned an empty response.');
    }

    const course = JSON.parse(output);

    if (
      !course ||
      typeof course.title !== 'string' ||
      !Array.isArray(course.lessons) ||
      course.lessons.length !== 3 ||
      !Array.isArray(course.exam) ||
      course.exam.length !== 6
    ) {
      throw new Error('Gemini returned an invalid course structure.');
    }

    for (const lesson of course.lessons) {
      if (
        !Array.isArray(lesson.quiz) ||
        lesson.quiz.length !== 3 ||
        lesson.quiz.some(
          (q: any) =>
            !Array.isArray(q.options) ||
            q.options.length !== 4 ||
            !Number.isInteger(q.answer) ||
            q.answer < 0 ||
            q.answer > 3
        )
      ) {
        throw new Error('Invalid lesson quiz structure.');
      }
    }

    res.json(course);
  } catch (error) {
    console.error('Gemini course generation failed:', error);

    res.status(502).json({
      error: 'Could not build the course. Please try again.',
    });
  }
});

// Mock exam, spaced review, explain-it-back and career paths
registerFeatures(app, ai, MODEL);

// Google and Apple authentication

const GOOGLE_ID = process.env.GOOGLE_CLIENT_ID;
const APPLE_ID = process.env.APPLE_CLIENT_ID;

const googleKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs')
);

const appleKeys = createRemoteJWKSet(
  new URL('https://appleid.apple.com/auth/keys')
);

/** Verifies a Google ID token. */
app.post('/api/auth/google', async (req, res) => {
  if (!GOOGLE_ID) {
    return res.status(500).json({
      error: 'Server is missing GOOGLE_CLIENT_ID.',
    });
  }

  const { credential } = (req.body ?? {}) as {
    credential?: unknown;
  };

  if (typeof credential !== 'string') {
    return res.status(400).json({
      error: 'Missing credential.',
    });
  }

  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      issuer: [
        'https://accounts.google.com',
        'accounts.google.com',
      ],
      audience: GOOGLE_ID,
    });

    if (!payload.email || payload.email_verified === false) {
      throw new Error('Unverified email.');
    }

    res.json({
      email: String(payload.email).toLowerCase(),
      name: String(payload.name ?? ''),
      picture: String(payload.picture ?? ''),
    });
  } catch {
    res.status(401).json({
      error: 'Google sign-in failed. Try again.',
    });
  }
});

/** Verifies an Apple identity token. */
app.post('/api/auth/apple', async (req, res) => {
  if (!APPLE_ID) {
    return res.status(500).json({
      error: 'Server is missing APPLE_CLIENT_ID.',
    });
  }

  const { idToken, name } = (req.body ?? {}) as {
    idToken?: unknown;
    name?: unknown;
  };

  if (typeof idToken !== 'string') {
    return res.status(400).json({
      error: 'Missing token.',
    });
  }

  try {
    const { payload } = await jwtVerify(idToken, appleKeys, {
      issuer: 'https://appleid.apple.com',
      audience: APPLE_ID,
    });

    if (!payload.email) {
      throw new Error('No email.');
    }

    res.json({
      email: String(payload.email).toLowerCase(),
      name: typeof name === 'string' ? name.slice(0, 40) : '',
    });
  } catch {
    res.status(401).json({
      error: 'Apple sign-in failed. Try again.',
    });
  }
});

app.listen(8787, () => {
  console.log(`Questborne API running on http://localhost:8787`);
});
