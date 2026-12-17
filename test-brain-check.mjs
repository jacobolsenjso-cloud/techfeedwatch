// Selvtest af Brain-check (src/lib/brain-check.mjs). Kør: node test-brain-check.mjs
import { faktaDato, erForaeldet, graense, udvaelg, MAKS_BRAIN } from './src/lib/brain-check.mjs';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };
const nu = new Date('2026-12-17T12:00:00Z');

const fm = (linjer) => `---\r\n${linjer.join('\r\n')}\r\n---\r\nTekst`;
t('seneste af de tre datoer vælges', faktaDato(fm(['publishedAt: "2026-05-01T10:00:00Z"', 'rewrittenAt: "2026-08-02T10:00:00Z"', 'factChecked: "2026-07-01"'])) === '2026-08-02T10:00:00Z');
t('kun publishedAt', faktaDato(fm(['publishedAt: "2026-06-01T05:47:15Z"'])) === '2026-06-01T05:47:15Z');
t('ingen dato giver tom', faktaDato(fm(['title: "x"'])) === '');
t('ugyldig dato springes over', faktaDato(fm(['publishedAt: "snart"', 'rewrittenAt: "2026-09-01"'])) === '2026-09-01');
t('date: tæller ikke (kun de tre felter)', faktaDato(fm(['date: "2026-12-01"', 'publishedAt: "2026-01-01"'])) === '2026-01-01');

t('grænsen er 6 mdr. før', graense(nu).startsWith('2026-06-17'));
t('1/6 er forældet', erForaeldet('2026-06-01T05:47:15Z', nu));
t('16/6 er forældet', erForaeldet('2026-06-16T14:00:13Z', nu));
t('1/7 er ikke forældet', !erForaeldet('2026-07-01T00:00:00Z', nu));
t('ingen dato er ikke forældet', !erForaeldet('', nu));

const koe = [{ s: 'a', brain: false }, { s: 'b', brain: true }, { s: 'c', brain: true }, { s: 'd', brain: false }, { s: 'e', brain: false }];
const navne = (l) => l.map((a) => a.s).join('');
t(`højst ${MAKS_BRAIN} Brain-check pr. kørsel`, navne(udvaelg(koe, 3)) === 'abd');
t('to pladser, Brain-check forrest: én brain + én anden', navne(udvaelg([koe[1], koe[2], koe[0], koe[3]], 2)) === 'ba');
t('antal 0 giver intet', udvaelg(koe, 0).length === 0);
t('kun brain i køen: højst én', navne(udvaelg([koe[1], koe[2]], 2)) === 'b');
t('loftet kan sættes', navne(udvaelg(koe, 3, 2)) === 'abc');

console.log(fejl ? `${fejl} af ${antal} FEJL` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
