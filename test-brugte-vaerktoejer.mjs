// Test af "Pick up where you left off". Kør: node test-brugte-vaerktoejer.mjs
import { hentBrug, hentBrugte, gemBrugt, glemBrugte, brugtTekst } from './src/lib/brugte-vaerktoejer.mjs';
let fejl = 0, antal = 0;
const t = (navn, fik, ville) => { antal++; const a = JSON.stringify(fik), b = JSON.stringify(ville); if (a !== b) { fejl++; console.log('FEJL', navn, '\n  fik  ', a, '\n  ville', b); } };
const lager = new Map();
globalThis.localStorage = { getItem: (k) => (lager.has(k) ? lager.get(k) : null), setItem: (k, v) => lager.set(k, String(v)), removeItem: (k) => lager.delete(k) };
t('tomt', hentBrugte(), []);
gemBrugt('a', 100); gemBrugt('b', 200); gemBrugt('a', 300);
t('nyeste først og talt', hentBrug(), [{ s: 'a', t: 300, n: 2 }, { s: 'b', t: 200, n: 1 }]);
lager.set('tfw_tools', '["word-counter","json-formatter"]');
t('den gamle udgave læses', hentBrug(), [{ s: 'word-counter', t: 0, n: 1 }, { s: 'json-formatter', t: 0, n: 1 }]);
gemBrugt('json-formatter', 500);
t('gammel og ny blandet', hentBrug(), [{ s: 'json-formatter', t: 500, n: 2 }, { s: 'word-counter', t: 0, n: 1 }]);
for (const [navn, v] of [['ødelagt', '{['], ['tal', '5'], ['null', 'null'], ['objekt', '{"a":1}']]) { lager.set('tfw_tools', v); t(navn, hentBrugte(), []); }
lager.set('tfw_tools', JSON.stringify([null, 3, { s: '<img src=x>' }, { s: '../x' }, { s: 'ok', t: 'x', n: -4 }, 'ok', { s: 'to', t: 5, n: 3 }]));
t('snavs sorteres fra', hentBrug(), [{ s: 'ok', t: 0, n: 1 }, { s: 'to', t: 5, n: 3 }]);
glemBrugte(); t('glemt', hentBrugte(), []);
for (let i = 0; i < 200; i++) gemBrugt('v' + i, i + 1);
t('loft', [hentBrugte().length, hentBrugte()[0]], [150, 'v199']);
globalThis.localStorage = { getItem() { throw new Error('spærret'); }, setItem() { throw new Error('spærret'); }, removeItem() { throw new Error('spærret'); } };
gemBrugt('a'); glemBrugte(); t('spærret lager', hentBrugte(), []);
const nu = new Date(2026, 11, 29, 15, 0).getTime(), M = 6e4, H = 36e5, D = 864e5;
t('tid', [0, nu, nu - 90e3, nu - 5 * M, nu - H, nu - 5 * H, nu - 20 * H, nu - D, nu - 3 * D, nu - 15 * D, nu - 90 * D, nu + D].map((x) => brugtTekst(x, nu)),
  ['Used before', 'Used just now', 'Used just now', 'Used 5 minutes ago', 'Used 1 hour ago', 'Used 5 hours ago', 'Used yesterday', 'Used yesterday', 'Used 3 days ago', 'Used 2 weeks ago', 'Used 3 months ago', 'Used before']);
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`); process.exit(fejl ? 1 : 0);
