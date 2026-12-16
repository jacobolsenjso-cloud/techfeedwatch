// Tjek af MCP-serveren (functions/mcp.js) mod det byggede site i dist/. Kør efter byg: node test-mcp-server.mjs
import fs from 'node:fs';
import path from 'node:path';
import { onRequest, overLoft } from './functions/mcp.js';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };
if (!fs.existsSync('dist/mcp-data/katalog.json')) { console.log('Byg først (dist/mcp-data mangler).'); process.exit(1); }

// Cloudflares ASSETS efterlignes med filerne i dist/.
const ASSETS = { fetch: async (req) => {
  const p = path.join('dist', decodeURIComponent(new URL(req.url).pathname));
  return fs.existsSync(p) && fs.statSync(p).isFile() ? new Response(fs.readFileSync(p), { status: 200 }) : new Response('nf', { status: 404 });
} };
let ip = 1;
const kald = async (krop, metode = 'POST') => {
  const r = await onRequest({ request: new Request('https://techfeedwatch.com/mcp', { method: metode, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.' + (ip++ % 250) }, body: metode === 'POST' ? JSON.stringify(krop) : undefined }), env: { ASSETS }, waitUntil: () => {} });
  return { status: r.status, data: r.status === 202 || r.status === 204 ? null : await r.json() };
};
const vaerktoej = async (name, args) => (await kald({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name, arguments: args } })).data.result;

const init = await kald({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } });
t('initialize svarer med serverens navn og samme protokol', init.data.result.serverInfo.name === 'techfeedwatch' && init.data.result.protocolVersion === '2025-06-18');
t('ukendt protokol får den nyeste', (await kald({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } })).data.result.protocolVersion === '2025-11-25');
t('notifikation giver 202 uden svar', (await kald({ jsonrpc: '2.0', method: 'notifications/initialized' })).status === 202);
const liste = (await kald({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).data.result.tools;
t('fire værktøjer, alle kun-læs', liste.length === 4 && liste.every((v) => v.annotations.readOnlyHint));

const s = await vaerktoej('search_site', { query: 'quantm computing', limit: 3 });
t('søgning med stavefejl finder artikler', s.structuredContent.articles.length > 0 && !s.isError);
const katalog = JSON.parse(fs.readFileSync('dist/mcp-data/katalog.json', 'utf8'));
t('søgning giver kun artikler, der må indekseres', s.structuredContent.articles.every((a) => katalog.some((k) => a.url.endsWith('/video/' + k.slug + '/'))));
const e = await vaerktoej('list_topics', {});
t('emner med antal', e.structuredContent.topics.length >= 10);
const ny = await vaerktoej('latest_articles', { topic: 'Investing & Trading', limit: 2 });
t('nyeste i et emne', ny.structuredContent.articles.length >= 1);
t('ukendt emne giver forklaring', (await vaerktoej('latest_articles', { topic: 'Gardening' })).isError === true);

const a = await vaerktoej('read_article', { url: 'https://techfeedwatch.com/video/how-trading-works-across-modern-financial-markets/' });
const art = a.structuredContent;
t('artikel: titel, dato, tekst og kilder', art.title && art.published === '2026-12-14' && art.text.length > 2000 && art.sources.length >= 3);
t('artikel: faktaboks med kilde-links', art.key_facts.length >= 3 && art.key_facts.every((f) => /^https?:\/\//.test(f.url)));
t('artikel: ingen markdown-links i teksten', !/\]\(/.test(art.text));
t('slug virker også', !(await vaerktoej('read_article', { url: 'how-trading-works-across-modern-financial-markets' })).isError);
t('fremmed adresse afvist', (await vaerktoej('read_article', { url: 'https://evil.example/video/x/' })).isError === true);
t('sti-tricks afvist', (await vaerktoej('read_article', { url: '../../godkend' })).isError === true);
const gammel = fs.readdirSync('src/content/videos').map((f) => f.replace(/\.md$/, '')).find((s2) => !katalog.some((k) => k.slug === s2));
t('noindex-artikel udleveres ikke', !gammel || (await vaerktoej('read_article', { url: gammel })).isError === true);

t('ukendt værktøj giver fejl', (await kald({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'delete_all' } })).data.error.code === -32602);
t('GET giver forklaring', (await kald(null, 'GET')).data.tools.length === 4);
let stop = false; for (let i = 0; i < 61; i++) stop = await overLoft('1.2.3.4', 1000);
t('loft: kald nr. 61 i samme minut afvises', stop === true && (await overLoft('1.2.3.4', 62000)) === false);
console.log(fejl ? `${fejl} FEJL af ${antal}` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
