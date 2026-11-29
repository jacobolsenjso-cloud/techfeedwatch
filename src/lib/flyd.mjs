// Naturligt sprog (5/11-2026, Jacob: "alt AI-sprog skal fjernes ... det skal flyde så naturligt som muligt").
//
// Målt 5/11 på de 20 nyeste artikler: "According to ..."/"reports that" 213 gange (op til 24 i én artikel,
// "NextGen Humanoids reports" 10 gange i ét afsnit), samme pointe to gange i træk, og vendinger som
// "Why this matters for your setup:". Skrivereglerne kræver en navngiven kilde ved hvert faktum, og
// modellen gør det mekanisk.
//
// Her skriver en redaktør hver sektion om, så den flyder: kilden nævnes, hvor dens fakta begynder, og
// derefter flyder teksten; gentagelser og AI-vendinger forsvinder. KODEN afviser en sektion, hvis:
//   - et tal er kommet til eller forsvundet, et link eller en tabel er ændret, en overskrift er rørt
//   - et nyt navn er kommet til
//   - en sætning med et tal har mistet sin kilde (så faktatjekket stadig kan binde tallet til kilden)
//   - længden eller sætningslængden ændrer sig for meget
// Afvises en sektion, bruges den gamle. Kører FØR slutkontrollen, så den endelige tekst faktatjekkes.
import { talMaengde, klassetrin, KLASSETRIN_MAKS } from './faktatjek.mjs';
import { tungeOrd, HVERDAGSORD, eksempler } from './readability.mjs';
import { klistretSoegeord } from './skriveregler.mjs';
import { lasJsonListe } from './sammenhaeng.mjs';

const SOURCES = /\n## Sources\s*\n/;
const LINK_FULD = /\[[^\]]*\]\((?:[^()\s]|\([^()\s]*\))+\)/g;
const ordTal = (t) => String(t || '').replace(LINK_FULD, (m) => m.replace(/\]\(.*$/, '')).split(/\s+/).filter(Boolean).length;
const saetninger = (t) => String(t || '').replace(/\n(?=\s*[-*|])/g, '\n\n').split(/(?<=[.!?])\s+|\n\s*\n/).map((s) => s.trim()).filter((s) => s && !/^\|/.test(s));
const tabelLinjer = (t) => String(t).split('\n').filter((l) => /^\s*\|/.test(l)).join('\n');
const linksAf = (t) => (String(t).match(LINK_FULD) || []).sort().join('\n');
const snitLaengde = (t) => { const s = saetninger(t).filter((x) => !/^[-*]\s/.test(x)); return s.length ? s.reduce((a, x) => a + ordTal(x), 0) / s.length : 0; };
// Ingen nye tal. Et tal må kun forsvinde, hvis det allerede står i en tidligere sektion (6/11: Claude-artiklen
// gentog "200,000 tokens ... 64 %" under "begrænsninger" - den gentagelse skal kunne fjernes).
const sammeTal = (a, b, tidligere = '') => { const A = talMaengde(a), B = talMaengde(b), T = talMaengde(tidligere); return [...B].every((x) => A.has(x)) && [...A].every((x) => B.has(x) || T.has(x)); };
// 9/11-2026: også et kendetegnende ord af navnet tæller (målt: "In Samson's breakdown" blev afvist, fordi kilden
// hed "AI Samson"; "As Ramos found" ligeså). Generiske ord (Tech, News, Research ...) tæller ikke alene.
const GENERISK = new Set(['tech', 'news', 'channel', 'official', 'media', 'labs', 'studio', 'group', 'research', 'report', 'reports', 'review', 'reviews', 'daily', 'show', 'podcast', 'academy', 'university', 'institute', 'foundation', 'global', 'digital', 'online', 'world', 'team', 'with', 'from', 'guide']);
const navneOrd = (n) => String(n).split(/[\s/&,()-]+/).map((w) => w.replace(/['’]s$/, '')).filter((w) => w.length >= 4 && /^[A-Z0-9]/.test(w) && !GENERISK.has(w.toLowerCase()));
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const harNavn = (s, navne) => navne.some((n) => n && n.length > 2 && (s.includes(n) || navneOrd(n).some((w) => new RegExp(`\\b${esc(w)}\\b`).test(s))));
// Et tal skal have sin kilde i samme sætning ELLER i sætningen lige før i samme afsnit (5/11: med krav om samme
// sætning blev "According to" stående - 7,5 pr. 1.000 ord mod techmediaarchs 3,1).
const udenKildeListe = (t, navne) => String(t || '').split(/\n\s*\n/).flatMap((afsnit) => {
  const ss = saetninger(afsnit);
  // 9/11: et listenummer ("3.") er ikke et tal, der skal have en kilde (målt: "3." blev afvist som tal uden kilde).
  const talI = (s) => [...talMaengde(s.replace(/^\s*(\d{1,2}[.)]|[-*])\s+/, '').replace(/^\d{1,2}[.)]$/, ''))];
  return ss.filter((s, i) => talI(s).some((x) => !/^(19|20)\d\d$/.test(x)) && !harNavn(s, navne) && !(i > 0 && harNavn(ss[i - 1], navne)));
});
const talSaetningerUdenKilde = (t, navne) => udenKildeListe(t, navne).length;
// 9/11-2026: afvisningen siger nu PRÆCIS hvad der er galt (sætningen, tallene, ordene), så andet forsøg kan rette
// netop det. Målt 9/11 på 4 artikler: 10 af 23 sektioner og 5 af 12 FAQ-svar afvist i første forsøg.
const nyUdenKilde = (g, n, navne) => { const gl = new Set(udenKildeListe(g, navne)); return udenKildeListe(n, navne).find((s) => !gl.has(s)) || ''; };
const talForskel = (a, b) => { const A = talMaengde(a), B = talMaengde(b); return `mangler ${[...A].filter((x) => !B.has(x)).join(', ') || '-'}; nye ${[...B].filter((x) => !A.has(x)).join(', ') || '-'}`; };
const nyeAbsolutte = (g, n) => { const t = (x) => (String(x).toLowerCase().match(ABSOLUT) || []); const gl = t(g); return t(n).filter((w) => { const i = gl.indexOf(w); if (i >= 0) { gl.splice(i, 1); return false; } return true; }); };
const antalAccording = (t) => (String(t).match(/\baccording to\b/gi) || []).length;
// Forstærkende ord må ikke blive flere (6/11: FAQ-svar fik "consistently" og "mainly", der gjorde påstanden stærkere).
const ABSOLUT = /\b(always|never|consistently|mainly|mostly|primarily|all|every|only|entirely|completely|fully|guarantees?|guaranteed|proves?|proven|certainly|definitely|any)\b/gi;
const flereAbsolutte = (g, n) => (String(n).match(ABSOLUT) || []).length > (String(g).match(ABSOLUT) || []).length;

// Afvisningsgrunden på engelsk til andet forsøg (modellens prompt er engelsk). Den danske grund står med i [ ].
const GRUNDE_EN = [
  [/^sværere at læse/, 'the rewrite is harder to read than the original - use shorter everyday words and simpler sentences, keep the technical terms'],
  [/^(for langt felt|for kort felt)/, 'this summary or meta description must keep its length limits (see the numbers)'],
  [/^klistret søgeord/, 'the search words are pasted in where they are not grammatical - rephrase them'],
  [/^længere sætninger/, 'the average sentence got too long - keep the average at 17 words or less by splitting long sentences (9th-10th grade readers)'],
  [/^et tal har mistet sin kilde/, 'a sentence with a number no longer names its source, and neither does the sentence right before it in the same paragraph - name the source in that sentence or the one before'],
  [/^tal ændret/, 'numbers changed - keep every number exactly as in the original (see missing/new)'],
  [/^nye navne/, 'you added names or proper nouns that are not in the original'],
  [/^flere forstærkende/, 'you added intensifiers that make claims stronger - remove the new ones listed'],
  [/^(flere faste kildevendinger|for mange "according to")/, 'too many fixed source phrases ("according to", "X notes/states/reports that") - most sentences need no source phrase; vary it naturally'],
  [/^(for langt|længde)/, 'the text got too long - keep about the same length or a little shorter'],
  [/^for meget fjernet/, 'too much was removed - keep every fact'],
  [/^første person/, 'the first-person paragraphs (the owner\'s own words) were changed - keep them exactly'],
  [/^(links|tabel) ændret/, 'links or tables changed - keep them character for character'],
];
const engelsk = (g) => `${(GRUNDE_EN.find(([re]) => re.test(g)) || [null, 'rejected by the check'])[1]} [${g}]`;

// 29/11-2026 (hul 1): redaktøren kører EFTER forenklingen og kendte ikke de lette regler, så en let sektion kunne blive svær
// igen. En sektion må ikke blive mere end et halvt klassetrin sværere, når den ligger over målet. Korte tekster måles ikke
// (under 40 ord hopper tallet for meget).
export function svaerere(g, n) {
  if (ordTal(n) < 40 || ordTal(g) < 40) return '';
  const a = klassetrin(g).klassetrin, b = klassetrin(n).klassetrin;
  return b > KLASSETRIN_MAKS && b > a + 0.5 ? `sværere at læse (klassetrin ${b} mod ${a})` : '';
}

// Resumé og beskrivelse til Google (hul 2): samme lås som et FAQ-svar, plus feltets egen længde og ingen klistret søgning.
export function holderFelt(felt, gammel, ny, navne = [], spoergsmaal = '', artikel = '') {
  const n = String(ny || '').trim();
  const grund = holderFaq(gammel, n, navne, spoergsmaal, artikel, 1.3);
  if (grund) return grund;
  if (felt.maks && n.length > felt.maks) return `for langt felt (${n.length} tegn, højst ${felt.maks})`;
  if (felt.min && n.length < felt.min) return `for kort felt (${n.length} tegn, mindst ${felt.min})`;
  if (spoergsmaal && klistretSoegeord(n, spoergsmaal).length) return 'klistret søgeord';
  return '';
}

// kendt (9/11): hele artiklen - et navn, der står andre steder i artiklen (fx "SEO" i titlen), er ikke opdigtet.
export function holderSektion(gammel, ny, navne = [], tidligere = '', kendt = '') {
  const g = String(gammel), n = String(ny || '').trim();
  if (!n) return 'tomt svar';
  if (/(^|\n)#{1,6}\s/.test(n)) return 'overskrift i svaret';
  if (tabelLinjer(g) !== tabelLinjer(n)) return 'tabel ændret';
  if (linksAf(g) !== linksAf(n)) return 'links ændret';
  if (!sammeTal(g, n, tidligere)) return `tal ændret (${talForskel(g, n)})`;
  const gLav = `${g}\n${kendt}`.toLowerCase();
  const midt = n.replace(LINK_FULD, ' ').split(/(?<=[.!?:])\s+|\n/).flatMap((s) => s.replace(/^[\s*-]*/, '').split(/\s+/).slice(1));
  const nyeNavne = [...new Set(midt.map((w) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')).filter((w) => /^[A-Z]/.test(w) && !gLav.includes(w.toLowerCase().replace(/['’]s$/, ''))))];
  if (nyeNavne.length) return `nye navne: ${nyeNavne.slice(0, 5).join(', ')}`;
  if (talSaetningerUdenKilde(n, navne) > talSaetningerUdenKilde(g, navne)) return `et tal har mistet sin kilde: "${nyUdenKilde(g, n, navne).slice(0, 160)}"`;
  const lg = ordTal(g), ln = ordTal(n);
  if (ln > lg * 1.05 + 5) return `for langt (${ln} mod ${lg} ord)`;
  // 72 %: målt 5/11 blev sektioner 21-29 % kortere, når gentagelser røg ud. Tal og navne er låst ovenfor.
  if (ln < lg * 0.72) return `for meget fjernet (${ln} mod ${lg} ord)`;
  // 17,5 ord i snit pr. sektion: stadig 9.-10. klasse (robottens stop er 18, faktatjek.mjs ORD_STOP). Målt 5/11:
  // originalerne lå på 15 ord, og med grænsen 16 blev næsten al sammenskrivning afvist.
  if (snitLaengde(n) > Math.max(17.5, snitLaengde(g) + 1)) return `længere sætninger (${snitLaengde(n).toFixed(1)} mod ${snitLaengde(g).toFixed(1)} ord)`;
  if (antalAccording(n) > Math.max(1, Math.min(antalAccording(g), 2))) return `for mange "according to" (${antalAccording(n)})`;
  // 5/11: "According to X" blev byttet til "X notes that" (gaming-artiklen 3 -> 7). Faste kildevendinger i alt må ikke stige.
  const faste = (t) => (String(t).match(/\baccording to\b|\b(reports|notes|states|explains|highlights|emphasizes|points out) that\b/gi) || []).length;
  if (faste(n) > faste(g)) return `flere faste kildevendinger (${faste(n)} mod ${faste(g)})`;
  if (flereAbsolutte(g, n)) return `flere forstærkende ord (nye: ${nyeAbsolutte(g, n).join(', ')})`;
  const iPerson = (t) => (t.match(/\b(I|I'm|I've|my|me)\b/g) || []).length;
  if (iPerson(n) !== iPerson(g)) return 'første person ændret';
  return svaerere(g, n);
}

// FAQ-svar (6/11-2026, Jacob: "det skal selvfølgelig rettes"): målt i Claude-artiklen startede 3 af 4 svar
// med "According to Anthropic". Samme lås som brødteksten, plus: ingen links eller markdown, svaret må ikke
// blive en liste, og "according to" højst én gang.
// laengst: et lettere resumé bruger flere små ord - det må blive 30 % længere, et FAQ-svar 10 % (feltets egne grænser gælder stadig).
export function holderFaq(gammel, ny, navne = [], spoergsmaal = '', artikel = '', laengst = 1.1) {
  const g = String(gammel), n = String(ny || '').trim();
  if (!n) return 'tomt svar';
  if (/\n|\[|\]\(|^#|^\s*[-*]\s|\|/.test(n)) return 'markdown eller linjeskift i svaret';
  if (!sammeTal(g, n)) return `tal ændret (${talForskel(g, n)})`;
  const kendt = `${g} ${spoergsmaal} ${artikel}`.toLowerCase();
  const midt = n.split(/(?<=[.!?:])\s+/).flatMap((s) => s.split(/\s+/).slice(1));
  const nyeNavne = [...new Set(midt.map((w) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')).filter((w) => /^[A-Z]/.test(w) && !kendt.includes(w.toLowerCase().replace(/['’]s$/, ''))))];
  if (nyeNavne.length) return `nye navne: ${nyeNavne.slice(0, 5).join(', ')}`;
  if (talSaetningerUdenKilde(n, navne) > talSaetningerUdenKilde(g, navne)) return `et tal har mistet sin kilde: "${nyUdenKilde(g, n, navne).slice(0, 160)}"`;
  const lg = ordTal(g), ln = ordTal(n);
  if (ln > lg * laengst + 4 || ln < lg * 0.7) return `længde ${ln} mod ${lg} ord`;
  if (antalAccording(n) > Math.min(1, antalAccording(g))) return `"according to" ${antalAccording(n)} gange`;
  const faste = (t) => (String(t).match(/\baccording to\b|\b(reports|notes|states|explains|highlights|emphasizes|points out) that\b/gi) || []).length;
  if (faste(n) > faste(g)) return `flere faste kildevendinger (${faste(n)} mod ${faste(g)}: "according to", "X notes/states/reports that")`;
  if (flereAbsolutte(g, n)) return `flere forstærkende ord (nye: ${nyeAbsolutte(g, n).join(', ')})`;
  return '';
}

function prompt(dele, spoergsmaal, faqs = []) {
  const tunge = tungeOrd(dele.map((d) => `${d.overskrift ? `## ${d.overskrift}\n` : ''}${d.tekst}`).join('\n\n'), spoergsmaal);
  return `You are the senior editor of a plain-English tech site. The article answers "${spoergsmaal}". Below are its sections (body text only). Rewrite each so it reads like a knowledgeable person explaining things to a friend - natural, flowing, human - while keeping every fact exactly.

WHAT TO FIX
- Mechanical attribution. Name a source where its facts begin, then let the text flow. Do not start sentence after sentence with "According to X", "X reports that", "X notes that", "X states that". Vary it naturally ("Intel's tests found ...", "In Cisco's words ...", "The same report adds ..."), and say it plainly without a source phrase when the sentence before already made the source clear. Use the words "according to" AT MOST ONCE per section, and do not just swap it for another fixed formula ("X notes that", "X states that", "X highlights that", "X emphasizes that") - most sentences need no source phrase at all. A sentence with a number must name its source itself or directly follow a sentence in the same paragraph that names it.
- Repetition: when a sentence restates the one before, merge them or drop the repeat. When a section repeats facts an EARLIER section already gave, drop the repeat (a later section may only refer back briefly).
- Choppy paragraphs: join one-sentence paragraphs that belong together into paragraphs of 2-4 sentences.
- AI-sounding phrasing: labels like "Why this matters for your setup:", "Here's the thing", "In today's world", "It's worth noting", "plays a crucial role", "key takeaway", "game-changer", "seamless", "robust", "landscape", "unlock", "harness", "elevate", "navigate", "delve"; empty wrap-up sentences; stiff connectors ("Additionally,", "Furthermore,", "Moreover,", "Conversely,") at the start of many sentences.
- Choppy runs of very short sentences that belong together: join a few with "and", "but", "so", "because" - but keep sentences short: aim for 14-16 words on average, never above 17, for readers at a 9th-10th grade level. Join only where it truly helps the flow.
- A term explained in brackets "(...)" should be explained only the first time.
- Hard words and heavy sentences. A 9th grader must read every sentence without effort. Use the short everyday word unless the long one is a technical term: ${HVERDAGSORD}. Where a plain word says it all, use ONLY the plain word ("heat", not "thermal energy (heat)"). Never make a sentence harder than it was. Style examples (never copy their content): ${eksempler()}${tunge.length ? ` Long words repeated in this article - use a shorter word or rephrase where the meaning stays exactly the same, and keep any that is a technical term, part of a name or inside a quotation: ${tunge.join(', ')}.` : ''}

STRICT RULES
- Keep every fact, number, date, name and claim (only a fact repeated from an earlier section may be dropped). Add nothing - no new facts, names, examples or opinions.
- Keep the exact scope and strength of every claim: what a figure measures (which benchmark, test or group), every qualifier ("may", "some", "up to", "about", "in tests") and every limit. Never add intensifiers such as "always", "consistently", "mainly", "only" or "fully".
- Keep every markdown link exactly as written, character for character: same link text, same address. Keep tables exactly as they are.
- Keep lists as lists (you may tidy the wording of an item). Do not add headings.
- Paragraphs written in the first person ("I", "my") are the site owner's own words: keep them exactly as they are.
- Keep the length about the same or a little shorter.

${faqs.length ? `FAQ ANSWERS (items ${dele.length + 1}-${dele.length + faqs.length}): rewrite each answer so it starts by answering the question directly in plain words, then gives the support. Name the source once, naturally ("X says ...", "X's guide lists ..."), never open with "According to". Same facts and numbers, 1-3 sentences, plain text only - no links, no lists, no line breaks. Same easy words as the sections. An item marked SUMMARY or META DESCRIPTION is not a FAQ answer: keep what it says and about the same length (META DESCRIPTION: 70-155 characters, one line), only make it easier to read.

` : ''}Return ONLY a JSON array: [{"n":1,"tekst":"<the rewritten section body in markdown, or the rewritten FAQ answer>"}]

${dele.map((d, i) => `### SECTION ${i + 1}${d.overskrift ? ` - "${d.overskrift}"` : ' (introduction)'}\n${d.tekst}`).join('\n\n')}${faqs.map((q, i) => `\n\n### ${dele.length + i + 1}. ${q.felt ? q.felt : `FAQ - question: "${q.question}"`}\n${q.answer}`).join('')}`;
}

// Deler brødteksten (uden kildeliste) i sektioner ved ## overskrifter.
function sektioner(md) {
  const [krop, ...rest] = String(md).split(SOURCES);
  const dele = [];
  const re = /^##\s+(.+)$/gm;
  let sidst = 0, overskrift = '', m;
  while ((m = re.exec(krop))) { dele.push({ overskrift, start: sidst, slut: m.index }); overskrift = m[1].trim(); sidst = m.index + m[0].length; }
  dele.push({ overskrift, start: sidst, slut: krop.length });
  return { krop, kilder: rest.length ? `\n## Sources\n${rest.join('\n## Sources\n')}` : '', dele: dele.map((d) => ({ ...d, tekst: krop.slice(d.start, d.slut).trim() })) };
}

// Returnerer { md, rap }. Fejl i kaldet = artiklen uændret.
// faqs: [{question, answer}] - svarene rettes på stedet (6/11).
// felter (29/11): [{ felt: 'SUMMARY'|'META DESCRIPTION', answer, maks, min }] - rettes på stedet i SAMME kald, så det ikke koster et ekstra.
export async function flydende(genAI, hentModel, model, md, { spoergsmaal = '', navne = [], faqs = [], felter = [], log = console.log } = {}) {
  const s = sektioner(md);
  const kand = s.dele.map((d, i) => ({ ...d, i })).filter((d) => ordTal(d.tekst) >= 25);
  const rigtigeFaq = (faqs || []).filter((q) => q && q.answer && ordTal(q.answer) >= 5);
  const fq = [...rigtigeFaq, ...(felter || []).filter((q) => q && q.answer && ordTal(q.answer) >= 5)];
  const rap = { sektioner: kand.length, omskrevet: 0, afvist: 0, faq: rigtigeFaq.length, felter: fq.length - rigtigeFaq.length, felterOmskrevet: 0, faqOmskrevet: 0, faqAfvist: 0, accordingFoer: (md.match(/\baccording to\b/gi) || []).length, accordingEfter: 0, faqAccordingFoer: rigtigeFaq.reduce((a, q) => a + antalAccording(q.answer), 0), faqAccordingEfter: 0 };
  if (!kand.length && !fq.length) return { md, rap };
  let svar = [];
  try {
    // responseMimeType: modellen svarer i rent JSON (6/11: rå linjeskift i strengen gjorde svaret ulæseligt).
    const r = await hentModel(genAI, { model, generationConfig: { temperature: 0.4, maxOutputTokens: 32768, responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'low' } } }).generateContent(prompt(kand, spoergsmaal, fq));
    svar = lasJsonListe(r.response.text());
  } catch (e) { log(`   ⚠️ naturligt sprog: intet svar (${String(e.message).split('\n')[0].slice(0, 120)}) - teksten uændret`); rap.accordingEfter = rap.accordingFoer; return { md, rap }; }
  // 9/11-2026 (Jacob: "det skal selvfølgelig rettes ... rigtig sat op"): afviste sektioner og FAQ-svar får ÉT
  // forsøg mere, hvor modellen får sin afviste udgave og den præcise grund tilbage. Samme kontrol bagefter.
  // Målt 9/11: SEO-artiklen 0 af 6 sektioner + 0 af 3 FAQ (alle afvist), og 4 testartikler 13/23 + 7/12.
  const svarFor = (liste, n) => String((Array.isArray(liste) ? liste : []).find((y) => y && y.n === n)?.tekst || '').trim();
  const tjekSek = (d, ny) => holderSektion(d.tekst, ny, navne, s.dele.slice(0, d.i).map((x) => x.tekst).join('\n\n'), md);
  const tjekFaq = (q, ny) => (q.felt ? holderFelt(q, q.answer, ny, navne, spoergsmaal, md) : holderFaq(q.answer, ny, navne, q.question, md));
  const nyeSek = new Map(), nyeFaq = new Map(), afviste = [];
  kand.forEach((d, k) => {
    const ny = svarFor(svar, k + 1);
    if (!ny || ny === d.tekst) return;
    const grund = tjekSek(d, ny);
    if (grund) { afviste.push({ d, ny, grund }); log(`   ✗ naturligt sprog afvist (${grund}): ${d.overskrift.slice(0, 60) || 'indledning'}`); } else nyeSek.set(d, ny);
  });
  fq.forEach((q, j) => {
    const ny = svarFor(svar, kand.length + j + 1).replace(/^["“]|["”]$/g, '');
    if (!ny || ny === q.answer) return;
    const grund = tjekFaq(q, ny);
    if (grund) { afviste.push({ q, ny, grund }); log(`   ✗ FAQ-svar afvist (${grund}): ${(q.felt || q.question).slice(0, 60)}`); } else nyeFaq.set(q, ny);
  });
  rap.andetForsoeg = afviste.length; rap.reddet = 0;
  if (afviste.length) {
    const sk = afviste.filter((a) => a.d), fk = afviste.filter((a) => a.q);
    try {
      const p2 = `${prompt(sk.map((a) => a.d), spoergsmaal, fk.map((a) => a.q))}\n\nYOUR FIRST REWRITE OF THESE ITEMS WAS REJECTED BY AN AUTOMATIC CHECK. Rewrite each again from the original above. Fix EXACTLY the problem named, keep the improvements that were fine, and follow every rule above:\n${[...sk, ...fk].map((a, k) => `- Item ${k + 1}: ${engelsk(a.grund)}\n  Your rejected version: ${a.ny.slice(0, 2500)}`).join('\n')}`;
      const r2 = await hentModel(genAI, { model, generationConfig: { temperature: 0.3, maxOutputTokens: 32768, responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'low' } } }).generateContent(p2);
      const svar2 = lasJsonListe(r2.response.text());
      sk.forEach((a, k) => {
        const ny = svarFor(svar2, k + 1);
        const grund = !ny || ny === a.d.tekst ? 'intet nyt svar' : tjekSek(a.d, ny);
        if (grund) { log(`   ✗ andet forsøg afvist (${grund}): ${a.d.overskrift.slice(0, 60) || 'indledning'}`); return; }
        nyeSek.set(a.d, ny); rap.reddet++;
      });
      fk.forEach((a, k) => {
        const ny = svarFor(svar2, sk.length + k + 1).replace(/^["“]|["”]$/g, '');
        const grund = !ny || ny === a.q.answer ? 'intet nyt svar' : tjekFaq(a.q, ny);
        if (grund) { log(`   ✗ andet forsøg afvist (${grund}): ${(a.q.felt || a.q.question).slice(0, 60)}`); return; }
        nyeFaq.set(a.q, ny); rap.reddet++;
      });
    } catch (e) { log(`   ⚠️ naturligt sprog, andet forsøg: intet svar (${String(e.message).split('\n')[0].slice(0, 120)})`); }
  }
  let krop = s.krop;
  // Bagfra, så positionerne passer
  for (const d of [...kand].reverse()) {
    if (!nyeSek.has(d)) continue;
    const ny = nyeSek.get(d);
    const gammelDel = krop.slice(d.start, d.slut);
    const foran = gammelDel.match(/^\s*/)[0], bagved = gammelDel.match(/\s*$/)[0];
    krop = krop.slice(0, d.start) + foran + ny + bagved + krop.slice(d.slut);
  }
  rap.omskrevet = nyeSek.size; rap.afvist = afviste.filter((a) => a.d && !nyeSek.has(a.d)).length;
  for (const [q, ny] of nyeFaq) q.answer = ny.replace(/"/g, "'"); // som robottens egen FAQ-rensning: ingen dobbelte anførselstegn
  rap.felterOmskrevet = [...nyeFaq.keys()].filter((q) => q.felt).length;
  rap.faqOmskrevet = nyeFaq.size - rap.felterOmskrevet; rap.faqAfvist = afviste.filter((a) => a.q && !a.q.felt && !nyeFaq.has(a.q)).length;
  rap.faqAccordingEfter = rigtigeFaq.reduce((a, q) => a + antalAccording(q.answer), 0);
  const ud = krop + s.kilder;
  rap.accordingEfter = (ud.match(/\baccording to\b/gi) || []).length;
  return { md: ud, rap };
}
