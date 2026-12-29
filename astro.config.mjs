import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { emneSlug, INDEX_GRAENSE } from './src/lib/emner.mjs';
import { venterPaaOmskrivningFil } from './src/lib/noindex-gamle.mjs';
import { skjulVideo } from './src/lib/video-vaek.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const videosDir = path.join(__dirname, 'src/content/videos');

// Bygger et sæt af Short-slugs (isShort: true), så deres noindex'ede /video/{slug}-URL'er
// kan udelukkes fra XML-sitemappet. Læses direkte fra frontmatter, da sitemap-integrationen
// kun ser den færdige URL, ikke video-collectionens data.
const shortSlugs = new Set(
  fs.readdirSync(videosDir)
    .filter((file) => file.endsWith('.md'))
    .filter((file) => /isShort:\s*true/.test(fs.readFileSync(path.join(videosDir, file), 'utf-8')))
    .map((file) => file.replace(/\.md$/, ''))
);

// Gamle artikler, der venter på omskrivning, har noindex og skal ikke stå i sitemappet (13/11-2026, Jacobs ja).
const ventendeSlugs = new Set(
  fs.readdirSync(videosDir)
    .filter((file) => file.endsWith('.md') && venterPaaOmskrivningFil(path.join(videosDir, file)))
    .map((file) => file.replace(/\.md$/, ''))
);

// Datoer til <lastmod> i sitemappet: slug -> artiklens EGEN dato.
//
// Hvorfor ikke byggetidspunktet: så ville alle 529 adresser få samme dato hver
// gang sitet bygges (flere gange dagligt), og datoen ville være løgn for 388 af
// dem. Google bruger kun lastmod, når den er konsekvent rigtig, og ignorerer
// hele filen, hvis den ikke er — så en forkert dato er værre end ingen.
//
// Vi bruger `updated` når den findes (sat af stamp-updated.mjs, KUN når teksten
// faktisk er ændret), ellers `date`. Sider uden en ægte dato — forside, emnesider,
// glossar, værktøjer — får bevidst INGEN lastmod. Delvis lastmod er tilladt;
// opdigtet lastmod er ikke.
const articleDates = new Map(
  fs.readdirSync(videosDir)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const indhold = fs.readFileSync(path.join(videosDir, file), 'utf-8');
      const updated = (indhold.match(/^updated:\s*"([^"]+)"/m) || [])[1];
      const date = (indhold.match(/^date:\s*"([^"]+)"/m) || [])[1];
      return [file.replace(/\.md$/, ''), updated || date || null];
    })
    .filter(([, dato]) => dato)
);

// Antal artikler pr. emne-slug (17/10). En emneside med færre end INDEX_GRAENSE artikler er
// noindex (se src/pages/tag/[tag].astro) - Google advarer, hvis en noindex-side står i sitemappet.
const emneAntal = new Map();
for (const file of fs.readdirSync(videosDir).filter((f) => f.endsWith('.md'))) {
  const blok = fs.readFileSync(path.join(videosDir, file), 'utf-8').match(/^tags:\r?\n((?:[ \t]*-[ \t]*.*\r?\n?)*)/m);
  if (!blok) continue;
  for (const linje of blok[1].split(/\r?\n/)) {
    const emne = linje.replace(/^\s*-\s*/, '').replace(/^"|"$/g, '').trim();
    if (emne) emneAntal.set(emneSlug(emne), (emneAntal.get(emneSlug(emne)) || 0) + 1);
  }
}

// --- Auto-glossar-links: byg term -> slug-kort fra glossar-filerne (læses ved build-tid) ---
//
// Hvert opslag kan have et aliases-felt med de skrivemåder artiklerne faktisk
// bruger. Uden det matchede kun den fulde term: opslaget "Large Language Model"
// fandtes, men de 33 artikler der skriver "LLM" linkede ingen steder. Et alias
// koster én linje og forbinder flere artikler end et helt nyt opslag ville.
const glossaryDir = path.join(__dirname, 'src/content/glossary');
const glossaryTerms = fs.existsSync(glossaryDir)
  ? fs.readdirSync(glossaryDir)
      .filter((f) => f.endsWith('.md'))
      .flatMap((f) => {
        const c = fs.readFileSync(path.join(glossaryDir, f), 'utf-8');
        const term = (c.match(/term:\s*"(.*?)"/) || [])[1];
        const slug = (c.match(/slug:\s*"(.*?)"/) || [])[1];
        if (!term || !slug) return [];
        // Forklaringen vises, når musen holdes over ordet (src/components/Laesehjaelp.astro).
        const def = (c.match(/^definition:\s*"(.*)"\s*$/m) || [])[1];
        // aliases: ["LLM", "LLMs"] — valgfri liste på én linje
        const raw = (c.match(/aliases:\s*\[(.*?)\]/) || [])[1] || '';
        const aliases = raw.split(',').map((s) => s.trim().replace(/^"|"$/g, '')).filter(Boolean);
        return [{ term, slug, def }, ...aliases.map((a) => ({ term: a, slug, def }))];
      })
      // Længste termer først, så fx "Machine Learning" vinder over kortere delmatch
      .sort((a, b) => b.term.length - a.term.length)
  : [];

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Rehype-plugin: linker første forekomst af hvert glossar-ord i videoer/guides (ikke i selve glossaret).
function rehypeGlossaryLinks() {
  const SKIP = new Set(['a', 'code', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'script', 'style']);
  const MAX_LINKS = 8;
  return (tree, file) => {
    const src = (file && (file.path || (file.history && file.history[0]))) || '';
    if (!/[\\/]content[\\/](videos|guides)[\\/]/.test(src)) return;
    if (glossaryTerms.length === 0) return;
    const remaining = glossaryTerms.map((t) => ({ ...t, re: new RegExp('\\b' + escapeRegExp(t.term) + '\\b', 'i') }));
    let linked = 0;

    const tryLinkText = (value) => {
      if (!remaining.length) return null;
      let best = null;
      for (const t of remaining) {
        const m = t.re.exec(value);
        if (m && (best === null || m.index < best.index)) best = { index: m.index, matched: m[0], slug: t.slug, term: t.term, def: t.def };
      }
      if (!best) return null;
      // Fjern ALLE skrivemåder der peger på samme opslag, ikke kun den der ramte.
      // Ellers ville en artikel der bruger både "Large Language Model" og "LLM"
      // få to links til den samme side.
      for (let i = remaining.length - 1; i >= 0; i--) {
        if (remaining[i].slug === best.slug) remaining.splice(i, 1);
      }
      const before = value.slice(0, best.index);
      const after = value.slice(best.index + best.matched.length);
      const nodes = [];
      if (before) nodes.push({ type: 'text', value: before });
      nodes.push({
        type: 'element', tagName: 'a',
        properties: { href: `/glossary/${best.slug}`, className: ['glossary-link'], dataDef: best.def },
        children: [{ type: 'text', value: best.matched }],
      });
      if (after) nodes.push({ type: 'text', value: after });
      return nodes;
    };

    const walk = (node) => {
      if (linked >= MAX_LINKS) return;
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        if (linked >= MAX_LINKS) return;
        const child = node.children[i];
        if (child.type === 'element') {
          if (SKIP.has(child.tagName)) continue;
          walk(child);
        } else if (child.type === 'text') {
          const replacement = tryLinkText(child.value);
          if (replacement) {
            node.children.splice(i, 1, ...replacement);
            i += replacement.length - 1;
            linked++;
          }
        }
      }
    };

    try { walk(tree); } catch (e) { /* aldrig lade et link-fejl vælte hele buildet */ }
  };
}

// Remark-plugin (13/12-2026): er artiklens video væk fra YouTube, tages videoens afsnit og oplysninger ud.
// Skal køre FØR læsetiden, så den passer til den tekst, læseren ser.
function remarkVideoVaek() {
  return (tree, file) => skjulVideo(tree, file.data.astro?.frontmatter);
}

// Remark-plugin: beregner læsetid (ord / 200 wpm) og lægger den i frontmatter som minutesRead
function remarkReadingTime() {
  return (tree, file) => {
    let text = '';
    const visit = (node) => {
      if (node.type === 'text' || node.type === 'inlineCode') text += node.value + ' ';
      if (node.children) node.children.forEach(visit);
    };
    visit(tree);
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));
    file.data.astro = file.data.astro || {};
    file.data.astro.frontmatter = file.data.astro.frontmatter || {};
    file.data.astro.frontmatter.minutesRead = minutes;
  };
}

export default defineConfig({
  site: 'https://techfeedwatch.com',
  // Astro 7 skiftede standarden til 'jsx', som kan fjerne mellemrum mellem inline-elementer
  // ("hello world" -> "helloworld"). true = samme opførsel som i Astro 6 (14/10).
  compressHTML: true,
  build: {
    // Alle sidens stilarter inlines i HTML'en i stedet for separate CSS-filer.
    // PageSpeed 27/8 (mobil, langsom 4G): de to eksterne CSS-filer (4-6 KiB)
    // blokerede første maling i ~940 ms — to netværksrundture for mindre data
    // end ét thumbnail. Prisen er ~8-10 KiB større HTML pr. side og ingen
    // CSS-cache på tværs af sider; gevinsten er hurtigere FØRSTE visning,
    // som er den eneste visning en reviewer og de fleste søge-besøg får.
    inlineStylesheets: 'always',
  },
  markdown: {
    // Astro 6.4+: rehype/remark-plugins sættes via unified()-processoren
    processor: unified({
      remarkPlugins: [remarkVideoVaek, remarkReadingTime],
      rehypePlugins: [rehypeGlossaryLinks],
    }),
  },
  integrations: [
    sitemap({
      // 9/12-2026 (Jacob, arbejdsplanens trin 1): video-sitemappet er taget ud af indekset. Det meldte
      // artiklerne ind som videosider; de er tekstsider. Se src/pages/video-sitemap.xml.ts.
      filter: (page) => {
        const pathname = new URL(page).pathname;
        // Sider der bevidst er noindex hører ikke hjemme i sitemappet — Google
        // advarer om det i Search Console. /offline vises kun af service
        // workeren; history, watch-later og my-tools er personlige og bor i browseren.
        // /search har ingen tekst uden JS. Paginering fra side 2 og frem er
        // rene lister på 130-160 ord — 40 tynde sider i indekset uden grund.
        // 16/11-2026: /godkend er Jacobs låste side (Cloudflare Access) - aldrig i sitemappet.
        if (/^\/(offline|history|watch-later|my-tools|search|godkend)\/?$/.test(pathname)) return false;
        if (pathname.startsWith('/embed/')) return false; // 22/12-2026: indsæt-udgaver er noindex
        if (/\/page\/\d+\/?$/.test(pathname)) return false;
        const emne = pathname.match(/^\/tag\/([^/]+)\/?$/);
        if (emne && (emneAntal.get(emne[1]) || 0) < INDEX_GRAENSE) return false;
        const match = pathname.match(/^\/video\/([^/]+)\/?$/);
        // 13/11-2026: gamle artikler med noindex (src/lib/noindex-gamle.mjs) står heller ikke i sitemappet
        return match ? !shortSlugs.has(match[1]) && !ventendeSlugs.has(match[1]) : true;
      },
      // <lastmod> pr. artikel. Se articleDates ovenfor for hvorfor kun artikler
      // får en dato. Rører vi ikke item'et, kommer der slet ingen lastmod —
      // hvilket er det rigtige for sider uden en ægte ændringsdato.
      serialize: (item) => {
        const match = new URL(item.url).pathname.match(/^\/video\/([^/]+)\/?$/);
        const dato = match && articleDates.get(match[1]);
        if (dato) item.lastmod = new Date(dato);
        return item;
      },
    }),
  ],
});