// node hent-stoettedatoer.mjs - henter støttedatoer fra endoflife.date til /tools/pc-passport (28/12-2026).
// Skriver src/data/stoettedatoer.json. Datoerne ligger på vores eget site, så ingen andre kan se, hvilke programmer en besøgende har.
// Fejler ét produkt, beholdes den gamle udgave af netop det, og scriptet slutter med fejlkode 1. Uændrede data giver en uændret fil.
// Kører dagligt i hent-robotlister.yml. Data: MIT-licens, kilden nævnes på siden.
import fs from 'node:fs';
import { PRODUKTER } from './src/lib/pc-pas.mjs';

const FIL = new URL('./src/data/stoettedatoer.json', import.meta.url);
const DATO = /^\d{4}-\d{2}-\d{2}$/;
const gammel = fs.existsSync(FIL) ? JSON.parse(fs.readFileSync(FIL, 'utf8')) : { aendret: null, produkter: {} };

export function udgaver(svar) {
  const l = svar.result.releases.map((r) => {
    for (const d of [r.eolFrom, r.eoesFrom]) if (d && !DATO.test(d)) throw new Error('ugyldig dato: ' + d);
    if (typeof r.name !== 'string' || typeof r.isEol !== 'boolean') throw new Error('ukendt format');
    return { navn: r.name, slut: r.eolFrom || null, ...(r.isEol ? { ude: true } : {}), ...(r.eoesFrom ? { ekstra: r.eoesFrom } : {}) };
  });
  if (l.length < 3) throw new Error(`kun ${l.length} udgaver`);
  return l;
}

const fejl = [];
const par = await Promise.all(PRODUKTER.map(async (p) => {
  try {
    const svar = await fetch(`https://endoflife.date/api/v1/products/${p}`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; list-updater)' }, signal: AbortSignal.timeout(30000) });
    if (!svar.ok) throw new Error('HTTP ' + svar.status);
    return [p, udgaver(await svar.json())];
  } catch (e) {
    fejl.push(`${p}: ${e.message}`);
    return gammel.produkter[p] ? [p, gammel.produkter[p]] : null;
  }
}));
const produkter = Object.fromEntries(par.filter(Boolean));
if (JSON.stringify(produkter) !== JSON.stringify(gammel.produkter)) {
  const linjer = Object.entries(produkter).map(([p, l]) => `${JSON.stringify(p)}:${JSON.stringify(l)}`).join(',\n');
  fs.writeFileSync(FIL, `{"aendret":"${new Date().toISOString().slice(0, 10)}","produkter":{\n${linjer}\n}}\n`);
  console.log('Skrevet:', Object.entries(produkter).map(([p, l]) => `${p} ${l.length}`).join(', '));
} else console.log('Uændret.');
if (fejl.length) { console.error('FEJL\n' + fejl.join('\n')); process.exit(1); }
