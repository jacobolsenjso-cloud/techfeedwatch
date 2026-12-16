// Svar-afsnit til søgesidens "Best answer" (src/lib/svar.mjs). Kun artikler Google må se, ikke Shorts.
// Korte nøgler (s, t, h, a, x) holder filen lille; den hentes først, når nogen søger.
import type { APIRoute } from 'astro';
import GithubSlugger from 'github-slugger';
import { venterPaaOmskrivning } from '../lib/noindex-gamle.mjs';
import { slugAf } from '../lib/mcp-data.mjs';
import { lavAfsnit } from '../lib/svar.mjs';

const alle = Object.values(import.meta.glob('../content/videos/*.md', { eager: true })) as any[];

export const GET: APIRoute = () => {
  const ud: any[] = [];
  for (const v of alle) {
    const slug = slugAf(v.file);
    if (v.frontmatter.isShort || venterPaaOmskrivning(v.frontmatter, slug)) continue;
    const slugger = new GithubSlugger();
    const md = typeof v.rawContent === 'function' ? v.rawContent() : '';
    for (const a of lavAfsnit(md, v.frontmatter.faqs, (h: string) => slugger.slug(h), v.frontmatter.targetQuestion)) {
      ud.push({ s: slug, t: v.frontmatter.title, ...a });
    }
  }
  return new Response(JSON.stringify(ud), { headers: { 'Content-Type': 'application/json' } });
};
