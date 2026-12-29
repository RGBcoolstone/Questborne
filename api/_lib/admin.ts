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


/** Shared, atomic per-account AI budget; works across serverless instances. */
export async function enforceAiRateLimit(uid: string, limit = 8) {
  const { db } = adminServices();
  const ref = db.collection('_privateRateLimits').doc(uid);
  const now = Date.now();
  return db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data()! : {};
    const windowStart = Number(data.windowStart || 0);
    const count = windowStart > 0 && now - windowStart < 60_000 ? Number(data.count || 0) : 0;
    if (count >= limit) return false;
    tx.set(ref, { windowStart: count ? windowStart : now, count: count + 1 }, { merge: true });
    return true;
  });
}

/**
 * Authenticate a native Questborne desktop request and enforce device-level revocation.
 * Firebase ID tokens alone are not sufficient: the device record is checked on every request.
 */
export async function requireDesktopUser(req: { headers?: Record<string, string | string[] | undefined> }) {
  const raw = req.headers?.authorization;
  const authorization = typeof raw === 'string' ? raw : '';
  const match = authorization.match(/^Bearer ([A-Za-z0-9._~-]{100,10000})$/);
  if (!match) throw new Error('UNAUTHENTICATED');
  const { auth, db } = adminServices();
  const decoded = await auth.verifyIdToken(match[1], true);
  const deviceId = decoded.qbDesktopDeviceId;
  if (decoded.qbClient !== 'desktop' || typeof deviceId !== 'string' || !/^[A-Za-z0-9_-]{20,64}$/.test(deviceId)) {
    throw new Error('INVALID_DESKTOP_CREDENTIAL');
  }
  const device = await db.collection('_privateQuestborneDevices').doc(decoded.uid)
    .collection('devices').doc(deviceId).get();
  if (!device.exists || device.data()?.revokedAt) throw new Error('DESKTOP_DEVICE_REVOKED');
  await device.ref.update({ lastSeenAt: Date.now() });
  return decoded;
}
