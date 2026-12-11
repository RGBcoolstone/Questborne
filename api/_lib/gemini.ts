import { GoogleGenAI } from '@google/genai';

export type ApiRequest = { method?: string; headers?: Record<string, string | string[] | undefined>; body?: Record<string, unknown> };
export type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
let client: GoogleGenAI | null | undefined;

function getClient() {
  if (client !== undefined) return client;
  const key = process.env.GEMINI_API_KEY?.trim();
  client = key ? new GoogleGenAI({ apiKey: key }) : null;
  return client;
}

export function text(value: unknown, max: number) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

export function validQuestion(q: any) {
  return !!q && typeof q.q === 'string' && Array.isArray(q.options) &&
    q.options.length === 4 && q.options.every((x: unknown) => typeof x === 'string') &&
    Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3 &&
    typeof q.why === 'string';
}

function parseModelJson(raw: string): any {
  const cleaned = raw.trim().replace(/^\x60{3}(?:json)?\s*/i, '').replace(/\s*\x60{3}$/i, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    // Models sometimes emit regex/LaTeX backslashes inside JSON strings without escaping them.
    let repaired = '';
    let inString = false;
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (!inString) {
        repaired += ch;
        if (ch === '"') inString = true;
        continue;
      }
      if (ch === '"') {
        repaired += ch;
        inString = false;
        continue;
      }
      if (ch === '\\') {
        const next = cleaned[i + 1] ?? '';
        if ('"\\/bfnrt'.includes(next)) {
          repaired += ch + next;
          i++;
        } else if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(cleaned.slice(i + 2, i + 6))) {
          repaired += cleaned.slice(i, i + 6);
          i += 5;
        } else {
          repaired += '\\\\';
        }
        continue;
      }
      const code = ch.charCodeAt(0);
      repaired += code < 0x20 ? (ch === '\n' ? '\\n' : ch === '\r' ? '\\r' : ch === '\t' ? '\\t' : ' ') : ch;
    }
    return JSON.parse(repaired);
  }
}

export async function generateJson(prompt: string, maxOutputTokens = 6000): Promise<any> {
  const ai = getClient();
  if (!ai) throw new Error('MISSING_GEMINI_KEY');

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          maxOutputTokens,
          temperature: 0.35,
        },
      });

      if (!response.text) throw new Error('EMPTY_GEMINI_RESPONSE');
      return parseModelJson(response.text);
    } catch (error: any) {
      const status = error?.status ?? error?.code;
      const temporary = [429, 500, 502, 503, 504].includes(Number(status));

      if (!temporary || attempt === 2) {
        if (temporary) throw new Error('GEMINI_TEMPORARILY_UNAVAILABLE');
        throw error;
      }

      await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }

  throw new Error('GEMINI_TEMPORARILY_UNAVAILABLE');
}

export function methodGuard(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return false;
  }
  return true;
}

export function fail(res: ApiResponse, error: unknown, fallback: string) {
  if (error instanceof Error && error.message === 'MISSING_GEMINI_KEY') {
    res.status(500).json({
      error: 'Course generation is not configured yet. Contact support.',
    });
    return;
  }

  if (error instanceof Error && error.message === 'GEMINI_TEMPORARILY_UNAVAILABLE') {
    res.status(503).json({
      error: 'Gemini is temporarily busy. Your notes are not the problem. Please try again shortly.',
    });
    return;
  }

  console.error('Questborne Gemini request failed:', error);
  res.status(502).json({ error: fallback });
}
