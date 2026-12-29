// "Pick up where you left off" på værktøjssiderne (28/12-2026, udvidet 29/12). Kun i browserens localStorage: intet sendes.
// Et værktøj tæller først, når man har rørt ved det, ikke bare åbnet siden.
// Gemmes som [{ s: slug, t: tidspunkt, n: antal gange }], nyeste først. Den første udgave var en liste med slugs, og den læses stadig.
const N = 'tfw_tools', MAKS = 150;
export function hentBrug() {
  try {
    const v = JSON.parse(localStorage.getItem(N) || '[]');
    if (!Array.isArray(v)) return [];
    const set = new Set();
    return v.map((x) => (typeof x === 'string' ? { s: x, t: 0, n: 1 } : x))
      .filter((x) => x && typeof x.s === 'string' && /^[a-z0-9-]+$/.test(x.s) && !set.has(x.s) && set.add(x.s))
      .map((x) => ({ s: x.s, t: Number.isFinite(x.t) ? x.t : 0, n: Number.isFinite(x.n) && x.n > 0 ? x.n : 1 }));
  } catch { return []; }
}
export const hentBrugte = () => hentBrug().map((x) => x.s);
export function gemBrugt(slug, nu = Date.now()) {
  try {
    const alle = hentBrug(), foer = alle.find((x) => x.s === slug);
    localStorage.setItem(N, JSON.stringify([{ s: slug, t: nu, n: (foer?.n || 0) + 1 }, ...alle.filter((x) => x.s !== slug)].slice(0, MAKS)));
  } catch { /* spærret lager: så huskes der bare ikke */ }
}
export function glemBrugte() {
  try { localStorage.removeItem(N); } catch { /* som ovenfor */ }
}
// "Used just now", "Used 3 hours ago", "Used yesterday". Uden tidspunkt (den gamle udgave): "Used before".
export function brugtTekst(t, nu = Date.now()) {
  if (!t || t > nu + 6e4) return 'Used before';
  const min = Math.floor((nu - t) / 6e4), en = (n, ord) => `Used ${n} ${ord}${n === 1 ? '' : 's'} ago`;
  if (min < 2) return 'Used just now';
  if (min < 60) return en(min, 'minute');
  const a = new Date(nu), b = new Date(t), dage = Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5);
  if (dage < 1) return en(Math.floor(min / 60), 'hour');
  if (dage === 1) return 'Used yesterday';
  if (dage < 14) return en(dage, 'day');
  if (dage < 60) return en(Math.floor(dage / 7), 'week');
  return en(Math.floor(dage / 30), 'month');
}

// Fjerner et eller flere værktøjer fra listen og giver dem tilbage, så det kan fortrydes.
export function glem(slugs) {
  const alle = hentBrug(), vaek = alle.filter((b) => slugs.includes(b.s));
  if (vaek.length) skriv(alle.filter((b) => !slugs.includes(b.s)));
  return vaek;
}
// Fortryd. Er et af dem brugt igen imens (fx i en anden fane), gælder det nyeste.
export function gendan(fjernet) {
  const nu = hentBrug(), her = new Set(nu.map((b) => b.s));
  skriv([...nu, ...fjernet.filter((b) => !her.has(b.s))].sort((a, b) => b.t - a.t));
}
function skriv(liste) {
  try { if (liste.length) localStorage.setItem(N, JSON.stringify(liste.slice(0, MAKS))); else localStorage.removeItem(N); } catch { /* spærret eller fuldt lager */ }
}
