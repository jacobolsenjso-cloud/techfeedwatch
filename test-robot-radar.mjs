// node test-robot-radar.mjs - tester src/lib/robot-radar.mjs og dataene bag /tools/ai-bot-radar (27/12-2026).
import fs from 'node:fs';
import { FIRMAER, I_LOGGEN, findAendring, laegILog, aendringTekst, dageSiden, visDato, afstand, aabenhed, tjekStatus, firmaFor, listeNavn, MAKS_LOG } from './src/lib/robot-radar.mjs';
import { ROBOTTER } from './src/lib/robot-tjek.mjs';

let antal = 0, fejl = 0;
const t = (navn, fik, ville) => { antal++; if (JSON.stringify(fik) !== JSON.stringify(ville)) { fejl++; console.log('FEJL', navn, '\n  fik  ', JSON.stringify(fik), '\n  ville', JSON.stringify(ville)); } };
const l = (...praefikser) => ({ praefikser });
const find = (id) => FIRMAER.find((f) => f.id === id);

// Ændringer
t('ens lister', findAendring('gptbot', l('1.0.0.0/8'), l('1.0.0.0/8'), 'd'), null);
t('ny og fjernet', findAendring('gptbot', l('a', 'b'), l('b', 'c', 'd'), '2026-12-28'), { dag: '2026-12-28', id: 'gptbot', til: 2, fra: 1, antal: 3, tilAdr: ['c', 'd'], fraAdr: ['a'] });
t('første hentning er ikke en ændring', findAendring('gptbot', undefined, l('a'), 'd'), null);
t('netværk og kunder er ikke i loggen', ['meta-net', 'cloudflare', 'google-kunder', 'grok-build'].map((id) => findAendring(id, l('a'), l('b'), 'd')), [null, null, null, null]);
t('kun få adresser gemmes', (() => { const a = findAendring('google', l(), l(...Array.from({ length: 500 }, (_, i) => 'x' + i)), 'd'); return [a.til, a.tilAdr.length]; })(), [500, 6]);
t('nyeste først, rækkefølgen samme dag bevares', laegILog([{ dag: '2026-12-27', id: 'x' }], [{ dag: '2026-12-28', id: 'a' }, { dag: '2026-12-28', id: 'b' }]).map((a) => a.id), ['a', 'b', 'x']);
t('loggen har en grænse', laegILog(Array(MAKS_LOG).fill({ dag: '1' }), [{ dag: '2' }]).length, MAKS_LOG);
t('tekst', [aendringTekst({ til: 1, fra: 0 }), aendringTekst({ til: 1200, fra: 3 }), aendringTekst({ til: 0, fra: 2 })], ['1 address range added', '1,200 address ranges added, 3 removed', '2 address ranges removed']);

// Datoer og afstande
t('dage', [dageSiden('2026-12-20', '2026-12-27'), dageSiden('2026-12-28', '2026-12-27'), dageSiden('2025-12-27', '2026-12-27')], [7, 0, 365]);
t('dato', visDato('2026-12-01'), 'Dec 1, 2026');
t('afstanden vokser og bliver på radaren', [0, 1, 7, 30, 365, 366, 5000].map(afstand).every((r, i, a) => r > 0 && r < 1 && (!i || r >= a[i - 1])), true);

// Åbenhed
t('OpenAI', aabenhed(find('openai')), { robotter: 3, medListe: 3, foelger: ['GPTBot', 'OAI-SearchBot'], maaske: ['ChatGPT-User'], ukendt: false });
t('Mistral', [aabenhed(find('mistral')).medListe, aabenhed(find('mistral')).robotter], [2, 3]);
t('Meta', aabenhed(find('meta')).medListe, 0);
t('Grok', [aabenhed(find('grok')).ukendt, aabenhed(find('grok')).medListe], [true, 0]);
t('hvert firma har robotter', FIRMAER.filter((f) => !aabenhed(f).robotter).map((f) => f.id), []);
t('alle lister bag robotterne er på radaren', [...new Set(ROBOTTER.map((r) => r.liste).filter(Boolean))].filter((id) => !I_LOGGEN.includes(id)), []);

// Tjek
t('tjekstatus', tjekStatus({ a: '2026-12-27', b: '2026-12-28' }), { seneste: '2026-12-28', bagud: [{ id: 'a', dag: '2026-12-27' }] });

// De rigtige data
const laes = (f) => JSON.parse(fs.readFileSync('src/data/' + f, 'utf8'));
const { lister } = laes('robotlister.json'), { tjekket } = laes('robotlister-tjek.json'), log = laes('robotlister-log.json');
t('alle lister har dato og navn', I_LOGGEN.filter((id) => !/^\d{4}-\d\d-\d\d$/.test(lister[id]?.dato || '') || listeNavn(id) === id), []);
t('alle lister har et tjek', Object.keys(lister).filter((id) => !(tjekket[id] >= lister[id].hentet)), []);
t('loggen kan læses', log.filter((a) => !firmaFor(a.id) || !(a.til || a.fra)), []);

console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
