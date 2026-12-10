import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function adminApp() {
  const existing = getApps()[0];
  if (existing) return existing;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('ADMIN_SERVICE_ACCOUNT_NOT_CONFIGURED');
  const serviceAccount = JSON.parse(raw);
  return initializeApp({ credential: cert(serviceAccount) });
}

export function adminServices() {
  const app = adminApp();
  return { auth: getAuth(app), db: getFirestore(app) };
}

function readCookie(req: { headers?: Record<string, string | string[] | undefined> }, name: string) {
  const header = req.headers?.cookie;
  if (typeof header !== 'string') return '';
  const item = header.split(';').map(part => part.trim()).find(part => part.startsWith(name + '='));
  return item ? item.slice(name.length + 1) : '';
}

export async function requireAdmin(req: { headers?: Record<string, string | string[] | undefined> }) {
  const cookieName = process.env.NODE_ENV === 'production' ? '__Host-qb_session' : 'qb_session';
  const sessionCookie = readCookie(req, cookieName);
  if (!sessionCookie) throw new Error('UNAUTHENTICATED');
  const { auth } = adminServices();
  const decoded = await auth.verifySessionCookie(sessionCookie, true);
  const allowlist = (process.env.QUESTBORNE_ADMIN_EMAILS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!decoded.email || !allowlist.includes(decoded.email.toLowerCase())) throw new Error('FORBIDDEN');
  return decoded;
}


/** Require a verified, unrevoked Firebase session for authenticated API routes. */
export async function requireUser(req: { headers?: Record<string, string | string[] | undefined> }) {
  const cookieName = process.env.NODE_ENV === 'production' ? '__Host-qb_session' : 'qb_session';
  const sessionCookie = readCookie(req, cookieName);
  if (!sessionCookie) throw new Error('UNAUTHENTICATED');
  const { auth } = adminServices();
  return auth.verifySessionCookie(sessionCookie, true);
}
