// node test-css-formater.mjs - logikken bag /tools/css-formatter (src/lib/css-formater.mjs, 11/12-2026).
import { formaterCss, minificerCss, taelCss, delSelektorer } from './src/lib/css-formater.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const f = (s, i) => formaterCss(s, i).resultat;
const m = (s) => minificerCss(s).resultat;
const fejlAf = (s) => { const x = formaterCss(s).fejl; return x && [x.besked, x.linje, x.kol]; };

// Formatering
t('simpel regel', f('a{color:red;margin:0}'), 'a {\n  color: red;\n  margin: 0;\n}\n');
t('tom linje mellem regler', f('a{x:1}b{y:2}'), 'a {\n  x: 1;\n}\n\nb {\n  y: 2;\n}\n');
t('selektorliste på hver sin linje', f('a,b>c{x:1}'), 'a,\nb>c {\n  x: 1;\n}\n');
t(':is(a,b) deles ikke', delSelektorer(':is(a, b), [title="x,y"]'), [':is(a, b)', '[title="x,y"]']);
t('@media indrykkes', f('@media (min-width:600px){a{x:1}}', '    '), '@media (min-width:600px) {\n    a {\n        x: 1;\n    }\n}\n');
t('@import står alene', f('@import url("a.css");a{x:1}'), '@import url("a.css");\na {\n  x: 1;\n}\n');
t('url uden citat med // og ;', f('a{background:url(http://x.dk/a;b.png)}'), 'a {\n  background: url(http://x.dk/a;b.png);\n}\n');
t('streng med { og ; røres ikke', f('a::after{content:"{ ; }"}'), 'a::after {\n  content: "{ ; }";\n}\n');
t('kommentar på egen linje', f('/* top */a{/* inde */x:1}'), '/* top */\na {\n  /* inde */\n  x: 1;\n}\n');
t('nesting', f('.a{color:red;&:hover{color:blue}}'), '.a {\n  color: red;\n  &:hover {\n    color: blue;\n  }\n}\n');
t('mellemrum samles', f('a   b  {  x :   1   2 ; }'), 'a b {\n  x: 1 2;\n}\n');

// Minificering
t('minify', m('a , b > c {\n  color : red ;\n  margin: 0 auto ;\n}\n'), 'a,b>c{color:red;margin:0 auto}');
t('minify fjerner kommentarer, men ikke /*!', m('/*! licens */ /* x */ a{x:1}'), '/*! licens */a{x:1}');
t('minify: !important og kommaer', m('a{font-family: A, B !important}'), 'a{font-family:A,B!important}');
t('minify: calc beholder mellemrum om +', m('a{width:calc(100% + 2px)}'), 'a{width:calc(100% + 2px)}');
t('minify: mellemrum før :hover bevares', m('a :hover{x:1}'), 'a :hover{x:1}');
t('minify: streng i selektor røres ikke', m('[title="a , b"]{x:1}'), '[title="a , b"]{x:1}');
t('tæller regler og erklæringer', taelCss('a{x:1;y:2}@media print{b{z:3}}'), { regler: 2, erklaeringer: 3 });

// Fejl
t('manglende }', fejlAf('a{x:1}\nb{y:2'), ['This { is never closed with }.', 2, 2]);
t('ekstra }', fejlAf('a{x:1}}'), ['This } has no matching {.', 1, 7]);
t('åben kommentar', fejlAf('a{x:1}\n/* hej'), ['This comment is never closed with */.', 2, 1]);
t('åben streng', fejlAf('a{content:"x\n}'), ['This string is never closed.', 1, 11]);
t('tekst uden for regel', fejlAf('a{x:1}\ncolor:red'), ['"color:red" is not inside a rule. Is a { missing?', 2, 1]);
t('tomt input', fejlAf('  '), ['Paste some CSS first.', 1, 1]);

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests OK');
process.exit(fejl ? 1 : 0);
