// Tjek af WebMCP-værktøjernes logik (src/lib/agent-vaerktoejer.mjs). Kør efter byg: node test-agent-vaerktoejer.mjs
import fs from 'node:fs';
import { egenSti, soeg, emner } from './src/lib/agent-vaerktoejer.mjs';
import { lavSoegning } from './src/lib/soeg.mjs';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };
const O = 'https://techfeedwatch.com';

t('egen artikel tilladt', egenSti('https://techfeedwatch.com/video/x/', O) === '/video/x/');
t('relativ sti tilladt', egenSti('/tag/ai-tech/', O) === '/tag/ai-tech/');
t('fremmed domæne afvist', egenSti('https://evil.example/video/x/', O) === null);
t('javascript: afvist', egenSti('javascript:alert(1)', O) === null);
t('protokol-relativ afvist', egenSti('//evil.example/video/x', O) === null);
t('intern fil afvist', egenSti('/godkend/', O) === null && egenSti('/api/x', O) === null);
t('tom adresse afvist', egenSti('', O) === null);

const harByg = fs.existsSync('dist/videos.json');
if (harByg) {
  const artikler = JSON.parse(fs.readFileSync('dist/videos.json', 'utf8'));
  const sider = JSON.parse(fs.readFileSync('dist/search-pages.json', 'utf8'));
  const ctx = { artikler, sider, soegning: lavSoegning(), origin: O };
  const r = soeg({ query: 'quantm computing', limit: 3 }, ctx);
  t('søgning med stavefejl finder artikler', r.articles.length === 3 && r.articles[0].url.startsWith(O + '/video/'));
  t('søgning uden ord giver en forklaring', typeof soeg({}, ctx).error === 'string');
  t('limit holdes inden for 1-20', soeg({ query: 'ai', limit: 999 }, ctx).articles.length <= 20);
  const e = emner(ctx);
  t('emner har adresse og antal', e.topics.length >= 10 && e.topics.every((x) => x.url.startsWith(O + '/tag/') && Number.isInteger(x.articles)));
} else console.log('(byg mangler: søge-test sprunget over)');
console.log(fejl ? `${fejl} FEJL af ${antal}` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
