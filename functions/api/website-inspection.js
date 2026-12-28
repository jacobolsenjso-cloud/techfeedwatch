// Cloudflare Pages Function: POST /api/website-inspection   (29/12-2026, Jacobs ja: "Byg med 5")
//   { side, hjemme }     -> læser én side og svarer kun med fund (titel, antal, links), aldrig med selve siden
//   { sitemap, hjemme }  -> læser ét sitemap og svarer med op til 200 adresser
// Den besøgendes browser holder styr på køen. Serveren husker ikke tjekket.
//  - Én side pr. kald, fordi den gratis plan kun giver 10 ms regnetid pr. kald og 100.000 kald om dagen til hele kontoen.
//  - robots.txt følges. Reglerne huskes i op til 5 minutter i hukommelsen, så fremmede sites ikke bliver spurgt ved hver side.
//  - Kun kald fra vores egen side. Lofter pr. besøgende og pr. site herunder.
import { maaNavn, maaVi } from '../../src/lib/site-pas.mjs';
import { svar, luk, lavLoft, laesKrop, tilTekst, lavHenter } from '../../src/lib/sikker-hentning.mjs';
import { AGENT, AGENT_NAVN, laesSide, laesSitemap, sammeSite } from '../../src/lib/inspektion-side.mjs';

const MAKS_SIDE = 400 * 1024, MAKS_SITEMAP = 512 * 1024, HUSK = 5 * 60000;
const iMinuttet = lavLoft('tfw-insp:'), iTimen = lavLoft('tfw-insp-t:', 3600000);
export const LOFTER = { minut: 90, time: 330, site: 180 }; // 5 tjek med 50 sider og lidt luft pr. time

const husket = new Map(); // oprindelse -> { tid, v }. Kun færdige svar: Cloudflare tillader ikke, at to kald deler et løfte.
async function robotsFor(robots, oprindelse, nu = Date.now()) {
  const h = husket.get(oprindelse);
  if (h && nu - h.tid < HUSK) return h.v;
  const v = await robots(oprindelse);
  if (husket.size > 100) husket.clear();
  // Meget store regelsæt huskes ikke, så hukommelsen (128 MB) ikke kan fyldes op.
  if (v.status !== 'fejl' && v.regler.grupper.reduce((n, g) => n + g.regler.length + g.agenter.length, 0) < 2000) husket.set(oprindelse, { tid: nu, v });
  return v;
}
export const glem = () => husket.clear();

const NOINDEX = /(^|[\s,:])(noindex|none)([\s,]|$)/i;
export async function hentSide(adresse, hjemme, hentRaa) {
  const { gaa, robots } = lavHenter(hentRaa, { agent: AGENT, maksKald: 40 });
  let regler = null, g;
  try {
    g = await gaa(adresse, 'text/html,application/xhtml+xml', async (u) => {
      if (hjemme && !sammeSite(u.hostname, hjemme)) return 'ud';
      const b = await robotsFor(robots, u.origin);
      regler = b.regler;
      return b.status === 'fejl' ? 'robots-fejl' : maaVi(b.regler, u.pathname + u.search, AGENT_NAVN) ? null : 'robots-nej';
    });
  } catch (e) { return { status: e?.name === 'TimeoutError' ? 'langsom' : 'intet-svar' }; }
  if (g.stop) return { status: g.stop, url: g.u.href, hop: g.hop };
  if (g.loekke) return { status: 'loekke' };
  if (!g.r) return { status: 'lukket' };
  const svarer = { url: g.u.href, hop: g.hop, http: g.r.status };
  if (!g.r.ok) { luk(g.r); return { status: 'http', ...svarer }; }
  const type = g.r.headers.get('Content-Type') || '';
  if (!/html/i.test(type)) { luk(g.r); return { status: 'ikke-html', ...svarer }; }
  try {
    const krop = await laesKrop(g.r, MAKS_SIDE), side = laesSide(tilTekst(krop, type), g.u.href, krop.length >= MAKS_SIDE);
    side.noindex ||= NOINDEX.test(g.r.headers.get('X-Robots-Tag') || '');
    // Uden "hjemme" er det det første kald, og så skal browseren også vide, hvor sitemaps ligger.
    return { status: 'ok', ...svarer, ...side, ...(hjemme ? {} : { sitemaps: (regler?.sitemaps || []).slice(0, 5) }) };
  } catch (e) { return { status: e?.name === 'TimeoutError' ? 'langsom' : 'intet-svar' }; }
}

export async function hentSitemap(adresse, hjemme, hentRaa) {
  const { gaa, robots } = lavHenter(hentRaa, { agent: AGENT, maksKald: 40 });
  try {
    const g = await gaa(adresse, 'application/xml,text/xml', async (u) => {
      if (!sammeSite(u.hostname, hjemme)) return 'ud';
      const b = await robotsFor(robots, u.origin);
      return b.status === 'fejl' || !maaVi(b.regler, u.pathname + u.search, AGENT_NAVN) ? 'robots-nej' : null;
    });
    if (!g.r) return { status: 'ingen' };
    if (!g.r.ok) { luk(g.r); return { status: 'ingen' }; }
    return { status: 'ok', ...laesSitemap(tilTekst(await laesKrop(g.r, MAKS_SITEMAP), 'charset=utf-8'), hjemme) };
  } catch { return { status: 'ingen' }; }
}

const laesAdresse = (v) => { try { const u = new URL(v); return typeof v === 'string' && v.length < 1000 && /^https?:$/.test(u.protocol) && maaNavn(u.hostname) ? u : null; } catch { return null; } };
export async function onRequest({ request }) {
  if (request.method !== 'POST') return svar({ status: 'fejl', error: 'Use POST' }, 405);
  let fra = null;
  try { fra = new URL(request.headers.get('Origin')).host; } catch { /* ingen Origin */ }
  if (fra !== new URL(request.url).host) return svar({ status: 'fejl', error: 'Only for the Website Inspection page' }, 403);
  const ip = 'ip:' + (request.headers.get('CF-Connecting-IP') || 'ukendt');
  if (await iMinuttet(ip, LOFTER.minut)) return svar({ status: 'travl' }, 429);
  if (await iTimen(ip, LOFTER.time)) return svar({ status: 'nok' }, 429);
  let d = null;
  try { const t = await request.text(); if (t.length < 3000) d = JSON.parse(t); } catch { /* ugyldig */ }
  const u = laesAdresse(d?.side ?? d?.sitemap), hjemme = d?.hjemme ?? null;
  if (!u || (hjemme !== null && !maaNavn(hjemme)) || (d.sitemap && !hjemme) || (hjemme && !sammeSite(u.hostname, hjemme))) return svar({ status: 'ugyldig' }, 400);
  if (await iMinuttet('site:' + u.hostname.replace(/^www\./, ''), LOFTER.site)) return svar({ status: 'travl' }, 429);
  const hent = (a, o) => fetch(a, o);
  try { return svar(d.side ? await hentSide(u.href, hjemme, hent) : await hentSitemap(u.href, hjemme, hent)); } catch { return svar({ status: 'fejl' }, 502); }
}
