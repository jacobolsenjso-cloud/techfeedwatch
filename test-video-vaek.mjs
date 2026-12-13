// Vagt for src/lib/video-vaek.mjs (13/12-2026, Jacobs ja): en artikel med egne webkilder må ALDRIG slettes,
// fordi dens video forsvinder. Kør: node test-video-vaek.mjs
import fs from 'node:fs';
import { antalWebKilder, kanStaaUdenVideo, saetMaerke, fjernMaerke, harMaerke, fordelDoede, skjulVideo, naevnerVideoUdenfor } from './src/lib/video-vaek.mjs';

let fejl = 0, n = 0;
const t = (navn, ok) => { n++; if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}`); };

const ny = (kilder, ekstra = '') => `---\ntitle: "T"\nyoutubeId: "abc12345678"\nchannelTitle: "Kanalen"\nrecipe: 3\n${ekstra}---\nSvar.\n\n## Et\nTekst.\n\n## Kanalen on chips\nVideotekst.\n\n## Sources\n${kilder}\n`;
const WEB = '- [IBM](https://www.ibm.com/x) — ibm.com';
const YT = '- [Video](https://www.youtube.com/watch?v=abc12345678) — YouTube';
const gammel = '---\ntitle: "T"\nyoutubeId: "abc12345678"\n---\nTekst.\n';

t('webkilder tælles, videoen tælles ikke', antalWebKilder(ny(`${WEB}\n${YT}`)) === 1);
t('korte og mobile YouTube-links tælles ikke', antalWebKilder(ny('- [a](https://youtu.be/x)\n- [b](https://m.youtube.com/x)')) === 0);
t('Googles hjælpesider om YouTube ER webkilder', antalWebKilder(ny('- [Help](https://support.google.com/youtube/answer/1?hl=en) — google.com')) === 1);
t('ny artikel med webkilder kan stå uden video', kanStaaUdenVideo(ny(`${WEB}\n${YT}`)));
t('artikel, der kun har videoen som kilde, kan ikke', !kanStaaUdenVideo(ny(YT)) && !kanStaaUdenVideo(gammel));
t('en Short kan ikke: videoen ER siden', !kanStaaUdenVideo(ny(WEB, 'isShort: true\n')));

const a = ny(`${WEB}\n${YT}`);
const m = saetMaerke(a, '2026-12-13');
t('mærket sættes med dato', harMaerke(m) && /^videoVaek: "2026-12-13"$/m.test(m) && !harMaerke(a));
t('mærket sættes kun én gang, og første dato bliver stående', saetMaerke(m, '2026-12-20') === m);
t('fjernes mærket, er filen præcis som før', fjernMaerke(m) === a);
const crlf = a.replace(/\n/g, '\r\n');
t('samme med Windows-linjeskift', harMaerke(saetMaerke(crlf, '2026-12-13')) && fjernMaerke(saetMaerke(crlf, '2026-12-13')) === crlf);

const f = fordelDoede([
  { file: 'ny.md', raw: a, doed: true }, { file: 'gammel.md', raw: gammel, doed: true },
  { file: 'alt-ok.md', raw: a, doed: false }, { file: 'igen.md', raw: m, doed: false }, { file: 'stadig.md', raw: m, doed: true },
]);
const navne = (l) => l.map((x) => x.file).join();
t('død video + webkilder = mærkes, slettes ikke', navne(f.maerk) === 'ny.md');
t('død video uden webkilder = slettes som før', navne(f.slet) === 'gammel.md');
t('videoen er kommet tilbage = mærket fjernes', navne(f.tilbage) === 'igen.md');

const h = (depth, value) => ({ type: 'heading', depth, children: [{ type: 'text', value }] });
const p = (value) => ({ type: 'paragraph', children: [{ type: 'text', value }] });
const trae = () => ({ children: [p('Svar.'), h(2, 'Et'), p('Tekst.'), h(2, 'Kanalen on chips'), p('Videotekst.'), h(3, 'Under'), p('Mere video.'), h(2, 'Sources'), p('Liste')] });
const ord = (tr) => tr.children.map((x) => x.children[0].value).join('|');
const data = () => ({ title: 'T', youtubeId: 'abc12345678', channelTitle: 'Kanalen', channelId: 'UC1', duration: '8:20', viewCount: 99000 });
const t1 = trae(), d1 = { ...data(), videoVaek: '2026-12-13' }; skjulVideo(t1, d1);
t('med mærke: kun videoens afsnit tages ud af teksten', ord(t1) === 'Svar.|Et|Tekst.|Sources|Liste');
t('med mærke: kanal, længde og visninger vises ikke', !d1.channelTitle && !d1.channelId && !d1.duration && !d1.viewCount && d1.title === 'T');
const t2 = trae(), d2 = data(); skjulVideo(t2, d2);
t('uden mærke: artiklen er urørt', ord(t2) === ord(trae()) && d2.channelTitle === 'Kanalen' && d2.viewCount === 99000);
t('omtale uden for afsnittet opdages', naevnerVideoUdenfor(a.replace('Svar.', 'As Kanalen says.')) && !naevnerVideoUdenfor(a));

// De rigtige artikler: ingen ny artikel må kunne blive slettet af robotten.
const DIR = 'src/content/videos';
const alle = fs.readdirSync(DIR).filter((x) => x.endsWith('.md')).map((file) => ({ file, raw: fs.readFileSync(`${DIR}/${file}`, 'utf8'), doed: true }));
const nye = alle.filter((x) => /^recipe: 3\s*$/m.test(x.raw));
const slettes = new Set(fordelDoede(alle).slet.map((x) => x.file));
const fejlede = nye.filter((x) => slettes.has(x.file));
t(`ingen af de ${nye.length} nye artikler kan slettes, selv hvis alle videoer forsvandt`, nye.length > 0 && fejlede.length === 0);
if (fejlede.length) console.log(fejlede.map((x) => x.file).join('\n'));

console.log(fejl ? `\n❌ ${fejl} af ${n} fejlede` : `\n✅ Alle ${n} bestod`);
process.exit(fejl ? 1 : 0);
