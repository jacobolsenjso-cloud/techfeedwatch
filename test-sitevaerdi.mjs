// Test af Website Value Calculator (28/12-2026). Kør: node test-sitevaerdi.mjs
import { sitevaerdi, GANGETAL, TJEKLISTE, GANGE_MIN, GANGE_MAX } from './src/lib/sitevaerdi.mjs';
let ok = 0; let fejl = 0;
const er = (navn, a, b) => { if (a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6)) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a}, ventet ${b}`); } };
// Kildens egne eksempler: $24.000, $60.000 og $150.000 i årligt overskud
for (const [aar, svar] of [[24000, [26400, 52800, 57600]], [60000, [66000, 132000, 144000]], [150000, [165000, 330000, 360000]]]) {
  const r = sitevaerdi({ indtaegt: aar / 12 });
  r.typer.forEach((t, i) => er(`kildens eksempel ${aar} ${t.navn}`, t.vaerdi, svar[i]));
}
const a = sitevaerdi({ indtaegt: 2500, udgift: 500, gange: 2.2 });
er('overskud', a.overskud, 24000); er('værdi', a.vaerdi, 52800); er('$100 mere om måneden', a.ekstraVaerdi, 2640); er('tilbagebetaling', a.tilbagebetaling, 26);
er('24.000 er ikke lille', a.lille, false); er('under 24.000 er lille', sitevaerdi({ indtaegt: 1999 }).lille, true);
const b = sitevaerdi({ indtaegt: 3000, udgift: 2000, loen: 1000, engang: 1200, gange: 2 });
er('løn og engangsudgift lægges til', b.overskud, 25200); er('lagt tilbage', b.tilbage, 13200); er('ikke for meget', b.forMeget, false);
const c = sitevaerdi({ indtaegt: 1000, udgift: 100, loen: 500 });
er('overskud højst lig indtægten', c.overskud, 12000); er('for meget lagt tilbage', c.forMeget, true);
for (const [n, i] of [['underskud', { indtaegt: 100, udgift: 200 }], ['nul', { indtaegt: 200, udgift: 200 }], ['tomme felter', { indtaegt: '', udgift: '', loen: 'x' }], ['minus tæller som 0', { indtaegt: -5 }]]) {
  const r = sitevaerdi(i); er(`${n}: intet tal`, r.vaerdi, null); er(`${n}: ingen typer`, r.typer.every((t) => t.vaerdi === null), true); er(`${n}: ikke lille`, r.lille, false);
}
er('løn kan gøre underskud til overskud', sitevaerdi({ indtaegt: 1000, udgift: 1500, loen: 800 }).overskud, 3600);
er('gange over loft', sitevaerdi({ indtaegt: 1, gange: 99 }).gange, GANGE_MAX); er('gange under gulv', sitevaerdi({ indtaegt: 1, gange: 0 }).gange, GANGE_MIN); er('gange tom', sitevaerdi({ indtaegt: 1, gange: 'x' }).gange, GANGE_MIN);
er('gangetal stiger', GANGETAL.every((t, i) => !i || t.gange > GANGETAL[i - 1].gange), true);
er('gangetal på skyderen', GANGETAL.every((t) => t.gange >= GANGE_MIN && t.gange <= GANGE_MAX), true);
er('tjekliste: 6 punkter med alle tekster', TJEKLISTE.length === 6 && TJEKLISTE.every((t) => t.id && t.tekst && t.ja && t.nej), true);
er('tjekliste: egne id', new Set(TJEKLISTE.map((t) => t.id)).size, 6);
console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
