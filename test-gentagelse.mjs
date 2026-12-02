// Selvtest af "første afsnit gentager resuméet" (2/12-2026) - uden net og uden Gemini (falsk Gemini).
// Kør: node test-gentagelse.mjs   (slutter med kode 1, hvis et tjek fejler)
import { lighed, gentagerResume, foersteAfsnit, indledningsAfsnit, erstatAfsnit, GRAENSE } from './src/lib/gentagelse.mjs';
import { retGentagelse } from './src/lib/kontrollant.mjs';

let fejl = 0, ok = 0;
const tjek = (navn, betingelse, info = '') => { if (betingelse) ok++; else { fejl++; console.log(`FEJL: ${navn} ${info}`); } };

// --- Den rigtige sag: SEO-firma-kladden, version 7 (2/12-2026) ---
const RESUME = 'An SEO firm is an outside agency that helps your website earn higher positions in organic search results. These specialists fix technical website errors, write helpful articles, and build online trust. Working with an honest team expands customer traffic, while bad contractors risk search penalties.';
const P1 = 'An SEO firm is a specialized agency that helps your website earn higher rankings and visibility in search engine results. Businesses hire them to make websites easier to find, use, and browse on search engines.';
const P2 = 'These specialized teams help company sites show up when people search online for products, services, or answers. They improve page speed and write helpful articles.';
const ERF = '**My experience:** In my experience, you have to do your own research before you choose SEO tools.';
const BODY = `${P1}\n\n${P2}\n\n${ERF}\n\n## What services do SEO firms provide?\n\nSEO firms fix technical website errors.\n`;

tjek('SEO-kladden: første afsnit gentager resuméet', gentagerResume(RESUME, BODY).gentager, String(lighed(RESUME, P1)));
tjek('SEO-kladden: andet afsnit gentager ikke', lighed(RESUME, P2) < GRAENSE, String(lighed(RESUME, P2)));
// Almindelige fælles emneord er ikke en gentagelse (målt på live artikler)
tjek('fælles emne er ikke gentagelse', !gentagerResume(
  'Cybersecurity frameworks give teams a shared plan for protecting systems and data from attacks.',
  'Most companies adopt a framework after a breach, when auditors ask how risks are tracked and who owns each control.\n\n## Why it matters\n').gentager);
tjek('ordret gentagelse fanges', lighed('The financial sector is undergoing a fundamental reorientation, shifting from banks to code.', 'The financial sector is undergoing a fundamental reorientation, shifting from banks to code. More follows.') > 0.9);
tjek('korte sætninger tæller ikke', lighed('AI helps. It works.', 'AI helps. It works.') === 0);

// --- Indledningen ---
tjek('første afsnit = P1', foersteAfsnit(BODY) === P1);
tjek('erfaringsboksen er ikke et indledningsafsnit', indledningsAfsnit(BODY).length === 2);
tjek('starter med overskrift: intet første afsnit', foersteAfsnit('## Heading\n\nText here that is long enough.') === null);
tjek('billede springes over', foersteAfsnit(`![x](/a.webp)\n\n${P1}`) === P1);

// --- Udskift og fjern ---
const udskiftet = erstatAfsnit(BODY, P1, 'NEW OPENING.');
tjek('udskift: kun afsnittet ændres', udskiftet.startsWith('NEW OPENING.\n\n' + P2) && udskiftet.includes(ERF));
const fjernet = erstatAfsnit(BODY, P1, '');
tjek('fjern: P2 bliver første afsnit uden tom linje', fjernet.startsWith(P2) && !/\n{3,}/.test(fjernet));
tjek('ukendt afsnit: intet ændres', erstatAfsnit(BODY, 'findes ikke', 'x') === BODY);

// --- retGentagelse med falsk Gemini ---
const gemini = (svar) => ({ getGenerativeModel: () => ({ generateContent: async () => ({ response: { text: () => JSON.stringify([svar]), usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 10 }, candidates: [{ finishReason: 'STOP' }] } }) }) });
const rap = () => ({ rettelser: [], ikkeRettet: [], kunneIkke: [] });
const stille = () => {};

{ // en god omskrivning bruges
  const f = { resume: RESUME, brodtekst: BODY }, r = rap();
  const NY = 'Hiring one is a bigger decision than it looks, because the work touches your code, your content and your reputation.';
  await retGentagelse(gemini({ paragraph: NY }), f, r, stille);
  tjek('god omskrivning: brugt', f.brodtekst.startsWith(NY + '\n\n' + P2), f.brodtekst.slice(0, 120));
  tjek('god omskrivning: vist som rettelse', r.rettelser.length === 1 && r.rettelser[0].type === 'GENTAGELSE' && r.rettelser[0].efter === NY);
  tjek('god omskrivning: erfaring og resten urørt', f.brodtekst.includes(ERF) && f.brodtekst.includes('## What services'));
}
{ // en omskrivning, der stadig gentager, bruges ikke
  const f = { resume: RESUME, brodtekst: BODY }, r = rap();
  await retGentagelse(gemini({ paragraph: 'An SEO firm is an outside agency that helps your website earn higher positions in search.' }), f, r, stille);
  tjek('gentager stadig: ikke brugt', f.brodtekst === BODY);
  tjek('gentager stadig: vist som ikke rettet', r.ikkeRettet.length === 1 && r.ikkeRettet[0].type === 'GENTAGELSE');
}
{ // REMOVE, når der er et afsnit mere
  const f = { resume: RESUME, brodtekst: BODY }, r = rap();
  await retGentagelse(gemini({ paragraph: 'REMOVE' }), f, r, stille);
  tjek('REMOVE: afsnittet fjernet', f.brodtekst.startsWith(P2));
  tjek('REMOVE: vist som fjernet', r.rettelser.length === 1 && r.rettelser[0].efter === '');
}
{ // REMOVE, når det er indledningens eneste afsnit: ikke fjernet
  const ene = `${P1}\n\n## Heading\n\nMore.`;
  const f = { resume: RESUME, brodtekst: ene }, r = rap();
  await retGentagelse(gemini({ paragraph: 'REMOVE' }), f, r, stille);
  tjek('eneste afsnit: ikke fjernet', f.brodtekst === ene && r.ikkeRettet.length === 1);
}
{ // nye links fjernes fra omskrivningen
  const f = { resume: RESUME, brodtekst: BODY }, r = rap();
  await retGentagelse(gemini({ paragraph: 'Hiring one is a [bigger decision](https://spam.example) than it looks for most owners of small sites.' }), f, r, stille);
  tjek('nyt link fjernet', !f.brodtekst.includes('spam.example') && f.brodtekst.startsWith('Hiring one is a bigger decision'));
}
{ // ingen gentagelse: intet kald, intet ændret
  let kaldt = 0;
  const g = { getGenerativeModel: () => ({ generateContent: async () => { kaldt++; return {}; } }) };
  const f = { resume: 'Search engines rank pages with secret formulas that change every week and nobody outside controls.', brodtekst: BODY }, r = rap();
  await retGentagelse(g, f, r, stille);
  tjek('ingen gentagelse: intet kald', kaldt === 0 && f.brodtekst === BODY && !r.rettelser.length && !r.ikkeRettet.length);
}

console.log(`\n${ok} OK, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
