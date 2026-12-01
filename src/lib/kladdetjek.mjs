// Gratis sluttjek af den færdige kladde (30/11-2026, Jacobs "Ja, ret dem"). Rene funktioner: intet net, ingen Gemini, ingen
// npm-pakker (filen bruges af kladder.mjs, som tomgangsalarmen indlæser uden npm ci).
//
// Hvorfor: de fire første kladder med kontrollanten (30/11) havde fejl, som kontrollantens egne rettelser lavede: løse "[",
// link-kode i faktaboksen, samme tal med to værdier, en rettelse der vendte meningen, og et slettet svar øverst.
// Det sikre rettes her; resten vises som advarsler på /godkend - teksten ændres ikke.
import { laesFelter, medFelter } from './artikelfelter.mjs';

export const udenLink = (t) => String(t || '').replace(/\[([^\]]*)\]\((?:[^()\s]|\([^()]*\))*\)/g, '$1');
const KILDER = /\n## Sources\s*\n/;
const ordAf = (t) => String(t || '').toLowerCase().replace(/can't|cannot/g, 'can not').replace(/n't\b/g, ' not').match(/[a-z0-9$%.]+/g)?.map((w) => w.replace(/\.+$/, '')).filter(Boolean) || [];
const NEG = new Set(['not', 'never', 'no', 'none', 'neither', 'without']);

// Vender rettelsen meningen? Ja, når et led (mellem kommaer) er næsten ordret det samme, men har fået eller mistet et "not".
// Målt: "can shut down instantly" -> "cannot shut down instantly". Tæller ikke, når et andet absolut ord er byttet ud
// ("rarely match" -> "do not always match").
export function vendtMening(foer, efter) {
  const led = (t) => udenLink(t).split(/[,;:]\s+|\s+[–-]\s+/).map(ordAf).filter((a) => a.length >= 4);
  const A = led(foer), B = led(efter);
  return A.some((a) => B.some((b) => {
    const na = a.filter((w) => NEG.has(w)).length, nb = b.filter((w) => NEG.has(w)).length;
    if (na === nb) return false;
    const ra = a.filter((w) => !NEG.has(w)), rb = b.filter((w) => !NEG.has(w)), sa = new Set(ra), sb = new Set(rb);
    const ens = ra.filter((w) => sb.has(w)).length / Math.max(ra.length, rb.length);
    return ens >= 0.88 && rb.every((w) => sa.has(w) || w === 'do' || w === 'does');
  }));
}

// Er sætningen en del af artiklens svar (første afsnit)? Den må aldrig slettes af sig selv.
export function iSvaret(brodtekst, saetning) {
  const foerste = String(brodtekst || '').replace(/^\s+/, '').split(/\n\s*\n/)[0];
  if (/^(#|\||[-*] )/.test(foerste)) return false;
  const n = (t) => ordAf(udenLink(t)).join(' ');
  return n(saetning).length > 10 && n(foerste).includes(n(saetning));
}

// En løs "[" eller "]( " efter en slettet linksætning. Kun en "[" uden "](" senere i samme afsnit fjernes.
export function fjernLoeseKlammer(md) {
  const i = String(md).search(KILDER), krop = i < 0 ? String(md) : String(md).slice(0, i), resten = i < 0 ? '' : String(md).slice(i);
  const ny = krop.split(/(\n\s*\n)/).map((a) => {
    const uden = a.replace(/\[[^\[\]\n]*\]\((?:[^()\s]|\([^()]*\))*\)/g, (m) => m.replace(/\[/g, '\u0001').replace(/\]/g, '\u0002'));
    return uden.replace(/\[[ \t]+/g, '').replace(/[ \t]*\[(?=\n|$)/g, '').replace(/(^|\s)\](?=\s|$)/g, '$1').replace(/\u0001/g, '[').replace(/\u0002/g, ']');
  }).join('');
  return ny + resten;
}

// Interne kildekoder "[S1]" / "[S1, S4]" fra robottens kildeliste (fundet live i to artikler 30/11). Et link "[S1](url)" røres ikke.
export const udenKoder = (t) => String(t || '').replace(/[ \t]*\[S\d+(?:\s*,\s*S\d+)*\](?!\()/g, '');

// En kildetitel på et fremmed sprog (Google viste sin side på vietnamesisk og indonesisk, SEO-kladden 30/11).
// Robotten må ikke ændre kildelisten, så koden skriver titlen ud fra adressen: ".../seo-starter-guide" -> "SEO starter guide".
const erFremmed = (x) => /[ạảãàáâậầấẩẫăắằẳẵặẹẻẽêềếểễệịỉĩọỏõôốồổỗộơớờởỡợụủũưứừửữựỳýỵỷỹđ]{1}.*[ạảãậầấẩẫắằẳẵặẹẻẽềếểễệịỉĩọỏõốồổỗộơớờởỡợụủũưứừửữựỵỷỹđ]|\b(yang|untuk|dan|pengguna|Panduan)\b|[぀-ヿ一-鿿Ѐ-ӿ؀-ۿ]/i.test(x);
const STORE = new Set(['seo', 'ai', 'vr', 'ar', 'api', 'faq', 'usa', 'us', 'uk', 'eu', 'nasa', 'ibm', 'pdf']);
const titelAf = (url) => {
  try {
    const u = new URL(url); const ord = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '').replace(/\.[a-z]{2,5}$/i, '').split(/[-_]+/).filter((w) => /^[a-z]+$/i.test(w));
    if (ord.length < 2) return u.hostname.replace(/^www\./, '');
    const t = ord.map((w) => (STORE.has(w.toLowerCase()) ? w.toUpperCase() : w.toLowerCase())).join(' ');
    return t[0].toUpperCase() + t.slice(1);
  } catch { return ''; }
};
export function retKildetitler(md) {
  const i = String(md).search(KILDER); if (i < 0) return md;
  return md.slice(0, i) + md.slice(i).replace(/^([-*]\s+)\[([^\]\n]*)\]\((https?:\/\/[^)\s]+)\)/gm, (h, a, t, url) => { const ny = erFremmed(t) ? titelAf(url) : ''; return ny ? `${a}[${ny}](${url})` : h; });
}

const taet = (t) => ordAf(udenLink(t)).join(' ');
// Sikre rettelser på den færdige kladde. Returnerer { markdown, rettet: [tekst] }.
export function retKladde(markdown) {
  const l = laesFelter(markdown), f = l.f, rettet = [];
  const foer = f.brodtekst; f.brodtekst = fjernLoeseKlammer(f.brodtekst);
  if (f.brodtekst !== foer) rettet.push('løs klamme fjernet');
  const kt = retKildetitler(f.brodtekst); if (kt !== f.brodtekst) { f.brodtekst = kt; rettet.push('fremmed kildetitel rettet'); }
  const uk = (o, k) => { const n = udenKoder(o[k]); if (n !== o[k]) { o[k] = n; rettet.push('intern kildekode [S#] fjernet'); } };
  for (const k of ['brodtekst', 'titel', 'meta', 'resume']) if (f[k]) uk(f, k);
  for (const q of f.faqs) uk(q, 'answer');
  for (const k of f.faktaboks) uk(k, 'text');
  for (const k of ['titel', 'meta', 'resume']) { const n = udenLink(f[k]); if (n !== f[k]) { f[k] = n; rettet.push(`link-kode fjernet i ${k}`); } }
  for (const q of f.faqs) { const n = udenLink(q.answer); if (n !== q.answer) { q.answer = n; rettet.push('link-kode fjernet i FAQ'); } }
  for (const k of f.faktaboks) { const n = udenLink(k.text); if (n !== k.text) { k.text = n; rettet.push('link-kode fjernet i faktaboksen'); } }
  const set = new Set(), n0 = f.faktaboks.length;
  f.faktaboks = f.faktaboks.filter((k) => { const t = taet(k.text); if (set.has(t)) return false; set.add(t); return true; });
  if (f.faktaboks.length < n0) rettet.push('dobbelt fakta fjernet');
  return { markdown: rettet.length ? medFelter(markdown, l).raw : markdown, rettet };
}

const STOP = new Set('what is are the a an of to in on for and or do does did how why can you your with it know actually best which when'.split(' '));
const tal = (t) => [...new Set((String(t).match(/\$?\d[\d,]*(?:\.\d+)?%?/g) || []).map((x) => x.replace(/,/g, '').replace(/^\$/, '')))];
const navne = (t) => [...new Set((udenLink(t).match(/\b[A-Z][A-Za-z'’]+(?:[ :]+(?:[A-Z][A-Za-z'’]+|\d+))+/g) || []).map((x) => x.replace(/[’]/g, "'").toLowerCase()))];

// Advarsler til Jacob på /godkend. rettelser = kontrollantens rettelser ({ foer, efter }). ekstra = robottens egne
// advarsler fra skrivningen (src/lib/naestenfaerdig.mjs, 30/11-2026) - de vises først.
export function kladdeAdvarsler(markdown, rettelser = [], ekstra = []) {
  const l = laesFelter(markdown), f = l.f, ud = [...(ekstra || [])];
  const [krop, kilder = ''] = f.brodtekst.split(KILDER);
  const foerste = krop.trim().split(/\n\s*\n/)[0] || '';
  const spm = ordAf(l.felt('targetQuestion')).filter((w) => !STOP.has(w));
  const roden = (w) => w.replace(/(ies|es|s)$/, '');
  if (!foerste || /^(#|\||[-*] )/.test(foerste)) ud.push('Artiklen begynder ikke med et svar i tekst.');
  else {
    if (!/^["“*_\[]*[A-Z0-9]/.test(foerste)) ud.push(`Første afsnit begynder forkert: "${foerste.slice(0, 60)}"`);
    const har = new Set(ordAf(udenLink(foerste)).map(roden));
    if (spm.length && spm.filter((w) => har.has(roden(w))).length / spm.length < 0.34) ud.push(`Første afsnit nævner ikke det, folk søger på ("${l.felt('targetQuestion')}") - er svaret slettet?`);
    if (/^(They|These|It|This|Businesses hire them|Such)\b/.test(foerste) || /\bthem\b/.test(foerste.split(/[.!?]/)[0])) ud.push('Første sætning henviser til noget, der ikke er nævnt ("them", "they", "it").');
  }
  const aaben = (udenLink(krop).match(/[\[\]]/g) || []).length;
  if (aaben) ud.push(`${aaben} løs(e) klamme(r) i teksten.`);
  for (const [navn, t] of [['resuméet', f.resume], ['beskrivelsen', f.meta], ...f.faqs.map((q) => ['FAQ', q.answer]), ...f.faktaboks.map((k) => ['faktaboksen', k.text])]) if (/\]\(|\[[^\]]+\]/.test(t)) ud.push(`Link-kode i ${navn}: "${t.slice(0, 60)}"`);
  // Samme tal med to værdier: et tal blev rettet ét sted, men det gamle tal står stadig ved samme navn
  const alt = [f.resume, f.meta, ...f.faqs.map((q) => q.answer), ...f.faktaboks.map((k) => k.text), ...krop.split('\n').flatMap((x) => (/^\|/.test(x.trim()) ? [x] : x.split(/(?<=[.!?])\s+/)))].map((x) => udenLink(x).replace(/[’]/g, "'"));
  for (const r of rettelser || []) {
    if (!r?.efter || !r?.foer) continue;
    const efterTal = tal(r.efter), vaek = tal(r.foer).filter((t) => !efterTal.includes(t) && !/^(19|20)\d\d$/.test(t) && t.length > 1), nye = efterTal.filter((t) => !tal(r.foer).includes(t));
    if (!vaek.length || !nye.length) continue;
    const N = navne(r.efter);
    for (const t of vaek) { const s = alt.find((x) => new RegExp(`(?<![\\d.])${t.replace(/[.%]/g, '\\$&')}(?![\\d])`).test(x) && N.some((n) => x.toLowerCase().includes(n))); if (s) ud.push(`Tallet ${t} blev rettet til ${nye.join('/')} ét sted, men står stadig her: "${s.trim().slice(0, 110)}"`); }
  }
  for (const r of rettelser || []) if (r?.efter && vendtMening(r.foer, r.efter)) ud.push(`En rettelse vendte måske meningen: "${udenLink(r.efter).slice(0, 110)}"`);
  // En påstand, kontrollanten rettede i faktaboks/FAQ, men som står næsten ordret i brødteksten
  for (const r of rettelser || []) {
    if (!r?.foer || (r.type && !/NOT_IN_SOURCE|PARTLY|WRONG_FACT/.test(r.type))) continue;
    const A = new Set(ordAf(udenLink(r.foer)).filter((w) => w.length > 4)); if (A.size < 8) continue;
    const s = krop.split(/(?<=[.!?])\s+|\n/).find((x) => { const B = new Set(ordAf(udenLink(x)).filter((w) => w.length > 4)); const e = new Set(ordAf(udenLink(r.efter || '')).filter((w) => w.length > 4)); return [...A].filter((w) => B.has(w)).length >= 5 && [...A].filter((w) => B.has(w) && !e.has(w)).length >= 3; });
    if (s) ud.push(`En påstand, der blev rettet eller slettet, står måske også her: "${udenLink(s).trim().slice(0, 110)}"`);
  }
  // 30/11: "best", "how" og "why" gør det til et andet spørgsmål (VR-kladden gav falsk alarm)
  const fq = f.faqs.map((q) => new Set(ordAf(q.question).filter((w) => !STOP.has(w) || /^(best|how|why|which|when|can)$/.test(w)).map(roden)));
  for (let i = 0; i < fq.length; i++) for (let j = i + 1; j < fq.length; j++) if (fq[i].size && fq[i].size === fq[j].size && [...fq[i]].every((w) => fq[j].has(w))) ud.push(`To næsten ens FAQ-spørgsmål: "${f.faqs[i].question}" og "${f.faqs[j].question}"`);
  for (const x of kilder.split('\n')) if (erFremmed(x)) ud.push(`Kildetitel på et andet sprog: "${udenLink(x).replace(/^[-*\s]+/, '').slice(0, 80)}"`);
  const slang = krop.match(/\b(bucks|gonna|wanna|kinda|\d+k per month)\b/gi); if (slang) ud.push(`Talesprog: ${[...new Set(slang)].join(', ')}`);
  return [...new Set(ud)];
}
