// Test af Schema Generator (27/12-2026). Kør: node test-schema-byg.mjs
import { byg, tilScript, tjek, TYPER } from './src/lib/schema-byg.mjs';
import { valider, udtraekBlokke } from './src/lib/schema-check.mjs';
let ok = 0; let fejl = 0;
const er = (navn, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { fejl++; console.log(`FEJL ${navn}\n  fik:    ${JSON.stringify(a)}\n  ventet: ${JSON.stringify(b)}`); } };
const slemme = (type, f) => tjek(type, f).filter((x) => x.niveau === 'fejl').map((x) => x.tekst);
const adr = { street: '1 Main St', city: 'Austin', region: 'TX', postcode: '78701', country: 'us' };
const gode = {
  Article: { headline: 'H', image: 'https://e.com/a.png', date: '2026-12-27', author: 'A', url: 'https://e.com/' },
  FAQPage: { rows: [{ a: 'Q', b: 'A' }] },
  BreadcrumbList: { rows: [{ a: 'Home', b: 'https://e.com/' }, { a: 'Her', b: '' }] },
  Product: { name: 'P', price: '19.90', currency: 'usd', stock: 'InStock' },
  LocalBusiness: { name: 'B', ...adr, week_open: '08:00', week_close: '17:00' },
  Event: { name: 'E', start: '2027-03-01', start_time: '19:00', end: '2027-03-01', end_time: '22:00', zone: '-06:00', venue: 'Hall', ...adr },
  Organization: { name: 'O', url: 'https://e.com', logo: 'https://e.com/l.png', same: 'https://x.com/a\nhttps://y.com/b' },
  SoftwareApplication: { name: 'S', price: '0', currency: 'USD', rating: '4.5', count: '12', category: 'GameApplication', os: 'Android' },
};
er('alle typer er testet', Object.keys(gode).sort(), [...TYPER].sort());
for (const [type, f] of Object.entries(gode)) {
  er(`${type}: ingen fejl`, slemme(type, f), []);
  const ud = udtraekBlokke(tilScript(byg(type, f)));
  er(`${type}: én gyldig blok`, [ud.length, valider(ud[0]).ok], [1, true]);
  er(`${type}: tomme felter vælter ikke`, byg(type, {})['@type'], type);
  if (!['Article', 'Organization'].includes(type)) er(`${type}: tom giver fejl`, slemme(type, {}).length > 0, true);
}
er('pris 0 kommer med', byg('SoftwareApplication', gode.SoftwareApplication).offers.price, 0);
er('valuta med store bogstaver', byg('Product', gode.Product).offers.priceCurrency, 'USD');
er('starttid med zone', byg('Event', gode.Event).startDate, '2027-03-01T19:00-06:00');
er('dato uden tid', byg('Event', { ...gode.Event, start_time: '' }).startDate, '2027-03-01');
er('sameAs', byg('Organization', gode.Organization).sameAs.length, 2);
er('fem hverdage', byg('LocalBusiness', gode.LocalBusiness).openingHoursSpecification[0].dayOfWeek.length, 5);
er('sku og tom bedømmelse udeladt', ['sku' in byg('Product', gode.Product), 'aggregateRating' in byg('Product', gode.Product)], [false, false]);
const afvist = [
  ['Product', { price: '1.299,00' }], ['Product', { currency: 'dollar' }], ['Product', { rating: '9', count: '3' }], ['Product', { rating: '4' }],
  ['Product', { rating: '4', count: '0' }], ['SoftwareApplication', { rating: '', count: '' }], ['SoftwareApplication', { price: '' }],
  ['LocalBusiness', { country: 'Denmark' }], ['LocalBusiness', { sat_open: '10:00' }], ['LocalBusiness', { street: '', city: '', region: '', postcode: '', country: '' }],
  ['Event', { zone: 'CET' }], ['Event', { end: '2027-02-01' }], ['Event', { end_time: '18:00' }], ['Event', { start: '' }],
  ['Event', { street: '', city: '', region: '', postcode: '', country: '' }],
];
for (const [type, ret] of afvist) er(`${type} ${JSON.stringify(ret)} giver fejl`, slemme(type, { ...gode[type], ...ret }).length > 0, true);
const ond = 'A </script><script>alert(1)</script> & "x"';
const s = tilScript(byg('Article', { headline: ond }));
er('</script> i tekst lukker ikke blokken', (s.match(/<\/script>/g) || []).length, 1);
er('teksten er uændret', JSON.parse(udtraekBlokke(s)[0]).headline, ond);
console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
