// node test-pwned-tjek.mjs - logikken bag /tools/password-leak-checker (src/lib/pwned-tjek.mjs, 10/12-2026).
// Testen kalder IKKE API'et; den tjekker hash, opdeling og læsning af et svar.
import { sha1Hex, delHash, findAntal, styrke } from './src/lib/pwned-tjek.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };

// SHA-1 af "password" er en kendt værdi.
const h = await sha1Hex('password');
t('SHA-1 af "password"', h, '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
t('SHA-1 af tom tekst', await sha1Hex(''), 'DA39A3EE5E6B4B0D3255BFEF95601890AFD80709');
t('SHA-1 af æøå (UTF-8)', (await sha1Hex('æøå')).length, 40);
t('kun 5 tegn sendes', delHash(h), { prefiks: '5BAA6', rest: '1E4C9B93F3F0682250B6CF8331B7EE68FD8' });

const svar = '0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n1E4C9B93F3F0682250B6CF8331B7EE68FD8:9659365\r\nFFFFF0000000000000000000000000000000:0';
t('finder antal', findAntal(svar, '1E4C9B93F3F0682250B6CF8331B7EE68FD8'), 9659365);
t('små bogstaver i endelsen', findAntal(svar, '1e4c9b93f3f0682250b6cf8331b7ee68fd8'), 9659365);
t('ikke fundet giver 0', findAntal(svar, 'ABCDEF0000000000000000000000000000000'), 0);
t('fyldlinje tæller som 0', findAntal(svar, 'FFFFF0000000000000000000000000000000'), 0);

t('kort password får råd', styrke('abc').raad.length > 0, true);
t('lang blandet passphrase får ingen råd', styrke('Tall-Horse-Battery-9').raad, []);

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
