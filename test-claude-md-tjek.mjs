// node test-claude-md-tjek.mjs - reglerne bag /tools/claude-md-checker (src/lib/claude-md-tjek.mjs, 10/12-2026).
import { tjek, findImports, laesFrontmatter, tjekMemoryMd } from './src/lib/claude-md-tjek.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const ids = (r) => r.resultater.filter((x) => x.niveau !== 'ok' && x.niveau !== 'info').map((x) => x.id);
const har = (r, id, niveau) => r.resultater.some((x) => x.id === id && (!niveau || x.niveau === niveau));

// Imports
t('imports: sti, ~, escaped mellemrum, README', findImports('See @README and @docs/a.md\n- @~/.claude/x.md\n@My\\ Docs/b.md.').map((x) => x.sti), ['README', 'docs/a.md', '~/.claude/x.md', 'My Docs/b.md']);
t('imports: e-mail og kode tæller ikke', findImports('mail me@x.com\n`@not/this.md`\n```\n@nor/this.md\n```').length, 0);
t('imports: citeret sti bliver ikke importeret', findImports('@"My Docs/a.md"')[0].citeret, true);

// CLAUDE.md
const kort = tjek('# Rules\n- Use pnpm\n@INDEX.md\n');
t('kort CLAUDE.md: ingen advarsler', ids(kort), []);
t('auto vælger claude uden frontmatter', kort.type, 'claude');
t('201 linjer = advarsel', har(tjek(Array(201).fill('- x').join('\n')), 'laengde', 'warn'), true);
t('200 linjer = ok', har(tjek(Array(200).fill('- x').join('\n')), 'laengde', 'ok'), true);
t('hemmelighed fanges', ids(tjek('# R\nANTHROPIC_API_KEY=sk-ant-abc123def456ghi789')), ['hemmelig']);
t('dublet fanges', ids(tjek('# R\n- Always run the tests first\n- Something else entirely here\n- Always run the tests first')), ['dubletter']);
t('HTML-kommentar er info', har(tjek('<!-- note for humans -->\n# R'), 'kommentarer', 'info'), true);
t('mange linjer uden overskrift = advarsel', ids(tjek(Array(25).fill(0).map((_, i) => `- rule number ${i}`).join('\n'))), ['overskrifter']);

// SKILL.md
const skill = (fm, krop = 'Do the thing.') => tjek(`---\n${fm}\n---\n${krop}`);
t('gyldig skill: ingen advarsler', ids(skill('name: brain-check\ndescription: Scan notes.\ndisable-model-invocation: true')), []);
t('ukendt felt + forslag', skill('name: x\ndescription: y\ndisable_model_invocation: true').resultater.find((x) => x.id === 'ukendt-felt').tekst.includes('Did you mean "disable-model-invocation"'), true);
t('tools -> allowed-tools', skill('description: y\ntools: Read, Grep').resultater.find((x) => x.id === 'ukendt-felt').tekst.includes('Did you mean "allowed-tools"'), true);
t('mangler description', ids(skill('name: x')), ['beskrivelse']);
t('description + when_to_use over 1536', ids(skill(`description: ${'a'.repeat(1000)}\nwhen_to_use: ${'b'.repeat(600)}`)), ['beskrivelse-lang']);
t('navn med < afvises', ids(skill('name: a<b\ndescription: y')), ['navn']);
t('navn med to mellemrum afvises', ids(skill('name: a  b\ndescription: y')), ['navn']);
t('bool skal være true/false', ids(skill('description: y\nuser-invocable: perhaps')), ['bool']);
t('frontmatter ikke på linje 1', ids(tjek('\n---\ndescription: y\n---\nbody', 'skill')), ['fm-start']);
t('frontmatter uden afslutning', ids(tjek('---\ndescription: y\nbody', 'skill')), ['fm-slut']);
t('flerlinjet description læses', laesFrontmatter('---\ndescription: >\n  first\n  second\n---\n').felter[0].tekst, 'first\nsecond');
t('501 linjer = advarsel', har(skill('description: y', Array(500).fill('x').join('\n')), 'laengde', 'warn'), true);

// MEMORY.md
t('MEMORY: 250 linjer -> 200 indlæses', tjekMemoryMd(Array(250).fill('- x').join('\n')).indlaest, 200);
t('MEMORY: 25 KB-grænsen rammer før 200 linjer', tjekMemoryMd(Array(100).fill('y'.repeat(499)).join('\n')).indlaest, 51);
t('MEMORY: kort fil indlæses helt', ids(tjekMemoryMd('- [A](a.md)\n- [B](b.md)')), []);

// 14/12-2026: fejl fundet, da tjekkeren blev afprøvet med svære filer og docs læst igen.
const find = (r, id) => r.resultater.find((x) => x.id === id);
const linjer200 = Array.from({ length: 200 }, (_, i) => `- rule number ${i}`).join('\n');
t('afsluttende linjeskift tæller ikke som linje', tjek(`# R\n${linjer200.split('\n').slice(1).join('\n')}\n`).linjer, 200);
t('200 linjer + linjeskift = ok', har(tjek(linjer200 + '\n'), 'laengde', 'ok'), true);
t('MEMORY: 200 linjer + linjeskift indlæses helt', ids(tjekMemoryMd(linjer200 + '\n')), []);
t('bool: yes/no/on/off/1/0 er tilladt', ['yes', 'No', 'ON', 'off', '1', '0', 'True', 'true # note'].flatMap((v) => ids(skill(`description: y\nuser-invocable: ${v}`))), []);
t('bool: alt andet er stadig en advarsel', ids(skill('description: y\nbackground: maybe')), ['bool']);
const pakker = tjek('# R\nUse @types/node and ask @jacob. See @README and @docs/a.md\n');
t('pakkenavne og handles står for sig selv', find(pakker, 'import-uvis').tekst.includes('@types/node (line 2), @jacob (line 2)'), true);
t('rigtige filer står stadig som imports', find(pakker, 'imports').tekst.includes('2 import(s): @README (line 2), @docs/a.md (line 2)'), true);
t('4 backticks lukkes ikke af 3', findImports('````md\n```\n@docs/b.md\n```\n````\n').length, 0);
t('kodespan over to linjer', findImports('`start\n@docs/a.md end`\n').length, 0);
t('løs backtick i ét punkt skjuler ikke næste punkt', findImports('- a ` b\n- @docs/a.md ` c\n').length, 1);
t('```kode``` på én linje åbner ikke en blok', findImports('```x```\n@docs/a.md\n').length, 1);
t('kommentar i kodeblok tælles ikke', har(tjek('# R\n```html\n<!-- keep -->\n```\n'), 'kommentarer'), false);
const skjult = tjek('# R\n<!-- @docs/hidden.md -->\n');
t('import i HTML-kommentar: siger ikke, at den indlæses', [har(skjult, 'imports'), har(skjult, 'import-kommentar', 'info')], [false, true]);
t('tabelstreger er ikke dubletter', ids(tjek('# R\n| a | b |\n| --- | --- | --- |\n| c | d |\n| --- | --- | --- |\n')), []);
t('mange dubletter giver en kort liste', find(tjek('# R\n' + '- the same instruction again\n'.repeat(40)), 'dubletter').tekst.length < 260, true);
t('40.000 tegn = advarsel', har(tjek('# R\n' + ('x'.repeat(499) + '\n').repeat(81)), 'tegn', 'warn'), true);
t('39.000 tegn = ingen advarsel', har(tjek('# R\n' + 'x'.repeat(39000)), 'tegn'), false);
t('over 4 MiB: intet grønt linjetal', har(tjek('# R\n' + 'x'.repeat(4.1 * 1024 * 1024)), 'laengde'), false);
t('pladsholdere er ikke hemmeligheder', ids(tjek('# R\nAPI_KEY=your-key-here\npassword: changeme\nexport TOKEN=${GITHUB_TOKEN}\n')), []);
t('en rigtig adgangskode fanges stadig', ids(tjek('# R\npassword: hunter2222\n')), ['hemmelig']);
t('afvist navn: skillen indlæses stadig', find(skill('name: a<b\ndescription: y'), 'navn').tekst.includes('still loads'), true);
// Facit fra "claude plugin validate" 2.1.332 (14/12-2026): samme frontmatter, samme dom.
const yaml = (fm) => har(skill(fm), 'fm-yaml', 'error');
for (const [navn, fm] of Object.entries({ 'åbent citationstegn': 'name: a\ndescription: "Use when user asks', 'tekst efter citat': 'name: a\ndescription: "Use" when the user asks', 'apostrof i enkelt-citat': "description: 'it's fine'", 'mangler kolon': 'name: a\ndescription d', 'fortsat uden indryk': 'name: a\ndescription: first line\nsecond line here', 'felt rykket ind': 'name: a\n  description: d', 'felt rykket ind med tab': 'description: d\n\tname: x' })) t(`YAML afvises: ${navn}`, yaml(fm), true);
for (const [navn, fm] of Object.entries({ 'kolon i tekst': 'name: a\ndescription: Use when: user asks: yes', 'åben liste': 'description: [draft Use this', 'snabel-a': 'description: @file reader', 'stjerne': 'description: *.ts files', 'kort med indryk': 'description: d\nmetadata:\n  b: c', 'to underfelter': 'description: d\nmetadata:\n  author: x\n  version: "1.0"\nhooks:\n  PreToolUse:\n    - matcher: a\n      hooks: b', 'liste uden indryk': 'description: d\nallowed-tools:\n- Read\n- Grep', 'blok': 'description: >\n  Use when: x\n  more', 'citat over to linjer': 'description: "one\n  two"', 'kommentar': '# note\ndescription: "y" # why', 'fortsat med indryk': 'description: one\n  two three', 'escaped citat': 'description: "a \\" b"' })) t(`YAML godkendes: ${navn}`, yaml(fm), false);
t('YAML-fejl: ingen andre domme om felterne', ids(skill('nam: a\ndescription: "Use when user asks')), ['fm-yaml']);
t('rules-fil genkendes', [har(tjek('---\npaths:\n  - "src/**/*.ts"\n---\n# Rules\n- a'), 'regelfil', 'info'), ids(tjek('---\npaths:\n  - "src/**/*.ts"\n---\n# Rules\n- a'))], [true, []]);
t('vandret streg øverst er ikke frontmatter', tjek('---\n# Title\ntext\n').type, 'claude');

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
