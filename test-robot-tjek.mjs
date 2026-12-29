// node test-robot-tjek.mjs - logikken bag /tools/ai-bot-verifier (27/12-2026). Bruger faste lister, ikke de hentede.
import fs from 'node:fs';
import { laesIp, lavOpslag, findRobot, doem, slaaFra, lavLaeser, lavSamler, rigtigIp, tjekLog, ROBOTTER } from './src/lib/robot-tjek.mjs';
import { lavUdsnit, BANER } from './src/lib/paskontrol.mjs';
import { AI_CRAWLERE } from './src/lib/robots-match.mjs';
let fejl = 0, antal = 0;
const t = (navn, f, v) => { antal++; const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) { fejl++; console.log(`FEJL ${navn}\n  fik   ${JSON.stringify(f)}\n  ville ${JSON.stringify(v)}`); } };
const L = (...p) => ({ dato: '2026-12-01', praefikser: p });
const lister = {
  gptbot: L('20.0.0.0/24', '2001:db8:1::/48'), 'chatgpt-user': L('20.0.1.0/28'), anthropic: L('21.0.0.0/22'), google: L('66.249.64.0/27'), 'google-kunder': L('35.1.0.0/16'),
  bingbot: L('40.0.0.0/24'), amazonbot: L('100.24.149.244'), 'meta-net': L('57.141.0.0/16'), 'grok-build': L('3.16.189.94/32'), cloudflare: L('104.16.0.0/13', '2606:4700::/32'),
};
const opslag = lavOpslag(lister);
const dom = (ip, ua = '') => doem(laesIp(ip), ua, opslag, lister).status;
const tk = (ua) => findRobot(ua)?.token || null;

// Adresser
t('ip gyldige', ['1.2.3.4', ' 1.2.3.4:443 ', '[::1]:80', '::ffff:1.2.3.4', '2001:DB8::1'].map((x) => laesIp(x)?.tekst), ['1.2.3.4', '1.2.3.4', '::1', '1.2.3.4', '2001:db8::1']);
t('ip ugyldige', ['1.2.3', '1.2.3.256', '1.2.3.4.5', '1::2::3', ':::', '12:34', '12:34:56', 'abc', '', null, '1.2.3.4/24', '::1.2.3', '1:2:3:4:5:6:7:8:9'].map((x) => laesIp(x)), Array(13).fill(null));
t('ipv6 kort og lang er ens', laesIp('2001:db8::1').bits === laesIp('2001:0db8:0:0:0:0:0:1').bits, true);
t('præfiks kant', ['20.0.0.0', '20.0.0.255', '20.0.1.15', '20.0.1.16'].map((x) => [...opslag(laesIp(x))]), [['gptbot'], ['gptbot'], ['chatgpt-user'], []]);
t('uden /32', [...opslag(laesIp('100.24.149.244'))], ['amazonbot']);

// Navne
t('navne', ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)', 'mozilla (compatible; claudebot/1.0; +claudebot@anthropic.com)', 'Googlebot-Image/1.0', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'meta-externalagent/1.1', 'Mozilla/5.0 (Macintosh) Chrome/131', 'NotGPTBot/1.0', 'GPTBotX', 'Applebot-Extended'].map(tk), ['GPTBot', 'ClaudeBot', 'Googlebot', 'Bingbot', 'meta-externalagent', null, null, null, 'Applebot-Extended']);
t('hver robot kan findes', ROBOTTER.filter((r) => tk(`x (compatible; ${r.token}/1.0)`) !== r.token).map((r) => r.token), []);
t('ingen dubletter', new Set(ROBOTTER.map((r) => r.token.toLowerCase())).size, ROBOTTER.length);
t('meta-externalfetcher kan gå uden om', AI_CRAWLERE.find((r) => r.token === 'meta-externalfetcher').respekterer, false);

// Domme
t('ægte', dom('20.0.0.5', 'GPTBot/1.4'), 'ok');
t('ægte ipv6', dom('2001:db8:1::9', 'GPTBot/1.4'), 'ok');
t('falsk', dom('9.9.9.9', 'GPTBot/1.4'), 'falsk');
t('andet firmas adresse', doem(laesIp('66.249.64.1'), 'GPTBot', opslag, lister).tekst, 'It says it is GPTBot, but the address belongs to Google.');
t('samme firma, anden liste', dom('20.0.1.1', 'GPTBot'), 'net');
t('Googles kunder er ikke Googlebot', dom('35.1.2.3', 'Googlebot/2.1'), 'falsk');
t('kontrolnavn', dom('66.249.64.1', 'Google-Extended'), 'falsk');
t('meta', [dom('57.141.0.1', 'meta-externalagent/1.1'), dom('9.9.9.9', 'meta-externalagent/1.1'), dom('57.141.0.1')], ['net', 'ukendt', 'net']);
t('grok', [dom('9.9.9.9', 'GrokBot/1.0'), dom('3.16.189.94', 'GrokBot/1.0'), dom('3.16.189.94')], ['ukendt', 'net', 'net']);
t('uden liste', dom('9.9.9.9', 'MistralAI-Training/1.0'), 'ukendt');
t('proxy er aldrig falsk', [dom('104.16.1.1', 'GPTBot'), dom('10.0.0.1', 'GPTBot'), dom('fd00::1', 'GPTBot'), dom('104.16.1.1')], ['ukendt', 'ukendt', 'ukendt', 'ingen']);
t('kun adresse', [dom('20.0.0.5'), dom('9.9.9.9')], ['ok', 'ingen']);

// Slå fra
t('regel', slaaFra(findRobot('GPTBot'), 'ok').regel, 'User-agent: GPTBot\nDisallow: /');
t('falsk får ingen regel', slaaFra(findRobot('GPTBot'), 'falsk').regel, '');
t('assistent er ikke sikker', /^Not for certain/.test(slaaFra(findRobot('ChatGPT-User'), 'ok').tekst), true);
t('delinger advares', /previews/.test(slaaFra(findRobot('facebookexternalhit/1.1'), 'net').tekst), true);
t('søgning advares', ['Googlebot', 'OAI-SearchBot', 'PerplexityBot', 'meta-webindexer', 'DuckAssistBot'].map((x) => /disappear|remove/.test(slaaFra(findRobot(x), 'ok').tekst)), Array(5).fill(true));
t('ukendt navn', slaaFra(findRobot('GrokBot'), 'ukendt').regel, '');

// Loglinjer
const l1 = (s) => { const r = lavLaeser()(s); return r && [r.ip, tk(r.ua)]; };
const GPT = 'Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)';
t('combined', l1(`20.0.0.5 - - [27/Dec/2026:10:00:00 +0100] "GET / HTTP/1.1" 200 512 "-" "${GPT}"`), ['20.0.0.5', 'GPTBot']);
t('domæne forrest', l1(`eksempel.dk:443 20.0.0.5 - - [27/Dec/2026:10:00:00 +0100] "GET / HTTP/1.1" 200 512 "-" "${GPT}"`), ['20.0.0.5', 'GPTBot']);
t('GPTBot i stien er ikke GPTBot', l1('9.9.9.9 - - [x] "GET /blog/GPTBot HTTP/1.1" 200 1 "https://a.dk/GPTBot" "Mozilla/5.0 (Windows) Chrome/131"'), ['9.9.9.9', null]);
t('GPTBot i henvisning uden navn', l1('9.9.9.9 - - [x] "GET / HTTP/1.1" 200 1 "https://a.dk/GPTBot" "-"'), ['9.9.9.9', null]);
t('common log uden navn', l1('9.9.9.9 - - [x] "GET /GPTBot HTTP/1.0" 200 1'), ['9.9.9.9', null]);
t('citattegn i navnet', l1('9.9.9.9 - - [x] "GET / HTTP/1.1" 200 1 "-" "Mozilla/5.0 \\"x\\" GPTBot/1.0"'), ['9.9.9.9', 'GPTBot']);
t('bare adresse', l1('20.0.0.5'), ['20.0.0.5', null]);
t('adresse og navn', [l1('20.0.0.5 GPTBot'), l1('20.0.0.5, GPTBot'), l1('20.0.0.5\tMozilla/5.0 (compatible; ClaudeBot/1.0)')], [['20.0.0.5', 'GPTBot'], ['20.0.0.5', 'GPTBot'], ['20.0.0.5', 'ClaudeBot']]);
t('uciteret loglinje', l1('9.9.9.9 GET /GPTBot HTTP/1.1 200'), ['9.9.9.9', null]);
t('json', [l1(JSON.stringify({ ClientIP: '20.0.0.5', ClientRequestUserAgent: GPT, ClientRequestURI: '/ClaudeBot' })), l1(JSON.stringify({ request: { remote_ip: '20.0.0.5', headers: { 'User-Agent': [GPT] } } }))], [['20.0.0.5', 'GPTBot'], ['20.0.0.5', 'GPTBot']]);
t('ødelagt json', l1('{"ClientIP":"1.2'), ['', null]);
const flere = (s) => { const f = lavLaeser(); return s.split('\n').map(f).filter(Boolean).map((r) => [r.ip, tk(r.ua)]); };
t('csv', flere(`time,"User Agent","Client IP"\n10:00,"Mozilla/5.0 (KHTML, like Gecko; GPTBot/1.4)",20.0.0.5\n10:01,Chrome,9.9.9.9`), [['20.0.0.5', 'GPTBot'], ['9.9.9.9', null]]);
t('csv semikolon', flere('ip;user_agent\n20.0.0.5;GPTBot/1.4'), [['20.0.0.5', 'GPTBot']]);
t('iis', flere('#Software: IIS\n#Fields: date c-ip cs-method cs-uri-stem cs(User-Agent) sc-status\n2026-12-27 20.0.0.5 GET /ClaudeBot Mozilla/5.0+(compatible;+GPTBot/1.4) 200'), [['20.0.0.5', 'GPTBot']]);

// Proxyer: den højre side er vores egen, den venstre kan den besøgende selv skrive
const rig = (ip, xff) => rigtigIp(ip, xff, opslag)?.tekst;
t('bag cloudflare', rig('104.16.1.1', '9.9.9.9'), '9.9.9.9');
t('forfalsket xff', rig('104.16.1.1', '20.0.0.5, 9.9.9.9'), '9.9.9.9');
t('direkte besøg stoler ikke på xff', rig('9.9.9.9', '20.0.0.5'), '9.9.9.9');
t('to proxyer', rig('10.0.0.1', '9.9.9.9, 104.16.1.1'), '9.9.9.9');

// Hele loggen
const log = [`20.0.0.5 - - [x] "GET / HTTP/1.1" 200 1 "-" "${GPT}"`, `20.0.0.6 - - [x] "GET /a HTTP/1.1" 200 1 "-" "${GPT}"`, `9.9.9.9 - - [x] "GET /.env HTTP/1.1" 404 1 "-" "${GPT}"`, '8.8.4.4 - - [x] "GET / HTTP/1.1" 200 1 "-" "Mozilla/5.0 (Windows) Chrome/131"', 'vrøvl', ''].join('\r\n');
const r = tjekLog(log, lister);
t('tal', r.tal, { linjer: 5, laest: 4, ulaeste: 1, falsk: 1, ukendt: 0, net: 0, ok: 2, ingen: 1 });
t('grupper', r.grupper.map((g) => [g.status, g.robot?.token || null, g.besoeg, g.ip.map((x) => x[0])]), [['falsk', 'GPTBot', 1, ['9.9.9.9']], ['ok', 'GPTBot', 2, ['20.0.0.5', '20.0.0.6']], ['ingen', null, 1, ['8.8.4.4']]]);

// Paskontrollen: få prikker, men altid de rigtige tal
{
  const sum = (x, f) => BANER.map((s) => x.filter((y) => y.status === s).reduce((a, y) => a + y[f], 0));
  const G = (...a) => a.map(([status, besoeg]) => ({ status, besoeg, robot: null, firma: 'X' }));
  const mange = Array.from({ length: 90 }, (_, i) => ({ status: BANER[i % 5], besoeg: 1 + ((i * 7919) % 5000), robot: { token: 'T' + i } }));
  for (const [navn, g] of [['få', G(['ok', 2], ['falsk', 1])], ['skæv', G(['falsk', 298788], ['net', 1])], ['mange grupper', mange]]) {
    const u = lavUdsnit(g);
    t('udsnit ' + navn, [sum(u, 'antal'), u.length <= 36, u.every((x) => x.antal > 0)], [sum(g, 'besoeg'), true, true]);
  }
  t('udsnit tomt', lavUdsnit([]), []);
}

// Må ikke fryse: lange, besværlige linjer og en stor log
const ondt = ['"'.repeat(1e6), '\\'.repeat(1e6), '1.2.3.4 ' + '"a/1 '.repeat(2e5), ':'.repeat(1e6), '{'.repeat(1e6), ' '.repeat(1e6) + 'x', '-GPTBot'.repeat(2e5), '1.2.3.4,'.repeat(2e5), 'a:'.repeat(5e5), '#Fields: ' + ' '.repeat(1e6)];
let s = Date.now(); for (const o of ondt) tjekLog(o, lister); t('besværlige linjer under 1 sek.', Date.now() - s < 1000, true);
s = Date.now(); const stor = Array.from({ length: 200000 }, (_, i) => `9.${i % 250}.${(i >> 8) % 250}.${i % 199} - - [x] "GET /${i} HTTP/1.1" 200 1 "-" "${GPT}"`).join('\n'); const sr = tjekLog(stor, lister);
t('200.000 linjer', [sr.tal.falsk, Date.now() - s < 15000], [200000, true]); console.log(`200.000 linjer: ${Date.now() - s} ms`);

// De hentede lister
const ægte = JSON.parse(fs.readFileSync('src/data/robotlister.json', 'utf8')).lister;
t('alle lister findes', [...new Set(ROBOTTER.map((x) => x.liste).filter(Boolean))].filter((id) => !(ægte[id]?.praefikser.length)), []);
t('alle præfikser kan læses', Object.values(ægte).flatMap((x) => x.praefikser).filter((p) => !laesIp(p.split('/')[0])), []);
t('kilder er https', Object.values(ægte).every((x) => x.kilde.startsWith('https://')), true);
{ const o = lavOpslag(ægte); const foerste = (id) => laesIp(ægte[id].praefikser.find((p) => p.includes('.')).split('/')[0]);
  t('hver robot godkendes på sin egen liste', ROBOTTER.filter((x) => x.liste && !x.kontrol).filter((x) => doem(foerste(x.liste), x.token, o, ægte).status !== 'ok').map((x) => x.token), []);
  t('fremmed adresse afvises', ROBOTTER.filter((x) => x.liste && !x.kontrol).filter((x) => doem(laesIp('203.0.113.9'), x.token, o, ægte).status !== 'falsk').map((x) => x.token), []); }

// JSON-logs: mange besøg på én linje, pænt opstillet, pakket ind eller klippet over (29/12-2026)
{ const b = (ip, ua = 'GPTBot/1.3', mere = {}) => ({ ip, userAgent: ua, ...mere }), tre = [b('20.0.0.5'), b('20.0.0.6'), b('9.9.9.9')];
  const T = (s) => { const r = tjekLog(s, lister).tal; return [r.laest, r.ok, r.falsk, r.ulaeste]; };
  const PAEN = (o) => JSON.stringify(o, null, 2);
  t('json liste på én linje', T(JSON.stringify(tre)), [3, 2, 1, 0]);
  t('json liste pænt opstillet', [T(PAEN(tre)), T(JSON.stringify(tre, null, '\t').replace(/\n/g, '\r\n'))], [[3, 2, 1, 0], [3, 2, 1, 0]]);
  t('json ét besøg pr. linje i en liste', T('[\n' + tre.map((x) => JSON.stringify(x)).join(',\n') + '\n]'), [3, 2, 1, 0]);
  t('json pakket ind', [T(JSON.stringify({ Records: tre })), T(PAEN({ meta: { v: 1 }, data: { logs: tre } })), T(PAEN({ host: 'web-1', logs: tre }))], [[3, 2, 1, 0], [3, 2, 1, 0], [3, 2, 1, 0]]);
  t('json pæne besøg efter hinanden', T(tre.map(PAEN).join('\n')), [3, 2, 1, 0]);
  t('json tegn i tekst', T(PAEN([b('20.0.0.5', 'GPTBot/1.3 {[" \\ ]}', { sti: '/a"}],[{' }), b('20.0.0.6')])), [2, 2, 0, 0]);
  t('json liste med adresser', [T('["20.0.0.5", "20.0.0.6"]'), T(PAEN(['20.0.0.5', '20.0.0.6 GPTBot']))], [[2, 2, 0, 0], [2, 2, 0, 0]]);
  t('json med lister i besøget', T(PAEN([b('20.0.0.5', 'GPTBot', { headers: [{ name: 'a' }, { name: 'b' }], porte: [80, 443] })])), [1, 1, 0, 0]);
  t('json over 8000 tegn', T(JSON.stringify(b('20.0.0.5', 'GPTBot', { x: 'y'.repeat(20000) }))), [1, 1, 0, 0]);
  t('klippet ndjson-linje tager ikke de næste med', [T('{"ip":"20.0.0.5","userAgent":"GPT\n' + tre.map((x) => JSON.stringify(x)).join('\n')), T('{"ip":"20.0.0.5","a":1,\n' + tre.map((x) => JSON.stringify(x)).join('\n'))], [[3, 2, 1, 1], [3, 2, 1, 1]]);
  t('en løs parentes tager ikke en almindelig log med', T('{\n20.0.0.5 - - [x] "GET / HTTP/1.1" 200 1 "-" "GPTBot/1.3"\n[\n20.0.0.6\n20.0.0.7'), [3, 3, 0, 1]);
  t('klippet til sidst', T(JSON.stringify(tre).slice(0, -20)), [2, 2, 0, 1]);
  t('[ i en almindelig log', T('[x] 20.0.0.5 "GET / HTTP/1.1" 200 1 "-" "GPTBot/1.3"\n[::1] GPTBot'), [2, 1, 0, 0]);
  t('json i bidder', [1, 7, 50].map((n) => { const s = lavSamler(lister), l = JSON.stringify(tre), k = s.erJson(l); for (let i = 0; i < l.length; i += n) s.linje(l.slice(i, i + n), i > 0); return [k, s.resultat().tal.ok]; }), [[true, 2], [true, 2], [true, 2]]);
  { const l = Array.from({ length: 50000 }, (_, i) => b('20.0.0.' + (i % 256))), s = JSON.stringify(l), a = performance.now(); t('50.000 besøg på én linje', T(s)[0], 50000); t('dyb json går hurtigt', T('['.repeat(200000))[0], 0); const ms = performance.now() - a; t('json fart', ms < 8000 || ms, true); } }
// Fundet af kontrollanter, der prøvede at bryde JSON-læseren
{ const T = (s) => { const r = tjekLog(s, lister), n = r.tal; return [n.laest, n.ok, n.falsk, n.ulaeste]; }, navne = (s) => tjekLog(s, lister).grupper.map((g) => [g.status, g.robot?.token || null, g.besoeg]);
  const v = (n, ua = 'GPTBot/1.3') => ({ ip: '20.0.0.' + n, ua }), tre = [v(1), v(2), v(3)], linje = tre.map((x) => '    ' + JSON.stringify(x)).join(',\n');
  t('klippet indpakning', [T('{\n  "logs": [\n' + linje + ',\n'), T(JSON.stringify({ logs: tre }).slice(0, -2)), T(JSON.stringify({ logs: tre }).slice(0, -10)), T('{\n "logs": [\n  {"ip":"20.0.0.1"},\n  {"ip":"20.0.0.2"},\n')], [[3, 3, 0, 0], [3, 3, 0, 0], [2, 2, 0, 1], [2, 2, 0, 0]]);
  t('indpakning med egen adresse', [T('{\n  "host": "10.0.0.1",\n  "logs": [\n' + linje + '\n  ]\n}'), T(JSON.stringify({ meta: { ip: '10.0.0.1' }, logs: tre }))], [[3, 3, 0, 0], [3, 3, 0, 0]]);
  t('ødelagt besøg midt i en indpakning', T('{"logs":[\n' + JSON.stringify(v(1)) + ',\n{"ip":"20.0.0.2","ua":"GPT\n' + JSON.stringify(v(3)) + '\n]}'), [2, 2, 0, 1]);
  t('hel indpakning giver ingen sprungne linjer', [T('{"logs":[\n' + linje.replace(/^ +/gm, '') + '\n]}'), T('{"logs":[\n' + linje + '\n]}\n')], [[3, 3, 0, 0], [3, 3, 0, 0]]);
  t('klippet ndjson med en åben liste', T('{"ip":"20.0.0.1","ua":"GPTBot","tags":[\n' + tre.map((x) => JSON.stringify(x)).join('\n')), [3, 3, 0, 1]);
  t('lister med adresser i et objekt', [T(JSON.stringify({ blocked: ['20.0.0.5', '20.0.0.6'] }, null, 2)), T(JSON.stringify({ ip: ['20.0.0.5', '20.0.0.6'] })), T(JSON.stringify([['20.0.0.5', 'GPTBot/1.3'], ['20.0.0.6', 'GPTBot/1.3']], null, 1))], [[2, 2, 0, 0], [2, 2, 0, 0], [2, 2, 0, 0]]);
  t('csv med [] forrest', T('tags,client_ip,user_agent\n[],20.0.0.1,GPTBot/1.3\n["a"],20.0.0.2,GPTBot/1.3'), [2, 2, 0, 0]);
  t('adressen ligger i en liste', navne(JSON.stringify({ userAgent: 'GPTBot/1.3', client: 'x', hops: [{ address: '20.0.0.5' }, { address: '10.0.0.2' }] })), [['ok', 'GPTBot', 1]]);
  t('AWS CloudTrail', T(JSON.stringify({ Records: [{ sourceIPAddress: '20.0.0.5', userAgent: 'GPTBot/1.3' }, { sourceIPAddress: '9.9.9.9', userAgent: 'GPTBot/1.3' }] })), [2, 1, 1, 0]);
  const waf = (ip) => ({ timestamp: 1, httpRequest: { clientIp: ip, headers: [{ name: 'Host', value: 'x.com' }, { name: 'User-Agent', value: 'GPTBot/1.3' }] } });
  t('AWS WAF', [navne(JSON.stringify(waf('20.0.0.5')) + '\n' + JSON.stringify(waf('9.9.9.9'))), T(JSON.stringify([waf('20.0.0.5'), waf('9.9.9.9')], null, 2))], [[['falsk', 'GPTBot', 1], ['ok', 'GPTBot', 1]], [2, 1, 1, 0]]);
  t('Docker', navne(JSON.stringify({ log: '20.0.0.5 - - [x] "GET / HTTP/1.1" 200 1 "-" "GPTBot/1.3"\n', stream: 'stdout' })), [['ok', 'GPTBot', 1]]);
  { const s = lavSamler(lister), r = JSON.stringify({ ...v(1), x: 'y'.repeat(4000) }); s.linje('{"logs":['); for (let i = 0; i < 9000; i++) s.linje(r + ','); s.linje('{"ip":"20.0.0.9","ua":"GPTBot"}]}'); t('indpakning over 30 MB', s.resultat().tal.ok, 9001); } }
// Anden runde: ingen besøg må forsvinde i stilhed
{ const T = (s) => { const n = tjekLog(typeof s === 'string' ? s : JSON.stringify(s), lister).tal; return [n.laest, n.ok, n.falsk, n.ulaeste]; }, begge = (o) => [T(o), T(JSON.stringify(o, null, 2))], to = (x) => [x, x];
  const v = (n, ua = 'GPTBot/1.3') => ({ ip: '20.0.0.' + n, ua }), LOG = (n) => '20.0.0.' + n + ' - - [x] "GET / HTTP/1.1" 200 1 "-" "GPTBot/1.3"';
  t('blandede robotnavne', begge({ logs: [v(1, 'GPTBot'), v(2, ''), v(3, 'Chrome'), { ip: '9.9.9.9', ua: 'GPTBot' }] }).map((x) => x[0]), [4, 4]);
  t('CloudWatch', [...begge({ events: [1, 2, 3].map((n) => ({ logStreamName: 'web', message: LOG(n), eventId: '3' })) }), T(JSON.stringify({ events: [1, 2, 3].map((n) => ({ message: LOG(n), eventId: '3' })) }).slice(0, -12))], [...to([3, 3, 0, 0]), [2, 2, 0, 1]]);
  t('loglinje og felter blandet', T({ events: [{ message: LOG(5) }, v(2)] }), [2, 2, 0, 0]);
  t('servere med egen adresse', begge({ servers: [{ host: '10.0.0.1', logs: [v(1), v(2), v(3)] }, { host: '10.0.0.2', logs: [v(4)] }] }), to([4, 4, 0, 0]));
  t('et besøg med en kæde er ét besøg', [T({ ...v(1), upstreams: [{ address: '10.0.0.2', name: 'bot-backend' }] }), T({ ...v(1), chain: [v(1), { ip: '10.0.0.2', ua: 'nginx/1.2' }] })], to([1, 1, 0, 0]));
  t('et besøg pr. nøgle', begge({ a: v(1), b: v(2), c: v(3) }), to([3, 3, 0, 0]));
  t('flere tal på en linje', T('[\n  {\n    "ip": "20.0.0.1",\n    "ua": "GPTBot/1.3",\n    "ports": [\n      80, 443\n    ]\n  }\n]'), [1, 1, 0, 0]);
  t('linjer i en liste', T(JSON.stringify({ lines: ['20.0.0.5 GPTBot', '20.0.0.6'] }, null, 2))[0], 2);
  t('Elastic', T({ source: { ip: '9.9.9.9' }, user_agent: { name: 'Other', original: 'GPTBot/1.3' } }), [1, 0, 1, 0]);
  t('besøg klippet i kæden tælles ikke forkert', T(JSON.stringify({ logs: [v(1), { ...v(2), chain: [v(7), v(8)] }] }).slice(0, -8)), [1, 1, 0, 1]);
  { const s = JSON.stringify({ host: '10.0.0.1', events: Array.from({ length: 60000 }, (_, i) => (i % 2 ? { message: LOG(i % 256) } : v(i % 256))), slut: 1 }), maal = (n) => { const m = lavSamler(lister); for (let i = 0; i < s.length; i += n) m.linje(s.slice(i, i + n), i > 0); const r = m.resultat().tal; return [r.laest, r.ulaeste]; };
    t('stor indpakning i bidder', [maal(65536), maal(999983)], to([60000, 0])); } }
// Tredje runde: rigtige logformater, hvor samme besøg eller serverens adresse står flere steder
{ const T = (s) => tjekLog(typeof s === 'string' ? s : JSON.stringify(s), lister).grupper.flatMap((g) => g.ip.map(([ip, n]) => [g.status, g.robot?.token || '', ip, n])).sort(), OK = (n, a = 1) => ['ok', 'GPTBot', '20.0.0.' + n, a];
  const v = (n) => ({ ip: '20.0.0.' + n, ua: 'GPTBot/1.3' }), LOG = (n) => '20.0.0.' + n + ' - - [29/Dec/2026:10:00:00 +0000] "GET / HTTP/1.1" 200 1 "-" "GPTBot/1.3"';
  const lam = { headers: { 'User-Agent': 'GPTBot/1.3', 'X-Forwarded-For': '20.0.0.5' }, requestContext: { identity: { sourceIp: '20.0.0.5', userAgent: 'GPTBot/1.3' } } };
  t('AWS Lambda', [T(lam), T([lam, lam])], [[OK(5)], [OK(5, 2)]]);
  t('Elastic hit med fields', T({ _source: { clientip: '20.0.0.5', agent: 'GPTBot/1.3' }, fields: { clientip: ['20.0.0.5'], agent: ['GPTBot/1.3'] } }), [OK(5)]);
  const fb = (ip) => ({ agent: { name: 'web1', type: 'filebeat' }, host: { name: 'web1', ip: [ip] }, source: { address: '20.0.0.5', ip: '20.0.0.5' }, user_agent: { original: 'GPTBot/1.3', name: 'GPTBot' } });
  t('Filebeat', [T(fb('10.0.0.4')), T(fb('203.0.113.4')), T({ hits: { hits: [{ _source: fb('10.0.0.4') }] } })], [[OK(5)], [OK(5)], [OK(5)]]);
  t('loglinje et lag nede', [T({ _index: 'x', _source: { message: LOG(5), host: { name: 'web1', ip: ['10.0.0.4'] } } }), T({ _source: { log: LOG(5), kubernetes: { host: '10.0.0.9', pod_ip: '10.0.0.8' } } })], [[OK(5)], [OK(5)]]);
  t('liste ved siden af et enkelt besøg', [T({ logs: [v(5), v(6)], latest: v(6) }), T({ request: { ip: '203.0.113.50', userAgent: 'curl/8.1' }, logs: [v(5), v(6)] }), T({ host: '203.0.113.4', agent: 'filebeat', logs: [v(5), v(6)] })], [[OK(5), OK(6)], [OK(5), OK(6)], [OK(5), OK(6)]]);
  t('samlet under robottens navn', [T({ bot: 'GPTBot', visits: [{ ip: '20.0.0.5', path: '/' }, { ip: '20.0.0.6', path: '/x' }] }), T({ host: '10.0.0.1', visitors: [{ ip: '20.0.0.5' }, { ip: '20.0.0.6' }] }).length], [[OK(5), OK(6)], 2]);
  t('klient og server', [T({ client: { ip: '20.0.0.5', user_agent: 'GPTBot/1.3' }, server: { ip: '10.0.0.1', agent: 'nginx/1.2' } }), T({ httpRequest: { userAgent: 'GPTBot/1.3', remoteIp: '20.0.0.5' }, jsonPayload: { remoteIp: '20.0.0.5', enforcedSecurityPolicy: { name: 'block-bots' } } })], [[OK(5)], [OK(5)]]);
  t('Loki', T({ data: { result: [{ stream: { host: '10.0.0.1' }, values: [['1', LOG(5)], ['2', LOG(6)]] }] } }), [OK(5), OK(6)]);
  t('Traefik og Grafana', [T({ ClientAddr: '20.0.0.5:123', ClientHost: '20.0.0.5', RequestHost: 'x.com', 'request_User-Agent': 'GPTBot/1.3' }), T([{ line: LOG(5), timestamp: '1', fields: {} }])], [[OK(5)], [OK(5)]]);
  { const lav = (n) => JSON.stringify({ logs: Array.from({ length: n }, (_, i) => ({ ...v(i % 256), x: 'y'.repeat(300) })), latest: v(6) }), maal = (s) => { const m = lavSamler(lister); for (let i = 0; i < s.length; i += 65536) m.linje(s.slice(i, i + 65536), i > 0); return m.resultat().tal.laest; };
    t('lille og stor giver det samme', [maal(lav(30)), maal(lav(20000))], [30, 20000]); } }
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
