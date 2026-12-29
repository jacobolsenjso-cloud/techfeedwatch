// node test-mine-vaerktoejer.mjs - "My tools" (src/lib/mine-vaerktoejer.mjs, 29/12-2026).
import fs from 'node:fs';
import { PLANER, GRUPPER, forslag, planer, senderTil, sorter } from './src/lib/mine-vaerktoejer.mjs';
import { RUTER } from './src/lib/send-videre.mjs';
let fejl = 0, antal = 0;
const t = (navn, f, v = true) => { antal++; if (JSON.stringify(f) !== JSON.stringify(v)) { fejl++; console.log(`FEJL ${navn}\n     fik ${JSON.stringify(f)}\n     vil ${JSON.stringify(v)}`); } };

// Værktøjerne læses fra tools.ts, så et omdøbt værktøj bliver opdaget her
const kilde = fs.readFileSync('src/lib/tools.ts', 'utf8').split('export const TOOLS')[1];
const V = [...kilde.matchAll(/slug: '([a-z0-9-]+)',[\s\S]*?title: (['"])(.*?)\2,[\s\S]*?category: '(\w+)'/g)].map((m) => ({ slug: m[1], titel: m[3], kategori: m[4] }));
t('alle værktøjer læst', V.length, (kilde.match(/^\s+slug: '/gm) || []).length);
const findes = new Set(V.map((v) => v.slug));

for (const p of PLANER) {
  t(`${p.id}: værktøjerne findes`, p.trin.filter(([s]) => !findes.has(s)), []);
  t(`${p.id}: ingen gentagelse`, new Set(p.trin.map(([s]) => s)).size, p.trin.length);
  t(`${p.id}: 3-5 trin med tekst`, p.trin.length >= 3 && p.trin.length <= 5 && p.trin.every(([, x]) => /^[A-Z].*\.$/.test(x)));
}
t('planernes id er forskellige', new Set(PLANER.map((p) => p.id)).size, PLANER.length);

// "Kan sende videre" må kun loves, når knappen findes på siden
const aac = fs.readFileSync('src/pages/tools/ai-answer-checker.astro', 'utf8');
t('AI Answer Checkers egne knapper', senderTil('ai-answer-checker').filter((s) => !aac.includes(`link('${s}'`)), []);
t('ruterne fra trin 2', senderTil('word-counter'), RUTER['word-counter'].til);
t('uden rute', senderTil('loan-calculator'), []);

const b = (...s) => s.map((x, i) => ({ s: x, t: 1000 - i, n: 1 }));
const slugs = (l) => l.map((x) => x.slug);
t('intet brugt, intet forslag', forslag([], V), []);
t('ukendt værktøj i lageret', forslag(b('constructor', 'findes-ikke'), V), []);
let f = forslag(b('word-counter'), V);
t('vejene fra trin 2 først', slugs(f), ['readability-checker', 'ai-slop-checker']);
t('grunden er sand', f[0].grund, 'Word & Character Counter can send its result straight here.');
f = forslag(b('word-counter', 'schema-generator'), V);
t('to kilder, højst to pr. kilde', slugs(f), ['readability-checker', 'ai-slop-checker', 'schema-validator']);
t('ikke det, man har brugt', forslag(b('readability-checker', 'word-counter', 'ai-slop-checker'), V).some((x) => ['readability-checker', 'word-counter', 'ai-slop-checker'].includes(x.slug)), false);
f = forslag(b('website-history-checker'), V);
t('næste trin i et færdigt forslag', f[0], { slug: 'site-passport', grund: 'The step after Website History Checker in “Look into a website before you buy it”.' });
f = forslag(b('loan-calculator'), V);
t('ellers samme slags opgave', f, [{ slug: 'inflation-calculator', grund: 'Also for money, like Loan Payment Calculator.' }, { slug: 'compound-calculator', grund: 'Also for money, like Loan Payment Calculator.' }]);
t('adgangskoder fører ikke til PC Passport', slugs(forslag(b('password-generator'), V)), ['password-leak-checker']);
t('gruppernes værktøjer findes', GRUPPER.flatMap(([, s]) => s).filter((s) => !findes.has(s)), []);
const UDEN = ['quantum-speedup-calculator']; // hører ikke sammen med noget, og så er intet forslag bedre end et dumt
t('alt brugt', forslag(b(...V.map((v) => v.slug)), V), []);
for (const v of V) { // hvert eneste værktøj giver noget, og aldrig sig selv
  const x = forslag(b(v.slug), V);
  t(`forslag efter ${v.slug}`, x.length > 0 !== UDEN.includes(v.slug) && x.length <= 4 && !slugs(x).includes(v.slug) && new Set(slugs(x)).size === x.length);
}

let p = planer([]);
t('uden brug: fast rækkefølge', p.map((x) => x.id), PLANER.map((x) => x.id));
t('uden brug: første trin', p.every((x) => x.naeste === 0 && x.brugt === 0));
p = planer(b('gpu-hotspot-checker', 'meta-tag-generator'));
t('i gang står først', p.slice(0, 2).map((x) => [x.id, x.naeste, x.brugt, x.ialt]), [['pc', 2, 1, 4], ['new-page', 1, 1, 5]]);
p = planer(b('local-ai-calculator', 'pc-passport'));
t('sidste trin brugt: tilbage til det manglende', p[0].naeste, 1);
p = planer(b('ai-code-checker', 'command-explainer', 'why-wont-it-install'));
t('alle trin brugt', [p[0].id, p[0].naeste, p[0].brugt], ['ai-code', -1, 3]);
t('ét værktøj i to forslag', planer(b('readability-checker')).slice(0, 2).map((x) => x.id), ['ai-answer', 'article']);

t('fast rækkefølge', planer(b('pc-passport'), PLANER.map((x) => x.id)).map((x) => x.id), PLANER.map((x) => x.id));
const l = [{ s: 'a', t: 3, n: 1 }, { s: 'b', t: 2, n: 5 }, { s: 'c', t: 1, n: 1 }];
t('senest', sorter(l, false).map((x) => x.s), ['a', 'b', 'c']);
t('mest', sorter(l, true).map((x) => x.s), ['b', 'a', 'c']);
t('listen selv er urørt', l.map((x) => x.s), ['a', 'b', 'c']);
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`); process.exit(fejl ? 1 : 0);
