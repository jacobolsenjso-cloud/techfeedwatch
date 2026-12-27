// node test-ai-quote-checker.mjs - logikken bag /tools/ai-quote-checker (27/12-2026), også med rigtige PDF'er lavet i hukommelsen.
import { PDFDocument, StandardFonts } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { esc, normaliser, udenSidehoved, lavKilde, rensSvar, findCitater, findTal, forskel, tjekCitat, tjek } from './src/lib/ai-quote-checker.mjs';
import { laesPdf, samlSide } from './src/lib/pdf-tekst.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const n = (s) => normaliser(s).n;
const k = (s) => [lavKilde('kilde', [s])];
const c = (citat, kilde) => tjekCitat(citat, k(kilde)).status;
const tal = async (svar, kilde) => (await tjek(svar, k(kilde))).punkter.filter((p) => p.type === 'tal').map((p) => `${p.tekst}:${p.status}`);

t('esc', esc(`<img src=x onerror="a('b')">&`), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;');
t('normaliser: mellemrum og linjeskift', n('a  b\n c'), n('a b c'));
t('normaliser: citationstegn', n('“don’t” «x»'), n('"don\'t" "x"'));
t('normaliser: streger', n('2019–2020 word — word'), n('2019-2020 word-word'));
t('normaliser: orddeling og blød bindestreg', [n('exam-\nple'), n('exam\u00adple')], ['example', 'example']);
t('normaliser: ligatur', n('ﬁnal'), 'final');
t('normaliser: cifre holdes adskilt', n('1 5') === n('15'), false);
{ const p = normaliser('A ﬁ–\nn B'); t('normaliser: kortet passer', [p.n.length === p.kort.length, p.N.length === p.n.length, p.kort.at(-1)], [true, true, 7]); }

t('citater: alle slags tegn', findCitater('Han sagde “en to tre”, "fire fem", «seks syv», »otte ni« og „ti elleve“.').map((x) => x.tekst), ['en to tre', 'fire fem', 'seks syv', 'otte ni', 'ti elleve']);
t('citater: tommer er ikke citat', findCitater('A 5" pipe and a 7" pipe').length, 0);
t('citater: apostrof er ikke citat', findCitater('It’s the user’s own file and it isn’t bad').length, 0);
t('citater: blokcitat', findCitater('Tekst:\n> This is quoted\n> over two lines\n\nMere').map((x) => x.tekst), ['This is quoted over two lines']);
t('citater: dublet vises én gang', findCitater('"a b c" og "a b c"').length, 1);
t('citater: går ikke over afsnit', findCitater('"start af noget\n\nog slut" her').length, 0);
t('rens: Markdown, links og henvisninger', rensSvar('## **Bold** and *it* [text](https://x.dk/2024) [3] 【4†source】 https://x.dk/99'), 'Bold and it text   ');

const S = 'The study followed 1,204 adults. Sleep improved by 46.8% in the first group, but not in the second.\nRevenue was $4.2 billion in 2023. We did not find any effect on long-term memo-\nry in older adults.';
t('ordret', c('Sleep improved by 46.8% in the first group', S), 'ordret');
t('ordret: hen over orddeling', c('long-term memory in older adults', S), 'ordret');
t('ordret: komma før slutcitat', c('Sleep improved by 46.8%,', S), 'ordret');
t('ordret: andet forbogstav', c('[R]evenue was $4.2 billion', S), 'ordret');
t('midt i et ord tæller ikke', c('eep improved', S), 'nej');
t('skåret tal tæller ikke som ordret', c('Sleep improved by 46', S) !== 'ordret', true);
{ const r = tjekCitat('We did find any effect on long-term memory in older adults', k(S)); t('næsten: manglende "not" fanges', [r.status, r.note.includes('"not"'), r.forskel.find((x) => x.type === 'kilde').tekst], ['naesten', true, 'not']); }
{ const r = tjekCitat('Sleep improved by 48.6% in the first group', k(S)); t('næsten: ændret tal fanges', [r.status, r.note], ['naesten', 'Careful: a number is different.']); }
{ const r = tjekCitat('the study FOLLOWED 1,204 adults', k(S)); t('næsten: store bogstaver', [r.status, r.note], ['naesten', 'Only capital letters differ.']); }
t('ikke fundet', c('Patients reported far better mood after eight weeks', S), 'nej');
t('udeladelse i rækkefølge', c('The study followed 1,204 adults ... but not in the second', S), 'ordret');
{ const r = tjekCitat('but not in the second [...] The study followed 1,204 adults', k(S)); t('udeladelse i forkert rækkefølge', [r.status, r.dele.length], ['naesten', 2]); }
t('udeladelse med opdigtet del', c('The study followed 1,204 adults … and everyone was cured at once', S), 'nej');
t('kun udeladelsestegn', tjekCitat('...', k(S)).status, 'nej');
t('forskel', forskel('a b c', 'a x c').map((x) => x.type + x.tekst), ['liga', 'svarb', 'kildex', 'ligc']);
t('forskel: stort begyndelsesbogstav tæller ikke', forskel('the lane', 'The lane').map((x) => x.type), ['lig']);
t('rens: __ midt i ord bliver stående', rensSvar('__fed__ og a.__x=1 b.__x=2'), 'fed og a.__x=1 b.__x=2');
t('kinesisk uden mellemrum', c('人工智能', '我们研究人工智能的应用'), 'ordret');

t('tal: enheder og værdier', findTal('$4.2 billion, 47 percent, -5%, 1,234.5 and 3,5').map((x) => [x.v[0], x.pct, x.valuta]), [[4.2e9, false, '$'], [47, true, ''], [-5, true, ''], [1234.5, false, ''], [3.5, false, '']]);
t('tal: navne, lister og sidetal springes over', findTal('1. GPT-4 and H2O (page 12, p. 3)\n2) x').length, 0);
t('tal: interval deler enhed', findTal('10–20%').map((x) => [x.v[0], x.pct]), [[10, true], [20, true]]);
t('tal: ens skrevet forskelligt', await tal('It was 4,200 million USD. And 46.8 percent.', S), ['4,200 million USD:ordret', '46.8 percent:ordret']);
t('tal: afrundet', await tal('Improved by 47%', S), ['47%:naesten']);
t('tal: anden enhed', await tal('About 46.8 people', S), ['46.8:naesten']);
t('tal: findes ikke', await tal('It rose 51% in 2021', S), ['51%:nej', '2021:nej']);
t('tal: 25 er ikke 250', await tal('25 people', '250 people'), ['25:nej']);
t('tal: dansk skrivemåde', await tal('1,234 people', 'Der var 1.234 personer'), ['1,234:naesten']);
t('tal: som ord', await tal('3 groups', 'We had three groups'), ['3:naesten']);
t('tal: fortegn', await tal('It changed by 5%', 'It changed by -5%'), ['5%:naesten']);
t('tal: version', await tal('Use 3.1.2', 'Version 3.1.2 and 3.1.3'), ['3.1.2:ordret']);
t('tal: tabelkolonner', await tal('12 and 345', 'a 12 345'), ['12:ordret', '345:ordret']);
{ const p = (await tjek('The budget was 500.', k('We met 500 birds.\n' + 'x '.repeat(100) + '\nThe budget reached 500 in May.'))).punkter[0]; t('tal: vælger stedet med samme ord omkring', [p.sted.foer.includes('budget'), p.antal, p.note], [true, 2, '']); }
{ const p = (await tjek('The budget was 500.', k('We met 500 birds.'))).punkter[0]; t('tal: advarer ved helt andre ord', p.note.length > 0, true); }
{ const r = await tjek('It says "Sleep improved by 46.8%" here', k(S)); t('tal i ordret citat gentages ikke', r.punkter.length, 1); }

t('sidehoved fjernes', udenSidehoved(['Rapport\nen\n1', 'Rapport\nto\n2', 'Rapport\ntre\n3']), ['en', 'to', 'tre']);
{ const kilde = lavKilde('r', ['Annual Report\nIt starts here and\n1', 'Annual Report\ncontinues over here\n2', 'Annual Report\nslut\n3'], true);
  const r = tjekCitat('It starts here and continues over here', [kilde]); t('citat over to sider', [r.status, r.sted.side], ['ordret', 1]);
  t('sidehovedet kan stadig findes', tjekCitat('Annual Report', [kilde]).status, 'ordret'); }
t('fodnote skilles fra', samlSide([{ str: 'in 2019', height: 10, transform: [1, 0, 0, 1, 0, 100] }, { str: '12', height: 6, transform: [1, 0, 0, 1, 9, 104], hasEOL: true }]), 'in 2019 12\n');

// Rigtige PDF'er
const pdf = await PDFDocument.create();
const skrift = await pdf.embedFont(StandardFonts.Helvetica);
for (const linjer of [['Page one is about birds.'], ['The trial included 312 patients, and the treat-', 'ment lowered blood pressure by 8.4 mmHg.'], []]) {
  const s = pdf.addPage([400, 300]); linjer.forEach((l, i) => s.drawText(l, { x: 30, y: 250 - i * 16, size: 11, font: skrift }));
}
const l = await laesPdf(pdfjs, new Uint8Array(await pdf.save()));
t('pdf: sider og tomme sider', [l.sider.length, l.tomme, l.ulaeselig], [3, 1, false]);
{ const r = await tjek('"the treatment lowered blood pressure by 8.4 mmHg" in 312 patients', [lavKilde('p.pdf', l.sider, true)]);
  t('pdf: fundet på side 2', r.punkter.map((p) => [p.status, p.sted.side]), [['ordret', 2], ['ordret', 2]]); }
t('pdf: ødelagt fil giver fejl', await laesPdf(pdfjs, new TextEncoder().encode('ikke en pdf')).then(() => 'ok', (e) => e.name), 'InvalidPDFException');

{ const stor = lavKilde('stor', ['lorem ipsum dolor sit amet consectetur adipiscing elit sed do '.repeat(25000)]);
  const nu = Date.now(); for (let i = 0; i < 10; i++) tjekCitat('this sentence of twelve words is not in the long source text', [stor]);
  const ms = Date.now() - nu; t(`fart: 10 citater mod 250.000 ord (${ms} ms)`, ms < 8000, true); }

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle OK');
process.exit(fejl ? 1 : 0);
