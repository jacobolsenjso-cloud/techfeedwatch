// node test-site-pas.mjs - tester src/lib/site-pas.mjs og functions/api/site-passport.js (27/12-2026). Intet net.
import { maaNavn, erOffentlig, passer, maaVi, visum, laesHoved, ren, mailRegel, hentMailRegel, skjultAfHoved, maskinlinje, stempler, AGENT } from './src/lib/site-pas.mjs';
import { parseRobots } from './src/lib/robots-match.mjs';
import { lavPas, onRequest } from './functions/api/site-passport.js';
let antal = 0, fejl = 0;
const t = (navn, fik, ville) => { antal++; if (JSON.stringify(fik) !== JSON.stringify(ville)) { fejl++; console.log('FEJL', navn, '\n  fik  ', JSON.stringify(fik), '\n  ville', JSON.stringify(ville)); } };

t('navne', ['example.com', 'a.b.dk', 'localhost', 'x.local', 'db.internal', 'x.arpa', '10.0.0.1', '', null].map(maaNavn), [true, true, false, false, false, false, false, false, false]);
t('åbne adresser', ['8.8.8.8', '104.16.1.1', '172.32.0.1', '2606:4700::1111', '2a00:1450:4001::1'].map(erOffentlig), Array(5).fill(true));
const lukkede = ['10.1.2.3', '127.0.0.1', '0.0.0.0', '169.254.169.254', '172.16.0.1', '192.168.1.1', '100.64.0.1', '192.0.2.1', '224.0.0.1', '999.1.1.1', '::1', '::', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '64:ff9b::a00:1', '2002:a00:1::1', '2001:db8::1', '2001::1', 'x'];
t('lukkede adresser', lukkede.filter(erOffentlig), []);
t('jokertegn', [['/', '/a'], ['/a', '/b'], ['/*.pdf$', '/x/y.pdf'], ['/*.pdf$', '/x.pdf?1'], ['/a*b*c', '/a1b2c3'], ['/a*c$', '/ac'], ['/a*a$', '/a'], ['/$', '/'], ['/$', '/a'], ['*', '/']].map((x) => passer(...x)), [true, false, true, false, true, true, false, true, false, true]);
const t0 = Date.now(); passer('/' + '*a'.repeat(5000) + 'b', '/' + 'a'.repeat(5000)); t('ondsindet mønster er hurtigt', Date.now() - t0 < 500, true);
t('må vi', ['', 'User-agent: *\nDisallow: /', 'User-agent: *\nDisallow: /\nAllow: /$', 'User-agent: techfeedwatch-passport\nDisallow: /', 'User-agent: GPTBot\nDisallow: /'].map((r) => maaVi(parseRobots(r), '/')), [true, false, true, false, true]);
const v = visum(parseRobots('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /privat'));
t('visum', [v.length, v.find((x) => x.token === 'GPTBot').ja, v.find((x) => x.token === 'ClaudeBot').ja], [17, false, true]);

const side = `<!doctype html><html lang="en-GB"><head><!-- <title>Nej</title> --><script>var a="<title>Nej</title>"</script><title>
 A &amp; B &#8211; Caf&#xe9; </title><meta content='It&apos;s > good' name=description><META PROPERTY="og:site_name" CONTENT="Acme"><meta property="og:image" content="/x.png">
 <link rel="shortcut icon" href="/f.ico"><link rel=apple-touch-icon href="//cdn.example.net/i.png?a=1&amp;b=2"><link rel="canonical" href="/"><meta name="robots" content="index, follow"></head><body><title>Nej</title><meta name="robots" content="noindex"></body>`;
t('hoved', laesHoved(side, 'https://example.com/'), { titel: 'A & B – Café', beskrivelse: "It's > good", navn: 'Acme', billede: true, ikon: 'https://cdn.example.net/i.png?a=1&b=2', kanonisk: true, sprog: 'en-GB', noindex: false });
t('farligt ikon', ['javascript:alert(1)', 'data:image/svg+xml,x', 'http://a.com/i.ico'].map((h) => laesHoved(`<link rel=icon href="${h}">`, 'https://a.com/').ikon), [null, null, null]);
t('ødelagt html', ['', '<', '<title>Abc', '<meta name="description" content="x', '<!-- <title>x</title>', '<link rel=icon href>'].map((h) => laesHoved(h, 'https://a.com/').titel), [null, null, 'Abc', null, null, null]);
t('noindex', ['noindex', 'NONE', 'nofollow, noindex', 'index', 'max-snippet:-1'].map((c) => laesHoved(`<meta name=robots content="${c}">`, 'https://a.com/').noindex), [true, true, true, false, false]);
t('ren', [ren('a\u202eb\n\n c'), ren('&amp;lt;'), ren('x'.repeat(400)).length, ren('&#0;&#xD800;a')], ['a b c', '&lt;', 300, 'a']);
t('mail', [null, [], ['v=spf1'], ['"v=DMARC1; p=reject"'], ['v=DMARC1;p=quarantine;sp=none'], ['v=DMARC1; p=none; sp=reject'], ['v=DMARC1']].map(mailRegel), ['Could not read', 'No rule found', 'No rule found', 'Fake mail is rejected', 'Fake mail goes to spam', 'Only monitored', 'Rule found']);
t('mail net', [await hentMailRegel('a.com', async () => { throw new Error('x'); }), await hentMailRegel('a.com', async () => new Response('{"Status":3}')), await hentMailRegel('a.com', async () => new Response('{"Status":2}'))], ['Could not read', 'No rule found', 'Could not read']);
t('stempler', stempler(v).map((x) => x.firma + ' ' + x.svar), ['OpenAI Mixed', 'Anthropic Allowed', 'Perplexity Allowed', 'Google Allowed', 'Microsoft Allowed', 'Apple Allowed', 'Meta Allowed', 'Common Crawl Allowed']);
t('maskinlinje', [maskinlinje('a-b.com').length, maskinlinje('a-b.com').slice(0, 13)], [44, 'P<WEBA<B<COM<']);

// Serverfunktionen mod et opdigtet net
const net = (sider, dns = {}) => { const set = []; const f = async (u, o) => {
  if (u.startsWith('https://cloudflare-dns.com/')) { const p = new URL(u).searchParams; const ip = dns[p.get('name')] ?? '93.184.216.34'; return new Response(JSON.stringify({ Status: 0, Answer: p.get('type') === 'A' && ip ? [{ type: 1, data: ip }] : [] })); }
  set.push(u); if (o.headers['User-Agent'] !== AGENT || o.redirect !== 'manual') throw new Error('forkert kald');
  const s = sider[u]; if (!s) return new Response('', { status: 404 }); if (s === 'brud') throw new TypeError('net');
  return new Response(s.krop ?? '', { status: s.status ?? 200, headers: s.h ?? { 'Content-Type': 'text/html; charset=utf-8' } }); }; f.set = set; return f; };
const til = (l) => ({ status: 301, h: { Location: l } }), R = (krop) => ({ krop, h: { 'Content-Type': 'text/plain' } });
let n = net({ 'https://a.com/': til('https://www.a.com/'), 'https://www.a.com/': { krop: side, h: { 'Content-Type': 'text/html', 'Strict-Transport-Security': 'max-age=100' } }, 'https://www.a.com/robots.txt': R('User-agent: CCBot\nDisallow: /\nSitemap: https://www.a.com/s.xml') });
let p = await lavPas('a.com', n);
t('viderestilling', [p.forside.status, p.forside.vaert, p.forside.https, p.forside.hsts, p.forside.navn, p.robots.sitemap, p.robots.visum.find((x) => x.token === 'CCBot').ja], ['ok', 'www.a.com', true, true, 'Acme', true, false]);
t('kun robots og forside', n.set, ['https://a.com/robots.txt', 'https://a.com/', 'https://www.a.com/robots.txt', 'https://www.a.com/']);
n = net({ 'https://a.com/robots.txt': R('User-agent: *\nDisallow: /'), 'https://a.com/': { krop: side } }); p = await lavPas('a.com', n);
t('robots siger nej', [p.forside.status, n.set.length, p.robots.visum.every((x) => !x.ja)], ['robots-nej', 1, true]);
n = net({ 'https://a.com/robots.txt': { status: 503 } }); p = await lavPas('a.com', n);
t('robots kan ikke læses', [p.forside.status, p.robots.status, n.set.length], ['robots-fejl', 'fejl', 1]);
t('afvist', (await lavPas('a.com', net({ 'https://a.com/': { status: 403 } }))).forside.status, 'afvist');
t('ikke html', (await lavPas('a.com', net({ 'https://a.com/': { h: { 'Content-Type': 'image/png' } } }))).forside.status, 'ikke-html');
t('brud', (await lavPas('a.com', net({ 'https://a.com/': 'brud' }))).forside.status, 'fejl');
t('html i stedet for robots', (await lavPas('a.com', net({ 'https://a.com/robots.txt': { krop: '<html>' }, 'https://a.com/': { krop: side } }))).robots.status, 'ingen');
t('privat adresse', await lavPas('a.com', net({}, { 'a.com': '10.0.0.5' })), { status: 'findes-ikke' });
t('findes ikke', await lavPas('a.com', net({}, { 'a.com': '' })), { status: 'findes-ikke' });
for (const [navn, l] of [['internt navn', 'http://db.internal/'], ['ip', 'http://169.254.169.254/latest'], ['port', 'https://a.com:8080/'], ['privat dns', 'https://ond.com/'], ['fil', 'file:///etc/passwd'], ['login', 'https://u:p@a.com/']]) {
  n = net({ 'https://a.com/': til(l) }, { 'ond.com': '192.168.0.1' }); p = await lavPas('a.com', n);
  t('viderestilling til ' + navn, [p.forside.status, n.set.every((u) => u.startsWith('https://a.com/') && !u.includes('@'))], ['fejl', true]);
}
n = net({ 'https://a.com/': til('/') }); p = await lavPas('a.com', n); t('løkke stopper', [p.forside.status, n.set.length <= 8], ['fejl', true]);
t('stor side skæres', (await lavPas('a.com', net({ 'https://a.com/': { krop: '<title>Stor</title>' + 'x'.repeat(3e6) } }))).forside.titel, 'Stor');

const kald = (krop, h = { Origin: 'https://techfeedwatch.com' }, metode = 'POST') => onRequest({ request: new Request('https://techfeedwatch.com/api/site-passport', { method: metode, headers: h, body: metode === 'POST' ? krop : undefined }) }).then((r) => r.status);
t('adgang', [await kald('', {}, 'GET'), await kald('{}', {}), await kald('{}', { Origin: 'https://ond.com' }), await kald('ikke json'), await kald('{"domain":"127.0.0.1"}'), await kald('{"domain":"x.local"}')], [405, 403, 403, 400, 400, 400]);
const mange = []; for (let i = 0; i < 12; i++) mange.push(await kald('{}', { Origin: 'https://techfeedwatch.com', 'CF-Connecting-IP': '1.2.3.4' }));
t('loft', [mange.filter((x) => x === 400).length, mange.filter((x) => x === 429).length], [10, 2]);
t('İ forskubber ikke teksten', laesHoved('<title>İİİİİİİİ</title><style></style><meta name="description" content="D">', 'https://a.com/').beskrivelse, 'D');

// X-Robots-Tag til én bestemt robot skjuler ikke siden for alle (29/12-2026)
t('skjult for alle', ['noindex', 'none', 'NOINDEX, nofollow', 'nofollow, noindex', 'googlebot: noindex', 'Googlebot: nofollow, noindex', '*: noindex', 'max-snippet:20, noindex', 'unavailable_after: Fri, 25 Jun 2030 15:00:00 PST, noindex', 'noindex, otherbot: nofollow', 'otherbot: nofollow, googlebot: noindex'].map((x) => skjultAfHoved(x)), Array(11).fill(true));
t('ikke skjult', [null, '', 'nofollow', 'otherbot: noindex', 'otherbot: noindex, nofollow', 'googlebot-news: noindex', 'googlebot: nofollow, otherbot: noindex', 'unavailable_after: 25 Jun 2030 15:00:00 PST', 'noindexed', 'max-snippet: none-x'].map((x) => skjultAfHoved(x)), Array(10).fill(false));
{ let n = 0; t('mail ét udfald', [await hentMailRegel('a.com', async () => { if (!n++) throw new Error('x'); return new Response('{"Status":3}'); }), n], ['No rule found', 2]); }
t('klokkeslæt er ikke et robotnavn', skjultAfHoved('unavailable_after: 6/25/2010, 3:00:00 PM, noindex'), true);
t('mellemrum i stedet for komma', [skjultAfHoved('noindex nofollow'), skjultAfHoved('googlebot: nofollow noindex'), skjultAfHoved('max-image-preview: none')], [true, true, false]);
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
