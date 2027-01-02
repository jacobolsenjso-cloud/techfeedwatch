// Læser de byggede sider i dist/ og finder dem, der skal have eget delebillede, med titel og kort linje.
// Kun til scripts (bruger node:fs). Se lav-delekort.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { delekortNavn } from './delekort.mjs';

const afkod = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (h, navn) => afkod((h.match(new RegExp(`<meta (?:name|property)="${navn}" content="([^"]*)"`)) || [])[1] || '');
// Kun første sætning. Et punktum tæller kun, når der kommer mellemrum og stort bogstav efter.
export const foersteSaetning = (s) => s.split(/(?<=[.!?])\s+(?=[A-Z])/)[0].trim();

// Faste linjer: disse beskrivelser rummer antal, der ændrer sig, og ville gøre kortet forældet. '' = kun titlen.
const LINJE = {
  tools: 'Small, focused tools for SEO, writing, code, media and money.',
  'tools-ai-web-checks': 'Is the bot real? Is the quote true? How old is the site? Free tools that help you find out.',
  guides: 'In-depth guides to AI, tech, fintech and crypto.',
  'data-gemini-flash-price-increase': 'We ran the 2027 price on our own API calls. This is what the bill does.',
  'data-ai-api-prices': 'Input and output prices for OpenAI, Claude and Gemini models, read from each provider\'s pricing page.',
};

export function delekortSider(dist, { TOOLS = [], TOOL_CATEGORIES = [] } = {}) {
  const ud = [];
  // The Cart Trap har sin egen tekst på kortet (Jacobs valg 2/1-2027)
  if (fs.existsSync(path.join(dist, 'cart-trap', 'index.html'))) ud.push({ navn: 'cart-trap', sti: '/cart-trap/', titel: 'Only 3 left!', linje: '(Not really.) A pretend store that shows you its sales tricks. Nothing is for sale.', emne: '' });
  if (fs.existsSync(path.join(dist, 'home-tech-check', 'index.html'))) ud.push({ navn: 'home-tech-check', sti: '/home-tech-check/', titel: 'Is your home tech safe?', linje: 'Walk through the house, turn on the lights and get a to-do list.', emne: '' });
  for (const del of ['tools', 'guides', 'data']) {
    const rod = path.join(dist, del);
    if (!fs.existsSync(rod)) continue;
    for (const slug of ['', ...fs.readdirSync(rod)]) {
      const fil = path.join(rod, slug, 'index.html');
      if (!fs.existsSync(fil)) continue;
      const sti = slug ? `/${del}/${slug}/` : `/${del}/`, navn = delekortNavn(sti);
      if (!navn) continue;
      const h = fs.readFileSync(fil, 'utf8');
      const t = del === 'tools' && TOOLS.find((x) => x.slug === slug), k = del === 'tools' && TOOL_CATEGORIES.find((x) => x.slug === slug);
      // Mærkenavnet og en måned i parentes hører ikke til på kortet (måneden ville gøre det forældet)
      const titel = (t ? t.title : k ? k.heading : meta(h, 'og:title')).replace(/(\s*[|—]\s*TechFeedWatch)+$/, '').replace(/\s*\([A-Z][a-z]+ 20\d\d\)$/, '');
      ud.push({ navn, sti, titel, linje: LINJE[navn] ?? (del === 'guides' ? '' : foersteSaetning(t ? t.description : meta(h, 'description'))), emne: del === 'guides' && slug ? guideEmne(slug) : '' });
    }
  }
  return ud;
}
function guideEmne(slug) {
  try { return fs.readFileSync(`src/content/guides/${slug}.md`, 'utf8').match(/^category:\s*"(.*?)"/m)?.[1] || ''; } catch { return ''; }
}
// Gemmes i delekort-tekster.json, så lav-delekort.mjs og testen kan se, om et kort er forældet
export const kortTekst = (s) => `${s.titel} | ${s.linje}`;
