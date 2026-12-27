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
function citater(l) {
  const ud = [];
  let i = l.indexOf('"');
  while (i !== -1) {
    let s = '', j = i + 1, lukket = false;
    for (; j < l.length; j++) {
      if (l[j] === '\\' && j + 1 < l.length) { s += l[++j]; continue; }
      if (l[j] === '"') { if (l[j + 1] === '"' && s) { s += '"'; j++; continue; } lukket = true; break; }
      s += l[j];
    }
    if (!lukket) break;
    ud.push(s);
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
const IP_FELT = ['cfconnectingip', 'trueclientip', 'clientip', 'cip', 'realip', 'xrealip', 'remoteip', 'remoteaddr', 'remoteaddress', 'remotehost', 'ipaddress', 'sourceip', 'srcip', 'ip', 'address', 'host'];
const UA_FELT = ['clientrequestuseragent', 'useragent', 'httpuseragent', 'csuseragent', 'requestuseragent', 'ua', 'agent', 'crawler', 'bot', 'name'];
const XFF_FELT = ['xforwardedfor', 'httpxforwardedfor', 'forwardedfor'];
const vaelg = (felter, navne) => { for (const n of navne) if (felter.has(n) && felter.get(n)) return felter.get(n); return ''; };

function flad(o, ud = new Map(), dybde = 0) {
  if (dybde > 5) return ud;
  for (const [k, v] of Object.entries(o)) {
    if (Array.isArray(v) ? typeof v[0] === 'string' : typeof v !== 'object') { const n = ren(k); if (!ud.has(n)) ud.set(n, String(Array.isArray(v) ? v[0] : v)); }
    else if (v) flad(v, ud, dybde + 1);
  }
  return ud;
}
const fraFelter = (f) => ({ ip: vaelg(f, IP_FELT), ua: vaelg(f, UA_FELT), xff: vaelg(f, XFF_FELT) });

// Laver en læser, der husker overskrifter mellem linjerne (CSV og IIS).
export function lavLaeser() {
  let hoved = null, skille = '', w3c = null;
  return (raa) => {
    const l = raa.slice(0, MAX_LINJE).trim();
    if (!l) return null;
    if (l.startsWith('#')) { if (/^#fields:/i.test(l)) w3c = l.slice(8).trim().split(/\s+/).map(ren); return null; }
    if (w3c) {
      const c = l.split(/\s+/);
      const { ip, ua, xff } = fraFelter(new Map(w3c.map((n, i) => [n, c[i]])));
      return { ip, ua: ua.replace(/\+/g, ' '), xff };
    }
    if (l[0] === '{' || (l[0] === '[' && l[1] === '{')) {
      try { const o = JSON.parse(l.replace(/,$/, '')); return fraFelter(flad(Array.isArray(o) ? o[0] : o)); } catch { return { ip: '', ua: '' }; }
    }
    if (l === '[' || l === ']') return null;
    if (hoved) { const c = celler(l, skille); return fraFelter(new Map(hoved.map((n, i) => [n, c[i]]))); }
    const foerste = l.split(/[\s,;]/, 1)[0].replace(/^"|"$/g, '');
    if (!laesIp(foerste)) {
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
    if (anmodning !== -1) {
      const rest = c.slice(anmodning + 1);
      const xff = rest.find((x) => x && x.split(',').every((d) => laesIp(d))) || '';
      // Henvisningen (en adresse på nettet) og "-" er ikke navnet. Så et besøg fra en side OM GPTBot ikke forveksles med GPTBot.
      const ua = rest.filter((x) => x !== '-' && x !== xff && !/^(https?|android-app):/i.test(x)).find((x) => /^[^\s/]+\/[\d.]/.test(x) || findRobot(x)) || '';
      return { ip, ua, xff };
    }
    // "1.2.3.4 GPTBot" eller bare en adresse. En loglinje uden citater har også en sti, og den må ikke læses som navn.
    if (/\bHTTP\/\d/.test(l) || / (GET|POST|HEAD) /.test(l)) return { ip, ua: '' };
    return { ip, ua: ip ? l.slice(l.indexOf(ip) + ip.length).replace(/^[\s,;"]+|"$/g, '') : '' };
  };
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
export function lavSamler(lister) {
  const opslag = lavOpslag(lister), laes = lavLaeser(), husket = new Map(), grupper = new Map();
  const tal = { linjer: 0, laest: 0, ulaeste: 0, falsk: 0, ukendt: 0, net: 0, ok: 0, ingen: 0 };
  return {
    linje(raa) {
      const p = laes(raa);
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
      const k = `${d.status}|${d.robot?.token || ''}|${d.tekst}`;
      let g = grupper.get(k);
      if (!g) grupper.set(k, g = { status: d.status, robot: d.robot, firma: d.firma, tekst: d.tekst, besoeg: 0, ip: new Map() });
      g.besoeg++;
      g.ip.set(d.ip, (g.ip.get(d.ip) || 0) + 1);
    },
    resultat: () => ({ tal, grupper: [...grupper.values()].map((g) => ({ ...g, ip: [...g.ip.entries()].sort((a, b) => b[1] - a[1]) })).sort((a, b) => ORDEN[a.status] - ORDEN[b.status] || b.besoeg - a.besoeg) }),
  };
}
export function tjekLog(tekst, lister) {
  const s = lavSamler(lister);
  for (const l of String(tekst).split(/\r\n|\r|\n/)) s.linje(l);
  return s.resultat();
}
