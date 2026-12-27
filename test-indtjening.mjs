// Test af Earnings Calculator (27/12-2026). Kør: node test-indtjening.mjs
import { indtjening } from './src/lib/indtjening.mjs';
let ok = 0; let fejl = 0;
const er = (navn, a, b) => { if (a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6)) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a}, ventet ${b}`); } };
const a = indtjening({ visninger: 50000, annonceRpm: 8, klikPct: 2, koebPct: 3, provision: 20, fast: 100, udgift: 50, maal: 1000 });
er('annoncer', a.annoncer, 400); er('affiliate: 1000 klik, 30 salg', a.affiliate, 600); er('i alt', a.iAlt, 1100); er('efter udgift', a.rest, 1050);
er('pr. 1000', a.pr1000, 20); er('år uden vækst', a.aar, 13200); er('mål: (1000+50-100)/20*1000', a.maalVisninger, 47500);
const b = indtjening({ visninger: 1000, annonceRpm: 10, vaekstPct: 100 });
er('måned 12 ved fordobling', b.maaneder[11].indtaegt, 20480); er('12 måneder', b.maaneder.length, 12); er('sum', b.aar, 40950);
er('fald til nul', indtjening({ visninger: 1000, annonceRpm: 10, vaekstPct: -100 }).aar, 10);
er('intet mål', a.maalVisninger !== undefined && b.maalVisninger === undefined, true);
er('mål kan ikke nås', indtjening({ visninger: 1000, annonceRpm: 0, maal: 100 }).maalVisninger, null);
er('mål nået af fast indtægt', indtjening({ visninger: 0, annonceRpm: 5, fast: 200, maal: 100 }).maalVisninger, 0);
er('tomme felter', indtjening({ visninger: '', annonceRpm: '', provision: 'x' }).iAlt, 0);
er('negative tal tæller som 0', indtjening({ visninger: -5, annonceRpm: 5 }).iAlt, 0);
er('klik over 100 % begrænses', indtjening({ visninger: 1000, annonceRpm: 0, klikPct: 500, koebPct: 100, provision: 1 }).affiliate, 1000);
er('underskud', indtjening({ visninger: 1000, annonceRpm: 5, udgift: 20 }).rest, -15);
console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
