// Selvtest af kontrollanten (20/11-2026) - uden net og uden Gemini: falske kildesider og et falsk Gemini, der svarer
// ud fra prompten. Kører i robottens selvtest (daily-update.yml). Afslutter med kode 1 ved fejl.
import { kildeliste, kildeSaetninger, lagC, citatPaaSiden, kontrollerMarkdown, vaernRettelse, erNavnloes, alleUdsagn } from './src/lib/kontrollant.mjs';
import { laesFelter, medFelter } from './src/lib/artikelfelter.mjs';

let fejl = 0, ok = 0;
const tjek = (navn, betingelse, info = '') => { if (betingelse) ok++; else { fejl++; console.log(`FEJL: ${navn} ${info}`); } };

const MD = `---
title: "Test Article About Qubits"
metaDescription: "Short meta."
summary: "Entanglement links qubits. Measuring one reveals the other."
channelTitle: "Some Channel"
faqs:
  - question: "What is entanglement?"
    answer: "NIST explains entanglement as a link between particles that cannot be described independently."
keyFacts:
  - text: "MIT built a 16-qubit superconducting processor to study entanglement structure."
    source: "MIT"
    url: "https://news.mit.edu/x"
---

Entanglement links qubits into one shared state.

## How it works
According to [IBM](https://www.ibm.com/blog/a), scientists entangled all 27 qubits of a processor in October 2021. MIT highlights that the Gottesman-Knill theorem proves classical simulation is possible. Some Channel explains that cards can be sorted fast in this example.

Researchers estimate that cracking RSA requires 4,000 logical qubits working together.

The first working quantum computer was built in 1850 by Charles Babbage in London.

A CNOT gate flips the target qubit whenever the control qubit is one.

The [NIST](https://www.nist.gov/) describes entanglement as a shared state of two particles.

## Sources
- [IBM blog](https://www.ibm.com/blog/a) — ibm.com
- [MIT News](https://news.mit.edu/x) — mit.edu
- [NIST](https://www.nist.gov/y) — nist.gov
- [Video](https://www.youtube.com/watch?v=abc) — Some Channel on YouTube
`;

// --- rene funktioner ---
const l = laesFelter(MD);
tjek('kildeliste uden YouTube', kildeliste(l.f.brodtekst).length === 3);
const ks = kildeSaetninger(l.f, 'Some Channel');
tjek('IBM-sætningen har linket alene', ks.some((s) => s.link && s.urls.length === 1 && s.urls[0].includes('ibm.com') && s.tekst.includes('27 qubits')));
tjek('MIT-sætningen peger på mit.edu', ks.some((s) => /Gottesman/.test(s.tekst) && s.urls.some((u) => u.includes('mit.edu'))));
tjek('videoens sætning tjekkes ikke mod websider', !ks.some((s) => /Some Channel explains/.test(s.tekst)));
tjek('FAQ og faktaboks er med', ks.some((s) => s.felt === 'faq') && ks.some((s) => s.felt === 'faktaboks'));
tjek('"mit" i "submit" er ikke MIT', !kildeSaetninger({ titel: '', meta: '', resume: '', faqs: [], faktaboks: [], brodtekst: 'Please submit the form to the office today now.\n\n## Sources\n- [M](https://news.mit.edu/x) — mit.edu\n' }).length);
const ps = (t) => kildeSaetninger({ titel: '', meta: '', resume: '', faqs: [], faktaboks: [], brodtekst: `${t}\n\n## Sources\n- [PS Blog](https://blog.playstation.com/x) — playstation.com\n` }).length;
tjek('emnet "PlayStation" er ikke en kilde', ps('A PlayStation 5 costs less upfront than most gaming PCs today.') === 0);
tjek('"PlayStation\'s blog says" er en kilde', ps("PlayStation's official blog says the console supports 120 fps output.") === 1);
tjek('"according to PlayStation" er en kilde', ps('According to PlayStation, the console supports 120 fps output.') === 1);
// Værnene mod kontrollantens egne fejl (målt 20/11)
tjek('værn: nyt link fjernes', vaernRettelse('Creator X explains it.', 'Engineer Y, known as [X](https://optin.example.com/page), explains it.') === 'Engineer Y, known as X, explains it.');
tjek('værn: eksisterende link bevares', vaernRettelse('See [IBM](https://www.ibm.com/a) for it.', 'See [IBM](https://www.ibm.com/a) for this.').includes('(https://www.ibm.com/a)'));
tjek('værn: kilde-link tilladt', vaernRettelse('IBM said so.', 'The [IBM blog](https://www.ibm.com/b) said so.', ['https://www.ibm.com/b']).includes('(https://www.ibm.com/b)'));
tjek('værn: navnløs rettelse -> fjernes', vaernRettelse('In his analysis, 61% of firms were hit.', 'Industry research indicates that 61% of firms were hit.') === '');
tjek('erNavnloes: "studies show"', erNavnloes('Studies show that most users skip the manual.'));
tjek('erNavnloes: "researchers at MIT found" er navngivet', !erNavnloes('Researchers at MIT found that the chip runs cooler.'));
const c = lagC(l.f);
tjek('navnløs autoritet fanges', c.navnloese.length === 1 && /Researchers estimate/.test(c.navnloese[0]));
tjek('meta-længde måles', c.meta === 11);
const side = { tekst: 'Scientists at the University of Melbourne generated a state over all 27 qubits of the processor. It worked well.' };
tjek('citat ordret: ja', citatPaaSiden(side, 'generated a state over all 27 qubits of the processor') === true);
tjek('citat med ... : ja', citatPaaSiden(side, 'Scientists at the University of Melbourne ... all 27 qubits of the processor') === true);
tjek('opdigtet citat: nej', citatPaaSiden(side, 'IBM Research entangled 500 qubits in a single afternoon') === false);
tjek('PDF: kan ikke afgøres', citatPaaSiden({ pdf: 'x' }, 'anything at all here') === null);
// medFelter: ændret meta + faktaboks fjernet skrives tilbage, resten urørt
const l2 = laesFelter(MD); l2.f.meta = 'A longer meta.'; l2.f.faktaboks = [];
const ny = medFelter(MD, l2).raw;
tjek('medFelter: meta skrevet', ny.includes('metaDescription: "A longer meta."'));
tjek('medFelter: fjernet faktapunkt væk', !ny.includes('16-qubit superconducting'));
tjek('medFelter: resten urørt', ny.includes('channelTitle: "Some Channel"') && ny.includes('## Sources'));

// --- hele kontrollanten med falske sider og falsk Gemini ---
const SIDER = {
  'https://www.ibm.com/blog/a': '<html><body><p>' + 'Scientists at the University of Melbourne generated a state over all 27 qubits of the IBM Quantum Montreal processor. '.repeat(20) + '</p></body></html>',
  'https://news.mit.edu/x': '<html><body><p>' + 'MIT researchers built a 16-qubit superconducting processor to study entanglement structure. '.repeat(20) + '</p></body></html>',
  'https://www.nist.gov/y': '<html><body><p>' + 'Entanglement is a property where particles cannot be described independently of each other. '.repeat(20) + '</p></body></html>',
};
globalThis.fetch = async (url) => {
  const t = SIDER[url];
  return { ok: !!t, headers: { get: () => 'text/html' }, text: async () => t || '', arrayBuffer: async () => new ArrayBuffer(0) };
};
// Det, opslaget (søgning) svarer om ekspertens fund
const OPSLAG = [
  [/^(\d+)\. Researchers estimate that cracking RSA.*$/m, 'UNNAMED', 'A 2019 study by Craig Gidney and Martin Ekerå estimated that cracking RSA-2048 needs about 20 million noisy qubits.'],
  [/^(\d+)\. MIT built a 16-qubit superconducting processor to study.*$/m, 'OVERCLAIM', 'MIT built a 16-qubit processor to study how entanglement is structured. (MIT)'],
  [/^(\d+)\. Entanglement links qubits into one shared state\.$/m, 'OVERCLAIM', 'Entanglement links qubits into one shared  state.'],
];
const svarPaa = (p) => {
  if (/Below is the text of a web page/.test(p)) {
    const ss = [...p.matchAll(/^(\d+)\. (.*)$/gm)].map((m) => ({ n: Number(m[1]), s: m[2] }));
    return ss.map(({ n, s }) => (/Gottesman/.test(s) ? { n, verdict: 'NO', missing: 'the page does not mention Gottesman-Knill' }
      : /27 qubits/.test(s) && /ibm/.test(p) ? { n, verdict: 'SUPPORTED', quote: 'generated a state over all 27 qubits of the IBM Quantum Montreal processor' }
      : /16-qubit/.test(s) ? { n, verdict: 'SUPPORTED', quote: 'built a 16-qubit superconducting processor to study entanglement structure' }
      : /NIST/.test(s) || /described independently/.test(s) ? { n, verdict: 'SUPPORTED', quote: 'particles cannot be described independently of each other' }
      : { n, verdict: 'NO', missing: 'not on this page' }));
  }
  if (/states ONLY what the EVIDENCE supports/.test(p)) return [{ n: 1, fix: 'REMOVE' }];
  if (/senior subject-matter expert/.test(p)) return [
    { sentence: 'Short meta.', type: 'META', why: 'too short', fix: 'Learn how entanglement links qubits, how scientists measured it on real processors, and what it does and does not do for quantum computing today.' },
    { sentence: 'Researchers estimate that cracking RSA requires 4,000 logical qubits working together.', type: 'UNNAMED', why: 'who?', fix: 'A 2019 study by Craig Gidney and Martin Ekerå estimated that cracking RSA-2048 needs about 20 million noisy qubits.' },
    { sentence: 'Some Channel explains that cards can be sorted fast in this example.', type: 'UNSUPPORTED', why: 'no source online', fix: 'REMOVE' },
    { sentence: 'MIT built a 16-qubit superconducting processor to study entanglement structure. (MIT)', type: 'OVERCLAIM', why: 'test', fix: 'MIT built a 16-qubit processor to study how entanglement is structured. (MIT)' },
    { sentence: 'Entanglement links qubits into one shared state.', type: 'OVERCLAIM', why: 'too strong', fix: 'Entanglement links qubits into one shared  state.' },
  ];
  if (/first reader in a fact-check/.test(p)) return [...p.matchAll(/^(\d+)\. (The first working quantum computer|A CNOT gate flips).*$/gm)].map((m) => ({ n: Number(m[1]), risk: 3, why: 'doubtful' }));
  if (/final check of an editor/.test(p)) return [...p.matchAll(/^(\d+)\. (.*)$/gm)].map((m) => ({ n: Number(m[1]), verdict: /^DELETE/.test(m[2]) && !/CNOT/.test(m[2]) ? 'WRONG' : 'OK' }));
  if (/careful fact-checker/.test(p)) { const ud = []; const m = p.match(/^(\d+)\. The first working quantum computer.*$/m); if (m) ud.push({ n: Number(m[1]), type: 'WRONG_FACT', why: 'Babbage built no quantum computer', fix: 'REMOVE' }); const c = p.match(/^(\d+)\. A CNOT gate flips.*$/m); if (c) ud.push({ n: Number(c[1]), type: 'MISCONCEPTION', why: 'wrong', fix: 'REMOVE' }); for (const [re, type, fix] of OPSLAG) { const x = p.match(re); if (x) ud.push({ n: Number(x[1]), type, why: 'looked up', fix }); } return ud; }
  if (/coheren|sammenh|paragraph/i.test(p)) return [];
  return [];
};
const falskGemini = { getGenerativeModel: () => ({ generateContent: async (input) => {
  const p = Array.isArray(input) ? input.map((x) => x.text || '').join('\n') : String(input);
  const t = JSON.stringify(svarPaa(p));
  return { response: { text: () => t, usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 10 }, candidates: [{ finishReason: 'STOP' }] } };
} }) };
const logs = [];
const r = await kontrollerMarkdown(falskGemini, MD, (t) => logs.push(t));
const k = r.kontrol;
tjek('rapport: kildesætninger tjekket', k.kildeTjekket >= 4, JSON.stringify(k).slice(0, 200));
tjek('rapport: MIT-sætningen fjernet', !r.markdown.includes('Gottesman') && k.rettelser.some((x) => /Gottesman/.test(x.foer) && !x.efter));
tjek('rapport: meta rettet', r.markdown.includes('metaDescription: "Learn how entanglement links qubits') && k.rettelser.some((x) => x.type === 'META'));
tjek('rapport: navnløs rettet', r.markdown.includes('Craig Gidney') && !r.markdown.includes('Researchers estimate'));
tjek('IBM-sætningen urørt', r.markdown.includes('all 27 qubits of a processor in October 2021'));
tjek('kilder og video urørt', r.markdown.includes('## Sources') && r.markdown.includes('Some Channel explains'));
tjek('ingen "kunne ikke"', !k.kunneIkke.length, JSON.stringify(k.kunneIkke));
tjek('D: påstand uden for kildelisten fanget og fjernet', !r.markdown.includes('Charles Babbage') && k.rettelser.some((x) => x.lag === 'påstand' && x.type === 'WRONG_FACT'), JSON.stringify(k.rettelser.map((x) => x.lag + '/' + x.type)));
tjek('sletning bekræftes: korrekt CNOT-sætning bliver stående som "tjek selv"', r.markdown.includes('A CNOT gate flips') && k.ikkeRettet.some((x) => /CNOT/.test(x.saetning)), JSON.stringify(k.ikkeRettet.map((x) => x.saetning.slice(0, 30))));
tjek('forside-link: "[NIST](forside) describes" fanget af koden', !r.markdown.includes('nist.gov/) describes') && k.rettelser.some((x) => x.lag === 'kilde' && /shared state of two particles/.test(x.foer)), JSON.stringify(k.rettelser.map((x) => x.lag + ':' + x.foer.slice(0, 30))));
tjek('faktaboks: rettelse med "(kilde)" til sidst sættes ind', r.markdown.includes('MIT built a 16-qubit processor to study how entanglement is structured.') && !r.markdown.includes('(MIT) (MIT)'));
tjek('D: alle påstande tælles', k.paastandeTjekket >= 8, String(k.paastandeTjekket));
const ud = alleUdsagn({ resume: 'One two three four five.', faqs: [{ answer: 'Alpha beta gamma delta. Epsilon zeta eta theta.' }], faktaboks: [{ text: 'Key fact with four words.' }], brodtekst: '## A heading with words\n\n| Col a | Col b |\n|---|---|\n| row one | value two |\n\nBody sentence number one here. Body sentence number two here.\n\n## Sources\n- [x](https://x.com) — x.com\n' });
tjek('D: overskrift, tabelrække, FAQ, faktaboks og brødtekst med - kilder og skillelinje ikke', ud.length === 9 && ud.some((x) => x.felt === 'tabel' && /row one/.test(x.tekst)) && !ud.some((x) => /---|x\.com/.test(x.tekst)), JSON.stringify(ud.map((x) => x.felt + ':' + x.tekst)));
tjek('uden belæg: videoens sætning bliver, vises som ikke rettet', r.markdown.includes('Some Channel explains') && k.ikkeRettet.some((x) => x.type === 'UNSUPPORTED') && !k.rettelser.some((x) => x.type === 'UNSUPPORTED'));
tjek('rettelse = samme sætning: ikke i rettelser, men i ikke rettet', !k.rettelser.some((x) => /one shared state/.test(x.foer)) && k.ikkeRettet.some((x) => /one shared state/.test(x.saetning)), JSON.stringify(k.ikkeRettet));
// 9/12-2026: kontrol-modellerne skal have dagens dato - uden den meldte Gemini to rigtige Gartner-undersøgelser fra 2026 som fremtid/forkerte
{
  const { idagLinje } = await import('./src/lib/idag.mjs');
  const { skeptikerPrompt } = await import('./src/lib/faktatjek.mjs');
  const fs = await import('node:fs');
  tjek('dato: linjen siger dagens dato', idagLinje(new Date('2026-12-09T10:00:00Z')).startsWith('Today is 2026-12-09.'));
  const kilde = fs.readFileSync('src/lib/kontrollant.mjs', 'utf8');
  tjek('dato: alle 5 kontrol-prompts i kontrollanten har datoen', kilde.split('${idagLinje()}').length - 1 === 5);
  tjek('dato: slutkontrollens skeptiker har datoen', skeptikerPrompt(['A 2026 survey found 22%.'], '', '').includes('Today is ' + new Date().toISOString().slice(0, 10)));
}
console.log(`test-kontrollant: ${ok} ok, ${fejl} fejl`);
if (fejl) process.exit(1);
