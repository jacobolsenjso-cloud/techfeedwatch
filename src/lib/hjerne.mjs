// Jacobs hjerne (trin 5 af robot-koblingen, 21/10-2026): læser mappen _hjerne
// (workflowet henter den fra det PRIVATE repo jacob-hjerne med en læsenøgle) og
// bygger den stemme-blok, skriveprompten i add-video.mjs får.
//
// BREMSEN (Jacobs ja 21/10): holdninger kommer kun med, når artiklens emne
// rammer et afsnit i emner.md - og prompten må højst skrive ÉT kort
// perspektivafsnit pr. artikel (25/10, Jacob: "mere plads, men kun der hvor det giver mening":
// 3-6 sætninger, før 2-4). Rammer intet, får prompten kun stilen.
// Findes _hjerne ikke (lokal kørsel, manglende nøgle), returnerer laesHjerne null - og
// siden 25/10 skriver robotten så INGEN artikel (add-video.mjs/omskriv-gamle.mjs stopper).
import { lasJsonListe } from './sammenhaeng.mjs';
import fs from 'node:fs';

const DIR = process.env.HJERNE_DIR || '_hjerne';

// Læser hjernefilerne. null = ingen hjerne (robotten kører som før).
export function laesHjerne() {
  try {
    const l = (f) => { try { return fs.readFileSync(`${DIR}/${f}`, 'utf8').replace(/\r\n/g, '\n').trim(); } catch { return ''; } };
    const hjerne = { core: l('core.md'), voice: l('voice.md'), beliefs: l('beliefs.md'), emner: l('emner.md'), erfaringer: l('erfaringer.md') };
    return (hjerne.voice || hjerne.emner || hjerne.core) ? hjerne : null;
  } catch { return null; }
}

// Finder de afsnit i emner.md, hvis emneord optræder i artiklens emne/spørgsmål/titel.
// Hvert afsnit står som "- **<Emne> (nøgleord, nøgleord …):** ...". Emneordet deles i ord
// (mindst 4 tegn; "tech" og "computing" er for generelle), og hele emnenavnet prøves også.
// 23/10: parenteser deler nu også ord — før klæbede "(" til første og ")" til sidste
// nøgleord ("(education", "certification)"), så netop de to aldrig matchede. Målt 23/10:
// to artikler (iphone-sikkerhed, programming libraries) fik "kun stil", fordi
// overskrifterne manglede engelske nøgleord — de er samtidig føjet til emner.md.
export function emneAfsnit(hjerne, tekst) {
  if (!hjerne?.emner) return [];
  const t = String(tekst || '').toLowerCase();
  const FOR_GENERELLE = new Set(['tech', 'computing', 'money', 'building']);
  const ud = [];
  const alleLinjer = hjerne.emner.split('\n');
  for (let li = 0; li < alleLinjer.length; li++) {
    const linje = alleLinjer[li];
    const m = linje.match(/^- \*\*(.+?):?\*\*/);
    if (!m) continue;
    // 26/10: underpunkter ("  - ...") under emnet hører med - flere pointer pr. emne giver
    // robotten noget at vælge imellem, så de samme få eksempler ikke gentages.
    const under = [];
    for (let j = li + 1; j < alleLinjer.length && /^\s+- /.test(alleLinjer[j]); j++) under.push(alleLinjer[j].trimEnd());
    const navn = m[1].toLowerCase();
    const alle = navn.split(/[\s/&,()-]+/).filter((o) => o && !FOR_GENERELLE.has(o));
    // Ord på 4+ tegn matches som før (også "agents" i "agentic"). 25/10: korte forkortelser
    // ("ai", "ar", "vr", "seo") matches nu som HELE ord - før blev de aldrig fundet, og 104 af
    // 457 artikler (fx "how does ai affect seo") fik kun stilen, ingen holdninger.
    const lange = alle.filter((o) => o.length >= 4);
    // Korte ord KUN fra den engelske nøgleordsliste i parentesen - ikke fra de danske navne
    // ("Kodning med AI" ville ellers ramme alle AI-artikler og skubbe det rigtige emne ud).
    const noegle = (navn.match(/\(([^)]*)\)/)?.[1] || '').split(/[\s,]+/);
    const korte = noegle.filter((o) => o.length >= 2 && o.length <= 3 && /^[a-z]+$/.test(o));
    if (t.includes(navn) || lange.some((o) => t.includes(o)) || korte.some((o) => new RegExp(`\\b${o}\\b`).test(t))) ud.push([linje.trim(), ...under].join('\n'));
  }
  // Det brede "AI & Tech" sidst, så et mere præcist emne (SEO, kodning, agenter) får pladsen først.
  ud.sort((a, b) => Number(/^- \*\*AI & Tech/.test(a)) - Number(/^- \*\*AI & Tech/.test(b)));
  return ud.slice(0, 2);
}

// Bygger blokken til skriveprompten. Stilen er altid med; holdninger (og
// erfaringer som baggrund) kun når emnet rammer. Teksterne er på dansk -
// blokken siger det, og at artiklen forbliver på engelsk.
export function stemmeBlok(hjerne, tekst) {
  if (!hjerne) return '';
  const holdninger = emneAfsnit(hjerne, tekst);
  const dele = [`SITE OWNER'S VOICE (the owner's own notes, written in Danish - the article stays in English):`];
  // 25/10: core.md (hvem Jacob er, kildekritik, opslagsværk) blev læst, men aldrig brugt. Nu altid med.
  if (hjerne.core) dele.push(`Who the owner is and why the site exists - let it shape the angle and tone:\n${hjerne.core.slice(0, 6000)}`);
  if (hjerne.voice) dele.push(`Style ideals - follow the spirit, not the wording:\n${hjerne.voice.slice(0, 6000)}`);
  if (holdninger.length) {
    dele.push(`OWNER'S STATED POSITIONS that concern this article's topic:\n${holdninger.join('\n')}`);
    // 25/10: beliefs.md blev heller aldrig brugt; erfaringer blev klippet ved 2.500 af 4.053 tegn.
    // 17/12-2026 (Jacobs ja): 8.000 -> 12.000 tegn. Filen var vokset til 9.700, og de nyeste noter står nederst,
    // så Blogger-historien (dikteret 17/12) blev skåret helt af.
    if (hjerne.beliefs) dele.push(`OWNER'S GENERAL POSITIONS (use only where one genuinely bears on this topic):\n${hjerne.beliefs.slice(0, 4000)}`);
    if (hjerne.erfaringer) dele.push(`OWNER'S OWN EXPERIENCE (background - use only what is stated, never invent more):\n${hjerne.erfaringer.slice(0, 12000)}`);
    // 25/10 (Jacob): ejerens stemme får sit EGET faste afsnit sidst ("My take", minHoldningPrompt nedenfor).
    // Brødteksten bruger holdningerne til vinkel og eksempler, men skriver ikke i første person.
    dele.push(`Let the owner's positions and experience shape the article's angle, emphasis and examples where they genuinely fit. Do NOT write first-person content in the article body - the owner's own short section is added separately at the end. Never mention AdSense or the owner's private life.`);
  } else {
    dele.push(`No stated position matches this topic: write NO first-person content (rule 18 applies in full).`);
  }
  return dele.join('\n    ');
}

// ===== Jacobs stemme flettet ind (25/10-2026) =====
// Først en "My take"-boks sidst i artiklen - Jacob: "ser latterligt ud ... find en anden løsning".
// Nu: ét almindeligt afsnit (3-6 sætninger, første person) UDEN overskrift og boks, sat ind sidst i
// den sektion, hvor hans holdning passer bedst - som en klummeskribent, der giver sin mening undervejs.
// 7/11 ("mindre skridt"): modellen vælger også det afsnit, stemmen skal stå efter ("after"), så den kan stå
// midt i en sektion; og der må komme én ekstra bemærkning på én sætning. Se fletIndHoldning.
export function minHoldningPrompt(hjerne, emneTekst, artikel, spoergsmaal, seneste = []) {
  const holdninger = emneAfsnit(hjerne, emneTekst);
  if (!hjerne || !holdninger.length) return null;
  const brod = String(artikel).split(/\n## Sources\s*\n/)[0];
  const overskrifter = (brod.match(/^## .+$/gm) || []).map((h) => h.replace(/^## /, '').trim());
  return `You add the site owner's own voice to an article that answers "${spoergsmaal}". He runs TechFeedWatch. Below are his own notes in Danish (who he is, his style, his positions, his experience) and the finished article. Write in English.

TASK
Write his view in the FIRST PERSON as 2 or 3 SHORT paragraphs (2-3 sentences each), and for each choose the article section where it fits most naturally - different sections, so his voice appears where it matters, not in one block. You may add ONE extra short remark of a single sentence where a quick personal aside fits better than a paragraph.
For each item, also choose the exact paragraph in that section it should follow - the place where his view belongs, not automatically the end - and copy the first 8-12 words of that paragraph EXACTLY into "after". Pick the paragraph whose specific point he is reacting to - usually that is NOT the section's last paragraph; at least one item must sit BETWEEN two paragraphs of its section (in a section with 3 or more paragraphs), so his view runs through the article instead of closing each section. Never choose the first paragraph of the article, and never choose a paragraph that ends with a colon (it introduces a list or table). Each item is inserted as an ordinary paragraph right after that one - no heading, no box - so it must read as a natural part of the article's flow and pick up what that paragraph just said.

RULES
- Each paragraph 2-3 short sentences (5-8 sentences in total at most). Plain words, calm and conversational - as if explaining over a cup of coffee. Never aggressive, never preachy, never selling anything.
- Each paragraph must connect to what its section just said, then add what HE thinks and why - and, only where it truly fits, a lesson from his own experience (safety, crypto, AI tools, being hacked ...). Never boast.
- His notes are a COMPASS for how he thinks and talks - not a list of lines to insert. Express his view in NEW words that fit this exact article. Use at most ONE concrete example or story from his notes in the whole piece, and only where it fits that section precisely. Idioms quoted in his notes are only examples of his tone - never copy them.
- Use ONLY what his notes state. Never invent experiences, details, numbers, dates or names. Do not mention employers, places, his age, family, partner or private life.
- Never mention AdSense, Google rejecting his site, or anything about his site being rejected.${seneste.length ? `
- His voice already appears in other recent articles (below). Do NOT reuse their stories, examples, idioms or phrasing.${overbrugte(seneste).length ? ` These are used up for now - do not use them at all: ${overbrugte(seneste).join('; ')}.` : ''}${slidteVendinger(seneste).length ? `
- WORN PHRASES - these already appear in several of his recent paragraphs. Do NOT use them or close variants; if the idea fits, say it in completely new words: ${slidteVendinger(seneste).map((v) => `"${v}"`).join(', ')}.` : ''}` : ''}
- Do not repeat facts the article already gives. A number may only appear if the article already states it, with the same source.
${udenErfaring(hjerne).length ? `- He has NO personal experience with: ${udenErfaring(hjerne).map((e) => e.emne).join('; ')}. Never write that he watched, saw, used, tried, wore, played or built any of these - give his view on them instead.
` : ''}- Write only where his notes give him a real view or real experience. Never claim experience he does not have, and never write that he lacks experience ("I do not have personal experience with ...") - choose another section, or write fewer paragraphs.
- No headings, no lists, no quotation marks around the whole text, no sign-off.
- If nothing in his notes genuinely bears on this question, output exactly NONE.

Output ONLY a JSON array: [{"section": "<one heading copied exactly from the list>", "after": "<first 8-12 words of the paragraph it follows, copied exactly>", "text": "<the paragraph or remark>"}, ...] with 2-3 paragraphs in different sections (+ at most one single-sentence remark) - or NONE.

SECTION HEADINGS
${overskrifter.map((h) => `- ${h}`).join('\n')}

HIS NOTES
Who he is:
${(hjerne.core || '').slice(0, 6000)}

His style:
${(hjerne.voice || '').slice(0, 6000)}

His positions on this topic:
${holdninger.join('\n')}

His general positions:
${(hjerne.beliefs || '').slice(0, 4000)}

His experience:
${(hjerne.erfaringer || '').slice(0, 8000)}

${seneste.length ? `HIS RECENT PARAGRAPHS IN OTHER ARTICLES (do not repeat)
${seneste.slice(0, 20).map((x) => `- ${x}`).join('\n')}

` : ''}THE ARTICLE
${brod.slice(0, 14000)}`;
}

// 26/10 (Jacob): samme få historier og vendinger gik igen ("worth its weight in gold" i 3 af 4 artikler,
// Boeing/Volkswagen 2 af 4, AdSense-afslaget 2 af 4). Her findes hans seneste afsnit, så de ikke gentages.
const ANEKDOTER = {
  'Boeing/Volkswagen': /Boeing|Volkswagen/i,
  'being hacked (Facebook/Gmail)': /been hacked|hacked (myself|several|more than)|my Facebook|my Gmail/i,
  'his crypto wallets / crypto card': /my (own )?(crypto )?wallets?|wallets? (with|holding)|crypto card/i,
  '"worth its weight in gold"': /weight in gold|worth gold/i,
  '"better safe than sorry"': /safe than sorry/i,
  'crane operator / offshore work': /crane|oil platform|offshore|helicopter deck/i,
  '"push-button" tools': /push-button/i,
  '"over a cup of coffee"': /cup of coffee/i,
};
export function senesteStemmeAfsnit(dir = './src/content/videos', udenSlug = '', antal = 20) {
  const artikler = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    if (f === `${udenSlug}.md`) continue;
    const t = fs.readFileSync(`${dir}/${f}`, 'utf8').replace(/\r/g, '');
    if (!/^recipe:\s*3\b/m.test(t)) continue;
    const dato = t.match(/^(?:updated|rewrittenAt):\s*"([^"]+)"/m)?.[1] || t.match(/^date:\s*"([^"]+)"/m)?.[1] || '';
    const krop = t.slice(t.indexOf('\n---', 4) + 4).split(/\n## Sources\s*\n/)[0];
    const afsnit = krop.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && !/^[#|>\-*\d]/.test(x) && !/^["“]/.test(x) && /\b(I|I'm|I've|my|me)\b/.test(x.replace(/"[^"]*"|“[^”]*”/g, '')));
    if (afsnit.length) artikler.push({ dato, afsnit });
  }
  return artikler.sort((x, y) => y.dato.localeCompare(x.dato)).flatMap((x) => x.afsnit).slice(0, antal);
}
// Historier brugt i mindst 2 af de 10 seneste afsnit er "brugt op" for nu.
export function overbrugte(seneste) {
  const s10 = seneste.slice(0, 10);
  return Object.entries(ANEKDOTER).filter(([, re]) => s10.filter((x) => re.test(x)).length >= 2).map(([navn]) => navn);
}
// 27/10 (Jacob valgte A+B): vendinger, der går igen i hans seneste afsnit (2-4 ord i mindst 2 afsnit).
// Målt 27/10: "common sense" stod i 5 af de nyeste stemme-afsnit (hans note "brug sund fornuft" i
// core.md), og "I have no personal experience" gik igen - gaming-artiklen fik 3 afslag og ingen stemme.
// Nu får modellen listen FØR den skriver, så den siger det samme med nye ord.
const FYLDORD = new Set(('a an the and or but of to in on at for with by from as is are was were be been it its this that these those ' +
  'i me my i\'m i\'ve we you your he his they them their not no so if than then just very can will would should could do does have has had ' +
  'what when where which who how why there here about into over more most also only even really').split(' '));
const MENING = new Set(['i', 'my', 'me', "i'm", "i've", 'think', 'believe', 'view', 'in', 'opinion', 'feel']);
export function slidteVendinger(seneste = [], max = 12) {
  const ord = (x) => x.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  const taelling = new Map();
  for (const afsnit of seneste) {
    const w = ord(afsnit);
    const her = new Set();
    for (let n = 2; n <= 4; n++) for (let i = 0; i + n <= w.length; i++) her.add(w.slice(i, i + n).join(' '));
    for (const g of her) taelling.set(g, (taelling.get(g) || 0) + 1);
  }
  const kandidater = [...taelling].filter(([g, n]) => {
    if (n < 2) return false;
    const w = g.split(' ');
    const indhold = w.filter((x) => !FYLDORD.has(x));
    if (w.every((x) => MENING.has(x) || FYLDORD.has(x)) && !indhold.some((x) => !MENING.has(x))) return false; // "in my view", "i think"
    return indhold.length >= (w.length === 2 ? 2 : 1);
  }).sort((a, b) => b[1] - a[1] || b[0].split(' ').length - a[0].split(' ').length);
  const valgt = [];
  for (const [g] of kandidater) {
    if (valgt.some((v) => v.includes(g) || g.includes(v))) continue;
    valgt.push(g);
    if (valgt.length >= max) break;
  }
  return valgt;
}

// Fem ord i træk, der allerede står i et af de seneste afsnit = genbrugt formulering.
function genbrugtFrase(tekst, seneste) {
  const ord = (x) => x.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  const gamle = new Set(seneste.flatMap((x) => { const w = ord(x); return w.slice(0, -4).map((_, i) => w.slice(i, i + 5).join(' ')); }));
  const w = ord(tekst);
  for (let i = 0; i + 5 <= w.length; i++) { const g = w.slice(i, i + 5).join(' '); if (gamle.has(g)) return g; }
  return '';
}

// Sætter afsnittet ind i den valgte sektion. 7/11-2026 (Jacob valgte "mindre skridt"): lige efter det afsnit, modellen
// pegede på ("efter" = afsnittets første ord), så hans mening står dér, hvor den hører til - ikke altid sidst.
// Findes afsnittet ikke, eller er det en overskrift, liste, tabel eller en indledning med kolon: sidst i sektionen
// (før næste "## "). Findes sektionen ikke: som sidste afsnit før "## Sources". Returnerer den nye markdown.
const ensOrd = (t) => String(t || '').toLowerCase().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
export function fletIndHoldning(md, sektion, tekst, efter = '') {
  const linjer = String(md).replace(/\r\n/g, '\n').split('\n');
  const start = linjer.findIndex((l) => l.replace(/^## /, '').trim() === String(sektion || '').trim() && /^## /.test(l));
  let slut;
  if (start >= 0) {
    slut = linjer.findIndex((l, i) => i > start && /^## /.test(l));
    if (slut < 0) slut = linjer.length;
    const noegle = ensOrd(efter).split(' ').slice(0, 8).join(' ');
    if (noegle.split(' ').length >= 4) {
      for (let i = start + 1; i < slut; i++) {
        const l = linjer[i];
        if (!l.trim() || (i > start + 1 && linjer[i - 1].trim())) continue; // kun første linje i et afsnit
        if (/^\s*(#|\||[-*] |\d+\. |!\[|<)/.test(l) || !ensOrd(l).startsWith(noegle)) continue;
        let j = i; while (j + 1 < slut && linjer[j + 1].trim()) j++; // afsnittets sidste linje
        if (/:\s*$/.test(linjer[j])) break; // indleder en liste/tabel - stemmen må ikke skille dem ad
        linjer.splice(j + 1, 0, '', tekst.trim());
        return linjer.join('\n').replace(/\n{3,}/g, '\n\n');
      }
    }
  } else {
    slut = linjer.findIndex((l) => /^## Sources\s*$/.test(l));
    if (slut < 0) slut = linjer.length;
  }
  // Bag eventuelle tomme linjer, så afsnittet står lige efter sektionens sidste tekst.
  let i = slut; while (i > 0 && !linjer[i - 1].trim()) i--;
  linjer.splice(i, 0, '', tekst.trim());
  return linjer.join('\n').replace(/\n{3,}/g, '\n\n');
}

// Kontrollerer modellens afsnit. Returnerer { ok, tekst, grund }.
const PRIVAT = /\b(54|fifty-four|girlfriend|partner|wife|children|kids|Scotland|Zealand|Sj[æa]lland|Brabrand)\b/i;
const FIRMAER = /M[æa]e?rsk|Musikhus|Concert Hall of Aarhus|AarBus|Bang\s*&\s*Olufsen|DS Dental|Beumer|Terma|Semco|Keolis|Region Midtjylland/i;
// 25/10 kl. 21:33 (Jacob: "de afsnit er for lange ... der skal være flere afsnit"): 2-3 korte afsnit
// (2-3 sætninger hver) i hver sin sektion i stedet for ét langt. Returnerer { ok, dele:[{sektion,tekst}] }.
// 27/10 (Jacob valgte A+B): rens = true bruges efter 3 afslag. Så fjernes kun den sætning, der genbruger
// en formulering, så længe afsnittet beholder mindst 2 sætninger (ellers droppes kun det afsnit) - i stedet
// for at hele stemmen falder ud. Alle andre krav gælder uændret.
const INGEN_ERFARING = /\bI (?:do not|don't|did not|didn't|never|have never|haven't|have not)\b[^.]{0,30}\b(?:experience|expertise|an expert)\b|\bI(?:'?m| am) not (?:an? )?(?:expert|gamer|developer|programmer|coder|specialist|engineer)\b|\b(?:no|little|limited) (?:personal |hands-on |real )?experience\b|\bnot something I have (?:personal )?experience\b|\bI (?:do not|don't|never|rarely) (?:play (?:video |computer |PC )?games|game)\b/i; // 7/11: "I do not play games myself" (målt i gaming-testen)
// 9/11-2026 (målt i AR-artiklen 9/11: "While I have watched headsets help individuals tackle anxiety" - opdigtet;
// noterne siger "ingen egen erfaring" med AR/VR). Emner i emner.md, hvis linje siger "ingen egen erfaring", giver
// en liste af nøgleord. Et afsnit, der påstår egen erfaring ("I have watched/used/tried ...") OG nævner et af de
// nøgleord, afvises. Reglen ligger i koden, så den ikke afhænger af, at modellen husker det.
export function udenErfaring(hjerne) {
  return String(hjerne?.emner || '').split('\n').map((l) => l.match(/^- \*\*(.+?)\s*\(([^)]*)\):?\*\*(.*)$/)).filter((m) => m && /ingen egen erfaring/i.test(m[3]))
    .map((m) => ({ emne: m[1].trim(), ord: m[2].split(',').map((o) => o.trim().toLowerCase()).filter((o) => o.length >= 2) }));
}
const PAASTAAET_ERFARING = /\bI(?:'ve| have| had)? (?:personally |actually |already |once |often )?(?:watched|seen|used|tried|tested|worn|owned|played|built|assembled|experienced|set up)\b|\b(?:in my (?:own )?experience|from my own use|when I (?:used|tried|wore|played|built))\b/i;
export function opdigtetErfaring(tekst, emner = []) {
  if (!PAASTAAET_ERFARING.test(tekst)) return '';
  const lav = String(tekst).toLowerCase();
  const hit = emner.find((e) => e.ord.some((o) => new RegExp(`\\b${o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lav)));
  return hit ? hit.emne : '';
}
export function tjekMinHoldning(svar, artikel, seneste = [], { rens = false, hjerne = null } = {}) {
  const ingenErf = udenErfaring(hjerne);
  const raa = String(svar || '').trim();
  if (!raa || /^NONE\b/i.test(raa)) return { ok: false, grund: 'ingen holdning passer til emnet' };
  // 6/11: lasJsonListe tåler rå linjeskift i strengene (ellers faldt stemmen ud på "Bad control character").
  const j = lasJsonListe(raa);
  if (!Array.isArray(j) || !j.length) return { ok: false, grund: 'svaret var ikke en JSON-liste med section/text' };
  const brod = String(artikel);
  const dele = [];
  let renset = 0;
  let enkelte = 0; // 7/11: højst én kort bemærkning på én sætning - resten er afsnit på 2-3 sætninger
  for (const x of j.slice(0, 4)) {
    let t = String(x?.text || '').trim().replace(/^["“]|["”]$/g, '').replace(/^#+.*\n/, '').replace(/\s*\n+\s*/g, ' ').trim();
    const sektion = String(x?.section || '').trim();
    if (!t) continue;
    // 5/11-2026 (samme regel som techmediaarch 31/10): "Jeg har ingen erfaring med ..." lyder svagt midt i en
    // artikel - målt 5/11 i gaming-artiklen ("I have no experience building PCs myself"). Afsnittet springes over.
    if (INGEN_ERFARING.test(t)) continue;
    const opdigtet = opdigtetErfaring(t, ingenErf);
    if (opdigtet) return { ok: false, grund: `påstår egen erfaring med ${opdigtet}, som han ikke har - skriv hans holdning i stedet` };
    let ss = t.split(/(?<=[.!?])\s+/).filter((y) => y.split(/\s+/).length >= 3);
    if (ss.length < 1 || ss.length > 3) return { ok: false, grund: `et afsnit har ${ss.length} sætninger (skal være 2-3)` };
    if (rens && genbrugtFrase(t, seneste)) {
      const rene = ss.filter((s) => !genbrugtFrase(s, seneste));
      if (rene.length < 2 || genbrugtFrase(rene.join(' '), seneste)) continue; // dette afsnit droppes
      ss = rene; t = rene.join(' '); renset++;
    }
    if (PRIVAT.test(t)) return { ok: false, grund: 'privat oplysning' };
    if (FIRMAER.test(t)) return { ok: false, grund: 'firmanavn' };
    if (/AdSense|rejected my (site|blog|application)/i.test(t)) return { ok: false, grund: 'AdSense-historien må ikke stå i artikler' };
    const frase = genbrugtFrase(t, seneste);
    if (frase) return { ok: false, grund: `genbrugt formulering: "${frase}"` };
    const opbrugt = overbrugte(seneste).find((navn) => ANEKDOTER[navn].test(t));
    if (opbrugt) return { ok: false, grund: `historien er brugt op for nu: ${opbrugt}` };
    const nyeTal = [...t.matchAll(/\d[\d,.]*/g)].map((m) => m[0].replace(/[.,]$/, '')).filter((n) => !brod.includes(n));
    if (nyeTal.length) return { ok: false, grund: `tal, artiklen ikke har: ${nyeTal.join(', ')}` };
    if (dele.some((d) => d.sektion === sektion)) continue; // højst ét afsnit pr. sektion
    if (ss.length === 1 && ++enkelte > 1) continue; // en ekstra én-sætnings-bemærkning droppes
    dele.push({ sektion, tekst: t, efter: String(x?.after || '').trim() });
  }
  if (!dele.length) return { ok: false, grund: 'ingen brugbare afsnit' };
  const historier = Object.entries(ANEKDOTER).filter(([, re]) => dele.some((d) => re.test(d.tekst))).map(([navn]) => navn);
  if (historier.length > 1) return { ok: false, grund: `${historier.length} af hans historier i samme artikel (højst 1): ${historier.join(', ')}` };
  if (!dele.some((d) => /\b(I|I'm|I've|my|me)\b/.test(d.tekst))) return { ok: false, grund: 'ikke i første person' };
  return { ok: true, dele, renset };
}
