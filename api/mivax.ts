import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'node:crypto';
import { adminServices, requireUser } from './_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; body?: unknown };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };

const API_BASE = (process.env.MIVAX_API_BASE || 'https://mivax.marvelly.com.ng').replace(/\/+$/, '');
const SESSION_RE = /^[A-Za-z0-9_-]{20,200}$/;
const collection = '_privateMivaXConnections';

function encryptionKey() {
  const secret = process.env.MIVAX_SESSION_ENCRYPTION_SECRET;
  if (!secret || secret.length < 32) throw new Error('MIVAX_SESSION_ENCRYPTION_SECRET must be at least 32 characters.');
  return createHash('sha256').update(secret, 'utf8').digest();
}
function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return { ciphertext: ciphertext.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64') };
}
function decrypt(record: { ciphertext: string; iv: string; tag: string }) {
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(record.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(record.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(record.ciphertext, 'base64')), decipher.final()]).toString('utf8');
}
async function upstream(path: string, sessionId: string) {
  const response = await fetch(`${API_BASE}/${path}/${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(18000),
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(response.status === 401 ? 'MIVAX_SESSION_EXPIRED' : 'MIVAX_UPSTREAM_ERROR');
    Object.assign(error, { status: response.status });
    throw error;
  }
  return body;
}
function unwrap(value: any): any {
  return value?.data && typeof value.data === 'object' ? value.data : value;
}
function list(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.courses)) return value.courses;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}
function safeText(value: unknown, max = 180) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}
async function getConnection(uid: string) {
  const { db } = adminServices();
  const ref = db.collection(collection).doc(uid);
  const snap = await ref.get();
  return snap.exists ? { ref, data: snap.data()! } : null;
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Vary', 'Cookie');
  if (!['GET', 'POST', 'DELETE'].includes(req.method || '')) return res.status(405).json({ error: 'Method not allowed.' });
  let user;
  try { user = await requireUser(req); }
  catch { return res.status(401).json({ error: 'Sign in to Questborne before connecting MivaX.' }); }

  try {
    const { db } = adminServices();
    const ref = db.collection(collection).doc(user.uid);

    if (req.method === 'DELETE') {
      await ref.delete();
      return res.status(200).json({ connected: false });
    }

    if (req.method === 'POST') {
      const sessionId = (req.body as { sessionId?: unknown } | undefined)?.sessionId;
      if (typeof sessionId !== 'string' || !SESSION_RE.test(sessionId)) {
        return res.status(400).json({ error: 'MivaX returned an invalid connection token. Please connect again.' });
      }
      // Validate the token against MivaX before storing it.
      await upstream('student/academic-summary', sessionId);
      const sealed = encrypt(sessionId);
      await ref.set({ ...sealed, connectedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), provider: 'mivax' });
      return res.status(200).json({ connected: true });
    }

    const connection = await getConnection(user.uid);
    if (!connection) return res.status(200).json({ connected: false });

    const sessionId = decrypt(connection.data as { ciphertext: string; iv: string; tag: string });
    const [summaryRaw, coursesRaw, transcriptRaw, lmsRaw, completionRaw] = await Promise.all([
      upstream('student/academic-summary', sessionId),
      upstream('student/current-courses', sessionId),
      upstream('student/transcript', sessionId),
      upstream('courses', sessionId).catch(() => null),
      upstream('completion', sessionId).catch(() => null),
    ]);
    const summary = unwrap(summaryRaw) || {};
    const current = unwrap(coursesRaw) || {};
    const transcript = unwrap(transcriptRaw) || {};
    const lmsCourses = list(unwrap(lmsRaw));
    const completion = unwrap(completionRaw);
    const currentCourses = list(current).length ? list(current) : list(current?.courses);
    const levels = list(transcript?.levels).map((level: any) => ({
      level: safeText(level.level, 40),
      totalGradePoint: level.total_grade_point ?? null,
      semesters: list(level.semesters).map((semester: any) => ({
        name: safeText(semester.name, 100),
        type: safeText(semester.type, 50),
        gpa: semester.gpa ?? null,
        courses: list(semester.courses).map((course: any) => ({
          code: safeText(course.code, 40),
          name: safeText(course.name, 160),
          unit: course.unit ?? null,
          score: course.score ?? null,
          grade: safeText(course.symbol || course.result, 20),
          status: safeText(course.status, 40),
        })),
      })),
    }));
    const completionCourses = list(completion).slice(0, 30).map((course: any) => ({
      id: String(course.id ?? course.courseId ?? ''),
      title: safeText(course.fullname || course.fullName || course.name || course.title, 180),
      completed: typeof course.completed === 'boolean' ? course.completed : (typeof course.progress === 'number' ? course.progress >= 100 : null),
      progress: typeof course.progress === 'number' ? Math.max(0, Math.min(100, course.progress)) : null,
    })).filter((course: any) => course.title || course.id);
    const moodleCourses = lmsCourses.slice(0, 30).map((course: any) => ({
      id: String(course.id ?? course.courseId ?? ''),
      title: safeText(course.fullname || course.fullName || course.name || course.title, 180),
      shortName: safeText(course.shortname || course.shortName, 80),
      url: safeText(course.url, 500),
    })).filter((course: any) => course.title);
    return res.status(200).json({
      connected: true,
      syncedAt: new Date().toISOString(),
      academic: {
        summary: {
          cgpa: summary.cgpa ?? summary.CGPA ?? null,
          gpa: summary.gpa ?? summary.GPA ?? null,
          level: safeText(summary.level || current.level, 60),
          programme: safeText(summary.programme || summary.programme_name, 160),
          faculty: safeText(summary.faculty, 120),
          department: safeText(summary.department, 120),
          standing: safeText(summary.academic_standing || summary.status, 100),
        },
        currentSemester: safeText(current.semester, 100),
        currentCourses: currentCourses.slice(0, 30).map((course: any) => ({
          code: safeText(course.course_code || course.code, 40),
          name: safeText(course.course_name || course.name, 160),
          unit: course.credit_unit ?? course.unit ?? null,
          status: safeText(course.status, 40),
        })),
        transcript: levels,
      },
      moodle: {
        courses: moodleCourses,
        completion: completionCourses,
        completionAvailable: completion !== null,
      },
    });
  } catch (error) {
    console.error('MivaX integration request failed:', error);
    if (error instanceof Error && error.message === 'MIVAX_SESSION_EXPIRED') {
      return res.status(409).json({ error: 'Your MivaX connection has expired. Reconnect your Miva account.', reconnect: true });
    }
    return res.status(502).json({ error: 'MivaX could not be reached. Your Questborne account is safe; try syncing again shortly.' });
  }
}
