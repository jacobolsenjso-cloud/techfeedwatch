// Logikken bag /tools/website-history-checker (27/12-2026). Kører i browseren og i node (test-domaene-historie.mjs).
// Data kommer fra domænets eget register (RDAP). Vi læser KUN datoer, status, registrator og navneservere:
// ejerens navn og kontakt hentes aldrig ud af svaret, heller ikke når registret oplyser det.
// Internet Archives vilkår giver kun adgang til studier og forskning, så herfra LINKES der kun til arkivet.

export const LISTE = 'https://data.iana.org/rdap/dns.json';
// Registre, der svarer, men (27/12-2026) ikke står på IANAs liste. Prøvet i hånden den dag, med svar til browsere.
const ID = 'https://rdap.identitydigital.services/rdap/';
const EKSTRA = { io: ID, me: ID, sh: ID, ac: ID, vc: ID, ch: 'https://rdap.nic.ch/', li: 'https://rdap.nic.li/', us: 'https://rdap.nic.us/' };

// ---------- Domænet ----------
// Tager imod "example.com", "https://www.example.com/side?x" og "bücher.de". Giver navnet i små bogstaver eller null.
export function laesDomaene(raa) {
  let s = String(raa ?? '').trim();
  if (!s || s.length > 2000) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let h;
  try { h = new URL(s).hostname; } catch { return null; }
  h = h.toLowerCase().replace(/\.$/, '');
  const dele = h.split('.');
  if (h.length > 253 || dele.length < 2 || !dele.every((d) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(d)) || /^\d+$/.test(dele.at(-1))) return null;
  return h;
}
// news.bbc.co.uk -> [news.bbc.co.uk, bbc.co.uk]. Prøves i den rækkefølge. co.uk selv prøves ikke, for den tilhører registret.
const ANDET_LED = new Set(['co', 'com', 'org', 'net', 'gov', 'gob', 'ac', 'edu', 'or', 'ne', 'go', 'gen', 'ltd', 'plc', 'me', 'nom', 'id', 'web']);
export function kandidater(domaene) {
  let dele = domaene.split('.');
  if (dele[0] === 'www' && dele.length > 2) dele = dele.slice(1);
  const mindst = dele.length > 2 && dele.at(-1).length === 2 && ANDET_LED.has(dele.at(-2)) ? 3 : 2;
  const ud = [];
  for (let n = Math.min(dele.length, mindst + 2); n >= mindst; n--) ud.push(dele.slice(-n).join('.'));
  return ud;
}

// ---------- Registrets svar ----------
const dag = (d) => { const t = Date.parse(d); return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null; };
export function laesSvar(j) {
  const haendelser = Array.isArray(j?.events) ? j.events : [];
  const find = (...navne) => { for (const n of navne) for (const e of haendelser) if (String(e?.eventAction).toLowerCase() === n) { const d = dag(e.eventDate); if (d) return d; } return null; };
  // Kun den, der har rollen "registrar" og er et firma i registret - aldrig registrant, admin eller tech.
  const r = (Array.isArray(j?.entities) ? j.entities : []).find((e) => Array.isArray(e?.roles) && e.roles.includes('registrar') && !e.roles.includes('registrant'));
  const felt = r?.vcardArray?.[1]?.find?.((v) => v?.[0] === 'fn')?.[3];
  return {
    oprettet: find('registration'),
    genoprettet: find('reregistration', 'reinstantiation'),
    flyttet: find('transfer'),
    aendret: find('last changed'),
    udloeber: find('expiration', 'registrar expiration', 'soft expiration'),
    registrator: typeof felt === 'string' && felt.trim() ? felt.trim().slice(0, 120) : null,
    navneservere: (Array.isArray(j?.nameservers) ? j.nameservers : []).map((n) => String(n?.ldhName || '').toLowerCase().replace(/\.$/, '')).filter((n) => /^[a-z0-9.-]+$/.test(n)).slice(0, 8),
    dnssec: typeof j?.secureDNS?.delegationSigned === 'boolean' ? j.secureDNS.delegationSigned : null,
  };
}

// Et kort udfald på nettet må ikke ligne en fejl hos registret, så der prøves én gang til. Første forsøg er kort,
// for et opslag, der hænger, går som regel igennem, når det startes forfra. Svaret læses helt herinde, så et svar, der går i stå, også prøves igen.
export async function hentJson(hent, adresse, valg = {}) {
  for (const [nr, ms] of [8000, 15000].entries()) {
    try {
      const svar = await hent(adresse, { ...valg, signal: AbortSignal.timeout(ms) });
      if (!nr && svar.status >= 500) continue;
      return { ok: svar.ok, status: svar.status, data: svar.ok ? await svar.json() : null };
    } catch (e) { if (nr) throw e; }
  }
}

// Finder registret og slår op. Svarer { status: 'ok'|'ukendt'|'intet-register'|'travl'|'fejl', domaene, endelse, ... }.
let husket = null;
export function glemListe() { husket = null; }
async function registerFor(endelse, hent) {
  if (!husket) {
    const svar = await hentJson(hent, LISTE);
    if (!svar.ok) throw new Error('liste ' + svar.status);
    const kort = new Map();
    for (const [endelser, adresser] of svar.data.services) { const u = adresser.find((a) => a.startsWith('https://')); if (u) for (const e of endelser) kort.set(e.toLowerCase(), u.endsWith('/') ? u : u + '/'); }
    husket = kort;
  }
  return husket.get(endelse) || EKSTRA[endelse] || null;
}
export async function slaaOp(domaene, hent = fetch) {
  const endelse = domaene.split('.').at(-1), navne = kandidater(domaene);
  const ud = (status, mere = {}) => ({ status, domaene: navne.at(-1), endelse, ...mere });
  try {
    const register = await registerFor(endelse, hent);
    if (!register) return ud('intet-register');
    for (const navn of navne) {
      const svar = await hentJson(hent, register + 'domain/' + navn, { headers: { Accept: 'application/rdap+json' } });
      if (svar.ok) return { ...ud('ok'), domaene: navn, ...laesSvar(svar.data) };
      if (svar.status === 429) return ud('travl');
      if (svar.status !== 404 && svar.status !== 400) return ud('fejl');
    }
    return ud('ukendt');
  } catch { return ud('fejl'); }
}

// ---------- Tekst og tidslinje ----------
export const visDato = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
const flere = (n, ord) => `${n} ${ord}${n === 1 ? '' : 's'}`;
// Hele år og måneder mellem to datoer.
export function alder(fra, til) {
  const [a, b] = [new Date(fra), new Date(til)];
  let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  if (b.getUTCDate() < a.getUTCDate()) m--;
  if (m < 1) return 'Less than a month';
  const aar = Math.floor(m / 12), rest = m % 12;
  return [aar && flere(aar, 'year'), rest && flere(rest, 'month')].filter(Boolean).join(', ');
}
// Kendte årstal at måle domænet op mod.
export const MILEPAELE = [
  ['1985-03-15', 'First .com'], ['1991-08-06', 'The web goes public'], ['1998-09-04', 'Google'], ['2001-01-15', 'Wikipedia'],
  ['2004-02-04', 'Facebook'], ['2007-06-29', 'iPhone'], ['2009-01-03', 'Bitcoin'], ['2022-11-30', 'ChatGPT'],
];
export const aarstal = (d) => { const t = new Date(d), y = t.getUTCFullYear(); return y + (Date.parse(d) - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)); };
export const startAar = (oprettet) => { const y = Number(oprettet.slice(0, 4)); return y < 1992 ? 1984 : y < 2010 ? 1990 : 2003; };
export const milepaele = (start) => MILEPAELE.filter(([d]) => aarstal(d) > start);
export function begivenheder(r, idag) {
  const ud = [[r.oprettet, 'Registered']];
  if (r.genoprettet && r.genoprettet !== r.oprettet) ud.push([r.genoprettet, 'Registered again']);
  if (r.flyttet && r.flyttet !== r.oprettet) ud.push([r.flyttet, 'Moved to a new registrar']);
  if (r.aendret && r.aendret !== r.oprettet && r.aendret !== r.flyttet) ud.push([r.aendret, 'Last change']);
  return [...ud.filter(([d]) => d && d <= idag), [idag, 'Today']].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}
// Skubber skilte fra hinanden, så de ikke dækker hinanden. steder: stigende pladser. Giver nye pladser med mindst "luft" imellem.
export function fordel(steder, luft, min, maks) {
  const ud = [];
  steder.forEach((s, i) => ud.push(Math.max(s, i ? ud[i - 1] + luft : min)));
  let loft = maks;
  for (let i = ud.length - 1; i >= 0; i--) { ud[i] = Math.min(ud[i], loft); loft = ud[i] - luft; }
  return ud;
}
export const FOERSTE_ARKIV = 1996; // arkivet begyndte at gemme sider i 1996
export const arkivAdresse = (domaene, aar) => `https://web.archive.org/web/${aar ? aar + '0701' : '*'}/${domaene}`;
export function arkivAar(oprettet, idag) {
  const til = Number(idag.slice(0, 4)), fra = Math.max(FOERSTE_ARKIV, oprettet ? Number(oprettet.slice(0, 4)) : FOERSTE_ARKIV);
  return Array.from({ length: til - fra + 1 }, (_, i) => fra + i);
}
// "Registered after Google and before Wikipedia."
export function sammenlign(oprettet) {
  const foer = MILEPAELE.filter(([d]) => d <= oprettet).at(-1), efter = MILEPAELE.find(([d]) => d > oprettet);
  const navn = ([d, n]) => ({ 'First .com': 'the first .com', 'The web goes public': 'the web went public', iPhone: 'the first iPhone' })[n] || n;
  if (!foer) return `Registered before ${navn(efter)}.`;
  return efter ? `Registered after ${navn(foer)} and before ${navn(efter)}.` : `Registered after ${navn(foer)}.`;
}
