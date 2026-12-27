// Regnestykket til Earnings Calculator (27/12-2026). Alle tal er brugerens egne; intet hentes fra YouTube eller Google,
// og værktøjet viser ingen gennemsnit for andre (YouTubes API-regler forbyder egne nøgletal ud fra deres data).
const pos = (v) => Math.max(0, Number(v) || 0);

// visninger pr. md., annonceRpm = $ pr. 1.000 visninger, klikPct = % der klikker på et affiliate-link,
// koebPct = % af klikkene der køber, provision = $ pr. salg, fast = anden indtægt pr. md., udgift pr. md.
export function indtjening({ visninger, annonceRpm, klikPct = 0, koebPct = 0, provision = 0, fast = 0, udgift = 0, vaekstPct = 0, maal = 0 }) {
  const v = pos(visninger); const f = pos(fast); const u = pos(udgift);
  const annoncePr1000 = pos(annonceRpm);
  const affiliatePr1000 = 1000 * (Math.min(100, pos(klikPct)) / 100) * (Math.min(100, pos(koebPct)) / 100) * pos(provision);
  const pr1000 = annoncePr1000 + affiliatePr1000;
  const annoncer = (v / 1000) * annoncePr1000;
  const affiliate = (v / 1000) * affiliatePr1000;
  const iAlt = annoncer + affiliate + f;
  const g = 1 + Math.max(-100, Number(vaekstPct) || 0) / 100;
  const maaneder = Array.from({ length: 12 }, (_, i) => {
    const vis = v * g ** i;
    const ind = (vis / 1000) * pr1000 + f;
    return { maaned: i + 1, visninger: vis, indtaegt: ind, rest: ind - u };
  });
  const mangler = pos(maal) + u - f;
  return {
    annoncer, affiliate, fast: f, iAlt, udgift: u, rest: iAlt - u, pr1000, maaneder,
    aar: maaneder.reduce((s, m) => s + m.indtaegt, 0), aarRest: maaneder.reduce((s, m) => s + m.rest, 0),
    // Visninger pr. måned der skal til, før målet er nået efter udgifter. null = kan ikke nås med de tal.
    maalVisninger: pos(maal) ? (mangler <= 0 ? 0 : pr1000 > 0 ? Math.ceil((mangler / pr1000) * 1000 - 1e-6) : null) : undefined,
  };
}
