// Brain-check (Jacobs ja 17/12-2026): artikler, hvis fakta er ældre end ca. 6 måneder, kommer forrest i
// omskrivningskøen - også de nye (recipe: 3), som ellers aldrig kommer i køen. Fakta-alderen er den seneste af
// date (artiklens egen dato), rewrittenAt og factChecked. IKKE publishedAt: det er videoens dato på YouTube
// (rettet 17/12-2026 - første udgave brugte publishedAt og ramte 5 artikler, der var skrevet i okt.-nov.). En omskrivning sætter rewrittenAt (add-video.mjs), så artiklen
// falder ud af Brain-check af sig selv, når Jacob har godkendt den nye udgave.
// Loft: højst MAKS_BRAIN pr. kørsel, så Brain-check ikke skubber oprydningen af de gamle artikler ud af køen,
// når mange nye artikler bliver 6 måneder gamle på samme tid. Koster intet ekstra: bruger onsdagens pladser.
export const BRAIN_MAANEDER = 6;
export const MAKS_BRAIN = 1;

const felt = (raw, navn) => raw.match(new RegExp(`^${navn}:\\s*"?([^"\\r\\n]*)`, 'm'))?.[1]?.trim() || '';

// Seneste dato, artiklens fakta blev skrevet eller tjekket. '' = ingen dato (tæller ikke som forældet).
export function faktaDato(raw) {
  return ['date', 'rewrittenAt', 'factChecked'].map((n) => felt(raw, n)).filter((d) => !Number.isNaN(Date.parse(d))).sort().at(-1) || '';
}

export function graense(nu = new Date(), maaneder = BRAIN_MAANEDER) {
  const g = new Date(nu); g.setUTCMonth(g.getUTCMonth() - maaneder); return g.toISOString();
}

export const erForaeldet = (dato, nu = new Date()) => Boolean(dato) && dato < graense(nu);

// Vælg op til `antal` fra den ordnede kø, men højst `maksBrain` med a.brain. De sprungne bliver i køen til næste gang.
export function udvaelg(koe, antal, maksBrain = MAKS_BRAIN) {
  const ud = []; let brain = 0;
  for (const a of koe) {
    if (ud.length >= antal) break;
    if (a.brain) { if (brain >= maksBrain) continue; brain++; }
    ud.push(a);
  }
  return ud;
}
