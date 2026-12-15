// Tjek af den fælles søgeregel (src/lib/soeg.mjs). Kør: node test-soeg.mjs
import { lavSoegning, soegKilde } from './src/lib/soeg.mjs';

let fejl = 0, antal = 0;
const t = (navn, ok) => { antal++; if (!ok) fejl++; console.log((ok ? 'OK   ' : 'FEJL ') + navn); };

const tekster = [
  'What Is Python Used for in Finance, Trading, Risk? learn how Python powers Wall Street data analysis',
  'Entanglement in Quantum Computing Links Qubits quantum computers explained',
  'VR Headsets: Is Virtual Reality Bad for Your Eyes?',
  'Hreflang Tags Generator tool',
  'How to stay lean with a clean desk',
  'Bitcoin and crypto DCA calculator',
];
for (const s of [lavSoegning(), (0, eval)(soegKilde)]) {
  const navn = s.matcher ? '' : '?';
  const find = (q) => { const m = s.matcher(q, tekster); return tekster.filter((x) => m(x)); };
  t(navn + 'fyldord springes over: "how to learn python" finder Python', find('how to learn python').length === 1 && find('how to learn python')[0].startsWith('What Is Python'));
  t('stavefejl: "quantm computing" finder Quantum', find('quantm computing').length === 1);
  t('to stavefejl i langt ord: "entanglment" finder', find('entanglment').length === 1);
  t('ordret ord giver ikke støj: "lean" finder kun "lean"', find('lean').length === 1);
  t('kort ord uden stavefejl-hjælp: "vr" finder VR', find('vr').length === 1);
  t('ord i vilkårlig rækkefølge: "generator hreflang"', find('generator hreflang').length === 1);
  t('kun fyldord: "how to" søger stadig', s.ord('how to').join() === 'how,to');
  t('ingen tilfældige træf: "xyzzyq"', find('xyzzyq').length === 0);
  t('flere ord skal alle passe: "bitcoin quantum" giver 0', find('bitcoin quantum').length === 0);
}
console.log(fejl ? `${fejl} FEJL af ${antal}` : `Alle OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
