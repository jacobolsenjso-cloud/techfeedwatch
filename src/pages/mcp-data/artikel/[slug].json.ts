// Én artikel til MCP-serverens read_article (functions/mcp.js): tekst, faktaboks, datoer og kilder.
// Kun artikler, der må indekseres; for de andre findes filen ikke.
import type { APIRoute, GetStaticPaths } from 'astro';
import { venterPaaOmskrivning } from '../../../lib/noindex-gamle.mjs';
import { delArtikel, slugAf, dato } from '../../../lib/mcp-data.mjs';

const alle = Object.values(import.meta.glob('../../../content/videos/*.md', { eager: true })) as any[];

export const getStaticPaths: GetStaticPaths = () =>
  alle
    .filter((v) => !v.frontmatter.isShort && !venterPaaOmskrivning(v.frontmatter, slugAf(v.file)))
    .map((v) => ({ params: { slug: slugAf(v.file) }, props: { v } }));

export const GET: APIRoute = ({ props }) => {
  const v: any = props.v;
  const fm = v.frontmatter;
  const slug = slugAf(v.file);
  const { tekst, kilder } = delArtikel(typeof v.rawContent === 'function' ? v.rawContent() : '');
  const t = fm.tags || fm.tag || [];
  const artikel = {
    title: fm.title,
    url: `https://techfeedwatch.com/video/${slug}/`,
    published: dato(fm.date),
    updated: dato(fm.updated),
    author: 'Jacob S. Olsen',
    topics: (Array.isArray(t) ? t : [t]).filter(Boolean),
    summary: String(fm.summary || ''),
    key_facts: (fm.keyFacts || [])
      .filter((f: any) => f?.text && /^https?:\/\//.test(f?.url || ''))
      .map((f: any) => ({ fact: f.text, source: f.source || '', url: f.url })),
    text: tekst,
    sources: kilder,
  };
  return new Response(JSON.stringify(artikel), { headers: { 'Content-Type': 'application/json' } });
};
