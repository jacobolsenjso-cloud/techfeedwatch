// Tjek af "Read in your language" (src/lib/laes-sprog.mjs). Kør: node test-laes-sprog.mjs
import { maalSprog, sprogNavn, medKanter } from './src/lib/laes-sprog.mjs';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };

t('dansk browser -> da', maalSprog(['da-DK', 'en']) === 'da');
t('tysk -> de', maalSprog(['de']) === 'de');
t('engelsk først -> ingen knap', maalSprog(['en-US', 'da']) === null);
t('britisk engelsk -> ingen knap', maalSprog(['en-GB']) === null);
t('tom liste -> ingen knap', maalSprog([]) === null && maalSprog(undefined) === null);
t('kinesisk Taiwan -> zh-Hant', maalSprog(['zh-TW']) === 'zh-Hant');
t('kinesisk Kina -> zh', maalSprog(['zh-CN']) === 'zh');
t('portugisisk Brasilien -> pt', maalSprog(['pt-BR']) === 'pt');
t('navn: da -> Dansk', sprogNavn('da') === 'Dansk');
t('navn: de -> Deutsch', sprogNavn('de') === 'Deutsch');
t('navn: ukendt kode går ikke ned', typeof sprogNavn('xx-??') === 'string');
t('mellemrum bevares', medKanter(' see the ', 'se ') === ' se ');
t('ingen mellemrum tilføjes', medKanter('word', ' ord ') === 'ord');
console.log(fejl ? `${fejl} FEJL af ${antal}` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
