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
t('bool skal være true/false', ids(skill('description: y\nuser-invocable: yes')), ['bool']);
t('frontmatter ikke på linje 1', ids(tjek('\n---\ndescription: y\n---\nbody', 'skill')), ['fm-start']);
t('frontmatter uden afslutning', ids(tjek('---\ndescription: y\nbody', 'skill')), ['fm-slut']);
t('flerlinjet description læses', laesFrontmatter('---\ndescription: >\n  first\n  second\n---\n').felter[0].tekst, 'first\nsecond');
t('501 linjer = advarsel', har(skill('description: y', Array(500).fill('x').join('\n')), 'laengde', 'warn'), true);

// MEMORY.md
t('MEMORY: 250 linjer -> 200 indlæses', tjekMemoryMd(Array(250).fill('- x').join('\n')).indlaest, 200);
t('MEMORY: 25 KB-grænsen rammer før 200 linjer', tjekMemoryMd(Array(100).fill('y'.repeat(499)).join('\n')).indlaest, 51);
t('MEMORY: kort fil indlæses helt', ids(tjekMemoryMd('- [A](a.md)\n- [B](b.md)')), []);

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
