// AI-priser ét sted (flyttet hertil 16/10-2026 fra ai-token-calculator.astro, så token-beregneren
// og "AI Subscription vs API" altid viser de samme tal).
//
// API: pris pr. 1M tokens i USD, udbydernes standardpris (ikke batch, cache eller "fast mode").
// Læst ordret fra de tre officielle prissider 24/9-2026, tjekket igen og rettet 17/12-2026 og 22/12-2026
// (22/12: Anthropics nye hovedmodeller Opus 5.6 og Sonnet 5.6 til samme pris som 5.5; Googles nye Gemini Carbon og Neon;
// Googles prisside er flyttet til aistudio.google.com/docs/pricing). 27/12-2026: alle tre
// sider læst igen, ingen ændringer; Gemini Helium (udgivet 18/12) og Gemini Hydrogen tilføjet. Når tallene ændres: ret dem her, ret PRIS_TJEKKET, OG sæt
// `updated` på BEGGE værktøjer i src/lib/tools.ts.
// `skift`: en pris, udbyderen selv har meldt ændres på en bestemt dato; browseren vælger ud fra dags dato.
export const MODEL_PRICING = [
  { provider: 'OpenAI', name: 'GPT-6.3 Astra', input: 8, output: 40, note: 'Short-context rate' },
  { provider: 'OpenAI', name: 'GPT-6.2 Sol', input: 2, output: 10, note: 'Short-context rate' },
  { provider: 'OpenAI', name: 'GPT-6.1 Terra', input: 1, output: 5, note: 'Short-context rate' },
  { provider: 'OpenAI', name: 'GPT-6 Luna', input: 0.10, output: 0.50, note: 'Short-context rate' },
  { provider: 'Anthropic', name: 'Claude Fable 5.2', input: 8, output: 40 },
  { provider: 'Anthropic', name: 'Claude Opus 5.6', input: 4, output: 20 },
  { provider: 'Anthropic', name: 'Claude Sonnet 5.6', input: 2, output: 10 },
  { provider: 'Anthropic', name: 'Claude Haiku 5.5', input: 0.10, output: 0.50, note: 'Prompts up to 100k tokens' },
  { provider: 'Google', name: 'Gemini Carbon', input: 4, output: 20 },
  { provider: 'Google', name: 'Gemini Neon', input: 3, output: 15 },
  { provider: 'Google', name: 'Gemini Helium', input: 1.50, output: 7.50 },
  { provider: 'Google', name: 'Gemini Hydrogen', input: 1.50, output: 7.50 },
  { provider: 'Google', name: 'Gemini 3.8 Flash', input: 0.75, output: 3.75, note: 'Rises to $1.50 / $7.50 on Jan 1, 2027',
    skift: { dato: '2027-01-01', input: 1.50, output: 7.50, note: 'Rate from Jan 1, 2027' } },
  { provider: 'Google', name: 'Gemini 3.5 Flash-Lite', input: 0.30, output: 2.50 },
];

// Datoen API-priserne ovenfor sidst blev læst på de tre prissider (vises på /ai-api-prices/).
export const PRIS_TJEKKET = '2026-12-27';

export const PRIS_KILDER = [
  { name: 'OpenAI', url: 'https://developers.openai.com/api/docs/pricing' },
  { name: 'Anthropic', url: 'https://platform.claude.com/docs/en/about-claude/pricing' },
  { name: 'Google', url: 'https://aistudio.google.com/docs/pricing' },
];

// Prompt caching hos Anthropic (til /tools/prompt-cache-timer). Læst 17/12-2026 på
// platform.claude.com/docs/en/build-with-claude/prompt-caching og .../about-claude/pricing.
// Skrivning: 1,25× grundprisen (5 min) eller 2× (1 time), ens for alle modeller.
// Læsning (cache hit): pr. model, se `hit`. Grundprisen står i MODEL_PRICING ovenfor.
// `lang`: Haiku 5.5 koster mere over 100k tokens, og cache-tokens tæller med i længden.
export const CACHE_SKRIV = { '5m': 1.25, '1h': 2 };
export const CACHE_TTL_MIN = { '5m': 5, '1h': 60 };
export const CACHE_MIN_TOKENS = 512;
export const CACHE_MODELLER = [
  { name: 'Claude Fable 5.2', hit: 0.025 },
  { name: 'Claude Opus 5.6', hit: 0.05 },
  { name: 'Claude Sonnet 5.6', hit: 0.05 },
  { name: 'Claude Haiku 5.5', hit: 0.1, lang: { over: 100000, input: 0.5 } },
];
export const CACHE_KILDER = [
  { name: 'Anthropic prompt caching docs', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-caching' },
  { name: 'Anthropic pricing', url: 'https://platform.claude.com/docs/en/about-claude/pricing' },
];

// Abonnementer (USD/måned, månedlig betaling). Læst på udbydernes egne sider 16/10-2026, uændret 17/12-2026.
// ChatGPT Plus kom med 17/12-2026: chatgpt.com/pricing viste nu "$20 / month" som tekst
// (16/10 viste siden ingen pris i teksten).
export const ABONNEMENTER = [
  { name: 'Claude Pro (monthly billing)', pris: 20, url: 'https://claude.com/pricing' },
  { name: 'Google AI Pro', pris: 19.99, url: 'https://gemini.google/subscriptions/' },
  { name: 'ChatGPT Plus', pris: 20, url: 'https://chatgpt.com/pricing' },
];
export const ABONNEMENT_TJEKKET = '2026-12-17';
