// En næsten færdig artikel kasseres ikke (30/11-2026, Jacobs "Ja, lav 1-4"). Ren funktion: intet net, ingen pakker.
//
// Målt natten til 30/11: 3 artikler blev skrevet og betalt og så smidt ud for 1-3 sætninger eller ét ubesvaret
// delspørgsmål. Intet går live uden Jacobs Godkend, så små rester vises nu som advarsler på /godkend i stedet.
// Er der mange, er artiklen ikke næsten færdig - så stoppes den som før (før de dyreste trin).
// Grænserne er: [advarsel fra, stop fra].
export const REST = { laeser: [3, 7], ubesvarede: [1, 3], reklame: [1, 3], ensidige: [3, 6], ord: [0, 3] };

const liste = (a) => a.map((s) => `"${String(s).slice(0, 110)}"`).join(' · ');
export function vurderRest({ laeser = [], ubesvarede = [], reklame = [], ensidige = [], ordPrSaetning = 0, ordStop = Infinity } = {}) {
  const advarsler = [], stop = [];
  const maal = (navn, n, tekst) => { const [a, s] = REST[navn]; if (n >= s) stop.push(tekst); else if (n >= a) advarsler.push(tekst); };
  maal('laeser', laeser.length, `${laeser.length} sætninger, en læser snubler over: ${liste(laeser.map((x) => x?.saetning ?? x))}`);
  maal('ubesvarede', ubesvarede.length, `${ubesvarede.length} spørgsmål, artiklen ikke svarer på: ${liste(ubesvarede.map((x) => x?.spoergsmaal ?? x))}`);
  maal('reklame', reklame.length, `${reklame.length} sætning(er), der lyder som reklame: ${liste(reklame)}`);
  maal('ensidige', ensidige.length, `${ensidige.length} ensidige sætninger: ${liste(ensidige)}`);
  if (ordPrSaetning > ordStop + REST.ord[1]) stop.push(`${ordPrSaetning} ord pr. sætning (højst ${ordStop})`);
  else if (ordPrSaetning > ordStop) advarsler.push(`Lange sætninger: ${ordPrSaetning} ord i snit (målet er højst ${ordStop})`);
  return { advarsler, stop: stop.length ? stop.join(' · ') : '' };
}
