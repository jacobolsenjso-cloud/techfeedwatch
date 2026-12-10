// Eneste sandhed om hvad trend-siden tæller. Både siden (/trends) og
// audit-trends.mjs importerer herfra, så tallene ikke kan komme ud af sync.
//
// Reglen, som også står åbent på siden:
//  - Enheden er ARTIKLEN, ikke omtalen. Nævnes et navn ti gange i én artikel
//    tæller det som én. Ellers belønner tallet ordrighed.
//  - Med tæller: titel, resumé, brødtekst, FAQ.
//  - Uden tæller: linktekst til andre artikler (det er andre artiklers titler
//    og forurener tællingen), kodeblokke, tags og kanalnavn.
//  - Navnene står i en fast liste herunder. Ikke automatisk navnegenkendelse —
//    den kan ikke forklares i en boks på siden.

export const GROUPS = [
  { id: 'companies', label: 'Companies & platforms' },
  { id: 'models', label: 'AI models & tools' },
  { id: 'crypto', label: 'Crypto & Web3' },
];

// name = sådan vises det. match = de skrivemåder der tæller med.
// Kun navne der faktisk optræder i artiklerne — listen er bygget efter en
// scanning af alle 367, ikke efter hvad vi gik og troede stod der.
export const TERMS = [
  { name: 'Google', group: 'companies', match: ['Google'] },
  { name: 'OpenAI', group: 'companies', match: ['OpenAI'] },
  { name: 'Anthropic', group: 'companies', match: ['Anthropic'] },
  { name: 'Meta', group: 'companies', match: ['Meta'] },
  { name: 'Microsoft', group: 'companies', match: ['Microsoft'] },
  { name: 'Apple', group: 'companies', match: ['Apple'] },
  { name: 'Amazon', group: 'companies', match: ['Amazon'] },
  { name: 'Nvidia', group: 'companies', match: ['Nvidia', 'NVIDIA'] },
  // Chip-producenterne kom med da Hardware & Chips blev sit eget emne. Tallene
  // er beskedne (2-7 artikler), men de er målt: kandidater der ikke optrådte,
  // er ikke taget med for at fylde listen ud.
  { name: 'Samsung', group: 'companies', match: ['Samsung'] },
  { name: 'Intel', group: 'companies', match: ['Intel'] },
  { name: 'AMD', group: 'companies', match: ['AMD'] },
  { name: 'TSMC', group: 'companies', match: ['TSMC'] },
  { name: 'Hugging Face', group: 'companies', match: ['Hugging Face'] },
  { name: 'IBM', group: 'companies', match: ['IBM'] },
  { name: 'AWS', group: 'companies', match: ['AWS', 'Amazon Web Services'] },
  { name: 'GitHub', group: 'companies', match: ['GitHub'] },
  // YouTube taget ud 10/12-2026: artiklernes videosektion nævner YouTube, så tallet steg fra 4 % til 50 %
  // uden at emnet blev større - det målte opskriften, ikke emnet. Og siden må ikke gøre YouTube til kilden.
  { name: 'DeepMind', group: 'companies', match: ['DeepMind'] },
  { name: 'Tesla', group: 'companies', match: ['Tesla'] },
  { name: 'Stripe', group: 'companies', match: ['Stripe'] },
  { name: 'Coinbase', group: 'companies', match: ['Coinbase'] },
  { name: 'Shopify', group: 'companies', match: ['Shopify'] },
  { name: 'WordPress', group: 'companies', match: ['WordPress'] },
  { name: 'Notion', group: 'companies', match: ['Notion'] },
  { name: 'Robinhood', group: 'companies', match: ['Robinhood'] },
  { name: 'Perplexity', group: 'companies', match: ['Perplexity'] },
  { name: 'Alibaba', group: 'companies', match: ['Alibaba'] },

  { name: 'Gemini', group: 'models', match: ['Gemini'] },
  { name: 'ChatGPT', group: 'models', match: ['ChatGPT'] },
  { name: 'GPT', group: 'models', match: ['GPT-3', 'GPT-4', 'GPT-5', 'GPT-6', 'GPT'] },
  { name: 'Claude', group: 'models', match: ['Claude'] },
  { name: 'Claude Code', group: 'models', match: ['Claude Code'] },
  { name: 'Llama', group: 'models', match: ['Llama'] },
  { name: 'GitHub Copilot', group: 'models', match: ['GitHub Copilot', 'Copilot'] },
  { name: 'NotebookLM', group: 'models', match: ['NotebookLM', 'Notebook LM'] },
  { name: 'DeepSeek', group: 'models', match: ['DeepSeek'] },
  { name: 'Grok', group: 'models', match: ['Grok'] },
  { name: 'Midjourney', group: 'models', match: ['Midjourney'] },
  { name: 'Sora', group: 'models', match: ['Sora'] },
  { name: 'Veo', group: 'models', match: ['Veo'] },
  { name: 'Runway', group: 'models', match: ['Runway'] },
  { name: 'Cursor', group: 'models', match: ['Cursor'] },
  { name: 'n8n', group: 'models', match: ['n8n'] },
  { name: 'Obsidian', group: 'models', match: ['Obsidian'] },

  { name: 'Bitcoin', group: 'crypto', match: ['Bitcoin', 'BTC'] },
  { name: 'Ethereum', group: 'crypto', match: ['Ethereum', 'ETH'] },
  { name: 'Solana', group: 'crypto', match: ['Solana'] },
  { name: 'Cardano', group: 'crypto', match: ['Cardano'] },
  { name: 'Algorand', group: 'crypto', match: ['Algorand'] },
  { name: 'Kaspa', group: 'crypto', match: ['Kaspa'] },
  { name: 'DeFi', group: 'crypto', match: ['DeFi'] },
  { name: 'Web3', group: 'crypto', match: ['Web3', 'Web 3.0'] },
  { name: 'NFT', group: 'crypto', match: ['NFT', 'NFTs'] },
  { name: 'Stablecoins', group: 'crypto', match: ['Stablecoin', 'Stablecoins'] },
  { name: 'Smart contracts', group: 'crypto', match: ['Smart contract', 'Smart contracts'] },
  { name: 'Solidity', group: 'crypto', match: ['Solidity'] },
];

// Regex pr. navn, bygget én gang. \b sikrer at "GPT" ikke rammer inde i
// "ChatGPT", og at "Meta" ikke rammer "metadata" eller "metaverse".
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERNS = TERMS.map((t) => ({
  ...t,
  re: new RegExp(`(?:${t.match.map(escape).join('|')})`.replace(/^/, '\\b') + '\\b', 'i'),
}));

// Renser én artikels tekst efter reglen ovenfor.
// links: [tekst](url) fjernes HELT — linkteksten er andre artiklers titler.
export function cleanText({ title = '', summary = '', faqs = [], body = '' }) {
  // faqs kan være enten den strukturerede liste (fra Astro) eller den rå
  // YAML-blok (fra audit-scriptet). Begge veje skal give samme tekst med.
  const faqText = typeof faqs === 'string'
    ? faqs
    : (faqs || []).map((f) => `${f?.question || ''} ${f?.answer || ''}`).join(' ');
  const cleanedBody = String(body)
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')   // interne og eksterne links ud
    .replace(/```[\s\S]*?```/g, ' ')        // kodeblokke ud
    .replace(/`[^`]*`/g, ' ');              // kode inline ud
  return [title, summary, faqText, cleanedBody].join('\n');
}

/**
 * Tæller hvor mange ARTIKLER der nævner hvert navn.
 * @param {Array<{title?:string, summary?:string, faqs?:Array, body?:string}>} articles
 * @returns {{total:number, results:Array<{name:string, group:string, count:number, share:number}>}}
 */
export function tally(articles) {
  const counts = new Map(PATTERNS.map((p) => [p.name, 0]));
  for (const a of articles) {
    const text = cleanText(a);
    for (const p of PATTERNS) {
      if (p.re.test(text)) counts.set(p.name, counts.get(p.name) + 1);
    }
  }
  const total = articles.length;
  const results = PATTERNS
    .map((p) => ({
      name: p.name,
      group: p.group,
      count: counts.get(p.name),
      share: total ? Math.round((counts.get(p.name) / total) * 1000) / 10 : 0,
    }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { total, results };
}

// ---------------------------------------------------------------------------
// Bevægelse (10/12-2026, Jacobs ja til Trends-planen).
// Før målte siden ændringen i ANTAL artikler. Arkivet faldt fra 472 til 242 artikler
// (oprydning nov/dec), så alle navne stod som faldende, også dem hvis andel var uændret
// (Google: 31 % både i november og december). Nu måles ANDEL af artiklerne i hver måling.

// Navnene én artikel nævner (samme regel som tally).
export function termsIn(article) {
  const text = cleanText(article);
  return PATTERNS.filter((p) => p.re.test(text)).map((p) => p.name);
}

// Grænser: et emne skal flytte sig mindst MIN_PP procentpoint og have mindst MIN_ARTIKLER
// artikler i den måling, der bærer bevægelsen. Ellers er det støj fra små tal.
export const MIN_PP = 2;
export const MIN_ARTIKLER = 5;

const andel = (count, total) => (total ? Math.round((count / total) * 1000) / 10 : 0);

/**
 * Serie og status pr. navn ud fra de gemte månedsmålinger (src/data/trend-history.json).
 * Status sammenligner den første og den seneste måling:
 *  new     = ikke nævnt i første måling, nu i mindst MIN_ARTIKLER artikler
 *  rising  = andelen er steget mindst MIN_PP point, og der er mindst MIN_ARTIKLER artikler nu
 *  falling = andelen er faldet mindst MIN_PP point, og der var mindst MIN_ARTIKLER artikler før
 *  steady  = alt andet
 * Med under to målinger: ingen status (null).
 * @returns {Map<string, {serie:Array<{maaned:string, andel:number, count:number}>, status:string|null, pp:number|null, fra:string|null}>}
 */
export function movement(history) {
  const keys = Object.keys(history?.snapshots || {}).sort();
  const ud = new Map();
  for (const t of TERMS) {
    const serie = keys.map((k) => {
      const s = history.snapshots[k];
      const count = s.counts?.[t.name] || 0;
      return { maaned: k, andel: andel(count, s.total), count };
    });
    let status = null, pp = null;
    if (serie.length >= 2) {
      const a = serie[0], b = serie[serie.length - 1];
      pp = Math.round((b.andel - a.andel) * 10) / 10;
      if (a.count === 0 && b.count >= MIN_ARTIKLER) status = 'new';
      else if (pp >= MIN_PP && b.count >= MIN_ARTIKLER) status = 'rising';
      else if (pp <= -MIN_PP && a.count >= MIN_ARTIKLER) status = 'falling';
      else status = 'steady';
    }
    ud.set(t.name, { serie, status, pp, fra: keys[0] || null });
  }
  return ud;
}

// Lille kurve (SVG-punkter) af andelen. Skala 0..højeste andel for navnet, så kurvens
// form er ærlig om bunden (0 %). Returnerer null under to punkter.
export function sparkPoints(serie, w = 72, h = 20) {
  if (!serie || serie.length < 2) return null;
  const max = Math.max(...serie.map((p) => p.andel), 1);
  return serie.map((p, i) => `${Math.round((i / (serie.length - 1)) * w * 10) / 10},${Math.round((h - (p.andel / max) * (h - 2) - 1) * 10) / 10}`).join(' ');
}
