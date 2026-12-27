// Logikken bag /tools/ai-search-clicks (27/12-2026). Kører i browseren og i node (test-gsc-ai.mjs).
// Sammenligner to eksporter fra Search Console: den almindelige rapport og rapporten om AI-funktioner
// (AI Overviews + AI Mode). To ting styrer regnestykkerne:
//  - Den almindelige rapport TÆLLER AI-klik med. Tallene må aldrig lægges sammen; AI er en andel af helheden.
//  - AI-rapporten har ingen placering og ingen søgninger. Før december 2026 havde den heller ingen klik.
// Kolonnerne findes derfor på navn (engelsk/dansk) og ellers på plads.
import { parseCsv, laesZip, heltal, decimal } from './gsc-csv.mjs';

const find = (hoved, re) => hoved.findIndex((h, i) => i > 0 && re.test(h.trim()));

export function tolkTabel(raekker) {
  if (raekker.length < 1) return null;
  const [hoved, ...krop] = raekker;
  let kCtr = find(hoved, /\bctr\b|click.?through|click rate|klikrate|klikfrekvens/i);
  let kKlik = hoved.findIndex((h, i) => i > 0 && i !== kCtr && /click|klik/i.test(h));
  let kVis = find(hoved, /impression|eksponering|visning/i);
  let kPos = find(hoved, /position|placering/i);
  if (kVis < 0) { // ukendt sprog: Googles faste rækkefølge
    if (hoved.length >= 4) { kKlik = 1; kVis = 2; kCtr = 3; kPos = hoved.length >= 5 ? 4 : -1; }
    else return null;
  }
  const data = krop.filter((r) => r[0] && r[0].trim() && r.length > kVis).map((r) => ({
    noegle: r[0].trim(),
    klik: kKlik < 0 ? null : heltal(r[kKlik]),
    visninger: heltal(r[kVis]),
    placering: kPos < 0 ? null : decimal(r[kPos]),
  }));
  const proeve = data.slice(0, 20).map((d) => d.noegle);
  let type = 'other';
  if (proeve.length && proeve.every((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))) type = 'dates';
  else if (proeve.length && proeve.every((k) => /^https?:\/\//i.test(k))) type = 'pages';
  else if (/quer|foresp|søg/i.test(hoved[0])) type = 'queries';
  return { type, data, harPlacering: kPos >= 0, harKlik: kKlik >= 0 };
}

const samlet = (tabel) => {
  const klik = tabel.harKlik ? tabel.data.reduce((s, d) => s + d.klik, 0) : null;
  const visninger = tabel.data.reduce((s, d) => s + d.visninger, 0);
  return { klik, visninger, ctr: klik === null || !visninger ? null : klik / visninger };
};

// Bing Webmaster Tools skriver "Avg. CTR" / "Avg. Position" og datoer som 12/25/2026 12:00:00 AM. Google gør ingen af delene.
const erBing = ([hoved = [], foerste = []]) => hoved.some((h) => /^avg\.? (ctr|position)$/i.test(h.trim()))
  || /^\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}:\d{2} [AP]M$/i.test((foerste[0] || '').trim());

// tekster: CSV-filernes indhold (én, hvis det var en løs CSV - flere fra en ZIP). slags: 'all' eller 'ai'.
export function tolkEksport(tekster, slags) {
  const raa = tekster.map((t) => parseCsv(t));
  if (raa.some(erBing)) return { fejl: 'This file looks like it comes from Bing Webmaster Tools. This tool compares two reports from Google: open Google Search Console and choose Export → Download CSV there.' };
  const tabeller = raa.map(tolkTabel).filter((t) => t && t.data.length);
  const sider = tabeller.find((t) => t.type === 'pages') || null;
  const datoer = tabeller.find((t) => t.type === 'dates') || null;
  if (!sider && !datoer) return { fejl: 'No pages or dates found in this file. Upload the ZIP from Search Console as it is, or just Pages.csv.' };
  const placering = [sider, datoer].some((t) => t?.harPlacering);
  if (slags === 'ai' && placering) return { fejl: 'This looks like the ordinary Search results export: it has a Position column, and the generative AI report has none. Put it in the other box.' };
  if (slags === 'all' && !placering) return { fejl: 'This file has no Position column, so it looks like the generative AI export. Put it in the other box.' };
  return { sider, datoer, fejl: null };
}

export async function laesEksport(fil, slags) {
  const buf = await fil.arrayBuffer();
  const b = new Uint8Array(buf.slice(0, 2));
  const tekster = b[0] === 0x50 && b[1] === 0x4b ? Object.values(await laesZip(buf)) : [new TextDecoder('utf-8').decode(buf)];
  // En Excel-fil er også en ZIP indeni, bare uden CSV-filer.
  if (!tekster.length) return { fejl: 'There are no CSV files in this file. If it is an Excel file, go back to Search Console and choose Export → Download CSV instead.' };
  return tolkEksport(tekster, slags);
}

// Sandsynligheden for højst k klik, når der ventes m (Poisson). Lille tal = for få klik til at være tilfældigt.
export function chanceForHoejst(k, m) {
  let led = Math.exp(-m), sum = led;
  for (let i = 1; i <= k; i++) { led *= m / i; sum += led; }
  return Math.min(1, sum);
}

const periode = (t) => { const d = t.data.map((x) => x.noegle).sort(); return `${d[0]} to ${d[d.length - 1]}`; };

export function sammenlign(alle, ai, { minVisninger = 50 } = {}) {
  const advarsler = [];
  // Totaler: begge fra datoer, ellers begge fra sider. En blanding ville sammenligne to forskellige tællemåder.
  const paaDatoer = !!(alle.datoer && ai.datoer);
  if (!paaDatoer && !(alle.sider && ai.sider)) return { fejl: 'The two files have no table in common. Upload both ZIP files as they are, or Pages.csv from both reports.' };
  const basis = paaDatoer ? 'dates' : 'pages';
  const total = samlet(paaDatoer ? alle.datoer : alle.sider);
  const aiTotal = samlet(paaDatoer ? ai.datoer : ai.sider);
  if (paaDatoer && periode(alle.datoer) !== periode(ai.datoer)) {
    advarsler.push(`The two files cover different dates (${periode(alle.datoer)} and ${periode(ai.datoer)}), so the shares are not reliable. Export both with the same date range.`);
  }
  if (aiTotal.klik === null) advarsler.push('The AI file has no Clicks column, so only impressions can be compared. Google added clicks to this report in December 2026 - export it again.');
  else if (aiTotal.klik > total.klik) advarsler.push('The AI file has more clicks than the whole site, which cannot be right. Check that both files are from the same site and the same dates.');
  if ([alle, ai].some((x) => (x.sider?.data.length || 0) >= 1000)) advarsler.push('Search Console exports at most 1,000 rows per table. Pages below that cut are missing from the lists.');
  if (!ai.sider) advarsler.push('The AI file has no pages in it, so the page lists are left out.');

  const alm = new Map((alle.sider?.data || []).map((d) => [d.noegle, d]));
  const sider = (ai.sider?.data || []).map((d) => {
    const a = alm.get(d.noegle);
    return {
      side: d.noegle, aiVisninger: d.visninger, aiKlik: d.klik,
      aiCtr: d.klik === null || !d.visninger ? null : d.klik / d.visninger,
      alleKlik: a ? a.klik : null,
      andel: a && a.klik > 0 && d.klik !== null && d.klik <= a.klik ? d.klik / a.klik : null,
    };
  }).sort((x, y) => (y.aiKlik ?? 0) - (x.aiKlik ?? 0) || y.aiVisninger - x.aiVisninger);

  // Side-gennemsnittet: listen måles mod sidernes egen klikrate, ikke mod totalen (som tælles pr. site).
  const sideSum = ai.sider ? samlet(ai.sider) : null;
  const ikkeKlikket = sideSum?.ctr
    ? sider.filter((s) => s.aiVisninger >= minVisninger && s.aiCtr < sideSum.ctr / 2 && chanceForHoejst(s.aiKlik, s.aiVisninger * sideSum.ctr) < 0.05)
      .map((s) => ({ ...s, manglende: Math.round(s.aiVisninger * (sideSum.ctr - s.aiCtr)) }))
      .sort((a, b) => b.manglende - a.manglende || b.aiVisninger - a.aiVisninger)
    : [];
  const iAi = new Set(sider.map((s) => s.side));
  const ikkeIAi = ai.sider && alle.sider
    ? alle.sider.data.filter((d) => d.visninger >= minVisninger && !iAi.has(d.noegle)).sort((a, b) => b.visninger - a.visninger)
    : [];

  // Én stor side kan alene flytte klikraten. Vis det, i stedet for at lade gennemsnittet stå uforklaret.
  let storSide = null;
  if (sideSum?.ctr && sider.length > 1) {
    const s = sider.reduce((m, x) => (x.aiVisninger > m.aiVisninger ? x : m));
    const andel = s.aiVisninger / sideSum.visninger, rest = sideSum.visninger - s.aiVisninger;
    if (andel >= 0.3 && rest > 0) storSide = { side: s.side, andel, ctrMed: sideSum.ctr, ctrUden: (sideSum.klik - s.aiKlik) / rest };
  }
  const kanDeles = aiTotal.klik !== null && total.klik > 0 && aiTotal.klik <= total.klik;
  return {
    fejl: null, basis, total, ai: aiTotal, advarsler, sider, ikkeKlikket, ikkeIAi, storSide,
    andelKlik: kanDeles ? aiTotal.klik / total.klik : null,
    andelVisninger: total.visninger > 0 && aiTotal.visninger <= total.visninger ? aiTotal.visninger / total.visninger : null,
    faaKlik: aiTotal.klik !== null && aiTotal.klik < 30,
  };
}
