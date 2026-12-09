// Emneværn (trin 2a, 9/12-2026, Jacobs arbejdsplan for Google).
// En omskrivning (add-video.mjs --erstat) beholder artiklens URL. Skifter den emne, lover
// URL'en og den gamle titel noget andet end siden handler om - målt 9/12: 41 af 105 åbne
// artikler har en slug, der ikke længere passer til titlen. Reglen i planen: en omskrivning
// må ikke skifte emne; et nyt emne er en ny artikel med ny URL (og 301 fra den gamle).
//
// Tjekket er bevidst groft og billigt (ingen modelkald): det nye (spørgsmål eller titel)
// skal dele mindst MIN_FAELLES indholdsord med den gamle titel + slug. "ai" tæller ikke: det
// står i det meste på sitet og siger intet om emnet (alibaba-...-ai-powerhouse blev til
// "Enterprise AI Reshapes Market Competition"). Målt 9/12 på de 138 artikler i
// omskrivningskøen: alle deres spørgsmål deler 1-6 ord, så værnet stopper ingen af dem -
// kun rene emneskift, ikke en ny vinkel på samme emne.

export const MIN_FAELLES = 1;

const STOP = new Set(('a an the and or of to in on for with is are was be can do does did how what why when which who ' +
  'your you it its vs from at by as this that should i my we our will not no more most best really actually still today ' +
  'explained guide new about into than their them they s ai').split(' '));

// Indholdsord: små bogstaver, uden stopord, med en simpel ental-form (agents -> agent, technologies -> technology).
// To-bogstavsord tæller med, for "vr" og "ar" bærer ofte hele emnet.
export function indholdsord(tekst) {
  return new Set(String(tekst || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ')
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(/ies$/, 'y').replace(/(?<!s)s$/, '')));
}

// { skift, faelles }: skift = true, når det nye deler færre end MIN_FAELLES ord med det gamle.
// Uden gammel titel og slug kan intet måles, og så stoppes intet.
export function emneskift(nyt, { titel = '', slug = '' } = {}) {
  const gammel = new Set([...indholdsord(titel), ...indholdsord(String(slug).replace(/-/g, ' '))]);
  if (!gammel.size) return { skift: false, faelles: [] };
  const faelles = [...indholdsord(nyt)].filter((w) => gammel.has(w));
  return { skift: faelles.length < MIN_FAELLES, faelles };
}
