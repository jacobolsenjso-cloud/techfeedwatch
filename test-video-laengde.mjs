// Vagt for src/lib/video-laengde.mjs: videoens længde skal være YouTubes tal. Kør: node test-video-laengde.mjs
import fs from 'node:fs';
import { formatLaengde, isoTilSekunder, retLaengde, sekunderFraTransskript } from './src/lib/video-laengde.mjs';

let fejl = 0, n = 0;
const t = (navn, ok) => { n++; if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}`); };
const art = (d) => `---\ntitle: "T"\nduration: "${d}"\nviewCount: 5\n---\nThe text says duration: "1:00" here.\n`;

t('format: minutter og timer', formatLaengde(576) === '9:36' && formatLaengde(14629) === '4:03:49' && formatLaengde(5) === '0:05');
t('YouTubes format læses', isoTilSekunder('PT9M36S') === 576 && isoTilSekunder('PT4H3M49S') === 14629 && isoTilSekunder('PT1H') === 3600 && isoTilSekunder('P1DT1S') === 86401);
t('livestream og manglende svar giver 0', [undefined, '', 'P0D', 'noget'].every((x) => isoTilSekunder(x) === 0));
t('forkert længde rettes, resten af filen er urørt', retLaengde(art('52:55'), 576) === art('9:36'));
t('også med Windows-linjeskift', retLaengde(art('52:55').replace(/\n/g, '\r\n'), 576) === art('9:36').replace(/\n/g, '\r\n'));
t('"0:00" rettes', retLaengde(art('0:00'), 576) === art('9:36'));
t('2 sekunders afrunding rører ikke filen', retLaengde(art('9:38'), 576) === art('9:38') && retLaengde(art('9:39'), 576) === art('9:36'));
t('intet svar fra YouTube rører ikke filen', [0, NaN, undefined].every((x) => retLaengde(art('52:55'), x) === art('52:55')));
t('undertekst i millisekunder', sekunderFraTransskript({ offset: 572000, duration: 3603 }) === 575);
t('undertekst i sekunder', sekunderFraTransskript({ offset: 572000, duration: 3.6 }) === 575);
t('Gemini: hele længden i sekunder står', sekunderFraTransskript({ offset: 0, duration: 1900, kilde: 'gemini' }) === 1900 && sekunderFraTransskript(undefined) === 0);

// Koblingen: begge programmer skal bruge reglerne ovenfor
const uv = fs.readFileSync('update-view-counts.mjs', 'utf8'), av = fs.readFileSync('add-video.mjs', 'utf8');
t('robotten spørger om længden og retter den', /part=[a-z,]*contentDetails/i.test(uv) && /retLaengde\(/.test(uv));
t('add-video bruger reserven herfra', /sekunderFraTransskript\(/.test(av) && !/lastT\.duration\)/.test(av));
t('en rettet længde bliver skrevet, selv om visningstallet er det samme', /if \(already && [^\n]*&& laengdeSame\) \{ unchanged/.test(uv));
t('YouTubes længde går forud for underteksterne i kortvideo-værnet', /if \(metaSek === 0 && totalSeconds > 0 && totalSeconds < MIN_DURATION_SECONDS\)/.test(av));

console.log(fejl ? `\n${fejl} FEJL af ${n}` : `\nAlle OK (${n} test)`);
process.exit(fejl ? 1 : 0);
