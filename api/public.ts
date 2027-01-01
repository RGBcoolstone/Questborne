import { adminServices } from './_lib/admin.js';
import { fail, generateJson, methodGuard, text, type ApiRequest, type ApiResponse } from './_lib/gemini.js';

type PublicApiResponse = ApiResponse & { setHeader(name: string, value: string): void };

export default async function handler(req: ApiRequest, res: PublicApiResponse) {
  if (req.method === 'GET') {
    try {
      const { db } = adminServices();
      const count = await db.collection('users').count().get();
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
      return res.status(200).json({ registeredStudents: count.data().count });
    } catch (error) {
      console.error('Questborne public stats unavailable:', error);
      return res.status(503).json({ registeredStudents: null });
    }
  }

  if (!methodGuard(req, res)) return;
  const action = text(req.body?.action, 30);
  if (action !== 'careers') return res.status(400).json({ error: 'Unsupported public API action.' });

  const programme = text(req.body?.programme, 120).trim();
  if (!programme) return res.status(400).json({ error: 'Enter your course or programme.' });
  try {
    const out = await generateJson(`A student is studying "${programme}". Suggest 3 realistic entry-level career roles in Nigeria or remote work. Do not invent salary figures or guarantee employment. Return JSON: { "roles": [{ "role": "...", "why": "...", "skills": ["..."] }], "next_steps": ["..."] }.`, 3000);
    const roles = Array.isArray(out.roles) ? out.roles.slice(0, 3).map((r: any) => ({
      role: text(r.role, 80), why: text(r.why, 300),
      skills: Array.isArray(r.skills) ? r.skills.filter((x: unknown) => typeof x === 'string').slice(0, 5) : [],
    })).filter((r: any) => r.role) : [];
    if (!roles.length) throw new Error('INVALID_CAREERS');
    return res.status(200).json({ roles, next_steps: Array.isArray(out.next_steps) ? out.next_steps.filter((x: unknown) => typeof x === 'string').slice(0, 5) : [] });
  } catch (error) {
    return fail(res, error, 'Could not map those career paths. Please try again.');
  }
}
