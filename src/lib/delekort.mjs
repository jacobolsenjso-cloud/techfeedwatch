// Hvilke sider har deres eget delebillede, og hvad hedder filen? (28/12-2026)
// /tools/news-globe/ -> tools-news-globe, /tools/ -> tools. Andre sider: null (standardbilledet).
// Billederne laves af lav-delekort.mjs. Mangler et, laver lav-delekort-reserve.mjs det under bygningen.
export function delekortNavn(sti) {
  const m = String(sti).match(/^\/(tools|guides|data)(?:\/([a-z0-9-]+))?\/?$/);
  return m ? [m[1], m[2]].filter(Boolean).join('-') : null;
}
export function delekortUrl(sti) {
  const navn = delekortNavn(sti);
  return navn && `https://techfeedwatch.com/delekort/${navn}.jpg`;
}
