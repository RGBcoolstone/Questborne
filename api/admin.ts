import { adminServices, requireAdmin } from './_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; query?: Record<string, string | string[] | undefined> };
type Res = { status(code: number): Res; json(body: unknown): void };

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    await requireAdmin(req);
    if (req.query?.check === '1') return res.status(200).json({ authorized: true });
    const { db } = adminServices();
    const total = await db.collection('users').count().get();
    return res.status(200).json({ totalStudents: total.data().count });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHENTICATED' || message.includes('auth/')) return res.status(401).json({ error: 'Please sign in again.' });
    if (message === 'FORBIDDEN') return res.status(403).json({ error: 'This account is not authorised as an academy administrator.' });
    console.error('Questborne admin endpoint failed:', error);
    return res.status(503).json({ error: 'Admin analytics are not configured. Add the Firebase Admin service account and admin email allowlist in Vercel.' });
  }
}
