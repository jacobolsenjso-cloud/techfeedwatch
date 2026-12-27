// node test-relaterede.mjs - valg af forslag på artikelsiden (src/lib/relaterede.mjs, 27/12-2026).
import { rangér, tag, emneVaegt } from './src/lib/relaterede.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const a = (slug, titel, ...tags) => ({ slug, titel, tags });
const arkiv = [
  a('seo', 'How SEO works', 'SEO', 'AI & Tech'), a('video', 'Video editing basics', 'AI Video', 'AI & Tech'),
  a('chip', 'New chips', 'Hardware', 'AI & Tech'), a('bank', 'Banks', 'Fintech', 'AI & Tech'),
  a('robot', 'Robots at work', 'Robotics', 'Automation'), a('flow', 'Workflow tools', 'Automation', 'Coding'),
  a('profit', 'AI automation for profit', 'Automation', 'Business'), a('guld', 'Gold prices', 'Investing'),
];
const mig = a('mig', 'AI automation explained', 'Automation', 'AI & Tech');
const slugs = (l) => l.map((x) => x.slug);
const r = slugs(rangér(mig, arkiv));
t('samme hovedemne først, fælles ord i titlen afgør', r.slice(0, 2), ['profit', 'flow']);
t('sjældent fælles emne slår det brede', r[2], 'robot');
t('uden fælles emne kommer sidst', [r.at(-1), rangér(mig, arkiv).at(-1).antal], ['guld', 0]);
t('artiklen foreslår ikke sig selv', slugs(rangér(arkiv[0], arkiv)).includes('seo'), false);
t('samme resultat hver gang, uanset rækkefølge', slugs(rangér(mig, [...arkiv].reverse())), r);
const w = emneVaegt(arkiv);
t('bredt emne vejer mindre', w('AI & Tech') < w('Automation'), true);
const brugt = new Set(['profit']);
t('viste artikler springes over', slugs(tag(rangér(mig, arkiv), 2, brugt)), ['flow', 'robot']);
t('næste liste gentager intet', slugs(tag(rangér(mig, arkiv), 9, brugt)).some((s) => ['profit', 'flow', 'robot'].includes(s)), false);
t('uden emner: ingen har fælles emne, ingen fejl', rangér(a('x', ''), arkiv).every((k) => k.antal === 0), true);
t('tomt arkiv', rangér(mig, []), []);
console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests bestået'); process.exit(fejl ? 1 : 0);
