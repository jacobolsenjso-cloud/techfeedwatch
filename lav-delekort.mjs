// Egne delebilleder (1200x630) til værktøjer, kategorier, guider og /data/-sider (28/12-2026).
// Før viste de alle standardlogoet, når et link blev delt på X, Facebook eller LinkedIn.
//
// Kør lokalt efter "npm run build":
//   node lav-delekort.mjs                  laver kun kort, der mangler, eller hvis tekst er ændret
//   node lav-delekort.mjs --alle           laver alle igen
//   node lav-delekort.mjs --kun=news-globe laver kun kort med det ord i navnet
//   node lav-delekort.mjs --fotos          tager kun fotos til /tools/ai-web-checks/ (public/ai-web-checks/), ingen kort
//
// Billederne ligger i public/delekort/ og skal i git. Navnet følger adressen (src/lib/delekort.mjs).
// Glemmer man at køre scriptet, laver lav-delekort-reserve.mjs et enkelt kort under bygningen.
// Sider i SKUD viser et skærmbillede af det rigtige værktøj, taget på sitet (--base= for en anden adresse).
import fs from 'node:fs';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { TOOLS, TOOL_CATEGORIES, getCategory } from './src/lib/tools.ts';
import { TAG_COLORS } from './src/lib/tags.ts';
import { ikonSvg } from './src/lib/logo.mjs';
import { WEB_CHECKS } from './src/lib/ai-web-checks.mjs';
import { delekortSider, kortTekst } from './src/lib/delekort-sider.mjs';

const UD = 'public/delekort', LISTE = 'delekort-tekster.json';
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const ALLE = process.argv.includes('--alle'), KUN = arg('kun'), BASE = arg('base') || 'https://techfeedwatch.com';
const vent = (ms) => new Promise((r) => setTimeout(r, ms));

const KATEGORIFARVE = { seo: '#818cf8', content: '#f59e0b', developer: '#38bdf8', media: '#2dd4bf', finance: '#34d399' };

const klik = (id) => (p) => p.evaluate((i) => document.getElementById(i).click(), id);
const domaene = (felt, knap, navn = 'techfeedwatch.com') => (p) => p.evaluate((f, k, n) => {
  const e = document.getElementById(f); e.value = n;
  e.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById(k).click();
}, felt, knap, navn);
// felt = det element, billedet tages af; b = sidens bredde under fotoet; goer = det, der skal til for at vise et
// resultat; foto = andre valg til fotoet på AI & Web Checks-siden (--fotos); ro = ventetid før fotoet; videre = tag også det med, der står under elementet
const SKUD = {
  'tools-news-globe': { felt: '#ngCanvas', b: 620 },
  'tools-ai-web-checks': { felt: '#ngCanvas', b: 620, sti: '/tools/news-globe/' },
  'tools-ai-bot-radar': { felt: '#rrCanvas', b: 620 },
  'tools-ai-bot-verifier': { felt: '.pk-scene', b: 480, goer: klik('bvEks'), foto: { ro: 16000 } },
  'tools-attack-tracer': { felt: '#atDom', videre: true, b: 620, goer: klik('atEks') },
  'tools-claude-md-templates': { felt: '.sk-flade', videre: true, b: 760 },
  'tools-how-ai-agents-get-tricked': { felt: '#asDom', videre: true, b: 620 },
  'tools-ai-crawler-checker': { felt: '.st-stats', b: 620, videre: true },
  'tools-site-passport': { felt: '#spBog', b: 620, goer: domaene('spDomaene', 'spLav') },
  'tools-website-check': { felt: '#wc', b: 620 },
  'tools-website-inspection': { felt: '#wiKort', b: 760 },
  'tools-why-wont-it-install': { felt: '#irKort', b: 1000 },
  'tools-pc-passport': { felt: '#ppBog', b: 620 },
  'tools-website-history-checker': { felt: '#thLinje', b: 620, goer: domaene('thDomaene', 'thTjek'), foto: { b: 760, ro: 14000, goer: domaene('thDomaene', 'thTjek', 'wikipedia.org') } },
  'tools-ai-answer-checker': { felt: '#aaResultat .st-stats', videre: true, b: 620, goer: klik('aaEks') },
  'tools-ai-quote-checker': { felt: '#qcResultat .st-stats', videre: true, b: 620, goer: klik('qcEks') },
  'tools-ai-code-checker': { felt: '#kcResultat .st-stats', videre: true, b: 620, goer: klik('kcEks') },
  'tools-ai-search-clicks': { felt: '#aiOut', b: 620, goer: klik('aiSample') },
  'data-gemini-flash-price-increase': { felt: '.gp-kort', b: 420 },
};

const html = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const font = fs.readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64');

// Emoji, farve og overlinje til siden
function pynt(s) {
  const t = TOOLS.find((x) => s.navn === `tools-${x.slug}`);
  if (t) return { ikon: t.icon, farve: KATEGORIFARVE[t.category], over: `Free tool · ${getCategory(t.category).name}` };
  const k = TOOL_CATEGORIES.find((x) => s.navn === `tools-${x.slug}`);
  if (k) return { ikon: k.icon, farve: KATEGORIFARVE[k.id], over: 'Free tools' };
  if (s.navn.startsWith('guides')) return { ikon: '🧭', farve: `color-mix(in srgb, ${TAG_COLORS[s.emne] || '#22d3ee'} 55%, #dbeafe)`, over: s.emne ? `Guide · ${s.emne}` : 'Guides' };
  if (s.navn.startsWith('data')) return { ikon: '📊', farve: '#34d399', over: 'Data' };
  return { ikon: '🧰', farve: '#22d3ee', over: 'Free tools' };
}

const kortHtml = (s, foto) => {
  const { ikon, farve, over } = pynt(s);
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Inter,sans-serif;color:#fff;position:relative;
 background:radial-gradient(700px 520px at 88% 45%,color-mix(in srgb,${farve} 30%,transparent),transparent 72%),linear-gradient(135deg,#0b1020,#111a33)}
.stribe{position:absolute;inset:0 auto 0 0;width:16px;background:${farve}}
.tekst{position:absolute;left:72px;top:56px;bottom:138px;width:${foto ? 540 : 700}px;display:flex;flex-direction:column;justify-content:center}
.over{font-size:25px;font-weight:650;color:${farve};margin-bottom:20px}
h1{font-size:84px;line-height:1.06;letter-spacing:-.03em;font-weight:800;text-wrap:balance}
p{font-size:29px;line-height:1.36;color:#cbd5e1;margin-top:24px;font-weight:450}
.maerke{position:absolute;left:72px;bottom:50px;display:flex;align-items:center;gap:14px;font-size:30px}
.maerke svg{width:52px;height:52px}
.ikon{position:absolute;right:88px;top:140px;width:300px;height:300px;border-radius:68px;display:grid;place-items:center;font-size:168px;line-height:1;
 font-family:'Segoe UI Emoji','Noto Color Emoji',sans-serif;background:linear-gradient(150deg,rgba(255,255,255,.15),rgba(255,255,255,.04));border:2px solid color-mix(in srgb,${farve} 60%,transparent);box-shadow:0 30px 80px rgba(0,0,0,.45)}
.foto{position:absolute;right:44px;top:50%;transform:translateY(-50%);width:510px;max-height:530px;overflow:hidden;border-radius:26px;border:2px solid color-mix(in srgb,${farve} 55%,transparent);box-shadow:0 30px 80px rgba(0,0,0,.55);background:#0b1020}
.foto img{display:block;width:100%}
</style><div class="stribe"></div>
<div class="tekst"><div class="over">${html(over)}</div><h1>${html(s.titel)}</h1><p>${html(s.linje)}</p></div>
${foto ? `<div class="foto"><img src="data:image/png;base64,${foto}"></div>` : `<div class="ikon">${ikon}</div>`}
<div class="maerke">${ikonSvg(52)}<span><b>TechFeed</b>Watch</span></div>`;
};

async function tagFoto(browser, s) {
  const v = { ...SKUD[s.navn], ...(s.original ? SKUD[s.navn].foto : {}) };
  const p = await browser.newPage();
  try {
    // Google-scripts hentes ikke: samtykkeboksen ville ligge foran, og besøget skal ikke tælle.
    await p.setRequestInterception(true);
    p.on('request', (r) => (/google|doubleclick/.test(r.url().split('/')[2] || '') ? r.abort() : r.continue()));
    await p.setViewport({ width: v.b, height: 1100, deviceScaleFactor: 2 });
    await p.evaluateOnNewDocument(() => localStorage.setItem('theme', 'dark'));
    await p.goto(BASE + (v.sti || s.sti), { waitUntil: 'load', timeout: 60000 });
    await vent(1500);
    if (v.goer) await v.goer(p);
    await p.waitForFunction((f) => { const e = document.querySelector(f); return e && e.getBoundingClientRect().height > 60; }, { timeout: 40000 }, v.felt);
    await p.evaluate((f) => document.querySelector(f).scrollIntoView({ block: 'start' }), v.felt);
    await vent(v.ro || 5000);
    await p.addStyleTag({ content: '.top-navbar,.scroll-top-btn,.tfw-progress{display:none!important}' });
    const r = await p.$eval(v.felt, (e, videre) => { const k = e.getBoundingClientRect(); return { x: k.x + scrollX, y: k.y + scrollY, width: k.width, height: videre ? k.width : Math.min(k.height, k.width * 1.04) }; }, !!v.videre);
    return await p.screenshot({ clip: r, captureBeyondViewport: true, encoding: 'base64' });
  } finally { await p.close(); }
}

// Fotos til AI & Web Checks-siden: samme billeder som på delekortene, i to bredder. Målene gemmes, så siden ikke hopper.
if (process.argv.includes('--fotos')) {
  fs.mkdirSync('public/ai-web-checks', { recursive: true });
  const FM = 'ai-web-checks-fotos.json', maal = fs.existsSync(FM) ? JSON.parse(fs.readFileSync(FM, 'utf8')) : {};
  const rest = WEB_CHECKS.map((o) => o.slug).filter((s) => !KUN || s.includes(KUN));
  let daarlige = 0;
  await Promise.all([1, 2, 3].map(async () => {
    const browser = await puppeteer.launch({ protocolTimeout: 60000 });
    for (let slug; (slug = rest.shift());) {
      try {
        const b = Buffer.from(await tagFoto(browser, { navn: `tools-${slug}`, sti: `/tools/${slug}/`, original: true }), 'base64');
        for (const w of [1040, 560]) {
          const i = await sharp(b).resize({ width: w }).webp({ quality: 80 }).toFile(`public/ai-web-checks/${slug}-${w}.webp`);
          if (w === 1040) maal[slug] = [i.width, i.height];
        }
      } catch (e) { daarlige++; console.error(`FEJL ${slug}: ${e.message}`); }
    }
    await browser.close();
  }));
  fs.writeFileSync(FM, JSON.stringify(Object.fromEntries(Object.entries(maal).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
  console.log(`Fotos færdige, ${daarlige} fejl`);
  process.exit(daarlige ? 1 : 0);
}

fs.mkdirSync(UD, { recursive: true });
// Uden en færdig bygning ville alle kort se overflødige ud og blive ryddet ud nedenfor
if (!TOOLS.every((t) => fs.existsSync(`dist/tools/${t.slug}/index.html`))) { console.error('dist/ mangler sider: kør "npm run build" først'); process.exit(1); }
const gemt = fs.existsSync(LISTE) ? JSON.parse(fs.readFileSync(LISTE, 'utf8')) : {};
const sider = delekortSider('dist', { TOOLS, TOOL_CATEGORIES });
const koe = sider.filter((s) => (KUN ? s.navn.includes(KUN) : ALLE || gemt[s.navn] !== kortTekst(s) || !fs.existsSync(`${UD}/${s.navn}.jpg`)));
console.log(`${sider.length} sider, ${koe.length} kort skal laves`);
let fejl = 0;
// Hver arbejder har sin egen browser: en fane i baggrunden kan gå i stå, når den skal tegnes.
const lav = async () => {
  const browser = await puppeteer.launch({ protocolTimeout: 60000 });
  for (let s; (s = koe.shift());) {
    try {
      const foto = SKUD[s.navn] ? await tagFoto(browser, s) : null;
      const p = await browser.newPage();
      await p.setViewport({ width: 1200, height: 630 });
      await p.setContent(kortHtml(s, foto), { waitUntil: 'load' });
      // Skriften bliver mindre, til teksten er inden for feltet
      const passer = await p.evaluate(async () => {
        await document.fonts.ready;
        const t = document.querySelector('.tekst'), h = document.querySelector('h1'), l = document.querySelector('p');
        const forStor = () => h.offsetHeight + l.offsetHeight + 75 > t.clientHeight || h.scrollWidth > t.clientWidth || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.06 * 4.2;
        let str = 84;
        while (forStor() && str > 40) { str -= 2; h.style.fontSize = str + 'px'; }
        return !forStor();
      });
      if (!passer) throw new Error('teksten er for lang til kortet');
      await sharp(await p.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(`${UD}/${s.navn}.jpg`);
      await p.close();
      gemt[s.navn] = kortTekst(s);
    } catch (e) { fejl++; console.error(`FEJL ${s.navn}: ${e.message}`); }
  }
  await browser.close();
};
await Promise.all([1, 2, 3, 4].slice(0, koe.length).map(lav));
// Kort til sider, der ikke findes mere, ryddes ud
const navne = new Set(sider.map((s) => s.navn));
for (const n of Object.keys(gemt)) if (!navne.has(n)) { delete gemt[n]; fs.rmSync(`${UD}/${n}.jpg`, { force: true }); }
fs.writeFileSync(LISTE, JSON.stringify(Object.fromEntries(Object.entries(gemt).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
console.log(`Færdig, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
