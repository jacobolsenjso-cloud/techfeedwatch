// node test-forskning.mjs - forskningstjekket (src/lib/forskning.mjs). Ingen netværk, ingen udgifter.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { forskningsId, tjekForskning, erForskningsadvarsel } from './src/lib/forskning.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };

// Adresse -> studiets nummer. Formerne er dem, der står i sitets artikler.
for (const [u, v] of [
  ['https://arxiv.org/abs/2005.06787', 'doi:10.48550/arxiv.2005.06787'],
  ['https://arxiv.org/html/2311.09735v3', 'doi:10.48550/arxiv.2311.09735'],
  ['https://arxiv.org/pdf/2509.21361?', 'doi:10.48550/arxiv.2509.21361'],
  ['https://arxiv.org/pdf/2210.12753v1.pdf', 'doi:10.48550/arxiv.2210.12753'],
  ['https://pubmed.ncbi.nlm.nih.gov/40131086/', 'pmid:40131086'],
  ['https://pmc.ncbi.nlm.nih.gov/articles/PMC6830520/', 'pmcid:PMC6830520'],
  ['https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6830520/', 'pmcid:PMC6830520'],
  ['https://doi.org/10.1038/nature12373', 'doi:10.1038/nature12373'],
  ['https://doi.org/10.1016/S0140-6736(97)11096-0', 'doi:10.1016/s0140-6736(97)11096-0'],
  ['https://link.aps.org/doi/10.1103/PhysRevLett.134.090601', 'doi:10.1103/physrevlett.134.090601'],
  ['https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0219115', 'doi:10.1371/journal.pone.0219115'],
  ['https://www.frontiersin.org/journals/robotics-and-ai/articles/10.3389/frobt.2025.1735198/full', 'doi:10.3389/frobt.2025.1735198'],
  ['https://www.nature.com/articles/s41586-019-1666-5', 'doi:10.1038/s41586-019-1666-5'],
  ['https://www.nature.com/articles/d41586-019-03213-z', 'doi:10.1038/d41586-019-03213-z'],
  ['https://ieeexplore.ieee.org/document/9928196/', null],
  ['https://www.nist.gov/', null], ['https://eastymarketinggroup.com/', null], ['ikke en adresse', null],
]) t(u, forskningsId(u), v);

const svar = {
  'doi:10.48550/arxiv.1': { title: 'Good Study', type: 'article', cited_by_count: 385, is_retracted: false, publication_year: 2024 },
  'doi:10.1016/s0140-6736(97)11096-0': { title: 'RETRACTED: Bad Study', type: 'article', cited_by_count: 3585, is_retracted: true, publication_year: 1998 },
  'doi:10.48550/arxiv.2005.06787': { title: 'Only Online', type: 'preprint', cited_by_count: 0, is_retracted: false, publication_year: 2020 },
};
let kaldt = [];
const hent = async (u) => { kaldt.push(u); const id = decodeURIComponent(new URL(u).pathname.replace('/works/', '')); return svar[id] ? { ok: true, status: 200, json: async () => svar[id] } : { ok: false, status: 404, json: async () => ({}) }; };
const stille = () => {};
const md = `---\ntitle: "X"\n---\n\nText [bad](https://doi.org/10.1016/S0140-6736(97)11096-0) and [again](https://doi.org/10.1016/S0140-6736(97)11096-0).\n\n## Sources\n\n- [Preprint](https://arxiv.org/abs/2005.06787) — arxiv.org\n- [NIST](https://www.nist.gov/)\n- [Unknown](https://arxiv.org/abs/9999.99999)\n`;
const r = await tjekForskning(md, { hent, log: stille });
t('hvert studie slås op én gang, andre links aldrig', kaldt.length, 3);
t('kun studiets nummer sendes ud (ingen e-mail, ingen titel)', kaldt.every((u) => /^https:\/\/api\.openalex\.org\/works\/[^?]+\?select=[a-z_,]+$/.test(u)), true);
t('kun trukket tilbage giver en advarsel', r.advarsler.length, 1);
t('advarslen siger, hvad Jacob skal gøre', [/trukket tilbage/.test(r.advarsler[0]), r.advarsler[0].includes('Bad Study'), erForskningsadvarsel(r.advarsler[0])], [true, true, true]);
t('studierne kan vises', r.studier.map((s) => [s.titel, s.citeret, s.preprint, s.trukket]), [['RETRACTED: Bad Study', 3585, false, true], ['Only Online', 0, true, false]]);
t('ukendt studie tælles, men er ikke en fejl', r.ukendte, 1);
t('artikel uden forskning: intet opslag', await tjekForskning('[a](https://www.ibm.com/x)', { hent: () => { throw new Error('må ikke kaldes'); }, log: stille }), null);

// Nede eller travlt: kladden må aldrig gå tabt, og Jacob får ingen falsk advarsel
for (const [navn, h] of [['nede', async () => { throw new Error('fetch failed'); }], ['loft nået', async () => ({ ok: false, status: 429, json: async () => ({}) })]]) {
  const x = await tjekForskning(md, { hent: h, log: stille });
  t(`OpenAlex ${navn}`, [x.advarsler, x.studier, x.ikkeTjekket], [[], [], 3]);
}

// Hele vejen: gemKladde lægger advarslen på kladden, og en rettelse tjekkes på ny
const ROD = fs.mkdtempSync(path.join(os.tmpdir(), 'tfw-forsk-'));
Object.assign(process.env, { KLADDE_ROD: ROD, KLADDE_NOEGLE: crypto.randomBytes(32).toString('base64'), KONTROLLANT: 'fra' });
fs.mkdirSync(path.join(ROD, 'src/content/videos'), { recursive: true }); fs.mkdirSync(path.join(ROD, 'src/data'), { recursive: true });
globalThis.fetch = hent;
const K = await import('./src/lib/kladder.mjs');
const { udfoer } = await import('./kladder.mjs');
const { krypter } = await import('./src/lib/kryptering.mjs');
const { retNote } = await import('./src/lib/godkendlaas.mjs');
const ord = Array.from({ length: 700 }, (_, i) => `word${i % 50}`).join(' ');
const krop = (link) => `## What is a test\n\n${ord}\n\n## Sources\n\n- [Example](https://example.com/kilde)\n${link ? '- [Study](https://doi.org/10.1016/S0140-6736(97)11096-0)\n' : ''}`;
const fm = '---\ntitle: "What Is a Test and Why It Matters"\nyoutubeId: "abcdefghijk"\ndate: "2026-11-19"\ntags:\n  - "AI & Tech"\nsummary: "Kort resume af artiklen her."\nmetaDescription: "A clear meta description for the test article that is long enough to pass the length check here."\nfaqs:\n  - question: "What is it?"\n    answer: "A test."\n---\n\n';
let k = await K.gemKladde({ slug: 'what-is-a-test', markdown: fm + krop(true), type: 'ny' });
const harAdv = (x) => (x.visning.advarsler || []).filter(erForskningsadvarsel).length;
t('ny kladde: advarsel og studie er med', [harAdv(k), k.forskning?.studier?.length], [1, 1]);
const ny = (link) => async () => ({ title: 'What Is a Test and Why It Matters', metaDescription: 'A clear meta description for the test article that is long enough to pass the length check here.', summary: 'Kort.', faqs: [{ question: 'What is it?', answer: 'A test.' }], body: krop(link), changes: 'x' });
const opg = (x, note = '') => [{ kladde: x, handling: 'omskriv', note, tid: '2026-12-14T10:00:00Z' }];
await udfoer(opg((await K.laesKladder())[0]), { kald: ny(true), rod: ROD }); k = (await K.laesKladder())[0];
t('rettelse med studiet stadig i: én advarsel, ikke to', [k.version, harAdv(k)], [2, 1]);
// Jacob trykker "Ret fejlene": noten kommer fra retNote, og kildelinjen skal kunne fjernes (ellers en blindgyde)
const note = await krypter(retNote(k.visning, {}), process.env.KLADDE_NOEGLE);
let prompt = '';
await udfoer(opg(k, note), { kald: async (p) => { prompt = p; return { ...(await ny(false)()), body: krop(false) + '\nSee [it](https://doi.org/10.1016/S0140-6736(97)11096-0).' }; }, rod: ROD }); k = (await K.laesKladder())[0];
t('studiet må ikke blive stående i teksten', [k.version, /trukket tilbage/.test(k.fejl || '')], [2, true]);
t('modellen får en kildeliste uden studiet', prompt.includes('- [Study]('), false);
await udfoer(opg(k, note), { kald: ny(false), rod: ROD }); k = (await K.laesKladder())[0];
t('rettelse uden studiet: advarslen er væk', [k.version, harAdv(k), k.forskning ?? null], [3, 0, null]);
t('siden viser studierne', /k\.forskning/.test(fs.readFileSync('src/pages/godkend.astro', 'utf8')), true);
t('testen kører på GitHub før robotten', /test-forskning\.mjs/.test(fs.readFileSync('.github/workflows/daily-update.yml', 'utf8')), true);

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests OK');
process.exit(fejl ? 1 : 0);
