// Billedvagt (15/12-2026): tjekker det byggede site i dist/ for de billedfejl, Google måler på.
// Kør efter "npm run build":  node test-billeder.mjs
//
// 1. Artiklens topbillede (.artikel-billede) er sidens største element på mobil. Det skal have
//    fetchpriority="high" og en srcset, og det må aldrig vente (loading="lazy").
// 2. Intet billede må være mere end 4 gange så bredt som den plads, siden giver det (width="..."),
//    medmindre det har en srcset. 4 gange dækker skarpe skærme. Fandt fx forfatterfotoet: 800 px til 40 px.
// 3. Alle sitets egne billeder, som siderne peger på, findes i dist/ (også dem lav-smaa-billeder.mjs laver).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DIST = 'dist';
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('dist/ mangler: kør "npm run build" først'); process.exit(1); }

const sider = [];
const gaa = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) gaa(p); else if (n.endsWith('.html')) sider.push(p); } };
gaa(DIST);

const attr = (tag, navn) => (tag.match(new RegExp(`\\s${navn}="([^"]*)"`)) || [])[1];
// Kun færdige adresser. <img> inde i sidens JavaScript ('/kort/' + v.slug + '.webp') springes over.
const lokal = (src) => !!src && /^\/[\w\-./%]+\.(webp|jpe?g|png|avif)$/i.test(src.split('?')[0]);
const fil = (src) => path.join(DIST, decodeURIComponent(src.split('?')[0]));
const bredder = new Map();
const bredde = async (src) => {
  if (!bredder.has(src)) bredder.set(src, sharp(fil(src)).metadata().then((m) => m.width).catch(() => null));
  return bredder.get(src);
};

let antal = 0;
const fejl = [];
const fejlAf = (art, hvor, hvad) => { if (fejl.filter((f) => f.art === art).length < 2000) fejl.push({ art, hvor, hvad }); };
let topbilleder = 0;

for (const s of sider) {
  const html = fs.readFileSync(s, 'utf8');
  const hvor = '/' + path.relative(DIST, s).replaceAll('\\', '/').replace(/index\.html$/, '');
  for (const tag of html.match(/<img\b[^>]*>/g) || []) {
    antal++;
    const src = attr(tag, 'src'), srcset = attr(tag, 'srcset'), w = Number(attr(tag, 'width'));
    if (/class="[^"]*\bartikel-billede\b/.test(tag)) {
      topbilleder++;
      if (attr(tag, 'fetchpriority') !== 'high') fejlAf('topbillede uden fetchpriority="high"', hvor, src);
      if (!srcset) fejlAf('topbillede uden srcset', hvor, src);
      if (attr(tag, 'loading') === 'lazy') fejlAf('topbillede med loading="lazy"', hvor, src);
    }
    const filer = [src, ...(srcset || '').split(',').map((x) => x.trim().split(/\s+/)[0])].filter(lokal);
    for (const f of new Set(filer)) if (!fs.existsSync(fil(f))) fejlAf('billedet findes ikke i dist/', hvor, f);
    if (lokal(src) && !srcset && w > 0 && fs.existsSync(fil(src))) {
      const nw = await bredde(src);
      if (nw && nw > w * 4) fejlAf('billedet er over 4 gange for bredt', hvor, `${src} er ${nw} px, vises i ${w} px`);
    }
  }
}

const arter = [...new Set(fejl.map((f) => f.art))];
for (const a of arter) {
  const af = fejl.filter((f) => f.art === a);
  console.log(`FEJL ${a}: ${af.length} gange, fx ${af[0].hvor} (${af[0].hvad})`);
  const forskellige = [...new Set(af.map((f) => f.hvad))].slice(0, 5);
  if (forskellige.length > 1) console.log('     ' + forskellige.join(' · '));
}
console.log(`${sider.length} sider, ${antal} billeder, ${topbilleder} topbilleder, ${bredder.size} egne billeder målt`);
if (topbilleder < 50) { console.log('FEJL færre end 50 topbilleder fundet: er artikelsiden ændret, så vagten ikke ser dem?'); process.exit(1); }
console.log(arter.length ? `${arter.length} slags fejl` : 'Alle billeder OK');
process.exit(arter.length ? 1 : 0);
