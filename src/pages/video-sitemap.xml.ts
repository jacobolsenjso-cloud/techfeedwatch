import type { APIRoute } from 'astro';

// Video-sitemappet er tømt (Jacob 9/12-2026, arbejdsplanens trin 1).
//
// Hvorfor: det meldte 109 artikler ind som videosider med YouTube-miniaturer. Artiklerne er tekstsider, der
// svarer på et søgespørgsmål; videoen er et tilvalg midt i artiklen. Google indekserer kun videoer på sider,
// hvor videoen er hovedindholdet (developers.google.com/search/docs/appearance/video), så sitemappet sagde
// noget om siderne, som ikke passer.
//
// Adressen svarer stadig med et gyldigt, tomt sitemap i stedet for 404: er den indsendt direkte i Search
// Console, giver den så ingen "kunne ikke hentes"-fejl, og Google glemmer de 109 video-poster. Den står ikke
// længere i sitemap-indekset (astro.config.mjs). Den gamle udgave ligger i git-historikken.

export const GET: APIRoute = () => {
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    status: 200,
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
