// Værktøjer andre sider må indsætte (22/12-2026, Jacobs ja til "links udefra", punkt A).
// Indsæt-siden ligger på /embed/<slug>/ og viser kun værktøjet: ingen menu, annoncer eller Analytics,
// noindex og canonical til /tools/<slug>/. Koden, folk kopierer, har et almindeligt link tilbage til
// værktøjet under rammen - det er det link, Google tæller (indhold i en iframe tæller ikke som link).
// `hoejde`: rammens højde i px, målt 22/12-2026 ved 760 px bredde (indhold til og med linket i bunden).
// AI Token og Compound er længere (sammenligningstabel / årstabel); der ruller tabellen inde i rammen.
export const EMBED_VAERKTOEJER = {
  'word-counter': { hoejde: 800 },
  'ai-token-calculator': { hoejde: 1000 },
  'percentage-calculator': { hoejde: 720 },
  'contrast-checker': { hoejde: 560 },
  'password-generator': { hoejde: 760 },
  'compound-calculator': { hoejde: 900 },
  'loan-calculator': { hoejde: 600 },
  'case-converter': { hoejde: 780 },
};
export const EMBED_SLUGS = Object.keys(EMBED_VAERKTOEJER);
