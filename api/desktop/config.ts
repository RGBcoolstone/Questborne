type Req = { method?: string; headers?: Record<string, string | string[] | undefined> };
type Res = { status(code: number): Res; setHeader(name: string, value: string): void; json(body: unknown): void };

const DESKTOP_ORIGINS = new Set(['http://tauri.localhost', 'tauri://localhost']);
function header(req: Req, name: string) {
  const value = req.headers?.[name.toLowerCase()];
  return typeof value === 'string' ? value : '';
}

export default function handler(req: Req, res: Res) {
  const origin = header(req, 'origin');
  if (DESKTOP_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  if (req.method === 'OPTIONS') return res.status(204).json({});
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });

  const config = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID,
  };
  if (Object.values(config).some(value => !value)) {
    return res.status(503).json({ error: 'Questborne desktop authentication is not configured.' });
  }
  return res.status(200).json(config);
}
