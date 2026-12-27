// Logikken bag /tools/redirect-generator (27/12-2026). Kører i browseren og i node (test-redirects.mjs).
// Gammel -> ny adresse bliver til PRÆCISE regler: /old rammer kun /old, ikke /old/andet (det ville Apaches
// "Redirect 301 /old" gøre). Adresserne renses gennem URL, så intet i en linje kan bryde ud af en konfigurationsfil.
export const KODER = [301, 302, 307, 308];
export const FORMATER = ['apache', 'nginx', 'redirects', 'vercel'];
const BASE = 'https://sti.invalid';
const erAdresse = (s) => /^(\/|https?:\/\/)/i.test(s);
const udenSkraa = (p) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);

function delLinje(l) {
  const rens = (d) => d.map((x) => x.trim().replace(/^"(.*)"$/, '$1').trim()).filter(Boolean);
  if (l.includes('\t')) return rens(l.split('\t'));
  if (/\s*(->|=>|→)\s*/.test(l)) return rens(l.split(/\s*(?:->|=>|→)\s*/));
  const csv = l.split(/\s*[,;]\s*(?="?(?:\/|https?:\/\/))/i);
  if (csv.length > 1) return rens(csv);
  return rens(l.split(/\s+/));
}

function adresse(s) {
  if (!erAdresse(s) || s.startsWith('//')) return null;
  if (/[\u0000-\u001f"\\]/.test(s)) return null;
  let u; try { u = new URL(s, BASE); } catch { return null; }
  if (u.username || u.password) return null;
  const vaert = u.origin === BASE ? null : u.host;
  return { vaert, sti: u.pathname, query: u.search === '?' ? '' : u.search, hash: u.hash, u };
}

export function tolk(tekst, { skraa = true, direkte = true } = {}) {
  const fejl = [], advarsler = [], regler = [], set = new Map(), vaerter = new Set();
  const linjer = String(tekst || '').replace(/^\ufeff/, '').split(/\r?\n/);
  let foerste = true;
  linjer.forEach((raa, i) => {
    const l = raa.trim(), nr = i + 1;
    if (!l || l.startsWith('#')) return;
    const d = delLinje(l), erFoerste = foerste; foerste = false;
    if (erFoerste && d.length >= 2 && !erAdresse(d[0]) && !erAdresse(d[1]) && !/[./]/.test(d[0])) return; // overskrift fra et regneark
    if (d.length !== 2) { fejl.push({ nr, tekst: d.length < 2 ? 'needs two addresses: the old one and the new one' : `has ${d.length} parts - use one old and one new address per line` }); return; }
    if (d[0].includes('*')) { fejl.push({ nr, tekst: 'wildcards (*) are not supported - list each page on its own line' }); return; }
    const fra = adresse(d[0]), til = adresse(d[1]);
    if (!fra || !til) { fejl.push({ nr, tekst: `"${!fra ? d[0] : d[1]}" is not a usable address - start with / or https://` }); return; }
    let ren; try { ren = decodeURIComponent(fra.sti); } catch { ren = null; }
    if (ren === null || /[\u0000-\u001f"\\$]/.test(ren) || /[$]/.test(fra.query)) { fejl.push({ nr, tekst: 'the old address contains characters that cannot be written safely in a server file' }); return; }
    if (fra.hash) advarsler.push({ nr, tekst: `${fra.hash} in the old address is ignored - browsers never send that part to the server` });
    if (fra.vaert) vaerter.add(fra.vaert);
    const noegle = (skraa ? udenSkraa(fra.sti) : fra.sti) + fra.query;
    const maal = ((til.vaert ? til.u.origin : '') + til.sti + til.query + til.hash).replace(/\$/g, '%24');
    if (set.has(noegle)) {
      const f = set.get(noegle);
      if (f.maal === maal) advarsler.push({ nr, tekst: `same as line ${f.nr} - skipped` });
      else fejl.push({ nr, tekst: `${fra.sti}${fra.query} is already sent somewhere else on line ${f.nr} - only the first is used` });
      return;
    }
    const r = { nr, sti: fra.sti, ren, query: fra.query, noegle, til, maal };
    set.set(noegle, r); regler.push(r);
  });
  if (vaerter.size > 1) advarsler.push({ nr: 0, tekst: `The old addresses are on ${vaerter.size} different domains (${[...vaerter].join(', ')}). The rules only look at the path, so make one file per domain` });

  // Næste led: kun når målet med sikkerhed er samme site (en sti, eller samme domæne som de gamle adresser).
  const naeste = (r) => {
    if (r.til.vaert && !vaerter.has(r.til.vaert)) return null;
    const sti = skraa ? udenSkraa(r.til.sti) : r.til.sti;
    return set.get(sti + r.til.query) || set.get(sti) || null;
  };
  const ringe = new Set(), kaeder = [];
  for (const r of regler) {
    const vej = [r]; let n = naeste(r);
    while (n && !vej.includes(n)) { vej.push(n); n = naeste(n); }
    if (n) { // enden er en ring: også reglerne, der fører ind i den, sender besøgende i ring
      if (n === r && vej.length === 1 && skraa && !r.query && !r.til.query && r.til.sti !== r.sti) { r.kunPraecis = true; continue; } // /a -> /a/ er lovlig
      ringe.add(r);
    } else if (vej.length > 1) kaeder.push({ r, sidste: vej[vej.length - 1], led: vej.length });
  }
  for (const r of ringe) fejl.push({ nr: r.nr, tekst: `${r.sti}${r.query} ends in a loop - left out, or visitors would see "too many redirects"` });
  for (const k of kaeder) {
    advarsler.push({ nr: k.r.nr, tekst: `${k.r.sti}${k.r.query} reaches its page in ${k.led} jumps${direkte ? ' - now sent straight to the last one' : ''}` });
    if (direkte) k.r.nytMaal = k.sidste.maal;
  }
  const brugt = regler.filter((r) => !ringe.has(r)).map((r) => {
    const varianter = [r.sti];
    if (skraa && !r.kunPraecis && r.sti !== '/') varianter.push(r.sti.endsWith('/') ? r.sti.slice(0, -1) : `${r.sti}/`);
    return { nr: r.nr, stier: varianter, rene: varianter.map((v) => decodeURIComponent(v)), query: r.query.slice(1), til: r.nytMaal || r.maal };
  });
  fejl.sort((a, b) => a.nr - b.nr); advarsler.sort((a, b) => a.nr - b.nr);
  return { regler: brugt, fejl, advarsler };
}

const regex = (s) => s.replace(/[\\.*+?^${}()|[\]]/g, '\\$&');

export function lavKode(regler, format, kode = 301) {
  if (!KODER.includes(kode)) throw new Error('Ukendt statuskode');
  // Regler med søgestreng (?id=5) skal stå først, ellers tager den brede regel for samme sti dem.
  const med = regler.filter((r) => r.query), uden = regler.filter((r) => !r.query);
  if (!regler.length) return { tekst: '', udeladt: [] };
  if (format === 'apache') {
    const L = ['RewriteEngine On'];
    for (const r of [...med, ...uden]) {
      const [a, b] = r.rene;
      const kort = b && b.length < a.length ? b : a;
      const moenster = `^/?${regex(kort.slice(1))}${b ? '/?' : ''}$`;
      if (r.query) L.push(`RewriteCond %{QUERY_STRING} "^${regex(r.query)}$"`);
      const flag = [`R=${kode}`, 'L', 'NE']; if (r.query && !r.til.includes('?')) flag.push('QSD');
      L.push(`RewriteRule "${moenster}" "${r.til.replace(/[\\%]/g, '\\$&')}" [${flag.join(',')}]`);
    }
    return { tekst: L.join('\n') + '\n', udeladt: [] };
  }
  if (format === 'nginx') {
    const L = [];
    for (const r of med) for (const s of r.stier) L.push(`if ($request_uri = "${s}?${r.query}") { return ${kode} "${r.til}"; }`);
    for (const r of uden) for (const s of r.rene) L.push(`location = "${s}" { return ${kode} "${r.til}${/[?#]/.test(r.til) ? '' : '$is_args$args'}"; }`);
    return { tekst: L.join('\n') + '\n', udeladt: [] };
  }
  if (format === 'redirects') {
    return { tekst: uden.flatMap((r) => r.stier.map((s) => `${s} ${r.til} ${kode}`)).join('\n') + (uden.length ? '\n' : ''), udeladt: med };
  }
  if (format === 'vercel') {
    const redirects = uden.flatMap((r) => r.stier.map((s) => ({ source: s.replace(/[\\():{}*+?]/g, '\\$&'), destination: r.til, statusCode: kode })));
    return { tekst: uden.length ? JSON.stringify({ redirects }, null, 2) + '\n' : '', udeladt: med };
  }
  throw new Error('Ukendt format');
}
