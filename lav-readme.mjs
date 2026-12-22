// Skriver README.md ud fra værktøjslisten i src/lib/tools.ts (22/12-2026, "links udefra" punkt C).
// Repoet er offentligt, så README'en er sitets udstillingsvindue på GitHub: hvad sitet er, og et link
// til hvert gratis værktøj. Kør igen, når et værktøj kommer til: node lav-readme.mjs
import fs from 'node:fs';
import { TOOLS, TOOL_CATEGORIES } from './src/lib/tools.ts';
import { EMBED_SLUGS } from './src/lib/embed.mjs';

const SITE = 'https://techfeedwatch.com';
const linjer = [
  '# TechFeedWatch',
  '',
  `Source code for [techfeedwatch.com](${SITE}/): straight answers on AI, tech, fintech and crypto, plus ${TOOLS.length} free tools that run in your browser.`,
  '',
  'Every tool works without an account. Most do all their work in the browser, so nothing you paste or upload leaves your device; the few that fetch something over the network say so on the page.',
  '',
  `## Free tools`,
  '',
];
for (const k of TOOL_CATEGORIES) {
  const tools = TOOLS.filter((t) => t.category === k.id).sort((a, b) => a.title.localeCompare(b.title));
  if (!tools.length) continue;
  linjer.push(`### ${k.name}`, '');
  for (const t of tools) linjer.push(`- [${t.title}](${SITE}/tools/${t.slug}/): ${t.description.replace(/\s+/g, ' ').trim()}`);
  linjer.push('');
}
linjer.push(
  '## Data you can reuse',
  '',
  `- [AI API prices per 1M tokens](${SITE}/data/ai-api-prices/): input and output prices for the main OpenAI, Claude and Gemini models, read on each provider's own pricing page. Also as [CSV](${SITE}/data/ai-api-prices.csv) and [JSON](${SITE}/data/ai-api-prices.json).`,
  '',
  '## Embed a tool on your own site',
  '',
  `${EMBED_SLUGS.length} tools can be embedded with a short iframe snippet, without ads or tracking. Open the tool and use "Embed this tool on your site" at the bottom of the page.`,
  '',
  '## Built with',
  '',
  '[Astro](https://astro.build/), hosted on Cloudflare Pages.',
  '',
);
fs.writeFileSync('README.md', linjer.join('\n'));
console.log(`README.md: ${TOOLS.length} værktøjer`);
