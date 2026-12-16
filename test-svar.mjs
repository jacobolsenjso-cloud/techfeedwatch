// Tjek af det smarte søgesvar (src/lib/svar.mjs). Kør efter byg: node test-svar.mjs
import fs from 'node:fs';
import { bedsteSvar, lavAfsnit } from './src/lib/svar.mjs';
import { lavSoegning } from './src/lib/soeg.mjs';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };
const s = lavSoegning();

// Opdeling af en artikel
const md = 'Intro paragraph that answers the question directly with enough words to count as an answer here.\n\n## How does it work?\n\n- a list item\n\nIt works by doing [many things](/video/x) in a careful order, which this sentence explains well enough.\n\n## Sources\n\n- [S](https://example.com)';
const a = lavAfsnit(md, [{ question: 'Is it safe?', answer: 'Yes, it is safe when you follow the steps described in the guide above, carefully.' }], (h) => h.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), 'what is it');
t('indledning får målspørgsmålet som overskrift', a[0].h === 'What is it?' && a[0].a === '');
t('afsnit under overskrift springer listen over og fjerner links', a[1].h === 'How does it work?' && a[1].x.startsWith('It works by doing many things') && a[1].a === 'how-does-it-work');
t('Sources kommer ikke med; FAQ gør', a.length === 3 && a[2].h === 'Is it safe?' && a[2].a === 'paa-heading');

if (fs.existsSync('dist/svar-afsnit.json')) {
  const alle = JSON.parse(fs.readFileSync('dist/svar-afsnit.json', 'utf8'));
  const svar = (q) => bedsteSvar(q, alle, s);
  t('indeks har mange afsnit', alle.length > 500);
  t('"what is trading" giver definitionen, ikke et underspørgsmål', svar('what is trading')?.bedste.h === 'What is trading?');
  t('"what is day trading" giver FAQ-svaret', svar('what is day trading')?.bedste.h === 'What is day trading?');
  t('stavefejl: "quantm computing" giver et kvante-svar', /quantum/i.test(svar('quantm computing')?.bedste.x || ''));
  t('lang søgning: "difference between trading and investing"', /invest/i.test(svar('difference between trading and investing')?.bedste.h || ''));
  t('intet svar på vrøvl', svar('xyzzy') === null);
  t('intet svar, når intet afsnit handler om det', svar('is bitcoin safe') === null);
  t('andre artikler er aldrig den samme som bedste', (() => { const r = svar('quantum'); return r && r.andre.every((o) => o.s !== r.bedste.s); })());
  t('ingen markdown-links i svarene', alle.every((p) => !/\]\(/.test(p.x)));
} else console.log('(byg mangler: indeks-test sprunget over)');
console.log(fejl ? `${fejl} FEJL af ${antal}` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
