import { createHash, randomBytes, randomInt } from 'node:crypto';
import { adminServices, requireUser } from '../_lib/admin.js';

type Req = {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
};
type Res = {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
};

const PAIRINGS = '_privateQuestborneDesktopPairings';
const DEVICES = '_privateQuestborneDevices';
const TTL_MS = 5 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function header(req: Req, name: string): string {
  const value = req.headers?.[name.toLowerCase()];
  return typeof value === 'string' ? value : '';
}

const DESKTOP_ORIGINS = new Set(['http://tauri.localhost', 'tauri://localhost']);

function setDesktopCors(req: Req, res: Res) {
  const origin = header(req, 'origin');
  if (DESKTOP_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Vary', 'Origin');
  }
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

function sha256(value: string) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function newCode() {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

function cleanDeviceName(value: unknown) {
  if (typeof value !== 'string') return 'Questborne Desktop';
  const cleaned = value.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 48);
  return cleaned || 'Questborne Desktop';
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
  setDesktopCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).json({});
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const body = (req.body ?? {}) as Record<string, unknown>;
  const action = body.action;
  const { auth, db } = adminServices();

  if (action === 'create') {
    const forwardedFor = header(req, 'x-forwarded-for').split(',')[0]?.trim() || 'unknown';
    const rateRef = db.collection('_privateQuestborneDesktopPairRateLimits').doc(sha256(forwardedFor));
    const allowed = await db.runTransaction(async tx => {
      const snap = await tx.get(rateRef);
      const data = snap.exists ? snap.data()! : {};
      const now = Date.now();
      const windowStart = Number(data.windowStart || 0);
      const count = windowStart > 0 && now - windowStart < 60_000 ? Number(data.count || 0) : 0;
      if (count >= 5) return false;
      tx.set(rateRef, { windowStart: count ? windowStart : now, count: count + 1 }, { merge: true });
      return true;
    });
    if (!allowed) return res.status(429).json({ error: 'Too many pairing attempts. Wait a minute and try again.' });
    if (typeof body.verifier !== 'string' || !/^[A-Za-z0-9_-]{43,128}$/.test(body.verifier)) {
      return res.status(400).json({ error: 'A cryptographically random desktop verifier is required.' });
    }
    const pairingId = randomBytes(24).toString('base64url');
    const deviceId = randomBytes(18).toString('base64url');
    const code = newCode();
    const now = Date.now();
    await db.collection(PAIRINGS).doc(pairingId).create({
      verifierHash: sha256(body.verifier),
      codeHash: sha256(code),
      deviceId,
      deviceName: cleanDeviceName(body.deviceName),
      platform: typeof body.platform === 'string' ? body.platform.slice(0, 24) : 'desktop',
      status: 'pending',
      createdAt: now,
      expiresAt: now + TTL_MS,
      consumedAt: null,
      approvedUid: null,
    });
    return res.status(201).json({ pairingId, code, deviceId, expiresInSeconds: TTL_MS / 1000 });
  }

  if (action === 'approve') {
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin device approval blocked.' });
    let user;
    try { user = await requireUser(req); }
    catch { return res.status(401).json({ error: 'Sign in to Questborne on the web before linking a device.' }); }
    if (typeof body.code !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/i.test(body.code)) {
      return res.status(400).json({ error: 'Enter the 8-character desktop pairing code.' });
    }

    const query = await db.collection(PAIRINGS).where('codeHash', '==', sha256(body.code.toUpperCase())).limit(1).get();
    if (query.empty) return res.status(404).json({ error: 'That pairing code is invalid or has expired.' });
    const pairingRef = query.docs[0].ref;
    const pairing = await db.runTransaction(async tx => {
      const snap = await tx.get(pairingRef);
      if (!snap.exists) return null;
      const data = snap.data()!;
      if (data.status !== 'pending' || Number(data.expiresAt) <= Date.now()) return null;
      tx.update(pairingRef, { status: 'approving', approvedUid: user.uid, approvedAt: Date.now() });
      return data;
    });
    if (!pairing) return res.status(409).json({ error: 'This pairing request has expired or was already used.' });

    await db.collection(DEVICES).doc(user.uid).collection('devices').doc(String(pairing.deviceId)).create({
      deviceId: pairing.deviceId,
      name: pairing.deviceName,
      platform: pairing.platform,
      createdAt: Date.now(),
      lastSeenAt: Date.now(),
      revokedAt: null,
    });
    await pairingRef.update({ status: 'approved' });
    return res.status(200).json({ approved: true, deviceName: pairing.deviceName });
  }

  if (action === 'poll') {
    if (typeof body.pairingId !== 'string' || body.pairingId.length > 128
      || typeof body.verifier !== 'string' || !/^[A-Za-z0-9_-]{43,128}$/.test(body.verifier)) {
      return res.status(400).json({ error: 'A valid pairing challenge is required.' });
    }
    const pairingRef = db.collection(PAIRINGS).doc(body.pairingId);
    const outcome = await db.runTransaction(async tx => {
      const snap = await tx.get(pairingRef);
      if (!snap.exists) return { kind: 'missing' as const };
      const data = snap.data()!;
      if (data.verifierHash !== sha256(body.verifier as string)) return { kind: 'invalid' as const };
      if (Number(data.expiresAt) <= Date.now()) {
        if (data.status === 'pending') tx.update(pairingRef, { status: 'expired' });
        return { kind: 'expired' as const };
      }
      if (data.status === 'pending' || data.status === 'approving') return { kind: 'pending' as const };
      if (data.status !== 'approved' || !data.approvedUid || data.consumedAt) return { kind: 'consumed' as const };
      tx.update(pairingRef, { status: 'consumed', consumedAt: Date.now() });
      return {
        kind: 'approved' as const,
        uid: String(data.approvedUid),
        deviceId: String(data.deviceId),
      };
    });

    if (outcome.kind === 'pending') return res.status(200).json({ status: 'pending' });
    if (outcome.kind !== 'approved') {
      const status = outcome.kind === 'expired' ? 410 : outcome.kind === 'invalid' ? 403 : 404;
      return res.status(status).json({ error: outcome.kind === 'consumed' ? 'This pairing challenge has already been consumed.' : 'Pairing challenge is invalid or expired.' });
    }

    const deviceRef = db.collection(DEVICES).doc(outcome.uid).collection('devices').doc(outcome.deviceId);
    const device = await deviceRef.get();
    if (!device.exists || device.data()?.revokedAt) return res.status(403).json({ error: 'This device link is no longer active.' });
    const customToken = await auth.createCustomToken(outcome.uid, {
      qbDesktopDeviceId: outcome.deviceId,
      qbClient: 'desktop',
    });
    await deviceRef.update({ lastSeenAt: Date.now() });
    return res.status(200).json({ status: 'approved', customToken, deviceId: outcome.deviceId });
  }

  return res.status(400).json({ error: 'Unsupported desktop pairing action.' });
}
