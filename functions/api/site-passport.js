// Cloudflare Pages Function: POST /api/site-passport  { "domain": "example.com" }   (27/12-2026, Jacobs ja)
// Læser højst to ting på det site, den besøgende skriver: robots.txt og forsiden. Kun når nogen trykker på knappen.
// Grænser:
//  - Siger, hvem den er (AGENT), og henter ikke forsiden, hvis robots.txt siger nej til den.
//  - Kun http(s) på standardporte og kun navne, der peger på det åbne internet. Hver viderestilling tjekkes forfra.
//  - Kun kald fra vores egen side. Højst 10 opslag i minuttet pr. besøgende og 20 pr. site.
//  - Lofterne ligger i hukommelsen på hver Cloudflare-instans (som i mcp.js), så de er en bremse og ikke en præcis grænse.
//  - Intet gemmes eller logges. IP og domæne findes kun som kort hash i hukommelsen i op til et minut.
import { laesDomaene } from '../../src/lib/domaene-historie.mjs';
import { AGENT, maaNavn, maaVi, visum, laesHoved, ren } from '../../src/lib/site-pas.mjs';
import { svar, luk, lavLoft, laesKrop, tilTekst, lavHenter } from '../../src/lib/sikker-hentning.mjs';

const MAKS_FORSIDE = 768 * 1024;
const overLoft = lavLoft('tfw-pas:');

export async function lavPas(domaene, hentRaa) {
  const { aaben, gaa, robots } = lavHenter(hentRaa, { agent: AGENT });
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
      if (!g.r.ok || !/html/i.test(type)) { luk(g.r); forside = { status: g.r.ok ? 'ikke-html' : 'afvist' }; }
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
