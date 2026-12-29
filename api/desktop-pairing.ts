import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { adminServices, requireUser } from './_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; body?: unknown; query?: Record<string, string | string[] | undefined> };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };
const PAIRINGS = '_privateDesktopPairings';
const DEVICES = '_privateDesktopDevices';
const TTL_MS = 5 * 60 * 1000;

function header(req: Req, name: string) {
  const value = req.headers?.[name.toLowerCase()];
  return typeof value === 'string' ? value : '';
}
function sameOrigin(req: Req) {
  const origin = header(req, 'origin');
  const host = header(req, 'x-forwarded-host') || header(req, 'host');
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host.toLowerCase()
      && (process.env.NODE_ENV !== 'production' || parsed.protocol === 'https:');
  } catch { return false; }
}
function digest(value: string) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}
function safeEqual(a: string, b: string) {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}
function text(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const action = text(body.action, 20);
  const { auth, db } = adminServices();

  if (action === 'create') {
    const verifier = text(body.verifier, 128);
    const deviceName = text(body.deviceName, 80) || 'Questborne Desktop';
    const platform = text(body.platform, 24) || 'windows';
    if (!/^[A-Za-z0-9_-]{40,100}$/.test(verifier)) return res.status(400).json({ error: 'Invalid pairing verifier.' });
    const id = randomBytes(24).toString('base64url');
    const code = randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = Date.now() + TTL_MS;
    await db.collection(PAIRINGS).doc(id).create({
      verifierHash: digest(verifier), code, deviceName, platform,
      state: 'pending', createdAt: Date.now(), expiresAt,
    });
    return res.status(201).json({ pairingId: id, code, expiresAt });
  }

  if (action === 'approve') {
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin pairing approval blocked.' });
    let user;
    try { user = await requireUser(req); }
    catch { return res.status(401).json({ error: 'Sign in to Questborne before approving this device.' }); }
    const pairingId = text(body.pairingId, 100);
    if (!/^[A-Za-z0-9_-]{30,80}$/.test(pairingId)) return res.status(400).json({ error: 'Invalid pairing request.' });
    const ref = db.collection(PAIRINGS).doc(pairingId);
    const approved = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) return false;
      const pair = snap.data()!;
      if (pair.state !== 'pending' || Number(pair.expiresAt) < Date.now()) return false;
      tx.update(ref, { state: 'approved', uid: user.uid, approvedAt: Date.now() });
      return true;
    });
    return approved ? res.status(200).json({ approved: true }) : res.status(410).json({ error: 'This pairing request has expired or was already used.' });
  }

  if (action === 'poll') {
    const pairingId = text(body.pairingId, 100);
    const verifier = text(body.verifier, 128);
    if (!/^[A-Za-z0-9_-]{30,80}$/.test(pairingId) || !/^[A-Za-z0-9_-]{40,100}$/.test(verifier)) {
      return res.status(400).json({ error: 'Invalid pairing credentials.' });
    }
    const ref = db.collection(PAIRINGS).doc(pairingId);
    const result = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) return { kind: 'missing' as const };
      const pair = snap.data()!;
      if (Number(pair.expiresAt) < Date.now()) {
        tx.delete(ref);
        return { kind: 'expired' as const };
      }
      if (!safeEqual(String(pair.verifierHash || ''), digest(verifier))) return { kind: 'invalid' as const };
      if (pair.state === 'pending') return { kind: 'pending' as const };
      if (pair.state !== 'approved' || typeof pair.uid !== 'string') return { kind: 'used' as const };
      const deviceId = randomBytes(18).toString('base64url');
      const deviceRef = db.collection(DEVICES).doc(deviceId);
      tx.create(deviceRef, {
        uid: pair.uid, name: pair.deviceName, platform: pair.platform,
        createdAt: Date.now(), lastSeenAt: Date.now(), revokedAt: null,
      });
      tx.delete(ref);
      return { kind: 'ready' as const, uid: pair.uid, deviceId };
    });
    if (result.kind !== 'ready') {
      const status = result.kind === 'pending' ? 202 : result.kind === 'expired' || result.kind === 'missing' ? 410 : 401;
      return res.status(status).json({ state: result.kind });
    }
    try {
      const customToken = await auth.createCustomToken(result.uid, { qbDeviceId: result.deviceId });
      return res.status(200).json({ customToken, deviceId: result.deviceId });
    } catch (error) {
      await db.collection(DEVICES).doc(result.deviceId).delete();
      console.error('Questborne desktop token mint failed:', error);
      return res.status(503).json({ error: 'Could not finish desktop sign-in. Try pairing again.' });
    }
  }

  if (action === 'cancel') {
    const pairingId = text(body.pairingId, 100);
    const verifier = text(body.verifier, 128);
    if (!pairingId || !verifier) return res.status(400).json({ error: 'Invalid pairing credentials.' });
    const ref = db.collection(PAIRINGS).doc(pairingId);
    const cancelled = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) return false;
      const pair = snap.data()!;
      if (!safeEqual(String(pair.verifierHash || ''), digest(verifier))) return false;
      tx.delete(ref);
      return true;
    });
    return res.status(cancelled ? 200 : 404).json({ cancelled });
  }

  return res.status(400).json({ error: 'Unsupported desktop pairing action.' });
}
