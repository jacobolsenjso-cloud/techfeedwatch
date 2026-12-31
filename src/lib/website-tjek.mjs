// Logikken bag /tools/website-check/ (trin 4 i "værktøjer, der arbejder sammen", 29/12-2026).
// Samler fire svar til én liste: siderne (inspektion.mjs), forsiden og robots.txt (site-passport), domænet (RDAP og DNS) og farten (Google).
// Ren logik uden net og uden browser. Ingen samlet karakter. Kan noget ikke læses, står det under "Not checked".
import { noegle, rapport, tilstand, IKKE_TJEKKET, EKSEMPEL } from './inspektion.mjs';
import { stempler, FORSIDE_TEKST } from './site-pas.mjs';
import { alder, visDato } from './domaene-historie.mjs';

const ULAEST = 'Could not read';
// Rækkefølgen i listen. Forsiden først, for den rammer flest.
const ORDEN = ['forside-spaerret-skjult', 'forside-skjult', 'forside-spaerret', 'usikker', 'server', 'loekke', 'doed', 'skjult',
  'https-ustabil', 'fart', 'udloeb', 'kanon', 'titel', 'titelens', 'tekst', 'tekstens', 'omvej', 'h1', 'h1flere', 'alt', 'billede'];
// Ved disse fund siger det enkelte steds egen tekst mere end overskriften.
const MED_TEKST = new Set(['doed', 'server', 'loekke', 'skjult', 'titelens', 'tekstens', 'omvej', 'kanon', 'h1flere', 'alt']);
// Kan ændres af scripts, vi ikke kører. Fundene gælder derfor ikke på sider, der bygges i browseren.
const FRA_HOVED = new Set(['titel', 'titelens', 'tekst', 'tekstens']);

/** Googles titler kan have `kode` og [links](adresse) i sig. Kun teksten vises. */
export const renTekst = (s) => String(s ?? '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`/g, '').trim();
/** Tal fra rigtige besøg: CLS kommer som heltal x 100, resten i millisekunder. */
export const maalt = (id, v) => (id === 'CUMULATIVE_LAYOUT_SHIFT_SCORE' ? (v / 100).toFixed(2) : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`);
const DOM = { FAST: 'good', AVERAGE: 'needs improvement', SLOW: 'poor' };

const KERNE = ['LARGEST_CONTENTFUL_PAINT_MS', 'INTERACTION_TO_NEXT_PAINT', 'CUMULATIVE_LAYOUT_SHIFT_SCORE'];
const harKerne = (felt) => !!felt?.metrics?.some((m) => KERNE.includes(m.id));
/** Tallene fra rigtige besøg, og om de gælder forsiden eller hele sitet. Google kan sende hele sitets tal i feltet for siden. */
export function besoegstal(fart) {
  if (harKerne(fart?.field)) return { metrics: fart.field.metrics, helt: !!fart.fieldIsOrigin };
  if (harKerne(fart?.originField)) return { metrics: fart.originField.metrics, helt: true };
  return null;
}

/** Fund, der kun passer, når siden er læst helt, tages ud på sider, der bygges af scripts eller er klippet af. */
function kunSikre(rum) {
  const usikker = new Set(rum.filter((r) => r.data?.tomSide).map((r) => r.url));
  return rum.map((r) => ({
    ...r,
    fund: (r.fund || []).flatMap((f) => {
      if (usikker.has(r.url) && FRA_HOVED.has(f.id)) return [];
      if (r.data?.afkortet && (f.id === 'titel' || f.id === 'tekst')) return [];
      if (f.id !== 'titelens' && f.id !== 'tekstens') return [f];
      const mere = f.mere.filter((u) => !usikker.has(u));
      return mere.length ? [{ ...f, mere }] : [];
    }),
  }));
}

/**
 * sider = svaret fra inspicer(). pas, reg, mail og fart er undefined, mens de er undervejs.
 * pas: svaret fra /api/site-passport. reg: slaaOp(). mail: teksten fra hentMailRegel(). fart: Workerens svar eller { fejl: 'grund' }.
 * reg, mail: 'stoppet', når den besøgende trykkede Stop, før svaret kom. mailDomaene: navnet, mailreglen er slået op på.
 * Giver { ret, se, fakta, ikke, antal }.
 */
export function saml({ sider, pas, reg, mail, mailDomaene, fart, idag }) {
  const alle = sider.rum || [], rum = kunSikre(alle), forside = rum[0], punkter = [], ikke = [];
  const giv = (id, alvor, titel, tekst, ret, steder = [], link) => punkter.push({ id, alvor, titel, tekst, ret, steder, ...(link ? { link } : {}) });
  const mangler = (titel, tekst, steder = []) => ikke.push({ titel, tekst, steder });
  const f = pas?.status === 'ok' && pas.forside?.status === 'ok' ? pas.forside : null;
  const robots = pas?.status === 'ok' && pas.robots && pas.robots.status !== 'fejl' ? pas.robots : null;
  const forsideHttps = forside?.url.startsWith('https:'), vaert = (sider.hjemme || (forside ? new URL(forside.url).hostname : '')).replace(/^www\./, '');

  // ---------- Siderne ----------
  for (const p of rapport(rum)) {
    let steder = p.rum;
    if (p.id === 'skjult') steder = steder.filter((r) => r !== forside);
    if (p.id === 'usikker' && !forsideHttps && f?.https) steder = steder.filter((r) => r !== forside);
    if (!steder.length) continue;
    const fund = (r) => r.fund.find((x) => x.id === p.id);
    const vis = steder.map((r) => ({ url: r.url, ...(MED_TEKST.has(p.id) ? { hvad: fund(r).hvad, mere: fund(r).mere } : {}) }));
    if (p.id === 'usikker') {
      if (forsideHttps || f?.https) giv('usikker', 'ret', 'Pages that open without https', 'We reached your front page with https, but these addresses still open without it.', 'Redirect every http address to the same address with https, and change links that start with http://.', vis);
      else giv('usikker', 'ret', 'No https', 'The website opened for us without https, so browsers can mark it as not secure.', p.ret, vis);
    } else giv(p.id, p.alvor, p.navn, '', p.ret, vis, p.link);
  }
  if (forside && !forsideHttps && f?.https) giv('https-ustabil', 'se', 'https did not answer every time', 'One of our two visits to the front page got through with https, and the other did not.', 'Open your website with https:// in front a few times. If it fails now and then, ask your web host.', [{ url: forside.url }]);

  // ---------- Forsiden: noindex og robots.txt set sammen ----------
  const skjult = !!forside?.data?.noindex, spaerret = !!robots?.visum?.some((v) => v.token === 'Googlebot' && !v.ja);
  const her = forside ? [{ url: forside.url }] : [], proev = ['/tools/robots-txt-tester/', 'Test your robots.txt'];
  // robots.txt er kun prøvet på "/". Ender forsiden et andet sted, siger de to svar ikke noget om hinanden.
  if (skjult && spaerret && new URL(forside.url).pathname === '/') {
    giv('forside-spaerret-skjult', 'ret', 'Your front page is closed to Google in two ways', 'The page says "noindex", and robots.txt also keeps Googlebot out. Google cannot read a page it is kept out of, so it may never see the noindex.', 'Want to be found? Remove both. Want to stay out of search? Keep the noindex, and let Googlebot in so it can read it.', her, proev);
  } else {
    if (skjult) giv('forside-skjult', 'ret', 'Your front page is hidden from search', 'The page tells search engines not to show it (noindex).', 'Remove "noindex" if you want people to find your website in search. Leave it if you hid it on purpose.', her);
    if (spaerret) giv('forside-spaerret', 'ret', 'robots.txt keeps Google out of your front page', 'Googlebot is not allowed to open the address "/".', 'Remove the rule in robots.txt if you want Google to read your website. Leave it if you closed it on purpose.', her, proev);
  }
  if (f && !f.billede && !forside?.data?.tomSide) giv('billede', 'se', 'No picture for sharing', 'We found no sharing picture (og:image) on the front page, so a shared link may show without one.', 'Add a picture for shared links to the front page.', her, ['/tools/open-graph-generator/', 'Make the tags']);

  // ---------- Domænet ----------
  if (reg?.status === 'ok' && reg.udloeber) {
    const dage = Math.round((Date.parse(reg.udloeber) - Date.parse(idag)) / 86400000);
    if (dage <= 30) giv('udloeb', 'se', dage < 0 ? 'The domain date has passed' : 'The domain is up for renewal soon', `The registry says ${reg.domaene} ${dage < 0 ? 'expired' : 'expires'} on ${visDato(reg.udloeber)}.`, (vaert && reg.domaene !== vaert ? 'Is this domain yours? Then log' : 'Many domains renew by themselves. Log') + ' in where you bought it, and check that it renews and that the payment card still works.' + (vaert && reg.domaene !== vaert ? ' If it belongs to the service that hosts your website, they look after it.' : ''));
  }

  // ---------- Farten ----------
  const tal = besoegstal(fart), fart3 = (fart?.improvements || []).slice(0, 3).map((x) => ({ tekst: renTekst(x.title), sparer: x.savingsMs >= 1000 ? `${(x.savingsMs / 1000).toFixed(1)} s` : `${x.savingsMs} ms` }));
  // Google kan have nogle tal fra besøgende, men ikke de tre, dommen bygger på
  const faa = !tal && !!(fart?.field?.metrics?.length || fart?.originField?.metrics?.length);
  const lcp = fart?.lab?.find((x) => x.id === 'largest-contentful-paint');
  const langsom = tal ? tal.metrics.filter((m) => KERNE.includes(m.id) && m.category === 'SLOW').map((m) => `${m.title}: ${maalt(m.id, m.p75)}`) : [];
  const RET = fart3.length ? `Start with what Google says saves the most time: ${fart3.map((x) => `${x.tekst} (${x.sparer})`).join(', ')}.` : 'Open the PageSpeed Checker to see the details.';
  const tjek = ['/tools/pagespeed-checker/', 'Open PageSpeed Checker'];
  if (langsom.length) giv('fart', 'se', 'Slow for real visitors', `Google calls this poor for visitors to ${tal.helt ? 'the website as a whole' : 'the front page'}, based on the last 28 days. ${langsom.join('. ')}.`, RET, [], tjek);
  else if (!tal && lcp && typeof lcp.score === 'number' && lcp.score < 0.5) giv('fart', 'se', 'Slow in Google’s test', `The main content on the front page took ${lcp.value} to show in one test on a simulated phone. ${faa ? 'Google has too few numbers from real visitors to judge by.' : 'Google has no numbers from real visitors.'}`, RET, [], tjek);

  // ---------- Godt at vide ----------
  const fakta = [];
  const gruppe = (navn, felter) => { const med = felter.filter((x) => x[1]); if (med.length) fakta.push({ navn, felter: med }); };
  const dmarc = mail && mail !== 'stoppet' ? mail + (mail === 'No rule found' ? '. This matters if you send email from this domain.' : '') : null;
  // Mailreglen kan være kommet, selvom den besøgende stoppede, før registret svarede
  if (reg?.status === 'stoppet' && mail !== ULAEST) gruppe(`Domain: ${mailDomaene || vaert}`, [['Protection against fake mail (DMARC)', dmarc]]);
  if (reg && reg.status !== 'stoppet') {
    const kendt = reg.status === 'ok' || reg.status === 'intet-register', dato = (d) => (d ? visDato(d) : kendt ? 'Not published' : ULAEST);
    gruppe(`Domain: ${reg.domaene || vaert}`, [
      ['Whose dates are these?', kendt && reg.status === 'ok' && vaert && reg.domaene !== vaert ? `${vaert} is part of ${reg.domaene}, and the dates belong to that name` : null],
      ['Registered', reg.oprettet && reg.oprettet <= idag ? `${visDato(reg.oprettet)} (${alder(reg.oprettet, idag).replace('Less', 'less')} ago)` : dato(null)],
      ['Expires', dato(reg.udloeber)],
      ['Signed domain (DNSSEC)', reg.dnssec === true ? 'Yes' : reg.dnssec === false ? 'No' : kendt ? 'Not published' : ULAEST],
      [`Protection against fake mail (DMARC)${mailDomaene && mailDomaene !== reg.domaene ? ` for ${mailDomaene}` : ''}`, dmarc],
    ]);
  }
  if (pas && pas.status !== 'stoppet') {
    const st = robots ? stempler(robots.visum) : [], firmaer = (s) => st.filter((x) => x.svar === s).map((x) => x.firma).join(', ');
    const kort = robots?.sitemap || rum.some((r) => r.sitemap);
    gruppe('Search and AI bots', [
      ['Sitemap', kort ? 'Yes' : !robots ? ULAEST : sider.status === 'ok' ? 'robots.txt names no sitemap, and none of the pages we read are listed in /sitemap.xml' : 'Not checked'],
      ['robots.txt', !robots ? ULAEST : robots.status === 'ingen' ? 'We found no file we could read. Bots usually take that as a yes' : 'Yes'],
      ...(robots?.status === 'ok' ? [['Bots let in to the front page', firmaer('Allowed')], ['Some bots let in, some not', firmaer('Mixed')], ['Bots kept out', firmaer('Blocked')]] : []),
      ['Always secure (HSTS)', f ? (f.hsts ? 'Yes' : 'Not found') : ULAEST],
    ]);
  }
  if (fart && !fart.fejl) {
    const hvor = tal?.helt ? 'whole website' : 'front page';
    gruppe('Speed on a phone, measured by Google', [
      ...(tal ? tal.metrics.filter((m) => KERNE.includes(m.id)).map((m) => [`${m.title} (real visitors, ${hvor})`, `${maalt(m.id, m.p75)}${DOM[m.category] ? `, Google calls it ${DOM[m.category]}` : ''}`])
        : [['Real visitors', faa ? 'Google has too few numbers to judge by' : 'Google has no numbers for this website yet'], ...(fart.lab || []).slice(0, 4).map((x) => [`${x.title} (one test)`, x.value])]),
      ...(punkter.some((p) => p.id === 'fart') ? [] : fart3).map((x) => [`Google suggests: ${x.tekst}`, `could save ${x.sparer}`]),
    ]);
  }

  // ---------- Ikke tjekket ----------
  if (sider.status === 'stoppet') mangler('The rest of the pages', 'You stopped the check.');
  if (sider.status === 'nok') mangler('The rest of the pages', 'You have used a lot of checks in a short time, so we stopped early. Try again in an hour.');
  if (sider.status === 'nede') mangler('The rest of the pages', 'Our server did not answer, so we stopped early.');
  if (sider.flere) mangler(`At least ${sider.flere} more ${sider.flere === 1 ? 'address' : 'addresses'}`, 'We found them, but did not open them.');
  const grunde = new Map();
  for (const r of rum) if (tilstand(r) === 'ikke') grunde.set(r.status, [...(grunde.get(r.status) || []), { url: r.url }]);
  for (const [s, steder] of grunde) mangler(steder.length === 1 ? '1 page' : `${steder.length} pages`, IKKE_TJEKKET[s] || IKKE_TJEKKET.fejl, steder);
  const tomme = alle.filter((r) => r.data?.tomSide), lange = alle.filter((r) => r.data?.afkortet && !r.data.tomSide);
  if (tomme.length) mangler('Titles, headings and links on pages built by scripts', 'These pages are almost empty until their scripts run. We do not run scripts, so we cannot tell what is missing.', tomme.map((r) => ({ url: r.url })));
  if (lange.length) mangler('The end of very long pages', 'We only read the first part of these pages.', lange.map((r) => ({ url: r.url })));
  if (pas) {
    if (pas.status !== 'ok') mangler('robots.txt and security facts', pas.status === 'travl' ? 'Our server is busy right now. Try again in a minute.' : pas.status === 'stoppet' ? 'You stopped the check.' : 'Our server could not read them right now.');
    else {
      if (!f) mangler('Facts about the front page', FORSIDE_TEKST[pas.forside?.status] || FORSIDE_TEKST.fejl);
      if (!robots) mangler('Which bots may come in', 'We could not read robots.txt.');
    }
  }
  if (reg && reg.status !== 'ok') mangler('Domain dates', reg.status === 'stoppet' ? 'You stopped the check.' : reg.status === 'intet-register' ? 'The registry for this kind of domain does not publish them.' : reg.status === 'ukendt' ? 'The registry has no record of this name.' : reg.status === 'travl' ? 'The domain registry is busy right now. Try again in a minute.' : 'The domain registry did not give us an answer.');
  if (mail === ULAEST || mail === 'stoppet') mangler('Protection against fake mail', mail === 'stoppet' ? 'You stopped the check.' : 'We could not look it up.');
  if (fart?.fejl) mangler('Speed', fart.fejl);

  punkter.sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id));
  return { ret: punkter.filter((p) => p.alvor === 'ret'), se: punkter.filter((p) => p.alvor === 'se'), fakta, ikke, antal: rum.filter((r) => tilstand(r) !== 'ikke').length };
}

/** Grunden til ikke at sende Google afsted, eller null. Inspection var inde, før vi når hertil, så her gælder det Passport. */
export const ingenFart = (pas) => (pas?.status !== 'ok' || pas.forside?.status === 'robots-fejl' ? 'We could not check what robots.txt says about our speed test, so we did not send Google to the front page. You can start the test yourself in the PageSpeed Checker.'
  : pas.forside?.status === 'robots-nej' ? 'robots.txt keeps us off the front page, so we did not send Google there. You can start the test yourself in the PageSpeed Checker.' : null);
/** Stop afbryder de sider, der er ved at blive læst. De er ikke fejlet, og vores server har ikke svigtet. afbrudte: nøglerne på dem. */
export function efterStop(sider, afbrudte) {
  const rum = sider.rum.filter((r) => !(r.status === 'fejl' && afbrudte.has(noegle(r.url))));
  return { ...sider, status: sider.status === 'nok' ? 'nok' : 'stoppet', rum, flere: (sider.flere || 0) + sider.rum.length - rum.length };
}

/** Listen som ren tekst til "Copy fix list". */
export function somTekst(vaert, r) {
  const ud = [`Website Check: ${vaert}`, `${r.antal} ${r.antal === 1 ? 'page' : 'pages'} checked`, ''];
  for (const [navn, l] of [['FIX FIRST', r.ret], ['WORTH A LOOK', r.se]]) {
    if (!l.length) continue;
    ud.push(navn);
    for (const p of l) {
      ud.push(`[ ] ${p.titel}${p.steder.length > 1 ? ` (${p.steder.length})` : ''}`);
      if (p.tekst) ud.push(`    ${p.tekst}`);
      ud.push(`    How to fix: ${p.ret}`);
      for (const s of p.steder) ud.push(`    - ${s.url}${s.hvad ? ` (${[s.hvad, ...(s.mere || []).slice(0, 5)].join(' ')})` : ''}`);
    }
    ud.push('');
  }
  if (!r.ret.length && !r.se.length) ud.push('Nothing to fix was found in what we could check.', '');
  if (r.ikke.length) { ud.push('NOT CHECKED'); for (const x of r.ikke) { ud.push(`- ${x.titel}: ${x.tekst}`); for (const s of x.steder) ud.push(`    - ${s.url}`); } ud.push(''); }
  return ud.join('\n') + '\nMade with techfeedwatch.com/tools/website-check';
}

/** Når forsiden ikke kan åbnes, er der ikke noget at tjekke. */
export const START_FEJL = {
  'robots-nej': "This website's robots.txt asks robots to stay out, so we did not go in. If it is your website, allow TechFeedWatch-Inspection.",
  'robots-fejl': 'The website did not answer, or its robots.txt could not be read, so we did not go in. Check the spelling, or try again later.',
  'intet-svar': 'The website did not answer. Check the spelling, and try again.',
  langsom: 'The front page took more than 8 seconds to answer us. Try again later.',
  lukket: 'We could not find that website on the open internet. Check the spelling.',
  ugyldig: 'That does not look like a public website address. Try something like your-website.com.',
  loekke: 'The front page keeps redirecting and never opens.',
  'ikke-html': 'The front page is not a normal web page, so there is nothing to check.',
  http: 'The front page did not open for our robot. It may work fine for visitors.',
  nok: 'You have used a lot of checks in a short time. Try again in an hour.',
  travl: 'The check is busy right now. Try again in a minute.',
  fejl: 'The check is not available right now. Try again later today or tomorrow.',
};

// ---------- Eksemplet på siden (opdigtet) ----------
export const EKSEMPEL_VAERT = 'example-bakery.com';
const bot = (token, ja = true) => ({ token, ja });
export const EKSEMPEL_SVAR = saml({
  idag: '2026-12-29',
  sider: { status: 'ok', rum: EKSEMPEL, flere: 0 },
  pas: { status: 'ok', forside: { status: 'ok', https: true, hsts: false, billede: false }, robots: { status: 'ok', sitemap: true, visum: [bot('GPTBot', false), bot('OAI-SearchBot'), bot('ClaudeBot'), bot('Googlebot'), bot('Bingbot')] } },
  reg: { status: 'ok', domaene: EKSEMPEL_VAERT, oprettet: '2017-03-14', udloeber: '2027-03-14', dnssec: false },
  mail: 'No rule found',
  fart: { field: null, originField: null, lab: [{ id: 'largest-contentful-paint', title: 'Largest Contentful Paint', value: '5.1 s', score: 0.2 }], improvements: [{ title: 'Improve image delivery', savingsMs: 1800 }] },
});
