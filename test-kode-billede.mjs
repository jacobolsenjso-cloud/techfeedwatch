// node test-kode-billede.mjs - farvelæggeren bag /tools/code-to-image (src/lib/kode-billede.mjs, 10/12-2026).
import { farvelaeg, gaetSprog, SPROG, TEMAER } from './src/lib/kode-billede.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const k = (kode, sprog) => farvelaeg(kode, sprog).map((l) => l.filter((x) => x.k).map((x) => `${x.k}:${x.t}`));

t('nøgleord, tekst og tal (JS)', k('const n = "hi" + 42;', 'javascript'), [['kw:const', 'str:"hi"', 'num:42']]);
t('nøgleord inde i et navn tæller ikke', k('constant = 1', 'javascript'), [['num:1']]);
t('escaped citationstegn', k(`x = "a\\"b"`, 'javascript'), [['str:"a\\"b"']]);
t('linjekommentar (JS)', k('a = 1 // note', 'javascript'), [['num:1', 'com:// note']]);
t('blokkommentar over to linjer', k('/* one\ntwo */ let', 'javascript'), [['com:/* one'], ['com:two */', 'kw:let']]);
t('skabelon-tekst over to linjer', k('const s = `a\nb`;', 'javascript'), [['kw:const', 'str:`a'], ['str:b`']]);
t('# er kommentar i Python', k('x = 1  # comment', 'python'), [['num:1', 'com:# comment']]);
t('# midt i et ord er ikke kommentar (bash)', k('echo a#b', 'bash'), [['kw:echo']]);
t('tal efter bogstav er ikke tal', k('h1 = x2', 'python'), [[]]);
t('HTML-tag og attributværdi', k('<div class="a">', 'html'), [['tag:<div', 'str:"a"']]);
t('JSON', k('{"a": true, "b": 1.5}', 'json'), [['str:"a"', 'kw:true', 'str:"b"', 'num:1.5']]);
t('tab bliver til mellemrum', farvelaeg('\tx', 'tekst')[0].map((x) => x.t).join(''), '  x');

t('gæt: JSON', gaetSprog('{"a": 1}'), 'json');
t('gæt: Python', gaetSprog('def f(x):\n    return x'), 'python');
t('gæt: JavaScript', gaetSprog('const a = () => 1;'), 'javascript');
t('gæt: HTML', gaetSprog('<p>Hi</p>'), 'html');
t('gæt: bash', gaetSprog('npm install\ngit push'), 'bash');
t('gæt: CSS', gaetSprog('.btn { color: red; }'), 'css');

t('alle temaer har alle farver', Object.values(TEMAER).every((x) => ['vindue', 'tekst', 'kw', 'str', 'com', 'num', 'tag', 'nr'].every((f) => /^#[0-9a-f]{6}$/i.test(x[f]))), true);
t('alle sprog har navn', Object.values(SPROG).every((x) => x.navn), true);

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
