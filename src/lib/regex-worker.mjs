// Web Worker til /tools/regex-tester. Et mønster som (a+)+ kan tage minutter på en lang tekst
// ("catastrophic backtracking"). Kører det her, kan siden stoppe workeren efter GRAENSER.tidMs
// i stedet for at fryse browserfanen.
import { findMatch, erstat } from './regex-tester.mjs';

self.onmessage = (e) => {
  const { id, monster, flag, tekst, erstatning } = e.data;
  // Siden starter først uret her. Ellers tæller ventetiden på at hente koden med, og et godt mønster får skylden.
  self.postMessage({ id, start: true });
  const r = findMatch(monster, flag, tekst);
  const e2 = erstatning === null ? null : erstat(monster, flag, tekst, erstatning);
  self.postMessage({ id, ...r, erstattet: e2 && !e2.fejl ? e2.resultat : null });
};
