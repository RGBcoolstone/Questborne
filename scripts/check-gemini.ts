import { GoogleGenAI } from '@google/genai';

const key = process.env.GEMINI_API_KEY?.trim();

if (!key) {
  console.error('GEMINI_API_KEY is missing. Add it to your .env file.');
  process.exit(1);
}

if (!key.startsWith('AIza') && !key.startsWith('AQ.')) {
  console.error('GEMINI_API_KEY has an unrecognised format. Google AI Studio keys may start with AIza or AQ.');
  process.exit(1);
}

try {
  const ai = new GoogleGenAI({ apiKey: key });
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const response = await ai.models.generateContent({
    model,
    contents: 'Reply with exactly: Questborne Gemini connection OK',
    config: { maxOutputTokens: 40, temperature: 0 },
  });

  if (!response.text?.trim()) {
    throw new Error('Gemini returned an empty response.');
  }

  console.log('Gemini API connection successful.');
  console.log('Model:', model);
  console.log('Response:', response.text.trim());
} catch (error) {
  console.error('Gemini API connection failed.');
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
