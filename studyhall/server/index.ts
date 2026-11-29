import express from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const app = express();
app.use(express.json({ limit: '1mb' }));

const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.CLAUDE_MODEL ?? 'claude-sonnet-5-5';

app.post('/api/course', async (req, res) => {
  const { text, stuck, lang } = (req.body ?? {}) as Record<string, unknown>;
  if (typeof text !== 'string' || text.length < 80 || typeof stuck !== 'string' || !stuck.trim()) {
    return res.status(400).json({ error: 'Add your notes and say where you are stuck.' });
  }
  if (!KEY) return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY.' });

  const prompt = `You are a patient tutor for a Nigerian university student. Using ONLY the notes below, build a short course on the topic where the student is stuck.
Student is stuck on: ${stuck.slice(0, 500)}
Write explanations in: ${typeof lang === 'string' ? lang.slice(0, 30) : 'English'} (keep technical terms in English).
Return ONLY JSON: {"title":str,"lessons":[{"title":str,"explain":str,"example":str,"analogy":str (a Nigerian everyday analogy),"source":str (page or section of the notes),"quiz":[{"q":str,"options":[4 strings],"answer":0-3,"why":str}]}],"exam":[{"q":str,"options":[4 strings],"answer":0-3,"why":str,"topic":str}]}
Exactly 3 lessons, each with 3 quiz questions; an exam of 6 questions covering all lessons. Never contradict the notes.

NOTES:
${text.slice(0, 14000)}`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 6000, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) throw new Error(`Anthropic ${r.status}`);
    const d = (await r.json()) as { content?: { text?: string }[] };
    const out = (d.content ?? []).map((b) => b.text ?? '').join('');
    res.json(JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)));
  } catch {
    res.status(502).json({ error: 'Couldn’t build the course. Try again.' });
  }
});

const GOOGLE_ID = process.env.GOOGLE_CLIENT_ID;
const APPLE_ID = process.env.APPLE_CLIENT_ID;
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const appleKeys = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

/** Verifies a Google ID token (signature, issuer, audience) and returns the profile. */
app.post('/api/auth/google', async (req, res) => {
  if (!GOOGLE_ID) return res.status(500).json({ error: 'Server is missing GOOGLE_CLIENT_ID.' });
  const { credential } = (req.body ?? {}) as { credential?: unknown };
  if (typeof credential !== 'string') return res.status(400).json({ error: 'Missing credential.' });
  try {
    const { payload } = await jwtVerify(credential, googleKeys, { issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: GOOGLE_ID });
    if (!payload.email || payload.email_verified === false) throw new Error('unverified email');
    res.json({ email: String(payload.email).toLowerCase(), name: String(payload.name ?? ''), picture: String(payload.picture ?? '') });
  } catch {
    res.status(401).json({ error: 'Google sign-in failed. Try again.' });
  }
});

/** Verifies a Sign in with Apple identity token. Apple only sends the name the first time. */
app.post('/api/auth/apple', async (req, res) => {
  if (!APPLE_ID) return res.status(500).json({ error: 'Server is missing APPLE_CLIENT_ID.' });
  const { idToken, name } = (req.body ?? {}) as { idToken?: unknown; name?: unknown };
  if (typeof idToken !== 'string') return res.status(400).json({ error: 'Missing token.' });
  try {
    const { payload } = await jwtVerify(idToken, appleKeys, { issuer: 'https://appleid.apple.com', audience: APPLE_ID });
    if (!payload.email) throw new Error('no email');
    res.json({ email: String(payload.email).toLowerCase(), name: typeof name === 'string' ? name.slice(0, 40) : '' });
  } catch {
    res.status(401).json({ error: 'Apple sign-in failed. Try again.' });
  }
});

app.listen(8787, () => console.log('API on http://localhost:8787'));
