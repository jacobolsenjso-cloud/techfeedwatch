import fs from 'fs';
import path from 'path';

// To ting der aldrig er blevet tjekket:
//  1) eksterne links — de kan være døde uden at nogen opdager det
//  2) YouTube-miniaturer — maxresdefault findes ikke for alle videoer
//
// Kør: node audit-links.mjs

const DIST = 'dist';
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) files.push(p);
  }
})(DIST);

// --- Saml eksterne links ---
const external = new Map();   // url -> antal sider
for (const f of files) {
  const html = fs.readFileSync(f, 'utf-8');
  // 21/12-2026: kun <a>-links (ikke preconnect-domæner i <link>), og HTML-tegn som &amp; og &#x27; oversættes,
  // ellers testes en afkortet adresse og meldes død (OWASP-linket med apostrof).
  for (const m of html.matchAll(/<a\b[^>]*?href="(https?:\/\/[^"]+)"/g)) {
    const u = m[1].replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    if (u.includes('techfeedwatch.com')) continue;
    const clean = u.split('#')[0];
    external.set(clean, (external.get(clean) || 0) + 1);
  }
}

const urls = [...external.entries()].sort((a, b) => b[1] - a[1]);
console.log(`Unikke eksterne links: ${urls.length}\n`);

// Mange store sider (Google Support, FTC, NIST, IGN) svarer 403/404/429 til et script, men 200 til en browser
// (tjekket med puppeteer 21/12-2026: 24 af 25 "404" var levende). En falsk Chrome-User-Agent gjorde det værre (643 afvist);
// resten tjekkes mod forsiden: svarer den heller ikke, er det en robotblokering og ikke et dødt link.
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', accept: 'text/html,application/xhtml+xml,*/*' };
const check = async (url) => {
  try {
    // HEAD først; nogle servere afviser HEAD, så fald tilbage til GET
    let r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(12000) });
    if (r.status >= 400) {
      r = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(12000) });
    }
    return r.status;
  } catch (e) {
    return 'FEJL: ' + (e.name === 'TimeoutError' ? 'timeout' : e.message.slice(0, 40));
  }
};

const forsider = new Map();
const forsideSvarer = async (url) => {
  const o = new URL(url).origin;
  if (!forsider.has(o)) { const s = await check(o + '/'); forsider.set(o, typeof s === 'number' && s < 400); }
  return forsider.get(o);
};
const broken = [];
const blokeret = [];
let i = 0;
for (const [url, count] of urls) {
  i++;
  const status = await check(url);
  let bad = typeof status === 'string' || status >= 400;
  // 401/403/406/418/429 er "du må ikke" eller "for mange" - ikke "findes ikke".
  if (bad && [401, 403, 406, 418, 429].includes(status)) { blokeret.push({ url, count, status }); bad = false; }
  // 400/404 og netværksfejl, hvor sidens egen forside heller ikke svarer: robotblokering.
  else if (bad && (typeof status === 'string' || status === 400 || status === 404) && !(await forsideSvarer(url))) { blokeret.push({ url, count, status }); bad = false; }
  if (bad) {
    broken.push({ url, count, status });
    console.log(`❌ ${String(status).padEnd(16)} ${url}  (på ${count} sider)`);
  }
  if (i % 10 === 0) process.stdout.write(`   ...${i}/${urls.length}\n`);
}

console.log(`\n=== ${broken.length} brudte eksterne links af ${urls.length}`);
console.log(`    (${blokeret.length} andre svarer ikke et script: 403/429 eller forsiden svarer heller ikke. Tjek i en browser ved tvivl.)\n`);

// --- Miniaturer ---
// Artiklerne bruger maxresdefault i schema og på lead-kortet, mqdefault i grids.
// maxresdefault findes ikke for alle videoer og giver da et gråt 120x90-billede.
const videos = fs.readdirSync('src/content/videos').filter((f) => f.endsWith('.md'));
// 21/12-2026: kun videoer med thumbMax: true bruger maxresdefault (video/[slug].astro). De andre får hqdefault,
// så en manglende maxres er ingen fejl for dem.
const ids = videos.map((f) => {
  const c = fs.readFileSync(`src/content/videos/${f}`, 'utf-8');
  if (!/thumbMax:\s*true/.test(c)) return null;
  return (c.match(/youtubeId:\s*"(.*?)"/) || [])[1];
}).filter(Boolean);

console.log(`Tjekker ${ids.length} miniaturer (maxresdefault, kun videoer med thumbMax: true)...`);
let missingMax = 0;
const missingList = [];
for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  try {
    const r = await fetch(`https://img.youtube.com/vi/${id}/maxresdefault.jpg`, { method: 'GET', signal: AbortSignal.timeout(10000) });
    // YouTube svarer 404 hvis maxres ikke findes
    if (!r.ok) { missingMax++; missingList.push(id); }
  } catch { missingMax++; missingList.push(id); }
  if ((k + 1) % 50 === 0) process.stdout.write(`   ...${k + 1}/${ids.length}\n`);
}

console.log(`\n=== ${missingMax} af ${ids.length} videoer med thumbMax: true mangler maxresdefault (de får et gråt billede)`);
fs.writeFileSync('audit-links.json', JSON.stringify({ broken, blokeret, missingMax, missingList }, null, 1));
