// "Read in your language" (16/12-2026, Jacobs ja til PR 2). Bruges af src/components/OversaetKnap.astro.
// Oversættelsen sker i læserens egen Chrome (Translator API, Chrome 138+ på computer).
// Intet sendes til en server, og det koster ingenting. Kan browseren ikke, vises knappen aldrig.
// (Ikke at forveksle med src/lib/oversaet.mjs, som laver den danske udgave til /godkend.)

// Læserens sprog: det første sprog i browserens liste. Står engelsk først, vil læseren
// have artiklen på engelsk, og så er knappen overflødig.
export function maalSprog(sprogliste) {
  const foerste = String((sprogliste && sprogliste[0]) || '').trim();
  if (!foerste) return null;
  const lille = foerste.toLowerCase();
  if (lille === 'en' || lille.startsWith('en-')) return null;
  // Kinesisk: traditionelle tegn (Taiwan, Hongkong, Macao) er et andet skriftsprog.
  if (lille.startsWith('zh')) return /hant|-tw|-hk|-mo/.test(lille) ? 'zh-Hant' : 'zh';
  return lille.split('-')[0];
}

// Sprogets navn på sproget selv: "Dansk", "Deutsch", "Español".
export function sprogNavn(kode) {
  try {
    const navn = new Intl.DisplayNames([kode], { type: 'language' }).of(kode);
    return navn ? navn.charAt(0).toLocaleUpperCase(kode) + navn.slice(1) : kode;
  } catch (e) {
    return kode;
  }
}

// Tekststykker der skal oversættes: tekstknuder med bogstaver, uden for kode og formler.
// Hver tekstknude oversættes for sig, så links, fed skrift og kildehenvisninger bliver stående.
export const SPRING_OVER = 'code, pre, script, style, kbd, samp, math, svg, [translate="no"], .notranslate';
export function tekstKnuder(rod, doc) {
  const d = doc || rod.ownerDocument;
  const ud = [];
  const gaa = d.createTreeWalker(rod, 4 /* NodeFilter.SHOW_TEXT */, {
    acceptNode: (n) => {
      if (!/\p{L}/u.test(n.nodeValue)) return 2; // FILTER_REJECT
      const p = n.parentElement;
      if (p && p.closest(SPRING_OVER)) return 2;
      return 1; // FILTER_ACCEPT
    },
  });
  for (let n = gaa.nextNode(); n; n = gaa.nextNode()) ud.push(n);
  return ud;
}

// Bevar mellemrum før og efter, så "se <a>kilden</a> her" ikke bliver til "se<a>kilden</a>her".
export function medKanter(original, oversat) {
  const foer = original.match(/^\s*/)[0];
  const efter = original.match(/\s*$/)[0];
  return foer + String(oversat).trim() + efter;
}
