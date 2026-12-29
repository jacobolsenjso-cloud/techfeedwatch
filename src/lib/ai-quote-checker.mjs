// Logikken bag /tools/ai-quote-checker (27/12-2026): findes AI-svarets citater og tal i kilden?
// Ren tekstsammenligning - ingen AI, intet netværk. PDF-læsningen ligger i pdf-tekst.mjs. Test: test-ai-quote-checker.mjs.
//
// Et resultat har status 'ordret' (findes), 'naesten' (findes med en forskel, der vises) eller 'nej' (findes ikke).

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const USYNLIG = /[\u00ad\u200b-\u200f\u2060\ufeff]/;
const STREG = /[-\u2010-\u2015\u2212\ufe58\ufe63\uff0d]/;
const CITAT = /["'`´\u2018-\u201f\u2032\u2033\u2039\u203a\u00ab\u00bb\uff02\uff07]/;
const BOGSTAV = /\p{L}|\p{M}/u;
const CIFFER = /\p{Nd}/u;
// Skriftsprog uden mellemrum mellem ord har ingen ordgrænse at tjekke.
const ORDTEGN = /(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])[\p{L}\p{N}]/u;

// ---------- Normalisering ----------

// Fjerner det, der kun er opsætning: mellemrum, linjeskift, typen af citationstegn og streger, og bindestreger mellem
// bogstaver (så "exam-\nple" = "example"). Mellem cifre bliver mellemrum og streg stående - "1 5" er ikke "15".
// n = små bogstaver, N = som skrevet, kort[i] = hvor tegn i står i den oprindelige tekst. n og N er altid lige lange.
export const normaliser = (tekst) => {
  const nd = [], Nd = [], kort = [];
  let sidst = '', rum = false, streg = -1, i = 0;
  const ud = (c, pos) => {
    const lille = c.toLowerCase();
    Nd.push(c); nd.push(lille.length === c.length ? lille : c); sidst = c;
    for (let k = 0; k < c.length; k++) kort.push(pos);
  };
  for (const tegn of tekst) {
    const pos = i; i += tegn.length;
    if (USYNLIG.test(tegn)) continue;
    if (/\s/.test(tegn)) { rum = true; continue; }
    if (STREG.test(tegn)) { if (streg < 0) streg = pos; continue; }
    if (CITAT.test(tegn)) {
      if (streg >= 0) { ud('-', streg); streg = -1; rum = false; ud('"', pos); } else if (sidst !== '"') { ud('"', pos); rum = false; }
      continue;
    }
    for (const c of tegn.normalize('NFKC')) {
      if (/\s/.test(c)) continue;
      const foer = sidst;
      if (streg >= 0) { if (!(BOGSTAV.test(foer) && BOGSTAV.test(c))) ud('-', streg); } else if (rum && CIFFER.test(foer) && CIFFER.test(c)) ud(' ', pos);
      rum = false; streg = -1;
      ud(c, pos);
    }
  }
  return { n: nd.join(''), N: Nd.join(''), kort };
};

// Ord med placering. Orddeling ved linjeskift samles, og 1,234.5 er ét ord.
const ORD = /[\p{L}\p{N}\p{M}]+(?:(?:['\u2019\u00ad]|[-\u2010\u2011](?:[ \t]*\r?\n\s*)?|(?<=\p{Nd})[.,](?=\p{Nd}))[\p{L}\p{N}\p{M}]+)*[%\u2030]?/gu;
export const ordliste = (tekst) => [...tekst.matchAll(ORD)].map((m) => ({ n: normaliser(m[0]).n, fra: m.index, til: m.index + m[0].length }));

// ---------- Kilder ----------

const udgave = (sider) => {
  let tekst = '';
  const start = [];
  for (const s of sider) { start.push(tekst.length); tekst += s + '\n'; }
  return { tekst, start, ...normaliser(tekst), ord: ordliste(tekst) };
};

// Linjer, der går igen øverst eller nederst på siderne (sidehoved, sidetal), bryder et citat, der løber over to sider.
export const udenSidehoved = (sider) => {
  if (sider.length < 3) return sider;
  const form = (l) => l.trim().replace(/\d+/g, '#').toLowerCase();
  const linjer = sider.map((s) => s.split('\n').filter((l) => l.trim()));
  const antal = new Map();
  const kanter = linjer.map((l) => [...new Set([0, 1, l.length - 2, l.length - 1])].filter((i) => i >= 0 && i < l.length));
  linjer.forEach((l, s) => new Set(kanter[s].map((i) => form(l[i]))).forEach((f) => antal.set(f, (antal.get(f) || 0) + 1)));
  const graense = Math.max(3, Math.ceil(sider.length * 0.3));
  return linjer.map((l, s) => l.filter((x, i) => !(kanter[s].includes(i) && antal.get(form(x)) >= graense)).join('\n'));
};

// sider: én streng pr. PDF-side, eller én streng i alt for indsat tekst (så er harSider false, og der vises intet sidetal).
export const lavKilde = (navn, sider, harSider = false) => {
  const s = sider.map((x) => String(x).normalize('NFC'));
  const ren = harSider ? udenSidehoved(s) : s;
  const hel = udgave(s);
  return { navn, harSider, hel, ren: ren.join('\n') === s.join('\n') ? hel : udgave(ren), tal: findTal(hel.tekst, true) };
};

const sted = (kilde, u, fra, til) => {
  let side = 0;
  while (side + 1 < u.start.length && u.start[side + 1] <= fra) side++;
  const glat = (x) => x.replace(/\s+/g, ' ');
  return {
    kilde: kilde.navn, side: kilde.harSider ? side + 1 : null, fra, til,
    foer: glat(u.tekst.slice(Math.max(0, fra - 90), fra)).replace(/^\S*\s/, fra > 90 ? '…' : '$&'),
    fund: glat(u.tekst.slice(fra, til)),
    efter: glat(u.tekst.slice(til, til + 90)).replace(/\s\S*$/, '…'),
  };
};

// ---------- Find citater og tal i svaret ----------

const blank = (m) => ' '.repeat(m.length);

// Fjerner Markdown og det, der ikke er påstande: links, [1]-henvisninger. Resten er teksten, som læseren ser den.
export const rensSvar = (svar) => String(svar).normalize('NFC').replace(/\r\n?/g, '\n')
  .replace(/!?\[([^\]\n]*)\]\([^)\s]*(?:\s+"[^"\n]*")?\)/g, '$1')
  .replace(/\bhttps?:\/\/[^\s<>"”)]+/g, '')
  .replace(/【[^】\n]*】/g, '')
  .replace(/\[\^?\d{1,3}(?:\s*[,–-]\s*\d{1,3})*\]/g, '')
  .replace(/^ {0,3}#{1,6}\s+/gm, '')
  .replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, '$1')
  .replace(/(?<!\w)__(?=\S)([^\n]*?\S)__(?!\w)/g, '$1')
  .replace(/(?<![\w*])\*(?=[^\s*])([^*\n]*[^\s*])\*(?![\w*])/g, '$1')
  .replace(/(?<!\w)_(?=[^\s_])([^_\n]*[^\s_])_(?!\w)/g, '$1')
  .replace(/`+/g, '');

const PAR = [
  /\u201c([^\u201c\u201d]{2,3000}?)\u201d/g, // “ ”
  /\u201e([^\u201c\u201d\u201e]{2,3000}?)[\u201c\u201d]/g, // „ “
  /\u00ab([^\u00ab\u00bb]{2,3000}?)\u00bb/g, // « »
  /\u00bb([^\u00ab\u00bb]{2,3000}?)\u00ab/g, // » «
  /(?<![\p{L}\p{N}"])"(?=\S)([^"]{1,3000}?\S)"(?![\p{L}\p{N}])/gu, // " "
  /(?<![\p{L}\p{N}])\u2018(?=\S)([^\u2018\n]{8,600}?\S)\u2019(?![\p{L}\p{N}])/gu, // ‘ ’
];

export const findCitater = (tekst) => {
  const fund = [];
  const tilfoej = (fra, til, t) => {
    if (/\n\s*\n/.test(t) || !/[\p{L}\p{N}]/u.test(t)) return;
    if (fund.some((f) => fra < f.til && til > f.fra)) return;
    fund.push({ tekst: t.replace(/\s+/g, ' ').trim(), fra, til });
  };
  // Blokcitater i Markdown: linjer, der starter med ">".
  for (const m of tekst.matchAll(/(?:^[ \t]*>.*(?:\n|$))+/gm)) {
    for (const afsnit of m[0].replace(/^[ \t]*>[ \t]?/gm, '').split(/\n\s*\n/)) {
      const t = afsnit.replace(/^\s*[—–-]\s.*$/gm, '').trim().replace(/^["\u201c\u201e\u00ab]([^"\u201c\u201d]*)["\u201d\u201c\u00bb]$/, '$1');
      if (/[\p{L}\p{N}]/u.test(t)) fund.push({ tekst: t.replace(/\s+/g, ' ').trim(), fra: m.index, til: m.index + m[0].length, blok: true });
    }
  }
  for (const re of PAR) for (const m of tekst.matchAll(re)) tilfoej(m.index, m.index + m[0].length, m[1]);
  const set = new Set();
  return fund.sort((a, b) => a.fra - b.fra).filter((f) => { const k = normaliser(f.tekst).N; return !set.has(k) && set.add(k); });
};

const GANGE = { thousand: 1e3, k: 1e3, million: 1e6, mio: 1e6, mn: 1e6, m: 1e6, billion: 1e9, bn: 1e9, b: 1e9, mia: 1e9, trillion: 1e12, tn: 1e12 };
const VALUTA = { $: '$', 'us$': '$', usd: '$', '€': '€', eur: '€', '£': '£', gbp: '£', '¥': '¥', jpy: '¥', dkk: 'kr', kr: 'kr', sek: 'kr', nok: 'kr' };
const TALORD = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const RUM = '[ \\u00a0\\u2009\\u202f]';
const TAL = new RegExp(
  `(?<![\\p{L}\\p{N}_])(?<foer>US\\$|USD|EUR|GBP|JPY|DKK|SEK|NOK|[$€£¥])?${RUM}?`
  + `(?<cifre>(?<![\\p{L}\\p{N}_.,])(?:\\d{1,3}(?:${RUM}\\d{3})+(?!\\d)(?:[.,]\\d+)?|\\d+(?:[.,'\\u2019]\\d+)*))`
  + `(?:-?${RUM}?(?<gange>thousand|million|billion|trillion|mio|mia|mn|bn|tn|[kKmMbB])(?![\\p{L}\\p{N}])\\.?)?`
  + `(?:-?\\s?(?<pct>%|per ?cent(?:age points?)?(?![\\p{L}]))|${RUM}?(?<efter>USD|EUR|GBP|JPY|DKK|SEK|NOK|kr|[$€£¥])(?![\\p{L}\\p{N}]))?`, 'gu');

// "1,234" er 1234, "3,5" er 3,5, og "1.234" er 1,234 på engelsk, men kan være 1234 på dansk (alternativet).
const vaerdier = (raa) => {
  const s = raa.replace(/[\s\u00a0\u2009\u202f'\u2019]/g, '');
  if (/^\d+$/.test(s)) return [Number(s)];
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return /^\d{1,3},\d{3}$/.test(s) ? [Number(s.replace(',', '')), Number(s.replace(',', '.'))] : [Number(s.replace(/,/g, ''))];
  if (/^\d{1,3}\.\d{3}$/.test(s)) return [Number(s), Number(s.replace('.', ''))];
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return [Number(s.replace(/\./g, '').replace(',', '.'))];
  if (/^\d+[.,]\d+$/.test(s)) return [Number(s.replace(',', '.'))];
  return []; // version 3.1.2, IP-adresser og lignende: sammenlignes som tekst
};

// Læser kun mellemrummene lige foran. Før blev hele linjen læst for hvert tal, og en lang tekst uden linjeskift hang (29/12-2026).
const foerstPaaLinjen = (t, i) => { while (i > 0 && t[i - 1] !== '\n' && /\s/.test(t[i - 1])) i--; return i === 0 || t[i - 1] === '\n'; };
export function findTal(tekst, erKilde = false) {
  const ud = [];
  for (const m of tekst.matchAll(TAL)) {
    const g = m.groups;
    let fra = m.index + m[0].search(/\S/);
    const cifferPos = m.index + m[0].indexOf(g.cifre, g.foer ? g.foer.length : 0);
    let gange = g.gange, valuta = g.foer || g.efter;
    // "5 m" og "5 b" kan være meter eller et punkt b - kun "5M", "5m" og "5bn" regnes om, og ikke uden valuta for små bogstaver.
    if (gange && /^[mbk]$/i.test(gange) && (!new RegExp(`\\d${gange}`).test(m[0]) || (/^[mb]$/.test(gange) && !valuta))) gange = undefined;
    const til = !gange && g.gange ? cifferPos + g.cifre.length : m.index + m[0].trimEnd().length;
    const foer = tekst.slice(Math.max(0, fra - 14), fra);
    const minus = /(?:^|[\s(\[:])[-\u2212\u2013]$/.test(foer) && !/\d[ \t]?[\u2013-]$/.test(foer) && !/\n[-\u2013]$|^[-\u2013]$/.test(foer);
    // Direkte efter et bogstav og en bindestreg er cifrene en del af et navn: GPT-4, COVID-19.
    if (/\p{L}[-\u2010\u2011]$/u.test(foer) && !valuta) continue;
    if (!erKilde) {
      if (/^\d{1,2}$/.test(g.cifre) && /^[.)]\s/.test(tekst.slice(til, til + 2)) && foerstPaaLinjen(tekst, fra)) continue; // "1. " i en liste
      if (/(?:^|[\s(\[])(?:p|pp|pg|page|pages|side|s)\.?\s*(?:\d+\s?[\u2013-]\s?)?$/i.test(foer)) continue; // sidehenvisning
    }
    if (minus) fra--; // stregen står lige foran
    const alle = vaerdier(g.cifre);
    const faktor = gange ? GANGE[gange.toLowerCase()] : 1;
    const dec = (g.cifre.match(/[.,](\d+)$/) || [, ''])[1];
    const t = {
      raa: tekst.slice(fra, til).replace(/\s+/g, ' '), fra, til,
      v: alle.map((x) => x * faktor * (minus ? -1 : 1)), faktor, trin: faktor * 10 ** -(alle.length && !Number.isInteger(alle[0]) ? dec.length : 0),
      pct: !!g.pct, valuta: valuta ? VALUTA[valuta.toLowerCase()] : '', tekst: g.cifre,
    };
    ud.push(t);
    // "12 345" i en kilde kan være ét tal eller to kolonner i en tabel - begge dele må findes.
    if (erKilde && /^\d+(?:[ \u00a0\u2009\u202f]\d+)+$/.test(g.cifre)) {
      for (const d of g.cifre.matchAll(/\d+/g)) ud.push({ raa: d[0], fra: cifferPos + d.index, til: cifferPos + d.index + d[0].length, v: [Number(d[0])], faktor: 1, trin: 1, pct: false, valuta: '', tekst: d[0] });
    }
  }
  // "10-20%" og "$2-3 million": enheden gælder begge tal.
  for (let i = 0; i + 1 < ud.length; i++) {
    const a = ud[i], b = ud[i + 1];
    if (!/^\s?(?:[-\u2013\u2014]|to|til)\s?$/.test(tekst.slice(a.til, b.fra)) || a.pct || a.faktor > 1) continue;
    if (b.pct) a.pct = true;
    if (b.faktor > 1) { a.v = a.v.map((x) => x * b.faktor); a.trin *= b.faktor; a.faktor = b.faktor; }
    if (a.valuta && !b.valuta) b.valuta = a.valuta;
  }
  return ud;
}

// ---------- Sammenligning ----------

const SMAAORD = new Set('the a an of in on to and or for by with from at as is was are were be been it its that this than about over under more less per which who has have had not no but into their they we our you your i'.split(' '));
const NEGATION = /^(?:not|no|never|none|without|cannot|nor|ikke|ingen|aldrig|uden|\p{L}+n"t)$/u;

const trim = (p) => {
  let a = 0, b = p.n.length;
  while (a < b && /[.,;:!?"()\[\]…]/.test(p.n[a])) a++;
  if (p.n[a] === '-' && !CIFFER.test(p.n[a + 1] || '')) a++;
  while (b > a && /[.,;:!?"()\[\]…-]/.test(p.n[b - 1])) b--;
  return { n: p.n.slice(a, b), N: p.N.slice(a, b) };
};

const findAlle = (u, p) => {
  const ud = [];
  for (let i = u.n.indexOf(p.n); i >= 0 && ud.length < 200; i = u.n.indexOf(p.n, i + 1)) {
    const j = i + p.n.length - 1;
    const fra = u.kort[i], sidste = u.kort[j];
    const til = sidste + String.fromCodePoint(u.tekst.codePointAt(sidste)).length;
    const efter = u.tekst.slice(til, til + 3), foer = u.tekst.slice(Math.max(0, fra - 2), fra);
    if (ORDTEGN.test(p.n[0]) && ORDTEGN.test(foer.slice(-1))) continue;
    if (ORDTEGN.test(p.n.slice(-1)) && ORDTEGN.test(efter[0] || '')) continue;
    // Et tal må ikke være skåret over: "4" er ikke ordret, når kilden skriver "4.2" eller "4%".
    if (CIFFER.test(p.n.slice(-1)) && /^(?:[.,]\d|\s?%)/.test(efter)) continue;
    if (CIFFER.test(p.n[0]) && /\d[.,]$/.test(foer)) continue;
    ud.push({ fra, til, sammeStore: u.N.slice(i + 1, j + 1) === p.N.slice(1) });
  }
  return ud.sort((a, b) => b.sammeStore - a.sammeStore || a.fra - b.fra);
};

// Sellers' algoritme på ord: det sted i kilden, der kræver færrest ændrede, manglende eller ekstra ord.
const bedsteSted = (q, ord) => {
  const m = q.length;
  let d = new Int32Array(m + 1), s = new Int32Array(m + 1), nd = new Int32Array(m + 1), ns = new Int32Array(m + 1);
  for (let i = 0; i <= m; i++) d[i] = i;
  let bedst = { afstand: Infinity, fra: 0, til: 0 };
  for (let j = 0; j < ord.length; j++) {
    nd[0] = 0; ns[0] = j + 1;
    const w = ord[j].n;
    for (let i = 1; i <= m; i++) {
      let v = d[i - 1] + (q[i - 1].n === w ? 0 : 1), st = i === 1 ? j : s[i - 1];
      if (nd[i - 1] + 1 < v) { v = nd[i - 1] + 1; st = ns[i - 1]; }
      if (d[i] + 1 < v) { v = d[i] + 1; st = s[i]; }
      nd[i] = v; ns[i] = st;
    }
    if (nd[m] < bedst.afstand) bedst = { afstand: nd[m], fra: ns[m], til: j };
    [d, nd] = [nd, d]; [s, ns] = [ns, s];
  }
  return bedst;
};

// Ord for ord: 'lig' står begge steder, 'svar' kun i svaret, 'kilde' kun i kilden.
export const forskel = (svar, kilde) => {
  const a = svar.split(/\s+/).filter(Boolean), b = kilde.split(/\s+/).filter(Boolean);
  // Et stort begyndelsesbogstav i citatets første ord er ikke en forskel.
  const noegle = (x, i) => { const { n, N } = normaliser(x); return i ? N : n.slice(0, 1) + N.slice(1); };
  const A = a.map(noegle), B = b.map(noegle);
  const L = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ud = [];
  const med = (type, t) => { const x = ud[ud.length - 1]; if (x && x.type === type) x.tekst += ' ' + t; else ud.push({ type, tekst: t }); };
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && A[i] === B[j]) { med('lig', b[j]); i++; j++; } else if (i < a.length && (j >= b.length || L[i + 1][j] >= L[i][j + 1])) med('svar', a[i++]);
    else med('kilde', b[j++]);
  }
  return ud;
};

const tjekDel = (del, kilder) => {
  const p = trim(normaliser(del));
  if (!p.n) return null;
  let store = null;
  for (const k of kilder) {
    for (const u of new Set([k.hel, k.ren])) {
      const alle = findAlle(u, p);
      if (!alle.length) continue;
      if (alle[0].sammeStore) return { status: 'ordret', alle, k, u, sted: sted(k, u, alle[0].fra, alle[0].til) };
      store ||= { status: 'naesten', note: 'Only capital letters differ.', sted: sted(k, u, alle[0].fra, alle[0].til) };
    }
  }
  if (store) return { ...store, forskel: forskel(del, store.sted.fund) };
  const q = ordliste(del);
  if (q.length < 4) return { status: 'nej' };
  let bedst = null;
  for (const k of kilder) {
    const b = bedsteSted(q, k.ren.ord);
    if (!bedst || b.afstand < bedst.b.afstand) bedst = { b, k };
  }
  if (!bedst || bedst.b.afstand > Math.max(1, Math.floor(q.length * 0.35))) return { status: 'nej' };
  const u = bedst.k.ren, o = u.ord;
  const s = sted(bedst.k, u, o[bedst.b.fra].fra, o[bedst.b.til].til);
  const kildeOrd = o.slice(bedst.b.fra, bedst.b.til + 1).map((x) => x.n);
  const svarOrd = q.map((x) => x.n);
  const kun = (x, y) => { const rest = [...y]; return x.filter((w) => { const i = rest.indexOf(w); if (i < 0) return true; rest.splice(i, 1); return false; }); };
  const skift = [...kun(svarOrd, kildeOrd), ...kun(kildeOrd, svarOrd)];
  const note = !bedst.b.afstand ? 'The words match; only punctuation differs.'
    : skift.some((w) => /\d/.test(w)) ? 'Careful: a number is different.'
      : skift.some((w) => NEGATION.test(w)) ? 'Careful: a word like "not" is different, which can turn the meaning around.' : '';
  return { status: 'naesten', note, sted: s, forskel: forskel(del.replace(/^[\s"'“”‘’.,;:]+|[\s"'“”‘’.,;:]+$/g, ''), s.fund) };
};

export const tjekCitat = (citat, kilder) => {
  // "[T]he" er et tilpasset forbogstav; "[...]", "…" og "[the company]" betyder, at der er klippet i citatet.
  const dele = citat.replace(/\[(\p{L})\]/gu, '$1').split(/\s*(?:\[[^\]]*\]|\(\s*(?:\.\s*){3}\)|\(…\)|…|\.(?:\s?\.){2,})\s*/).filter((d) => /[\p{L}\p{N}]/u.test(d));
  const r = dele.map((d) => tjekDel(d, kilder));
  if (r.length <= 1) return r[0] || { status: 'nej' };
  const status = r.some((x) => x.status === 'nej') ? 'nej' : r.some((x) => x.status === 'naesten') ? 'naesten' : 'ordret';
  if (status !== 'ordret') {
    const antal = r.filter((x) => x.status === 'nej').length;
    return { status, note: antal ? `The quote has ${r.length} parts, and ${antal} of them ${antal === 1 ? 'is' : 'are'} not in the source.` : 'The quote is shortened, and not every part matches word for word.', dele: r.map((x, i) => ({ ...x, tekst: dele[i] })) };
  }
  // Alle dele findes. Står de også i samme kilde, i rækkefølge og tæt på hinanden?
  let bedst = null;
  for (const k of kilder) for (const u of new Set([k.hel, k.ren])) {
    const alle = dele.map((d) => findAlle(u, trim(normaliser(d))).sort((a, b) => a.fra - b.fra));
    for (const f of alle[0]) {
      let til = f.til, afstand = 0;
      const ok = alle.slice(1).every((l) => { const n = l.find((x) => x.fra >= til); if (!n) return false; afstand = Math.max(afstand, n.fra - til); til = n.til; return true; });
      if (ok && (!bedst || afstand < bedst.afstand)) bedst = { afstand, sted: sted(k, u, f.fra, til) };
    }
  }
  const medDele = { dele: r.map((x, i) => ({ status: x.status, sted: x.sted, tekst: dele[i] })) };
  if (!bedst) return { status: 'naesten', note: 'Every part is in the source, but not in this order.', ...medDele };
  if (bedst.afstand > 1000) return { status: 'naesten', note: 'Every part is in the source, but far from each other. Check that they belong together.', ...medDele };
  return { status: 'ordret', note: 'The quote is shortened. Check that what was left out does not change the meaning.', sted: bedst.sted };
};

const lig = (a, b) => Math.abs(a - b) <= Math.abs(a) * 1e-9;
const naboer = (tekst, fra, til) => new Set([...ordliste(tekst.slice(Math.max(0, fra - 110), fra)), ...ordliste(tekst.slice(til, til + 110))].map((o) => o.n).filter((w) => w.length > 2 && !SMAAORD.has(w) && !/\d/.test(w)));

export const tjekTal = (t, svar, kilder) => {
  const mine = naboer(svar, t.fra, t.til);
  let bedst = null, antal = 0;
  const proev = (rang, k, x, note) => {
    if (rang === 0) antal++;
    if (bedst && rang > bedst.rang) return;
    const faelles = [...naboer(k.hel.tekst, x.fra, x.til)].filter((w) => mine.has(w)).length;
    if (!bedst || rang < bedst.rang || faelles > bedst.faelles) bedst = { rang, k, x, note, faelles };
  };
  for (const k of kilder) {
    for (const x of k.tal) {
      if (!t.v.length || !x.v.length) { if (t.tekst === x.tekst) proev(0, k, x, ''); continue; }
      const enhed = t.pct === x.pct && t.valuta === x.valuta;
      if (lig(t.v[0], x.v[0])) proev(enhed ? 0 : 1, k, x, enhed ? '' : `Same number, but the source writes ${x.raa}.`);
      else if (lig(t.v[0], -x.v[0])) proev(1, k, x, `The source writes ${x.raa}: plus and minus are swapped.`);
      else if (t.pct === x.pct && t.v.some((a) => x.v.some((b) => lig(a, b)))) proev(2, k, x, `The source writes ${x.raa}. That can be the same number in another format.`);
      else if (t.pct === x.pct && t.valuta === x.valuta && x.trin < t.trin && Math.abs(t.v[0] - x.v[0]) <= t.trin / 2 * (1 + 1e-9)) proev(3, k, x, `The source writes ${x.raa}, so this one looks rounded.`);
    }
    if (t.v.length && Number.isInteger(t.v[0]) && TALORD[t.v[0] - 2] && !t.pct && !t.valuta && !(bedst && bedst.rang < 2)) {
      for (const o of k.hel.ord) if (o.n === TALORD[t.v[0] - 2]) proev(2, k, { ...o, raa: o.n }, `The source writes it as a word: ${o.n}.`);
    }
  }
  if (!bedst) return { status: 'nej', antal: 0 };
  const s = sted(bedst.k, bedst.k.hel, bedst.x.fra, bedst.x.til);
  if (bedst.rang) return { status: 'naesten', note: bedst.note, sted: s, antal };
  return { status: 'ordret', sted: s, antal, note: bedst.faelles ? '' : 'The number is there, but the words around it are different. Check that it is about the same thing.' };
};

const setning = (tekst, fra, til) => {
  const a = Math.max(tekst.lastIndexOf('\n', fra - 1) + 1, fra - 70), b = tekst.indexOf('\n', til);
  const slut = Math.min(b < 0 ? tekst.length : b, til + 70);
  return { foer: (a > 0 && tekst[a - 1] !== '\n' ? '…' : '') + tekst.slice(a, fra), efter: tekst.slice(til, slut) + (slut < (b < 0 ? tekst.length : b) ? '…' : '') };
};

// Hele tjekket. pause() kaldes mellem punkterne, så siden ikke fryser ved lange dokumenter.
export const tjek = async (svarRaa, kilder, pause = async () => {}) => {
  const svar = rensSvar(svarRaa);
  const punkter = [];
  const ordrette = [];
  for (const c of findCitater(svar)) {
    const r = tjekCitat(c.tekst, kilder);
    if (r.status === 'ordret') ordrette.push(c);
    punkter.push({ type: 'citat', tekst: c.tekst, pos: c.fra, ...r });
    await pause();
  }
  // Tal i et ordret citat er allerede tjekket sammen med citatet.
  const set = new Set();
  for (const t of findTal(svar)) {
    if (ordrette.some((c) => t.fra >= c.fra && t.til <= c.til)) continue;
    const noegle = `${t.v[0] ?? t.tekst}|${t.pct}|${t.valuta}`;
    if (set.has(noegle)) continue;
    set.add(noegle);
    punkter.push({ type: 'tal', tekst: t.raa, pos: t.fra, linje: setning(svar, t.fra, t.til), ...tjekTal(t, svar, kilder) });
    if (set.size % 20 === 0) await pause();
  }
  const tael = (s) => punkter.filter((p) => p.status === s).length;
  return { punkter, ordret: tael('ordret'), naesten: tael('naesten'), nej: tael('nej') };
};
