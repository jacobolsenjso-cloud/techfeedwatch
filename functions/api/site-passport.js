// Cloudflare Pages Function: POST /api/site-passport  { "domain": "example.com" }   (27/12-2026, Jacobs ja)
// Læser højst to ting på det site, den besøgende skriver: robots.txt og forsiden. Kun når nogen trykker på knappen.
// Grænser:
//  - Siger, hvem den er (AGENT), og henter ikke forsiden, hvis robots.txt siger nej til den.
//  - Kun http(s) på standardporte og kun navne, der peger på det åbne internet. Hver viderestilling tjekkes forfra.
//  - Kun kald fra vores egen side. Højst 10 opslag i minuttet pr. besøgende og 20 pr. site.
//  - Lofterne ligger i hukommelsen på hver Cloudflare-instans (som i mcp.js), så de er en bremse og ikke en præcis grænse.
//  - Intet gemmes eller logges. IP og domæne findes kun som kort hash i hukommelsen i op til et minut.
import { laesDomaene } from '../../src/lib/domaene-historie.mjs';
import { parseRobots } from '../../src/lib/robots-match.mjs';
import { AGENT, maaNavn, erOffentlig, maaVi, visum, laesHoved, ren } from '../../src/lib/site-pas.mjs';

const MAKS_ROBOTS = 512 * 1024, MAKS_FORSIDE = 768 * 1024, MAKS_KALD = 24, MAKS_HOP = 5, TID = 8000;
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

const vinduer = new Map(); // hash -> { start, n }
async function overLoft(noegle, loft, nu = Date.now()) {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('tfw-pas:' + noegle))).slice(0, 8)].join('.');
  if (vinduer.size > 5000) vinduer.clear();
  const v = vinduer.get(h);
  if (!v || nu - v.start > 60000) { vinduer.set(h, { start: nu, n: 1 }); return false; }
  return ++v.n > loft;
}

async function laesKrop(r, maks) {
  if (!r.body) return new Uint8Array();
  const laeser = r.body.getReader(), dele = [];
  let n = 0;
  while (n < maks) { const { done, value } = await laeser.read(); if (done) break; dele.push(value); n += value.length; }
  laeser.cancel().catch(() => {});
  const ud = new Uint8Array(Math.min(n, maks));
  let p = 0;
  for (const d of dele) { const s = d.subarray(0, ud.length - p); ud.set(s, p); p += s.length; }
  return ud;
}
function tilTekst(bytes, type) {
  const start = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
  const saet = /charset\s*=\s*["']?([\w-]{2,30})/i.exec(type)?.[1] || /charset\s*=\s*["']?([\w-]{2,30})/i.exec(start)?.[1] || 'utf-8';
  try { return new TextDecoder(saet).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}

export async function lavPas(domaene, hentRaa) {
  let kald = 0;
  const hent = (u, o = {}) => { if (++kald > MAKS_KALD) throw new Error('for mange kald'); return hentRaa(u, { ...o, signal: AbortSignal.timeout(TID) }); };
  const aabne = new Map();
  const aaben = async (vaert) => {
    if (!maaNavn(vaert)) return false;
    if (!aabne.has(vaert)) {
      const ip = (await Promise.all(['A', 'AAAA'].map(async (t) => {
        const r = await hent(`https://cloudflare-dns.com/dns-query?name=${vaert}&type=${t}`, { headers: { Accept: 'application/dns-json' } });
        const j = r.ok ? await r.json() : {};
        return (j.Answer || []).filter((a) => a.type === 1 || a.type === 28).map((a) => String(a.data));
      }))).flat();
      aabne.set(vaert, ip.length > 0 && ip.every(erOffentlig));
    }
    return aabne.get(vaert);
  };
  // Følger selv viderestillinger, så hvert nyt sted kan tjekkes først.
  const gaa = async (adresse, accept, foer) => {
    let u = new URL(adresse);
    for (let hop = 0; hop <= MAKS_HOP; hop++) {
      if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password || !(await aaben(u.hostname))) return { lukket: true };
      if (foer) { const nej = await foer(u); if (nej) return { stop: nej }; }
      const r = await hent(u.href, { method: 'GET', redirect: 'manual', headers: { 'User-Agent': AGENT, Accept: accept } });
      const videre = r.status >= 300 && r.status < 400 && r.headers.get('Location');
      if (!videre) return { r, u };
      r.body?.cancel().catch(() => {});
      try { u = new URL(videre, u); } catch { return { lukket: true }; }
    }
    return { lukket: true };
  };
  // robots.txt: 4xx = ingen regler. 5xx eller intet svar = vi ved det ikke, og så henter vi ikke forsiden (RFC 9309).
  const robotter = new Map();
  const robots = (oprindelse) => {
    if (!robotter.has(oprindelse)) robotter.set(oprindelse, (async () => {
      try {
        const g = await gaa(oprindelse + '/robots.txt', 'text/plain');
        if (!g.r) return { status: 'fejl' };
        if (g.r.status >= 400 && g.r.status < 500 && g.r.status !== 429) { g.r.body?.cancel().catch(() => {}); return { status: 'ingen', regler: parseRobots('') }; }
        if (!g.r.ok) { g.r.body?.cancel().catch(() => {}); return { status: 'fejl' }; }
        const type = g.r.headers.get('Content-Type') || '';
        const tekst = tilTekst(await laesKrop(g.r, MAKS_ROBOTS), type);
        // Nogle sites svarer med en almindelig side i stedet for robots.txt.
        if (/text\/html/i.test(type) && /^\s*</.test(tekst)) return { status: 'ingen', regler: parseRobots('') };
        return { status: 'ok', regler: parseRobots(tekst) };
      } catch { return { status: 'fejl' }; }
    })());
    return robotter.get(oprindelse);
  };

  const start = `https://${domaene}`;
  if (!(await aaben(domaene))) return { status: 'findes-ikke' };
  let sidste = start, forside = { status: 'fejl' };
  try {
    const g = await gaa(start + '/', 'text/html,application/xhtml+xml', async (u) => {
      sidste = u.origin;
      const b = await robots(u.origin);
      return b.status === 'fejl' ? 'robots-fejl' : maaVi(b.regler, u.pathname + u.search) ? null : 'robots-nej';
    });
    if (g.stop) forside = { status: g.stop };
    else if (g.r) {
      const type = g.r.headers.get('Content-Type') || '';
      if (!g.r.ok || !/html/i.test(type)) { g.r.body?.cancel().catch(() => {}); forside = { status: g.r.ok ? 'ikke-html' : 'afvist' }; }
      else {
        const hoved = laesHoved(tilTekst(await laesKrop(g.r, MAKS_FORSIDE), type), g.u.href);
        const h = g.r.headers;
        forside = { status: 'ok', vaert: g.u.hostname, https: g.u.protocol === 'https:', hsts: /max-age\s*=\s*"?[1-9]/i.test(h.get('Strict-Transport-Security') || ''), ...hoved, noindex: hoved.noindex || /(^|[\s,:])(noindex|none)([\s,]|$)/i.test(h.get('X-Robots-Tag') || '') };
      }
    }
  } catch { /* forside.status er allerede "fejl" */ }
  const b = await robots(sidste);
  return {
    status: 'ok', forside,
    robots: b.status === 'fejl' ? { status: 'fejl' } : { status: b.status, sitemap: b.regler.sitemaps.length > 0, signal: b.regler.signaler[0] ? ren(b.regler.signaler[0].vaerdi, 120) : null, visum: visum(b.regler) },
  };
}

export async function onRequest({ request }) {
  if (request.method !== 'POST') return svar({ status: 'fejl', error: 'Use POST' }, 405);
  let fra = null;
  try { fra = new URL(request.headers.get('Origin')).host; } catch { /* ingen Origin */ }
  if (fra !== new URL(request.url).host) return svar({ status: 'fejl', error: 'Only for the Site Passport page' }, 403);
  if (await overLoft('ip:' + (request.headers.get('CF-Connecting-IP') || 'ukendt'), 10)) return svar({ status: 'travl' }, 429);
  let domaene = null;
  try { const t = await request.text(); if (t.length < 3000) domaene = laesDomaene(JSON.parse(t).domain); } catch { /* ugyldig */ }
  if (!domaene || !maaNavn(domaene)) return svar({ status: 'ugyldig' }, 400);
  if (await overLoft('site:' + domaene.split('.').slice(-2).join('.'), 20)) return svar({ status: 'travl' }, 429);
  try { return svar(await lavPas(domaene, (u, o) => fetch(u, o))); } catch { return svar({ status: 'fejl' }, 502); }
}
