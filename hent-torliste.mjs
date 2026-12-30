// node hent-torliste.mjs - henter Tor-projektets egen liste over udgange til /tools/attack-tracer (30/12-2026).
// Skriver src/data/torliste.json. Er listen for kort eller ødelagt, beholdes den gamle, og scriptet slutter med fejlkode 1.
// Kører dagligt i hent-robotlister.yml. Listen har kun IPv4-adresser.
import fs from 'node:fs';
import { laesIp } from './src/lib/robot-tjek.mjs';

const FIL = new URL('./src/data/torliste.json', import.meta.url);
const KILDE = 'https://check.torproject.org/torbulkexitlist';
const MINDST = 500; // 30/12-2026 var der 1.347

export function laesListe(tekst) {
  const l = [...new Set(tekst.split(/\s+/).filter(Boolean))];
  const daarlig = l.find((x) => laesIp(x)?.tekst !== x);
  if (daarlig !== undefined) throw new Error('ugyldig adresse: ' + String(daarlig).slice(0, 60));
  if (l.length < MINDST) throw new Error(`kun ${l.length} adresser`);
  return l.sort();
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url))) {
  try {
    const svar = await fetch(KILDE, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; list-updater)' }, signal: AbortSignal.timeout(30000) });
    if (!svar.ok) throw new Error('HTTP ' + svar.status);
    const adresser = laesListe(await svar.text());
    fs.writeFileSync(FIL, JSON.stringify({ kilde: KILDE, hentet: new Date().toISOString().slice(0, 10), adresser }, null, 0).replace('"adresser":[', '"adresser":[\n').replace(/","/g, '",\n"').replace(/\]\}$/, '\n]}') + '\n');
    console.log(`${adresser.length} Tor-udgange gemt.`);
  } catch (e) {
    console.error('FEJL Tor-listen: ' + e.message);
    process.exit(1);
  }
}
