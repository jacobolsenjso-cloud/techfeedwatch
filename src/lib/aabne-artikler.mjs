// Lister og "relaterede" viser kun artikler, der er åbne for Google (Jacobs ja 28/11-2026).
//
// Hvorfor: målt 28/11 havde Google aldrig besøgt 76 af 104 åbne artikler, mens 6 af 16 artikel-links på en åben
// artikel (og 49 af 108 i biblioteket) gik til artikler, vi selv har lukket med noindex (src/lib/noindex-gamle.mjs).
// De lukkede kan stadig læses, findes i søgningen og i månedsarkivet. Når en artikel omskrives (recipe: 3),
// kommer den selv tilbage i listerne ved næste byg.
import { venterPaaOmskrivning } from './noindex-gamle.mjs';
import { INDEX_GRAENSE } from './emner.mjs';

const slugAf = (v) => v.file.split(/[\\/]/).pop().replace(/\.md$/, '');

// v = artikel fra import.meta.glob (.file + .frontmatter). Shorts styres for sig og regnes som åbne her.
export const erAaben = (v) => !venterPaaOmskrivning(v.frontmatter, slugAf(v));

export const kunAabne = (videos) => videos.filter(erAaben);

// Emnesider: er der nok åbne artikler til en fuld side (samme grænse som indekseringen), vises kun dem. Ellers de
// åbne først og de lukkede bagefter, så et lille emne ikke bliver en tom side eller mister sin plads i Google.
export function tilEmneside(videos) {
  const aabne = kunAabne(videos);
  if (aabne.filter((v) => !v.frontmatter.isShort).length >= INDEX_GRAENSE) return aabne;
  return [...aabne, ...videos.filter((v) => !erAaben(v))];
}
