// Søgning på værktøjssiden (28/12-2026): man skriver, hvad man vil lave, og får værktøjerne i rækkefølge.
// Forskellen til soeg.mjs (hele sitet): her er der kun ca. 100 værktøjer, så de bedste træf vises først,
// og ét ord, der ikke passer, giver ikke nul resultater.
import { lavSoegning } from './soeg.mjs';

const { norm, ord, afstand, loftFor } = lavSoegning();
// Ord, folk skriver, uden at de siger noget om opgaven
const STOEJ = new Set('make need want tool tools free online app website-tool please something someone new way find help create generate generator checker calculator converter check calculate convert'.split(' '));

const felt = (s) => norm(s).split(' ').map((o) => o.replace(/^\.+|\.+$/g, '')).filter(Boolean);
/** v: { id, titel, ord, desc } */
export const lavIndeks = (liste) => liste.map((v) => ({ id: v.id, titelNorm: felt(v.titel).join(' '), felter: [[felt(v.titel), 10], [felt(v.ord), 6], [felt(v.desc), 3]] }));

// Hvor godt et søgeord passer til et ord: 1 = ens, 0,8 = begynder ens (image/images, small/smaller), 0 = nej
function lighed(s, o) {
  if (s === o) return 1;
  if (s.length >= 3 && o.startsWith(s)) return 0.8;
  if (o.length >= 3 && s.startsWith(o) && s.length - o.length <= (o.length >= 5 ? 3 : 1)) return 0.7;
  return 0;
}
const bedst = (s, felter, f) => { let b = 0; for (const [ordene, vaegt] of felter) for (const o of ordene) { const p = f(s, o) * vaegt; if (p > b) b = p; } return b; };

/** Returnerer id'er, bedste først. Tom søgning giver null (= vis alt). */
export function findVaerktoejer(q, indeks) {
  const alle = ord(q).map((o) => o.replace(/^\.+|\.+$/g, '')).filter(Boolean);
  if (!alle.length) return norm(q).trim() ? [] : null;
  const vigtige = alle.filter((o) => !STOEJ.has(o));
  const soeg = vigtige.length ? vigtige : alle;
  const point = indeks.map(() => ({ sum: 0, ramt: 0 }));
  for (const s of soeg) {
    let p = indeks.map((v) => bedst(s, v.felter, lighed));
    // Mens man skriver: "p" og "im" begynder på noget
    if (s.length < 3 && !p.some(Boolean)) p = indeks.map((v) => bedst(s, v.felter, (a, o) => (o.startsWith(a) ? 0.5 : 0)));
    // Stavefejl prøves kun, når ordet ikke findes noget sted
    if (!p.some(Boolean) && loftFor(s)) p = indeks.map((v) => bedst(s, v.felter, (a, o) => (o.length >= 4 && afstand(a, o, loftFor(a)) <= loftFor(a) ? 0.5 : 0)));
    p.forEach((x, i) => { if (x) { point[i].sum += x; point[i].ramt++; } });
  }
  const mest = Math.max(...point.map((p) => p.ramt));
  if (!mest || mest / soeg.length < 0.5) return [];
  const hel = felt(q).join(' ');
  // Støjordene afgør kun rækkefølgen: "password generator" skal vise generatoren først
  return indeks.map((v, i) => ({ id: v.id, i, ramt: point[i].ramt, sum: point[i].sum + (v.titelNorm.includes(hel) ? 10 : 0) + (vigtige.length ? alle.filter((o) => STOEJ.has(o)).reduce((n, o) => n + bedst(o, [v.felter[0]], lighed) / 3, 0) : 0) }))
    .filter((v) => v.ramt === mest).sort((a, b) => b.sum - a.sum || a.i - b.i).map((v) => v.id);
}
