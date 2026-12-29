// Logikken bag /tools/site-passport (27/12-2026). Deles af siden, serverfunktionen functions/api/site-passport.js og test-site-pas.mjs.
// Passet viser kun, hvad siden selv oplyser. Ingen samlet karakter, og ejerens navn læses aldrig.
import { vaelgGrupper, tjek, AI_CRAWLERE } from './robots-match.mjs';
import { hentJson } from './domaene-historie.mjs';

export const VORES_NAVN = 'TechFeedWatch-Passport';
export const AGENT = `${VORES_NAVN}/1.0 (+https://techfeedwatch.com/tools/site-passport/)`;

// ---------- Hvor må serveren hente? ----------
const LUKKEDE = new Set(['localhost', 'local', 'internal', 'intranet', 'lan', 'home', 'corp', 'private', 'test', 'example', 'invalid', 'onion', 'arpa', 'alt']);
export const maaNavn = (vaert) => typeof vaert === 'string' && /^[a-z0-9.-]+$/.test(vaert) && vaert.includes('.') && !/^\d+$/.test(vaert.split('.').at(-1)) && !LUKKEDE.has(vaert.split('.').at(-1));
// Kun adresser på det åbne internet. Alt, vi ikke kan læse, regnes som lukket.
export function erOffentlig(ip) {
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) {
    const [a, b, c, d] = v4.slice(1).map(Number);
    if ([a, b, c, d].some((x) => x > 255)) return false;
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32)
      || (a === 192 && b === 168) || (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && (b === 18 || b === 19)) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113));
  }
  // IPv6: kun 2000::/3 er åbent internet. 2002:: (6to4) og 2001:0/2001:db8 kan gemme andre adresser og holdes ude.
  const m = /^([23][0-9a-f]{3}):([0-9a-f]{0,4}):[0-9a-f:]*$/i.exec(ip);
  return !!m && m[1] !== '2002' && !(m[1] === '2001' && /^(0{0,4}|0?db8)$/i.test(m[2]));
}

// ---------- robots.txt ----------
// Grådig jokertegns-match uden regulære udtryk, så en ondsindet robots.txt ikke kan få serveren til at gå i stå.
export function passer(moenster, sti) {
  const ende = moenster.endsWith('$'), dele = (ende ? moenster.slice(0, -1) : moenster).split('*');
  if (!sti.startsWith(dele[0])) return false;
  let p = dele[0].length;
  if (dele.length === 1) return !ende || p === sti.length;
  for (const d of dele.slice(1, -1)) { const i = sti.indexOf(d, p); if (i < 0) return false; p = i + d.length; }
  const sidst = dele.at(-1);
  return ende ? sti.length - sidst.length >= p && sti.endsWith(sidst) : sti.indexOf(sidst, p) >= 0;
}
export function maaVi(robots, sti, navn = VORES_NAVN) {
  let v = null;
  for (const g of vaelgGrupper(robots, navn).grupper) for (const r of g.regler) {
    if (r.sti && passer(r.sti, sti) && (!v || r.sti.length > v.sti.length || (r.sti.length === v.sti.length && r.type === 'allow'))) v = r;
  }
  return !v || v.type === 'allow';
}
// Kun forsiden "/" tjekkes, og det er det, siden skriver.
export const visum = (robots) => AI_CRAWLERE.map((c) => ({ token: c.token, ja: tjek(robots, c.token, '/').tilladt }));

// ---------- Forsidens hoved ----------
const TEGN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', middot: '·', bull: '•', copy: '©', reg: '®', trade: '™' };
const kode = (n) => (n > 31 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ' ');
export const afkod = (s) => String(s).replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi, (hel, ti, hex, navn) => (ti ? kode(Number(ti)) : hex ? kode(parseInt(hex, 16)) : TEGN[navn.toLowerCase()] ?? hel));
export const ren = (s, maks = 300) => { const t = afkod(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/ {2,}/g, ' ').trim(); return t.length > maks ? t.slice(0, maks - 1).trimEnd() + '…' : t; };

// Små bogstaver med samme længde. "İ" bliver til to tegn i toLowerCase(), og så peger alle steder i teksten forkert (fundet 29/12-2026).
export const smaa = (s) => { const l = s.toLowerCase(); return l.length === s.length ? l : s.replace(/[A-Z]+/g, (x) => x.toLowerCase()); };

// X-Robots-Tag kan gælde alle ("noindex") eller én robot ("otherbot: noindex"). Kun alle og Googlebot tæller, ligesom i sidens <meta>.
// Flere felter kommer samlet med komma imellem. Et navn gælder, til det næste navn kommer. Derfor kan "bingbot: noarchive" og et
// selvstændigt felt "noindex" ikke skelnes fra "bingbot: noarchive, noindex". Det læses som en regel til den ene robot.
const MED_VAERDI = /^(?:unavailable_after|max-snippet|max-image-preview|max-video-preview)$/;
export function skjultAfHoved(felt) {
  let robot = '';
  for (const del of String(felt || '').toLowerCase().split(',')) {
    const m = /^\s*(\*|[a-z][a-z0-9_.*-]*)\s*:(.*)$/.exec(del);
    const navn = m && !MED_VAERDI.test(m[1]);
    if (navn) robot = m[1];
    if (/^(?:|\*|googlebot)$/.test(robot) && (navn || !m) && /(?:^|\s)(?:noindex|none)(?:\s|$)/.test(navn ? m[2] : del)) return true;
  }
  return false;
}

// Læser et mærke fra "<" og giver navn, felter og slutsted. Går tegn for tegn, så ">" inde i anførselstegn er i orden.
export function laesMaerke(html, fra) {
  let i = fra + 1;
  const start = i;
  while (i < html.length && /[a-z0-9]/i.test(html[i])) i++;
  const navn = html.slice(start, i).toLowerCase(), felter = {};
  while (i < html.length && html[i] !== '>') {
    if (/[\s/]/.test(html[i])) { i++; continue; }
    const n0 = i;
    while (i < html.length && !/[\s=>/]/.test(html[i])) i++;
    if (i === n0) { i++; continue; }
    const felt = html.slice(n0, i).toLowerCase();
    while (i < html.length && /\s/.test(html[i])) i++;
    let vaerdi = '';
    if (html[i] === '=') {
      i++;
      while (i < html.length && /\s/.test(html[i])) i++;
      const q = html[i];
      if (q === '"' || q === "'") { const slut = html.indexOf(q, i + 1); vaerdi = html.slice(i + 1, slut < 0 ? html.length : slut); i = slut < 0 ? html.length : slut + 1; }
      else { const v0 = i; while (i < html.length && !/[\s>]/.test(html[i])) i++; vaerdi = html.slice(v0, i); }
    }
    if (!Object.hasOwn(felter, felt)) felter[felt] = vaerdi;
  }
  return { navn, felter, slut: i + 1 };
}
const adresse = (raa, base) => { try { const u = new URL(afkod(raa).trim(), base); return u.protocol === 'https:' && u.href.length < 2000 ? u.href : null; } catch { return null; } };
export function laesHoved(html, base) {
  const ud = { titel: null, beskrivelse: null, navn: null, billede: false, ikon: null, kanonisk: false, sprog: null, noindex: false };
  const lille = smaa(html);
  let i = 0, ikonVaegt = -1;
  while ((i = html.indexOf('<', i)) >= 0) {
    if (lille.startsWith('<!--', i)) { const s = html.indexOf('-->', i + 4); if (s < 0) break; i = s + 3; continue; }
    if (lille.startsWith('</head', i) || lille.startsWith('<body', i)) break;
    if (!/[a-z]/i.test(html[i + 1] || '')) { i++; continue; }
    const m = laesMaerke(html, i), f = m.felter;
    i = m.slut;
    if (m.navn === 'html' && f.lang) ud.sprog = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(f.lang.trim()) ? f.lang.trim() : null;
    if (['script', 'style', 'noscript', 'template', 'title'].includes(m.navn)) {
      const s = lille.indexOf('</' + m.navn, i);
      if (m.navn === 'title' && ud.titel === null) ud.titel = ren(html.slice(i, s < 0 ? i + 500 : s)) || null;
      if (s < 0) break;
      i = s + 2;
      continue;
    }
    if (m.navn === 'meta' && f.content) {
      const n = (f.name || f.property || '').toLowerCase().trim();
      if (n === 'description') ud.beskrivelse ??= ren(f.content) || null;
      if (n === 'og:site_name') ud.navn ??= ren(f.content, 80) || null;
      if (n === 'og:image' || n === 'twitter:image') ud.billede = true;
      if ((n === 'robots' || n === 'googlebot') && /(^|[\s,])(noindex|none)([\s,]|$)/i.test(f.content)) ud.noindex = true;
    }
    if (m.navn === 'link' && f.href) {
      const rel = (f.rel || '').toLowerCase().split(/\s+/);
      if (rel.includes('canonical')) ud.kanonisk = true;
      const vaegt = rel.includes('apple-touch-icon') ? 2 : rel.includes('icon') ? 1 : -1;
      if (vaegt > ikonVaegt) { const a = adresse(f.href, base); if (a) { ud.ikon = a; ikonVaegt = vaegt; } }
    }
  }
  return ud;
}

// ---------- Beskyttelse mod falske mails (DNS) ----------
// svar = listen af TXT-tekster på _dmarc.domæne. null = kunne ikke slås op.
export function mailRegel(txt) {
  if (!txt) return 'Could not read';
  const d = txt.map((t) => t.replace(/^"|"$/g, '').replace(/" "/g, '')).find((t) => /^v=dmarc1\b/i.test(t));
  if (!d) return 'No rule found';
  const p = /(?:^|;)\s*p\s*=\s*([a-z]+)/i.exec(d)?.[1]?.toLowerCase();
  return { reject: 'Fake mail is rejected', quarantine: 'Fake mail goes to spam', none: 'Only monitored' }[p] || 'Rule found';
}
export async function hentMailRegel(domaene, hent = fetch) {
  try {
    const s = await hentJson(hent, `https://cloudflare-dns.com/dns-query?name=_dmarc.${domaene}&type=TXT`, { headers: { Accept: 'application/dns-json' } });
    const j = s.data;
    if (!j || (j.Status !== 0 && j.Status !== 3)) return mailRegel(null);
    return mailRegel((j.Answer || []).filter((a) => a.type === 16).map((a) => String(a.data)));
  } catch { return mailRegel(null); }
}
// Den nederste linje i passet, som i et rigtigt pas. Kun pynt.
export const maskinlinje = (domaene, land = 'WEB') => { const r = (s, n) => s.toUpperCase().replace(/[^A-Z0-9]/g, '<').slice(0, n).padEnd(n, '<'); return `P<${land}${r(domaene, 39)}`; };

// ---------- Det, passet viser ----------
// Ét stempel pr. firma: alle ja, alle nej eller blandet.
export function stempler(liste) {
  const ud = [];
  for (const c of AI_CRAWLERE) {
    const v = liste.find((x) => x.token === c.token);
    if (!v) continue;
    let f = ud.find((x) => x.firma === c.firma);
    if (!f) ud.push((f = { firma: c.firma, robotter: [] }));
    f.robotter.push({ token: c.token, formaal: c.formaal, ja: v.ja });
  }
  for (const f of ud) { const n = f.robotter.filter((x) => x.ja).length; f.svar = n === f.robotter.length ? 'Allowed' : n ? 'Mixed' : 'Blocked'; }
  return ud;
}
export const FORSIDE_TEKST = {
  afvist: 'The site did not let our tool read its front page, so some fields are empty.',
  'robots-nej': 'The robots.txt file asks tools like ours not to read the front page, so we did not.',
  'robots-fejl': 'We could not read robots.txt, so we did not open the front page either.',
  'ikke-html': 'The front page is not a normal web page, so some fields are empty.',
  fejl: 'We could not open the front page over a secure connection, so some fields are empty.',
};
