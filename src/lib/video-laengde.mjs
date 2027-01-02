// Videoens længde i artiklernes frontmatter ("duration").
//
// Hvorfor: 2/1-2027 stod 30 af 251 artikler med en forkert længde, fx "53 min video"
// om en video på 9:36. add-video.mjs regnede den ud fra underteksterne, når YouTubes
// eget tal manglede, og nogle undertekster giver segmentets varighed i MILLISEKUNDER.
// Nu er YouTubes tal facit: update-view-counts.mjs retter afvigelser hver tredje dag.

/** 576 -> "9:36". 14629 -> "4:03:49". */
export function formatLaengde(sek) {
  const h = Math.floor(sek / 3600), m = Math.floor((sek % 3600) / 60), s = Math.floor(sek % 60);
  const to = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${to(m)}:${to(s)}` : `${m}:${to(s)}`;
}

/** "PT9M36S" -> 576. Ukendt, tomt eller "P0D" (livestream) -> 0. */
export function isoTilSekunder(iso) {
  const m = String(iso || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0;
}

const tekstTilSekunder = (t) => {
  const d = String(t).split(':').map(Number);
  return d.length >= 2 && d.every((n) => Number.isFinite(n) && n >= 0) ? d.reduce((a, n) => a * 60 + n, 0) : 0;
};

/** Retter duration-linjen, hvis den er mere end 2 sekunder fra YouTubes tal. Ellers returneres raw uændret. */
export function retLaengde(raw, sek) {
  if (!(sek > 0)) return raw; // intet svar: rør ikke filen
  const linje = raw.match(/^duration:[ \t]*"([^"]*)"/m);
  if (!linje || Math.abs(tekstTilSekunder(linje[1]) - sek) <= 2) return raw;
  return raw.replace(linje[0], `duration: "${formatLaengde(sek)}"`);
}

/** Reserven i add-video.mjs: længden ud fra sidste undertekst (offset i ms). Et segment varer
 *  sekunder, ikke minutter, så en varighed over 100 er millisekunder. Gemini giver ét segment
 *  med hele videoens længde i sekunder, og den skal stå. */
export function sekunderFraTransskript(sidste) {
  if (!sidste) return 0;
  const varighed = sidste.kilde !== 'gemini' && sidste.duration > 100 ? sidste.duration / 1000 : sidste.duration;
  return Math.floor((sidste.offset || 0) / 1000 + (varighed || 0));
}
