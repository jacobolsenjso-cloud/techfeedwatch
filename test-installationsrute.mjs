// Kør: node test-installationsrute.mjs. Tester src/lib/installationsrute.mjs uden net.
import { KODER, KILDER, STOP, OPSKRIFTER, EKSEMPLER, normaliser, findKoder, laesBesked, fraStop, supportNote } from './src/lib/installationsrute.mjs';
let ok = 0; const fejl = [];
const er = (navn, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else fejl.push(`${navn}: fik ${JSON.stringify(a)}, ventede ${JSON.stringify(b)}`); };
const koder = (t) => findKoder(t).map((k) => k.kode);

// Data hænger sammen
for (const k of KODER.values()) {
  er(`${k.kode} opskrift`, !!OPSKRIFTER[k.opskrift], true);
  er(`${k.kode} kilde`, !!KILDER[k.kilde], true);
  er(`${k.kode} stop`, k.stop === null || !!STOP[k.stop], true);
  er(`${k.kode} form`, /^(\d{1,4}|0x[0-9A-F]{8})$/.test(k.kode), true);
  er(`${k.kode} findes selv`, laesBesked(`Error ${k.kode}`).aarsag?.kode, k.kode);
}
for (const [n, trin] of Object.entries(OPSKRIFTER)) {
  er(`${n} har trin`, trin.length > 0 && trin.every((t) => t.t && t.d), true);
  er(`${n} bruges`, STOP.some((s) => s.opskrift === n) || [...KODER.values()].some((k) => k.opskrift === n), true);
  // Sikkerhedsreglen fra planen
  er(`${n} er ufarlig`, /regedit|registry|SoftwareDistribution|catroot|(?:disable|turn off|pause).{0,30}(?:antivirus|firewall|protection|security)|ignore-security-hash/i.test(JSON.stringify(trin)), false);
}
er('seks stop', STOP.length, 6);

// Samme fejl på flere måder
for (const s of ['0x80070643', '0X80070643', '80070643', '-2147023293', '2147944003', '1603']) er(`1603 som ${s}`, normaliser(s), '1603');
er('winget som minustal', normaliser('-1978334971'), '0x8A150105');
er('adgang', normaliser('0x80070005'), '5');
er('disk', normaliser('0x80070070'), '112');
er('egen 0x8007-kode', normaliser('0x80070422'), '0x80070422');
er('ukendt', normaliser('0x80071234'), '0x80071234');

// Hvad der tæller som kode
er('kun tal', koder(' 1603 '), ['1603']);
er('fejl på dansk', koder('Fejl 1714. Den gamle version'), ['1714']);
er('fejlkode på dansk', koder('Fejlkode: 1618'), ['1618']);
er('exit code', koder('Installer failed with exit code: 1603'), ['1603']);
er('parentes', koder('failed with error (1603)'), ['1603']);
er('internal error', koder('Internal Error 1722.'), ['1722']);
er('error status', koder('Installation success or error status: 1603.'), ['1603']);
er('årstal', koder('Installed in 2026, version 1603.2, build 1714'), []);
er('version efter error', koder('Error 1603.2'), []);
er('dato uden 0x', koder('80123456 items'), []);
er('kode 0', koder('Error 0. Done. exit code: 0'), []);
er('GUID', koder('{80070643-1234-4321-8A15-010500000000}'), []);
er('dubletter', koder('Error 1603. Error 1603. 0x80070643'), ['1603']);
er('terror er ikke error', koder('terror 1603'), []);

// Årsagen
const a = laesBesked(EKSEMPLER[0][1]);
er('kæde', a.koder.map((k) => k.kode), ['1603', '1714', '1612']);
er('årsag', [a.aarsag.kode, a.stop], ['1612', 3]);
er('1603 til sidst skygger ikke', laesBesked('Error 1714. MainEngineThread is returning 1603. exit code 1603').aarsag.kode, '1714');
er('kun 1603', [laesBesked('1603').stop, laesBesked('1603').aarsag.generel], [null, true]);
er('eksempel 2', laesBesked(EKSEMPLER[1][1]).stop, 2);
er('eksempel 3', laesBesked(EKSEMPLER[2][1]).stop, 0);
er('1603 i Windows Update', laesBesked('Windows Update KB5012345 failed 0x80070643').trin === OPSKRIFTER.opdatering, true);
er('1603 uden Windows Update', laesBesked('Example App failed 0x80070643').trin === OPSKRIFTER.generel, true);
// Fremskridt er ikke fejl, og Windows' egen log og positive tital skal kendes (29/12-2026)
for (const s of ['Installing update. Status: 32%', 'Status: 32 %', 'Status 5 percent', 'status: 5 of 10 files copied', 'Status: 5 out of 10', 'Download result: 5 files', 'Status: 32 MB']) er('fremskridt: ' + s, koder(s), []);
er('fremskridt og fejl', koder('Status: 32%\nError 1618'), ['1618']);
er('ægte fejl efter ord', [koder('System error 32'), koder('Error 5: Access is denied'), koder('error 32 file in use'), koder('status 1603, 5 of 10')], [['32'], ['5'], ['32'], ['1603']]);
er('MainEngineThread', koder('=== MainEngineThread is returning 1603'), ['1603']);
er('positivt tital', [koder('Setup error code 2147944003'), koder('2147944003'), koder('failed (2147944003)')], [['1603'], ['1603'], ['1603']]);
er('ukendt tital efter ord', laesBesked('Installer failed with exit code: 3221225781').ukendte, ['3221225781']);
er('andre lange tal', koder('Order 2147944099, call 4512345678, error 1735468800, time 1735468800'), []);
for (const s of ['Status: 5 filer', 'Status: 5 Dateien', 'Status: 5 fichiers', 'Status: 5 sur 10', 'Status: 32 pour cent', 'Status: 5 / 10', 'Status: 12 ms', 'Status: 1 update', 'Status: 5 s']) er('fremskridt: ' + s, koder(s), []);
er('to koder med skråstreg', koder('Error 1612/1603'), ['1612']);
er('telefonnummer efter fejlord', koder('Error: 3125551234. Status: 3000000000. Fejl 2155551234'), []);
er('kode før dato og skråstreg', [koder('Installation failed with status 1603 on 2024-05-01'), koder('The installer returned status 1603 on 12/05/2024'), koder('Error status 1618/1603')].map((x) => x[0]), ['1603', '1603', '1618']);
er('System Error 5', laesBesked('Error 1310. Error writing to file. System error 5.').aarsag.kode, '5');
const lang = laesBesked('Error 1714. ' + ['1303', '1304', '1305', '1306', '1307'].map((k) => `Error ${k}.`).join(' ') + ' Error 1603.');
er('lang log', [lang.koder.length <= 4, lang.koder.includes(lang.aarsag)], [true, true]);

// Uden kode
er('tom', laesBesked('  ').status, 'tom');
er('ingen', laesBesked('it does not work').status, 'ingen');
er('ukendt', laesBesked('Error 0x81234567'), { status: 'ukendt', ukendte: ['0x81234567'] });
er('sætning', [laesBesked('There is not enough disk space').aarsag.kode, laesBesked('There is not enough disk space').fraTekst], ['112', true]);
er('sætning plus 1603', laesBesked('Another installation is in progress. exit code 1603').aarsag.kode, '1618');
er('null', laesBesked(null).status, 'tom');
STOP.forEach((s, i) => er(`tryk på ${s.navn}`, [fraStop(i).stop, fraStop(i).trin.length > 0], [i, true]));

// Beskeden til support må ikke røbe noget fra teksten
const p = laesBesked('C:\\Users\\hemmelig\\AppData\\Temp\\x.msi Error 1714. System Error 1612');
const note = supportNote(p, 2);
er('note uden brugernavn', /hemmelig|Users|x\.msi/.test(note), false);
er('note har koder', note.includes('Codes: 1714, 1612'), true);
er('note har to trin', (note.match(/^- /gm) || []).length, 2);
er('note uden forsøg', supportNote(p, 0).includes('nothing yet'), true);

// Store tekster må ikke hænge
const start = performance.now(); laesBesked('Error '.repeat(60000)); laesBesked('older version '.repeat(20000));
er('hurtig', performance.now() - start < 2000, true);

console.log(`${ok} ok, ${fejl.length} fejl, ${KODER.size} koder`);
if (fejl.length) { console.error(fejl.join('\n')); process.exit(1); }
