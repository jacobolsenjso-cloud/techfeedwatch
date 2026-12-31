// Tjekker Pinterest-feedet til værktøjerne. Kør efter "npm run build": node test-pinterest-vaerktoejer.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import sharp from 'sharp';
import { VAERKTOEJSPINS as P, PINFEED, pinsNu, pinTekst, vaerktoejspinUrl } from './src/lib/vaerktoejspins.mjs';
import { TOOLS } from './src/lib/tools.ts';

let ok = 0; const fejl = [];
const er = (navn, x) => { if (x) ok++; else fejl.push(navn); };
const gemt = JSON.parse(fs.readFileSync('pin-tekster.json', 'utf8')), set = new Set();

er('hvert værktøj er der kun én gang', new Set(P.map((p) => p.slug)).size === P.length);
er('datoerne stiger', P.every((p, i) => !i || p.fra > P[i - 1].fra));
er('mandag, onsdag eller fredag efter den første', P.slice(1).every((p) => [1, 3, 5].includes(new Date(`${p.fra}T00:00:00Z`).getUTCDay())));
for (const p of P) {
  er(`${p.slug}: værktøjet findes`, TOOLS.some((t) => t.slug === p.slug) && fs.existsSync(`dist/tools/${p.slug}/index.html`));
  er(`${p.slug}: titlen er højst 100 tegn`, p.titel.length <= 100);
  er(`${p.slug}: teksten er 80-500 tegn`, p.tekst.length >= 80 && p.tekst.length <= 500);
  er(`${p.slug}: tre punkter`, p.punkter.length === 3);
  er(`${p.slug}: billedet passer til teksten (kør node lav-delekort.mjs --pins)`, gemt[p.slug] === pinTekst(p));
  const fil = `public/pin-tools/${p.slug}.jpg`;
  if (!fs.existsSync(fil)) { fejl.push(`${p.slug}: billedet mangler`); continue; }
  const b = fs.readFileSync(fil), m = await sharp(b).metadata(), sum = crypto.createHash('md5').update(b).digest('hex');
  er(`${p.slug}: 1000x1500 og under 300 KB`, m.width === 1000 && m.height === 1500 && b.length < 300_000);
  er(`${p.slug}: sit eget billede`, !set.has(sum)); set.add(sum);
}
er('ingen billeder til overs', fs.readdirSync('public/pin-tools').every((f) => P.some((p) => `${p.slug}.jpg` === f)));

// Tempoet: ét værktøj ad gangen, og aldrig et, hvis dag ikke er kommet
er('før start: ingen', pinsNu(new Date('2026-12-30T23:59:00Z')).length === 0);
er('første dag: ét', pinsNu(new Date('2026-12-31T00:00:00Z')).length === 1);
er('efter første uge: fire, nyeste øverst', pinsNu(new Date('2027-01-08T12:00:00Z')).map((p) => p.slug).join() === P.slice(0, 4).reverse().map((p) => p.slug).join());
er('til sidst: alle', pinsNu(new Date('2028-01-01T00:00:00Z')).length === P.length);

// Det byggede feed
const punkter = fs.readFileSync(`dist${PINFEED}`, 'utf8').split('<item>').slice(1);
er('feedet har et punkt', punkter.length > 0);
for (const x of punkter) {
  const slug = x.match(/<link>https:\/\/techfeedwatch\.com\/tools\/([a-z0-9-]+)\/<\/link>/)?.[1], e = x.match(/<enclosure url="([^"]+)" length="(\d+)" type="image\/jpeg"/);
  er(`feed: ${slug}`, e && e[1] === vaerktoejspinUrl(slug) && Number(e[2]) === fs.statSync(`dist/pin-tools/${slug}.jpg`).size);
  er(`feed: ${slug} er ikke for tidligt ude`, new Date(x.match(/<pubDate>([^<]+)</)?.[1]) <= new Date());
}
for (const f of fejl) console.error('FEJL ' + f);
console.log(`${ok} ok, ${fejl.length} fejl (${P.length} værktøjer, ${punkter.length} i feedet nu)`);
process.exit(fejl.length ? 1 : 0);
