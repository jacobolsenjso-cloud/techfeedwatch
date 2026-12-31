// Delebilledet til en artikel (31/12-2026, Jacob): artiklens eget billede med titlen nederst.
//
// To billeder pr. artikel, med vilje:
//   /og/<slug>.jpg                 uden titel. Bruges i schema (det billede, Google vælger ud fra) og i RSS.
//   /delekort/artikler/<slug>.jpg  med titel. Bruges i og:image, altså når nogen deler linket.
// Google fraråder tekst på det billede, søgningen bruger ("avoid ... an image with text"), og schema peger derfor på det rene.
//
// Kortet laves af lav-artikelkort.mjs under bygningen ud fra titlen, som den er nu. En ændret titel giver derfor et nyt
// kort af sig selv, og robotten skal intet gøre. Teksten er former (src/lib/skrift.mjs), ikke en installeret skrift.
import { emneFarve } from '../../og-card.mjs';
import { ikonIndhold, FARVER } from './logo.mjs';
import { tekst, linjer, bredde } from './skrift.mjs';

const W = 1200, H = 630, KANT = 56;

// Største skrift, hvor titlen fylder højst det antal linjer, der står ud for
function titelLinjer(titel, trin) {
  for (const [str, maks] of trin) {
    const l = linjer(titel, W - 2 * KANT, str, 800, -0.022);
    if (l.length <= maks) return { str, l };
  }
  const str = trin.at(-1)[0], l = linjer(titel, W - 2 * KANT, str, 800, -0.022).slice(0, trin.at(-1)[1]);
  return { str, l: [...l.slice(0, -1), `${l.at(-1)}…`] };
}
// Titel, emne og logo. Emnet står nederst til venstre, fordi X lægger sit eget lille mærke netop dér.
function bund({ titel, emne }, farve, trin) {
  const { str, l } = titelLinjer(titel, trin), hoejde = str * 1.13, bund1 = 528;
  const watch = bredde('Watch', 28, 500, -0.01), feed = bredde('TechFeed', 28, 800, -0.01), x = W - KANT - watch - feed - 1;
  return l.map((t, i) => tekst(t, { x: KANT, y: Math.round(bund1 - (l.length - 1 - i) * hoejde), str, sp: -0.022 })).join('') +
    `<rect x="0" y="${H - 8}" width="${W}" height="8" fill="${farve}"/>` +
    (emne ? `<circle cx="${KANT + 7}" cy="581" r="7" fill="${farve}"/>${tekst(emne, { x: KANT + 26, y: 590, str: 26, vaegt: 650, farve: '#cbd5e1' })}` : '') +
    `<svg x="${(x - 48).toFixed(1)}" y="562" width="38" height="38" viewBox="0 0 90 90">${ikonIndhold({ id: 'akIkon' })}</svg>` +
    tekst('TechFeed', { x, y: 591, str: 28, sp: -0.01 }) + tekst('Watch', { x: x + feed, y: 591, str: 28, vaegt: 500, sp: -0.01 });
}
const svg = (indhold) => Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${indhold}</svg>`);

// Laget, der lægges oven på artiklens billede. Nederst er det helt tæt, så billedets eget lille mærke ikke skinner igennem.
export function lagSvg({ titel, emne }) {
  const trin = [[62, 1], [60, 2], [54, 2], [50, 3], [44, 3]];
  const { str, l } = titelLinjer(titel, trin), top = 528 - (l.length - 1) * str * 1.13 - str;
  const p = (y) => (Math.max(0, y) / H).toFixed(3);
  const stop = (y, o) => `<stop offset="${p(y)}" stop-color="${FARVER.blaek}" stop-opacity="${o}"/>`;
  return svg(`<defs><linearGradient id="akSkygge" x1="0" y1="0" x2="0" y2="1">${stop(top - 150, 0)}${stop(top - 60, 0.42)}${stop(top + 10, 0.8)}${stop(top + 90, 0.93)}${stop(560, 0.99)}${stop(H, 1)}</linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#akSkygge)"/>${bund({ titel, emne }, emneFarve(emne), trin)}`);
}
// Artikler uden eget billede: titlen er billedet. Baggrunden er logoets tre nyhedslinjer i emnets farve.
export function udenBilledeSvg({ titel, emne }) {
  const farve = emneFarve(emne);
  const streg = (x, y, b, o) => `<rect x="${x}" y="${y}" width="${b}" height="54" rx="27" fill="${farve}" opacity="${o}"/>`;
  return svg(`<defs><linearGradient id="akBund" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${FARVER.blaek}"/><stop offset="1" stop-color="#14204a"/></linearGradient>
<radialGradient id="akGloed" cx="0.86" cy="0.12" r="0.75"><stop offset="0" stop-color="${farve}" stop-opacity="0.42"/><stop offset="1" stop-color="${farve}" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#akBund)"/><rect width="${W}" height="${H}" fill="url(#akGloed)"/>
${streg(790, 62, 470, 0.5)}${streg(900, 138, 380, 0.34)}${streg(700, 214, 580, 0.2)}<circle cx="740" cy="89" r="22" fill="${farve}"/>
${bund({ titel, emne }, farve, [[84, 2], [78, 3], [70, 3], [62, 4]])}`);
}
