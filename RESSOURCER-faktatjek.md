# Ressourcer til faktatjek og kilder

Gemt 13/12-2026 (Jacobs ja). Udvalgt fra en liste med 50 "skjulte" websider. Kun det, der kan bruges på techfeedwatch.com, er med.
**Bygget 14/12-2026:** forskningstjekket med [OpenAlex](https://openalex.org) (`src/lib/forskning.mjs`). Det afløser Unpaywall (deres søgning lukkede 18/9-2026), Semantic Scholar (dele af data er CC BY-NC, ikke til kommerciel brug) og DOAJ. OpenAlex er CC0 og kræver ingen nøgle til opslag på ét studie. Resten er ikke bygget. Hvert punkt bygges som sin egen PR med Jacobs ja, **efter** trin 1 og 2 med Claude som skribent.
Licens og vilkår for hvert API tjekkes, før det bygges ind.

## 1. Til robotten: faktatjek og kilder

| Side | Hvad den kan | Brug på techfeedwatch | Prioritet |
|---|---|---|---|
| [web.archive.org](https://web.archive.org) (Wayback Machine) | Arkivkopier af websider, gratis API | Døde kildelinks peger på arkivkopien i stedet for at blive 404. Beskytter de 445 sider mod døde links | 1 |
| [unpaywall.org](https://unpaywall.org) | Finder den gratis, lovlige udgave af en forskningsartikel ud fra DOI, gratis API | Kontrollanten læser selve studiet i stedet for en omtale af det | 2 |
| [semanticscholar.org](https://www.semanticscholar.org) | Søgning i forskning med antal citationer, gratis API | Robotten foretrækker velciterede studier frem for tilfældige | 2 |
| [doaj.org](https://doaj.org) | Liste over seriøse open access-tidsskrifter, API | Sortere tvivlsomme tidsskrifter fra som kilder | 3 |
| [wolframalpha.com](https://www.wolframalpha.com) | Beregninger og faktaopslag | Kun hvis licensen tillader kommerciel brug | 4 |

**Næste:** arkiv-links til døde kilder (14/12: 3 døde af 897, alle i artiklen om løn i cybersikkerhed).

## 2. Til Jacob: manuelle værktøjer

| Side | Brug |
|---|---|
| [tineye.com](https://tineye.com) | Find hvor et billede stammer fra (omvendt billedsøgning) |
| [archive.ph](https://archive.ph) | Gem en kildeside, før den bliver ændret |
| [consensus.app](https://consensus.app) | AI-svar baseret på forskning (delvis betalt) |
| [elicit.com](https://elicit.com) | AI-forskningsassistent (delvis betalt) |
| [connectedpapers.com](https://www.connectedpapers.com) | Se hvilke studier der hænger sammen |
| [similarsites.com](https://www.similarsites.com) | Find konkurrenter til techfeedwatch |

## 3. Idéer til artikler og værktøjer

| Side | Idé | Note |
|---|---|---|
| [alternativeto.net](https://alternativeto.net) | Artikler som "X alternatives" og "free alternative to X" | Stort søgeområde. Kan komme ind i robottens emnevalg |
| [virustotal.com](https://www.virustotal.com) | Værktøj: "is this link safe?" | Deres gratis API må ikke bruges kommercielt, så der skal findes en anden datakilde |
| [remove.bg](https://www.remove.bg) | Værktøj: fjern baggrund i browseren | Populært, men tungt at bygge |
| [downdetector.com](https://downdetector.com) | "Is X down"-sider | Kræver live data. Ikke nu |

## 4. Findes allerede på techfeedwatch

| Fra listen | Vores værktøj |
|---|---|
| haveibeenpwned.com | /tools/password-leak-checker |
| regex101.com | /tools/regex-tester |
| explainshell.com | /tools/command-explainer |
| carbon.now.sh, ray.so | /tools/code-to-image |
| squoosh.app | /tools/image-compressor |
| jsonformatter.org, codebeautify.org | /tools/json-formatter, /tools/xml-formatter, /tools/css-formatter |
| smallpdf.com, ilovepdf.com | /tools/merge-pdf, /tools/split-pdf |

## 5. Fravalgt (kan ikke bruges til techfeedwatch)

Radio og musik (radio.garden, everynoise, tunefind, musicforprogramming, mynoise, coffitivity), bøger og kurser (gutenberg, openlibrary, openstax, openculture), midlertidig e-mail og filer (temp-mail, 10minutemail, privnote, file.io), mockups (shots.so, smartmockups), unscreen, cleanup.pictures, photopea, raindrop, justwatch, summarize.tech (robotten har egne transskripter), phind, fast.com (kræver server), scispace.
