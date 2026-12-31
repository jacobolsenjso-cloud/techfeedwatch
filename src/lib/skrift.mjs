// Tekst som former (SVG-stier) i sitets egen skrift, Inter. Ingen skrift skal være installeret, så et billede ser
// ens ud på Jacobs PC, hos GitHub og hos Cloudflare. Formerne laves af lav-skrift.mjs. Bruges af src/lib/artikelkort.mjs.
import fs from 'node:fs';

const S = JSON.parse(fs.readFileSync('src/data/inter-tegn.json', 'utf8'));

// Tegn, skriften ikke har: accenter fjernes (é -> e); resten springes over
function tegnene(t, tegn) {
  return [...String(t)].flatMap((c) => (tegn[c] ? [c] : [...c.normalize('NFD')].filter((x) => tegn[x])));
}
// sp = ekstra afstand mellem bogstaver i em (fx -0.02)
export function bredde(tekst, str, vaegt = 800, sp = 0) {
  const { tegn, par } = S.vaegte[vaegt], t = tegnene(tekst, tegn);
  let b = 0;
  t.forEach((c, i) => { b += tegn[c][0] + (i ? par[t[i - 1] + c] || 0 : 0); });
  return (b * str) / S.enhed + Math.max(0, t.length - 1) * sp * str;
}
// Én linje. x, y = venstre kant og grundlinje; anker 'slut' sætter teksten til venstre for x.
export function tekst(t0, { x, y, str, vaegt = 800, farve = '#fff', sp = 0, anker = 'start' }) {
  const { tegn, par } = S.vaegte[vaegt], t = tegnene(t0, tegn), k = str / S.enhed;
  let cx = 0, d = '';
  t.forEach((c, i) => {
    if (i) cx += (par[t[i - 1] + c] || 0) + sp * S.enhed;
    if (tegn[c][1]) d += `<path transform="translate(${Math.round(cx)})" d="${tegn[c][1]}"/>`;
    cx += tegn[c][0];
  });
  const x0 = anker === 'slut' ? x - cx * k : x;
  return `<g transform="translate(${x0.toFixed(1)} ${y}) scale(${k.toFixed(5)})" fill="${farve}">${d}</g>`;
}
// Deler teksten i linjer, der højst er maks brede. Linjerne gøres omtrent lige lange, så der ikke står ét ord alene.
export function linjer(t0, maks, str, vaegt = 800, sp = 0) {
  const ord = String(t0).trim().split(/\s+/);
  const del = (m) => {
    const ud = []; let l = '';
    for (const o of ord) { const n = l ? `${l} ${o}` : o; if (l && bredde(n, str, vaegt, sp) > m) { ud.push(l); l = o; } else l = n; }
    return [...ud, l];
  };
  const foerst = del(maks);
  if (foerst.length === 1) return foerst;
  let lav = maks / 3, hoej = maks;
  while (hoej - lav > 4) { const m = (lav + hoej) / 2; if (del(m).length === foerst.length && del(m).every((l) => bredde(l, str, vaegt, sp) <= m)) hoej = m; else lav = m; }
  return del(hoej);
}
