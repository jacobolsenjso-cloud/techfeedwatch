// node test-nyhedsglobus.mjs - tester src/lib/nyhedsglobus.mjs og dataene bag /tools/news-globe (27/12-2026).
import fs from 'node:fs';
import { TRIN, FARVER, aldersTrin, enkel, passer, resultatTekst, vektor, drejer, kortVej, samlPunkter, trinNavn } from './src/lib/nyhedsglobus.mjs';

let antal = 0, fejl = 0;
const t = (navn, fik, ville) => { antal++; if (JSON.stringify(fik) !== JSON.stringify(ville)) { fejl++; console.log('FEJL', navn, '\n  fik  ', JSON.stringify(fik), '\n  ville', JSON.stringify(ville)); } };
const rund = (v) => v.map((n) => Math.round(n * 1000) / 1000 + 0);

// Alder og filter
t('en farve pr. trin', FARVER.length, TRIN.length);
t('alderstrin', [2026, 2025, 2024, 2021, 2020, 1976, 1975, 1749].map((a) => aldersTrin(a, 2026)), [0, 0, 1, 2, 3, 5, 6, 6]);
t('trinnavne', TRIN.map((_, i) => trinNavn(i)).slice(0, 2).concat(trinNavn(6)), ['1 year', '2 years', 'All']);
const m = { aar: 2021, land: 'Brazil', soeg: enkel('Notícias São Paulo, Brazil') };
t('trin 5 år', [passer(m, { trin: 2 }, 2026), passer(m, { trin: 2 }, 2027), passer(m, { trin: 1 }, 2026)], [true, false, false]);
t('søgning uden accenter', [passer(m, { ord: 'sao PAULO' }, 2026), passer(m, { ord: 'são rio' }, 2026), passer(m, { ord: '  ' }, 2026)], [true, false, true]);
t('land og tidslinje', [passer(m, { land: 'Brazil' }, 2026), passer(m, { land: 'Peru' }, 2026), passer(m, { til: 2020 }, 2026)], [true, false, false]);
t('nordiske og tyrkiske bogstaver', enkel('Ærø İzmit Kapı'), 'aero izmit kapi');
t('tekst', [resultatTekst(1, 0, '', 2026), resultatTekst(3, 6, 'Peru', 2026)], ['Started 2025-2026: 1 site', 'All years in Peru: 3 sites']);

// Kuglen
t('midten vender mod læseren', rund(drejer(56, 10)(vektor(56, 10))), [0, 0, 1]);
t('modsat side er bagpå', rund(drejer(0, 0)(vektor(0, 180))), [0, 0, -1]);
t('øst er til højre, nord er op', [rund(drejer(0, 0)(vektor(0, 90))), rund(drejer(0, 0)(vektor(90, 0)))], [[1, 0, 0], [0, 1, 0]]);
t('korteste vej over datolinjen', [kortVej(170, -170), kortVej(-170, 170), kortVej(725, 10)], [20, -20, 5]);
const p = (id, lat, lon) => ({ id, lat, lon, v: vektor(lat, lon) });
t('samling', samlPunkter([p(1, 52.5, 13.4), p(2, 52.4, 13.3), p(3, -33, 151)], 0.05).map((g) => g.medier.map((x) => x.id)), [[1, 2], [3]]);

// Data
const { medier, tjekket } = JSON.parse(fs.readFileSync('src/data/nyhedsglobus.json', 'utf8'));
const mangler = (f) => medier.filter((x) => !f(x)).map((x) => x.navn);
t('unikke id, navne og adresser', ['id', 'navn', 'url'].map((f) => medier.length - new Set(medier.map((x) => x[f])).size), [0, 0, 0]);
t('alle felter', mangler((x) => x.navn && x.by && x.land && x.tekst && x.kilde && x.kildeNavn && x.sprog.length && 'LNIAT'.includes(x.type)), []);
t('https', mangler((x) => x.url.startsWith('https://') && /^(https?:\/\/|\/tools\/)/.test(x.kilde)), []);
t('ingen samtykkesider', mangler((x) => !/privacy|consent/.test(x.url)), []);
t('år', mangler((x) => Number.isInteger(x.aar) && x.aar > 1600 && x.aar <= Number(tjekket.slice(0, 4))), []);
t('koordinater', mangler((x) => Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180 && Number.isFinite(x.lat + x.lon)), []);
t('beskrivelsen er en hel sætning', mangler((x) => /^[A-Z].{8,110}\.$/.test(x.tekst)), []);
t('nye medier har nogen bag sig', medier.filter((x) => x.aar >= 2024 && !x.bag).map((x) => x.navn), []);
const lande = {}; medier.forEach((x) => { lande[x.land] = (lande[x.land] || 0) + 1; });
t('højst 15 % fra ét land', Object.entries(lande).filter(([, n]) => n / medier.length > 0.15), []);
t('sorteret efter år', medier.every((x, i) => !i || medier[i - 1].aar >= x.aar), true);
const kort = JSON.parse(fs.readFileSync('src/data/landkort.json', 'utf8'));
t('landkort', [kort.prik.length % 2, kort.kyst.every((r) => r.length % 2 === 0), kort.prik.length > 4000], [0, true, true]);

console.log(`${antal - fejl} af ${antal} bestået`);
process.exit(fejl ? 1 : 0);
