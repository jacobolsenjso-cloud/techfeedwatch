// Bygger JSON-LD til Schema Generator (27/12-2026). Rene funktioner: kører i browseren og i node (test-schema-byg.mjs).
// Hvad der KRÆVES pr. type står kun ét sted, i schema-check.mjs. Her tjekkes kun det, brugeren har tastet forkert.
import { valider } from './schema-check.mjs';

const t = (v) => String(v ?? '').trim();
const eller = (v) => t(v) || undefined;
// Et objekt uden andet indhold end @type udelades helt.
const med = (o) => (Object.entries(o).some(([k, v]) => k !== '@type' && v !== undefined) ? o : undefined);
const tal = (v) => (/^\d+(\.\d+)?$/.test(t(v)) ? Number(t(v)) : undefined);

const adresse = (f) => med({
  '@type': 'PostalAddress', streetAddress: eller(f.street), addressLocality: eller(f.city),
  addressRegion: eller(f.region), postalCode: eller(f.postcode), addressCountry: eller(f.country)?.toUpperCase(),
});
const tilbud = (f, ekstra = {}) => (tal(f.price) === undefined ? undefined : {
  '@type': 'Offer', price: tal(f.price), priceCurrency: eller(f.currency)?.toUpperCase(), ...ekstra,
});
const gyldigStjerne = (v) => tal(v) !== undefined && tal(v) >= 1 && tal(v) <= 5;
const gyldigtAntal = (v) => /^[1-9]\d*$/.test(t(v));
const bedoemmelse = (f) => (gyldigStjerne(f.rating) && gyldigtAntal(f.count)
  ? { '@type': 'AggregateRating', ratingValue: tal(f.rating), ratingCount: tal(f.count) } : undefined);
const tidspunkt = (dato, tid, zone) => (t(dato) ? t(dato) + (t(tid) ? `T${t(tid)}${t(zone)}` : '') : undefined);
const billede = (v) => (t(v) ? [t(v)] : undefined);

const DAGE = [
  ['week', ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']],
  ['sat', ['Saturday']],
  ['sun', ['Sunday']],
];

const BYG = {
  Article: (f) => ({
    headline: eller(f.headline), description: eller(f.desc), image: billede(f.image), datePublished: eller(f.date),
    author: med({ '@type': 'Person', name: eller(f.author) }),
    publisher: med({ '@type': 'Organization', name: eller(f.pub), logo: med({ '@type': 'ImageObject', url: eller(f.logo) }) }),
    mainEntityOfPage: med({ '@type': 'WebPage', '@id': eller(f.url) }),
  }),
  FAQPage: (f) => ({
    mainEntity: (f.rows || []).filter((r) => t(r.a) && t(r.b))
      .map((r) => ({ '@type': 'Question', name: t(r.a), acceptedAnswer: { '@type': 'Answer', text: t(r.b) } })),
  }),
  BreadcrumbList: (f) => ({
    itemListElement: (f.rows || []).filter((r) => t(r.a))
      .map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: t(r.a), item: eller(r.b) })),
  }),
  Product: (f) => ({
    name: eller(f.name), description: eller(f.desc), image: billede(f.image),
    brand: med({ '@type': 'Brand', name: eller(f.brand) }), sku: eller(f.sku),
    offers: tilbud(f, { availability: f.stock ? `https://schema.org/${f.stock}` : undefined, url: eller(f.url) }),
    aggregateRating: bedoemmelse(f),
  }),
  LocalBusiness: (f) => ({
    name: eller(f.name), image: billede(f.image), url: eller(f.url), telephone: eller(f.phone), priceRange: eller(f.range),
    address: adresse(f),
    openingHoursSpecification: ((l) => (l.length ? l : undefined))(DAGE
      .filter(([k]) => t(f[`${k}_open`]) && t(f[`${k}_close`]))
      .map(([k, dage]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: dage, opens: t(f[`${k}_open`]), closes: t(f[`${k}_close`]) }))),
  }),
  Event: (f) => ({
    name: eller(f.name), description: eller(f.desc), image: billede(f.image),
    startDate: tidspunkt(f.start, f.start_time, f.zone), endDate: tidspunkt(f.end, f.end_time, f.zone),
    eventStatus: f.status ? `https://schema.org/${f.status}` : undefined,
    location: med({ '@type': 'Place', name: eller(f.venue), address: adresse(f) }),
    offers: tilbud(f, { url: eller(f.url), availability: f.stock ? `https://schema.org/${f.stock}` : undefined }),
    organizer: med({ '@type': 'Organization', name: eller(f.organizer) }),
  }),
  Organization: (f) => {
    const links = t(f.same).split(/\s+/).filter(Boolean);
    return {
      name: eller(f.name), url: eller(f.url), logo: eller(f.logo), description: eller(f.desc),
      email: eller(f.email), telephone: eller(f.phone), sameAs: links.length ? links : undefined,
    };
  },
  SoftwareApplication: (f) => ({
    name: eller(f.name), description: eller(f.desc), url: eller(f.url), applicationCategory: eller(f.category),
    operatingSystem: eller(f.os), offers: tilbud(f), aggregateRating: bedoemmelse(f),
  }),
};
export const TYPER = Object.keys(BYG);

export function byg(type, felter) {
  return JSON.parse(JSON.stringify({ '@context': 'https://schema.org', '@type': type, ...BYG[type](felter) }));
}

// "<" skrives som \u003c, så tekst med </script> ikke lukker blokken midt i koden. JSON læser det som "<" igen.
export const tilScript = (obj) => `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2).replace(/</g, '\\u003c')}\n</script>`;

// Fejl i det tastede, som ellers bare ville forsvinde stille fra koden.
function tastefejl(type, f) {
  const ud = [];
  const fejl = (tekst) => ud.push({ niveau: 'fejl', tekst });
  if (['Product', 'Event', 'SoftwareApplication'].includes(type)) {
    if (t(f.price) && tal(f.price) === undefined) fejl(`Price "${t(f.price)}" was left out. Use digits and a dot only, like 1299.00.`);
    if (tal(f.price) > 0 && !/^[a-z]{3}$/i.test(t(f.currency))) fejl('Currency must be a three-letter code, like USD or EUR.');
  }
  if (['Product', 'SoftwareApplication'].includes(type) && (t(f.rating) || t(f.count)) && !bedoemmelse(f)) {
    fejl('The rating was left out. It needs an average from 1 to 5 and a whole number of ratings.');
  }
  if (['LocalBusiness', 'Event'].includes(type) && t(f.country) && !/^[a-z]{2}$/i.test(t(f.country))) fejl('Country must be a two-letter code, like US or DK.');
  if (type === 'LocalBusiness') for (const [k] of DAGE) if (!!t(f[`${k}_open`]) !== !!t(f[`${k}_close`])) {
    fejl('Opening hours need both an opening and a closing time.');
    break;
  }
  if (type === 'Event') {
    if (t(f.zone) && !/^([+-]\d{2}:\d{2}|Z)$/.test(t(f.zone))) fejl('UTC offset must look like +01:00 or -05:00.');
    if (t(f.end) && t(f.start)) {
      const samme = t(f.start_time) && t(f.end_time);
      if (`${t(f.end)}${samme ? t(f.end_time) : ''}` < `${t(f.start)}${samme ? t(f.start_time) : ''}`) fejl('The event ends before it starts.');
    }
  }
  return ud;
}

export function tjek(type, felter, obj = byg(type, felter)) {
  return [...tastefejl(type, felter), ...valider(JSON.stringify(obj)).fund.map(({ niveau, tekst }) => ({ niveau, tekst }))];
}
