// Tjekker artiklernes delebilleder i det byggede site. Kør efter "npm run build": node test-artikelkort.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { bredde, linjer, tekst } from './src/lib/skrift.mjs';
import { lagSvg, udenBilledeSvg } from './src/lib/artikelkort.mjs';
import { artikelkortUrl } from './src/lib/delekort.mjs';

let ok = 0; const fejl = [];
const er = (navn, x) => { if (x) ok++; else fejl.push(navn); };
const S = JSON.parse(fs.readFileSync('src/data/inter-tegn.json', 'utf8'));

er('skrift: tom tekst', bredde('', 50) === 0);
er('skrift: accent bliver til grundtegn', bredde('é', 50) === bredde('e', 50));
er('skrift: ukendt tegn springes over', bredde('a🙂', 50) === bredde('a', 50));
er('skrift: < og & kan ikke ødelægge billedet', !/[<&]script/.test(tekst('<script>&', { x: 0, y: 0, str: 20 })));
er('linjer: ingen ord forsvinder', linjer('How Do AI Agents Pay Each Other with Crypto Today', 600, 60).join(' ') === 'How Do AI Agents Pay Each Other with Crypto Today');
for (const titel of ['Hi', 'x'.repeat(200), 'Very long title '.repeat(20), '<b>"Quotes" & more</b> $& $1', '']) {
  for (const f of [lagSvg, udenBilledeSvg]) {
    try { const m = await sharp(f({ titel, emne: 'Ukendt' })).metadata(); er(`${f.name}: "${titel.slice(0, 20)}"`, m.width === 1200 && m.height === 630); } catch (e) { fejl.push(`${f.name} "${titel.slice(0, 20)}": ${e.message}`); }
  }
}

const slugs = fs.readdirSync('src/content/videos').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
for (const slug of slugs) {
  const side = `dist/video/${slug}/index.html`, fil = `dist/delekort/artikler/${slug}.jpg`;
  if (!fs.existsSync(side)) { fejl.push(`${slug}: siden mangler`); continue; }
  const h = fs.readFileSync(side, 'utf8'), url = artikelkortUrl(slug);
  er(`${slug}: og:image`, h.includes(`<meta property="og:image" content="${url}"`));
  er(`${slug}: twitter:image`, h.includes(`<meta name="twitter:image" content="${url}"`));
  er(`${slug}: schema har billedet uden titel`, h.includes(`"image":"https://techfeedwatch.com/og/${slug}.jpg"`));
  if (!fs.existsSync(fil)) { fejl.push(`${slug}: delebilledet mangler`); continue; }
  const m = await sharp(fil).metadata();
  er(`${slug}: 1200x630`, m.width === 1200 && m.height === 630);
  er(`${slug}: under 280 KB (WhatsApp)`, fs.statSync(fil).size < 280_000);
  if (fs.existsSync(`public/billeder/${slug}.webp`)) er(`${slug}: mærket som AI-billede`, String(m.xmp || '').includes('trainedAlgorithmicMedia'));
  const titel = fs.readFileSync(`src/content/videos/${slug}.md`, 'utf8').match(/^title:\s*"?(.*?)"?\s*$/m)?.[1] || '';
  er(`${slug}: alle tegn i titlen findes i skriften`, [...titel].every((c) => S.vaegte[800].tegn[c]));
}
for (const f of fejl.slice(0, 40)) console.error('FEJL ' + f);
console.log(`${ok} ok, ${fejl.length} fejl (${slugs.length} artikler)`);
process.exit(fejl.length ? 1 : 0);
