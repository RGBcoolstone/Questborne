import { adminServices, requireUser } from '../_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; query?: Record<string, string | string[] | undefined> };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };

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

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Vary', 'Cookie');
  if (req.method !== 'GET' && req.method !== 'DELETE') return res.status(405).json({ error: 'Method not allowed.' });
  let user;
  try { user = await requireUser(req); }
  catch { return res.status(401).json({ error: 'Sign in to manage linked devices.' }); }

  const { db } = adminServices();
  const collection = db.collection('_privateQuestborneDevices').doc(user.uid).collection('devices');

  if (req.method === 'GET') {
    const snapshot = await collection.orderBy('createdAt', 'desc').limit(30).get();
    const devices = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        deviceId: doc.id,
        name: data.name,
        platform: data.platform,
        createdAt: data.createdAt,
        lastSeenAt: data.lastSeenAt,
        active: !data.revokedAt,
      };
    });
    return res.status(200).json({ devices });
  }

  if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin device revocation blocked.' });
  const deviceId = req.query?.deviceId;
  if (typeof deviceId !== 'string' || !/^[A-Za-z0-9_-]{20,64}$/.test(deviceId)) {
    return res.status(400).json({ error: 'A valid device ID is required.' });
  }
  const ref = collection.doc(deviceId);
  const snapshot = await ref.get();
  if (!snapshot.exists) return res.status(404).json({ error: 'Linked device not found.' });
  await ref.update({ revokedAt: Date.now() });
  return res.status(200).json({ revoked: true });
}
