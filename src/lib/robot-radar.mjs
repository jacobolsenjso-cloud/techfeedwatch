// Logikken bag /tools/ai-bot-radar (27/12-2026). Kører i node (hent-robotlister.mjs, siden, test-robot-radar.mjs) og i browseren.
import { ROBOTTER, LISTENAVN } from './robot-tjek.mjs';

// Rækkefølgen er pladsen på radaren, med uret fra toppen. "robotFirma" er firmanavnet i ROBOTTER.
// Kun fakta og ingen karakterer: vi taler ikke ned om nogen.
export const FIRMAER = [
  { id: 'openai', navn: 'OpenAI', robotFirma: 'OpenAI', lister: ['gptbot', 'oai-searchbot', 'chatgpt-user'], hvad: 'One official list for each bot' },
  { id: 'anthropic', navn: 'Anthropic', robotFirma: 'Anthropic', lister: ['anthropic'], hvad: 'One official list shared by all its bots' },
  { id: 'google', navn: 'Google', robotFirma: 'Google', lister: ['google', 'google-saerlig', 'google-bruger', 'google-agent'], hvad: 'Official lists by type of crawler' },
  { id: 'microsoft', navn: 'Microsoft', robotFirma: 'Microsoft', lister: ['bingbot'], hvad: 'Official list for Bingbot' },
  { id: 'apple', navn: 'Apple', robotFirma: 'Apple', lister: ['applebot'], hvad: 'Official list for Applebot' },
  { id: 'perplexity', navn: 'Perplexity', robotFirma: 'Perplexity', lister: ['perplexitybot', 'perplexity-user'], hvad: 'One official list for each bot' },
  { id: 'amazon', navn: 'Amazon', robotFirma: 'Amazon', lister: ['amazonbot', 'amzn-searchbot', 'amzn-user'], hvad: 'One official list for each bot' },
  { id: 'mistral', navn: 'Mistral', robotFirma: 'Mistral', lister: ['mistral-user', 'mistral-index'], hvad: 'Official lists for two of its three bots' },
  { id: 'duckduckgo', navn: 'DuckDuckGo', robotFirma: 'DuckDuckGo', lister: ['duckassistbot'], hvad: 'Official list for DuckAssistBot' },
  { id: 'commoncrawl', navn: 'Common Crawl', robotFirma: 'Common Crawl', lister: ['ccbot'], hvad: 'Official list for CCBot' },
  { id: 'meta', navn: 'Meta', robotFirma: 'Meta', lister: [], hvad: 'No official list per bot found', note: 'Meta documents its bots by name. Visits can be compared with Meta\'s own network (AS32934), but that does not show which bot it is.' },
  { id: 'grok', navn: 'Grok', robotFirma: 'xAI (SpaceXSI)', lister: [], hvad: 'No official list per bot found', note: 'We found no official crawler name or address list for the Grok chatbot. The company does publish addresses for Grok Build, but they belong to agents that customers have built.' },
];
// Kun disse lister kommer i ændringsloggen. Metas og Cloudflares netværk, Googles kunder og Grok Build handler ikke om en bestemt robot.
export const I_LOGGEN = FIRMAER.flatMap((f) => f.lister);
export const listeNavn = (id) => LISTENAVN[id] || id;
export const firmaFor = (id) => FIRMAER.find((f) => f.lister.includes(id));

// ---------- Ændringer ----------
const VIS_ADRESSER = 6;
// Forskellen på to udgaver af samme liste, eller null. Kun de første adresser gemmes, så loggen forbliver lille.
export function findAendring(id, foer, nu, dag) {
  if (!foer || !I_LOGGEN.includes(id)) return null;
  const gamle = new Set(foer.praefikser), nye = new Set(nu.praefikser);
  const til = nu.praefikser.filter((p) => !gamle.has(p)), fra = foer.praefikser.filter((p) => !nye.has(p));
  if (!til.length && !fra.length) return null;
  return { dag, id, til: til.length, fra: fra.length, antal: nu.praefikser.length, tilAdr: til.slice(0, VIS_ADRESSER), fraAdr: fra.slice(0, VIS_ADRESSER) };
}
export const MAKS_LOG = 1000;
// Nyeste først.
export const laegILog = (log, nye) => [...nye, ...log].sort((a, b) => (a.dag < b.dag ? 1 : a.dag > b.dag ? -1 : 0)).slice(0, MAKS_LOG);

const antal = (n) => `${n.toLocaleString('en-US')} address range${n === 1 ? '' : 's'}`;
export function aendringTekst(a) {
  if (a.til && a.fra) return `${antal(a.til)} added, ${a.fra.toLocaleString('en-US')} removed`;
  return a.til ? `${antal(a.til)} added` : `${antal(a.fra)} removed`;
}

// ---------- Datoer og radarens afstande ----------
const DAG = 86400000;
export const dageSiden = (dato, idag) => Math.max(0, Math.round((Date.parse(idag) - Date.parse(dato)) / DAG));
export const visDato = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
// Fra 0 (midten) til 1 (kanten). Logaritmisk, så forskellen på i går og sidste uge også kan ses. Over et år ligger yderst.
export const afstand = (dage) => (dage > 365 ? 0.95 : 0.3 + 0.56 * (Math.log(1 + dage) / Math.log(366)));
export const RINGE = [[7, '1 week'], [30, '1 month'], [365, '1 year']];

// ---------- Oversigten ----------
export function aabenhed(f) {
  const robotter = ROBOTTER.filter((r) => r.firma === f.robotFirma && !r.kontrol);
  return {
    robotter: robotter.length,
    medListe: robotter.filter((r) => r.liste).length,
    foelger: robotter.filter((r) => r.respekterer === true).map((r) => r.token),
    maaske: robotter.filter((r) => r.respekterer === false).map((r) => r.token),
    ukendt: robotter.some((r) => r.respekterer === null),
  };
}
// Hvornår blev listerne sidst læst? "seneste" er nyeste vellykkede tjek, "bagud" er de lister, der ikke kunne læses den dag.
export function tjekStatus(tjekket) {
  const seneste = Object.values(tjekket).sort().at(-1);
  return { seneste, bagud: Object.entries(tjekket).filter(([, d]) => d !== seneste).map(([id, d]) => ({ id, dag: d })) };
}
