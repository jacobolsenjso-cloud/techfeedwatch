// Egne delebilleder (1200x630) til værktøjer, kategorier, guider og /data/-sider (28/12-2026).
// Før viste de alle standardlogoet, når et link blev delt på X, Facebook eller LinkedIn.
//
// Kør lokalt efter "npm run build":
//   node lav-delekort.mjs                  laver kun kort, der mangler, eller hvis tekst er ændret
//   node lav-delekort.mjs --alle           laver alle igen
//   node lav-delekort.mjs --kun=news-globe laver kun kort med det ord i navnet
//   node lav-delekort.mjs --fotos          tager kun fotos til /tools/ai-web-checks/ (public/ai-web-checks/), ingen kort
//   node lav-delekort.mjs --pins           de lodrette billeder til Pinterest (public/pin-tools/, src/lib/vaerktoejspins.mjs)
//
// Billederne ligger i public/delekort/ og skal i git. Navnet følger adressen (src/lib/delekort.mjs).
// Glemmer man at køre scriptet, laver lav-delekort-reserve.mjs et enkelt kort under bygningen.
// Hvert værktøj vises med et foto af det rigtige værktøj i brug, taget på sitet (--base= for en anden adresse).
// Fotoet viser af sig selv resultatfeltet. Et nyt værktøj, der starter tomt, skal have et eksempel i SKUD.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { TOOLS, TOOL_CATEGORIES, getCategory } from './src/lib/tools.ts';
import { TAG_COLORS } from './src/lib/tags.ts';
import { ikonSvg } from './src/lib/logo.mjs';
import { WEB_CHECKS } from './src/lib/ai-web-checks.mjs';
import { VAERKTOEJSPINS, pinTekst } from './src/lib/vaerktoejspins.mjs';
import { delekortSider, kortTekst } from './src/lib/delekort-sider.mjs';

const UD = 'public/delekort', LISTE = 'delekort-tekster.json';
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const ALLE = process.argv.includes('--alle'), KUN = arg('kun'), BASE = arg('base') || 'https://techfeedwatch.com';
const vent = (ms) => new Promise((r) => setTimeout(r, ms));

const KATEGORIFARVE = { seo: '#818cf8', content: '#f59e0b', developer: '#38bdf8', media: '#2dd4bf', finance: '#34d399' };

const klik = (id) => (p) => p.evaluate((i) => document.getElementById(i).click(), id);
const klikTekst = (t) => (p) => p.evaluate((x) => [...document.querySelectorAll('.content-area button')].find((b) => b.textContent.trim() === x).click(), t);
// Skriver i felterne, som en besøgende ville gøre: { id: værdi }
const skriv = (felter, ...saa) => async (p) => {
  await p.evaluate((f) => {
    for (const [id, v] of Object.entries(f)) {
      const e = id[0] === '[' ? document.querySelector(id) : document.getElementById(id);
      e.value = v;
      for (const h of ['input', 'change']) e.dispatchEvent(new Event(h, { bubbles: true }));
    }
  }, felter);
  for (const f of saa) await f(p);
};
const filer = (id, navne, ...saa) => async (p) => { await (await p.$(`#${id}`)).uploadFile(...(await eksempelFiler()).filter((f) => navne.includes(path.basename(f)))); await vent(1500); for (const f of saa) await f(p); };
const domaene = (felt, knap, navn = 'techfeedwatch.com') => skriv({ [felt]: navn }, klik(knap));

// Små filer til de værktøjer, der arbejder med filer. Laves i en midlertidig mappe.
let filLoefte;
const eksempelFiler = () => (filLoefte ??= (async () => {
  const m = fs.mkdtempSync(path.join(os.tmpdir(), 'delekort-')), ud = [];
  const gem = (navn, data) => { const f = path.join(m, navn); fs.writeFileSync(f, data); ud.push(f); };
  for (const [navn, sider] of [['invoice-january.pdf', 2], ['invoice-february.pdf', 3], ['receipts.pdf', 8]]) {
    const d = await PDFDocument.create();
    for (let i = 0; i < sider; i++) d.addPage([595, 842]);
    gem(navn, await d.save());
  }
  gem('holiday-video.mp4', Buffer.alloc(62_000_000));
  for (const n of ['001', '002', '003']) gem(`holiday-video.mp4.${n}`, Buffer.alloc(9_000_000));
  gem('robot-photo.jpg', await sharp('public/og/ai-acceleration-nvidia-s-role-in-tech-transformation.jpg').jpeg({ quality: 95 }).toBuffer());
  gem('icon.png', await sharp(Buffer.from(ikonSvg(96))).png().toBuffer());
  return ud;
})());

const TEKST = 'Free AI tools can save you hours every week. Start with one small task, such as sorting your notes. Check the result before you share it. AI tools make mistakes, so read every answer with care. When it works, try the next task.';
// felt = det element, billedet tages af (ellers hele værktøjet); se = det, der skal være med i billedet (ellers
// resultatfeltet); b = sidens bredde under fotoet; goer = det, der skal til for at vise et resultat; foto = andre valg til
// fotoet på AI & Web Checks-siden (--fotos); ro = ventetid før fotoet; videre = tag også det med, der står under elementet
const SKUD = {
  'tools-news-globe': { felt: '#ngCanvas', b: 620 },
  'tools-ai-web-checks': { felt: '#ngCanvas', b: 620, sti: '/tools/news-globe/' },
  'tools-ai-bot-radar': { felt: '#rrCanvas', b: 620 },
  'tools-ai-bot-verifier': { felt: '.pk-scene', b: 480, goer: klik('bvEks'), foto: { ro: 16000 } },
  'tools-attack-tracer': { felt: '#atDom', videre: true, b: 620, goer: klik('atEks') },
  // Butikken deler beskederne tilfældigt ud: start forfra, til den første vare har "Only 3 left!"
  'cart-trap': { felt: '.ps-varer', b: 620, goer: (p) => p.evaluate(() => { for (let i = 0; i < 2000; i++) { document.getElementById('psAabn').click(); if (document.querySelector('.ps-varer li .ps-besked').textContent.trim() === 'Only 3 left!') return; } throw new Error('ingen "Only 3 left!"'); }) },
  // Nogle rum er tjekket og lyser, resten er mørke, så man kan se, hvad det går ud på
  'home-tech-check': { felt: '.ht-hus', b: 620, goer: (p) => p.evaluate(() => { for (const id of ['tablet', 'tv', 'telefon', 'kamera']) for (const i of document.querySelectorAll(`#ht-${id} input[value="ja"]`)) i.click(); }) },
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
  'tools-search-console-quick-wins': { felt: '#qwOut', goer: klik('qwSample') },
  'tools-seo-traffic-forecast': { felt: '#fcOut', goer: klik('fcSample') },
  'tools-topic-cluster-map': { felt: '#tcOut', goer: klik('tcSample') },
  'tools-claude-md-checker': { se: '#cmPanel', goer: klik('cmEksempel') },
  'tools-handoff-prompt-generator': { felt: '.hp-ud', goer: klik('hpEksempel') },
  'tools-case-converter': { goer: skriv({ ccInput: 'how free ai tools save you time' }, klikTekst('Title Case')) },
  'tools-encoder-decoder': { goer: skriv({ edInput: 'Hello, world!' }, klik('edEncodeBtn')) },
  'tools-json-formatter': { se: '#jfPanel', goer: skriv({ jfInput: '{"name":"TechFeedWatch","tools":89,"free":true,"topics":["AI","SEO","code"]}' }, klik('jfFormatBtn')) },
  'tools-keyword-density': { goer: skriv({ kdText: TEKST }) },
  'tools-readability-checker': { goer: skriv({ rdText: TEKST }) },
  'tools-word-counter': { goer: skriv({ wcInput: 'Good writing is short. Say what you mean, then stop.' }) },
  'tools-password-generator': { goer: klik('pwgGenerateBtn') },
  'tools-password-leak-checker': { ro: 6000, goer: skriv({ pwInput: 'password123' }, klik('pwShow'), klikTekst('Check')) },
  'tools-pagespeed-checker': { se: '#psOut', ro: 45000, goer: skriv({ psUrl: 'https://techfeedwatch.com/' }, klik('psRun')) },
  'tools-utm-builder': { se: '#utmResult', goer: skriv({ utmUrl: 'https://example.com/sale', utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'spring_sale' }) },
  'tools-thumbnail-downloader': { felt: '#tdGrid', videre: true, goer: skriv({ tdInput: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' }, klik('tdGetBtn')) },
  'tools-image-compressor': { se: '.im-tal', goer: filer('imFile', ['robot-photo.jpg']) },
  'tools-image-to-base64': { se: '#b6Result', goer: filer('b6File', ['icon.png']) },
  'tools-merge-pdf': { goer: filer('mpFiles', ['invoice-january.pdf', 'invoice-february.pdf', 'receipts.pdf']) },
  'tools-split-pdf': { goer: filer('spFile', ['receipts.pdf']) },
  'tools-split-file': { goer: filer('fxFile', ['holiday-video.mp4']) },
  'tools-join-files': { goer: filer('fjFiles', ['holiday-video.mp4.001', 'holiday-video.mp4.002', 'holiday-video.mp4.003']) },
  'tools-find-and-replace': { goer: skriv({ ttInput: 'The red bike is new.\nI like the red bike.\nWe sold the red bike.', '[data-opt="find"]': 'red', '[data-opt="replace"]': 'blue' }) },
  'tools-keyword-idea-generator': { felt: '#kwGroups' },
  'tools-earnings-calculator': { se: '#ecStats' },
  'tools-code-to-image': { felt: '.ci-preview canvas', b: 620 },
  'tools-command-explainer': { se: '#ceList' },
  'tools-video-schema': { felt: '#vsgPreview', videre: true, goer: skriv({ vsgInput: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' }, klik('vsgGenerateBtn')) },
  'tools-open-graph-generator': { felt: '.og-card' },
  'tools-serp-preview': { se: '.serp-preview, .sp-preview' },
  'tools-redirect-generator': { se: '#rgUd' },
  'tools-robots-txt-generator': { se: '#rbOut' },
  'tools-schema-generator': { se: '#scOut' },
  'tools-text-diff': { se: '#dfResult' },
  'tools-hreflang-generator': { se: '#hfOut' },
  'tools-meta-tag-generator': { se: '#mtOut' },
  'data-gemini-flash-price-increase': { felt: '.gp-kort', b: 420 },
};
// Alle værktøjer får et foto. Andre sider kun, når de står i SKUD.
const skud = (s) => SKUD[s.navn] ?? (TOOLS.some((t) => s.navn === `tools-${t.slug}`) ? {} : null);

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
  if (s.navn === 'cart-trap') return { ikon: '🛒', farve: '#fbbf24', over: 'The Cart Trap' };
  if (s.navn === 'home-tech-check') return { ikon: '🏠', farve: '#fbbf24', over: 'Home Tech Check' };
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
.tekst{position:absolute;left:72px;top:56px;bottom:138px;width:${foto ? 470 : 700}px;display:flex;flex-direction:column;justify-content:center}
.over{font-size:25px;font-weight:650;color:${farve};margin-bottom:20px}
h1{font-size:${s.navn === 'cart-trap' ? 104 : foto ? 66 : 84}px;line-height:1.06;letter-spacing:-.03em;font-weight:800;text-wrap:balance}
p{font-size:${foto ? 25 : 29}px;line-height:1.36;color:#cbd5e1;margin-top:${foto ? 18 : 24}px;font-weight:450}
.maerke{position:absolute;left:72px;bottom:50px;display:flex;align-items:center;gap:14px;font-size:30px}
.maerke svg{width:52px;height:52px}
.ikon{position:absolute;right:88px;top:140px;width:300px;height:300px;border-radius:68px;display:grid;place-items:center;font-size:168px;line-height:1;
 font-family:'Segoe UI Emoji','Noto Color Emoji',sans-serif;background:linear-gradient(150deg,rgba(255,255,255,.15),rgba(255,255,255,.04));border:2px solid color-mix(in srgb,${farve} 60%,transparent);box-shadow:0 30px 80px rgba(0,0,0,.45)}
.foto{position:absolute;right:34px;top:50%;transform:translateY(-50%);width:606px;max-height:562px;overflow:hidden;border-radius:26px;border:2px solid color-mix(in srgb,${farve} 55%,transparent);box-shadow:0 30px 80px rgba(0,0,0,.55);background:#0b1020}
.foto img{display:block;width:100%}
</style><div class="stribe"></div>
<div class="tekst"><div class="over">${html(over)}</div><h1>${html(s.titel)}</h1><p>${html(s.linje)}</p></div>
${foto ? `<div class="foto"><img src="data:image/png;base64,${foto}"></div>` : `<div class="ikon">${ikon}</div>`}
<div class="maerke">${ikonSvg(52)}<span><b>TechFeed</b>Watch</span></div>`;
};

const EGET_BILLEDE = fs.readFileSync('public/og/ai-acceleration-nvidia-s-role-in-tech-transformation.jpg');
async function tagFoto(browser, s) {
  const v = { b: 480, ro: 2500, ...skud(s), ...(s.original ? skud(s).foto : {}), ...s.pin }, forhold = s.pin?.forhold ?? (s.original ? 1.04 : 562 / 606);
  const p = await browser.newPage();
  try {
    // Google-scripts hentes ikke: samtykkeboksen ville ligge foran, og besøget skal ikke tælle.
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      const vaert = r.url().split('/')[2] || '';
      // Andres videobilleder hører ikke til på vores kort: YouTube-miniaturer byttes med et af sitets egne billeder
      if (/ytimg|img\.youtube/.test(vaert)) return r.respond({ contentType: 'image/jpeg', body: EGET_BILLEDE });
      if (/\/api\/video-data/.test(r.url())) return r.respond({ contentType: 'application/json', body: JSON.stringify({ videoId: 'aaaaaaaaaaa', title: 'Example video', description: 'An example.', channelTitle: 'Your channel', thumbnailUrl: 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg', publishedAt: '2026-12-01T00:00:00Z', duration: 'PT4M10S' }) });
      return /google|doubleclick|youtube/.test(vaert) ? r.abort() : r.continue();
    });
    // Høj side: ellers bliver det, der følger med, når man ruller, klippet af midt i fotoet
    await p.setViewport({ width: v.b, height: 1600, deviceScaleFactor: 2 });
    await p.evaluateOnNewDocument(() => localStorage.setItem('theme', 'dark'));
    await p.goto(BASE + (v.sti || s.sti), { waitUntil: 'load', timeout: 60000 });
    await vent(1500);
    if (v.goer) await v.goer(p);
    // Uden felt: hele værktøjet, altså det første rigtige element under sidens top
    if (!v.felt) {
      await p.evaluate(() => { let e = document.querySelector('header.tool-top').nextElementSibling; while (e && e.offsetHeight < 60) e = e.nextElementSibling; e.dataset.foto = ''; });
      v.felt = '[data-foto]';
    }
    await p.waitForFunction((f) => { const e = document.querySelector(f); return e && e.getBoundingClientRect().height > 60; }, { timeout: 40000 }, v.felt);
    await p.evaluate((f) => document.querySelector(f).scrollIntoView({ block: 'start' }), v.felt);
    await vent(SKUD[s.navn]?.felt ? Math.max(v.ro, 5000) : v.ro);
    await p.addStyleTag({ content: '.top-navbar,.scroll-top-btn,.tfw-progress,.sv-boks{display:none!important}' });
    // Knapper, der svæver over siden, hører ikke med på billedet
    await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (getComputedStyle(e).position === 'fixed') e.style.setProperty('display', 'none', 'important'); });
    // Er værktøjet højere end fotoet, flyttes udsnittet ned, til resultatet er med: v.se, ellers feltet med farvet bund
    const r = await p.$eval(v.felt, (e, videre, se, forhold, hel) => {
      const k = e.getBoundingClientRect(), h = k.width * forhold;
      let y = k.y;
      if (!videre && k.height > h) {
        const synlig = (x) => x && x.getBoundingClientRect().height > 30;
        const res = [...e.querySelectorAll(se || '*')].find((x) => synlig(x) && (se || (/gradient/.test(getComputedStyle(x).backgroundImage) && x.offsetHeight > 90 && x.offsetWidth > k.width * 0.6)));
        if (res) { const q = res.getBoundingClientRect(); y = q.height > h ? q.y - 12 : q.bottom + 16 - h; }
        y = Math.max(k.y, Math.min(y, k.bottom - h));
      }
      let hoejde = videre ? h : Math.min(k.height, h);
      // Pinterest: en linje må ikke være skåret over i toppen. Så starter fotoet lige under den (og bliver lidt lavere).
      if (hel && !videre && y > k.y) {
        const blade = [...e.querySelectorAll('*')].filter((x) => !x.children.length || /^(svg|select|button)$/i.test(x.tagName)).map((x) => x.getBoundingClientRect()).filter((q) => q.height > 4 && q.height < 200);
        for (let i = 0; i < 6; i++) { const over = blade.find((q) => q.top < y - 1 && q.bottom > y + 1); if (!over) break; hoejde -= over.bottom + 10 - y; y = over.bottom + 10; }
      }
      // ... og heller ikke i bunden
      if (hel) {
        const blade = [...document.querySelectorAll('body *')].filter((x) => !x.children.length || /^(select|button)$/i.test(x.tagName)).map((x) => x.getBoundingClientRect()).filter((q) => q.height > 4 && q.height < 200 && q.width > 4 && q.right > k.x && q.x < k.right);
        for (let i = 0; i < 6; i++) { const under = blade.find((q) => q.top > y + hoejde * 0.5 && q.top < y + hoejde - 1 && q.bottom > y + hoejde - 3); if (!under) break; hoejde = under.top - 8 - y; }
      }
      return { x: k.x + scrollX, y: y + scrollY, width: k.width, height: hoejde };
    }, !!v.videre, v.se || null, forhold, !!s.pin);
    if (v.luft) { r.x -= v.luft; r.y -= v.luft; r.width += 2 * v.luft; r.height += v.luft; }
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
    const browser = await puppeteer.launch({ protocolTimeout: 60000, args: ['--lang=en-US'], env: { ...process.env, LANGUAGE: 'en_US' } });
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

// De lodrette billeder til Pinterest (1000x1500): overskrift, et foto af værktøjet i brug, tre punkter og logo.
// PIN_SKUD er andre valg til fotoet end på delekortet (luft = så meget af siden rundt om feltet skal med). Fotoet får præcis den form, der er plads til mellem teksterne.
const PIN_SKUD = {
  'website-history-checker': { felt: '#thVis', videre: true, b: 480, luft: 14, ro: 14000, goer: domaene('thDomaene', 'thTjek', 'example.com') },
  'ai-answer-checker': { b: 520, luft: 14 },
  'pc-passport': { b: 480, goer: klikTekst('Updates') },
  'why-wont-it-install': { b: 620 },
  'news-globe': { b: 620 },
  'merge-pdf': { b: 480 },
  'split-pdf': { b: 480 },
  'password-leak-checker': { b: 480 },
  'code-to-image': { b: 520 },
  'percentage-calculator': { b: 560 },
  'contrast-checker': { se: '.con-result', goer: skriv({ conFgHex: '#1d3557', conBgHex: '#ffd166' }) },
  'password-generator': { se: '#pwgMeterWrap', goer: klik('pwgGenerateBtn') },
  'word-counter': { b: 620, goer: SKUD['tools-word-counter'].goer },
};
const pinHtml = (p, foto) => {
  const farve = KATEGORIFARVE[TOOLS.find((t) => t.slug === p.slug).category];
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1000px;height:1500px;overflow:hidden;font-family:Inter,sans-serif;color:#fff;padding:60px 64px 52px;display:flex;flex-direction:column;border-bottom:12px solid ${farve};
 background:radial-gradient(800px 700px at 80% 42%,color-mix(in srgb,${farve} 34%,transparent),transparent 72%),linear-gradient(160deg,#0b1020,#111a33)}
.over{align-self:flex-start;font-size:32px;font-weight:700;color:#0b1020;background:${farve};padding:10px 26px;border-radius:99px;margin-bottom:26px}
h1{font-size:88px;line-height:1.05;letter-spacing:-.03em;font-weight:800;text-wrap:balance}
.plads{margin:38px 0 34px;flex:1;min-height:0;display:flex;align-items:center}
.foto{width:100%;max-height:100%;overflow:hidden;border-radius:30px;border:3px solid color-mix(in srgb,${farve} 60%,transparent);box-shadow:0 30px 80px rgba(0,0,0,.5);background:#0f172a}
.foto img{display:block;width:100%}
li{list-style:none;font-size:39px;font-weight:600;line-height:1.5;display:flex;gap:20px;white-space:nowrap}
li::before{content:'✓';color:${farve};font-weight:800}
.maerke{margin-top:30px;display:flex;justify-content:flex-end;align-items:center;gap:14px;font-size:38px}
.maerke svg{width:54px;height:54px}
</style><div class="over">Free tool</div><h1>${html(p.overskrift)}</h1><div class="plads">${foto ? `<div class="foto"><img src="data:image/png;base64,${foto}"></div>` : ''}</div>
<ul>${p.punkter.map((x) => `<li>${html(x)}</li>`).join('')}</ul><div class="maerke">${ikonSvg(54)}<span><b>TechFeed</b>Watch</span></div>`;
};
if (process.argv.includes('--pins')) {
  const MAPPE = 'public/pin-tools', PL = 'pin-tekster.json', pt = fs.existsSync(PL) ? JSON.parse(fs.readFileSync(PL, 'utf8')) : {};
  fs.mkdirSync(MAPPE, { recursive: true });
  const rest = VAERKTOEJSPINS.filter((p) => (KUN ? p.slug.includes(KUN) : ALLE || pt[p.slug] !== pinTekst(p) || !fs.existsSync(`${MAPPE}/${p.slug}.jpg`)));
  let daarlige = 0;
  await Promise.all([1, 2, 3, 4].slice(0, rest.length).map(async () => {
    const browser = await puppeteer.launch({ protocolTimeout: 60000, args: ['--lang=en-US'], env: { ...process.env, LANGUAGE: 'en_US' } });
    for (let p; (p = rest.shift());) {
      try {
        const side = await browser.newPage();
        await side.setViewport({ width: 1000, height: 1500 });
        await side.setContent(pinHtml(p, null), { waitUntil: 'load' });
        const m = await side.evaluate(async () => {
          await document.fonts.ready;
          const r = document.querySelector('.plads').getBoundingClientRect();
          return { forhold: (r.height - 6) / (r.width - 6), hoejde: r.height, bred: [...document.querySelectorAll('h1,li')].some((e) => e.scrollWidth > e.clientWidth) };
        });
        if (m.bred || m.hoejde < 480) throw new Error('teksten er for lang til billedet');
        const foto = await tagFoto(browser, { navn: `tools-${p.slug}`, sti: `/tools/${p.slug}/`, pin: { b: 600, ...PIN_SKUD[p.slug], forhold: m.forhold } });
        await side.bringToFront();
        await side.setContent(pinHtml(p, foto), { waitUntil: 'load' });
        await side.evaluate(() => document.fonts.ready);
        await sharp(await side.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(`${MAPPE}/${p.slug}.jpg`);
        await side.close();
        pt[p.slug] = pinTekst(p);
      } catch (e) { daarlige++; console.error(`FEJL ${p.slug}: ${e.message}`); }
    }
    await browser.close();
  }));
  fs.writeFileSync(PL, JSON.stringify(Object.fromEntries(Object.entries(pt).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
  console.log(`Pinterest-billeder færdige, ${daarlige} fejl`);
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
  const browser = await puppeteer.launch({ protocolTimeout: 60000, args: ['--lang=en-US'], env: { ...process.env, LANGUAGE: 'en_US' } });
  for (let s; (s = koe.shift());) {
    try {
      const foto = skud(s) ? await tagFoto(browser, s) : null;
      const p = await browser.newPage();
      await p.setViewport({ width: 1200, height: 630 });
      await p.setContent(kortHtml(s, foto), { waitUntil: 'load' });
      // Skriften bliver mindre, til teksten er inden for feltet
      const passer = await p.evaluate(async () => {
        await document.fonts.ready;
        const t = document.querySelector('.tekst'), h = document.querySelector('h1'), l = document.querySelector('p');
        const forStor = () => h.offsetHeight + l.offsetHeight + 75 > t.clientHeight || h.scrollWidth > t.clientWidth || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.06 * 4.2;
        let str = parseFloat(getComputedStyle(h).fontSize);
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
