// node test-trends.mjs - bevægelse, status og kurve på /trends (src/lib/trends.mjs, 10/12-2026).
import { movement, sparkPoints, termsIn } from './src/lib/trends.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };

const h = { snapshots: {
  '2026-11': { total: 400, counts: { Google: 124, Claude: 20, Solana: 30, Cursor: 0, Grok: 2 } },
  '2026-12': { total: 200, counts: { Google: 62, Claude: 20, Solana: 5, Cursor: 6, Grok: 3 } },
} };
const m = movement(h);
t('samme andel trods halvt arkiv = steady', [m.get('Google').status, m.get('Google').pp], ['steady', 0]);
t('andel fra 5 % til 10 % = rising', [m.get('Claude').status, m.get('Claude').pp], ['rising', 5]);
t('andel fra 7,5 % til 2,5 % = falling', m.get('Solana').status, 'falling');
t('ikke nævnt før, nu 6 artikler = new', m.get('Cursor').status, 'new');
t('små tal flytter ikke status', m.get('Grok').status, 'steady');
t('serien har andel og antal', m.get('Claude').serie, [{ maaned: '2026-11', andel: 5, count: 20 }, { maaned: '2026-12', andel: 10, count: 20 }]);
t('én måling = ingen status', movement({ snapshots: { '2026-12': h.snapshots['2026-12'] } }).get('Google').status, null);
t('kurve: to punkter fra venstre til højre', sparkPoints([{ andel: 0 }, { andel: 10 }], 72, 20), '0,19 72,1');
t('kurve: under to punkter = ingen', sparkPoints([{ andel: 3 }]), null);
t('termsIn følger tally-reglen (links tæller ikke)', termsIn({ title: 'Claude and Solana', body: 'See [what Google does](/video/x)' }), ['Claude', 'Solana']);
console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
