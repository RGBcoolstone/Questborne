import { adminServices } from './_lib/admin.js';

type Req = { method?: string };
type Res = { status(code: number): Res; json(body: unknown): void };

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const { db } = adminServices();
    const count = await db.collection('users').count().get();
    res.status(200).json({ registeredStudents: count.data().count });
  } catch (error) {
    console.error('Questborne public stats unavailable:', error);
    res.status(503).json({ registeredStudents: null });
  }
}
