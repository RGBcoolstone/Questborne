import { adminServices, requireAdmin } from './_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; query?: Record<string, string | string[] | undefined> };
type Res = { status(code: number): Res; json(body: unknown): void };

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    await requireAdmin(req);
    if (req.query?.check === '1') return res.status(200).json({ authorized: true });
    const { db } = adminServices();
    const snapshot = await db.collection('users').orderBy('updatedAt', 'desc').limit(100).get();
    const students = snapshot.docs.map(doc => {
      const data = doc.data();
      const profile = data.profile || {};
      const state = data.state || {};
      const game = state.game || {};
      const course = state.course || null;
      const history = Array.isArray(state.hist) ? state.hist : [];
      return {
        id: doc.id,
        name: String(profile.name || 'Student').slice(0, 80),
        email: String(profile.email || '').slice(0, 160),
        xp: Number(game.xp || 0),
        streak: Number(game.streak || 0),
        courseCount: (Array.isArray(state.savedList) ? state.savedList.length : 0) + (course ? 1 : 0),
        examCount: history.length,
        lastActive: data.updatedAt?.toDate?.()?.toISOString?.() || null,
      };
    });
    const total = await db.collection('users').count().get();
    const activeSince = new Date(Date.now() - 7 * 86400000);
    const activeStudents = snapshot.docs.filter(doc => {
      const date = doc.data().updatedAt?.toDate?.();
      return date && date >= activeSince;
    }).length;
    const totalExams = students.reduce((sum, student) => sum + student.examCount, 0);
    const totalCourses = students.reduce((sum, student) => sum + student.courseCount, 0);
    return res.status(200).json({
      totalStudents: total.data().count,
      activeStudentsLast7Days: activeStudents,
      coursesCreatedInLatest100: totalCourses,
      examsInLatest100: totalExams,
      students,
      listLimit: 100,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHENTICATED' || message.includes('auth/')) return res.status(401).json({ error: 'Please sign in again.' });
    if (message === 'FORBIDDEN') return res.status(403).json({ error: 'This account is not authorised as an academy administrator.' });
    console.error('Questborne admin endpoint failed:', error);
    return res.status(503).json({ error: 'Admin analytics are not configured. Add the Firebase Admin service account and admin email allowlist in Vercel.' });
  }
}
