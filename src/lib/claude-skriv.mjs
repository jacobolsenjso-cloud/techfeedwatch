// Claude som skribent. Prøvet mod Gemini 11/12 og 13/12-2026; skriver de nye artikler fra 14/12-2026 (Jacobs ja).
// Slås kun til med SKRIV_MODEL (fx claude-sonnet-5-5). Uden den kører robotten præcis som før.
//
// Mellemvejen: Claude tager rene tekstkald (skrivning, omskrivning, læsbarhed, stemme ...).
// Kald med Google-søgning, PDF/billeder/video og kontrollanten bliver hos Gemini (se hentModel i
// model.mjs). Så tjekkes en Claude-tekst af den samme kontrollant som en Gemini-tekst.
//
// Svaret pakkes, så det ligner et Gemini-svar: response.text(), candidates[0].finishReason og
// usageMetadata. Derfor skal add-video.mjs ikke ændres.
// SDK'en hentes først ved første Claude-kald, så robotten uden SKRIV_MODEL ikke engang indlæser den.

// USD pr. mio. tokens (platform.claude.com/docs/en/about-claude/pricing, læst 11/12-2026).
export const CLAUDE_PRIS = {
  'claude-sonnet-5-5': { ind: 2, ud: 10, cacheLaes: 0.1, cacheSkriv: 2.5 },
  'claude-opus-5-5': { ind: 4, ud: 20, cacheLaes: 0.2, cacheSkriv: 5 },
};

// Kun ren tekst kan sendes videre. Alt andet (PDF, billeder, YouTube) bliver hos Gemini.
export function somTekst(input) {
  if (typeof input === 'string') return input;
  if (!Array.isArray(input)) return null;
  const dele = [];
  for (const d of input) {
    if (typeof d === 'string') dele.push(d);
    else if (d && typeof d.text === 'string' && Object.keys(d).length === 1) dele.push(d.text);
    else return null;
  }
  return dele.join('\n\n');
}

// Gemini-svarets form, bygget af et Claude-svar.
export function somGeminiSvar(msg) {
  const tekst = (msg.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  const finish = msg.stop_reason === 'end_turn' || msg.stop_reason === 'stop_sequence' ? 'STOP'
    : msg.stop_reason === 'max_tokens' ? 'MAX_TOKENS'
      : msg.stop_reason === 'refusal' ? 'SAFETY' : String(msg.stop_reason || 'OTHER').toUpperCase();
  const u = msg.usage || {};
  return {
    response: {
      text: () => tekst,
      candidates: [{ finishReason: finish, content: { parts: [{ text: tekst }] } }],
      usageMetadata: { promptTokenCount: u.input_tokens || 0, candidatesTokenCount: u.output_tokens || 0 },
    },
    claudeUsage: u,
  };
}

export function claudePris(model, u) {
  const p = CLAUDE_PRIS[model] || CLAUDE_PRIS['claude-sonnet-5-5'];
  return ((u.input_tokens || 0) * p.ind + (u.output_tokens || 0) * p.ud
    + (u.cache_read_input_tokens || 0) * p.cacheLaes + (u.cache_creation_input_tokens || 0) * p.cacheSkriv) / 1e6;
}

// Læses af sidste trin i workflowet, som gør kørslen rød (mail til Jacob). Skrives af meldClaudeStop i model.mjs.
export const STOPFIL = '_gemini-stop.txt';
// Går over af sig selv: travlt, kortvarigt nede eller intet net.
export function claudeMidlertidig(e) {
  return e?.status === 429 || e?.status >= 500 || /connection error|timed out|fetch failed/i.test(String(e?.message || e));
}
// Fejl, kun et menneske kan rette: nøgle (401/403), betaling (402), tom saldo eller eget loft (kommer som 400).
export function claudeBlokeret(e) {
  return [401, 402, 403].includes(e?.status)
    || /credit balance|usage limits|could not resolve authentication/i.test(String(e?.message || e));
}

let klient = null;
// maxRetries 5 (SDK'ens standard er 2): et kort udfald må ikke koste en artikel, Gemini allerede har søgt til.
async function hentKlient() {
  if (!klient) { const { default: Anthropic } = await import('@anthropic-ai/sdk'); klient = new Anthropic({ maxRetries: 5 }); }
  return klient;
}

// Ét bittelille kald, FØR Gemini bruger penge på forarbejdet. Uden det ville en tom Claude-konto koste
// et nyt forarbejde hver time hele dagen.
export async function claudeKlar(model, k = null) {
  try {
    await (k || await hentKlient()).messages.create({ model, max_tokens: 16, messages: [{ role: 'user', content: 'Reply OK' }] });
    return { klar: true, blokeret: false, fejl: '' };
  } catch (e) {
    return { klar: false, blokeret: claudeBlokeret(e), fejl: String(e?.message || e).slice(0, 300) };
  }
}

// opts: Gemini-opts (generationConfig.maxOutputTokens, systemInstruction). temperature og thinkingConfig
// ignoreres: Claude Sonnet 5.5 afviser temperature, og tænkning styres med effort.
export async function claudeGenerate(model, opts, tekst) {
  const k = await hentKlient();
  const max = Math.min(Math.max(opts?.generationConfig?.maxOutputTokens || 16000, 8192), 64000);
  const sys = typeof opts?.systemInstruction === 'string' ? opts.systemInstruction
    : opts?.systemInstruction?.parts?.map((p) => p.text).join('\n') || undefined;
  const msg = await k.beta.messages.stream({
    model,
    max_tokens: max,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    cache_control: { type: 'ephemeral' },
    ...(sys ? { system: sys } : {}),
    messages: [{ role: 'user', content: tekst }],
  }).finalMessage();
  return somGeminiSvar(msg);
}
