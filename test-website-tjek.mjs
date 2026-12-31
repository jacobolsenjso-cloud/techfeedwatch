// node test-website-tjek.mjs - samlingen bag /tools/website-check/ (29/12-2026). Intet net.
import { findFund, EKSEMPEL } from './src/lib/inspektion.mjs';
import { saml, somTekst, renTekst, maalt, besoegstal, ingenFart, efterStop, START_FEJL, EKSEMPEL_SVAR } from './src/lib/website-tjek.mjs';
let antal = 0, fejl = 0;
const t = (navn, fik, ville = true) => { antal++; const a = JSON.stringify(fik), b = JSON.stringify(ville); if (a !== b) { fejl++; console.log('FEJL', navn, '\n  fik  ', a?.slice(0, 600), '\n  ville', b); } };

const A = 'https://a.com', idag = '2026-12-29';
const side = (sti, mere = {}, resten = {}) => ({ url: /^http/.test(sti) ? sti : A + sti, status: 'ok', fra: [], sitemap: false, data: { hop: 0, titel: 'T' + sti, beskrivelse: 'B' + sti, h1: 1, kanonisk: null, noindex: false, billeder: 0, udenAlt: 0, ...mere }, ...resten });
const sider = (rum, mere = {}) => ({ status: 'ok', rum: findFund(rum), flere: 0, ...mere });
const pas = (forside = {}, robots = {}) => ({ status: 'ok', forside: { status: 'ok', https: true, hsts: true, billede: true, ...forside }, robots: { status: 'ok', sitemap: true, visum: [{ token: 'Googlebot', ja: true }], ...robots } });
const lukket = { visum: [{ token: 'Googlebot', ja: false }] };
const id = (r) => [...r.ret, ...r.se].map((x) => x.id);
const ikke = (r) => r.ikke.map((x) => x.titel);
const felt = (r, navn) => r.fakta.flatMap((g) => g.felter).find(([k]) => k === navn)?.[1];

t('intet galt', id(saml({ sider: sider([side('/')]), pas: pas(), idag })), []);
let r = saml({ sider: sider([side('/')]), idag });
t('undervejs meldes ikke som fejl', [r.fakta, r.ikke], [[], []]);

// ---------- Forsiden: noindex og robots.txt ----------
t('kun noindex', id(saml({ sider: sider([side('/', { noindex: true })]), pas: pas(), idag })), ['forside-skjult']);
t('kun spærret', id(saml({ sider: sider([side('/')]), pas: pas({}, lukket), idag })), ['forside-spaerret']);
t('begge på "/": ét punkt', id(saml({ sider: sider([side('/', { noindex: true })]), pas: pas({}, lukket), idag })), ['forside-spaerret-skjult']);
t('forside på /en/: to punkter, robots er kun prøvet på "/"', id(saml({ sider: sider([side('/en/', { noindex: true })]), pas: pas({}, lukket), idag })), ['forside-skjult', 'forside-spaerret']);
r = saml({ sider: sider([side('/', { noindex: true }), side('/x', { noindex: true })]), pas: pas(), idag });
t('forsiden står ikke også under de andre skjulte', r.ret.map((p) => [p.id, p.steder.map((s) => s.url)]), [['forside-skjult', [A + '/']], ['skjult', [A + '/x']]]);

// ---------- https ----------
const H = 'http://a.com/';
t('http og passet kunne ikke komme ind', saml({ sider: sider([side(H)]), pas: pas({ status: 'fejl' }), idag }).ret.map((x) => x.titel), ['No https']);
t('https virker et sted: ikke "No https"', id(saml({ sider: sider([side(H)]), pas: pas(), idag })), ['https-ustabil']);
t('https sender til http', saml({ sider: sider([side(H)]), pas: pas({ https: false }), idag }).ret.map((x) => x.titel), ['No https']);
r = saml({ sider: sider([side('/'), side('http://a.com/gammel')]), pas: pas(), idag });
t('enkelte sider uden https', r.ret.map((x) => [x.titel, x.steder.length]), [['Pages that open without https', 1]]);

// ---------- Sider bygget af scripts og meget lange sider ----------
r = saml({ sider: sider([side('/'), side('/app', { titel: null, beskrivelse: null, h1: 0, tomSide: true })]), pas: pas(), idag });
t('scriptside: titel er ukendt, ikke manglende', [id(r), ikke(r)], [[], ['Titles, headings and links on pages built by scripts']]);
r = saml({ sider: sider([side('/', { titel: 'App' }), side('/a', { titel: 'App', tomSide: true, h1: 0 })]), pas: pas(), idag });
t('ens titel med en scriptside tæller ikke', id(r), []);
r = saml({ sider: sider(['/', '/a', '/b'].map((s) => side(s, { titel: 'Ens', tomSide: s === '/b', h1: 1 }))), pas: pas(), idag });
t('ens titel: kun de sikre', r.se.map((p) => p.steder.map((s) => s.mere)), [[[A + '/a'], [A + '/']]]);
r = saml({ sider: sider([side('/', { titel: null, afkortet: true })]), pas: pas(), idag });
t('afkortet side', [id(r), ikke(r)], [[], ['The end of very long pages']]);
t('manglende titel meldes ellers', id(saml({ sider: sider([side('/', { titel: null })]), pas: pas(), idag })), ['titel']);
t('intet delebillede på scriptside er uvist', id(saml({ sider: sider([side('/', { tomSide: true })]), pas: pas({ billede: false }), idag })), []);
t('intet delebillede', id(saml({ sider: sider([side('/')]), pas: pas({ billede: false }), idag })), ['billede']);

// ---------- Domænet ----------
const reg = (udloeber, mere = {}) => ({ status: 'ok', domaene: 'a.com', oprettet: '2020-01-01', udloeber, dnssec: true, ...mere });
const udl = (d) => saml({ sider: sider([side('/')]), pas: pas(), reg: reg(d), mail: 'Fake mail is rejected', idag }).se.map((x) => x.titel);
t('udløber om 30 dage', udl('2027-01-28'), ['The domain is up for renewal soon']);
t('udløber om 31 dage', udl('2027-01-29'), []);
t('er udløbet', udl('2026-12-01'), ['The domain date has passed']);
t('ingen dato', udl(null), []);
r = saml({ sider: sider([side('/')]), pas: pas(), reg: { status: 'fejl' }, mail: 'Could not read', idag });
t('registret svarede ikke', [ikke(r), felt(r, 'Registered')], [['Domain dates', 'Protection against fake mail'], 'Could not read']);
t('registret viser ikke datoer', felt(saml({ sider: sider([side('/')]), reg: { status: 'intet-register' }, idag }), 'Expires'), 'Not published');
t('alder', felt(saml({ sider: sider([side('/')]), reg: reg(null), idag }), 'Registered'), 'Jan 1, 2020 (6 years, 11 months ago)');
t('helt nyt domæne', felt(saml({ sider: sider([side('/')]), reg: reg(null, { oprettet: '2026-12-20' }), idag }), 'Registered'), 'Dec 20, 2026 (less than a month ago)');

// ---------- Farten ----------
const m = (category, p75 = 5200) => ({ metrics: [{ id: 'LARGEST_CONTENTFUL_PAINT_MS', title: 'Largest Contentful Paint', p75, category }] });
const fart = (f) => saml({ sider: sider([side('/')]), pas: pas(), fart: f, idag });
const lab = (score) => [{ id: 'largest-contentful-paint', title: 'Largest Contentful Paint', value: '5.0 s', score }];
t('langsom hos rigtige besøgende', fart({ field: m('SLOW') }).se[0].tekst, 'Google calls this poor for visitors to the front page, based on the last 28 days. Largest Contentful Paint: 5.2 s.');
t('hele sitets tal i sidens felt', fart({ field: m('SLOW'), fieldIsOrigin: true }).se[0].tekst.includes('the website as a whole'));
t('hele sitets tal', besoegstal({ field: null, originField: m('FAST') }).helt);
t('middel er ikke en fejl', id(fart({ field: m('AVERAGE') })), []);
t('rigtige besøg vinder over testen', id(fart({ field: m('FAST'), lab: lab(0.1) })), []);
t('kun testen', [id(fart({ lab: lab(0.1) })), id(fart({ lab: lab(0.6) })), id(fart({ lab: lab(null) }))], [['fart'], [], []]);
t('fart fejlede', ikke(fart({ fejl: 'Google did not answer.' })), ['Speed']);
t('tomt svar fra Google', id(fart({})), []);
t('tal', [maalt('CUMULATIVE_LAYOUT_SHIFT_SCORE', 25), maalt('X', 200), maalt('X', 1000)], ['0.25', '200 ms', '1.0 s']);
t('Googles tekst uden markdown', renTekst('Use `font-display` [Learn more](https://x.y/z)'), 'Use font-display Learn more');
t('ingen point fra Google', JSON.stringify(fart({ scores: { performance: 41, seo: 88 }, lab: lab(0.1) })).match(/41|88/), null);

// ---------- Ikke tjekket ----------
r = saml({ sider: sider([side('/'), { url: A + '/x', status: 'langsom', fra: [], data: {} }, { url: A + '/y', status: 'langsom', fra: [], data: {} }], { flere: 12, status: 'nok' }), pas: { status: 'travl' }, reg: { status: 'travl' }, fart: { fejl: 'x' }, idag });
t('alt det, der manglede', ikke(r), ['The rest of the pages', 'At least 12 more addresses', '2 pages', 'robots.txt and security facts', 'Domain dates', 'Speed']);
t('antal læste sider', r.antal, 1);
r = saml({ sider: sider([side('/')], { status: 'stoppet' }), pas: { status: 'stoppet' }, reg: { status: 'stoppet' }, mail: 'stoppet', fart: { fejl: 'You stopped the check.' }, idag });
t('stoppet', r.ikke.every((x) => x.tekst === 'You stopped the check.') && r.ikke.length === 5 && !r.fakta.length);
r = saml({ sider: sider([side('/')]), pas: pas({ status: 'robots-nej' }, { status: 'fejl', visum: undefined }), idag });
t('passet måtte ikke komme ind', [id(r), ikke(r), felt(r, 'robots.txt')], [[], ['Facts about the front page', 'Which bots may come in'], 'Could not read']);
t('Google kun, når vi selv måtte', [pas(), pas({ status: 'robots-nej' }), pas({ status: 'fejl' }), { status: 'travl' }, undefined].map((p) => ingenFart(p) === null), [true, false, true, false, false]);
t('ingen robots.txt', felt(saml({ sider: sider([side('/')]), pas: pas({}, { status: 'ingen' }), idag }), 'robots.txt'), 'We found no file we could read. Bots usually take that as a yes');
t('sitemap fundet uden om robots.txt', felt(saml({ sider: sider([side('/', {}, { sitemap: true })]), pas: pas({}, { sitemap: false }), idag }), 'Sitemap'), 'Yes');

// ---------- Fundet i gennemgangen 29/12-2026 ----------
r = saml({ sider: sider([side(H), side(H + 'b')]), pas: pas(), idag });
t('https virker: aldrig "No https" ved siden af', r.ret.concat(r.se).map((x) => [x.titel, x.steder.length]), [['Pages that open without https', 1], ['https did not answer every time', 1]]);
const under = (d) => saml({ sider: { ...sider([side('https://jane.github.io/')]), hjemme: 'jane.github.io' }, pas: pas(), reg: reg(d, { domaene: 'github.io' }), mail: 'No rule found', mailDomaene: 'github.io', idag });
t('platformens domæne nævnes', [under(null).fakta[0].navn, felt(under(null), 'Whose dates are these?')], ['Domain: github.io', 'jane.github.io is part of github.io, and the dates belong to that name']);
t('fornyelse på en platform', under('2027-01-08').se[0].ret.startsWith('Is this domain yours?'));
t('eget domæne med www', felt(saml({ sider: { ...sider([side('/')]), hjemme: 'www.a.com' }, reg: reg(null), idag }), 'Whose dates are these?') === undefined);
t('sitemap ikke nået', felt(saml({ sider: sider([side('/')], { status: 'nok' }), pas: pas({}, { sitemap: false }), idag }), 'Sitemap'), 'Not checked');
t('registret kender ikke navnet', saml({ sider: sider([side('/')]), reg: { status: 'ukendt' }, idag }).ikke[0].tekst, 'The registry has no record of this name.');
t('uden kernetal: hele sitet og så testen', [besoegstal({ field: { metrics: [{ id: 'FIRST_CONTENTFUL_PAINT_MS' }] }, originField: m('SLOW') }).helt, id(fart({ field: { metrics: [{ id: 'FIRST_CONTENTFUL_PAINT_MS', p75: 1, category: 'FAST' }] }, lab: lab(0.1) }))], [true, ['fart']]);
r = fart({ lab: lab(0.1), improvements: [{ title: 'Smaller images', savingsMs: 1800 }] });
t('Googles råd følger med i den kopierede liste, og kun ét sted', [somTekst('a.com', r).includes('Smaller images (1.8 s)'), JSON.stringify(r.fakta).includes('Smaller images')], [true, false]);
r = efterStop(sider([side('/'), { url: A + '/x', status: 'fejl', fra: [], data: {} }, { url: A + '/y', status: 'fejl', fra: [], data: {} }], { status: 'nede', flere: 2 }), new Set(['a.com/x']));
t('Stop er ikke en serverfejl', [r.status, r.rum.map((x) => x.url), r.flere], ['stoppet', [A + '/', A + '/y'], 3]);

// ---------- Fundet lige før PR 116 gik live ----------
t('Google sendes ikke, når robots.txt ikke kunne læses', /about our speed test/.test(ingenFart(pas({ status: 'robots-fejl' }, { status: 'fejl', visum: undefined }))));
t('sitemap: siger ikke, at filen ikke kunne læses', felt(saml({ sider: sider([side('/')]), pas: pas({}, { sitemap: false }), idag }), 'Sitemap'), 'robots.txt names no sitemap, and none of the pages we read are listed in /sitemap.xml');
r = fart({ field: { metrics: [{ id: 'FIRST_CONTENTFUL_PAINT_MS', p75: 4200, category: 'SLOW' }] }, lab: lab(0.1) });
t('for få tal er ikke ingen tal', [r.se[0].tekst.endsWith('Google has too few numbers from real visitors to judge by.'), felt(r, 'Real visitors')], [true, 'Google has too few numbers to judge by']);
t('ingen tal', felt(fart({ lab: lab(0.1) }), 'Real visitors'), 'Google has no numbers for this website yet');
r = saml({ sider: sider([side('/')]), reg: { status: 'stoppet' }, mail: 'No rule found', mailDomaene: 'a.com', idag });
t('mailreglen vises, selvom registret blev stoppet', [r.fakta.map((g) => [g.navn, g.felter.length]), ikke(r)], [[['Domain: a.com', 1]], ['Domain dates']]);

// ---------- Listen som tekst og eksemplet ----------
const tekst = somTekst('a.com', saml({ sider: sider([side('/'), { url: A + '/v', status: 'doed', fra: Array.from({ length: 7 }, (_, i) => `${A}/${i}`), data: { http: 404 } }]), pas: pas(), idag }));
t('teksten', [/FIX FIRST\n\[ \] Page not found\n/.test(tekst), tekst.includes('- https://a.com/v ('), tekst.includes('WORTH A LOOK'), tekst.includes('undefined')], [true, true, false, false]);
t('tom liste', somTekst('a.com', saml({ sider: sider([side('/')]), pas: pas(), idag })).includes('Nothing to fix was found in what we could check.'));
t('eksemplet har alle fire dele', [EKSEMPEL_SVAR.ret.length > 0, EKSEMPEL_SVAR.se.length > 0, EKSEMPEL_SVAR.fakta.length, EKSEMPEL_SVAR.ikke.length > 0], [true, true, 3, true]);
t('Inspections eget eksempel er urørt', EKSEMPEL.find((x) => x.url.endsWith('/order/')).fund.map((f) => f.id), ['doed']);
t('beskeder ved start', Object.values(START_FEJL).every((x) => /\.$/.test(x)));
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`); process.exit(fejl ? 1 : 0);
