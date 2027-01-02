// Søgningen på værktøjssiden. Kør: node test-vaerktoejssoegning.mjs
import { TOOLS } from './src/lib/tools.ts';
import { VAERKTOEJ_ORD } from './src/lib/vaerktoej-ord.mjs';
import { lavIndeks, findVaerktoejer } from './src/lib/vaerktoejssoegning.mjs';

let ok = 0; const fejl = [];
const er = (navn, x, info = '') => { if (x) ok++; else fejl.push(`${navn} ${info}`); };
const indeks = lavIndeks(TOOLS.map((t) => ({ id: t.slug, titel: `${t.title} ${t.short}`, ord: VAERKTOEJ_ORD[t.slug] || '', desc: t.description })));
const find = (q) => findVaerktoejer(q, indeks);

for (const t of TOOLS) er(`${t.slug} mangler søgeord i src/lib/vaerktoej-ord.mjs`, VAERKTOEJ_ORD[t.slug]);
for (const s of Object.keys(VAERKTOEJ_ORD)) er(`${s} har søgeord, men findes ikke`, TOOLS.some((t) => t.slug === s));
// Søger man på navnet, skal værktøjet komme først
for (const t of TOOLS) { const r = find(t.title); er(`"${t.title}" først`, r[0] === t.slug, `fik ${r.slice(0, 3)}`); }
for (const t of TOOLS) { const r = find(t.short); er(`"${t.short}" i top 3`, r.slice(0, 3).includes(t.slug), `fik ${r.slice(0, 4)}`); }
// Opgaven med egne ord: skal komme først
const OPGAVER = {
  'make image smaller': 'image-compressor', 'reduce photo size': 'image-compressor', 'combine pdfs': 'merge-pdf', 'extract pages from pdf': 'split-pdf',
  'count words': 'word-counter', 'how many words': 'word-counter', 'is my password hacked': 'password-leak-checker', 'strong password': 'password-generator',
  'is this skill safe': 'claude-md-checker', 'malicious skill': 'claude-md-checker',
  'skill.md template': 'claude-md-templates', 'agents.md': 'claude-md-templates',
  'dopamine shopping': 'pretend-shop', 'fake shopping': 'pretend-shop', 'dark patterns': 'pretend-shop',
  'prompt injection': 'how-ai-agents-get-tricked', 'is my ai agent safe': 'how-ai-agents-get-tricked',
  'who owns this ip': 'attack-tracer', 'am i hacked server log': 'attack-tracer',
  'site audit': 'website-inspection', 'find broken links': 'website-inspection', 'check my whole website': 'website-check', 'what is wrong with my website': 'website-check',
  'install error 1603': 'why-wont-it-install', 'windows error code': 'why-wont-it-install',
  'windows programs out of date': 'pc-passport', 'end of life software': 'pc-passport',
  'how old is a website': 'website-history-checker', 'compare two texts': 'text-diff', 'alphabetical order': 'sort-list', 'website speed': 'pagespeed-checker',
  'monthly payment': 'loan-calculator', 'dollar cost averaging': 'crypto-dca-calculator', 'can i run llm locally': 'local-ai-calculator', 'srt to vtt': 'subtitle-converter',
  'percent off': 'percentage-calculator', 'fake googlebot': 'ai-bot-verifier', 'what does this command do': 'command-explainer', 'electricity cost of my computer': 'pc-power-cost-calculator',
  'check chatgpt answer': 'ai-answer-checker', 'made up quotes': 'ai-quote-checker', 'uppercase': 'case-converter', 'newspapers in the world': 'news-globe', 'how much money can i make on youtube': 'earnings-calculator',
  'how much is my website worth': 'website-value-calculator', 'sell my website': 'website-value-calculator', 'what is my seo worth': 'organic-traffic-value',
};
for (const [q, s] of Object.entries(OPGAVER)) { const r = find(q); er(`"${q}"`, r[0] === s, `fik ${r.slice(0, 4)}`); }
// Stavefejl
for (const [q, s] of Object.entries({ 'pasword generator': 'password-generator', 'imge compresor': 'image-compressor', 'calcultor inflaton': 'inflation-calculator', 'sitmap': 'xml-sitemap-generator' })) er(`stavefejl "${q}"`, find(q)[0] === s, `fik ${find(q).slice(0, 4)}`);
er('tom søgning viser alt', find('') === null && find('   ') === null);
er('vrøvl giver intet', find('xyzzyq').length === 0);
er('kun tegn viser alt', find('???') === null);
er('søgningen er ikke for bred: "pdf"', find('pdf').length <= 4, `fik ${find('pdf')}`);
er('mens man skriver: "comp"', find('comp').includes('image-compressor'));
for (const f of fejl) console.error('FEJL ' + f);
console.log(`${ok} ok, ${fejl.length} fejl`);
process.exit(fejl.length ? 1 : 0);
