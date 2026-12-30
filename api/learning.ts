import explainHandler from './_lib/explain.js';
import reviewHandler from './_lib/review.js';
import type { ApiRequest, ApiResponse } from './_lib/gemini.js';

export default function handler(req: ApiRequest, res: ApiResponse) {
  const action = typeof req.body?.action === 'string' ? req.body.action : '';
  if (action === 'explain') return explainHandler(req, res);
  if (action === 'review') return reviewHandler(req, res);
  return res.status(400).json({ error: 'Unsupported learning API action.' });
}
