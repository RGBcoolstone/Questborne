import { requireDesktopUser, adminServices } from '../_lib/admin.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined> };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };

const DESKTOP_ORIGINS = new Set(['http://tauri.localhost', 'tauri://localhost']);
function header(req: Req, name: string) {
  const value = req.headers?.[name.toLowerCase()];
  return typeof value === 'string' ? value : '';
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  const origin = header(req, 'origin');
  if (DESKTOP_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.status(204).json({});
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  let user;
  try { user = await requireDesktopUser(req); }
  catch { return res.status(401).json({ error: 'This desktop session is not authorised.' }); }

  const deviceId = user.qbDesktopDeviceId as string;
  const { db } = adminServices();
  const ref = db.collection('_privateQuestborneDevices').doc(user.uid).collection('devices').doc(deviceId);
  const device = await ref.get();
  if (!device.exists) return res.status(404).json({ error: 'Linked desktop device was not found.' });
  await ref.update({ revokedAt: Date.now() });
  return res.status(200).json({ revoked: true });
}
