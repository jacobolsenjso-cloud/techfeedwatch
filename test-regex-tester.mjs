// node test-regex-tester.mjs - logikken bag /tools/regex-tester (src/lib/regex-tester.mjs, 10/12-2026).
import { byg, findMatch, erstat, stykker, GRAENSER } from './src/lib/regex-tester.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };

// Bygning og fejl
t('gyldigt mønster', !!byg('a+', 'g').re, true);
t('ugyldigt mønster giver fejl', typeof byg('(a', '').fejl, 'string');
t('ukendt flag afvises', byg('a', 'gx').fejl.startsWith('Unknown flag: x'), true);
t('gentaget flag afvises', byg('a', 'gg').fejl, 'Each flag can only be used once.');

// Match
t('g: alle match', findMatch('\\d+', 'g', 'a1 b22 c333').match.map((m) => m.tekst), ['1', '22', '333']);
t('uden g: kun det første', findMatch('\\d+', '', 'a1 b22').antal, 1);
t('position', findMatch('b', 'g', 'abcb').match.map((m) => [m.index, m.slut]), [[1, 2], [3, 4]]);
t('grupper, også en der ikke matcher', findMatch('(a)(x)?(b)', '', 'ab').match[0].grupper, ['a', null, 'b']);
t('navngivne grupper', findMatch('(?<aar>\\d{4})-(?<md>\\d{2})', '', '2026-12').match[0].navngivne, { aar: '2026', md: '12' });
t('i-flag', findMatch('abc', 'gi', 'ABC abc').antal, 2);
t('tomme match låser ikke (a* på baa)', findMatch('a*', 'g', 'baa').match.map((m) => m.tekst), ['', 'aa', '']);
t('intet match', findMatch('z', 'g', 'abc').antal, 0);
t('ugyldigt mønster: ingen match', findMatch('[', 'g', 'abc').antal, 0);
const mange = findMatch('a', 'g', 'a'.repeat(GRAENSER.maksMatch + 5));
t('loft over antal match', [mange.antal, mange.afkortet], [GRAENSER.maksMatch, true]);

// Erstat
t('erstat med $1', erstat('(\\w+)@(\\w+)', 'g', 'jo@x og an@y', '$2:$1').resultat, 'x:jo og y:an');
t('erstat med navngiven gruppe', erstat('(?<n>\\d)', 'g', 'a1b2', '[$<n>]').resultat, 'a[1]b[2]');

// Markering
t('stykker', stykker('a1b22', findMatch('\\d+', 'g', 'a1b22').match), [{ tekst: 'a', nr: 0 }, { tekst: '1', nr: 1 }, { tekst: 'b', nr: 0 }, { tekst: '22', nr: 2 }]);
t('tomme match markeres ikke', stykker('ab', findMatch('\\b', 'g', 'ab').match), [{ tekst: 'ab', nr: 0 }]);

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
