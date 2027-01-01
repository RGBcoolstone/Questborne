import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { adminServices, requireDesktopUser, requireUser } from './_lib/admin.js';

type Req = {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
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
const DESKTOP_ORIGINS = new Set(['http://tauri.localhost', 'tauri://localhost']);

function header(req: Req, name: string): string {
  const value = req.headers?.[name.toLowerCase()];
  return typeof value === 'string' ? value : '';
}
function sha256(value: string) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}
function hashMatches(stored: unknown, candidate: string) {
  if (typeof stored !== 'string' || !/^[a-f0-9]{64}$/.test(stored)) return false;
  const left = Buffer.from(stored, 'hex');
  const right = Buffer.from(candidate, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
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
function setCors(req: Req, res: Res) {
  const origin = header(req, 'origin');
  if (DESKTOP_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Vary', 'Origin');
  }
}
function cleanDeviceName(value: unknown) {
  if (typeof value !== 'string') return 'Questborne Desktop';
  const cleaned = value.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 48);
  return cleaned || 'Questborne Desktop';
}
function queryValue(req: Req, key: string) {
  const value = req.query?.[key];
  return typeof value === 'string' ? value : '';
}

async function createPairing(body: Record<string, unknown>, req: Req, res: Res) {
  const forwardedFor = header(req, 'x-forwarded-for').split(',')[0]?.trim() || 'unknown';
  const { db } = adminServices();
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
  const code = Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
  const now = Date.now();
  await db.collection(PAIRINGS).doc(pairingId).create({
    verifierHash: sha256(body.verifier), codeHash: sha256(code), deviceId,
    deviceName: cleanDeviceName(body.deviceName),
    platform: typeof body.platform === 'string' ? body.platform.slice(0, 24) : 'desktop',
    status: 'pending', createdAt: now, expiresAt: now + TTL_MS, consumedAt: null, approvedUid: null,
  });
  return res.status(201).json({ pairingId, code, deviceId, expiresInSeconds: TTL_MS / 1000 });
}

async function approvePairing(body: Record<string, unknown>, req: Req, res: Res) {
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin device approval blocked.' });
  let user;
  try { user = await requireUser(req); }
  catch { return res.status(401).json({ error: 'Sign in to Questborne on the web before linking a device.' }); }
  const authTime = Number((user as { auth_time?: number }).auth_time || 0);
  if (!authTime || Date.now() / 1000 - authTime > 15 * 60) {
    return res.status(401).json({ error: 'For your security, sign out and sign back in to Questborne before approving a desktop device.' });
  }
  const approvalIp = header(req, 'x-forwarded-for').split(',')[0]?.trim() || 'unknown';
  const approvalDb = adminServices().db;
  const approvalRateRef = approvalDb.collection('_privateQuestborneDesktopApproveRateLimits').doc(sha256(approvalIp));
  const approvalAllowed = await approvalDb.runTransaction(async tx => {
    const snap = await tx.get(approvalRateRef);
    const data = snap.exists ? snap.data()! : {};
    const now = Date.now();
    const windowStart = Number(data.windowStart || 0);
    const count = windowStart > 0 && now - windowStart < 60_000 ? Number(data.count || 0) : 0;
    if (count >= 10) return false;
    tx.set(approvalRateRef, { windowStart: count ? windowStart : now, count: count + 1 }, { merge: true });
    return true;
  });
  if (!approvalAllowed) return res.status(429).json({ error: 'Too many approval attempts. Wait a minute and try again.' });
  if (typeof body.code !== 'string' || !/^[A-HJ-NP-Z2-9]{8}$/i.test(body.code)) {
    return res.status(400).json({ error: 'Enter the 8-character desktop pairing code.' });
  }
  const { db } = adminServices();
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
    deviceId: pairing.deviceId, name: pairing.deviceName, platform: pairing.platform,
    createdAt: Date.now(), lastSeenAt: Date.now(), revokedAt: null,
  });
  await pairingRef.update({ status: 'approved' });
  return res.status(200).json({ approved: true, deviceName: pairing.deviceName });
}

async function pollPairing(body: Record<string, unknown>, req: Req, res: Res) {
  if (typeof body.pairingId !== 'string' || body.pairingId.length > 128
    || typeof body.verifier !== 'string' || !/^[A-Za-z0-9_-]{43,128}$/.test(body.verifier)) {
    return res.status(400).json({ error: 'A valid pairing challenge is required.' });
  }
  const { auth, db } = adminServices();
  const pollIp = header(req, 'x-forwarded-for').split(',')[0]?.trim() || 'unknown';
  const pollRateRef = db.collection('_privateQuestborneDesktopPollRateLimits').doc(sha256(pollIp));
  const pollAllowed = await db.runTransaction(async tx => {
    const snap = await tx.get(pollRateRef);
    const data = snap.exists ? snap.data()! : {};
    const now = Date.now();
    const windowStart = Number(data.windowStart || 0);
    const count = windowStart > 0 && now - windowStart < 60_000 ? Number(data.count || 0) : 0;
    if (count >= 90) return false;
    tx.set(pollRateRef, { windowStart: count ? windowStart : now, count: count + 1 }, { merge: true });
    return true;
  });
  if (!pollAllowed) return res.status(429).json({ error: 'Too many pairing checks. Wait a minute and try again.' });
  const pairingRef = db.collection(PAIRINGS).doc(body.pairingId);
  const outcome = await db.runTransaction(async tx => {
    const snap = await tx.get(pairingRef);
    if (!snap.exists) return { kind: 'missing' as const };
    const data = snap.data()!;
    if (!hashMatches(data.verifierHash, sha256(body.verifier as string))) return { kind: 'invalid' as const };
    if (Number(data.expiresAt) <= Date.now()) {
      if (data.status === 'pending' || data.status === 'approving') tx.update(pairingRef, { status: 'expired' });
      return { kind: 'expired' as const };
    }
    if (data.status === 'pending' || data.status === 'approving') return { kind: 'pending' as const };
    if (data.status !== 'approved' || !data.approvedUid || data.consumedAt) return { kind: 'consumed' as const };
    tx.update(pairingRef, { status: 'consumed', consumedAt: Date.now() });
    return { kind: 'approved' as const, uid: String(data.approvedUid), deviceId: String(data.deviceId) };
  });
  if (outcome.kind === 'pending') return res.status(200).json({ status: 'pending' });
  if (outcome.kind !== 'approved') {
    const status = outcome.kind === 'expired' ? 410 : outcome.kind === 'invalid' ? 403 : 404;
    return res.status(status).json({ error: outcome.kind === 'consumed' ? 'This pairing challenge has already been consumed.' : 'Pairing challenge is invalid or expired.' });
  }
  const deviceRef = db.collection(DEVICES).doc(outcome.uid).collection('devices').doc(outcome.deviceId);
  const device = await deviceRef.get();
  if (!device.exists || device.data()?.revokedAt) return res.status(403).json({ error: 'This device link is no longer active.' });
  const customToken = await auth.createCustomToken(outcome.uid, { qbDesktopDeviceId: outcome.deviceId, qbClient: 'desktop' });
  await deviceRef.update({ lastSeenAt: Date.now() });
  return res.status(200).json({ status: 'approved', customToken, deviceId: outcome.deviceId });
}

async function restoreSession(body: Record<string, unknown>, req: Req, res: Res) {
  const refreshToken = body.refreshToken;
  if (typeof refreshToken !== 'string' || refreshToken.length < 20 || refreshToken.length > 8192) {
    return res.status(400).json({ error: 'A valid desktop session is required.' });
  }
  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Desktop session restoration is not configured.' });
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
  const rateRef = db.collection('_privateQuestborneDesktopRestoreLimits').doc(sha256(deviceId + ':' + forwardedFor));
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
  const deviceRef = db.collection(DEVICES).doc(decoded.uid).collection('devices').doc(deviceId);
  const device = await deviceRef.get();
  if (!device.exists || device.data()?.revokedAt) return res.status(403).json({ error: 'This desktop device has been revoked.' });
  const customToken = await auth.createCustomToken(decoded.uid, { qbDesktopDeviceId: deviceId, qbClient: 'desktop' });
  await deviceRef.update({ lastSeenAt: Date.now() });
  return res.status(200).json({ customToken, refreshToken: tokenData.refresh_token || refreshToken });
}

async function revokeDesktop(req: Req, res: Res) {
  let user;
  try { user = await requireDesktopUser(req); }
  catch { return res.status(401).json({ error: 'This desktop session is not authorised.' }); }
  const deviceId = user.qbDesktopDeviceId as string;
  const { db } = adminServices();
  const ref = db.collection(DEVICES).doc(user.uid).collection('devices').doc(deviceId);
  const device = await ref.get();
  if (!device.exists) return res.status(404).json({ error: 'Linked desktop device was not found.' });
  await ref.update({ revokedAt: Date.now() });
  return res.status(200).json({ revoked: true });
}

async function listDevices(req: Req, res: Res) {
  let user;
  try { user = await requireUser(req); }
  catch { return res.status(401).json({ error: 'Sign in to manage linked devices.' }); }
  const { db } = adminServices();
  const collection = db.collection(DEVICES).doc(user.uid).collection('devices');
  const snapshot = await collection.orderBy('createdAt', 'desc').limit(30).get();
  const devices = snapshot.docs.map(doc => {
    const data = doc.data();
    return { deviceId: doc.id, name: data.name, platform: data.platform, createdAt: data.createdAt, lastSeenAt: data.lastSeenAt, active: !data.revokedAt };
  });
  return res.status(200).json({ devices });
}

async function revokeWebDevice(req: Req, res: Res) {
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin device revocation blocked.' });
  let user;
  try { user = await requireUser(req); }
  catch { return res.status(401).json({ error: 'Sign in to manage linked devices.' }); }
  const deviceId = queryValue(req, 'deviceId');
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(deviceId)) return res.status(400).json({ error: 'A valid device ID is required.' });
  const { db } = adminServices();
  const ref = db.collection(DEVICES).doc(user.uid).collection('devices').doc(deviceId);
  const snapshot = await ref.get();
  if (!snapshot.exists) return res.status(404).json({ error: 'Linked device not found.' });
  await ref.update({ revokedAt: Date.now() });
  return res.status(200).json({ revoked: true });
}

export default async function handler(req: Req, res: Res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).json({});
  if (req.method === 'GET') {
    const action = queryValue(req, 'action') || 'devices';
    if (action === 'config') {
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
      const config = {
        apiKey: process.env.VITE_FIREBASE_API_KEY,
        authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.VITE_FIREBASE_APP_ID,
      };
      if (Object.values(config).some(value => !value)) return res.status(503).json({ error: 'Questborne desktop authentication is not configured.' });
      return res.status(200).json(config);
    }
    if (action === 'devices') {
      res.setHeader('Cache-Control', 'no-store, private');
      res.setHeader('Vary', 'Cookie');
      return listDevices(req, res);
    }
    return res.status(400).json({ error: 'Unsupported desktop action.' });
  }
  if (req.method === 'DELETE') {
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Vary', 'Cookie');
    return revokeWebDevice(req, res);
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  res.setHeader('Cache-Control', 'no-store, private');
  const body = (req.body ?? {}) as Record<string, unknown>;
  switch (body.action) {
    case 'create': return createPairing(body, req, res);
    case 'approve': return approvePairing(body, req, res);
    case 'poll': return pollPairing(body, req, res);
    case 'restore': return restoreSession(body, req, res);
    case 'revoke': return revokeDesktop(req, res);
    default: return res.status(400).json({ error: 'Unsupported desktop action.' });
  }
}
