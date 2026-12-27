// node hent-robotlister.mjs - henter AI-firmaernes egne IP-lister til /tools/ai-bot-verifier (27/12-2026).
// Skriver src/data/robotlister.json. Fejler en liste, beholdes den gamle udgave af netop den med sin gamle dato,
// og scriptet slutter med fejlkode 1. Uændrede lister giver en uændret fil, så siden ikke bygges om uden grund.
// "hentet" er den dag, vi så den udgave første gang. Hvornår vi sidst TJEKKEDE listen, står i robotlister-tjek.json.
// Nye og fjernede adresser skrives i robotlister-log.json, som /tools/ai-bot-radar viser. Kører dagligt (hent-robotlister.yml).
import fs from 'node:fs';
import { laesIp } from './src/lib/robot-tjek.mjs';
import { findAendring, laegILog } from './src/lib/robot-radar.mjs';

const FIL = new URL('./src/data/robotlister.json', import.meta.url);
const TJEK = new URL('./src/data/robotlister-tjek.json', import.meta.url);
const LOG = new URL('./src/data/robotlister-log.json', import.meta.url);
const G = 'https://developers.google.com/static/crawling/ipranges/';
const A = 'https://amzndevresources.com/amazonbot/';
// mindst: færre præfikser end det er tegn på en ødelagt hentning.
const KILDER = [
  ['gptbot', 'https://openai.com/gptbot.json', 3],
  ['oai-searchbot', 'https://openai.com/searchbot.json', 3],
  ['chatgpt-user', 'https://openai.com/chatgpt-user.json', 20],
  ['anthropic', 'https://claude.com/crawling/bots.json', 1],
  ['perplexitybot', 'https://www.perplexity.ai/perplexitybot.json', 1],
  ['perplexity-user', 'https://www.perplexity.ai/perplexity-user.json', 1],
  ['google', G + 'common-crawlers.json', 50],
  ['google-saerlig', G + 'special-crawlers.json', 20],
  ['google-bruger', G + 'user-triggered-fetchers-google.json', 20],
  ['google-agent', G + 'user-triggered-agents.json', 1],
  ['google-kunder', G + 'user-triggered-fetchers.json', 50],
  ['bingbot', 'https://www.bing.com/toolbox/bingbot.json', 5],
  ['applebot', 'https://search.developer.apple.com/applebot.json', 3],
  ['mistral-user', 'https://mistral.ai/mistralai-user-ips.json', 1],
  ['mistral-index', 'https://mistral.ai/mistralai-index-ips.json', 1],
  ['amazonbot', A + 'amazonbot-ip-addresses.json', 50],
  ['amzn-searchbot', A + 'searchbot-ip-addresses.json', 50],
  ['amzn-user', A + 'amznuser-ip-addresses.json', 50],
  ['duckassistbot', 'https://duckduckgo.com/duckassistbot.json', 50],
  ['ccbot', 'https://index.commoncrawl.org/ccbot.json', 1],
  ['grok-build', 'https://docs.grok.com/build/agents-window/agent-sdk/egress-ips.json', 5],
  // Metas netværk, som RIPE ser det på internettet. Meta har ikke selv en liste pr. robot.
  ['meta-net', 'https://stat.ripe.net/data/announced-prefixes/data.json?resource=AS32934', 50],
  // Ikke robotter: bag Cloudflare står Cloudflares adresse i loggen i stedet for den besøgendes.
  ['cloudflare', 'https://api.cloudflare.com/client/v4/ips', 10],
];

export function praefikser(id, d) {
  if (id === 'grok-build') return Object.values(d.agentSdk).flat();
  if (id === 'meta-net') return d.data.prefixes.map((p) => p.prefix);
  if (id === 'cloudflare') return [...d.result.ipv4_cidrs, ...d.result.ipv6_cidrs];
  return d.prefixes.map((p) => p.ipv4Prefix || p.ipv6Prefix);
}

const laesJson = (fil, ellers) => (fs.existsSync(fil) ? JSON.parse(fs.readFileSync(fil, 'utf8')) : ellers);
const gammel = laesJson(FIL, { lister: {} });
const tjek = laesJson(TJEK, { tjekket: {} });
const aendringer = [];
const idag = new Date().toISOString().slice(0, 10);
const fejl = [];
const hentet = await Promise.all(KILDER.map(async ([id, kilde, mindst]) => {
  const foer = gammel.lister[id];
  try {
    const svar = await fetch(kilde, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; list-updater)' }, signal: AbortSignal.timeout(30000) });
    if (!svar.ok) throw new Error('HTTP ' + svar.status);
    const d = await svar.json();
    const p = [...new Set(praefikser(id, d))].sort();
    const daarlig = p.find((x) => { const [ip, l] = String(x).split('/'); const v = laesIp(ip); return !v || (l !== undefined && !(Number(l) >= 8 && Number(l) <= v.bits.length)); });
    if (daarlig !== undefined) throw new Error('ugyldigt præfiks: ' + daarlig);
    if (p.length < mindst) throw new Error(`kun ${p.length} præfikser`);
    tjek.tjekket[id] = idag;
    // Kun firmaets egen dato (creationTime). Meta-data har ingen, for RIPE måler løbende.
    const dato = /^\d{4}-\d{2}-\d{2}/.exec(d.creationTime || '')?.[0] || null;
    if (foer && foer.dato === dato && JSON.stringify(foer.praefikser) === JSON.stringify(p) && foer.kilde === kilde) return [id, foer];
    const ny = { kilde, dato, hentet: idag, praefikser: p };
    const a = findAendring(id, foer, ny, idag);
    if (a) aendringer.push(a);
    return [id, ny];
  } catch (e) {
    fejl.push(`${id}: ${e.message}`);
    return foer ? [id, foer] : null;
  }
}));
const lister = Object.fromEntries(hentet.filter(Boolean));
fs.mkdirSync(new URL('./src/data/', import.meta.url), { recursive: true });
fs.writeFileSync(FIL, '{"lister":{\n' + Object.entries(lister).map(([id, l]) => `${JSON.stringify(id)}:${JSON.stringify(l)}`).join(',\n') + '\n}}\n');
// Fast rækkefølge, så filen kun ændres, når datoerne gør.
tjek.tjekket = Object.fromEntries(KILDER.map(([id]) => [id, tjek.tjekket[id]]).filter(([, d]) => d));
fs.writeFileSync(TJEK, JSON.stringify(tjek, null, 1) + '\n');
const iOrden = KILDER.flatMap(([id]) => aendringer.filter((a) => a.id === id));
if (iOrden.length || !fs.existsSync(LOG)) {
  const log = laegILog(laesJson(LOG, []), iOrden);
  fs.writeFileSync(LOG, '[' + (log.length ? '\n' + log.map((a) => JSON.stringify(a)).join(',\n') + '\n' : '') + ']\n');
}
for (const a of iOrden) console.log('ÆNDRET', a.id, '+' + a.til, '-' + a.fra);
for (const [id, l] of Object.entries(lister)) console.log(id.padEnd(16), String(l.praefikser.length).padStart(5), l.dato || '-', l.hentet);
if (fejl.length) { console.error('FEJL\n' + fejl.join('\n')); process.exit(1); }
