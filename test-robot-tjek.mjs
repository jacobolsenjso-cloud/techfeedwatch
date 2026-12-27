// node test-robot-tjek.mjs - logikken bag /tools/ai-bot-verifier (27/12-2026). Bruger faste lister, ikke de hentede.
import fs from 'node:fs';
import { laesIp, lavOpslag, findRobot, doem, slaaFra, lavLaeser, rigtigIp, tjekLog, ROBOTTER } from './src/lib/robot-tjek.mjs';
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
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
