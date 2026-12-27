// Fælles søgeregel for søgesiden og forslagene i topbaren/forsiden (16/12-2026, Jacobs ja til fejlpakken).
// Før skulle HVERT ord stå i teksten, også "how" og "to", og én stavefejl gav 0 resultater:
// "how to learn python" og "quantm computing" fandt intet.
//
// Nu:
// 1. Fyldord ("how", "to", "what", "the" ...) springes over, medmindre søgningen KUN består af fyldord.
// 2. Et ord, der står ordret et sted på sitet, skal stå ordret i resultatet (som før - ingen ekstra støj).
// 3. Et ord, der ikke står nogen steder, må passe med én stavefejl (5-8 bogstaver) eller to (9+).
//
// Koden kører i browseren som tekst (se soegKilde nederst), så fabrikken må ikke bruge imports.
export function lavSoegning() {
  const FYLD = new Set(('a an and are as at be best by can could do does for from get go how i if in into is it its me my ' +
    'of on or should than that the their there this to use used using vs was what when where which who why will with ' +
    'you your').split(' '));
  const norm = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9#+.]+/g, ' ');

  // Søgeordene: fyldord ud, medmindre der så intet er tilbage.
  const ord = (q) => {
    const alle = norm(q).split(' ').filter(Boolean);
    const rigtige = alle.filter((w) => !FYLD.has(w));
    return rigtige.length ? rigtige : alle;
  };

  // Afstand mellem to ord (antal bogstaver, der skal ændres), stopper tidligt over loftet.
  const afstand = (a, b, loft) => {
    if (Math.abs(a.length - b.length) > loft) return loft + 1;
    let forrige = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const nu = [i];
      let mindst = i;
      for (let j = 1; j <= b.length; j++) {
        nu[j] = Math.min(forrige[j] + 1, nu[j - 1] + 1, forrige[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (nu[j] < mindst) mindst = nu[j];
      }
      if (mindst > loft) return loft + 1;
      forrige = nu;
    }
    return forrige[b.length];
  };
  const loftFor = (w) => (w.length >= 9 ? 2 : w.length >= 5 ? 1 : 0);

  const ordCache = new Map();
  const tekstOrd = (h) => { let s = ordCache.get(h); if (!s) { s = h.split(' ').filter(Boolean); if (ordCache.size > 3000) ordCache.clear(); ordCache.set(h, s); } return s; };

  // Bygger en test for én søgning. alleTekster = alt, der kan findes (til at afgøre, om et ord står ordret nogen steder).
  const matcher = (q, alleTekster) => {
    const w = ord(q);
    const normTekster = alleTekster.map(norm);
    const regler = w.map((o) => {
      const loft = loftFor(o);
      const ordret = loft === 0 || normTekster.some((t) => t.includes(o));
      return ordret
        ? (h) => h.includes(o)
        : (h) => h.includes(o) || tekstOrd(h).some((t) => afstand(o, t, loft) <= loft);
    });
    const test = (tekst) => { const h = norm(tekst); return regler.every((r) => r(h)); };
    test.ord = w;
    return test;
  };

  return { norm, ord, matcher, afstand, loftFor };
}

// Samme kode som tekst, så layoutet kan lægge den ind i siden (window.tfwSoeg) uden et ekstra script.
export const soegKilde = `(${lavSoegning.toString()})()`;
