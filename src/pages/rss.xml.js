import rss from '@astrojs/rss';
import fs from 'node:fs';
import { pinkortUrl, PIN_FRA } from '../lib/delekort.mjs';

// Billede pr. artikel (24/10-2026): Pinterest laver kun pins af feed-punkter med et billede.
// Artikler fra PIN_FRA og frem får det lodrette billede med titel (src/lib/pinkort.mjs), 1000x1500.
// Ældre artikler beholder det vandrette, de allerede ligger på Pinterest med (Jacob 31/12-2026: de skal ikke
// laves om). Skiftede de billede, kunne Pinterest lægge dem op en gang til.
// Det lodrette billede laves først efter astro build: lav-artikelkort.mjs sætter den rigtige length bagefter.
// Absolut adresse: med en relativ adresse kan @astrojs/rss sætte "/" bag på .jpg.
function billede(slug, dato) {
  if (new Date(dato) >= PIN_FRA) return { url: pinkortUrl(slug), length: 0, type: 'image/jpeg' };
  try {
    const length = fs.statSync(`public/og/${slug}.jpg`).size;
    return { url: `https://techfeedwatch.com/og/${slug}.jpg`, length, type: 'image/jpeg' };
  } catch {
    return undefined;
  }
}

const posts = Object.values(import.meta.glob('../content/videos/*.md', { eager: true }));

export function GET(context) {
  const items = posts
    .filter((p) => !p.frontmatter.isShort)
    .map((p) => ({ ...p, slug: p.file.split('/').pop().replace('.md', '') }))
    .sort((a, b) => new Date(b.frontmatter.date) - new Date(a.frontmatter.date))
    .slice(0, 50)
    .map((p) => ({
      title: p.frontmatter.title,
      pubDate: new Date(p.frontmatter.date),
      description: p.frontmatter.metaDescription || p.frontmatter.summary || '',
      link: `/video/${p.slug}/`,
      enclosure: billede(p.slug, p.frontmatter.date),
    }));

  return rss({
    title: 'TechFeedWatch',
    description: 'Straight answers to the questions people search for about AI, tech, fintech and crypto, in plain language. Updated daily.',
    site: context.site,
    items,
    customData: `<language>en-us</language>`,
  });
}
