// Tallene bag /data/gemini-flash-price-increase/ (27/12-2026, Jacobs ja til at vise robottens forbrug).
// Målt: FORBRUG-linjerne i GitHubs kørselslogge, 14/10-23/12-2026 (første og sidste betalte kørsel): 148 betalte daglige kørsler (summen passer
// med src/data/robot-log.jsonl for alle 148) og 43 omskrivningskørsler. Testlinjer er sorteret fra.
// Frosset med vilje: historien handler om netop denne periode. Ret aldrig et tal uden en ny optælling.
export const MAALT = {
  fra: '2026-10-14', til: '2026-12-23',
  koersler: 191, kald: 11868,
  ind: 39280249, ud: 24101440,        // ud er inkl. "thinking"-tokens
  billeder: 155, billedTokens: 173600, // Gemini Nano Banana 2.1, 1.120 tokens pr. billede
  soegninger: 1817,                    // kun dem, svarene viser: et mindstetal
};
export const FLASH_FOER = { input: 0.75, output: 3.75 };
export const FLASH_EFTER = { input: 1.5, output: 7.5 };
export const PRIS_SOEG = 0.014;        // 14 USD pr. 1.000 (efter 5.000 gratis pr. måned)
export const PRIS_BILLEDTOKEN = 30;    // USD pr. 1 mio. billedtokens, uændret 1/1-2027

export const tokenPris = (p, ind = MAALT.ind, ud = MAALT.ud) => (ind * p.input + ud * p.output) / 1e6;

export function regning() {
  const billeder = (MAALT.billedTokens * PRIS_BILLEDTOKEN) / 1e6;
  const soeg = MAALT.soegninger * PRIS_SOEG;
  const raekke = (p) => { const ind = (MAALT.ind * p.input) / 1e6, ud = (MAALT.ud * p.output) / 1e6; return { ind, ud, billeder, soeg, tokens: ind + ud, ialt: ind + ud + billeder + soeg }; };
  const foer = raekke(FLASH_FOER), efter = raekke(FLASH_EFTER);
  return { foer, efter, stigningPct: (efter.ialt / foer.ialt - 1) * 100, udAndelPct: (foer.ud / foer.tokens) * 100 };
}

// Sitets egne aflæsninger af prissiderne: første gang 24/9-2026 (commit 4f20d0f7) og nu.
export const HISTORIK = [
  { rolle: 'OpenAI, top model', foer: 'GPT-6 Astra', fIn: 10, fUd: 50, nu: 'GPT-6.3 Astra' },
  { rolle: 'Anthropic, top model', foer: 'Claude Fable 5.1', fIn: 10, fUd: 50, nu: 'Claude Fable 5.2' },
  { rolle: 'OpenAI, small model', foer: 'GPT-6 Luna', fIn: 0.1, fUd: 0.5, nu: 'GPT-6 Luna' },
  { rolle: 'Anthropic, small model', foer: 'Claude Haiku 4.5', fIn: 1, fUd: 5, nu: 'Claude Haiku 5.5' },
  { rolle: 'Google, Flash-Lite', foer: 'Gemini 3.1 Flash-Lite', fIn: 0.25, fUd: 1.5, nu: 'Gemini 3.5 Flash-Lite' },
];
