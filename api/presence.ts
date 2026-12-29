import { adminServices, requireUser } from './_lib/admin.js';
import { PRESENCE_STATUSES, PRESENCE_VISIBILITIES, type PresenceRecord, type PresenceStatus, type PresenceVisibility } from '../packages/contracts/src/presence.js';

type Req = { method?: string; headers?: Record<string, string | string[] | undefined>; body?: unknown };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };
const COLLECTION = '_privateQuestbornePresence';

function sameOrigin(req: Req) {
  const origin = req.headers?.origin;
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  if (typeof origin !== 'string' || typeof host !== 'string') return false;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host.toLowerCase()
      && (process.env.NODE_ENV !== 'production' || parsed.protocol === 'https:');
  } catch { return false; }
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Vary', 'Cookie');
  if (!['GET', 'PUT', 'DELETE'].includes(req.method || '')) return res.status(405).json({ error: 'Method not allowed.' });
  let user;
  try { user = await requireUser(req); }
  catch { return res.status(401).json({ error: 'Sign in to Questborne to use Presence.' }); }

  const { db } = adminServices();
  const ref = db.collection(COLLECTION).doc(user.uid);
  if (req.method === 'GET') {
    const snap = await ref.get();
    return res.status(200).json({ presence: snap.exists ? snap.data() : null });
  }
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin Presence update blocked.' });
  if (req.method === 'DELETE') {
    await ref.delete();
    return res.status(200).json({ cleared: true });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const status = body.status;
  const visibility = body.visibility;
  const game = body.game;
  if (typeof status !== 'string' || !PRESENCE_STATUSES.includes(status as PresenceStatus)) return res.status(400).json({ error: 'Choose a valid Presence status.' });
  if (typeof visibility !== 'string' || !PRESENCE_VISIBILITIES.includes(visibility as PresenceVisibility)) return res.status(400).json({ error: 'Choose a valid Presence privacy setting.' });
  if (game !== undefined && (typeof game !== 'string' || game.length > 80)) return res.status(400).json({ error: 'Game name must be 80 characters or fewer.' });

  const now = new Date().toISOString();
  const record: PresenceRecord = {
    status: status as PresenceStatus,
    visibility: visibility as PresenceVisibility,
    activity: status === 'gaming' && typeof game === 'string' && game.trim()
      ? { type: 'game', title: game.trim(), platform: 'web' }
      : status === 'studying' ? { type: 'study', title: 'Studying', platform: 'web' } : null,
    source: 'manual', startedAt: now, updatedAt: now,
  };
  await ref.set(record);
  return res.status(200).json({ presence: record });
}
