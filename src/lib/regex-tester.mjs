// Logikken bag /tools/regex-tester (Jacobs ja 10/12-2026). Ren JavaScript uden DOM, så den kan køre
// både i en Web Worker (siden) og i Node (test-regex-tester.mjs). Bruger browserens egen RegExp, så
// resultatet er præcis det, JavaScript gør - ingen egen regex-motor.

export const GRAENSER = { tekstTegn: 100_000, maksMatch: 1_000, tidMs: 1_000 };
export const FLAG = ['g', 'i', 'm', 's', 'u', 'y'];

// Laver et RegExp eller en læsbar fejl. Ukendte eller gentagne flag afvises her, før RegExp gør det.
export function byg(monster, flag = '') {
  const ukendt = [...flag].filter((f) => !FLAG.includes(f));
  if (ukendt.length) return { fejl: `Unknown flag: ${[...new Set(ukendt)].join(', ')}. Allowed: ${FLAG.join(' ')}.` };
  if (new Set(flag).size !== flag.length) return { fejl: 'Each flag can only be used once.' };
  try { return { re: new RegExp(monster, flag) }; }
  catch (e) { return { fejl: String(e.message || e).replace(/^Invalid regular expression: /, '') }; }
}

// Alle match som JavaScript finder dem. Uden g (eller y) finder JavaScript kun det første - det samme gør vi.
export function findMatch(monster, flag, tekst) {
  const b = byg(monster, flag);
  if (b.fejl) return { fejl: b.fejl, match: [], antal: 0, afkortet: false, global: false };
  if (tekst.length > GRAENSER.tekstTegn) tekst = tekst.slice(0, GRAENSER.tekstTegn);
  const global = flag.includes('g');
  const ud = [];
  let afkortet = false;
  const tilfoej = (m) => ud.push({
    index: m.index,
    slut: m.index + m[0].length,
    tekst: m[0],
    grupper: m.slice(1).map((g) => (g === undefined ? null : g)),
    navngivne: m.groups ? { ...m.groups } : null,
  });
  if (global) {
    for (const m of tekst.matchAll(b.re)) {
      if (ud.length >= GRAENSER.maksMatch) { afkortet = true; break; }
      tilfoej(m);
    }
  } else {
    const m = b.re.exec(tekst);
    if (m) tilfoej(m);
  }
  return { fejl: null, match: ud, antal: ud.length, afkortet, global };
}

// Tekst med erstatninger ($1, $<navn>, $& osv. virker som i String.replace).
export function erstat(monster, flag, tekst, erstatning) {
  const b = byg(monster, flag);
  if (b.fejl) return { fejl: b.fejl, resultat: '' };
  return { fejl: null, resultat: tekst.slice(0, GRAENSER.tekstTegn).replace(b.re, erstatning) };
}

// Deler teksten i stykker til markering: { tekst, nr } hvor nr er matchets nummer (1, 2, ...) eller 0.
// Match uden længde (fx ^ eller \b) giver ingen markering, men tæller stadig med i antal.
export function stykker(tekst, match) {
  const ud = [];
  let pos = 0;
  match.forEach((m, i) => {
    if (m.slut === m.index || m.index < pos) return;
    if (m.index > pos) ud.push({ tekst: tekst.slice(pos, m.index), nr: 0 });
    ud.push({ tekst: tekst.slice(m.index, m.slut), nr: i + 1 });
    pos = m.slut;
  });
  if (pos < tekst.length) ud.push({ tekst: tekst.slice(pos), nr: 0 });
  return ud;
}
