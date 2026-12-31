// Gør sitets skrift (Inter) til former, så delebilledernes titler ser ens ud på alle maskiner.
//
// Hvorfor: billederne tegnes også på GitHubs og Cloudflares maskiner, og de har hverken Arial eller Inter.
// sharp bruger så en tilfældig skrift med andre bredder. Med former i src/data/inter-tegn.json skal ingen skrift
// være installeret, og bredden kan regnes præcist (src/lib/skrift.mjs).
//
// Køres kun, hvis skriften skiftes, eller et tegn mangler: node lav-skrift.mjs
import fs from 'node:fs';
import { create } from 'fontkitten';
import puppeteer from 'puppeteer';

const FIL = 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2';
const TEGN = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...'–—‘’“”…·•&€£©®°×'];
const VAEGTE = [500, 650, 800];
const buf = fs.readFileSync(FIL);

// Skriften er variabel, og fontkitten bruger ikke vægten på WOFF2-filer. Derfor læses punkterne fra den
// almindelige udgave og flyttes med vægtens egne tal bagefter.
const grund = create(buf);
function former(vaegt) {
  const v = new grund.constructor(new grund.stream.constructor(buf), [vaegt]);
  grund.getGlyph(0);
  const P = Object.getPrototypeOf(grund._transformedGlyphs.find((x) => x.points?.length).points[0]).constructor;
  // Et tegns punkter i den valgte vægt. Sammensatte tegn (i, j, komma) er bygget af andre tegn, der flyttes på plads.
  const punkter = (id) => {
    const raa = grund._transformedGlyphs[id], bredde = grund.getGlyph(id).advanceWidth, sammensat = raa.numberOfContours < 0;
    const p = [...(sammensat ? raa.components.map((c) => new P(true, true, c.dx, c.dy)) : (raa.points || []).map((x) => x.copy())),
      new P(false, true, 0, 0), new P(false, true, bredde, 0), new P(false, true, 0, 0), new P(false, true, 0, 0)];
    v._variationProcessor.transformPoints(id, p);
    const [x0, x1] = p.splice(-4);
    const pkt = !sammensat ? p : raa.components.flatMap((c, i) => {
      const del = punkter(c.glyphID);
      return del.pkt.map((q) => new P(q.onCurve, q.endContour, (q.x - del.x0) * c.scaleX + q.y * c.scale01 + p[i].x, q.y * c.scaleY + (q.x - del.x0) * c.scale10 + p[i].y));
    });
    return { pkt, x0: x0.x, bredde: x1.x - x0.x };
  };
  const ud = {};
  for (const t of new Set(TEGN)) {
    if (!grund.hasGlyphForCodePoint(t.codePointAt(0))) { console.error(`mangler: ${t}`); continue; }
    const { pkt, x0, bredde } = punkter(grund.glyphForCodePoint(t.codePointAt(0)).id);
    ud[t] = [Math.round(bredde), sti(pkt, x0)];
  }
  return ud;
}
// TrueType-punkter til en SVG-sti (y vender nedad, x fra 0)
function sti(pkt, x0) {
  let d = '', k = [];
  const n = (p) => `${Math.round(p.x - x0)} ${Math.round(-p.y)}`, midt = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, onCurve: true });
  for (const p of pkt) {
    k.push(p);
    if (!p.endContour) continue;
    const s = k.findIndex((q) => q.onCurve), r = s < 0 ? [midt(k[0], k.at(-1)), ...k] : [...k.slice(s), ...k.slice(0, s)];
    d += `M${n(r[0])}`;
    for (let i = 1; i <= r.length; i++) {
      const q = r[i % r.length];
      if (q.onCurve) { if (i < r.length) d += `L${n(q)}`; continue; }
      const naeste = r[(i + 1) % r.length];
      if (naeste.onCurve) { d += `Q${n(q)} ${n(naeste)}`; i++; } else d += `Q${n(q)} ${n(midt(q, naeste))}`;
    }
    d += 'Z'; k = [];
  }
  return d;
}

// Afstanden mellem bogstavpar (AV, To ...) måles i en rigtig browser med samme skrift
const browser = await puppeteer.launch();
const side = await browser.newPage();
await side.setContent(`<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${buf.toString('base64')});font-weight:100 900}</style><canvas></canvas>`);
const ud = { enhed: grund.unitsPerEm, versal: grund.capHeight, vaegte: {} };
for (const w of VAEGTE) {
  const tegn = former(w);
  const maalt = await side.evaluate(async (v, alle) => {
    await document.fonts.load(`${v} 100px I`);
    const c = document.querySelector('canvas').getContext('2d'); c.font = `${v} 2048px I`;
    const b = Object.fromEntries(alle.map((t) => [t, c.measureText(t).width])), par = {};
    for (const x of alle) for (const y of alle) { const k = Math.round(c.measureText(x + y).width - b[x] - b[y]); if (k) par[x + y] = k; }
    return { b, par };
  }, w, Object.keys(tegn));
  const skaeve = Object.keys(tegn).filter((t) => Math.abs(tegn[t][0] - maalt.b[t]) > 3);
  console.log(`vægt ${w}: ${Object.keys(tegn).length} tegn, ${Object.keys(maalt.par).length} par, ${skaeve.length} med forkert bredde ${skaeve.join(' ')}`);
  if (skaeve.length) process.exitCode = 1;
  ud.vaegte[w] = { tegn, par: maalt.par };
}
await browser.close();
fs.writeFileSync('src/data/inter-tegn.json', JSON.stringify(ud) + '\n');
console.log(`src/data/inter-tegn.json: ${Math.round(fs.statSync('src/data/inter-tegn.json').size / 1024)} KB`);
