// Logikken bag /tools/ai-bot-verifier (27/12-2026). Kører i browseren og i node (test-robot-tjek.mjs).
// En robot kan kalde sig hvad som helst. Derfor holdes adressen op mod firmaets egen liste (src/data/robotlister.json,
// hentet af hent-robotlister.mjs). Loggen læses linje for linje uden tunge regulære udtryk, så lange linjer ikke fryser siden.
import { AI_CRAWLERE } from './robots-match.mjs';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const MAX_LINJE = 8000;

// ---------- IP-adresser ----------
// Giver { bits, tekst } eller null. bits er 32 eller 128 tegn med 0 og 1, så et præfiks er et simpelt udsnit.
const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
export function laesIp(raa) {
  let s = String(raa ?? '').trim();
  if (s.length > 60) return null;
  const klamme = /^\[([0-9a-fA-F:.]+)\](?::\d+)?$/.exec(s);
  if (klamme) s = klamme[1];
  else if (/^[\d.]+:\d{1,5}$/.test(s)) s = s.slice(0, s.indexOf(':'));
  const v4 = V4.exec(s);
  if (v4) {
    const dele = v4.slice(1).map(Number);
    return dele.some((d) => d > 255) ? null : { bits: dele.map((d) => d.toString(2).padStart(8, '0')).join(''), tekst: dele.join('.') };
  }
  if (!s.includes(':') || !/^[0-9a-fA-F:.]+$/.test(s)) return null;
  // IPv4 skrevet til sidst i en IPv6-adresse (::ffff:1.2.3.4)
  const sidste = s.slice(s.lastIndexOf(':') + 1);
  if (sidste.includes('.')) {
    const inde = V4.test(sidste) && laesIp(sidste);
    if (!inde) return null;
    if (/^(0*:)*:?ffff:$/i.test(s.slice(0, -sidste.length))) return inde;
    s = s.slice(0, -sidste.length) + parseInt(inde.bits.slice(0, 16), 2).toString(16) + ':' + parseInt(inde.bits.slice(16), 2).toString(16);
  }
  const halve = s.split('::');
  if (halve.length > 2) return null;
  const venstre = halve[0] ? halve[0].split(':') : [];
  const hoejre = halve.length === 2 && halve[1] ? halve[1].split(':') : [];
  const mangler = 8 - venstre.length - hoejre.length;
  if (halve.length === 2 ? mangler < 1 : mangler !== 0) return null;
  const alle = [...venstre, ...Array(mangler).fill('0'), ...hoejre];
  if (alle.some((g) => !/^[0-9a-fA-F]{1,4}$/.test(g))) return null;
  return { bits: alle.map((g) => parseInt(g, 16).toString(2).padStart(16, '0')).join(''), tekst: s.toLowerCase() };
}

const PRIVATE = ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.168.0.0/16', '::1/128', '::/128', 'fc00::/7', 'fe80::/10'];

// Opslag: præfikslængde -> udsnit -> hvilke lister. Højst nogle få opslag pr. adresse, uanset hvor lange listerne er.
export function lavOpslag(lister) {
  const kort = new Map();
  const saet = (praefiks, id) => {
    const [ip, l] = praefiks.split('/');
    const v = laesIp(ip);
    if (!v) return;
    const n = l === undefined ? v.bits.length : Number(l);
    const k = `${v.bits.length}/${n}`;
    if (!kort.has(k)) kort.set(k, new Map());
    const m = kort.get(k), b = v.bits.slice(0, n);
    if (!m.has(b)) m.set(b, []);
    if (!m.get(b).includes(id)) m.get(b).push(id);
  };
  for (const p of PRIVATE) saet(p, 'privat');
  for (const [id, l] of Object.entries(lister)) for (const p of l.praefikser) saet(p, id);
  const noegler = [...kort.entries()].map(([k, m]) => { const [v, n] = k.split('/').map(Number); return { v, n, m }; });
  return (ip) => {
    const ud = new Set();
    for (const { v, n, m } of noegler) if (v === ip.bits.length) for (const id of m.get(ip.bits.slice(0, n)) || []) ud.add(id);
    return ud;
  };
}

// ---------- Robotterne ----------
// Navn, firma, formål og "respekterer" kommer fra AI_CRAWLERE, så de to værktøjer aldrig er uenige.
const LISTE = {
  GPTBot: 'gptbot', 'OAI-SearchBot': 'oai-searchbot', 'ChatGPT-User': 'chatgpt-user',
  ClaudeBot: 'anthropic', 'Claude-SearchBot': 'anthropic', 'Claude-User': 'anthropic',
  PerplexityBot: 'perplexitybot', 'Perplexity-User': 'perplexity-user',
  Googlebot: 'google', Bingbot: 'bingbot', Applebot: 'applebot', CCBot: 'ccbot',
};
// Flere navne, man møder i en log. Kilder: firmaernes egne sider, læst 27/12-2026.
const FLERE = [
  { token: 'GoogleOther', firma: 'Google', formaal: 'Research and one-off crawls', respekterer: true, liste: 'google' },
  { token: 'Google-Agent', firma: 'Google', formaal: 'Fetch on a user\'s request', respekterer: false, liste: 'google-agent' },
  { token: 'meta-externalads', firma: 'Meta', formaal: 'Advertising', respekterer: true },
  { token: 'facebookexternalhit', firma: 'Meta', formaal: 'Link previews', respekterer: false },
  { token: 'MistralAI-User', firma: 'Mistral', formaal: 'Fetch on a user\'s request', respekterer: true, liste: 'mistral-user' },
  { token: 'MistralAI-Index', firma: 'Mistral', formaal: 'Search index', respekterer: true, liste: 'mistral-index' },
  { token: 'MistralAI-Training', firma: 'Mistral', formaal: 'Training', respekterer: true },
  { token: 'Amazonbot', firma: 'Amazon', formaal: 'Amazon products, may include training', respekterer: true, liste: 'amazonbot' },
  { token: 'Amzn-SearchBot', firma: 'Amazon', formaal: 'Search index (Alexa)', respekterer: true, liste: 'amzn-searchbot' },
  { token: 'Amzn-User', firma: 'Amazon', formaal: 'Fetch on a user\'s request', respekterer: false, liste: 'amzn-user' },
  { token: 'DuckAssistBot', firma: 'DuckDuckGo', formaal: 'AI-assisted answers', respekterer: true, liste: 'duckassistbot' },
  // Navne uden bekræftelse fra firmaet selv.
  { token: 'GrokBot', firma: 'xAI (SpaceXSI)', formaal: 'Not documented', respekterer: null },
  { token: 'xAI-Grok', firma: 'xAI (SpaceXSI)', formaal: 'Not documented', respekterer: null },
  { token: 'xAI-SearchBot', firma: 'xAI (SpaceXSI)', formaal: 'Not documented', respekterer: null },
  { token: 'Grok-DeepSearch', firma: 'xAI (SpaceXSI)', formaal: 'Not documented', respekterer: null },
  { token: 'Bytespider', firma: 'ByteDance', formaal: 'Not checked by this tool', respekterer: null },
];
export const ROBOTTER = [...AI_CRAWLERE.map((r) => ({ ...r, liste: LISTE[r.token] })), ...FLERE];

const FIRMA = {
  gptbot: 'OpenAI', 'oai-searchbot': 'OpenAI', 'chatgpt-user': 'OpenAI', anthropic: 'Anthropic', perplexitybot: 'Perplexity', 'perplexity-user': 'Perplexity',
  google: 'Google', 'google-saerlig': 'Google', 'google-bruger': 'Google', 'google-agent': 'Google', bingbot: 'Microsoft', applebot: 'Apple',
  'mistral-user': 'Mistral', 'mistral-index': 'Mistral', amazonbot: 'Amazon', 'amzn-searchbot': 'Amazon', 'amzn-user': 'Amazon', duckassistbot: 'DuckDuckGo', ccbot: 'Common Crawl',
};
export const LISTENAVN = {
  gptbot: 'GPTBot', 'oai-searchbot': 'OAI-SearchBot', 'chatgpt-user': 'ChatGPT-User', anthropic: 'Anthropic\'s bots', perplexitybot: 'PerplexityBot', 'perplexity-user': 'Perplexity-User',
  google: 'Google\'s common crawlers', 'google-saerlig': 'Google\'s special crawlers', 'google-bruger': 'Google\'s user-triggered fetchers', 'google-agent': 'Google-Agent', bingbot: 'Bingbot', applebot: 'Applebot',
  'mistral-user': 'MistralAI-User', 'mistral-index': 'MistralAI-Index', amazonbot: 'Amazonbot', 'amzn-searchbot': 'Amzn-SearchBot', 'amzn-user': 'Amzn-User', duckassistbot: 'DuckAssistBot', ccbot: 'CCBot',
};

const smaa = ROBOTTER.map((r) => ({ r, navn: r.token.toLowerCase() }));
const del = (c) => c === undefined || !/[a-z0-9_-]/.test(c);
// Hvilken robot siger teksten, at den er? Navnet skal stå for sig selv. Det første navn i teksten gælder.
export function findRobot(ua) {
  const t = String(ua || '').toLowerCase();
  let bedst = null, plads = Infinity;
  for (const { r, navn } of smaa) {
    for (let i = t.indexOf(navn); i !== -1 && i < plads; i = t.indexOf(navn, i + 1)) {
      // Googlebot-Image, Googlebot-News og Googlebot-Video er stadig Googlebot.
      const slut = navn === 'googlebot' ? t.slice(i + navn.length).replace(/^-(image|news|video)/, '')[0] : t[i + navn.length];
      if (del(t[i - 1]) && del(slut)) { bedst = r; plads = i; break; }
    }
  }
  return bedst;
}

// ---------- Dommen ----------
// ok = på firmaets liste, net = kun firmaet/netværket passer, falsk = passer ikke, ukendt = kan ikke afgøres, ingen = ikke en kendt AI-robot
export function doem(ip, ua, opslag, lister) {
  const r = findRobot(ua);
  const i = opslag(ip);
  const dato = (id) => lister[id]?.dato || lister[id]?.hentet || 'unknown date';
  const svar = (status, tekst, robot = r) => ({ status, robot, firma: robot?.firma, tekst });
  if (i.has('privat')) return svar(r ? 'ukendt' : 'ingen', 'This is a private address inside a network, not the visitor\'s own. Your server probably sits behind a proxy or load balancer. Log the real visitor address and try again.');
  if (i.has('cloudflare')) return svar(r ? 'ukendt' : 'ingen', 'This address belongs to Cloudflare, not to the visitor. Your site probably sits behind Cloudflare. Use the CF-Connecting-IP value, which holds the real address.');
  const fundne = [...i].filter((x) => FIRMA[x]);
  const egne = r ? fundne.filter((x) => FIRMA[x] === r.firma) : [];

  if (r) {
    if (r.kontrol) return svar('falsk', `${r.token} is only a setting in robots.txt. No real crawler visits under this name.`);
    if (r.liste && i.has(r.liste)) {
      return svar('ok', r.liste === 'anthropic' ? 'The address is on Anthropic\'s official list. Anthropic has one list for all its bots, so the company is confirmed, but not which of its bots it is.' : `The address is on ${r.firma}'s official list for ${LISTENAVN[r.liste]}.`);
    }
    if (egne.length) return svar('net', `The address belongs to ${r.firma}, but it is listed for ${egne.map((x) => LISTENAVN[x]).join(' and ')}, not for ${r.token}.`);
    if (r.firma === 'Meta') {
      return i.has('meta-net')
        ? svar('net', 'The address is in Meta\'s own network (AS32934). Meta has no official list for each bot, so the company fits, but the exact bot cannot be confirmed.')
        : svar('ukendt', 'The address is outside Meta\'s main network (AS32934). That is a warning sign, but Meta has no official list, so it cannot be called fake for certain.');
    }
    if (fundne.length) return svar('falsk', `It says it is ${r.token}, but the address belongs to ${[...new Set(fundne.map((x) => FIRMA[x]))].join(' and ')}.`);
    if (r.liste) {
      return svar('falsk', i.has('google-kunder') && r.firma === 'Google'
        ? 'The address belongs to Google\'s cloud services, which customers can use. It is not on the list for Google\'s own crawlers.'
        : `It says it is ${r.token}, but the address is not on ${r.firma}'s official list (dated ${dato(r.liste)}).`);
    }
    if (i.has('grok-build')) return svar('net', 'The address runs agents that customers have built on Grok Build. It is not proof of a crawler run by the company itself.');
    return svar('ukendt', r.respekterer === null && r.firma.startsWith('xAI')
      ? 'We found no official crawler name or address list from the company behind Grok. Neither the name nor the address can be confirmed.'
      : `We have no official address list for ${r.token}, so the name cannot be confirmed.`);
  }
  // Intet robotnavn. Så siger adressen kun, hvem den tilhører.
  if (fundne.length) {
    const navne = fundne.map((x) => LISTENAVN[x]).join(' and ');
    return { status: 'ok', robot: null, firma: [...new Set(fundne.map((x) => FIRMA[x]))].join(' and '), tekst: `The address is on the official list for ${navne}.` };
  }
  if (i.has('grok-build')) return { status: 'net', robot: null, firma: 'Grok Build customers', tekst: 'The address runs agents that customers have built on Grok Build. Many customers share it, so you cannot see whose agent it is.' };
  if (i.has('meta-net')) return { status: 'net', robot: null, firma: 'Meta', tekst: 'The address is in Meta\'s own network (AS32934). It can be one of Meta\'s bots or something else at Meta.' };
  return { status: 'ingen', robot: null, firma: null, tekst: 'The address is not on any of the lists we check. It can be a normal visitor or a bot without an official list.' };
}

// Kan den slås fra? Giver { tekst, regel }.
export function slaaFra(r, status) {
  if (status === 'falsk') return { tekst: 'robots.txt will not stop a fake bot. Block the address in your firewall or at your CDN.', regel: '' };
  if (!r) return null;
  if (r.respekterer === null) return { tekst: 'We cannot confirm that robots.txt works for this name. A firewall rule is the only sure way.', regel: '' };
  const regel = `User-agent: ${r.token}\nDisallow: /`;
  if (r.token === 'facebookexternalhit') return { tekst: 'Think twice. This bot makes the previews when someone shares your link on Facebook, Instagram or Messenger, so blocking it can remove title and image. Meta also says it may bypass robots.txt during security checks.', regel };
  if (r.token === 'Googlebot' || r.token === 'Bingbot') return { tekst: `Be careful. Blocking it can remove your site from ${r.token === 'Googlebot' ? 'Google Search' : 'Bing'}.`, regel };
  if (!r.respekterer) return { tekst: `Not for certain. ${r.firma} says robots.txt may not apply, because a person asked for the page. To be sure, block it in your firewall.`, regel };
  if (/search|index|answers|siri/i.test(r.formaal)) return { tekst: `Yes, with robots.txt. But your pages can then disappear from ${r.firma}'s search or answers.`, regel };
  return { tekst: 'Yes, with this rule in robots.txt:', regel };
}

// ---------- Læs loggen ----------
// Citerede felter i en linje. Tager højde for \" og "".
// ud.slut[i] er pladsen for det sidste citationstegn i felt i, så man kan læse det, der står efter.
function citater(l) {
  const ud = [];
  ud.slut = [];
  let i = l.indexOf('"');
  while (i !== -1) {
    let s = '', j = i + 1, lukket = false;
    for (; j < l.length; j++) {
      if (l[j] === '\\' && j + 1 < l.length) { s += l[++j]; continue; }
      if (l[j] === '"') { if (l[j + 1] === '"' && s) { s += '"'; j++; continue; } lukket = true; break; }
      s += l[j];
    }
    if (!lukket) break;
    ud.push(s); ud.slut.push(j);
    i = l.indexOf('"', j + 1);
  }
  return ud;
}
function celler(l, skille) {
  const ud = [];
  let s = '', inde = false;
  for (let j = 0; j < l.length; j++) {
    const c = l[j];
    if (inde) { if (c === '"') { if (l[j + 1] === '"') { s += '"'; j++; } else inde = false; } else s += c; }
    else if (c === '"' && !s.trim()) { s = ''; inde = true; }
    else if (c === skille) { ud.push(s); s = ''; }
    else s += c;
  }
  ud.push(s);
  return ud.map((x) => x.trim());
}

const ren = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const IP_FELT = ['cfconnectingip', 'trueclientip', 'clientip', 'clienthost', 'cip', 'realip', 'xrealip', 'remoteip', 'remoteaddr', 'remoteaddress', 'remotehost', 'ipaddress', 'sourceipaddress', 'sourceip', 'srcip', 'ip', 'address', 'host'];
const UA_FELT = ['clientrequestuseragent', 'useragent', 'httpuseragent', 'csuseragent', 'requestuseragent', 'ua', 'agent', 'crawler', 'bot', 'name'];
const XFF_FELT = ['xforwardedfor', 'httpxforwardedfor', 'forwardedfor'];
const vaelg = (felter, navne) => { for (const n of navne) if (felter.has(n) && felter.get(n)) return felter.get(n); return ''; };

// medLister = false springer lister med ting over, for de kan være andre besøg.
// server = vi er inde i "host" eller "server". Dens adresse er serverens egen og bruges kun, hvis der ikke er andre.
const SERVER = /^(?:host|server|destination|observer|kubernetes)$/;
// hoved = vi er inde i besøgets egne hoveder (Caddy, AWS WAF). Dem skriver den besøgende selv, så de må ikke bestemme status, sti eller tid.
// En adresse derfra bruges kun, når den, der ringede op, er Cloudflare eller en intern proxy (se fraFelter).
const HOVED = /^(?:(?:request|req|response|resp|res|http)?headers?)$/;
function flad(o, ud = new Map(), dybde = 0, medLister = true, server = false, hoved = false) {
  if (dybde > 5) return ud;
  const saetHoved = (n, v) => { if (SVAR_FELT.has(n)) return; const k = IP_FELT.includes(n) ? 'hoved:' + n : n; if (!ud.has(k)) ud.set(k, v); };
  for (const [k, v] of Object.entries(o)) {
    // Elastic: "user_agent": {"name":"Other","original":"GPTBot/1.3"}
    if (erTing(v) && typeof v.original === 'string' && ren(k) === 'useragent' && !ud.has('useragent')) ud.set('useragent', v.original);
    // Elastic: "url": {"original":"/.env","path":"/.env"}. "path" alene kan være logfilens egen plads.
    if (erTing(v) && ren(k) === 'url' && typeof (v.original ?? v.path) === 'string' && !ud.has('urloriginal')) ud.set('urloriginal', v.original ?? v.path);
    // Hoveder som [{"name":"User-Agent","value":"…"}] (AWS WAF)
    if (Array.isArray(v) && v[0] && typeof v[0] === 'object') {
      const par = v.map((x) => (x && typeof x === 'object' ? [x.name ?? x.Name, x.value ?? x.Value] : []));
      if (par.every(([n, x]) => typeof n === 'string' && typeof x === 'string')) { for (const [n, x] of par) saetHoved(ren(n), x); continue; }
    }
    if (Array.isArray(v) ? typeof v[0] === 'string' : typeof v !== 'object') { if (hoved) { saetHoved(ren(k), String(Array.isArray(v) ? v[0] : v)); continue; } const m = ren(k), n = server && (m === 'ip' || m === 'address') ? 'host' : m; if (!ud.has(n)) ud.set(n, String(Array.isArray(v) ? v[0] : v)); }
    else if (v && (medLister || !Array.isArray(v))) flad(v, ud, dybde + 1, medLister, SERVER.test(ren(k)), hoved || HOVED.test(ren(k)));
  }
  return ud;
}
const HOVED_IP = IP_FELT.filter((n) => n !== 'host').map((n) => 'hoved:' + n);
function fraFelter(f) {
  const ip = vaelg(f, IP_FELT), h = vaelg(f, HOVED_IP), xff = vaelg(f, XFF_FELT);
  return { ip: ip || h, ua: vaelg(f, UA_FELT), xff: ip && h ? [xff, h].filter(Boolean).join(', ') : xff, ...hentet(f) };
}

// ---------- Hvad blev hentet, og hvad svarede serveren? (30/12-2026, til /tools/attack-tracer) ----------
// Alle besøg får også metode, sti, status, tid og andet. AI Bot Verifier bruger dem ikke. Mangler et felt, er det tomt.
const HEL_FELT = ['request', 'requestline', 'httprequest'];
const STI_FELT = ['csuristem', 'clientrequesturi', 'requesturi', 'clientrequestpath', 'requestpath', 'urloriginal', 'uri', 'url', 'urlpath', 'path', 'requesturl', 'request'];
const SPOERG_FELT = ['csuriquery', 'clientrequestquery', 'querystring', 'urlquery', 'args'];
const METODE_FELT = ['csmethod', 'clientrequestmethod', 'clientrequesthttpmethodname', 'requestmethod', 'httpmethod', 'method', 'httprequestmethod', 'verb'];
const STATUS_FELT = ['status', 'statuscode', 'scstatus', 'edgeresponsestatus', 'httpstatus', 'responsestatus', 'downstreamstatus', 'elbstatuscode', 'httpresponsestatuscode', 'originstatus', 'responsecode', 'response'];
const TID_FELT = ['timelocal', 'timeiso8601', 'timestamp', 'edgestarttimestamp', 'datetime', 'starttime', 'ts', 'time', 'date'];
const SVAR_FELT = new Set([...HEL_FELT, ...STI_FELT, ...SPOERG_FELT, ...METODE_FELT, ...STATUS_FELT, ...TID_FELT, 'url']);
const ANMODNING = /^([A-Z]{3,10}) (\S.*?)(?: HTTP\/[\d.]+)?$/;
const EKSTRA = ['metode', 'sti', 'status', 'tid', 'andet'];
function hentet(f) {
  const find = (navne, re) => { for (const n of navne) { const v = f.get(n); if (v && re.test(v)) return v; } return ''; };
  let metode = find(METODE_FELT, /^[A-Z]{3,10}$/i).toUpperCase(), sti = find(STI_FELT, /^(?:\/|https?:\/\/)/i);
  const hel = ANMODNING.exec(find(HEL_FELT, ANMODNING));
  if (hel) { metode = hel[1]; sti = hel[2]; }
  const spoerg = find(SPOERG_FELT, /^(?!-$)/);
  if (sti && spoerg && !sti.includes('?')) sti += '?' + spoerg.replace(/^\?/, '');
  const dato = f.get('date'), kl = f.get('time');
  const tid = dato && kl && /^\d{4}-\d\d-\d\d$/.test(dato) ? `${dato} ${kl}` : find(TID_FELT, /\d{4}/);
  return { metode, sti, status: find(STATUS_FELT, /^[1-5]\d\d$/), tid, andet: vaelg(f, UA_FELT) };
}
const TID = /\[(\d{1,2}\/[A-Za-z]{3}\/\d{4}:\d\d:\d\d:\d\d(?: [+-]\d{4})?)\]|(\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d)?)/;
const LOES = /(?:^|[\s"])(GET|POST|HEAD|PUT|DELETE|OPTIONS|PATCH|PROPFIND|CONNECT|TRACE) (\/\S*)/;
// Det samme fra en almindelig loglinje. c = de citerede felter, nr = hvilket af dem der er anmodningen (-1 = intet).
function hentetFraLinje(l, c, nr) {
  const t = TID.exec(l.slice(0, 600)), tid = t ? t[1] || t[2] : '';
  if (nr === -1) {
    const m = LOES.exec(l);
    if (!m) return { metode: '', sti: '', status: '', tid, andet: '' };
    const s = /^(?: HTTP\/[\d.]+)?"?[\s,]+([1-5]\d\d)(?=[\s,]|$)/.exec(l.slice(m.index + m[0].length));
    return { metode: m[1], sti: m[2], status: s?.[1] || '', tid, andet: '' };
  }
  const m = ANMODNING.exec(c[nr]);
  // Status står lige efter anmodningen. AWS' lastfordeler skriver den før.
  const s = /^[\s,]*([1-5]\d\d)(?=[\s,]|$)/.exec(l.slice(c.slut[nr] + 1, c.slut[nr] + 20)) || (nr === 0 && /\s([1-5]\d\d) (?:\d{3}|-) \d+ \d+ $/.exec(l.slice(0, l.indexOf('"'))));
  return { metode: m?.[1] || '', sti: m?.[2] || '', status: s ? s[1] : '', tid, andet: c.slice(nr + 1).join('\n') };
}

// ---------- JSON over flere linjer eller mange besøg på én linje (29/12-2026) ----------
// Går tegn for tegn og afleverer ét besøg ad gangen, så en stor fil ikke skal fortolkes på én gang.
const JSON_START = /^\s*(?:\{\s*(?:["}]|$)|\[\s*(?:[{"\]]|$))/;
// Sådan kan en linje inde i pænt opstillet JSON begynde. Alt andet betyder, at vi er ude af JSON igen.
const JSON_LINJE = /^\s*(?:$|["{}[\],:]|(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)*[\s,\]}]*$)/;
const MAX_JSON = 30000000, STOR = 5000000;
// post(tekst) får hvert helt besøg eller hver indpakning. klippet(tekst) får det, der ikke blev lukket.
// stort(tekst) får en meget lang indpakning undervejs, tager de færdige besøg ud og giver resten tilbage.
function lavJsonLaeser(post, klippet, stort) {
  let stak = [], streng = false, spring = false, ydre = null, laengde = 0, graense = STOR, tager = false, start = null, eget = null, sidst = '', liste = false, jsonLinje = false;
  const gem = (s) => { laengde += s.length; if (laengde <= MAX_JSON) ydre.push(s); else ydre = []; };
  const slip = () => { const s = laengde > MAX_JSON ? '' : ydre.join(''), t = tager; ydre = null; laengde = 0; graense = STOR; tager = false; start = null; eget = null; return [s, t]; };
  const forfra = () => { if (ydre) klippet(...slip()); stak = []; liste = false; streng = false; spring = false; };
  const gaa = (l) => {
    let fra = 0;
    const slut = (i) => { gem(l.slice(fra, i + 1)); post(...slip()); };
    for (let i = 0; i < l.length; i++) {
      if (spring) { spring = false; continue; }
      const c = l[i], bund = liste ? 1 : 0;
      if (streng) { if (c === '\\') spring = true; else if (c === '"') { streng = false; if (ydre && stak.length === bund) slut(i); } continue; }
      if (c === '"') { if (!stak.length) continue; streng = true; if (!ydre) { ydre = []; fra = i; } }
      else if (c === '{' || c === '[') {
        if (!ydre) {
          if (!stak.length && c === '[') { if (!l.slice(0, i).trim()) { liste = true; stak.push(c); } continue; }
          ydre = []; fra = i;
          start = l.slice(0, i).trim() ? null : { indryk: i, alene: !l.slice(i + 1).trim() };
        }
        stak.push(c);
      } else if (c === '}' || c === ']') {
        stak.pop();
        if (!ydre) { liste = false; continue; }
        if (stak.length === bund) slut(i);
      }
    }
    if (!ydre) return;
    gem(l.slice(fra));
    if (laengde > graense && laengde <= MAX_JSON) {
      const rest = stort(ydre.join(''), laengde > MAX_JSON / 2);
      if (rest !== null) { ydre = [rest]; laengde = rest.length; tager = true; }
      graense = Math.max(STOR, laengde * 2);
    }
  };
  // Begynder der et nyt besøg, selv om det forrige ikke er lukket?
  const nytBesoeg = (l) => {
    if (!ydre || !/^\s*\{/.test(l)) return false;
    if (sidst === '}') return true; // inde i JSON ville der stå et komma imellem
    if (!start || start.alene || l.indexOf('{') !== start.indryk) return false;
    return stak.at(-1) !== '[' || (eget ??= hovedErBesoeg(ydre.join('')));
  };
  return {
    // fortsat = teksten er næste bid af samme linje. Svarer true, når linjen er JSON og dermed er læst.
    linje(l, fortsat, ikkeListe) {
      if (!fortsat || !jsonLinje) {
        if (stak.length && (streng || nytBesoeg(l) || !JSON_LINJE.test(l))) forfra(); // det forrige besøg var klippet over
        jsonLinje = stak.length > 0 || (JSON_START.test(l) && !(ikkeListe && /^\s*\[/.test(l)));
        if (ydre) gem('\n');
      }
      if (jsonLinje) { gaa(l); sidst = l.slice(-200).trimEnd().at(-1) || sidst; }
      return jsonLinje;
    },
    er: (l) => stak.length > 0 || JSON_START.test(l),
    forfra,
  };
}
// Finder de åbne parenteser i en tekst, der ikke er slut, og de hele ting, der ligger i dem.
function aabne(t) {
  const ud = [];
  let streng = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (streng) { if (c === '\\') i++; else if (c === '"') streng = false; }
    else if (c === '"') streng = true;
    else if (c === '{' || c === '[') { if (c === '{' && ud.length) ud.at(-1).ting = true; ud.push({ c, fra: i, boern: [], ting: false }); }
    else if ((c === '}' || c === ']') && ud.length) { const f = ud.pop(); if (ud.length) ud.at(-1).boern.push({ fra: f.fra, til: i + 1, c: f.c, ting: f.ting }); }
  }
  return ud;
}
const tolk = (s) => { try { return JSON.parse(s); } catch { return null; } };
// Er den åbne parentes nr. i selv et besøg med adresse og robot, før dens første liste med ting?
function erEget(t, a, i) {
  for (let j = i; j < a.length; j++) {
    const p = a[j].c === '[' ? a[j].fra : a[j].boern.find((b) => b.c === '[' && b.ting)?.fra;
    if (p !== undefined) { const o = tolk(t.slice(a[i].fra, p) + 'null' + '}'.repeat(j - i + (a[j].c === '[' ? 0 : 1))); if (!erTing(o)) return false; const egen = udenLister(o); return egetBesoeg(egen) && !a.slice(i).some((x) => x.c === '[' && !VEJ.test(/"([^"]*)"\s*:\s*$/.exec(t.slice(Math.max(0, x.fra - 80), x.fra))?.[1] || '') && x.boern.some((b) => { const y = tolk(t.slice(b.fra, b.til)); return erTing(y) && andre(besoeg([y], 1), egen); })); }
  }
  return false;
}
const hovedErBesoeg = (t) => { const a = aabne(t); return a.length > 0 && a[0].c === '{' && erEget(t, a, 0); };
// Klippet over: giver de hele besøg, og om et besøg gik tabt. null = der var ingen.
function redBesoeg(t) {
  const a = aabne(t), ud = [];
  let taget = -1, skaaret = -1;
  for (let i = 0; i < a.length; i++) {
    const f = a[i];
    if (f.c === '{') { if (i && a[i - 1].c === '[') skaaret = i; if (erEget(t, a, i)) { skaaret = i; break; } }
    const l = f.boern.flatMap((b) => {
      const o = tolk(t.slice(b.fra, b.til)), v = erTing(o) ? besoeg(o, 1) : [];
      return f.c === '[' ? v : b.c === '[' ? (v.some(harIp) ? v : []) : v.filter((x) => x.staerk);
    });
    if (l.some(harIp)) { ud.push(l); taget = i; }
  }
  const staerke = ud.filter((l) => l.some((x) => x.staerk));
  return ud.length ? { besoeg: (staerke.length ? staerke : ud).flat(), tabt: skaaret > taget } : null;
}
// Meget lang indpakning: tag de færdige besøg ud af listerne, og sæt null i stedet.
function tagBesoeg(t, alle, tael) {
  const a = aabne(t);
  let ud = '', fra = 0, fundet = false;
  for (let i = 0; i < a.length; i++) {
    const f = a[i];
    if (f.c === '{') { if (erEget(t, a, i)) break; continue; }
    if (!f.boern.length) continue;
    const l = f.boern.flatMap((b) => { const o = tolk(t.slice(b.fra, b.til)); return erTing(o) ? besoeg(o, 1) : []; });
    if (!l.some((x) => harIp(x) && (alle || x.staerk))) continue;
    l.forEach(tael); fundet = true;
    ud += t.slice(fra, f.boern[0].fra) + 'null'; fra = f.boern.at(-1).til;
  }
  return fundet ? ud + t.slice(fra) : null;
}
const erTing = (x) => x !== null && typeof x === 'object';
const harIp = (p) => [p.ip, ...(p.xff || '').split(',')].some((x) => laesIp(x));
const ligUa = (s) => /\/\s?\d|bot|crawler|spider|mozilla/i.test(s);
// staerk = har både en adresse og et felt til robottens navn. "name" kan være navnet på hvad som helst og tæller kun, hvis det ligner.
const UA_KLAR = UA_FELT.filter((x) => x !== 'name');
const udenLister = (o) => { const f = flad(o, new Map(), 0, false), p = fraFelter(f); return { ...p, staerk: harIp(p) && (UA_KLAR.some((n) => f.has(n)) || ligUa(p.ua)) }; };
const PRIVAT_IP = /^(?:10\.|127\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|f[cd][0-9a-f]{2}:|fe80:)/i;
const egetBesoeg = (p) => p.staerk && !!p.ua && [p.ip, ...(p.xff || '').split(',')].some((x) => laesIp(x) && !PRIVAT_IP.test(x.trim()));
// En liste med tekster: ["1.2.3.4","GPTBot"] er ét besøg, ["1.2.3.4","5.6.7.8"] er to.
function fraTekster(l) {
  const t = l.filter((x) => typeof x === 'string'), ip = t.filter((x) => laesIp(x));
  if (ip.length === 1 && !t.some((x) => x !== ip[0] && laesIp(x.trim().split(/[\s,;]/)[0]))) { const ua = t.filter((x) => x !== ip[0]).join(' '); return [{ ip: ip[0], ua, xff: '', staerk: ligUa(ua) }]; }
  return t.map((x) => lavLaeser()(x)).filter((p) => p && laesIp(p.ip)).map((p) => ({ ...p, staerk: ligUa(p.ua) }));
}
// Docker, CloudWatch og andre pakker den rigtige loglinje ind i et felt.
function fraLoglinje(o, kunWeb) {
  for (const navn of ['log', 'message', 'msg', 'line', 'textPayload']) {
    if (typeof o[navn] !== 'string' || (kunWeb && !/ HTTP\/\d/.test(o[navn]))) continue;
    const r = lavLaeser()(o[navn]);
    if (r && harIp(r)) return [{ ...r, staerk: ligUa(r.ua), linje: true }];
  }
  return null;
}
const adresse = (p) => laesIp([...(p.xff || '').split(','), p.ip].find((x) => laesIp(x)) || '')?.tekst;
// Lister, der viser vejen for ét besøg og ikke flere besøg.
const VEJ = /hop|chain|upstream|prox|trace|forward|via/i;
// Besøg i en liste med en anden offentlig adresse end indpakningens egen.
const andre = (l, egen) => l.some((x) => x.iListe && egetBesoeg(x) && adresse(x) !== adresse(egen));
// {"a":{besøg},"b":{besøg}}: mindst to ting, der hver er et besøg. Samme adresse og robot to steder er ét besøg, og svaret fra en server er ikke et.
const IKKE_BESOEG = /^(?:host|server|destination|observer|resp|response|responseheaders|origin|upstream|backend)$/;
function medNoegler(o, dybde) {
  const ting = Object.entries(o).filter(([k, x]) => erTing(x) && !Array.isArray(x) && !IKKE_BESOEG.test(ren(k))).map(([, x]) => x);
  if (ting.length > 1) {
    const set = new Set(), s = ting.filter((x) => { const f = flad(x, new Map(), 0, false), p = fraFelter(f), n = `${adresse(p)}|${p.ua}`; if (!harIp(p) || !UA_KLAR.some((y) => f.has(y)) || set.has(n)) return false; set.add(n); return true; });
    if (s.length > 1) return s;
  }
  if (dybde < 3) for (const x of ting) { const s = medNoegler(x, dybde + 1); if (s) return s; }
  return null;
}
// Et besøg, eller en indpakning med besøgene indeni.
function besoeg(o, dybde = 0) {
  if (Array.isArray(o)) return (o.some((x) => typeof x === 'string') ? fraTekster(o) : o.filter(erTing).flatMap((x) => besoeg(x, dybde + 1))).map((p) => ({ ...p, iListe: true }));
  const egen = udenLister(o);
  const selv = () => { const p = fraFelter(flad(o)); return harIp(egen) ? { ...Object.fromEntries(EKSTRA.map((k) => [k, egen[k] || p[k]])), ip: egen.ip, ua: egen.ua || p.ua, xff: egen.xff || p.xff, staerk: egen.staerk } : p; };
  if (dybde > 6) return [selv()];
  const flere = medNoegler(o, 0);
  if (flere) return flere.flatMap((x) => besoeg(x, dybde + 1));
  const par = Object.entries(o).filter(([, v]) => erTing(v)), ting = par.map(([, v]) => v);
  if (egetBesoeg(egen) && !ting.some((v) => Array.isArray(v) || Object.values(v).some(Array.isArray))) return [selv()];
  const inde = par.map(([k, v]) => { const l = besoeg(v, dybde + 1); l.vej = VEJ.test(k); return l; }).filter((l) => l.some(harIp));
  if (egetBesoeg(egen)) { const l = inde.filter((x) => !x.vej && andre(x, egen)).flat(); return l.length ? l : [selv()]; }
  const staerke = inde.filter((l) => l.some((x) => x.staerk));
  if (harIp(egen)) {
    // Adressen kan være serverens egen. Så er besøgene dem i listen eller i loglinjen.
    const l = staerke.filter((x) => x.some((y) => y.staerk && (y.iListe || y.linje))).flat();
    if (l.length) return l;
    const linje = !egen.staerk && fraLoglinje(o, true);
    if (linje) return linje;
    const adresser = !egen.ua && !egen.xff ? ting.filter(Array.isArray).flatMap(fraTekster) : []; // {"ip":["1.2.3.4","5.6.7.8"]}
    if (adresser.length > 1) return adresser;
    const offentlige = egen.staerk || !PRIVAT_IP.test(egen.ip) ? [] : inde.filter((x) => x.some((y) => y.iListe && laesIp(y.ip) && !PRIVAT_IP.test(y.ip))).flat();
    return offentlige.length ? offentlige : [selv()];
  }
  const l = (staerke.length ? staerke : inde).flat();
  if (l.length && ligUa(egen.ua) && !l.some((x) => x.ua)) {
    // {"bot":"GPTBot","visits":[{"ip":…},…]} er mange besøg, men "hops" og "chain" er vejen for ét.
    return inde.some((x) => x.vej) ? [selv()] : l.map((p) => ({ ...p, ua: egen.ua, staerk: true }));
  }
  if (l.length) return l;
  return fraLoglinje(o, false) || [selv()];
}

// Laver en læser, der husker overskrifter mellem linjerne (CSV og IIS).
// medSvar = læs også, hvad der blev hentet, og hvad serveren svarede. AI Bot Verifier har ikke brug for det og sparer tiden.
export function lavLaeser(medSvar = true) {
  let hoved = null, skille = '', w3c = null;
  const laes = (raa) => {
    // Status står efter stien. En lang sti må ikke skubbe den ud af linjen.
    const l = raa.slice(0, medSvar ? 3 * MAX_LINJE : MAX_LINJE).trim();
    if (!l) return null;
    if (l.startsWith('#')) { if (/^#fields:/i.test(l)) w3c = l.slice(8).trim().split(/\s+/).map(ren); return null; }
    if (w3c) {
      const c = l.split(/\s+/);
      const v = fraFelter(new Map(w3c.map((n, i) => [n, c[i]])));
      return { ...v, ua: v.ua.replace(/\+/g, ' '), andet: v.andet.replace(/\+/g, ' ') };
    }
    if (l[0] === '{' || (l[0] === '[' && l[1] === '{')) {
      try { const o = JSON.parse(l.replace(/,$/, '')); return fraFelter(flad(Array.isArray(o) ? o[0] : o)); } catch { return { ip: '', ua: '' }; }
    }
    if (/^[[\]{},\s]+$/.test(l)) return null; // kun parenteser: rester af en liste
    if (hoved) { const c = celler(l, skille); return fraFelter(new Map(hoved.map((n, i) => [n, c[i]]))); }
    const foerste = l.split(/[\s,;]/, 1)[0].replace(/^"|"$/g, '');
    // En rigtig overskrift har hverken adresse, tid eller anmodning. Ellers kunne en besøgende skrive ",ip," i sin sti og ødelægge resten.
    if (!laesIp(foerste) && !/"[A-Z]{3,10} \S|\[\d{1,2}\/[A-Z][a-z]{2}\/\d{4}/.test(l) && !l.slice(0, 2000).split(/[\s,;"]+/).some(laesIp)) {
      for (const s of [',', '\t', ';']) {
        const c = celler(l, s).map(ren);
        if (c.some((x) => IP_FELT.includes(x)) && (c.length > 1 || IP_FELT.includes(c[0]))) { hoved = c; skille = s; return null; }
      }
      if (IP_FELT.includes(ren(l))) { hoved = [ren(l)]; skille = ','; return null; }
    }
    // Almindelig serverlog: adressen er blandt de første ord (nogle sætter domænet forrest). Navnet er et citeret felt.
    const c = citater(l);
    const foer = l.split('"', 1)[0].split(/[\s,;]+/).slice(0, 12);
    const ip = laesIp(foerste) ? foerste : foer.find((x) => laesIp(x)) || '';
    const anmodning = c.findIndex((x) => /^[A-Z]{3,10} \S/.test(x));
    const mere = medSvar ? hentetFraLinje(l, c, anmodning) : null;
    if (anmodning !== -1) {
      const rest = c.slice(anmodning + 1);
      // Efter anmodningen kommer henvisning og navn. En adresse dér er opdigtet. Den ægte kæde står bagefter.
      const xff = (medSvar && rest.length > 1 ? rest.slice(2).reverse() : rest).find((x) => x && x.split(',').every((d) => laesIp(d))) || '';
      // Henvisningen (en adresse på nettet) og "-" er ikke navnet. Så et besøg fra en side OM GPTBot ikke forveksles med GPTBot.
      const ua = rest.filter((x) => x !== '-' && x !== xff && !/^(https?|android-app):/i.test(x)).find((x) => /^[^\s/]+\/[\d.]/.test(x) || findRobot(x)) || '';
      return { ip, ua, xff, ...mere };
    }
    // "1.2.3.4 GPTBot" eller bare en adresse. En loglinje uden citater har også en sti, og den må ikke læses som navn.
    if (/\bHTTP\/\d/.test(l) || / (GET|POST|HEAD) /.test(l)) return { ip, ua: '', ...mere };
    return { ip, ua: ip ? l.slice(l.indexOf(ip) + ip.length).replace(/^[\s,;"]+|"$/g, '') : '', ...mere };
  };
  laes.harHoved = () => !!(hoved || w3c);
  return laes;
}

// Hvilken adresse er den besøgendes? Fra højre springes egne proxyer og Cloudflare over. Venstre side kan den besøgende selv finde på.
export function rigtigIp(ip, xff, opslag) {
  const kaede = [...String(xff || '').split(',').map(laesIp), laesIp(ip)].filter(Boolean);
  if (!kaede.length) return null;
  for (let i = kaede.length - 1; i >= 0; i--) { const h = opslag(kaede[i]); if (!h.has('privat') && !h.has('cloudflare')) return kaede[i]; }
  return kaede[kaede.length - 1];
}

const ORDEN = { falsk: 0, ukendt: 1, net: 2, ok: 3, ingen: 4 };
// Samler besøg med samme robot og samme dom. Fodres linje for linje, så en stor fil kan læses i bidder.
// paaBesoeg(besøg, dom, opslag) kaldes for hvert læst besøg. Attack Tracer bruger den til sin egen optælling.
export function lavSamler(lister, paaBesoeg = null) {
  const opslag = lavOpslag(lister), laes = lavLaeser(!!paaBesoeg), husket = new Map(), grupper = new Map();
  const tal = { linjer: 0, laest: 0, ulaeste: 0, falsk: 0, ukendt: 0, net: 0, ok: 0, ingen: 0 };
  const tael = (p) => {
    if (!p) return;
    tal.linjer++;
    const n = `${p.ip}|${p.xff || ''}|${p.ua}`;
    let d = husket.get(n);
    if (d === undefined) {
      const ip = rigtigIp(p.ip, p.xff, opslag);
      d = ip ? { ...doem(ip, p.ua, opslag, lister), ip: ip.tekst } : null;
      if (husket.size < 200000) husket.set(n, d);
    }
    if (!d) { tal.ulaeste++; return; }
    tal.laest++; tal[d.status]++;
    paaBesoeg?.(p, d, opslag);
    const k = `${d.status}|${d.robot?.token || ''}|${d.tekst}`;
    let g = grupper.get(k);
    if (!g) grupper.set(k, g = { status: d.status, robot: d.robot, firma: d.firma, tekst: d.tekst, besoeg: 0, ip: new Map() });
    g.besoeg++;
    g.ip.set(d.ip, (g.ip.get(d.ip) || 0) + 1);
  };
  const ulaeselig = () => tael({ ip: '', ua: '' });
  const json = lavJsonLaeser((s, tager) => {
    const o = tolk(s);
    if (o === null) ulaeselig();
    else if (typeof o === 'string') tael(laes(o));
    else besoeg(o).filter((p) => !tager || p.iListe).forEach(tael);
  }, (s, tager) => {
    const r = redBesoeg(s);
    if (r) { r.besoeg.forEach(tael); if (r.tabt) ulaeselig(); return; }
    // Ellers læses de linjer, der kan læses hver for sig.
    const l = tager || hovedErBesoeg(s) ? [] : s.split('\n').map((x) => lavLaeser()(x)).filter((p) => p && laesIp(p.ip));
    if (l.length) l.forEach(tael); else ulaeselig();
  }, (s, alle) => tagBesoeg(s, alle, tael));
  return {
    // fortsat = næste bid af samme linje. Kun JSON må deles i bidder (erJson).
    linje(raa, fortsat = false) { if (!json.linje(raa, fortsat, laes.harHoved())) tael(laes(raa)); },
    erJson: (raa) => json.er(raa),
    resultat: () => (json.forfra(), { tal, grupper: [...grupper.values()].map((g) => ({ ...g, ip: [...g.ip.entries()].sort((a, b) => b[1] - a[1]) })).sort((a, b) => ORDEN[a.status] - ORDEN[b.status] || b.besoeg - a.besoeg) }),
  };
}
export function tjekLog(tekst, lister) {
  const s = lavSamler(lister);
  for (const l of String(tekst).split(/\r\n|\r|\n/)) s.linje(l);
  return s.resultat();
}
