// Filerne på /tools/claude-md-templates/: hver fil skal bestå vores egen tjekker uden advarsler og uden advarselstegn.
import { readFileSync, readdirSync } from 'node:fs';
import { SKABELONER, felter, antalLinjer } from './src/lib/skabeloner.mjs';
import { tjek, laesFrontmatter, GRAENSER } from './src/lib/claude-md-tjek.mjs';
import { findTegn } from './src/lib/skill-tegn.mjs';
let ok = 0, fejl = 0;
const er = (navn, x, info = '') => { if (x) ok++; else { fejl++; console.log('FEJL', navn, info); } };
const paaDisk = readdirSync('src/skabeloner').map((f) => f.replace(/\.md$/, '')).sort();
er('alle filer er på listen', JSON.stringify(paaDisk) === JSON.stringify(SKABELONER.map((s) => s.id).sort()), paaDisk.join());
for (const s of SKABELONER) {
  const t = readFileSync(`src/skabeloner/${s.id}.md`, 'utf8').replace(/\r\n/g, '\n');
  const skill = s.fil === 'SKILL.md', r = tjek(t, skill ? 'skill' : 'claude');
  const fund = (r.fund || r.resultater || r.beskeder || []).filter((x) => x.niveau === 'error' || x.niveau === 'warn');
  er(`${s.id}: tjekkeren svarer`, Array.isArray(r.fund || r.resultater || r.beskeder), Object.keys(r).join());
  er(`${s.id}: ingen problemer eller advarsler`, !fund.length, JSON.stringify(fund));
  er(`${s.id}: ingen advarselstegn`, !findTegn(t).length, JSON.stringify(findTegn(t)));
  er(`${s.id}: under grænsen`, antalLinjer(t) < GRAENSER.claudeLinjer / 2, antalLinjer(t));
  er(`${s.id}: ingen lange streger`, !/[–—]/.test(t));
  if (skill) {
    const f = laesFrontmatter(t).felter;
    er(`${s.id}: kun navn og beskrivelse`, f.map((x) => x.navn).join() === 'name,description', f.map((x) => x.navn).join());
    er(`${s.id}: navnet er mappens navn`, f[0].tekst === s.id && s.sted.includes(`/${s.id}/`));
    er(`${s.id}: beskrivelsen siger hvornår`, /Use (only )?when /.test(f[1].tekst));
    er(`${s.id}: intet at udfylde`, !felter(t).length);
  } else er(`${s.id}: noget at udfylde`, felter(t).length >= 3, felter(t).length);
}
er('felter: links og kode tæller ikke', felter('[a link](https://x.y) x[1] [your name]').join() === '[your name]');
er('felter: tom', felter('').length === 0);
er('linjer', antalLinjer('a\nb\n') === 2 && antalLinjer('') === 0 && antalLinjer('a\r\nb') === 2);
console.log(`${ok} OK, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
