// "Send videre" (trin 2 i "værktøjer, der arbejder sammen", 29/12-2026): et værktøjs resultat kan sendes til det næste.
// Teksten ligger kun i fanens sessionStorage og slettes, når den er læst. Den kommer aldrig i adressen og aldrig til serveren.
export const NOEGLE = 'tfw_videre';
export const HOLDBAR = 5 * 60 * 1000; // en gammel besked må ikke dukke op, hvis man først åbner værktøjet senere

// Hvor en modtager vil have teksten. linje: feltet har kun én linje, så ved flere linjer vælger man selv.
export const MODTAGERE = {
  'ai-code-checker': { felt: 'kcKode' },
  'ai-crawler-checker': { felt: 'acRobots' },
  'ai-quote-checker': { felt: 'qcSvar' },
  'ai-slop-checker': { felt: 'slText' },
  'ai-token-calculator': { felt: 'calcInput' },
  'case-converter': { felt: 'ccInput' },
  'claude-md-checker': { felt: 'cmText' },
  'code-to-image': { felt: 'ciCode' },
  'command-explainer': { felt: 'ceInput', linje: true },
  'encoder-decoder': { felt: 'edInput' },
  'find-and-replace': { felt: 'ttInput' },
  'json-formatter': { felt: 'jfInput' },
  'keyword-density': { felt: 'kdText' },
  'readability-checker': { felt: 'rdText' },
  'robots-txt-tester': { felt: 'rtRobots' },
  'rss-feed-parser': { felt: 'rfXml' },
  'schema-validator': { felt: 'svInput' },
  'topic-cluster-map': { felt: 'tcList' },
  'word-counter': { felt: 'wcInput' },
};

// Hvem der sender, hvorfra og hvortil. hvad: ordet i "Send ... to". tom: hjælpetekst i feltet, som ikke er et resultat.
// kode: feltet kan holde et helt AI-svar, og så sendes kun det, der står i kodeboksene.
// AI Answer Checker står her ikke: den sender hver del af svaret for sig fra sin egen resultatliste.
const TEKST = ['word-counter', 'case-converter', 'find-and-replace'];
export const RUTER = {
  'word-counter': { felt: '#wcInput', hvad: 'this text', til: ['readability-checker', 'ai-slop-checker', 'keyword-density', 'ai-token-calculator'] },
  'readability-checker': { felt: '#rdText', hvad: 'this text', til: ['ai-slop-checker', 'word-counter', 'keyword-density'] },
  'ai-slop-checker': { felt: '#slText', hvad: 'this text', til: ['readability-checker', 'word-counter'] },
  'keyword-density': { felt: '#kdText', hvad: 'this text', til: ['readability-checker', 'word-counter'] },
  'ai-quote-checker': { felt: '#qcSvar', hvad: 'the answer', til: ['ai-slop-checker', 'readability-checker'] },
  'ai-code-checker': { felt: '#kcKode', hvad: 'this code', kode: true, til: ['code-to-image', 'ai-token-calculator'] },
  'claude-md-templates': { felt: '#skTekst', hvad: 'this file', til: ['claude-md-checker', 'ai-token-calculator'] },
  'claude-md-checker': { felt: '#cmText', hvad: 'this file', til: ['ai-token-calculator', 'word-counter'] },
  'handoff-prompt-generator': { felt: '#hpUd', hvad: 'the prompt', tom: 'Start typing in the form', til: ['ai-token-calculator', 'word-counter'] },
  'case-converter': { felt: '#ccOutput', hvad: 'the result', til: ['word-counter', 'find-and-replace'] },
  'find-and-replace': { felt: '#ttOutput', hvad: 'the result', til: ['word-counter', 'case-converter'] },
  'remove-duplicate-lines': { felt: '#ttOutput', hvad: 'the result', til: TEKST },
  'remove-empty-lines': { felt: '#ttOutput', hvad: 'the result', til: TEKST },
  'sort-list': { felt: '#ttOutput', hvad: 'the result', til: TEKST },
  'json-formatter': { felt: '#jfCodeOutput', hvad: 'the result', til: ['code-to-image', 'encoder-decoder', 'ai-token-calculator'] },
  'css-formatter': { felt: '#fcOut', hvad: 'the result', til: ['code-to-image'] },
  'xml-formatter': { felt: '#fxOut', hvad: 'the result', til: ['code-to-image', 'rss-feed-parser'] },
  'encoder-decoder': { felt: '#edOutput', hvad: 'the result', til: ['json-formatter', 'word-counter'] },
  'schema-generator': { felt: '#scOut', hvad: 'the code', til: ['schema-validator'] },
  'video-schema': { felt: '#vsgCodeOutput', hvad: 'the code', til: ['schema-validator'] },
  'robots-txt-generator': { felt: '#rbOut', hvad: 'the file', til: ['robots-txt-tester', 'ai-crawler-checker'] },
  'keyword-idea-generator': { felt: '#kwGroups .kw-ide > span:first-child', hvad: 'the ideas', til: ['topic-cluster-map'] },
};

// Gemmer teksten til næste side. Svarer false, hvis browseren siger nej (spærret lager eller for lang tekst).
export function gem(lager, { fra, til, tekst }, nu = Date.now()) {
  try {
    if (!Object.hasOwn(MODTAGERE, til) || typeof tekst !== 'string' || !tekst.trim()) return false;
    lager.setItem(NOEGLE, JSON.stringify({ fra, til, tekst, tid: nu }));
    return true;
  } catch {
    try { lager.removeItem(NOEGLE); } catch { /* spærret lager */ }
    return false;
  }
}

// Henter beskeden til denne side og sletter den altid, også når den er til en anden side eller for gammel.
export function hent(lager, slug, nu = Date.now()) {
  try {
    const raa = lager.getItem(NOEGLE);
    if (raa === null) return null;
    lager.removeItem(NOEGLE);
    const v = JSON.parse(raa);
    if (!v || v.til !== slug || !Object.hasOwn(MODTAGERE, slug) || typeof v.tekst !== 'string' || !v.tekst.trim()) return null;
    if (!(nu - v.tid >= 0 && nu - v.tid < HOLDBAR)) return null;
    return { fra: typeof v.fra === 'string' ? v.fra : '', tekst: v.tekst };
  } catch { return null; }
}

// Teksten i det eller de felter, ruten peger på. Skjulte felter er gamle resultater og tæller som tomme.
// dataset.gl: den rigtige tekst, mens der et øjeblik står "Copied!" i stedet.
export function laes(felter, tom = '') {
  const t = [...felter].filter((f) => f.getClientRects().length).map((f) => ('value' in f ? f.value : f.dataset?.gl || f.textContent) || '').join('\n');
  return !t.trim() || (tom && t.startsWith(tom)) ? '' : t;
}

// Kun det, der står i kodeboksene. Uden bokse er det hele kode.
const HEGN = /^\s*(?:`{3,}|~{3,})/;
export function kunKode(tekst) {
  let inde = false, fandt = false;
  const blokke = [];
  for (const l of tekst.split('\n')) {
    if (HEGN.test(l)) { inde = !inde; if (inde) { blokke.push([]); fandt = true; } } else if (inde) blokke.at(-1).push(l);
  }
  const ud = blokke.map((b) => b.join('\n')).filter((b) => b.trim()).join('\n\n');
  return fandt ? ud : tekst;
}

// Flere kodestykker får deres mærker på igen, så modtageren kan se, hvor det ene sprog slutter og det næste begynder.
export const medHegn = (dele) => (dele.length < 2 ? dele.map((d) => d.tekst).join('') : dele.map((d) => `\`\`\`${d.sprog || ''}\n${d.tekst}\n\`\`\``).join('\n\n'));

export const linjer = (tekst) => [...new Set(tekst.split(/\r?\n/).map((x) => x.trim()).filter(Boolean))];
