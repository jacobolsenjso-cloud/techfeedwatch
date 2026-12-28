// Logikken bag /tools/website-inspection (29/12-2026): køen af sider, reglerne og rapporten. Kører i browseren.
// Serveren (functions/api/website-inspection.js) læser én side ad gangen og svarer kun med fund.
// Ingen samlet karakter. Kan vi ikke læse en side, siger vi det og gætter ikke.
export const MAKS_RUM = 50;
export const PR_DAG = 5;      // Jacobs valg 29/12-2026. Hæves her, hvis kontoen kommer på den betalte plan.
export const SAMTIDIG = 2;    // roligt tempo mod fremmede sites
const MAKS_KALD = 75;

const uw = (h) => h.replace(/^www\./, '');
/** Samme side skrevet på flere måder (http/https, www, sidste skråstreg) giver samme nøgle. */
export function noegle(adresse) { const u = new URL(adresse); return uw(u.hostname) + (u.pathname.replace(/\/+$/, '') || '/') + u.search; }
export function sti(adresse) { const u = new URL(adresse); let s = u.pathname + u.search; try { s = decodeURI(s); } catch { /* vis den, som den er */ } return s; }
export function rumNavn(adresse) {
  const u = new URL(adresse), d = u.pathname.split('/').filter(Boolean);
  if (!d.length) return u.search ? u.search.slice(0, 40) : 'Home';
  let s = d.at(-1).replace(/\.(html?|php|aspx?)$/i, '');
  try { s = decodeURIComponent(s); } catch { /* behold */ }
  s = s.replace(/[-_+]+/g, ' ').trim() || d.at(-1);
  return s[0].toUpperCase() + s.slice(1) + (u.search ? ' ' + u.search.slice(0, 20) : '');
}

// ---------- Reglerne ----------
// alvor: "ret" = fix first, "se" = worth a look. billede = navnet i huset.
export const REGLER = {
  doed: { alvor: 'ret', navn: 'Page not found', billede: 'Locked door', ret: 'Bring the page back, redirect the old address to a new one, or change the links that point here.', link: ['/tools/redirect-generator/', 'Make a redirect'] },
  server: { alvor: 'ret', navn: 'Server error', billede: 'Door is stuck', ret: 'Open the page yourself. If it works now, the error was brief. If not, check the error log at your web host.' },
  loekke: { alvor: 'ret', navn: 'Redirects never end', billede: 'Hallway in a circle', ret: 'Find the redirect rules for this address, and remove the one that sends visitors back.' },
  skjult: { alvor: 'ret', navn: 'Hidden from search', billede: 'Dark room', ret: 'Remove "noindex" if you want people to find this page in search. Leave it if you hid the page on purpose.' },
  usikker: { alvor: 'ret', navn: 'No https', billede: 'No lock on the door', ret: 'Turn on https at your web host, and redirect http to https.' },
  titel: { alvor: 'se', navn: 'No title', billede: 'No sign on the door', ret: 'Write a short title that says what this page is about.', link: ['/tools/serp-preview/', 'Preview it in Google'] },
  titelens: { alvor: 'se', navn: 'Same title as another page', billede: 'Two doors, same sign', ret: 'Give each page a title that says what only that page is about.', link: ['/tools/serp-preview/', 'Preview it in Google'] },
  tekst: { alvor: 'se', navn: 'No description', billede: 'No note by the door', ret: 'Write one or two sentences about what visitors find here. Search engines may show them under the title.', link: ['/tools/meta-tag-generator/', 'Make the tags'] },
  tekstens: { alvor: 'se', navn: 'Same description as another page', billede: 'Two doors, same note', ret: 'Write a separate description for each page.', link: ['/tools/meta-tag-generator/', 'Make the tags'] },
  h1: { alvor: 'se', navn: 'No main heading', billede: 'No name in the room', ret: 'Add one main heading (h1) that says what the page is about.' },
  h1flere: { alvor: 'se', navn: 'Several main headings', billede: 'Many names in one room', ret: 'This is allowed. One clear main heading (h1) is often easier to follow, so check if the others should be smaller headings.' },
  omvej: { alvor: 'se', navn: 'Several redirects in a row', billede: 'Long hallway', ret: 'Let the link or the first redirect go straight to the final address.', link: ['/tools/redirect-generator/', 'Make a redirect'] },
  kanon: { alvor: 'se', navn: 'Points to another page', billede: 'Sign to another room', ret: 'The canonical tag asks search engines to show the other address instead of this one. That is fine for copies. If this page should be found, let the tag point to itself.' },
  alt: { alvor: 'se', navn: 'Images without alt text', billede: 'Pictures without a label', ret: 'Describe what each image shows in its alt text. Use an empty alt (alt="") for images that are only decoration.' },
};
const ORDEN = Object.keys(REGLER);

export const IKKE_TJEKKET = {
  'robots-nej': "This site's robots.txt asks robots to stay out of this page, so we did not open it.",
  'robots-fejl': "We could not read this site's robots.txt, so we did not open the page.",
  'intet-svar': 'The page did not answer us. It may work fine for visitors.',
  langsom: 'The page took more than 8 seconds to answer us, so we moved on.',
  lukket: 'The address leads somewhere we are not allowed to go.',
  afvist: 'The page turned our robot away. It may work fine for visitors.',
  fejl: 'Our own server could not finish this page.',
};

/** Sætter fund på hvert rum. Et rum: { url, status, data, fra: Set|Array af adresser, sitemap: bool }. */
export function findFund(rum) {
  const ok = rum.filter((r) => r.status === 'ok');
  // Skjulte sider og sider, der peger på en anden, skal ikke tælles som dubletter.
  const peger = (r) => { try { return r.data.kanonisk && noegle(r.data.kanonisk) !== noegle(r.url) ? r.data.kanonisk : null; } catch { return null; } };
  const taeller = ok.filter((r) => !r.data.noindex && !peger(r));
  const grupper = (felt) => { const m = new Map(); for (const r of taeller) { const v = r.data[felt]?.toLowerCase(); if (v) m.set(v, [...(m.get(v) || []), r]); } return m; };
  const titler = grupper('titel'), tekster = grupper('beskrivelse');
  for (const r of rum) {
    const f = r.fund = [], d = r.data || {}, giv = (id, hvad, mere = []) => f.push({ id, hvad, mere });
    const fra = [...(r.fra || [])];
    if (r.status === 'doed') giv('doed', `The page answers "${d.http}, not found".${fra.length ? ` ${fra.length === 1 ? '1 page links' : `${fra.length} pages link`} to it:` : r.sitemap ? ' It is listed in your sitemap.' : ''}`, fra);
    if (r.status === 'server') giv('server', `The page answers with server error ${d.http}.${fra.length ? ' Linked from:' : ''}`, fra);
    if (r.status === 'loekke') giv('loekke', `The address keeps sending visitors on to a new address.${fra.length ? ' Linked from:' : ''}`, fra);
    if (r.status !== 'ok') continue;
    if (d.noindex) giv('skjult', `The page tells search engines not to show it (noindex).${r.sitemap ? ' But it is also listed in your sitemap, and the two disagree.' : ''}`);
    if (r.url.startsWith('http:')) giv('usikker', 'The page opens without https, so browsers can mark it as not secure.');
    const hop = Math.max(d.hop || 0, r.hop || 0);
    if (hop >= 2) giv('omvej', `Visitors are sent on ${hop} times before they reach this page.`);
    const andet = peger(r);
    if (andet && !d.noindex) giv('kanon', 'The canonical tag points to this address:', [andet]);
    if (!d.noindex && !andet) {
      const t = titler.get(d.titel?.toLowerCase()) || [], b = tekster.get(d.beskrivelse?.toLowerCase()) || [];
      if (!d.titel) giv('titel', 'The page has no title.');
      else if (t.length > 1) giv('titelens', `"${d.titel}" is also the title of:`, t.filter((x) => x !== r).map((x) => x.url));
      if (!d.beskrivelse) giv('tekst', 'The page has no description.');
      else if (b.length > 1) giv('tekstens', 'The same description is used on:', b.filter((x) => x !== r).map((x) => x.url));
    }
    if (!d.h1 && !d.tomSide && !d.afkortet) giv('h1', 'We found no main heading (h1).');
    if (d.h1 > 1) giv('h1flere', `We found ${d.h1} main headings (h1).`);
    if (d.udenAlt) giv('alt', `${d.udenAlt} of ${d.billeder} images ${d.udenAlt === 1 ? 'has' : 'have'} no alt text.`);
    f.sort((a, z) => ORDEN.indexOf(a.id) - ORDEN.indexOf(z.id));
  }
  return rum;
}
/** ret | se | fin | ikke (kunne ikke tjekkes) | koe | igang */
export function tilstand(r) {
  if (r.status === 'koe' || r.status === 'igang') return r.status;
  if (r.fund?.some((f) => REGLER[f.id].alvor === 'ret')) return 'ret';
  if (r.fund?.length) return 'se';
  return r.status === 'ok' ? 'fin' : 'ikke';
}
export function tael(rum) { const n = { ret: 0, se: 0, fin: 0, ikke: 0, koe: 0, igang: 0 }; for (const r of rum) n[tilstand(r)]++; return n; }
/** Rapporten: ét punkt pr. slags fund, det vigtigste først. */
export function rapport(rum) {
  return ORDEN.map((id) => ({ id, ...REGLER[id], rum: rum.filter((r) => r.fund?.some((f) => f.id === id)) })).filter((p) => p.rum.length);
}

// ---------- Tekst og CSV ----------
export function rettelseListe(vaert, rum) {
  const p = rapport(rum), n = tael(rum), ud = [`Website Inspection: ${vaert}`, `${rum.length - n.koe - n.igang} pages inspected`, ''];
  for (const [alvor, navn] of [['ret', 'FIX FIRST'], ['se', 'WORTH A LOOK']]) {
    const d = p.filter((x) => x.alvor === alvor);
    if (!d.length) continue;
    ud.push(navn);
    for (const x of d) { ud.push(`[ ] ${x.navn} (${x.rum.length})`, `    ${x.ret}`); for (const r of x.rum) ud.push(`    - ${r.url}`); }
    ud.push('');
  }
  if (!p.length) ud.push('Nothing to fix was found.', '');
  if (n.ikke) { ud.push('COULD NOT BE CHECKED'); for (const r of rum) if (tilstand(r) === 'ikke') ud.push(`    - ${r.url}`); ud.push(''); }
  return ud.join('\n') + '\nMade with techfeedwatch.com/tools/website-inspection';
}
// Tekster kommer fra fremmede sites. Et ' foran = + - @ hindrer, at et regneark kører dem som formler.
export const celle = (v) => { let s = String(v ?? '').replace(/[\r\n\t]+/g, ' '); if (/^\s*[=+\-@]/.test(s)) s = "'" + s; return /[",;]/.test(s) || s.startsWith("'") ? `"${s.replace(/"/g, '""')}"` : s; };
export function tilCsv(rum) {
  const ud = [['Page', 'Result', 'Finding', 'Details', 'How to fix', 'Title', 'Description']], navne = { ret: 'Fix first', se: 'Worth a look', fin: 'Fine', ikke: 'Not checked', koe: 'Not checked', igang: 'Not checked' };
  for (const r of rum) {
    const t = [r.data?.titel, r.data?.beskrivelse];
    if (!r.fund?.length) { ud.push([r.url, navne[tilstand(r)], '', IKKE_TJEKKET[r.status] || '', '', ...t]); continue; }
    for (const f of r.fund) ud.push([r.url, navne[REGLER[f.id].alvor], REGLER[f.id].navn, [f.hvad, ...f.mere].join(' '), REGLER[f.id].ret, ...t]);
  }
  return '\ufeff' + ud.map((l) => l.map(celle).join(',')).join('\r\n');
}

// ---------- Køen ----------
const sov = (ms) => new Promise((r) => setTimeout(r, ms));
/**
 * Går et site igennem. kald(krop) skal give serverens svar som objekt eller kaste en fejl.
 * vis(rum, info) kaldes, hver gang noget ændrer sig. Giver { status, rum, hjemme, flere }.
 * status: ok | stoppet | nok (serverens bremse) | nede | ellers grunden til, at forsiden ikke kunne læses.
 */
export async function inspicer(domaene, { kald, vis = () => {}, stop = () => false, maks = MAKS_RUM, vent = sov }) {
  let fejlIRad = 0, antalKald = 0, slut = null;
  const spoerg = async (krop) => {
    for (let forsoeg = 0; ; forsoeg++) {
      antalKald++;
      let s;
      try { s = await kald(krop); } catch { s = { status: 'fejl' }; }
      if (s.status === 'nok') { slut = 'nok'; return s; }
      if (s.status === 'travl' && forsoeg < 3 && !stop()) { for (let i = 0; i < 20 && !stop(); i++) await vent(1000); continue; }
      if ((s.status === 'fejl' || s.status === 'travl') && forsoeg < 1 && !stop()) { await vent(1500); continue; }
      fejlIRad = s.status === 'fejl' || s.status === 'travl' ? fejlIRad + 1 : 0;
      if (fejlIRad >= 3) slut = 'nede';
      return s;
    }
  };

  let hjem = await spoerg({ side: `https://${domaene}/` });
  // Mangler https helt, svarer Cloudflare enten slet ikke eller med 520-530, og robots.txt kan heller ikke læses.
  if (['intet-svar', 'langsom', 'robots-fejl'].includes(hjem.status) || hjem.http >= 520) { const uden = await spoerg({ side: `http://${domaene}/` }); if (uden.status === 'ok') hjem = uden; }
  if (hjem.status !== 'ok') return { status: slut || hjem.status, http: hjem.http, rum: [] };
  const hjemme = new URL(hjem.url).hostname;
  const rum = new Map(), kendte = new Set(), iSitemap = new Set();
  let reserve = [];
  const liste = () => [...rum.values()];
  const meld = () => vis(findFund(liste()), { hjemme, flere: flere() });
  const flere = () => new Set(reserve.map(noegle).filter((n) => !kendte.has(n))).size + venter.length;
  let venter = []; // adresser fundet via links, som der ikke er plads til endnu
  const tilfoej = (adresse, fra) => {
    const n = noegle(adresse), findes = rum.get(n);
    if (fra) { const r = findes || venter.find((v) => v.n === n); r?.fra.add(fra); }
    if (kendte.has(n)) return;
    kendte.add(n);
    venter.push({ n, url: adresse, status: 'koe', fra: new Set(fra ? [fra] : []), sitemap: iSitemap.has(n), data: null });
  };
  const fyld = () => {
    if (!venter.length && !liste().some((r) => r.status === 'koe' || r.status === 'igang')) { for (const a of reserve) tilfoej(a); reserve = []; }
    // Adresser med "?" er oftest filtre og sortering, så almindelige sider kommer først.
    while (rum.size < maks && venter.length) { const i = Math.max(0, venter.findIndex((v) => !v.url.includes('?'))), [v] = venter.splice(i, 1); v.sitemap = iSitemap.has(v.n); rum.set(v.n, v); }
  };
  const modtag = (r, s) => {
    const { links = [], ...d } = s;
    if (s.status === 'ud' || s.status === 'ikke-html') { rum.delete(r.n); return; } // fører til et andet site eller en fil
    if (s.status === 'ok') {
      const n = noegle(s.url), anden = rum.get(n);
      if (n !== r.n) { // viderestillet: rummet er dér, hvor man ender
        rum.delete(r.n);
        if (anden && anden.status !== 'koe') { for (const f of r.fra) anden.fra.add(f); anden.hop = Math.max(anden.hop || 0, s.hop); return; }
        if (anden) for (const f of anden.fra) r.fra.add(f);
        venter = venter.filter((v) => { if (v.n !== n) return true; for (const f of v.fra) r.fra.add(f); return false; });
        r.n = n; r.sitemap = iSitemap.has(n); kendte.add(n); rum.set(n, r);
      }
      Object.assign(r, { url: s.url, status: 'ok', data: d });
      for (const l of links) if (noegle(l) !== r.n) tilfoej(l, r.url);
      return;
    }
    r.data = { http: s.http };
    r.status = s.status !== 'http' ? (s.status === 'travl' || s.status === 'nok' || !(s.status in IKKE_TJEKKET || s.status === 'loekke') ? 'fejl' : s.status) : s.http === 404 || s.http === 410 ? 'doed' : s.http >= 500 ? 'server' : 'afvist';
  };

  const foerste = { n: noegle(hjem.url), url: hjem.url, status: 'igang', fra: new Set(), sitemap: false, data: null };
  rum.set(foerste.n, foerste); kendte.add(foerste.n); kendte.add(noegle(`https://${domaene}/`));
  // Sitemap: fra robots.txt, ellers det almindelige sted. En oversigt giver højst to sitemaps mere.
  const steder = (hjem.sitemaps || []).filter((a) => { try { return uw(new URL(a).hostname) === uw(hjemme); } catch { return false; } });
  modtag(foerste, hjem); fyld(); meld();
  const kort = steder.length ? steder.slice(0, 2) : [new URL('/sitemap.xml', hjem.url).href];
  for (let i = 0; i < kort.length && i < 3 && !stop() && !slut; i++) {
    const s = await spoerg({ sitemap: kort[i], hjemme });
    if (s.status !== 'ok') continue;
    reserve.push(...s.sider); kort.push(...s.boern.slice(0, 2));
  }
  for (const a of reserve) iSitemap.add(noegle(a));
  for (const r of rum.values()) r.sitemap = iSitemap.has(r.n);

  const arbejder = async () => {
    while (!stop() && !slut && antalKald < MAKS_KALD) {
      fyld();
      const r = liste().find((x) => x.status === 'koe');
      if (!r) { if (liste().some((x) => x.status === 'igang')) { await vent(150); continue; } return; }
      r.status = 'igang'; meld();
      modtag(r, await spoerg({ side: r.url, hjemme }));
      fyld(); meld();
    }
  };
  await Promise.all(Array.from({ length: SAMTIDIG }, arbejder));
  // Rum, vi aldrig nåede ind i, er ikke tjekket og skal ikke stå i rapporten.
  let tilovers = 0;
  for (const r of liste()) if (r.status === 'koe' || r.status === 'igang') { rum.delete(r.n); tilovers++; }
  const ud = findFund(liste());
  return { status: slut || (stop() ? 'stoppet' : 'ok'), rum: ud, hjemme, flere: flere() + tilovers };
}

// ---------- Dagens grænse ----------
// Tælleren ligger kun i den besøgendes browser. Dagen skifter ved midnat UTC, ligesom Cloudflares kvote.
const NOEGLE = 'tfw-website-inspection';
export function brugtIDag(lager, nu = new Date()) { try { const d = JSON.parse(lager.getItem(NOEGLE)); return d?.dag === nu.toISOString().slice(0, 10) && d.n > 0 ? Math.min(PR_DAG, Math.floor(d.n)) : 0; } catch { return 0; } }
export function taelOp(lager, nu = new Date()) { const n = brugtIDag(lager, nu) + 1; try { lager.setItem(NOEGLE, JSON.stringify({ dag: nu.toISOString().slice(0, 10), n })); } catch { /* lager slået fra */ } return n; }

// ---------- Eksemplet på siden (opdigtet) ----------
const E = 'https://example-bakery.com', side = (p, titel, mere = {}, resten = {}) => ({ url: E + p, status: 'ok', fra: [E + '/'], sitemap: true, data: { hop: 0, http: 200, titel, beskrivelse: `About ${titel}`, h1: 1, kanonisk: null, noindex: false, billeder: 3, udenAlt: 0, ...mere }, ...resten });
export const EKSEMPEL = findFund([
  side('/', 'Example Bakery'), side('/bread/', 'Our bread'), side('/cakes/', 'Cakes'),
  { url: E + '/order/', status: 'doed', fra: [E + '/', E + '/cakes/'], sitemap: false, data: { http: 404 } },
  side('/cakes/birthday/', 'Cakes', { beskrivelse: 'Order a birthday cake' }), side('/about/', 'About us'), side('/contact/', 'Contact'),
  side('/prices/', 'Prices', { noindex: true }), side('/news/', 'News'), side('/recipes/', 'Recipes', { billeder: 12, udenAlt: 4 }),
  side('/opening-hours/', 'Opening hours', { beskrivelse: null }), side('/jobs/', 'Jobs'),
  { url: E + '/staff/', status: 'robots-nej', fra: [E + '/about/'], sitemap: false, data: {} }, side('/gift-cards/', 'Gift cards'), side('/find-us/', 'Find us'),
]);
