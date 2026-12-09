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

export async function requireAdmin(req: { headers?: Record<string, string | string[] | undefined> }) {
  const header = req.headers?.authorization;
  const token = typeof header === 'string' ? header.replace(/^Bearer\s+/i, '') : '';
  if (!token) throw new Error('UNAUTHENTICATED');
  const { auth } = adminServices();
  const decoded = await auth.verifyIdToken(token);
  const allowlist = (process.env.QUESTBORNE_ADMIN_EMAILS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!decoded.email || !allowlist.includes(decoded.email.toLowerCase())) throw new Error('FORBIDDEN');
  return decoded;
}
