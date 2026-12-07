import { GoogleGenAI } from '@google/genai';

/** Run with: npm run check:gemini. Tells you exactly what is wrong with your Gemini setup. */
const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL ?? 'gemini-3.8-flash';

console.log(`Model: ${model}`);
if (!key) {
  console.log('GEMINI_API_KEY is MISSING. Add it to .env (same folder as package.json) and run again.');
  process.exit(1);
}
console.log(`GEMINI_API_KEY: ${key.slice(0, 4)}… (${key.length} characters)`);
if (!key.startsWith('AIza')) {
  console.log('Warning: real Gemini API keys start with "AIza". A value like "gen-lang-client-…" is a Google Cloud PROJECT ID, not a key.');
  console.log('Create a key at https://aistudio.google.com/apikey and paste it into .env.');
}

const ai = new GoogleGenAI({ apiKey: key });
try {
  const r = await ai.models.generateContent({ model, contents: 'Reply with the single word OK.' });
  console.log(`Gemini replied: ${JSON.stringify(r.text)}. Your setup works.`);
} catch (e) {
  console.log('Gemini call FAILED:');
  console.log(e instanceof Error ? e.message : e);
  try {
    const names: string[] = [];
    for await (const m of await ai.models.list()) if (m.name?.includes('gemini')) names.push(m.name.replace('models/', ''));
    if (names.length) console.log(`Models your key can see (set GEMINI_MODEL to one of these):\n  ${names.slice(0, 20).join('\n  ')}`);
  } catch {
    /* listing models also failed, so the key itself is probably the problem */
  }
  process.exit(1);
}
