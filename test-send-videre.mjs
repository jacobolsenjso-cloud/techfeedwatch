// node test-send-videre.mjs - "Send videre" mellem værktøjerne (src/lib/send-videre.mjs, 29/12-2026).
import fs from 'node:fs';
import { gem, hent, laes, linjer, kunKode, medHegn, NOEGLE, HOLDBAR, MODTAGERE, RUTER } from './src/lib/send-videre.mjs';
import { tjekKode } from './src/lib/kode-tjek.mjs';
let fejl = 0, antal = 0;
const t = (navn, f, v = true) => { antal++; const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) { fejl++; console.log(`FEJL ${navn}\n     fik ${JSON.stringify(f)}\n     vil ${JSON.stringify(v)}`); } };
const lager = (d = {}) => ({ d, getItem: (k) => (Object.hasOwn(d, k) ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } });
const NU = 1_800_000_000_000, post = { fra: 'word-counter', til: 'readability-checker', tekst: 'Hello\nworld' };

let l = lager();
t('gemmer', gem(l, post, NU));
t('henter det samme', hent(l, 'readability-checker', NU + 1000), { fra: 'word-counter', tekst: 'Hello\nworld' });
t('slettet efter læsning', l.d, {});
t('anden gang er tom', hent(l, 'readability-checker', NU + 2000), null);
gem(l, post, NU); t('forkert side får intet', hent(l, 'word-counter', NU), null); t('og beskeden er væk', l.d, {});
gem(l, post, NU); t('for gammel', hent(l, 'readability-checker', NU + HOLDBAR), null); t('for gammel er også væk', l.d, {});
gem(l, post, NU); t('fra fremtiden', hent(l, 'readability-checker', NU - 5000), null);
t('tom tekst sendes ikke', gem(l, { ...post, tekst: ' \n ' }, NU), false);
t('ukendt modtager', gem(l, { ...post, til: 'constructor' }, NU), false);
t('manglende tekst', gem(l, { ...post, tekst: undefined }, NU), false);
t('intet lager, gem', gem(null, post, NU), false);
t('intet lager, hent', hent(null, 'readability-checker', NU), null);
const fuldt = lager({ [NOEGLE]: 'gammel' }); fuldt.setItem = () => { throw new Error('QuotaExceededError'); };
t('fuldt lager siger nej', gem(fuldt, post, NU), false); t('og efterlader ikke en gammel tekst', fuldt.d, {});
for (const skrald of ['', 'null', '{', '[]', '"x"', '{"til":"readability-checker"}', '{"til":"readability-checker","tekst":5,"tid":1}', `{"til":"readability-checker","tekst":"x","tid":"nej"}`]) t(`skrald: ${skrald}`, hent(lager({ [NOEGLE]: skrald }), 'readability-checker', NU), null);
const saer = 'a\u2028b "x" </script> 🙂 \ud800 æøå\t\\n'; l = lager(); gem(l, { ...post, tekst: saer }, NU);
t('særlige tegn overlever', hent(l, 'readability-checker', NU).tekst, saer);
const felt = (v, synlig = true) => ({ value: v, getClientRects: () => (synlig ? [1] : []) });
t('læser felt', laes([felt('abc')]), 'abc');
t('skjult felt er tomt', laes([felt('gammelt', false)]), '');
t('hjælpetekst er tom', laes([felt('Start typing in the form, or')], 'Start typing in the form'), '');
t('flere felter bliver linjer', laes([felt('a'), felt('b')]), 'a\nb');
t('linjer', linjer(' ls \r\n\nls\npwd\n'), ['ls', 'pwd']);

t('"Copied!" sendes ikke', laes([{ textContent: 'Copied!', dataset: { gl: 'best vpn' }, getClientRects: () => [1] }]), 'best vpn');
const H = '`'.repeat(3);
t('kun kode uden bokse', kunKode('a\nb'), 'a\nb');
t('kun kode fra et svar', kunKode(`Sure!\n${H}js\nlet a;\n${H}\nand\n  ${H}\nlet b;\n  ${H}\nBye`), 'let a;\n\nlet b;');
t('uafsluttet boks', kunKode(`Hi\n${H}\nlet a;`), 'let a;');
t('tomme bokse er intet', kunKode(`Hi\n${H}\n${H}`), '');
t('ét stykke sendes råt', medHegn([{ tekst: 'x', sprog: 'js' }]), 'x');
const to = medHegn([{ tekst: "const fs = require('fs');\nconsole.log(fs);", sprog: 'js' }, { tekst: 'import subprocess\nsubprocess.run(cmd, shell=True)', sprog: 'py' }]);
t('to sprog: begge bliver tjekket', [tjekKode(to).sprog, tjekKode(to).fund.length], [['js', 'py'], 1]);

// Listen skal passe med de rigtige sider: ellers trykker man på en knap, der lander i et tomt felt
const side = (s) => fs.readFileSync(`src/pages/tools/${s}.astro`, 'utf8');
const shell = fs.readFileSync('src/components/TextToolShell.astro', 'utf8');
const alt = (s) => { const k = side(s); return k.includes('TextToolShell') ? k + shell : k; };
for (const [slug, m] of Object.entries(MODTAGERE)) t(`${slug} har feltet ${m.felt}`, new RegExp(`<(textarea|input)[^>]*id="${m.felt}"`).test(alt(slug)));
for (const [slug, r] of Object.entries(RUTER)) {
  t(`${slug} har feltet ${r.felt}`, alt(slug).includes(`id="${r.felt.match(/^#(\w+)/)[1]}"`));
  t(`${slug} viser knappen én gang`, (alt(slug).match(/<SendVidere /g) || []).length, 1);
  t(`${slug} sender kun til modtagere og ikke til sig selv`, r.til.filter((x) => x === slug || !Object.hasOwn(MODTAGERE, x)), []);
  if (r.tom) t(`${slug}: hjælpeteksten findes`, side(slug).includes(`'${r.tom}`));
}
const brugt = new Set([...Object.values(RUTER).flatMap((r) => r.til), ...[...side('ai-answer-checker').matchAll(/ link\('([a-z-]+)'/g)].map((m) => m[1])]);
t('ingen modtager uden afsender', Object.keys(MODTAGERE).filter((s) => !brugt.has(s)), []);
t('AI Answer Checker sender til fire', [...side('ai-answer-checker').matchAll(/ link\('([a-z-]+)'/g)].map((m) => m[1]).filter((s) => Object.hasOwn(MODTAGERE, s)).length, 4);
console.log(fejl ? `${fejl} af ${antal} FEJL` : `Alle ${antal} test bestået`);
process.exitCode = fejl ? 1 : 0;
