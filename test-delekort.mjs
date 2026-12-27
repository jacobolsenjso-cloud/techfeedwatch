// Tjekker delebillederne i det byggede site. Kør efter "npm run build": node test-delekort.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { TOOLS, TOOL_CATEGORIES } from './src/lib/tools.ts';
import { delekortNavn } from './src/lib/delekort.mjs';
import { delekortSider, foersteSaetning, kortTekst } from './src/lib/delekort-sider.mjs';

let ok = 0; const fejl = [];
const er = (navn, x) => { if (x) ok++; else fejl.push(navn); };

er('navn: værktøj', delekortNavn('/tools/news-globe/') === 'tools-news-globe');
er('navn: uden skråstreg', delekortNavn('/tools/news-globe') === 'tools-news-globe');
er('navn: oversigt', delekortNavn('/tools/') === 'tools');
er('navn: artikel har sit eget', delekortNavn('/video/x/') === null);
er('navn: indsæt-udgave', delekortNavn('/embed/regex-tester/') === null);
er('navn: datafil', delekortNavn('/data/ai-api-prices.csv') === null);
er('sætning: robots.txt deler ikke', foersteSaetning('See your robots.txt file. Then more.') === 'See your robots.txt file.');

const sider = delekortSider('dist', { TOOLS, TOOL_CATEGORIES });
const gemt = JSON.parse(fs.readFileSync('delekort-tekster.json', 'utf8'));
er('alle værktøjer er med', TOOLS.every((t) => sider.some((s) => s.navn === `tools-${t.slug}`)));
const set = new Map();
for (const s of sider) {
  const h = fs.readFileSync(`dist${s.sti}index.html`, 'utf8'), url = `https://techfeedwatch.com/delekort/${s.navn}.jpg`;
  er(`${s.navn}: og:image`, h.includes(`<meta property="og:image" content="${url}"`));
  er(`${s.navn}: twitter:image`, h.includes(`<meta name="twitter:image" content="${url}"`));
  er(`${s.navn}: teksten på kortet er ny (kør node lav-delekort.mjs)`, gemt[s.navn] === kortTekst(s));
  const fil = `public/delekort/${s.navn}.jpg`;
  if (!fs.existsSync(fil)) { fejl.push(`${s.navn}: billedet mangler`); continue; }
  const b = fs.readFileSync(fil), m = await sharp(b).metadata(), sum = crypto.createHash('md5').update(b).digest('hex');
  er(`${s.navn}: 1200x630`, m.width === 1200 && m.height === 630);
  er(`${s.navn}: under 250 KB`, b.length < 250_000);
  er(`${s.navn}: samme billede som ${set.get(sum)}`, !set.has(sum));
  set.set(sum, s.navn);
}
const navne = new Set(sider.map((s) => `${s.navn}.jpg`));
er('ingen billeder til overs', fs.readdirSync('public/delekort').every((f) => navne.has(f)));
for (const f of fejl) console.error('FEJL ' + f);
console.log(`${ok} ok, ${fejl.length} fejl (${sider.length} sider)`);
process.exit(fejl.length ? 1 : 0);
