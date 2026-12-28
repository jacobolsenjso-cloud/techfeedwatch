// Læser én side for /tools/website-inspection (29/12-2026). Bruges kun af functions/api/website-inspection.js og testen.
// Skal være hurtig: Cloudflares gratis plan giver 10 ms regnetid pr. kald. Derfor ét gennemløb uden regulære udtryk på hele siden.
import { laesMaerke, afkod, ren, smaa } from './site-pas.mjs';

export const AGENT_NAVN = 'TechFeedWatch-Inspection';
export const AGENT = `${AGENT_NAVN}/1.0 (+https://techfeedwatch.com/tools/website-inspection/)`;
export const MAKS_LINKS = 300;

const SPRING = new Set(['script', 'style', 'noscript', 'template', 'svg', 'textarea', 'iframe', 'title']); // indholdet læses ikke som side
const LAES = new Set(['a', 'img', 'h1', 'meta', 'link', 'base', 'body', ...SPRING]);
export const sammeSite = (a, b) => a.replace(/^www\./, '') === b.replace(/^www\./, '');

// Filer og adresser, der ikke er almindelige sider, eller som gør noget, når de åbnes.
const FIL = /\.(?:jpe?g|png|gif|webp|avif|svg|ico|css|m?js|json|xml|txt|pdf|zip|gz|rar|7z|exe|msi|dmg|apk|mp[34]|m4[av]|webm|mov|avi|wav|ogg|docx?|xlsx?|pptx?|csv|epub|ics|rss|atom|woff2?|ttf)$/i;
const HANDLING = /(?:^|[/?&=])(?:logout|log-out|signout|sign-out|add-to-cart|add_to_cart|remove_item|unsubscribe|delete|replytocom|wp-login|wp-admin|wp-json|cdn-cgi)(?:[/?&=.]|$)/i;
/** Gør et link til en ren adresse på samme site, eller null. */
export function rensLink(raa, base, vaert) {
  let u;
  try { u = new URL(afkod(raa).trim(), base); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password || !sammeSite(u.hostname, vaert)) return null;
  if (FIL.test(u.pathname) || HANDLING.test(u.pathname + u.search)) return null;
  u.hash = '';
  if (u.search) { for (const n of [...u.searchParams.keys()]) if (/^(?:utm_|fbclid$|gclid$|msclkid$|mc_)/i.test(n)) u.searchParams.delete(n); }
  return u.href.length < 500 ? u.href : null;
}

// Finder slutningen af et mærke, også når der står ">" inde i anførselstegn.
function efter(html, i) {
  for (; i < html.length; i++) {
    const c = html.charCodeAt(i);
    if (c === 62) return i + 1;
    if (c === 61) { // "=": kun her kan en værdi i anførselstegn begynde
      let j = i + 1;
      while (html.charCodeAt(j) <= 32) j++;
      const q = html[j];
      if (q === '"' || q === "'") { const s = html.indexOf(q, j + 1); if (s < 0) return html.length; i = s; }
    }
  }
  return html.length;
}
const lukker = (html, lille, navn, fra) => { const s = lille.indexOf('</' + navn, fra); return s < 0 ? html.length : s; };

export function laesSide(html, adresse, afkortet = false) {
  const ud = { titel: null, beskrivelse: null, h1: 0, kanonisk: null, noindex: false, billeder: 0, udenAlt: 0, links: [], tomSide: false, afkortet };
  const lille = smaa(html), vaert = new URL(adresse).hostname, links = new Set();
  let base = adresse, i = 0, tekst = 0, scripts = 0, iKrop = false;
  while (i < html.length) {
    const n = html.indexOf('<', i);
    if (iKrop && tekst < 400) { const bid = html.slice(i, n < 0 ? html.length : n).trim(); tekst += bid.length; }
    if (n < 0) break;
    if (lille.startsWith('<!--', n)) { const s = html.indexOf('-->', n + 4); if (s < 0) break; i = s + 3; continue; }
    const c = lille.charCodeAt(n + 1);
    if (c < 97 || c > 122) { i = c === 47 || c === 33 || c === 63 ? efter(html, n + 1) : n + 1; continue; }
    let e = n + 2;
    while ((lille.charCodeAt(e) >= 97 && lille.charCodeAt(e) <= 122) || (lille.charCodeAt(e) >= 48 && lille.charCodeAt(e) <= 57) || lille[e] === '-') e++;
    const navn = lille.slice(n + 1, e);
    if (!LAES.has(navn)) { i = efter(html, e); continue; }
    if (SPRING.has(navn)) {
      const s = efter(html, e), slut = lukker(html, lille, navn, s);
      if (navn === 'title' && ud.titel === null && !iKrop) ud.titel = ren(html.slice(s, Math.min(slut, s + 2000))) || null;
      if (navn === 'script') scripts++;
      i = html[s - 2] === '/' && navn === 'svg' ? s : slut + 1;
      continue;
    }
    if (navn === 'h1') { ud.h1++; iKrop = true; i = efter(html, e); continue; }
    if (navn === 'body') { iKrop = true; i = efter(html, e); continue; }
    const m = laesMaerke(html, n), f = m.felter;
    i = m.slut;
    if (navn === 'a' || navn === 'img') iKrop = true;
    if (navn === 'a') { if (f.href && links.size < MAKS_LINKS) { const l = rensLink(f.href, base, vaert); if (l) links.add(l); } }
    else if (navn === 'img') { if (f.width !== '1' && f.height !== '1') { ud.billeder++; if (f.alt === undefined && f['aria-hidden'] !== 'true' && f.role !== 'presentation' && f.role !== 'none') ud.udenAlt++; } }
    else if (navn === 'base') { if (f.href) try { base = new URL(afkod(f.href), adresse).href; } catch { /* ugyldig base */ } }
    else if (navn === 'meta') {
      const hvad = (f.name || '').toLowerCase().trim();
      if (hvad === 'description') ud.beskrivelse ??= ren(f.content || '', 500) || null;
      if ((hvad === 'robots' || hvad === 'googlebot') && /(^|[\s,])(noindex|none)([\s,]|$)/i.test(f.content || '')) ud.noindex = true;
    } else if (navn === 'link' && !ud.kanonisk && f.href && (f.rel || '').toLowerCase().split(/\s+/).includes('canonical')) {
      try { const k = new URL(afkod(f.href).trim(), base); if (/^https?:$/.test(k.protocol) && k.href.length < 500) ud.kanonisk = k.href; } catch { /* ugyldig */ }
    }
  }
  ud.links = [...links];
  // Næsten ingen tekst, men scripts: siden bliver først bygget i browseren, og så kan vi ikke se overskrifter og links.
  ud.tomSide = tekst < 200 && scripts > 0 && ud.h1 === 0;
  return ud;
}

/** Adresser fra et sitemap. boern = flere sitemaps, når det er en oversigt. */
export function laesSitemap(xml, vaert, maks = 200) {
  const oversigt = /<sitemapindex[\s>]/i.test(xml.slice(0, 2000)), ud = [];
  let i = 0;
  while (ud.length < maks && (i = xml.indexOf('<loc>', i)) >= 0) {
    const s = xml.indexOf('</loc>', i);
    if (s < 0) break;
    const raa = xml.slice(i + 5, s).replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '');
    i = s + 6;
    if (oversigt) { try { const u = new URL(afkod(raa).trim()); if (sammeSite(u.hostname, vaert)) ud.push(u.href); } catch { /* ugyldig */ } } else { const l = rensLink(raa, `https://${vaert}/`, vaert); if (l) ud.push(l); }
  }
  return oversigt ? { sider: [], boern: ud.slice(0, 20) } : { sider: ud, boern: [] };
}
