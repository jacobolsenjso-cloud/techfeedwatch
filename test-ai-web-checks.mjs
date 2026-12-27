// Tjekker AI & Web Checks: listen, fotoene og de byggede sider. Kør efter npm run build.
import fs from 'node:fs';
import sharp from 'sharp';
import { TOOLS } from './src/lib/tools.ts';
import { WEB_CHECKS } from './src/lib/ai-web-checks.mjs';
let ok = 0; const fejl = [];
const er = (n, x, i = '') => { x ? ok++ : fejl.push(`${n} ${i}`); };
const maal = JSON.parse(fs.readFileSync('ai-web-checks-fotos.json', 'utf8'));
const side = fs.readFileSync('dist/tools/ai-web-checks/index.html', 'utf8');
const vt = fs.readFileSync('dist/tools/index.html', 'utf8');
er('ingen dubletter', new Set(WEB_CHECKS.map((o) => o.slug)).size === WEB_CHECKS.length);
for (const o of WEB_CHECKS) {
  er(`${o.slug} findes i tools.ts`, TOOLS.some((t) => t.slug === o.slug));
  for (const f of ['overskrift', 'tekst', 'knap', 'alt']) er(`${o.slug} har ${f}`, !!o[f]);
  er(`${o.slug} linkes`, side.includes(`href="/tools/${o.slug}/"`));
  for (const b of [560, 1040]) {
    const fil = `public/ai-web-checks/${o.slug}-${b}.webp`, m = await sharp(fil).metadata();
    er(`${o.slug} ${b} px bred`, m.width === b, m.width);
    er(`${o.slug} ${b} fylder under 90 kB`, fs.statSync(fil).size < 90000, fs.statSync(fil).size);
    if (b === 1040) er(`${o.slug} mål passer`, String(maal[o.slug]) === `${m.width},${m.height}`, `${maal[o.slug]} / ${m.width},${m.height}`);
  }
}
er('ingen fotos til overs', fs.readdirSync('public/ai-web-checks').length === WEB_CHECKS.length * 2);
er('bånd på /tools/', /class="tl-org" href="\/tools\/ai-web-checks\/"/.test(vt));
for (const [n, h] of [['ai-web-checks', side], ['tools', vt]]) er(`menupunkt på ${n}`, /href="\/tools\/ai-web-checks\/?" class="nav-item/.test(h));
er('kun AI & Web Checks er markeret', /href="\/tools\/ai-web-checks\/?" class="nav-item active/.test(side) && !/href="\/tools\/?" class="nav-item active/.test(side));
er('Tools er markeret på /tools/', /href="\/tools\/?" class="nav-item active/.test(vt) && !/href="\/tools\/ai-web-checks\/?" class="nav-item active/.test(vt));
const top = (h) => h.split('id="shelvesWrap"')[1].split('id="shelvesMenu"')[0];
er('i topbjælken', /href="\/tools\/ai-web-checks\/?" aria-current="page"/.test(top(side)) && !/href="\/tools\/?" aria-current/.test(top(side)));
er('kun Tools understreget på /tools/', /href="\/tools\/?" aria-current="page"/.test(top(vt)) && !/ai-web-checks\/?" aria-current/.test(top(vt)));
er('delebillede', side.includes('https://techfeedwatch.com/delekort/tools-ai-web-checks.jpg'));
er('i luppen', fs.readFileSync('dist/search-pages.json', 'utf8').includes('/tools/ai-web-checks/'));
for (const f of fejl) console.log('FEJL', f);
console.log(ok, 'ok,', fejl.length, 'fejl');
process.exit(fejl.length ? 1 : 0);
