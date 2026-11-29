// Måler læsbarhed (Flesch Reading Ease) på artiklerne.
//
// 60-70 er "plain English" — det de fleste voksne læser ubesværet. Under 50
// kræver en uddannelse; over 80 er børnebogsniveau.
//
// Formlen: 206.835 - 1.015*(ord/sætninger) - 84.6*(stavelser/ord)
// To ting driver den: lange sætninger og lange ord. Ingen af delene er onde i
// sig selv, men tilsammen gør de en tekst tung.
//
// Stavelsestælling er et skøn — engelsk har ingen enkel regel. Heuristikken
// nedenfor rammer inden for et par procent på almindelig prosa, og det er
// præcist nok til at se om vi ligger på 45 eller 65.
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'src/content/videos';

// Rettet 29/11-2026: den gamle talte ca. 170 af 430 ord i test-readability.mjs forkert, næsten altid for højt ("information" 5,
// "security" 4, "year" 2). Den lagde én til for hvert "ea"/"io" (også i read, -tion), talte stumt e i -es/-ed med
// og havde -le-reglen vendt om. Prøves mod en facitliste i test-readability.mjs.
// Ord, reglerne ikke kan ramme. De hyppigste undtagelser.
const FACIT = { area: 3, areas: 3, idea: 3, ideas: 3, real: 1, really: 2, reality: 4, realities: 4, realize: 3, create: 2, creates: 2, created: 3,
  people: 2, business: 2, businesses: 3, every: 2, everything: 3, everyone: 3, everyday: 3, being: 2, experience: 4, experiences: 5, science: 2, quiet: 2, client: 2, clients: 2,
  fuel: 2, trial: 2, trials: 2, something: 2, sometimes: 2, someone: 2, somewhere: 2, therefore: 2, themselves: 2, maybe: 2, argue: 2, argued: 2, colleagues: 2, buyer: 2, buyers: 2, framework: 2, frameworks: 2, firewall: 2, firewalls: 2, safety: 2,
  society: 4, variety: 4, scientist: 3, scientists: 3, algorithm: 4, algorithms: 4, moreover: 3, museum: 3, fluid: 2, nuclear: 3, linear: 3, rhythm: 2 };

function delord(o) {
  if (Object.hasOwn(FACIT, o)) return FACIT[o];
  if (o.length <= 2) return 1;
  // -tion, -sion, -cial, -tial, -cious: én stavelse.
  o = o.replace(/(t|s|c|g)io(n|us)/g, '$1o$2').replace(/(c|t)ia(l|n)/g, '$1a$2').replace(/cien(t|c)/g, 'cen$1');
  o = o.replace(/([a-z]i)ll?ion/, '$1llon');                       // million = 2
  o = o.replace(/ically$/, 'icly').replace(/(g|q)u(e|es|ed)$/, '$1$2');  // typically = 3, unique = 2
  // Stumt e: -es (ikke efter s, z, x, ch, sh, c, g), -ed (ikke efter t, d), -e, og e foran -ly/-ment/-ful/-less.
  if (!/(s|z|x|ch|sh|c|g)es$/.test(o) && !/[^aeiouy]les$/.test(o)) o = o.replace(/([^aeiouy])es$/, '$1s');
  if (!/([td]|[^aeiouylr]l)ed$/.test(o)) o = o.replace(/([^aeiouy])ed$/, '$1d');
  if (!/[^aeiouy]le$/.test(o)) o = o.replace(/([^aeiouy]|u)e$/, (m, a) => (a === 'u' ? m : a));
  o = o.replace(/(?<![aeiouy]l)e(ly|ment|ments|ful|fully|less)$/, (m, b) => b).replace(/ware(?=[a-z])/, 'war');
  let n = (o.match(/[aeiouy]+/g) || []).length;
  // Vokalpar, der udtales som to stavelser: media, video, various, manual, create, doing, science.
  n += (o.match(/ia|io|eo(?!us)|iu|(?<![qg])ua(?!r)|crea(?=t)|rea(?=l[aiy])|[aeiouy]ing$|[aeo]y[aeou]|[^aeiouycgt]ie(?=n[ct])|uou|nuit|thea/g) || []).length;
  return Math.max(1, n);
}

export function stavelser(ord) {
  // "real-world" og "AI's" deles, så hver del tælles for sig.
  const dele = ord.toLowerCase().replace(/['’](s|t|re|ve|ll|d|m)\b/g, '').split(/[^a-z]+/).filter(Boolean);
  return dele.reduce((s, d) => s + delord(d), 0);
}

// Hverdagsord i stedet for lange ord (29/11-2026, Jacobs ja til regel D og E). Sendes til modellen som eksempler,
// aldrig som maskinel udskiftning. Samme ordklasse på begge sider - se læren ved TUNGE_ORD nedenfor.
export const HVERDAGSORD = 'use, not utilize; test, not evaluate; run, not execute; people, not individuals; show, not demonstrate';

// Før/efter-eksempler (29/11-2026). Målt: tre rigtige afsnit omskrevet i hånden på denne måde gik fra klassetrin 11,8 / 18,4 /
// 12,6 til 4,3 / 8,0 / 6,8 - emnets egne ord blev stående. 9. klasse kan altså nås; det kræver nye sætninger, ikke kun
// kortere ord. Eksemplerne er bevidst uden tal og kilder, så modellen ikke kan låne fakta fra dem.
export const FOER_EFTER = [
  ['The device lacks mechanical cooling fans, and intense heat indicates heavy computational stress.', 'The phone has no fan. If it gets very hot, it is working hard.'],
  ['These professionals keep essential systems running safely across private corporations, healthcare institutions, and government agencies.', 'They keep systems safe at firms, hospitals and public offices.'],
  ['Leading technology companies operate working quantum processors built from physical matter.', 'Big tech firms run quantum computers that work today.'],
];
export const eksempler = () => FOER_EFTER.map(([f, e]) => `HARD: "${f}" EASY: "${e}"`).join(' ');
// Artiklens egne tunge ord (E): mindst 4 stavelser, brugt mindst 2 gange, de hyppigste først. Ord fra overskrifter og
// læserens spørgsmål tælles ikke med (folk søger på dem), og heller ikke navne eller fx "AI-powered" med stort.
// Sitets fagord bliver stående, også når de ikke står i en overskrift.
const FAGORD = new Set('security cybersecurity artificial intelligence technology technologies algorithm algorithms database databases authentication authorization vulnerability vulnerabilities virtualization cryptography cryptographic cryptocurrency cryptocurrencies decentralized decentralization blockchain generative autonomous architecture computational processor processors university universities experimental experiment experiments variables mathematical monetization demonetization regulatory regulation regulations historical original energy'.split(' '));
export function tungeOrd(md, spoergsmaal = '', maks = 10) {
  const tekst = md.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---/, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\S+/g, ' ');
  const linjer = tekst.split(/\r?\n/);
  const holdes = new Set((linjer.filter((l) => /^\s*#/.test(l)).join(' ') + ' ' + spoergsmaal).toLowerCase().match(/[a-z]+/g) || []);
  const antal = new Map();
  for (const l of linjer) {
    if (/^\s*[#|]/.test(l)) continue;
    for (const w of l.match(/(?<![A-Za-z-])[a-z]{6,}(?![A-Za-z-])/g) || []) if (!holdes.has(w) && !FAGORD.has(w) && stavelser(w) >= 4) antal.set(w, (antal.get(w) || 0) + 1);
  }
  return [...antal].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, maks).map(([w]) => w);
}

export function flesch(tekst) {
  // Markdown-støj væk: overskrifter, links, punktopstilling, fed skrift.
  const ren = tekst
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>]/g, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .trim();

  const saetninger = (ren.match(/[.!?]+(?=\s|$)/g) || []).length || 1;
  const ord = ren.split(/\s+/).filter((w) => /[a-z]/i.test(w));
  if (!ord.length) return null;
  const stav = ord.reduce((s, w) => s + stavelser(w), 0);

  return {
    score: 206.835 - 1.015 * (ord.length / saetninger) - 84.6 * (stav / ord.length),
    // Flesch-Kincaid klassetrin: samme to input, oversat til amerikansk
    // skoletrin. 8 betyder at en typisk 13-14-årig kan læse teksten.
    // Mere brugbart end scoren, fordi det siger noget konkret om hvem.
    klassetrin: 0.39 * (ord.length / saetninger) + 11.8 * (stav / ord.length) - 15.59,
    ordPrSaetning: ord.length / saetninger,
    stavPrOrd: stav / ord.length,
    ord: ord.length,
  };
}

// Latinsk fyld med almindelige alternativer.
//
// Fagord kan ikke laves om — "authentication" og "infrastructure" hedder det
// de hedder. Men det meste af en artikel er ikke fagord; det er bindeled, og
// dér ligger gevinsten. "shows promise" er både kortere OG klarere end
// "demonstrates significant potential".
//
// Ordklassen SKAL bevares. Listen sendes som instruktion til modellen, og
// den bytter mekanisk. Da "capabilities" stod som 'what it can do' skrev
// den "AI what it can do" og "Offline what it can do" — 31 artikler, og alle
// automatiske kontroller bestod. Substantiv byttes til substantiv, adverbium
// til adverbium. En sætning kan aldrig stå i stedet for et ord.
export const TUNGE_ORD = {
  utilize: 'use', utilizes: 'uses', utilizing: 'using',
  approximately: 'about', additionally: 'also', furthermore: 'and',
  facilitate: 'help', facilitates: 'helps', demonstrates: 'shows',
  individuals: 'people', numerous: 'many', substantial: 'large',
  significant: 'major', significantly: 'greatly',
  implementation: 'setup', capabilities: 'abilities',
  functionality: 'features', methodologies: 'methods',
  subsequently: 'then', consequently: 'so', nevertheless: 'but',
  encompasses: 'covers', necessitates: 'needs', predominantly: 'mostly',
  ultimately: 'in the end', comprehensive: 'complete', optimal: 'best',
  leverage: 'use', leveraging: 'using', initiatives: 'efforts',
};
