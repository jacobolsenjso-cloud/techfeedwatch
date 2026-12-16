// MCP-server: https://techfeedwatch.com/mcp (16/12-2026, Jacobs ja: "vej 1", gratis for alle).
// AI-assistenter (Claude, ChatGPT og andre MCP-klienter) kan forbinde sig og søge, liste emner og læse artikler.
// Ingen AI på vores side og ingen nøgler: serveren læser kun sitets egne, offentlige filer under /mcp-data/
// (kun artikler, der må indekseres) og /search-pages.json. Protokol: MCP "Streamable HTTP", svar som JSON.
//
// Loft (gratis): højst 60 kald i minuttet pr. afsender, talt i hukommelsen. IP-adressen gemmes ikke, kun et kort
// hash, og kun i hukommelsen i op til et minut.
// Tælling: antal kald pr. værktøj pr. dag, uden personlige data. Gemmes kun, hvis KV-bindingen MCP_TAELLER findes
// i Cloudflare (se mcp-taeller-note nederst); ellers tælles intet. Skrives samlet højst hvert 10. minut.
import { lavSoegning } from '../src/lib/soeg.mjs';
import { soeg, emner } from '../src/lib/agent-vaerktoejer.mjs';

const SITE = 'https://techfeedwatch.com';
const VERSIONER = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const HOVEDER = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Authorization',
  'Cache-Control': 'no-store',
};
const svar = (data, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status, headers: HOVEDER });
const rpcFejl = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

export const VAERKTOEJER = [
  {
    name: 'search_site',
    title: 'Search TechFeedWatch',
    description: 'Search TechFeedWatch articles, tools, glossary terms and guides about AI, tech, fintech and crypto. Each article answers one real search question and cites named web sources. Small typos are tolerated.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'What to look for, for example "quantum computing" or "stablecoins".' }, limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Most articles to return. Default 8.' } }, required: ['query'] },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_topics',
    title: 'List topics',
    description: 'List the topics TechFeedWatch covers, with the number of articles in each and the topic page address.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'latest_articles',
    title: 'Latest articles',
    description: 'The newest TechFeedWatch articles, optionally within one topic (use a name from list_topics).',
    inputSchema: { type: 'object', properties: { topic: { type: 'string', description: 'Optional topic name, for example "Crypto".' }, limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Default 8.' } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'read_article',
    title: 'Read an article',
    description: 'Read a TechFeedWatch article in full: text, key facts with their sources, dates, author and the web sources it cites. Give its address or slug, for example one returned by search_site. When you use it, cite the article address.',
    inputSchema: { type: 'object', properties: { url: { type: 'string', description: 'Article address (https://techfeedwatch.com/video/...) or its slug.' } }, required: ['url'] },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

// ---------- loft og tælling (kun i hukommelsen pr. Cloudflare-instans) ----------
const LOFT = 60;
const vindue = new Map(); // hash -> { start, n }
async function hash(tekst) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('tfw-mcp:' + tekst));
  return [...new Uint8Array(b).slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export async function overLoft(ip, nu = Date.now()) {
  const h = await hash(ip || 'ukendt');
  const v = vindue.get(h);
  if (!v || nu - v.start > 60000) { vindue.set(h, { start: nu, n: 1 }); if (vindue.size > 5000) vindue.clear(); return false; }
  v.n++;
  return v.n > LOFT;
}

const taelling = {}; // "2026-12-16|search_site" -> antal, ikke skrevet endnu
let sidstSkrevet = 0;
function tael(navn) {
  const k = new Date().toISOString().slice(0, 10) + '|' + navn;
  taelling[k] = (taelling[k] || 0) + 1;
}
async function skrivTaelling(env) {
  if (!env || !env.MCP_TAELLER || Date.now() - sidstSkrevet < 600000) return;
  sidstSkrevet = Date.now();
  const dage = {};
  for (const [k, n] of Object.entries(taelling)) { const [dag, navn] = k.split('|'); (dage[dag] ||= {})[navn] = n; delete taelling[k]; }
  for (const [dag, tal] of Object.entries(dage)) {
    const noegle = 'mcp:' + dag;
    const gammel = (await env.MCP_TAELLER.get(noegle, 'json')) || {};
    for (const [navn, n] of Object.entries(tal)) gammel[navn] = (gammel[navn] || 0) + n;
    await env.MCP_TAELLER.put(noegle, JSON.stringify(gammel), { expirationTtl: 60 * 60 * 24 * 400 });
  }
}

// ---------- data (læst fra sitets egne filer, gemt i hukommelsen et kvarter) ----------
let cache = null;
async function hentData(hent) {
  if (cache && Date.now() - cache.tid < 900000) return cache.data;
  const [artikler, sider] = await Promise.all([
    hent('/mcp-data/katalog.json').then((r) => (r.ok ? r.json() : [])),
    hent('/search-pages.json').then((r) => (r.ok ? r.json() : [])).catch(() => []),
  ]);
  cache = { tid: Date.now(), data: { artikler, sider } };
  return cache.data;
}
const soegning = lavSoegning();
const tal = (v, std) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(20, Math.max(1, n)) : std; };
const slugFra = (s) => {
  const m = /^(?:https?:\/\/(?:www\.)?techfeedwatch\.com)?\/?(?:video\/)?([a-z0-9][a-z0-9-]{0,200})\/?$/i.exec(String(s || '').trim());
  return m ? m[1].toLowerCase() : null;
};

export async function koerVaerktoej(navn, args, hent) {
  const a = args && typeof args === 'object' ? args : {};
  if (navn === 'search_site') {
    const data = await hentData(hent);
    return soeg(a, { ...data, soegning, origin: SITE });
  }
  if (navn === 'list_topics') {
    return emner({ ...(await hentData(hent)), origin: SITE });
  }
  if (navn === 'latest_articles') {
    const { artikler } = await hentData(hent);
    const emne = String(a.topic || '').trim().toLowerCase();
    const valgt = emne ? artikler.filter((v) => (v.tags || []).some((t) => t.toLowerCase() === emne)) : artikler;
    if (emne && !valgt.length) return { error: 'Unknown topic. Use a name from list_topics.' };
    return { articles: valgt.slice(0, tal(a.limit, 8)).map((v) => ({ title: v.title, url: `${SITE}/video/${v.slug}/`, published: v.date, summary: v.summary, topics: v.tags })) };
  }
  if (navn === 'read_article') {
    const slug = slugFra(a.url);
    if (!slug) return { error: 'Give an article address on techfeedwatch.com (it contains /video/) or its slug.' };
    const r = await hent(`/mcp-data/artikel/${slug}.json`);
    if (!r.ok) return { error: 'No readable article at that address. Older articles are being rewritten and are not offered here yet; use search_site to find current ones.' };
    return await r.json();
  }
  return null;
}

// ---------- JSON-RPC ----------
export async function behandl(besked, hent) {
  const { id, method, params } = besked || {};
  const notifikation = id === undefined || id === null;
  if (!besked || besked.jsonrpc !== '2.0' || typeof method !== 'string') return rpcFejl(id, -32600, 'Invalid Request');
  if (method === 'initialize') {
    const onsket = params && params.protocolVersion;
    return {
      jsonrpc: '2.0', id,
      result: {
        protocolVersion: VERSIONER.includes(onsket) ? onsket : VERSIONER[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'techfeedwatch', title: 'TechFeedWatch', version: '1.0.0', websiteUrl: SITE },
        instructions: 'TechFeedWatch answers real search questions about AI, tech, fintech and crypto in plain English, built on named web sources. Search first, then read the article and cite its address.',
      },
    };
  }
  if (notifikation) return null; // fx notifications/initialized: intet svar
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: VAERKTOEJER } };
  if (method === 'tools/call') {
    const navn = params && params.name;
    if (!VAERKTOEJER.some((v) => v.name === navn)) return rpcFejl(id, -32602, 'Unknown tool: ' + navn);
    tael(navn);
    try {
      const ud = await koerVaerktoej(navn, params.arguments, hent);
      const fejl = !!(ud && ud.error);
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(ud, null, 1) }], structuredContent: ud, isError: fejl } };
    } catch (e) {
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: 'The tool failed. Try again in a moment.' }], isError: true } };
    }
  }
  return rpcFejl(id, -32601, 'Method not found: ' + method);
}

export async function onRequest({ request, env, waitUntil }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: HOVEDER });
  if (request.method === 'GET') {
    // Ingen server-til-klient-strøm. En browser, der åbner adressen, får en kort forklaring.
    if ((request.headers.get('Accept') || '').includes('text/event-stream')) return svar(null, 405);
    return svar({ name: 'TechFeedWatch MCP server', protocol: 'MCP Streamable HTTP (POST JSON-RPC)', tools: VAERKTOEJER.map((v) => v.name), docs: `${SITE}/llms.txt` });
  }
  if (request.method !== 'POST') return svar(rpcFejl(null, -32600, 'Use POST'), 405);
  if (await overLoft(request.headers.get('CF-Connecting-IP'))) return svar(rpcFejl(null, -32000, 'Too many requests: at most 60 a minute. Try again shortly.'), 429);

  let krop;
  try { krop = await request.json(); } catch (e) { return svar(rpcFejl(null, -32700, 'Parse error'), 400); }
  const hent = (sti) => (env && env.ASSETS ? env.ASSETS.fetch(new Request(new URL(sti, request.url))) : fetch(new URL(sti, request.url)));
  const liste = Array.isArray(krop) ? krop.slice(0, 20) : [krop];
  const svarene = (await Promise.all(liste.map((b) => behandl(b, hent)))).filter(Boolean);
  if (typeof waitUntil === 'function') waitUntil(skrivTaelling(env).catch(() => {}));
  if (!svarene.length) return svar(null, 202);
  return svar(Array.isArray(krop) ? svarene : svarene[0]);
}

// mcp-taeller-note: tællingen slås til ved at oprette et KV-navnerum i Cloudflare og binde det til Pages-projektet
// som MCP_TAELLER (Settings > Bindings). Gratis. Uden bindingen kører serveren som normalt og tæller intet.
