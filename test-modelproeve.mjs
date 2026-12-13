// node test-modelproeve.mjs - prøven Gemini mod Claude (11/12-2026). Ingen netværk, ingen udgifter.
import { somTekst, somGeminiSvar, claudePris } from './src/lib/claude-skriv.mjs';
import { laesForbrug, blindOrden, laesbar, blindSide } from './modelproeve.mjs';
import { SKRIV_MODEL, ruting } from './src/lib/model.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };

// Uden SKRIV_MODEL kører robotten som før
t('slukket som standard', [SKRIV_MODEL, ruting.kunGemini], ['', false]);

// Kun ren tekst går til Claude
t('streng', somTekst('hej'), 'hej');
t('tekstdele', somTekst(['a', { text: 'b' }]), 'a\n\nb');
t('PDF bliver hos Gemini', somTekst([{ inlineData: { mimeType: 'application/pdf', data: 'x' } }, { text: 'p' }]), null);
t('video bliver hos Gemini', somTekst([{ fileData: { fileUri: 'u' } }]), null);
t('objekt bliver hos Gemini', somTekst({ contents: [] }), null);

// Svaret ligner Gemini
const s = somGeminiSvar({ content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'TITLE: x' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 } });
t('tekst', s.response.text(), 'TITLE: x');
t('STOP', s.response.candidates[0].finishReason, 'STOP');
t('klippet', somGeminiSvar({ content: [], stop_reason: 'max_tokens', usage: {} }).response.candidates[0].finishReason, 'MAX_TOKENS');
t('afvist', somGeminiSvar({ content: [], stop_reason: 'refusal', usage: {} }).response.candidates[0].finishReason, 'SAFETY');
t('tokens', s.response.usageMetadata, { promptTokenCount: 10, candidatesTokenCount: 5 });

// Pris (Sonnet 5.5: 2/10 USD, cache-læsning 0,10, cache-skrivning 2,50 pr. mio.)
t('pris', +claudePris('claude-sonnet-5-5', { input_tokens: 1e6, output_tokens: 1e5, cache_read_input_tokens: 1e6, cache_creation_input_tokens: 0 }).toFixed(4), 3.1);

// Runner
t('forbrug summeres', laesForbrug('x\nFORBRUG: {"usd":1.5,"claudeUsd":1}\ny\nFORBRUG: {"usd":0.5}\n'), { usd: 2, claudeUsd: 1 });
t('blind orden', blindOrden(['a', 'b'], (() => { let i = 0; return () => i++ % 2; })()), { a: ['gemini', 'claude'], b: ['claude', 'gemini'] });
t('læsbar', laesbar('---\ntitle: "Hej"\nx: 1\n---\nKrop'), { titel: 'Hej', krop: 'Krop' });
const side = blindSide([{ slug: 's', spoergsmaal: 'Q <b>', tekster: [{ titel: 'A', krop: '<script>' }, { titel: 'B', krop: 'b' }] }]);
t('blind side escaper', [side.includes('&lt;script&gt;'), side.includes('<script>'), /gemini|claude/i.test(side)], [true, false, false]);

// Kilderegel (trin 1, 13/12): præcis de navne, talUdenKilde godtager
const { kildenavnRegel, talUdenKilde } = await import('./src/lib/kildetjek.mjs');
const regel = kildenavnRegel(['Digital Foundry', 'ign', 'ign'], 'Strufzy');
t('regel nævner kildenavne', ['"Digital Foundry"', '"ign"', '"Strufzy"'].map((n) => regel.includes(n)), [true, true, true]);
t('regel uden dubletter', regel.split('"ign"').length - 1, 1);
t('regel tom uden navne', kildenavnRegel([], ''), '');
t('Sony uden for listen tæller ikke', talUdenKilde('## Specs\nSony lists 16 GB of GDDR6 memory.\n', ['Digital Foundry'], 'Strufzy').length, 1);
t('navn fra listen tæller', talUdenKilde('## Specs\nDigital Foundry measured 16 GB of GDDR6 memory.\n', ['Digital Foundry'], 'Strufzy').length, 0);

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests OK');
process.exit(fejl ? 1 : 0);
