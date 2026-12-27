// Valg af forslag på artikelsiden (Jacobs ja 27/12-2026): "Related articles", "People also ask" og "Up next".
//
// Hvorfor: ét fælles emne var nok til at komme med, og de nyeste vandt. "AI & Tech" står på næsten halvdelen af
// artiklerne, så en artikel om automation foreslog SEO og videoredigering. Listerne kendte heller ikke hinanden.
// Nu: et sjældent fælles emne tæller mere end et bredt, samme hovedemne tæller ekstra, og fælles ord i
// overskriften skiller resten. Står to lige, afgør en fast hash, så linkene spredes over hele arkivet, men
// valget er ens ved hver bygning.
import { faellesOrd } from './question.mjs';

export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// Hvor meget et emne siger om en artikel: 0 = står på alle, højere = mere sjældent.
export function emneVaegt(artikler) {
  const antal = new Map();
  for (const a of artikler) for (const t of new Set(a.tags)) antal.set(t, (antal.get(t) || 0) + 1);
  return (t) => Math.log(artikler.length / (antal.get(t) || 1));
}

// artikel og kandidater: { slug, titel, tags }. Bedste først. Kandidater uden fælles emne kommer til sidst (antal: 0),
// så et lille emne stadig kan fylde sine rækker.
export function rangér(artikel, kandidater, vaegt = emneVaegt(kandidater)) {
  return kandidater
    .filter((k) => k.slug !== artikel.slug)
    .map((k) => {
      const faelles = k.tags.filter((t) => artikel.tags.includes(t));
      const sammeHoved = k.tags[0] && k.tags[0] === artikel.tags[0];
      const point = faelles.reduce((s, t) => s + vaegt(t), 0) + (sammeHoved ? 1 + vaegt(k.tags[0]) : 0)
        + 0.5 * Math.min(3, faellesOrd(artikel.titel, k.titel));
      return { k, antal: faelles.length, point, h: hash(`${artikel.slug}|${k.slug}`) };
    })
    .sort((a, b) => ((b.antal > 0) - (a.antal > 0)) || (b.point - a.point) || (b.h - a.h))
    .map((x) => ({ ...x.k, antal: x.antal }));
}

// De næste n, som ikke allerede er vist på siden. Husker dem i "brugt", så næste liste springer dem over.
export function tag(liste, n, brugt) {
  const valgt = liste.filter((k) => !brugt.has(k.slug)).slice(0, n);
  for (const k of valgt) brugt.add(k.slug);
  return valgt;
}
