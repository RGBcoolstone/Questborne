import express from 'express';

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

app.listen(8787, () => console.log('API on http://localhost:8787'));
