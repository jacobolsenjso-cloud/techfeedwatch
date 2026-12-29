// node test-domaene-historie.mjs - tester src/lib/domaene-historie.mjs (27/12-2026). Intet net.
import { LISTE, laesDomaene, kandidater, laesSvar, slaaOp, glemListe, alder, aarstal, startAar, milepaele, begivenheder, fordel, arkivAdresse, arkivAar, visDato, sammenlign } from './src/lib/domaene-historie.mjs';
let antal = 0, fejl = 0;
const t = (navn, fik, ville) => { antal++; if (JSON.stringify(fik) !== JSON.stringify(ville)) { fejl++; console.log('FEJL', navn, '\n  fik  ', JSON.stringify(fik), '\n  ville', JSON.stringify(ville)); } };

t('domæner', ['example.com', ' HTTPS://www.Example.com/a?b=c#d ', 'example.com.', 'bücher.de', 'http://example.com:8080/x', 'user@example.com'].map(laesDomaene), ['example.com', 'www.example.com', 'example.com', 'xn--bcher-kva.de', 'example.com', 'example.com']);
t('ikke domæner', ['', null, 'example', 'a b.com', '1.2.3.4', '[::1]', '-a.com', 'http://', 'javascript:alert(1)', 'a..com', 'x'.repeat(3000) + '.com', '<b>.com'].map(laesDomaene), Array(12).fill(null));
t('kandidater', ['www.example.com', 'news.bbc.co.uk', 'bbc.co.uk', 'a.b.c.d.example.com', 'www.com', 'co.uk', 't.co'].map(kandidater), [['example.com'], ['news.bbc.co.uk', 'bbc.co.uk'], ['bbc.co.uk'], ['c.d.example.com', 'd.example.com', 'example.com'], ['www.com'], ['co.uk'], ['t.co']]);

const vcard = (n) => ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', n]]];
const svar = {
  events: [{ eventAction: 'registration', eventDate: '2001-01-13T00:12:14.754Z' }, { eventAction: 'expiration', eventDate: '2028-01-13T00:12:14Z' }, { eventAction: 'transfer', eventDate: '2012-03-09T16:33:50Z' }, { eventAction: 'last changed', eventDate: 'ikke en dato' }],
  entities: [{ roles: ['registrant'], vcardArray: vcard('Hemmelig Person') }, { roles: ['registrar'], vcardArray: vcard('MarkMonitor Inc.'), entities: [{ roles: ['abuse'], vcardArray: vcard('Kontakt') }] }],
  nameservers: [{ ldhName: 'NS1.EXAMPLE.ORG.' }, { ldhName: '<img>' }], secureDNS: { delegationSigned: false },
};
const laest = laesSvar(svar);
t('svar', laest, { oprettet: '2001-01-13', genoprettet: null, flyttet: '2012-03-09', aendret: null, udloeber: '2028-01-13', registrator: 'MarkMonitor Inc.', navneservere: ['ns1.example.org'], dnssec: false });
t('ejer og kontakt kommer aldrig med', /Hemmelig|Kontakt/.test(JSON.stringify(laest)), false);
t('ejer, der også er registrator, vises ikke', laesSvar({ entities: [{ roles: ['registrar', 'registrant'], vcardArray: vcard('Privat Person') }] }).registrator, null);
t('mærkelige svar', [null, {}, { events: 'x', entities: {}, nameservers: 3 }].map((x) => laesSvar(x).oprettet), [null, null, null]);

// Opslag med et opdigtet net
const net = (svarFor) => { const kald = []; const f = async (u) => { kald.push(u); if (u === LISTE) return { ok: true, json: async () => ({ services: [[['com', 'uk'], ['http://usikker.test/', 'https://reg.test']]] }) }; const s = svarFor(u); if (s === 'brud') throw new TypeError('net'); return { ok: s === 200, status: s, json: async () => svar }; }; f.kald = kald; return f; };
const proev = async (d, s) => { glemListe(); const f = net(s); const r = await slaaOp(d, f); return [r.status, r.domaene, f.kald.length]; };
t('ok', await proev('www.example.com', () => 200), ['ok', 'example.com', 2]);
t('underdomæne', await proev('news.bbc.co.uk', (u) => (u.endsWith('/bbc.co.uk') ? 200 : 404)), ['ok', 'bbc.co.uk', 3]);
t('findes ikke', await proev('example.com', () => 404), ['ukendt', 'example.com', 2]);
t('travlt', await proev('example.com', () => 429), ['travl', 'example.com', 2]);
t('serverfejl', await proev('example.com', () => 500), ['fejl', 'example.com', 3]); // prøves én gang til
t('intet net', await proev('example.com', () => 'brud'), ['fejl', 'example.com', 3]); // prøves én gang til
t('intet register', await proev('example.dk', () => 200), ['intet-register', 'example.dk', 1]);
t('ekstra register', await proev('example.io', () => 200), ['ok', 'example.io', 2]);

t('alder', [alder('2001-01-13', '2026-12-27'), alder('2026-12-20', '2026-12-27'), alder('2025-12-27', '2026-12-27'), alder('2025-11-28', '2026-12-27'), alder('2026-11-27', '2026-12-27')], ['25 years, 11 months', 'Less than a month', '1 year', '1 year', '1 month']);
t('årstal', [aarstal('2000-01-01'), Math.round(aarstal('2001-07-02') * 10) / 10], [2000, 2001.5]);
t('start', ['1985-03-15', '1997-01-01', '2015-01-01'].map(startAar), [1984, 1990, 2003]);
t('milepæle efter start', milepaele(2003).map((m) => m[1]), ['Facebook', 'iPhone', 'Bitcoin', 'ChatGPT']);
t('begivenheder', begivenheder({ ...laest, aendret: '2026-12-17' }, '2026-12-27').map((b) => b[1]), ['Registered', 'Moved to a new registrar', 'Last change', 'Today']);
t('samme dag vises én gang', begivenheder({ oprettet: '2020-01-01', aendret: '2020-01-01' }, '2026-12-27').length, 2);
t('fordel', [fordel([0, 5, 100], 20, 0, 100), fordel([90, 95, 100], 20, 0, 100), fordel([10], 20, 0, 100)], [[0, 20, 100], [60, 80, 100], [10]]);
t('arkiv', [arkivAdresse('a.com', 2001), arkivAdresse('a.com'), arkivAar('1985-01-01', '1998-01-01'), arkivAar(null, '1997-01-01'), arkivAar('2026-02-02', '2026-12-27')], ['https://web.archive.org/web/20010701/a.com', 'https://web.archive.org/web/*/a.com', [1996, 1997, 1998], [1996, 1997], [2026]]);
t('sammenlign', ['1984-01-01', '1990-01-01', '1999-01-01', '2025-01-01'].map(sammenlign), ['Registered before the first .com.', 'Registered after the first .com and before the web went public.', 'Registered after Google and before Wikipedia.', 'Registered after ChatGPT.']);
t('dato', visDato('2001-01-13'), 'Jan 13, 2001');

// Ét kort udfald prøves igen, to giver en fejl, og 404 og 429 spørges der kun om én gang (29/12-2026)
{ const falder = (antal, slags) => { let n = 0; return () => (n++ < antal ? slags : 200); };
  t('ét brud', await proev('example.com', falder(1, 'brud')), ['ok', 'example.com', 3]);
  t('én 503', await proev('example.com', falder(1, 503)), ['ok', 'example.com', 3]);
  t('to brud', await proev('example.com', falder(2, 'brud')), ['fejl', 'example.com', 3]);
  t('429 kun én gang', await proev('example.com', () => 429), ['travl', 'example.com', 2]);
  glemListe(); let n = 0; const f = net(() => 200); t('ét brud på listen', (await slaaOp('example.com', async (u, o) => { if (!n++) throw new TypeError('net'); return f(u, o); })).status, 'ok'); }
// Går selve svaret i stå, prøves der også igen
{ glemListe(); let n = 0; const f = net(() => 200); const r = await slaaOp('example.com', async (u, o) => { const s = await f(u, o); return u !== LISTE && !n++ ? { ...s, json: async () => { throw new DOMException('t', 'TimeoutError'); } } : s; }); t('svaret går i stå', [r.status, n], ['ok', 2]); }
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
