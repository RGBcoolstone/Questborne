import { adminServices } from './_lib/admin.js';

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

const SESSION_TTL_MS = 5 * 24 * 60 * 60 * 1000;

function header(req: Req, name: string): string {
  const value = req.headers?.[name];
  return typeof value === 'string' ? value : '';
}

function cookieName() {
  return process.env.NODE_ENV === 'production' ? '__Host-qb_session' : 'qb_session';
}

function cookieValue(value: string, maxAge: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${cookieName()}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function sameOrigin(req: Req) {
  const origin = header(req, 'origin');
  const host = header(req, 'x-forwarded-host') || header(req, 'host');
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host.toLowerCase()
      && (process.env.NODE_ENV !== 'production' || parsed.protocol === 'https:');
  } catch {
    return false;
  }
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Cross-origin session request blocked.' });

  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', cookieValue('', 0) + '; Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    return res.status(200).json({ cleared: true });
  }

  try {
    const body = req.body as { idToken?: unknown } | undefined;
    if (typeof body?.idToken !== 'string' || body.idToken.length > 10000) {
      return res.status(400).json({ error: 'A valid Firebase ID token is required.' });
    }
    const { auth } = adminServices();
    await auth.verifyIdToken(body.idToken, true);
    const sessionCookie = await auth.createSessionCookie(body.idToken, { expiresIn: SESSION_TTL_MS });
    res.setHeader('Set-Cookie', cookieValue(sessionCookie, SESSION_TTL_MS / 1000));
    return res.status(200).json({ authenticated: true, expiresInSeconds: SESSION_TTL_MS / 1000 });
  } catch (error) {
    console.error('Questborne session exchange failed:', error);
    return res.status(401).json({ error: 'Could not establish a secure session. Please sign in again.' });
  }
}
