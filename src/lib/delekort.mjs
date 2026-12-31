// Hvilke sider har deres eget delebillede, og hvad hedder filen? (28/12-2026)
// /tools/news-globe/ -> tools-news-globe, /tools/ -> tools. Andre sider: null (standardbilledet).
// Billederne laves af lav-delekort.mjs. Mangler et, laver lav-delekort-reserve.mjs det under bygningen.
export function delekortNavn(sti) {
  const m = String(sti).match(/^\/(tools|guides|data)(?:\/([a-z0-9-]+))?\/?$/);
  return m ? [m[1], m[2]].filter(Boolean).join('-') : null;
}
// Artiklernes delebillede med titel (laves under bygningen, se src/lib/artikelkort.mjs)
export const artikelkortUrl = (slug) => `https://techfeedwatch.com/delekort/artikler/${slug}.jpg`;
export function delekortUrl(sti) {
  const navn = delekortNavn(sti);
  return navn && `https://techfeedwatch.com/delekort/${navn}.jpg`;
}
