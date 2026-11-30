// Dansk oversættelse af en kladde, så Jacob kan læse den på /godkend (30/11-2026, Jacobs "Ja, kod det").
// Vises KUN på godkend-siden - den kommer aldrig på sitet. Ét Gemini-kald uden Google-søgning. Fejler det, vises
// den engelske tekst; en kladde går aldrig tabt på grund af oversættelsen.
import { laesFelter } from './artikelfelter.mjs';

const PROMPT = (a) => `Translate this article into plain, natural Danish for the site owner, who reads it to check the facts before publishing.
Translate faithfully: change no figure, name, date or claim, add nothing, leave nothing out, and do not correct mistakes - if the English is wrong or odd, the Danish must show it.
Keep the Markdown structure (## headings, lists, tables). Write links as plain text.
Return JSON only: {"title":"...","meta":"...","summary":"...","faqs":[{"question":"...","answer":"..."}],"facts":["..."],"body":"Markdown"}

${JSON.stringify(a)}`;

export async function oversaet(markdown, kald) {
  try {
    const { felt, krop, faqs, faktaboks } = laesFelter(markdown);
    const a = { title: felt('title'), meta: felt('metaDescription'), summary: felt('summary'), faqs, facts: faktaboks.map((f) => f.text), body: String(krop).replace(/\r/g, '').split(/\n## Sources\s*\n/)[0].trim() };
    const r = await kald(PROMPT(a));
    if (!r || typeof r.body !== 'string' || !r.body.trim()) return null;
    const t = (x) => String(x ?? '');
    return { title: t(r.title), meta: t(r.meta), summary: t(r.summary), faqs: (Array.isArray(r.faqs) ? r.faqs : []).map((q) => ({ question: t(q?.question), answer: t(q?.answer) })), facts: (Array.isArray(r.facts) ? r.facts : []).map(t), body: r.body };
  } catch (e) {
    console.log(`::warning::Dansk oversættelse kunne ikke laves: ${String(e.message).split('\n')[0].slice(0, 160)}`);
    return null;
  }
}

// Gemini-kaldet. Uden nøgle (tests, tomgangsalarm) eller med OVERSAET=fra laves ingen oversættelse.
export async function geminiOversaet(markdown) {
  if (process.env.KONTROLLANT !== 'til' || !process.env.GEMINI_API_KEY || process.env.OVERSAET === 'fra') return null;
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const { GEMINI_MODEL, hentModel, forbrug } = await import('./model.mjs');
  const foer = forbrug.usd;
  const r = await oversaet(markdown, async (p) => {
    const s = await hentModel(new GoogleGenerativeAI(process.env.GEMINI_API_KEY), { model: GEMINI_MODEL, generationConfig: { maxOutputTokens: 16384, temperature: 0.2, responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'low' } } }).generateContent(p);
    return JSON.parse(s.response.text().trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
  });
  console.log(`   dansk oversættelse: ${r ? 'lavet' : 'ikke lavet'}, ${(Math.round((forbrug.usd - foer) * 10000) / 10000)} USD`);
  return r;
}
