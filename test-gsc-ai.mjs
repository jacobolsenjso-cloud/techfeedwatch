// node test-gsc-ai.mjs - logikken bag /tools/ai-search-clicks (src/lib/gsc-ai.mjs, 27/12-2026).
import { tolkEksport, tolkTabel, sammenlign, laesEksport, chanceForHoejst } from './src/lib/gsc-ai.mjs';
import { parseCsv } from './src/lib/gsc-csv.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const S = 'https://x.dk';
const almS = `Top pages,Clicks,Impressions,CTR,Position\n${S}/a,100,1000,10%,3\n${S}/b,50,5000,1%,8\n${S}/c,5,900,0.6%,12\n${S}/d,0,10,0%,40`;
const aiS = `Top pages,Clicks,Impressions,CTR\n${S}/a,40,400,10%\n${S}/b,1,600,0.2%`;
const almD = 'Date,Clicks,Impressions,CTR,Position\n2026-12-01,80,3000,2.7%,8\n2026-12-02,70,3000,2.3%,8';
const aiD = 'Date,Clicks,Impressions,CTR\n2026-12-01,20,500,4%\n2026-12-02,20,400,5%';

t('AI-fil uden placering læses', tolkTabel(parseCsv(aiS)).data[0], { noegle: `${S}/a`, klik: 40, visninger: 400, placering: null });
t('dansk, semikolon og tusindtal', tolkTabel(parseCsv(`Mest populære sider;Klik;Eksponeringer;Klikrate\n${S}/a;1.234;56.789;2,2 %`)).data[0], { noegle: `${S}/a`, klik: 1234, visninger: 56789, placering: null });
t('anden kolonneorden', tolkTabel(parseCsv(`Page,Impressions,Clicks\n${S}/a,400,40`)).data[0].klik, 40);
t('ukendt sprog bruger fast orden', tolkTabel(parseCsv(`Seiten,Klicks,Impr.,X\n${S}/a,4,40,10%`)).data[0].visninger, 40);
t('byttede filer: AI-feltet', !!tolkEksport([almS], 'ai').fejl, true);
t('byttede filer: det almindelige felt', !!tolkEksport([aiS], 'all').fejl, true);
t('forkert fil', !!tolkEksport(['Country,Clicks,Impressions,CTR\nDenmark,1,2,50%'], 'ai').fejl, true);
t('tom fil', !!tolkEksport([''], 'ai').fejl, true);

const r = sammenlign(tolkEksport([almS, almD], 'all'), tolkEksport([aiD, aiS], 'ai'), { minVisninger: 50 });
t('totaler fra datoer', [r.basis, r.total.klik, r.ai.klik, r.ai.visninger], ['dates', 150, 40, 900]);
t('andel af klik', r.andelKlik, 40 / 150);
t('andel af visninger', r.andelVisninger, 900 / 6000);
t('AI-andel pr. side', r.sider.map((s) => s.andel), [0.4, 0.02]);
t('vist uden klik', r.ikkeKlikket.map((s) => [s.side, s.manglende]), [[`${S}/b`, 24]]);
t('chance: 0 klik af 3 ventede', chanceForHoejst(0, 3).toFixed(4), '0.0498');
t('chance: 1 klik af 2 ventede', chanceForHoejst(1, 2).toFixed(4), '0.4060');
const lille = sammenlign(tolkEksport([almS], 'all'), tolkEksport([`Top pages,Clicks,Impressions,CTR\n${S}/a,20,1000,2%\n${S}/b,0,60,0%`], 'ai'));
t('60 visninger uden klik er tilfældigt og vises ikke', lille.ikkeKlikket, []);
t('ikke i AI (over grænsen)', r.ikkeIAi.map((s) => s.noegle), [`${S}/c`]);
t('stor side forklares', [r.storSide.side, r.storSide.andel, r.storSide.ctrUden], [`${S}/b`, 0.6, 0.1]);
t('ingen advarsler ved ens perioder', r.advarsler, []);

const p = sammenlign(tolkEksport([almS], 'all'), tolkEksport([aiS], 'ai'));
t('kun sider: begge fra sider', [p.basis, p.total.klik, p.ai.klik], ['pages', 155, 41]);
const b = sammenlign(tolkEksport([almS, almD], 'all'), tolkEksport([aiS], 'ai'));
t('blandes aldrig: falder til sider', b.basis, 'pages');
t('intet fælles', !!sammenlign(tolkEksport([almD], 'all'), tolkEksport([aiS], 'ai')).fejl, true);
const sk = sammenlign(tolkEksport([almD], 'all'), tolkEksport([aiD.replace('12-01', '11-01')], 'ai'));
t('forskellige perioder advares', sk.advarsler.some((a) => a.includes('different dates')), true);
const g = sammenlign(tolkEksport([almS], 'all'), tolkEksport([`Top pages,Impressions\n${S}/a,400`], 'ai'));
t('gammel AI-fil uden klik', [g.ai.klik, g.andelKlik, g.ikkeKlikket.length, g.advarsler.length], [null, null, 0, 1]);
const m = sammenlign(tolkEksport([almS], 'all'), tolkEksport([`Top pages,Clicks,Impressions,CTR\n${S}/a,900,9000,10%`], 'ai'));
t('flere AI-klik end hele sitet: ingen andel', [m.andelKlik, m.sider[0].andel, m.advarsler.length], [null, null, 1]);
const n = sammenlign(tolkEksport([almS], 'all'), tolkEksport([`Top pages,Clicks,Impressions,CTR\n${S}/a,0,0,0%`], 'ai'));
t('nul visninger giver ikke NaN', [n.ai.ctr, n.andelKlik, n.sider[0].aiCtr], [null, 0, null]);
t('løs CSV som fil', (await laesEksport(new Blob([aiS]), 'ai')).sider.data.length, 2);
// Mindste mulige ZIP med én tom fil, der ikke er en CSV - som en Excel-fil set indefra.
const navn = new TextEncoder().encode('a.xml');
const xl = new Uint8Array(30 + 5 + 46 + 5 + 22), v = new DataView(xl.buffer);
v.setUint32(0, 0x04034b50, true); v.setUint16(26, 5, true); xl.set(navn, 30);
v.setUint32(35, 0x02014b50, true); v.setUint16(63, 5, true); xl.set(navn, 81);
v.setUint32(86, 0x06054b50, true); v.setUint16(96, 1, true); v.setUint32(102, 35, true);
t('Excel-fil får en besked om CSV', (await laesEksport(new Blob([xl]), 'ai')).fejl.includes('Download CSV'), true);
console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests bestået'); process.exit(fejl ? 1 : 0);
