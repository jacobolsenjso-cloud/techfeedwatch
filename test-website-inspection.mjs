// node test-website-inspection.mjs - tester køen, reglerne, sidelæseren og serverfunktionen bag /tools/website-inspection (29/12-2026). Intet net.
import * as I from './src/lib/inspektion.mjs';
import { laesSide, laesSitemap, rensLink, AGENT } from './src/lib/inspektion-side.mjs';
import { hentSide, hentSitemap, onRequest, glem, LOFTER } from './functions/api/website-inspection.js';
let antal = 0, fejl = 0;
const t = (navn, fik, ville = true) => { antal++; const a = JSON.stringify(fik), b = JSON.stringify(ville); if (a !== b) { fejl++; console.log('FEJL', navn, '\n  fik  ', a?.slice(0, 500), '\n  ville', b); } };

// ---------- sidelæseren ----------
const B = 'https://a.com/x/';
const s = laesSide(`<!doctype html><html><head><title>A &amp; B</title><meta name="Description" content="Hej"><link rel="canonical" href="/y/"><script>var a='<h1><a href="/falsk">';</script></head>
<body><h1 class="a>b">En</h1><a href="/et#top">1</a><a href='to?utm_source=x&b=1'>2</a><a href=//www.a.com/tre>3</a><a href="https://andet.com/">4</a><a href="mailto:x@a.com">5</a><a href="/fil.pdf">6</a><a href="/et">igen</a>
<!-- <h1>nej</h1><img src=x> --><div data-x="<a href='/snyd'><h1>"></div><svg><title>ikon</title></svg><img src=1><img src=2 alt=""><img src=3 alt="x"><img src=p width="1" height="1"><img src=4 aria-hidden="true"><noscript><img src=5></noscript></body></html>`, B);
t('titel', s.titel, 'A & B'); t('beskrivelse', s.beskrivelse, 'Hej'); t('kanonisk', s.kanonisk, 'https://a.com/y/'); t('h1', s.h1, 1);
t('links', s.links, ['https://a.com/et', 'https://a.com/x/to?b=1', 'https://www.a.com/tre']); t('billeder', [s.billeder, s.udenAlt], [4, 1]); t('ikke skjult', s.noindex, false);
t('svg-titel er ikke sidens titel', laesSide('<body><svg><title>Ikon</title></svg><h1>x</h1>', B).titel, null);
t('İ forskubber ikke teksten', (({ titel, h1, links }) => [titel, h1, links])(laesSide('<title>İİİİ</title><body><svg></svg><H1>x</H1><script></script><a href="/z">z</a>', B)), ['İİİİ', 1, ['https://a.com/z']]);
t('noindex', ['noindex', 'none', 'NOINDEX, follow', 'index,follow', 'max-snippet:-1'].map((c) => laesSide(`<meta name="robots" content="${c}">`, B).noindex), [true, true, true, false, false]);
t('base', laesSide('<base href="/mappe/"><body><a href="z">z</a>', B).links, ['https://a.com/mappe/z']);
t('bygges i browseren', [laesSide('<title>App</title><body><div id="root"></div><script src=a.js></script>', B).tomSide, laesSide(`<title>x</title><body><p>${'ord '.repeat(100)}</p><script></script>`, B).tomSide], [true, false]);
t('ødelagt html', ['<', '<a', '<a href="', '<title>', '<!--', '<h1', '</', '<img alt="'].map((h) => typeof laesSide(h, B).h1), Array(8).fill('number'));
for (const [n, h] of [['<a', '<a '.repeat(150000)], ['anførsel', '<p a="'.repeat(80000)], ['kommentar', '<!--'.repeat(100000)], ['svg', '<svg>'.repeat(90000)], ['<<', '<'.repeat(500000)], ['links', '<a href="/s">'.repeat(40000)], ['alt=', '<img ='.repeat(80000)]]) { const f = performance.now(); laesSide(h, B); t(`hurtig på ond side: ${n}`, performance.now() - f < 400); }
t('rensLink nej', ['javascript:alert(1)', 'http://a.com:8080/', 'https://u:p@a.com/', '/logout', '/shop?add-to-cart=5', '/cdn-cgi/l/email-protection', '/wp-admin/', '/a.JPG', 'https://b.com/', 'http://[', '/' + 'x'.repeat(600)].map((a) => rensLink(a, B, 'a.com')), Array(11).fill(null));
t('rensLink ja', ['/how-to-delete/', '/logout-explained', '?p=2', '/a&amp;b'].map((a) => rensLink(a, B, 'a.com')), ['https://a.com/how-to-delete/', 'https://a.com/logout-explained', 'https://a.com/x/?p=2', 'https://a.com/a&b']);
t('sitemap', laesSitemap('<urlset><url><loc>https://a.com/1</loc></url><url><loc> <![CDATA[https://www.a.com/2]]> </loc></url><url><loc>https://b.com/3</loc></url></urlset>', 'a.com').sider, ['https://a.com/1', 'https://www.a.com/2']);
t('sitemap-oversigt', laesSitemap('<sitemapindex><sitemap><loc>https://a.com/s1.xml</loc></sitemap><sitemap><loc>https://b.com/s.xml</loc></sitemap></sitemapindex>', 'a.com'), { sider: [], boern: ['https://a.com/s1.xml'] });

// ---------- serverfunktionen med falsk net ----------
const R = (krop, status = 200, h = {}) => new Response(status === 301 ? null : krop, { status, headers: { 'Content-Type': 'text/html', ...h } }), til = (l) => () => R('', 301, { Location: l });
function net(sider, dns = {}) {
  const set = [];
  const f = async (u, o) => {
    if (u.startsWith('https://cloudflare-dns.com/')) { const q = new URL(u).searchParams, n = q.get('name'); return new Response(JSON.stringify({ Answer: q.get('type') === 'A' ? [{ type: 1, data: dns[n] || '93.184.216.34' }] : [] })); }
    set.push(u);
    if (o.headers['User-Agent'] !== AGENT || o.redirect !== 'manual') throw new Error('forkert kald');
    const v = sider[u]; if (v instanceof Error) throw v;
    return v ? v() : R('nej', 404);
  };
  f.set = set; return f;
}
const hs = async (sider, u = 'https://a.com/', hjemme = null, dns) => { glem(); const n = net(sider, dns), r = await hentSide(u, hjemme, n); return { ...r, set: n.set }; };
const god = () => R('<title>T</title><body><h1>H</h1><a href="/b">b</a>');
let r = await hs({ 'https://a.com/': til('https://www.a.com/'), 'https://www.a.com/': god, 'https://www.a.com/robots.txt': () => R('Sitemap: https://www.a.com/s.xml\nUser-agent: *\nDisallow: /hemmelig', 200, { 'Content-Type': 'text/plain' }) });
t('forside', [r.status, r.url, r.hop, r.titel, r.links, r.sitemaps], ['ok', 'https://www.a.com/', 1, 'T', ['https://www.a.com/b'], ['https://www.a.com/s.xml']]);
t('selve siden sendes aldrig', JSON.stringify(r).includes('<h1'), false);
const forbudt = { 'https://a.com/robots.txt': () => R('User-agent: *\nDisallow: /p', 200, { 'Content-Type': 'text/plain' }), 'https://a.com/p': god };
r = await hs(forbudt, 'https://a.com/p', 'a.com'); t('robots.txt følges', [r.status, r.set], ['robots-nej', ['https://a.com/robots.txt']]);
r = await hs({ ...forbudt, 'https://a.com/robots.txt': () => R('User-agent: TechFeedWatch-Inspection\nDisallow: /', 200, { 'Content-Type': 'text/plain' }) }, 'https://a.com/q', 'a.com'); t('robots.txt kan nævne os', r.status, 'robots-nej');
t('robots.txt nede', (await hs({ 'https://a.com/robots.txt': () => R('', 503) }, 'https://a.com/q', 'a.com')).status, 'robots-fejl');
r = await hs({ 'https://a.com/u': til('https://b.com/') }, 'https://a.com/u', 'a.com'); t('forlader ikke sitet', [r.status, r.set.some((x) => new URL(x).hostname === 'b.com')], ['ud', false]);
t('404 og 503', [(await hs({}, 'https://a.com/z', 'a.com')).http, (await hs({ 'https://a.com/z': () => R('', 503) }, 'https://a.com/z', 'a.com')).http], [404, 503]);
t('ikke html', (await hs({ 'https://a.com/z': () => R('x', 200, { 'Content-Type': 'image/png' }) }, 'https://a.com/z', 'a.com')).status, 'ikke-html');
t('ring af viderestillinger', (await hs({ 'https://a.com/z': til('https://a.com/z') }, 'https://a.com/z', 'a.com')).status, 'loekke');
t('X-Robots-Tag', (await hs({ 'https://a.com/z': () => R('<h1>x', 200, { 'X-Robots-Tag': 'noindex' }) }, 'https://a.com/z', 'a.com')).noindex, true);
t('X-Robots-Tag til en anden robot', (await hs({ 'https://a.com/z': () => R('<h1>x', 200, { 'X-Robots-Tag': 'otherbot: noindex' }) }, 'https://a.com/z', 'a.com')).noindex, false);
t('brud og langsom', [(await hs({ 'https://a.com/z': new Error('x') }, 'https://a.com/z', 'a.com')).status, (await hs({ 'https://a.com/z': Object.assign(new Error('t'), { name: 'TimeoutError' }) }, 'https://a.com/z', 'a.com')).status], ['intet-svar', 'langsom']);
for (const [n, dns] of [['privat', '10.0.0.5'], ['lokal', '127.0.0.1'], ['metadata', '169.254.169.254']]) { r = await hs({ 'https://a.com/': god }, 'https://a.com/', null, { 'a.com': dns }); t(`lukket net: ${n}`, [r.status, r.set], ['lukket', []]); }
for (const l of ['http://127.0.0.1/', 'http://a.com:22/', 'file:///etc/passwd', 'http://x.internal/']) { r = await hs({ 'https://a.com/': til(l) }); t(`viderestilling til ${l}`, [r.status, r.set.length], ['lukket', 2]); }
glem(); { const n = net({ 'https://a.com/1': god, 'https://a.com/2': god }); await hentSide('https://a.com/1', 'a.com', n); await hentSide('https://a.com/2', 'a.com', n); t('robots.txt spørges kun én gang', n.set.filter((x) => x.endsWith('robots.txt')).length, 1); }
glem(); t('sitemap hentes', await hentSitemap('https://a.com/s.xml', 'a.com', net({ 'https://a.com/s.xml': () => R('<urlset><loc>https://a.com/1</loc>') })), { status: 'ok', sider: ['https://a.com/1'], boern: [] });
const post = (krop, h = {}, metode = 'POST') => onRequest({ request: new Request('https://techfeedwatch.com/api/website-inspection', { method: metode, headers: { Origin: 'https://techfeedwatch.com', ...h }, body: metode === 'POST' ? (typeof krop === 'string' ? krop : JSON.stringify(krop)) : undefined }) });
t('afvisninger', await Promise.all([post('', {}, 'GET'), post({ side: 'https://a.com/' }, { Origin: 'https://ond.com' }), post('{'), post({ side: 'http://127.0.0.1/' }), post({ side: 'http://localhost/' }), post({ side: 'file:///x' }), post({ side: 'https://b.com/', hjemme: 'a.com' }), post({ sitemap: 'https://a.com/s.xml' }), post({ side: ['https://a.com/'] }), post('null')].map(async (p) => (await p).status)), [405, 403, 400, 400, 400, 400, 400, 400, 400, 400]);
{ const st = []; for (let i = 0; i < LOFTER.minut + 3; i++) st.push((await post('{', { 'CF-Connecting-IP': '9.9.9.9' })).status); t('bremse pr. besøgende', st.filter((x) => x === 429).length, 3); }

// ---------- køen ----------
const D = (o = {}) => ({ status: 'ok', http: 200, hop: 0, titel: null, beskrivelse: null, h1: 1, kanonisk: null, noindex: false, billeder: 0, udenAlt: 0, links: [], ...o });
async function gaaIgennem(sider, valg = {}) {
  const set = [];
  const kald = async (k) => { const u = k.side || k.sitemap; set.push(u); const v = sider[u]; if (typeof v === 'function') return v(); return v ? { url: u, ...v } : k.sitemap ? { status: 'ingen' } : { status: 'http', http: 404, url: u }; };
  return { ...(await I.inspicer('a.com', { kald, vent: async () => {}, ...valg })), set };
}
const H = 'https://a.com';
r = await gaaIgennem({
  [H + '/']: D({ titel: 'Hjem', beskrivelse: 'h', links: [H + '/et', H + '/et/', H + '/to', H + '/vaek', H + '/gammel', H + '/ud', H + '/fil'], sitemaps: [H + '/s.xml'] }),
  [H + '/s.xml']: { status: 'ok', sider: [H + '/et', H + '/kun-sitemap', H + '/skjult'], boern: [] },
  [H + '/et']: D({ titel: 'Ens', beskrivelse: 'e', links: [H + '/vaek', H + '/'] }), [H + '/to']: D({ titel: 'ens', beskrivelse: 't', h1: 2 }),
  [H + '/gammel']: D({ url: H + '/to', hop: 2, titel: 'ens', beskrivelse: 't', h1: 2 }), [H + '/ud']: { status: 'ud' }, [H + '/fil']: { status: 'ikke-html' },
  [H + '/kun-sitemap']: D({ titel: 'S', beskrivelse: 's', billeder: 3, udenAlt: 2 }), [H + '/skjult']: D({ noindex: true }),
});
const fund = (p) => r.rum.find((x) => x.url === H + p)?.fund.map((f) => f.id);
t('rum', r.rum.map((x) => I.sti(x.url)).sort(), ['/', '/et', '/kun-sitemap', '/skjult', '/to', '/vaek']);
t('ingen side hentes to gange', new Set(r.set).size, r.set.length);
t('fund', ['/', '/et', '/to', '/vaek', '/kun-sitemap', '/skjult'].map(fund), [[], ['titelens'], ['titelens', 'h1flere', 'omvej'], ['doed'], ['alt'], ['skjult']]);
t('død side viser, hvem der linker', r.rum.find((x) => x.url === H + '/vaek').fund[0].mere.sort(), [H + '/', H + '/et']);
t('skjult og i sitemap', r.rum.find((x) => x.url === H + '/skjult').fund[0].hvad.includes('sitemap'));
t('status og flere', [r.status, r.flere], ['ok', 0]);
const mange = { [H + '/']: D({ links: Array.from({ length: 80 }, (_, i) => `${H}/${i % 2 ? '?p=' : 's'}${i}`) }) }; for (let i = 0; i < 80; i++) mange[`${H}/${i % 2 ? '?p=' : 's'}${i}`] = D();
r = await gaaIgennem(mange); t('højst 50 rum', [r.rum.length, r.flere, r.set.length <= 52], [50, 31, true]); t('sider uden ? først', r.rum.filter((x) => !x.url.includes('?')).length, 41);
t('forside afvist', await (async () => { const x = await gaaIgennem({ [H + '/']: { status: 'http', http: 403 } }); return [x.status, x.http, x.rum]; })(), ['http', 403, []]);
r = await gaaIgennem({ [H + '/']: { status: 'intet-svar' }, 'http://a.com/': D({ links: [] }) }); t('kun http', [r.status, r.rum[0].fund[0].id], ['ok', 'usikker']);
r = await gaaIgennem({ [H + '/']: { status: 'robots-fejl' }, 'http://a.com/': D() }); t('https nede: prøver http', r.status, 'ok');
r = await gaaIgennem({ [H + '/']: { status: 'http', http: 526 }, 'http://a.com/': D() }); t('ugyldigt certifikat: prøver http', r.status, 'ok');
{ let sek = 0; r = await gaaIgennem({ [H + '/']: D({ links: [H + '/1'] }), [H + '/1']: { status: 'travl' } }, { vent: async (ms) => { sek += ms; }, stop: () => sek >= 2000 }); t('stop virker også under en pause', [r.status, sek <= 4000], ['stoppet', true]); }
{ let n = 0; r = await gaaIgennem({ [H + '/']: D({ links: [H + '/1'] }), [H + '/1']: () => { if (!n++) throw new Error('x'); return D({ url: H + '/1' }); } }); t('ét nyt forsøg ved serverfejl', [r.status, r.rum.length, r.rum[1].status], ['ok', 2, 'ok']); }
{ const x = { [H + '/']: D({ links: [1, 2, 3, 4, 5, 6].map((i) => `${H}/${i}`) }) }; for (let i = 1; i < 7; i++) x[`${H}/${i}`] = () => { throw new Error('nede'); }; r = await gaaIgennem(x); t('stopper, når serveren er nede', [r.status, r.set.length < 12], ['nede', true]); }
r = await gaaIgennem({ [H + '/']: D({ links: [H + '/1', H + '/2', H + '/3'] }), [H + '/1']: () => ({ status: 'nok' }) }); t('serverens bremse stopper tjekket', r.status, 'nok');
{ let stop = false; r = await gaaIgennem({ [H + '/']: D({ links: [H + '/1', H + '/2', H + '/3', H + '/4'] }), [H + '/1']: () => { stop = true; return D({ url: H + '/1' }); }, [H + '/2']: D() }, { stop: () => stop }); t('stop-knappen', [r.status, r.rum.every((x) => x.status !== 'koe' && x.status !== 'igang'), r.flere >= 2], ['stoppet', true, true]); }
r = await gaaIgennem({ [H + '/']: D({ links: [H + '/1', H + '/2', H + '/3'] }), [H + '/1']: { status: 'robots-nej' }, [H + '/2']: { status: 'http', http: 403 }, [H + '/3']: { status: 'http', http: 502 } });
t('kan ikke tjekkes er ikke en fejl', r.rum.slice(1).map(I.tilstand), ['ikke', 'ikke', 'ret']);

// ---------- regler, tekst og grænse ----------
const et = (d, u = H + '/x') => I.findFund([{ url: u, status: 'ok', fra: [], data: { hop: 0, titel: 'T', beskrivelse: 'B', h1: 1, billeder: 0, udenAlt: 0, ...d } }])[0].fund.map((f) => f.id);
t('canonical', [et({ kanonisk: H + '/x/' }), et({ kanonisk: 'http://www.a.com/x' }), et({ kanonisk: H + '/y', titel: null }), et({ kanonisk: H + '/y', noindex: true })], [[], [], ['kanon'], ['skjult']]);
t('mangler', [et({ titel: null }), et({ beskrivelse: null }), et({ h1: 0 }), et({ h1: 0, tomSide: true }), et({ h1: 0, afkortet: true }), et({ hop: 1 }), et({ hop: 2 })], [['titel'], ['tekst'], ['h1'], [], [], [], ['omvej']]);
t('rumnavne', ['/', '/blog/my-first-post/', '/about.html', '/%C3%A6ble', '/%E0%A4%A', '/?s=x'].map((p) => I.rumNavn(H + p)), ['Home', 'My first post', 'About', 'Æble', '%E0%A4%A', '?s=x']);
t('csv mod formler', ['=1+1', '+4', '-x', '@a', 'a,b', 'a"b,', 'fin'].map(I.celle), ['"\'=1+1"', '"\'+4"', '"\'-x"', '"\'@a"', '"a,b"', '"a""b,"', 'fin']);
const n = I.tael(I.EKSEMPEL); t('eksemplet', [n.ret, n.se, n.fin, n.ikke], [2, 4, 8, 1]);
const liste = I.rettelseListe('example-bakery.com', I.EKSEMPEL); t('liste', [liste.includes('FIX FIRST'), liste.indexOf('Page not found') < liste.indexOf('Hidden from search'), liste.includes('/staff/'), liste.includes('undefined')], [true, true, true, false]);
t('csv-linjer', I.tilCsv(I.EKSEMPEL).split('\r\n').length, 16);
t('alle regler er hele', Object.values(I.REGLER).every((x) => ['ret', 'se'].includes(x.alvor) && x.navn && x.billede && x.ret.endsWith('.')));
const lager = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; }, L = lager(), dag = new Date('2026-12-29T23:59:00Z');
for (let i = 0; i < 5; i++) I.taelOp(L, dag);
t('5 om dagen', [I.PR_DAG, I.brugtIDag(L, dag), I.brugtIDag(L, new Date('2026-12-30T00:00:01Z'))], [5, 5, 0]);
t('lager slået fra eller ødelagt', [I.brugtIDag({ getItem() { throw new Error(); } }), I.brugtIDag({ getItem: () => 'x{' }), I.brugtIDag({ getItem: () => 'null' })], [0, 0, 0]);
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`); process.exit(fejl ? 1 : 0);
