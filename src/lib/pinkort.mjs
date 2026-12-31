// Det lodrette billede til Pinterest (31/12-2026, Jacob valgte udgave A): artiklens eget billede øverst, titlen nedenunder.
//
//   /delekort/pin/<slug>.jpg   1000x1500 (2:3, som Pinterest anbefaler). Bruges kun i RSS-feedet, som Pinterest laver pins af.
//
// Laves af lav-artikelkort.mjs under bygningen, ligesom det vandrette delebillede (artikelkort.mjs).
import { emneFarve } from '../../og-card.mjs';
import { ikonIndhold, FARVER } from './logo.mjs';
import { tekst, linjer, bredde } from './skrift.mjs';

export const PIN_B = 1000, PIN_H = 1500;
export const FOTO_H = 900; // så højt er billedet øverst
const KANT = 64, BUND = 1310; // sidste titellinje står her
const MAKS = 6; // linjer

function titelLinjer(titel) {
  let str = 96, l;
  for (; str >= 60; str -= 4) {
    l = linjer(titel, PIN_B - 2 * KANT, str, 800, -0.022);
    if (l.length <= (str > 76 ? 5 : MAKS)) return { str, l };
  }
  str = 60;
  return { str, l: l.length > MAKS ? [...l.slice(0, MAKS - 1), `${l[MAKS - 1]}…`] : l };
}
function bund({ titel, emne }, farve) {
  const { str, l } = titelLinjer(titel), hoejde = str * 1.12;
  const watch = bredde('Watch', 40, 500, -0.01), feed = bredde('TechFeed', 40, 800, -0.01), x = PIN_B - KANT - watch - feed;
  // Et langt emne må ikke løbe ind i logoet
  let es = 36;
  while (es > 20 && bredde(emne || '', es, 650) > x - 90 - (KANT + 34)) es -= 2;
  return l.map((t, i) => tekst(t, { x: KANT, y: Math.round(BUND - (l.length - 1 - i) * hoejde), str, sp: -0.022 })).join('') +
    `<rect x="0" y="${PIN_H - 12}" width="${PIN_B}" height="12" fill="${farve}"/>` +
    (emne ? `<circle cx="${KANT + 10}" cy="1409" r="10" fill="${farve}"/>${tekst(emne, { x: KANT + 34, y: 1421, str: es, vaegt: 650, farve: '#cbd5e1' })}` : '') +
    `<svg x="${(x - 66).toFixed(1)}" y="1382" width="52" height="52" viewBox="0 0 90 90">${ikonIndhold({ id: 'pinIkon' })}</svg>` +
    tekst('TechFeed', { x, y: 1421, str: 40, sp: -0.01 }) + tekst('Watch', { x: x + feed, y: 1421, str: 40, vaegt: 500, sp: -0.01 });
}
const svg = (indhold) => Buffer.from(`<svg width="${PIN_B}" height="${PIN_H}" xmlns="http://www.w3.org/2000/svg">${indhold}</svg>`);

// Laget oven på billedet. Billedets eget mærke "AI-generated" ryger ud, når siderne skæres af, så det sættes på igen her.
export function pinLagSvg({ titel, emne }) {
  const { str, l } = titelLinjer(titel), top = BUND - (l.length - 1) * str * 1.12 - str;
  const p = (y) => (Math.max(0, y) / PIN_H).toFixed(3), taet = Math.min(FOTO_H - 10, top + 90);
  const stop = (y, o) => `<stop offset="${p(y)}" stop-color="${FARVER.blaek}" stop-opacity="${o}"/>`;
  const maerke = 'AI-generated', mb = bredde(maerke, 24, 650);
  return svg(`<defs><linearGradient id="pinSkygge" x1="0" y1="0" x2="0" y2="1">${stop(taet - 330, 0)}${stop(taet - 90, 0.8)}${stop(taet, 1)}${stop(PIN_H, 1)}</linearGradient></defs>
<rect width="${PIN_B}" height="${PIN_H}" fill="url(#pinSkygge)"/>
<rect x="32" y="32" width="${(mb + 36).toFixed(1)}" height="44" rx="22" fill="${FARVER.blaek}" opacity="0.72"/>${tekst(maerke, { x: 50, y: 62, str: 24, vaegt: 650 })}
${bund({ titel, emne }, emneFarve(emne))}`);
}
// Artikler uden eget billede: logoets tre nyhedslinjer i emnets farve
export function pinUdenBilledeSvg({ titel, emne }) {
  const farve = emneFarve(emne);
  const streg = (x, y, b, o) => `<rect x="${x}" y="${y}" width="${b}" height="96" rx="48" fill="${farve}" opacity="${o}"/>`;
  return svg(`<defs><linearGradient id="pinBund" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${FARVER.blaek}"/><stop offset="1" stop-color="#14204a"/></linearGradient>
<radialGradient id="pinGloed" cx="0.8" cy="0.12" r="0.7"><stop offset="0" stop-color="${farve}" stop-opacity="0.42"/><stop offset="1" stop-color="${farve}" stop-opacity="0"/></radialGradient></defs>
<rect width="${PIN_B}" height="${PIN_H}" fill="url(#pinBund)"/><rect width="${PIN_B}" height="${PIN_H}" fill="url(#pinGloed)"/>
${streg(330, 170, 760, 0.5)}${streg(500, 305, 590, 0.34)}${streg(180, 440, 910, 0.2)}<circle cx="240" cy="218" r="40" fill="${farve}"/>
${bund({ titel, emne }, farve)}`);
}
