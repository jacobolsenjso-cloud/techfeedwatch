// Regnestykket til Website Value Calculator (28/12-2026). Alle beløb er brugerens egne; intet hentes om andres sites.
// Metode: overskud de sidste 12 måneder x et gangetal.
const pos = (v) => Math.max(0, Number(v) || 0);

// Gennemsnitlige salgspriser hos Empire Flippers, sidste 12 måneder, som gange årligt overskud.
// Læst 28/12-2026 på https://empireflippers.com/valuation-tool/. Ret tal og dato sammen, og sæt `updated` i tools.ts.
export const GANGETAL = [
  { id: 'distressed', navn: 'Distressed', gange: 1.1 },
  { id: 'typical', navn: 'Typical', gange: 2.2 },
  { id: 'premium', navn: 'Premium', gange: 2.4 },
];
export const GANGETAL_TJEKKET = '2026-12-28';
export const GANGETAL_KILDE = 'https://empireflippers.com/valuation-tool/';
// Mindste årlige overskud for at blive solgt dér. Under det passer gennemsnittene dårligere.
export const MINDSTE_AARSOVERSKUD = 24000;
export const GANGE_MIN = 1, GANGE_MAX = 5;

// indtaegt, udgift og loen = $ pr. md.; engang = $ i alt de sidste 12 måneder.
// Løn og engangsudgifter er med i udgifterne og lægges tilbage, fordi en køber ikke overtager dem.
export function sitevaerdi({ indtaegt, udgift = 0, loen = 0, engang = 0, gange = 2.2, ekstra = 100 }) {
  const aarUdgift = pos(udgift) * 12;
  const oensket = pos(loen) * 12 + pos(engang);
  const tilbage = Math.min(oensket, aarUdgift); // man kan ikke lægge mere tilbage, end man har brugt
  const overskud = pos(indtaegt) * 12 - aarUdgift + tilbage;
  const g = Math.min(GANGE_MAX, Math.max(GANGE_MIN, Number(gange) || GANGE_MIN));
  const kan = overskud > 0;
  return {
    overskud, tilbage, forMeget: oensket > aarUdgift, gange: g,
    vaerdi: kan ? overskud * g : null, // null = metoden kan ikke give et tal uden overskud
    typer: GANGETAL.map((t) => ({ ...t, vaerdi: kan ? overskud * t.gange : null })),
    ekstraVaerdi: pos(ekstra) * 12 * g,
    tilbagebetaling: Math.round(12 * g), // måneder, hvis overskuddet holder sig
    lille: kan && overskud < MINDSTE_AARSOVERSKUD,
  };
}

// Det, der flytter gangetallet. ja = styrke, nej = det næste at gøre. Ingen karakter og ingen vægte.
export const TJEKLISTE = [
  { id: 'bevis', tekst: 'I can show 12 months of income and costs', ja: '12 months of numbers to show', nej: 'Collect 12 months of income and costs, month by month. Buyers want proof.' },
  { id: 'udvikling', tekst: 'Profit is steady or growing', ja: 'Steady or growing profit', nej: 'Find out why profit is falling or jumping, and be ready to explain it.' },
  { id: 'indtaegter', tekst: 'The money comes from more than one source', ja: 'More than one source of income', nej: 'Add a second source of income, so one lost partner does not end the business.' },
  { id: 'trafik', tekst: 'Visitors come from more than one place', ja: 'More than one source of visitors', nej: 'Build a second source of visitors, such as email or direct visits, next to search.' },
  { id: 'tid', tekst: 'It runs on a few hours a week, with written steps', ja: 'Runs on few hours, with written steps', nej: 'Write down how the work is done, so another person can take over.' },
  { id: 'flyt', tekst: 'Content, accounts and email list can move to a buyer', ja: 'Everything can move to a buyer', nej: 'Check that the domain, content, accounts and email list are in your name and can be moved.' },
];
