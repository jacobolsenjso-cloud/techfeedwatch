// Motoren til Keyword Idea Generator (27/12-2026). Rene funktioner: kører i browseren og i node (test-sogeideer.mjs).
// {s} = søgeordet, {is}/{does} = is/are og does/do efter ental eller flertal, {aar} = indeværende år.
const T = (tekst, gruppe, hensigt, typer) => ({ tekst, gruppe, hensigt, typer });
const VARE = ['product', 'software'];
const KOEB = ['product', 'software', 'service'];

const SKABELONER = [
  // Spørgsmål
  T('what {is} {s}', 'Questions', 'Learn'), T('how {does} {s} work', 'Questions', 'Learn'), T('why {is} {s} important', 'Questions', 'Learn', ['topic']),
  T('how to learn {s}', 'Questions', 'Learn', ['topic', 'software']), T('how to get started with {s}', 'Questions', 'Learn', ['topic', 'software']),
  T('how long does it take to learn {s}', 'Questions', 'Learn', ['topic', 'software']), T('{is} {s} safe', 'Questions', 'Learn'),
  T('who uses {s}', 'Questions', 'Learn', ['topic', 'software']), T('how to use {s}', 'Questions', 'Learn', ['product', 'software', 'topic']),
  T('how to choose {s}', 'Questions', 'Compare', KOEB), T('{is} {s} worth it', 'Questions', 'Compare', KOEB),
  T('how much {does} {s} cost', 'Questions', 'Buy', KOEB), T('where to buy {s}', 'Questions', 'Buy', ['product']),
  T('how long {does} {s} last', 'Questions', 'Compare', ['product']), T('how to find {s}', 'Questions', 'Buy', ['service']),
  T('when do you need {s}', 'Questions', 'Learn', ['service', 'product']), T('{is} {s} free', 'Questions', 'Buy', ['software']),
  // Sammenligning
  T('best {s}', 'Compare and choose', 'Compare', KOEB), T('best {s} {aar}', 'Compare and choose', 'Compare', KOEB), T('{s} reviews', 'Compare and choose', 'Compare', KOEB),
  T('{s} comparison', 'Compare and choose', 'Compare', KOEB), T('{s} alternatives', 'Compare and choose', 'Compare', VARE), T('{s} pros and cons', 'Compare and choose', 'Compare'),
  T('types of {s}', 'Compare and choose', 'Learn', ['product', 'service', 'topic']), T('best {s} for beginners', 'Compare and choose', 'Compare', VARE),
  T('best {s} for small business', 'Compare and choose', 'Compare', ['software', 'service']), T('open source {s}', 'Compare and choose', 'Compare', ['software']),
  // Køb
  T('{s} price', 'Price and buying', 'Buy', ['product']), T('{s} pricing', 'Price and buying', 'Buy', ['software', 'service']), T('cheap {s}', 'Price and buying', 'Buy', ['product', 'service']),
  T('affordable {s}', 'Price and buying', 'Buy', ['product', 'service']), T('{s} deals', 'Price and buying', 'Buy', ['product']), T('used {s}', 'Price and buying', 'Buy', ['product']),
  T('free {s}', 'Price and buying', 'Buy', ['software']), T('{s} free trial', 'Price and buying', 'Buy', ['software']), T('{s} download', 'Price and buying', 'Buy', ['software']),
  T('{s} near me', 'Price and buying', 'Buy', ['service', 'product']), T('{s} cost', 'Price and buying', 'Buy', ['service', 'product']), T('{s} quote', 'Price and buying', 'Buy', ['service']),
  // Læring
  T('{s} explained', 'Guides and learning', 'Learn'), T('{s} for beginners', 'Guides and learning', 'Learn', ['topic', 'software', 'product']), T('{s} guide', 'Guides and learning', 'Learn'),
  T('{s} tutorial', 'Guides and learning', 'Learn', ['topic', 'software']), T('{s} examples', 'Guides and learning', 'Learn', ['topic']), T('{s} tips', 'Guides and learning', 'Learn'),
  T('{s} checklist', 'Guides and learning', 'Learn', ['topic', 'service', 'software']), T('{s} definition', 'Guides and learning', 'Learn', ['topic']), T('{s} course', 'Guides and learning', 'Learn', ['topic']),
  T('{s} mistakes to avoid', 'Guides and learning', 'Learn', ['topic', 'service']), T('history of {s}', 'Guides and learning', 'Learn', ['topic']), T('future of {s}', 'Guides and learning', 'Learn', ['topic']),
  T('{s} benefits', 'Guides and learning', 'Learn'), T('{s} statistics', 'Guides and learning', 'Learn', ['topic']), T('{s} setup', 'Guides and learning', 'Learn', VARE),
  // Problemer
  T('{s} not working', 'Problems and fixes', 'Fix', VARE), T('{s} problems', 'Problems and fixes', 'Fix'), T('how to fix {s}', 'Problems and fixes', 'Fix', VARE),
  T('how to clean {s}', 'Problems and fixes', 'Fix', ['product']), T('how to reset {s}', 'Problems and fixes', 'Fix', ['software']), T('how to cancel {s}', 'Problems and fixes', 'Fix', ['software', 'service']),
  T('{s} risks', 'Problems and fixes', 'Fix', ['topic', 'service']), T('{s} complaints', 'Problems and fixes', 'Fix', ['service']), T('common {s} mistakes', 'Problems and fixes', 'Fix', ['topic']),
];
const MAALGRUPPE = [
  T('{s} for {m}', 'Your audience', 'Learn'), T('best {s} for {m}', 'Your audience', 'Compare', KOEB), T('how to use {s} for {m}', 'Your audience', 'Learn', ['software', 'topic']),
  T('{s} tips for {m}', 'Your audience', 'Learn', ['topic']), T('cheap {s} for {m}', 'Your audience', 'Buy', ['product', 'service']), T('free {s} for {m}', 'Your audience', 'Buy', ['software']),
];
const KONKURRENT = [
  T('{s} vs {k}', 'Your alternatives', 'Compare'), T('{k} vs {s}', 'Your alternatives', 'Compare'), T('difference between {s} and {k}', 'Your alternatives', 'Compare'),
  T('{is} {s} better than {k}', 'Your alternatives', 'Compare'), T('{s} or {k}', 'Your alternatives', 'Compare'), T('switch from {k} to {s}', 'Your alternatives', 'Compare', KOEB),
];
export const TYPER = ['topic', 'product', 'software', 'service'];
export const MAX_SOEGEORD = 10;

const rens = (v) => String(v ?? '').toLowerCase().replace(/[\u0000-\u001f"<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
export const opdel = (v, max = MAX_SOEGEORD) => [...new Set(String(v ?? '').split(/[\n,;]+/).map(rens).filter(Boolean))].slice(0, max);

// Flertal gættes ud fra det sidste ord: "solar panels" ja, "analysis", "analytics", "business", "ios" nej.
const ENTAL_PAA_S = new Set(['news', 'aws', 'dns', 'kubernetes', 'gas', 'windows', 'always', 'canvas', 'postgres', 'redis', 'https', 'sales', 'saas']);
export function erFlertal(s) {
  const ord = rens(s).split(' ').pop();
  return ord.length > 3 && /[^suia]s$/.test(ord) && !/ics$/.test(ord) && !ENTAL_PAA_S.has(ord);
}

export function ideer({ soegeord, type = 'topic', tal = 'auto', maalgrupper = '', konkurrenter = '', aar = new Date().getFullYear() }) {
  const ud = new Map();
  const tilfoej = (skabeloner, s, ekstra = {}) => {
    const flertal = tal === 'auto' ? erFlertal(s) : tal === 'plural';
    const ord = { s, is: flertal ? 'are' : 'is', does: flertal ? 'do' : 'does', aar: String(aar), ...ekstra };
    for (const x of skabeloner) {
      if (x.typer && !x.typer.includes(type)) continue;
      const tekst = x.tekst.replace(/\{(\w+)\}/g, (_, n) => ord[n]);
      // "best best laptops" og "free free software": spring over, når søgeordet selv har ordet.
      if (/\b(\w+) \1\b/.test(tekst) && !/\b(\w+) \1\b/.test(s)) continue;
      if (!ud.has(tekst)) ud.set(tekst, { tekst, gruppe: x.gruppe, hensigt: x.hensigt, soegeord: s, antalOrd: tekst.split(' ').length });
    }
  };
  for (const s of opdel(soegeord)) {
    for (const m of opdel(maalgrupper, 5)) tilfoej(MAALGRUPPE, s, { m });
    for (const k of opdel(konkurrenter, 5)) if (k !== s) tilfoej(KONKURRENT, s, { k });
    tilfoej(SKABELONER, s);
  }
  return [...ud.values()];
}

// Kun idéer med alle ord i "med" og ingen af ordene i "uden".
export function filtrer(liste, { med = '', uden = '', hensigt = '' } = {}) {
  const m = rens(med).split(/[ ,]+/).filter(Boolean); const u = rens(uden).split(/[ ,]+/).filter(Boolean);
  return liste.filter((x) => (!hensigt || x.hensigt === hensigt) && m.every((o) => x.tekst.includes(o)) && !u.some((o) => x.tekst.split(' ').includes(o)));
}

// Tekst, der starter med = + - @, får en apostrof, så et regneark ikke læser den som en formel.
const felt = (v) => { const s = /^[=+\-@]/.test(String(v)) ? `'${v}` : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const tilCsv = (liste) => [['Keyword', 'Group', 'Intent', 'Words', 'Seed'], ...liste.map((x) => [x.tekst, x.gruppe, x.hensigt, x.antalOrd, x.soegeord])].map((r) => r.map(felt).join(',')).join('\r\n');
