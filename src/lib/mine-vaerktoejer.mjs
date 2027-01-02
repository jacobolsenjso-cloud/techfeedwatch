// "My tools" (/my-tools/, trin 3 i "værktøjer, der arbejder sammen", 29/12-2026).
// Ren logik uden browser: hvad passer som det næste, og hvor langt er man i de færdige forslag.
// Den læser kun listen fra brugte-vaerktoejer.mjs. Der gemmes ikke noget nyt om den besøgende.
import { RUTER } from './send-videre.mjs';

// AI Answer Checker har sine egne knapper og står derfor ikke i RUTER.
const EGNE = { 'ai-answer-checker': ['ai-quote-checker', 'ai-code-checker', 'command-explainer', 'claude-md-checker'] };
export const senderTil = (slug) => RUTER[slug]?.til || EGNE[slug] || [];

// Færdige forslag. Hvert trin: [slug, hvad man gør der]. Rækkefølgen er den, man gør tingene i.
export const PLANER = [
  { id: 'ai-answer', titel: 'Check an AI answer before you use it', trin: [
    ['ai-answer-checker', 'Paste the whole answer and see what to fix.'],
    ['ai-quote-checker', 'See if the quotes and numbers are really in the source.'],
    ['ai-slop-checker', 'Find the filler words and empty phrases.'],
    ['readability-checker', 'See if the text is easy to read.'],
  ] },
  { id: 'ai-code', titel: 'Run code an AI wrote for you', trin: [
    ['ai-code-checker', 'Look for made-up packages, exposed keys and risky lines.'],
    ['command-explainer', 'See what a command does before you run it.'],
    ['why-wont-it-install', 'Paste the error if a Windows install stops.'],
  ] },
  { id: 'article', titel: 'Write an article people search for', trin: [
    ['keyword-idea-generator', 'Get ideas for what to write about.'],
    ['topic-cluster-map', 'Group the ideas into topics.'],
    ['word-counter', 'Write, and watch the length.'],
    ['readability-checker', 'See if the text is easy to read.'],
    ['serp-preview', 'See how the title looks in Google.'],
  ] },
  { id: 'new-page', titel: 'Get a new page ready for Google', trin: [
    ['meta-tag-generator', 'Make the title and description tags.'],
    ['open-graph-generator', 'Choose how the link looks when it is shared.'],
    ['schema-generator', 'Describe the page in code search engines read.'],
    ['schema-validator', 'Check that code for mistakes.'],
    ['xml-sitemap-generator', 'Put the address on your sitemap.'],
  ] },
  { id: 'own-site', titel: 'Check your own website', trin: [
    ['website-check', 'Get one list of what to fix first.'],
    ['website-inspection', 'Fixed something? Walk through the pages again.'],
    ['pagespeed-checker', 'See how fast your other pages are.'],
    ['ai-crawler-checker', 'See which AI bots your robots.txt lets in.'],
  ] },
  { id: 'buy-site', titel: 'Look into a website before you buy it', trin: [
    ['website-history-checker', 'See how old the domain is and what was on it.'],
    ['site-passport', 'Get the main facts about the site on one card.'],
    ['organic-traffic-value', 'If the seller shows you the clicks from Google, see what they would cost as ads.'],
    ['website-value-calculator', 'Work out a price from its profit.'],
  ] },
  { id: 'ai-cost', titel: 'Spend less on AI', trin: [
    ['ai-token-calculator', 'See what your text costs in each model.'],
    ['ai-subscription-vs-api', 'Compare a subscription with paying per use.'],
    ['prompt-cache-timer', 'See when the next message in a Claude chat costs more.'],
    ['handoff-prompt-generator', 'Move a long chat to a fresh one.'],
  ] },
  { id: 'pc', titel: 'Get to know your PC', trin: [
    ['pc-passport', 'See which programs need an update or have lost support.'],
    ['gpu-hotspot-checker', 'See if your graphics card runs too hot.'],
    ['pc-power-cost-calculator', 'Work out what the PC costs in power.'],
    ['local-ai-calculator', 'Pick an AI model and see if it fits on the PC.'],
  ] },
];

// Værktøjer til samme slags opgave. Kategorierne i tools.ts er for brede: "Developer" rummer både PDF og adgangskoder.
export const GRUPPER = [
  ['PDFs and big files', ['merge-pdf', 'split-pdf', 'split-file', 'join-files', 'random-file-generator']],
  ['passwords', ['password-generator', 'password-leak-checker']],
  ['cleaning up text and lists', ['remove-duplicate-lines', 'sort-list', 'remove-empty-lines', 'find-and-replace', 'case-converter', 'text-diff']],
  ['code and data', ['json-formatter', 'xml-formatter', 'css-formatter', 'encoder-decoder', 'regex-tester']],
  ['feeds and news', ['rss-feed-parser', 'news-globe']],
  ['images and colors', ['image-compressor', 'image-to-base64', 'contrast-checker', 'code-to-image']],
  ['YouTube and video', ['youtube-embed-generator', 'thumbnail-downloader', 'video-schema', 'subtitle-converter', 'video-file-size-calculator']],
  ['file sizes', ['video-file-size-calculator', 'upload-time-calculator', 'storage-calculator']],
  ['crypto', ['crypto-profit-calculator', 'crypto-dca-calculator', 'crypto-tax-calculator', 'trading-fee-calculator', 'compound-calculator']],
  ['money', ['loan-calculator', 'inflation-calculator', 'compound-calculator', 'percentage-calculator', 'pretend-shop']],
  ['search and AI bots', ['robots-txt-generator', 'robots-txt-tester', 'ai-crawler-checker', 'ai-bot-radar', 'ai-bot-verifier', 'attack-tracer', 'xml-sitemap-generator']],
  ['web addresses', ['slug-generator', 'utm-builder', 'redirect-generator', 'hreflang-generator']],
  ['search traffic', ['search-console-quick-wins', 'ai-search-clicks', 'seo-traffic-forecast', 'topic-cluster-map']],
  ['what a site earns', ['earnings-calculator', 'website-value-calculator', 'organic-traffic-value']],
  ['how a page looks in search', ['serp-preview', 'meta-tag-generator', 'open-graph-generator']],
  ['trouble on a PC', ['why-wont-it-install', 'pc-passport', 'command-explainer']],
  ['working with AI agents', ['how-ai-agents-get-tricked', 'claude-md-templates', 'claude-md-checker', 'handoff-prompt-generator']],
  ['AI models', ['local-ai-calculator', 'ai-token-calculator', 'ai-subscription-vs-api']],
];

// Listen kan vises på to måder. Ved lige mange gange bestemmer det seneste.
export const sorter = (brug, mest) => (mest ? [...brug].sort((a, b) => b.n - a.n) : [...brug]);

/**
 * Hvad passer som det næste? Kun værktøjer, man ikke har brugt. Højst to pr. kilde, så ét værktøj ikke fylder alt.
 * vaerktoejer: [{ slug, titel }]. brug: nyeste først.
 */
export function forslag(brug, vaerktoejer, antal = 4) {
  const kendt = new Map(vaerktoejer.map((v) => [v.slug, v]));
  const brugt = new Set(brug.map((b) => b.s)), ud = [], taget = new Set(), prKilde = new Map();
  const tag = (slug, kilde, grund) => {
    if (ud.length >= antal || !kendt.has(slug) || brugt.has(slug) || taget.has(slug) || (prKilde.get(kilde) || 0) >= 2) return;
    taget.add(slug); prKilde.set(kilde, (prKilde.get(kilde) || 0) + 1);
    ud.push({ slug, grund });
  };
  const kilder = brug.map((b) => kendt.get(b.s)).filter(Boolean).slice(0, 5);
  for (const k of kilder) for (const s of senderTil(k.slug)) tag(s, k.slug, `${k.titel} can send its result straight here.`);
  for (const k of kilder) for (const p of PLANER) {
    const i = p.trin.findIndex(([s]) => s === k.slug);
    if (i >= 0 && p.trin[i + 1]) tag(p.trin[i + 1][0], k.slug, `The step after ${k.titel} in “${p.titel}”.`);
  }
  for (const k of kilder) for (const [emne, slugs] of GRUPPER) {
    const i = slugs.indexOf(k.slug); // naboen lige efter først
    if (i >= 0) for (const s of [...slugs.slice(i + 1), ...slugs.slice(0, i)]) tag(s, k.slug, `Also for ${emne}, like ${k.titel}.`);
  }
  return ud;
}

/**
 * De færdige forslag med det, man selv har gjort. Dem, man er i gang med, står først, nyeste først.
 * fast: en rækkefølge (id), der skal beholdes, så siden ikke flytter sig under den, der læser.
 * naeste: nummeret på det trin, der er det næste, eller -1, når alle er brugt.
 */
export function planer(brug, fast) {
  const plads = new Map(brug.map((b, i) => [b.s, i]));
  return PLANER.map((p, nr) => {
    const steder = p.trin.map(([s]) => (plads.has(s) ? plads.get(s) : Infinity)), foerst = Math.min(...steder);
    const sidst = foerst === Infinity ? -1 : steder.indexOf(foerst);
    let naeste = steder.findIndex((x, i) => i > sidst && x === Infinity);
    if (naeste < 0) naeste = steder.indexOf(Infinity);
    return { id: p.id, nr, foerst, naeste, brugt: steder.filter((x) => x < Infinity).length, ialt: steder.length };
  }).sort((a, b) => (fast ? fast.indexOf(a.id) - fast.indexOf(b.id) : a.foerst === b.foerst ? a.nr - b.nr : a.foerst - b.foerst));
}
