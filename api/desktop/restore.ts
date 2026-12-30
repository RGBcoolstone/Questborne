import { createHash } from 'node:crypto';
import { adminServices } from '../_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; body?: unknown };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };

const DESKTOP_ORIGINS = new Set(['http://tauri.localhost', 'tauri://localhost']);
function header(req: Req, name: string) {
  const value = req.headers?.[name.toLowerCase()];
  return typeof value === 'string' ? value : '';
}
function hash(value: string) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
  const origin = header(req, 'origin');
  if (DESKTOP_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.status(204).json({});
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const body = (req.body ?? {}) as Record<string, unknown>;
  const refreshToken = body.refreshToken;
  if (typeof refreshToken !== 'string' || refreshToken.length < 20 || refreshToken.length > 8192) {
    return res.status(400).json({ error: 'A valid desktop session is required.' });
  }
  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Desktop session restoration is not configured.' });

  // Exchange the OS-vault refresh credential for a fresh ID token. Never log or persist it.
  const tokenResponse = await fetch('https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
  });
  if (!tokenResponse.ok) return res.status(401).json({ error: 'This desktop session has expired. Link the device again.' });
  const tokenData = await tokenResponse.json() as { id_token?: string; refresh_token?: string };
  if (!tokenData.id_token) return res.status(401).json({ error: 'Could not refresh this desktop session.' });

  const { auth, db } = adminServices();
  let decoded;
  try { decoded = await auth.verifyIdToken(tokenData.id_token, true); }
  catch { return res.status(401).json({ error: 'This desktop session is no longer valid. Link the device again.' }); }

  const deviceId = decoded.qbDesktopDeviceId;
  if (decoded.qbClient !== 'desktop' || typeof deviceId !== 'string' || !/^[A-Za-z0-9_-]{20,64}$/.test(deviceId)) {
    return res.status(403).json({ error: 'This credential is not a Questborne desktop session.' });
  }

  const forwardedFor = header(req, 'x-forwarded-for').split(',')[0]?.trim() || 'unknown';
  const rateRef = db.collection('_privateQuestborneDesktopRestoreLimits').doc(hash(deviceId + ':' + forwardedFor));
  const allowed = await db.runTransaction(async tx => {
    const snap = await tx.get(rateRef);
    const data = snap.exists ? snap.data()! : {};
    const now = Date.now();
    const windowStart = Number(data.windowStart || 0);
    const count = windowStart > 0 && now - windowStart < 60_000 ? Number(data.count || 0) : 0;
    if (count >= 12) return false;
    tx.set(rateRef, { windowStart: count ? windowStart : now, count: count + 1 }, { merge: true });
    return true;
  });
  if (!allowed) return res.status(429).json({ error: 'Too many desktop restore attempts. Wait a minute and retry.' });

  const deviceRef = db.collection('_privateQuestborneDevices').doc(decoded.uid).collection('devices').doc(deviceId);
  const device = await deviceRef.get();
  if (!device.exists || device.data()?.revokedAt) return res.status(403).json({ error: 'This desktop device has been revoked.' });

  const customToken = await auth.createCustomToken(decoded.uid, { qbDesktopDeviceId: deviceId, qbClient: 'desktop' });
  await deviceRef.update({ lastSeenAt: Date.now() });
  return res.status(200).json({ customToken });
}
