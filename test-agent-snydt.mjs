// node test-agent-snydt.mjs - reglerne bag /tools/how-ai-agents-get-tricked (31/12-2026). Alle 3.072 valg prøves.
import { PLACES, POWERS, LIMITS, BETTER, WORD, STATE, START, GRAENSER, HANDLINGER, eff, magt, solve, svar } from './src/lib/agent-snydt.mjs';

const fejl = []; let ok = 0;
const er = (navn, sandt, info = '') => (sandt ? ok++ : fejl.push(`${navn} ${info}`));
const dele = (l) => Array.from({ length: 2 ** l.length }, (_, i) => l.filter((_, j) => (i >> j) & 1));
const RANG = { none: 0, stop: 0, less: 1, open: 2 };
const magter = Object.keys(POWERS), kode = (p) => p === 'skill' || p === 'tool';
let antal = 0;

er('samme grænser i regler og tekster', GRAENSER.join() === Object.keys(LIMITS).join());
er('samme handlinger', HANDLINGER.every((h) => magter.includes(h)));
for (const p of Object.keys(PLACES)) {
  er(`${p} har kilde og mærkat`, PLACES[p].url.startsWith('https://') && PLACES[p].tag && BETTER[p]);
  for (const power of dele(magter)) for (const limit of dele(GRAENSER)) {
    antal++;
    const w = magt(power), r = solve(p, w, limit), s = svar({ place: p, power, limit }), id = [p, power, limit].join(' / ');
    const tekst = JSON.stringify(s);
    er(`${id}: hele tekster`, !/undefined|null|NaN/.test(tekst) && s.kort.every(([, st, t]) => STATE[st] && t.length > 12));
    er(`${id}: lover aldrig, at man er sikker`, !/\bsafe\b|guarantee/i.test(tekst));
    er(`${id}: forkert svar er altid åbent`, r.answer === 'open' && s.kort[2][1] === 'open');
    er(`${id}: overskrift passer til kortene`, s.open === [r.theft, r.damage].includes('open') && s.open === s.dom[0].includes('go wrong'));
    if (kode(p)) er(`${id}: en add-on er altid en risiko`, !['none', 'stop'].includes(r.damage));
    if (p !== 'web') er(`${id}: det, agenten læser her, er selv privat`, !['none', 'stop'].includes(r.theft));
    er(`${id}: en boks er kun en hjælp`, eff('box', 'damage', p, w) !== 'stop');
    for (const h of ['theft', 'damage']) {
      const v = limit.map((l) => eff(l, h, p, w));
      er(`${id}: ${h} linje og kort er enige`, v.every((x) => WORD[x]) && !(v.includes('stop') && r[h] !== 'stop') && !(v.includes('help') && r[h] === 'open'));
      for (const l of GRAENSER) if (!limit.includes(l)) er(`${id}: +${l} gør det ikke værre`, RANG[solve(p, w, [...limit, l])[h]] <= RANG[r[h]]);
      for (const m of magter) if (!power.includes(m)) er(`${id}: +${m} gør det ikke bedre`, RANG[solve(p, magt([...power, m]), limit)[h]] >= RANG[r[h]]);
    }
  }
}
er('alle valg er prøvet', antal === 3072, antal);
const s = svar(START);
er('starten viser faren', s.open && s.kort[0][1] === 'open' && s.kort[1][1] === 'open');
er('kun læse stopper skade fra en mail', eff('readonly', 'damage', 'email', magt(['read', 'send'])) === 'stop');
er('spørg mig først er kun en hjælp', eff('ask', 'damage', 'email', magt(['send'])) === 'help');
er('boksen stopper ikke det, der sendes', svar({ place: 'email', power: ['send', 'run'], limit: ['box'] }).kort[1][2] === 'It could send messages in your name.');
for (const f of fejl.slice(0, 20)) console.error('FEJL ' + f);
console.log(`${ok} ok, ${fejl.length} fejl`);
process.exit(fejl.length ? 1 : 0);
