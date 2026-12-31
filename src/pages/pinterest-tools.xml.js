import rss from '@astrojs/rss';
import fs from 'node:fs';
import { pinsNu, vaerktoejspinUrl } from '../lib/vaerktoejspins.mjs';

// Feed kun til Pinterest: et værktøj ad gangen, 2-3 om ugen. Se src/lib/vaerktoejspins.mjs.
// Artiklerne har deres eget feed (rss.xml.js), fordi Pinterest har én tavle pr. feed.
export function GET(context) {
  return rss({
    title: 'TechFeedWatch: Free Online Tools',
    description: 'Free tools from TechFeedWatch, a few new ones each week.',
    site: context.site,
    items: pinsNu().map((p) => ({
      title: p.titel,
      description: p.tekst,
      link: `/tools/${p.slug}/`,
      pubDate: new Date(`${p.fra}T00:00:00Z`),
      enclosure: { url: vaerktoejspinUrl(p.slug), length: fs.statSync(`public/pin-tools/${p.slug}.jpg`).size, type: 'image/jpeg' },
    })),
    customData: '<language>en-us</language>',
  });
}
