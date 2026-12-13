// Selvtest af spareplanen (30/11-2026, Jacobs "Ja, lav 1-4"). Intet net, ingen Gemini.
import { vurderRest } from './src/lib/naestenfaerdig.mjs';
import { laeserTjek } from './src/lib/laesertjek.mjs';
import { slutkontrol } from './src/lib/slutkontrol.mjs';
import { kontrollant } from './src/lib/kontrollant.mjs';
import { kladdeAdvarsler } from './src/lib/kladdetjek.mjs';
import { KLADDE_LOFT } from './src/lib/kladder.mjs';
import fs from 'node:fs';
let ok = 0, fejl = 0;
const tjek = (n, b, d = '') => { if (b) ok++; else { fejl++; console.log(`FEJL ${n} ${d}`); } };
globalThis.fetch = async () => ({ ok: false, headers: { get: () => '' }, text: async () => '', arrayBuffer: async () => new ArrayBuffer(0) });

// 1. Højst én kladde må vente
tjek('loftet er 2: robotten holder pause, når 2 kladder venter', KLADDE_LOFT === 2, String(KLADDE_LOFT));

// 2. Stikprøven er ude af den daglige kørsel
const wf = fs.readFileSync('.github/workflows/omskriv-gamle.yml', 'utf8');
tjek('stikprøven køres ikke mere', !/^\s*run: node stikproeve\.mjs/m.test(wf));

// Falsk Gemini, der tæller kald med søgning
const lavFalsk = (svar) => {
  const t = { soeg: 0, alle: 0, prompter: [] };
  const g = { getGenerativeModel: (o) => ({ generateContent: async (inp) => {
    const p = Array.isArray(inp) ? inp.map((x) => x.text || '').join('\n') : String(inp);
    const s = (o.tools || []).some((x) => x.googleSearch); t.alle++; if (s) t.soeg++; t.prompter.push({ p, s });
    const ud = svar(p, s);
    return { response: { text: () => (typeof ud === 'string' ? ud : JSON.stringify(ud)), usageMetadata: {}, candidates: [{ finishReason: 'STOP', groundingMetadata: { webSearchQueries: ['q'] } }] } };
  } }) };
  return { g, t };
};
const hentModelFalsk = (genAI, o) => genAI.getGenerativeModel(o);
const artikel = () => ({ titel: 'Test Title', meta: 'M'.repeat(140), resume: 'A short summary of the robots.', faqs: [{ question: 'Q?', answer: 'An answer about robots here.' }], faktaboks: [], brodtekst: Array.from({ length: 90 }, (_, i) => `Statement number ${i + 1} says that robots moved ${i + 10} boxes in the test.`).join(' ').replace(/(Statement number \d*[05] )/g, '\n\n$1') });

// 2b. Belægtjekket er slukket: kun skeptikeren søger i slutkontrollen
const a1 = artikel(); a1.brodtekst = 'IBM says the robot moved 12 boxes in the test. According to IBM, the robot cost 300 dollars in 2024.';
const b1 = lavFalsk((p) => (/url/.test(p) && /quote/.test(p) && !/verdict/i.test(p) ? [{ n: 1, url: '', quote: '' }] : '[]'));
let rap1 = null, e1 = null;
try { rap1 = await slutkontrol(b1.g, hentModelFalsk, 'm', a1, { soeg: { navne: ['IBM'], fakta: [{ tekst: 'IBM says the robot moved 12 boxes in the test. IBM robot cost 300 dollars in 2024.', url: 'https://ibm.com', kilde: 'IBM' }] }, kanal: '', videoTekst: 'robot moved 12 boxes 300 dollars 2024', research: '', videoNoter: '' }, () => {}); } catch (e) { e1 = e; }
tjek('belægtjekket kører ikke', rap1 && rap1.belaegTjekket === 0, String(e1?.message || JSON.stringify(rap1)));

// 3. Kontrollanten: læser uden søgning, højst 2 kald med søgning
const mistaenk = (p) => [...p.matchAll(/^(\d+)\. (.*)$/gm)].filter((m) => /Statement number (7|33) /.test(m[2])).map((m) => ({ n: Number(m[1]), risk: 3, why: 'odd number' }));
const b2 = lavFalsk((p, s) => {
  if (/first reader/.test(p)) return mistaenk(p);
  if (/careful fact-checker/.test(p)) return [...p.matchAll(/^(\d+)\. (.*)$/gm)].filter((m) => /Statement number 7 /.test(m[2])).map((m) => ({ n: Number(m[1]), type: 'WRONG_FACT', why: 'it was 16', fix: 'Statement number 7 says that robots moved 99 boxes in the test.' }));
  if (/final check of an editor/.test(p)) return [...p.matchAll(/^(\d+)\. /gm)].map((m) => ({ n: Number(m[1]), verdict: 'OK' }));
  return [];
});
const a2 = artikel();
const r2 = await kontrollant(b2.g, a2, { log: () => {} });
tjek('kontrollanten: højst 2 kald med søgning', b2.t.soeg <= 2 && b2.t.soeg >= 1, `${b2.t.soeg} søgekald af ${b2.t.alle}`);
tjek('kontrollanten: alle påstande er læst', r2.paastandeTjekket >= 90, String(r2.paastandeTjekket));
tjek('kontrollanten: den bekræftede fejl er rettet', a2.brodtekst.includes('moved 99 boxes'), JSON.stringify(r2.rettelser));
tjek('kontrollanten: en mistanke, opslaget frikender, ændres ikke', a2.brodtekst.includes('Statement number 33 says that robots moved 42 boxes') && !r2.rettelser.some((x) => /number 33 /.test(x.foer)));
tjek('kontrollanten: ekspertlæsningen søger ikke', b2.t.prompter.filter((x) => /senior subject-matter/.test(x.p)).every((x) => !x.s && !/Google Search/.test(x.p)));

// 3b. Ingen mistanke = ingen søgning
const b3 = lavFalsk(() => []);
await kontrollant(b3.g, artikel(), { log: () => {} });
tjek('ingen mistanke: 0 kald med søgning', b3.t.soeg === 0, String(b3.t.soeg));

// 3c. Flere mistanker end loftet: resten vises for Jacob, ændres ikke
const b4 = lavFalsk((p) => (/first reader/.test(p) ? [...p.matchAll(/^(\d+)\. (.*)$/gm)].map((m) => ({ n: Number(m[1]), risk: /number 88 /.test(m[2]) ? 3 : 1, why: 'unsure' })) : []));
const a4 = artikel(), foer4 = a4.brodtekst;
const r4 = await kontrollant(b4.g, a4, { log: () => {} });
tjek('over loftet: højst 2 søgekald', b4.t.soeg <= 2, String(b4.t.soeg));
tjek('over loftet: teksten er urørt, og rapporten siger, at noget ikke er slået op', a4.brodtekst === foer4 && r4.ikkeSlaaetOp > 0 && r4.kunneIkke.some((x) => /ikke slået op/.test(x)), JSON.stringify([r4.ikkeSlaaetOp, r4.kunneIkke]));
tjek('over loftet: den farligste mistanke slås op', b4.t.prompter.some((x) => x.s && /\. Statement number 88 /.test(x.p)));

// 3d. Fejler opslaget, ændres intet, og rapporten siger det. En fejl må ikke koste mange søgekald.
const b5 = lavFalsk((p) => (/first reader/.test(p) ? mistaenk(p) : /careful fact-checker/.test(p) ? 'ikke json' : []));
const rigtig = globalThis.setTimeout; globalThis.setTimeout = (fn, ms, ...x) => rigtig(fn, ms > 10000 && ms < 60001 ? 0 : ms, ...x);
const a5 = artikel(), foer5 = a5.brodtekst; const r5 = await kontrollant(b5.g, a5, { log: () => {} });
globalThis.setTimeout = rigtig;
tjek('opslag fejler: urørt tekst, vist i rapporten, højst 2 forsøg', a5.brodtekst === foer5 && r5.kunneIkke.some((x) => /opslag/.test(x)) && b5.t.soeg <= 2, JSON.stringify([r5.kunneIkke, b5.t.soeg]));

// 4. Næsten færdig artikel
// Fundene kommer fra den rigtige laeserTjek (falsk model), så formen altid er den, robotten får. 13/12-2026: testen
// brugte selv feltet "saetning", mens laeserTjek leverer "sentence" - på /godkend stod der "[object Object]".
const snubl = Array.from({ length: 7 }, (_, i) => `Stumble sentence number ${i + 1}.`);
const snublModel = { getGenerativeModel: () => ({ generateContent: async () => ({ response: { text: () => JSON.stringify(snubl.map((sentence) => ({ sentence, problem: 'NAME', why: 'x' }))), candidates: [{ finishReason: 'STOP' }], usageMetadata: {} } }) }) };
const snublFund = await laeserTjek(snublModel, snubl.join(' '));
tjek('læsertjekket finder de 7 snublesætninger', snublFund?.length === 7, JSON.stringify(snublFund));
tjek('3 snublesætninger: advarsel med selve sætningerne, ikke stop', (() => { const v = vurderRest({ laeser: (snublFund || []).slice(0, 3) }); return !v.stop && v.advarsler.length === 1 && snubl.slice(0, 3).every((x) => v.advarsler[0].includes(x)) && !/object Object/.test(v.advarsler[0]); })());
tjek('7 snublesætninger: stop med selve sætningerne', (() => { const v = vurderRest({ laeser: snublFund || [] }); return v.stop.includes(snubl[0]) && !/object Object/.test(v.stop); })());
tjek('1 ubesvaret delspørgsmål: advarsel med spørgsmålet', (() => { const v = vurderRest({ ubesvarede: [{ spoergsmaal: 'What are the limits?' }] }); return !v.stop && /What are the limits/.test(v.advarsler[0]); })());
tjek('3 ubesvarede: stop', !!vurderRest({ ubesvarede: Array(3).fill({ spoergsmaal: 'x' }) }).stop);
tjek('1 reklamesætning: advarsel, 3: stop', !vurderRest({ reklame: ['Buy'] }).stop && vurderRest({ reklame: ['Buy'] }).advarsler.length === 1 && !!vurderRest({ reklame: ['a', 'b', 'c'] }).stop);
tjek('3 ensidige: advarsel, 2: intet', vurderRest({ ensidige: ['a', 'b', 'c'] }).advarsler.length === 1 && vurderRest({ ensidige: ['a', 'b'] }).advarsler.length === 0);
tjek('lidt for lange sætninger: advarsel, meget: stop', vurderRest({ ordPrSaetning: 19, ordStop: 18 }).advarsler.length === 1 && !vurderRest({ ordPrSaetning: 19, ordStop: 18 }).stop && !!vurderRest({ ordPrSaetning: 22, ordStop: 18 }).stop);
tjek('alt i orden: ingen advarsel', vurderRest({ laeser: [], ubesvarede: [], reklame: [], ensidige: [], ordPrSaetning: 14, ordStop: 18 }).advarsler.length === 0);
// Slutkontrollen: en fanget sætning, der ikke kan findes, giver advarsel i stedet for at kassere
const b6 = lavFalsk((p) => (/JSON/.test(p) ? [] : '[]'));
const avs = fs.readFileSync('add-video.mjs', 'utf8'), sks = fs.readFileSync('src/lib/slutkontrol.mjs', 'utf8');
tjek('slutkontrollen kasserer ikke for en sætning, der ikke kan findes', !/throw new Error\(`Slutkontrol: \$\{ikkeFundet\}/.test(sks) && !/throw new Error\(`Slutkontrol: \$\{tilbage\.length\}/.test(sks));
tjek('add-video sender advarsler med til kladden', /gemKladde\(\{[^}]*advarsler/.test(avs) && /vurderRest\(/.test(avs));
tjek('ekstra advarsler vises øverst', kladdeAdvarsler('---\ntitle: "T"\n---\n\nText here.\n', [], ['Robotten: en test'])[0] === 'Robotten: en test');
void b6;
console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
