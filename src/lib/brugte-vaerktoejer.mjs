// "Recently used" på værktøjssiden (28/12-2026). Kun i browserens localStorage: intet sendes.
// Et værktøj tæller først, når man har rørt ved det, ikke bare åbnet siden.
const N = 'tfw_tools', MAKS = 8;
export function hentBrugte() {
  try { const v = JSON.parse(localStorage.getItem(N) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
export function gemBrugt(slug) {
  try { localStorage.setItem(N, JSON.stringify([slug, ...hentBrugte().filter((x) => x !== slug)].slice(0, MAKS))); } catch { /* spærret lager: så huskes der bare ikke */ }
}
export function glemBrugte() {
  try { localStorage.removeItem(N); } catch { /* som ovenfor */ }
}
