// Tjek af hylderne (src/lib/hylder.mjs), som Shelves-menuen og bogreolen bygger på. Kør: node test-hylder.mjs
import fs from 'node:fs';
import { HYLDER, rygfarve, hovedartikler, emneartikler } from './src/lib/hylder.mjs';
import { ALLE_EMNER } from './src/lib/emner.mjs';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };

const paaHylder = HYLDER.flatMap((h) => h.emner);
t('alle emner står på en hylde: ' + (ALLE_EMNER.filter((e) => !paaHylder.includes(e)).join(', ') || 'ingen mangler'), ALLE_EMNER.every((e) => paaHylder.includes(e)));
t('intet emne står to gange', new Set(paaHylder).size === paaHylder.length);
t('ingen ukendte emner', paaHylder.every((e) => ALLE_EMNER.includes(e)));

const tools = fs.readFileSync('src/lib/tools.ts', 'utf8');
for (const h of HYLDER) t(`værktøjet findes: ${h.vaerktoej}`, tools.includes(`slug: '${h.vaerktoej}'`));

// Hvid tekst på hver bogryg: mindst 4,5:1
const farver = Object.fromEntries([...fs.readFileSync('src/lib/tags.ts', 'utf8').matchAll(/"([^"]+)": "(#[0-9a-f]{6})"/g)].map((m) => [m[1], m[2]]));
const lys = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
t('alle emner har en farve', paaHylder.every((e) => farver[e]));
t('hvid tekst kan læses på alle bogrygge', paaHylder.every((e) => 1.05 / (lys(rygfarve(farver[e]).match(/\d+/g).map(Number)) + 0.05) >= 4.5));

// Udvælgelse: hovedemnet (første mærke) går forud, Shorts og lukkede artikler er ude
const v = (slug, date, tags, ekstra = {}) => ({ file: `/x/${slug}.md`, frontmatter: { date, tags, recipe: 3, ...ekstra } });
const liste = [v('a', '2026-12-01', ['Robotics', 'Coding']), v('b', '2026-11-01', ['Coding']), v('c', '2026-12-05', ['Coding'], { isShort: true }), v('d', '2026-12-06', ['Coding'], { recipe: 1 }), v('e', '2026-11-20', ['Coding'])];
t('hovedartikler: nyeste først, uden Shorts, lukkede og bi-emner', hovedartikler(liste, ['Coding']).map((x) => x.file).join() === '/x/e.md,/x/b.md');
t('emneartikler: hovedemnet før bi-emnet', emneartikler(liste, 'Coding').artikler.map((x) => x.file).join() === '/x/e.md,/x/b.md,/x/a.md');

console.log(fejl ? `${fejl} FEJL af ${antal}` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
