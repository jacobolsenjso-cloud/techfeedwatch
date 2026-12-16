// Katalog til MCP-serveren (functions/mcp.js): de artikler, der må indekseres, uden brødtekst.
import type { APIRoute } from 'astro';
import { venterPaaOmskrivning } from '../../lib/noindex-gamle.mjs';
import { slugAf, dato } from '../../lib/mcp-data.mjs';

const alle = Object.values(import.meta.glob('../../content/videos/*.md', { eager: true })) as any[];

export const GET: APIRoute = () => {
  const artikler = alle
    .filter((v) => !v.frontmatter.isShort && !venterPaaOmskrivning(v.frontmatter, slugAf(v.file)))
    .map((v) => {
      const t = v.frontmatter.tags || v.frontmatter.tag || [];
      return {
        slug: slugAf(v.file),
        title: v.frontmatter.title,
        date: dato(v.frontmatter.date),
        updated: dato(v.frontmatter.updated),
        summary: String(v.frontmatter.summary || ''),
        tags: (Array.isArray(t) ? t : [t]).filter(Boolean),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  return new Response(JSON.stringify(artikler), { headers: { 'Content-Type': 'application/json' } });
};
