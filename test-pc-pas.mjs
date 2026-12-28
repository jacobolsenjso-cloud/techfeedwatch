// node test-pc-pas.mjs - tester src/lib/pc-pas.mjs og src/data/stoettedatoer.json (28/12-2026). Intet net, kun opdigtede lister.
import fs from 'node:fs';
import { TEGNSAET, retTegn, laesListe, tabel, erFaelles, stoette, windowsValg, windowsStand, dobbelte, grundnavn, lavPcPas, PRODUKTER, EKSEMPEL, EKSEMPEL_WINDOWS } from './src/lib/pc-pas.mjs';

let ok = 0; const fejl = [];
const er = (navn, faktisk, ventet = true) => { const a = JSON.stringify(faktisk), b = JSON.stringify(ventet); if (a === b) ok++; else fejl.push(`${navn}: fik ${a}, ventede ${b}`); };
const { produkter } = JSON.parse(fs.readFileSync('src/data/stoettedatoer.json', 'utf8'));
const odelaeg = (s, saet) => [...new TextEncoder().encode(s)].map((b) => (b < 128 ? String.fromCharCode(b) : saet[b - 128])).join('');
const r = (navn, id, version = '1.0', ny = '', kilde = '') => ({ navn, id, version, ny, kilde });

// Tegnsæt
for (const s of TEGNSAET) {
  er('128 forskellige tegn', new Set(s).size, 128);
  er('ødelagt tekst rettes', retTegn(odelaeg('Blåbær Café … Übung', s)), 'Blåbær Café … Übung');
}
for (const s of ['Blåbær', 'Ærø Øl', 'Café', 'plain', '日本語', 'Имя']) er('rigtig tekst er urørt', retTegn(s), s);

// Tabellen
const RAEKKER = [['Blåbær Editor', 'Demo.Editor', '1.0', '2.0', 'winget'], ['Some App (x64)', 'ARP\\Machine\\X64\\Some App 2', '3.1', '', ''], ['日本語アプリ', 'Demo.Jp', '1.2', '', 'winget'], ['Old', 'Demo.Old', '< 1.2', '1.3', 'winget']];
const VENTET = RAEKKER.map(([navn, id, version, ny, kilde]) => ({ navn, id, version, ny, kilde }));
const t = tabel(RAEKKER);
er('almindelig liste', laesListe(t).raekker, VENTET);
er('CRLF og fremdrift før tabellen', laesListe('   - \r   \\ \r\n' + t.replace(/\n/g, '\r\n') + '\r\n').raekker, VENTET);
for (const s of TEGNSAET) er('liste med ødelagte tegn', laesListe(t.split('\n').map((l) => odelaeg(l, s)).join('\n')).raekker, VENTET);
for (const o of [['Name', 'ID', 'Version', 'Verfügbar', 'Quelle'], ['Nombre', 'Id', 'Versión', 'Disponible', 'Origen'], ['Nom', 'ID', 'Version', 'Disponible', 'Source'], ['Nome', 'Id', 'Versione', 'Disponibile', 'Origine'], ['名前', 'ID', 'バージョン', '利用可能', 'ソース'], ['이름', '장치 ID', '버전', '사용 가능', '원본'], ['Nome', 'ID', 'Versão', 'Disponível', 'Origem'], ['Имя', 'ИД', 'Версия', 'Доступно', 'Источник'], ['名称', 'ID', '版本', '可用', '源'], ['名稱', '識別碼', '版本', '可用', '來源']]) er('sprog ' + o[0] + '/' + o[4], laesListe(tabel(RAEKKER, o)).raekker, VENTET);
const uden = tabel(RAEKKER.map((x) => [x[0], x[1], x[2], x[4]]), ['Name', 'Id', 'Version', 'Source']);
er('uden Available', laesListe(uden).raekker?.map((x) => [x.ny, x.kilde]), RAEKKER.map((x) => ['', x[4]]));
const hale = '\n12 upgrades available.\n1 package(s) have version numbers that cannot be determined. Use --include-unknown to see all results.\n';
er('wingets sætninger tælles ikke', laesListe(t + hale).raekker.length, 4);
er('to tabeller', laesListe(t + hale + '\nThe following packages have an upgrade available, but require explicit targeting for upgrade:\n' + t).raekker.length, 8);
er('klippet', laesListe(tabel([['A long na…', 'Demo.Lon…', '1.0', '', 'winget']])).klippet);
er('ARP-klip er ligegyldigt', laesListe(tabel([['A', 'ARP\\Machine\\X6…', '1.0', '', '']])).klippet, false);
er('kun opdateringer', laesListe(tabel([['A', 'D.A', '1', '2', 'winget'], ['B', 'D.B', '1', '2', 'winget']])).kunOpdateringer);
er('ikke kun opdateringer', laesListe(t).kunOpdateringer, false);
er('tom', laesListe('  \n ').status, 'tom');
er('winget mangler', laesListe("winget : The term 'winget' is not recognized as the name of a cmdlet").status, 'ingen-winget');
// Kommandoen selv sat ind i stedet for listen (set live 28/12-2026)
for (const t of ["winget list | Set-Clipboard", "  winget list\n", "PS C:\\Users\\demo> winget list | Set-Clipboard", "winget upgrade"]) er(`kommando: ${t.trim()}`, laesListe(t).status, "kommando");
er("fejl med kommandoen gentaget", laesListe("winget : The term 'winget' is not recognized\nAt line:1 char:1\n+ winget list | Set-Clipboard").status, "ingen-winget");
er("fejl der begynder med kommandoen", laesListe("winget list | Set-Clipboard\nwinget : The term 'winget' is not recognized").status, "ingen-winget");
er('anden tekst', laesListe('hello world').status, 'ukendt');
er('kun overskrift', laesListe(tabel([])).status, 'ingen-raekker');

// Fælles pakker
for (const x of [r('Microsoft Visual C++ 2013 Redistributable (x64)', 'Microsoft.VCRedist.2013.x64'), r('x', 'Microsoft.DotNet.DesktopRuntime.8'), r('x', 'MSIX\\Microsoft.VCLibs.140.00_14_x64'), r('x', 'MSIX\\Microsoft.NET.Native.Runtime.2.2_2_x64'), r('x', 'Microsoft.WindowsAppRuntime.1.5'), r('Microsoft Visual C++ 2010 x86 Runtime', 'ARP\\Machine\\X86\\{1}')]) er('fælles ' + x.id, erFaelles(x));
for (const x of [r('Visual Studio Code', 'Microsoft.VisualStudioCode'), r('Microsoft Edge', 'Microsoft.Edge'), r('PowerShell', 'Microsoft.PowerShell'), r('Demo .NET Helper', 'Demo.Helper')]) er('ikke fælles ' + x.id, erFaelles(x), false);

// Støtte, med faste data
const P = { nodejs: [{ navn: '24', slut: '2028-04-30' }, { navn: '23', slut: '2025-06-01', ude: true }], dotnet: [{ navn: '8', slut: '2026-11-10' }, { navn: '3.1', slut: '2022-12-13' }], python: [{ navn: '3.9', slut: '2025-10-31' }], powershell: [{ navn: '7.6', slut: '2028-11-14' }], virtualbox: [{ navn: '7.2', slut: null }, { navn: '5.0', slut: null, ude: true }], 'eclipse-temurin': [{ navn: '8', slut: '2030-12-31' }], windows: [{ navn: '11-25h2-w', slut: '2027-10-12' }, { navn: '11-24h2-e-lts', slut: '2029-10-09' }, { navn: '10-22h2', slut: '2025-10-14', ude: true, ekstra: '2028-10-10' }] };
const st = (id, v, dag = '2026-12-28') => { const s = stoette(r('x', id, v), P, dag); return [s.status, s.dato]; };
er('Node 24', st('OpenJS.NodeJS.LTS', '24.1.0'), ['stoettet', '2028-04-30']);
er('Node 23', st('OpenJS.NodeJS', '23.11.1'), ['slut', '2025-06-01']);
er('.NET', st('Microsoft.DotNet.Runtime.8', '8.0.1'), ['slut', '2026-11-10']);
er('sidste dag er støttet', st('Microsoft.DotNet.Runtime.8', '8.0.1', '2026-11-10'), ['stoettet', '2026-11-10']);
er('.NET 3.1', st('Microsoft.DotNet.Runtime.3_1', '3.1.32'), ['slut', '2022-12-13']);
er('Python', st('Python.Python.3.9', '3.9.1'), ['slut', '2025-10-31']);
er('Temurin', st('EclipseAdoptium.Temurin.8.JRE', '8.0'), ['stoettet', '2030-12-31']);
er('uden dato, støttet', st('Oracle.VirtualBox', '7.2.1'), ['stoettet', null]);
er('uden dato, slut', st('Oracle.VirtualBox', '5.0.1'), ['slut', null]);
for (const [id, v] of [['OpenJS.NodeJS', '99.0'], ['OpenJS.NodeJS', 'Unknown'], ['Microsoft.Office', '16.0.1'], ['Google.Chrome', '100.0'], ['ARP\\Machine\\X64\\Node.js', '23.1'], ['Fake.OpenJS.NodeJS', '23.1'], ['Microsoft.DotNet.Runtime.Preview', '12.0'], ['OpenJS.NodeJ…', '23.1']]) er('ved ikke: ' + id + ' ' + v, st(id, v), ['ukendt', null]);
er('Windows-valg', windowsValg(P).map((x) => x.navn), ['Windows 11 25H2, Home or Pro', 'Windows 10 22H2']);
er('Windows 10', windowsStand('10-22h2', P, '2026-12-28'), { kort: 'Windows 10 22H2', status: 'slut', dato: '2025-10-14', ekstra: true });
er('Windows 10 efter 2028', windowsStand('10-22h2', P, '2029-01-01').ekstra, false);
er('Windows ikke valgt', windowsStand('', P, '2026-12-28'), null);

// Mere end én
const d = (...l) => dobbelte(l).map((x) => [x.navn, x.detalje]);
er('to versioner, samme Id', d(r('Demo', 'D.Demo', '1.0'), r('Demo', 'D.Demo', '2.0')), [['Demo', '1.0 and 2.0']]);
er('to versioner i navnet', d(r('Demo Editor 7.2', 'ARP\\A', '7.2'), r('Demo Editor 8.0', 'ARP\\B', '8.0')), [['Demo Editor 7.2', '7.2 and 8.0']]);
er('32 og 64 bit', d(r('Demo (x64)', 'ARP\\A', '1.0'), r('Demo (x86)', 'ARP\\B', '1.0')), [['Demo (x64)', '32-bit and 64-bit']]);
er('samme version to steder', d(r('Demo', 'ARP\\A', '1.0'), r('Demo', 'D.Demo', '1.0')), []);
er('fælles pakker tæller ikke', d(r('Microsoft Visual C++ 2013 (x64)', 'Microsoft.VCRedist.2013.x64', '12.0'), r('Microsoft Visual C++ 2013 (x86)', 'Microsoft.VCRedist.2013.x86', '12.1')), []);
er('Store-pakker tæller ikke', d(r('Demo', 'MSIX\\A', '1.0'), r('Demo', 'MSIX\\B', '2.0')), []);
er('forskellige programmer', d(r('Demo Editor', 'ARP\\A', '1.0'), r('Demo Viewer', 'ARP\\B', '2.0')), []);
er('klippede navne sammenlignes ikke', d(r('Demo Ed…', 'ARP\\A', '1.0'), r('Demo Ed…', 'ARP\\B', '2.0')), []);
er('ukendt version', d(r('Demo', 'ARP\\A', 'Unknown'), r('Demo', 'ARP\\B', '2.0')), []);
er('kæde via Id og navn', dobbelte([r('A', 'D.A', '1.0'), r('B', 'D.B', '3.0'), r('A', 'D.B', '2.0')]).length, 1);
er('årstal i navnet beholdes', grundnavn(r('Demo 2019 Suite', 'x', '16.0')), 'demo 2019 suite');
er('lang version', grundnavn(r('Python 3.11.9 (64-bit)', 'x', '3.11.9150.0')), 'python');

// Hele passet
const e = laesListe(EKSEMPEL);
const pas = lavPcPas({ raekker: e.raekker, windows: EKSEMPEL_WINDOWS, produkter, idag: '2026-12-28' });
er('eksempel', [pas.programmer, pas.faelles, pas.kendt, pas.opdateringer.length, pas.udenKilde, pas.antalSlut, pas.dobbelte.length, pas.stoettet.length, pas.udenDato.length], [9, 2, 5, 3, 4, 1, 1, 1, 7]);
const p2 = lavPcPas({ raekker: VENTET, windows: '10-22h2', produkter: P, idag: '2026-12-28' });
er('ulæselig version tælles for sig', [p2.opdateringer.length, p2.ulaeseligVersion], [1, 1]);
er('Windows tæller med i støtte slut', p2.antalSlut, 1);

// Datafilen
er('alle produkter er med', Object.keys(produkter).sort(), [...new Set(PRODUKTER)].sort());
for (const [navn, l] of Object.entries(produkter)) er('datoer i ' + navn, l.length >= 3 && l.every((u) => u.navn && (u.slut === null || /^\d{4}-\d\d-\d\d$/.test(u.slut))));
er('eksemplets Windows findes', windowsValg(produkter).some((x) => x.id === EKSEMPEL_WINDOWS));

if (fejl.length) { console.error(`${fejl.length} FEJL (${ok} ok)\n` + fejl.join('\n')); process.exit(1); }
console.log(`alt OK (${ok} test)`);
