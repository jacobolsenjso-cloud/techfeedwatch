// Logikken bag /tools/news-globe (27/12-2026). Ren regning uden DOM, så den kan prøves i node (test-nyhedsglobus.mjs).

// Skyderens trin: medier, der er startet inden for de sidste N år. 0 = alle.
export const TRIN = [1, 2, 5, 10, 20, 50, 0];
export const START_TRIN = 2; // 5 år
// Farve efter alder: de nyeste lyser kraftigst.
export const FARVER = ['#fde047', '#fbbf24', '#fb923c', '#4ade80', '#38bdf8', '#a5b4fc', '#cbd5e1'];

export const trinNavn = (i) => (TRIN[i] ? `${TRIN[i]} year${TRIN[i] === 1 ? '' : 's'}` : 'All');
export const fraAar = (i, iaar) => (TRIN[i] ? iaar - TRIN[i] : -Infinity);
export function aldersTrin(aar, iaar) {
  const i = TRIN.findIndex((n) => n && iaar - aar <= n);
  return i === -1 ? TRIN.length - 1 : i;
}

// "São Paulo" findes også med "sao paulo".
export const enkel = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/gi, 'o').replace(/æ/gi, 'ae').replace(/ı/g, 'i').toLowerCase().trim();

// valg: { trin, land, ord, til }. "til" bruges af tidslinjen: vis kun medier startet til og med det år.
export function passer(m, { trin = TRIN.length - 1, land = '', ord = '', til = Infinity }, iaar) {
  if (m.aar < fraAar(trin, iaar) || m.aar > til) return false;
  if (land && m.land !== land) return false;
  return enkel(ord).split(/\s+/).every((o) => m.soeg.includes(o));
}

export function resultatTekst(antal, trin, land, iaar) {
  const sites = `${antal} site${antal === 1 ? '' : 's'}`;
  const sted = land ? ` in ${land}` : '';
  return TRIN[trin] ? `Started ${iaar - TRIN[trin]}-${iaar}${sted}: ${sites}` : `All years${sted}: ${sites}`;
}

// ---------- Kuglen ----------
const RAD = Math.PI / 180;
export const vektor = (lat, lon) => { const a = lat * RAD, o = lon * RAD, c = Math.cos(a); return [c * Math.sin(o), Math.sin(a), c * Math.cos(o)]; };
// Drejer punktet, så (lat, lon) ligger midt i billedet. Svarer [x til højre, y opad, z mod læseren]; z < 0 er bagsiden.
export function drejer(lat, lon) {
  const a = lat * RAD, o = lon * RAD, ca = Math.cos(a), sa = Math.sin(a), co = Math.cos(o), so = Math.sin(o);
  return ([x, y, z]) => { const x1 = x * co - z * so, z1 = x * so + z * co; return [x1, y * ca - z1 * sa, y * sa + z1 * ca]; };
}
export const kortVej = (fra, til) => ((til - fra) % 360 + 540) % 360 - 180;

// Samler medier, der ligger tættere end "afstand" (radianer), så prikkerne kan rammes med en finger.
export function samlPunkter(medier, afstand) {
  const graense = Math.cos(afstand), grupper = [];
  for (const m of medier) {
    const g = grupper.find((x) => x.v[0] * m.v[0] + x.v[1] * m.v[1] + x.v[2] * m.v[2] >= graense);
    if (g) g.medier.push(m); else grupper.push({ v: m.v, lat: m.lat, lon: m.lon, medier: [m] });
  }
  return grupper;
}
