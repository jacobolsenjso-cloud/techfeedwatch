// Fælles, sikker hentning af fremmede sider (29/12-2026). Bruges af functions/api/site-passport.js og functions/api/website-inspection.js.
//  - Kun http(s) på standardporte og kun navne, der peger på det åbne internet. Hver viderestilling tjekkes forfra.
//  - Siger, hvem den er (agent), og robots.txt læses, før en side hentes.
//  - Lofterne ligger i hukommelsen på hver Cloudflare-instans, så de er en bremse og ikke en præcis grænse.
import { parseRobots } from './robots-match.mjs';
import { maaNavn, erOffentlig } from './site-pas.mjs';

const MAKS_ROBOTS = 512 * 1024;
export const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
export const luk = (r) => { r.body?.cancel().catch(() => {}); };

/** Bremse: overLoft(noegle, loft) er sand, når nøglen er brugt mere end loftet inden for vinduet. Nøglen gemmes kun som kort hash. */
export function lavLoft(maerke, vindue = 60000) {
  const vinduer = new Map(); // hash -> { start, n }
  return async function overLoft(noegle, loft, nu = Date.now()) {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(maerke + noegle))).slice(0, 8)].join('.');
    if (vinduer.size > 5000) vinduer.clear();
    const v = vinduer.get(h);
    if (!v || nu - v.start > vindue) { vinduer.set(h, { start: nu, n: 1 }); return false; }
    return ++v.n > loft;
  };
}

export async function laesKrop(r, maks) {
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
export function tilTekst(bytes, type) {
  const start = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
  const saet = /charset\s*=\s*["']?([\w-]{2,30})/i.exec(type)?.[1] || /charset\s*=\s*["']?([\w-]{2,30})/i.exec(start)?.[1] || 'utf-8';
  try { return new TextDecoder(saet).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}

export function lavHenter(hentRaa, { agent, maksKald = 24, maksHop = 5, tid = 8000 }) {
  let kald = 0;
  const hent = (u, o = {}) => { if (++kald > maksKald) throw new Error('for mange kald'); return hentRaa(u, { ...o, signal: AbortSignal.timeout(tid) }); };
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
  // Følger selv viderestillinger, så hvert nyt sted kan tjekkes først. foer(u) kan stoppe turen med en grund.
  const gaa = async (adresse, accept, foer) => {
    let u = new URL(adresse);
    for (let hop = 0; hop <= maksHop; hop++) {
      if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password || !(await aaben(u.hostname))) return { lukket: true };
      if (foer) { const nej = await foer(u); if (nej) return { stop: nej, u, hop }; }
      const r = await hent(u.href, { method: 'GET', redirect: 'manual', headers: { 'User-Agent': agent, Accept: accept } });
      const videre = r.status >= 300 && r.status < 400 && r.headers.get('Location');
      if (!videre) return { r, u, hop };
      luk(r);
      try { u = new URL(videre, u); } catch { return { lukket: true }; }
    }
    return { lukket: true, loekke: true };
  };
  // robots.txt: 4xx = ingen regler. 5xx eller intet svar = vi ved det ikke, og så henter vi ikke siden (RFC 9309).
  const robotter = new Map();
  const robots = (oprindelse) => {
    if (!robotter.has(oprindelse)) robotter.set(oprindelse, (async () => {
      try {
        const g = await gaa(oprindelse + '/robots.txt', 'text/plain');
        if (!g.r) return { status: 'fejl' };
        if (g.r.status >= 400 && g.r.status < 500 && g.r.status !== 429) { luk(g.r); return { status: 'ingen', regler: parseRobots('') }; }
        if (!g.r.ok) { luk(g.r); return { status: 'fejl' }; }
        const type = g.r.headers.get('Content-Type') || '';
        const tekst = tilTekst(await laesKrop(g.r, MAKS_ROBOTS), type);
        // Nogle sites svarer med en almindelig side i stedet for robots.txt.
        if (/text\/html/i.test(type) && /^\s*</.test(tekst)) return { status: 'ingen', regler: parseRobots('') };
        return { status: 'ok', regler: parseRobots(tekst) };
      } catch { return { status: 'fejl' }; }
    })());
    return robotter.get(oprindelse);
  };
  return { aaben, gaa, robots };
}
