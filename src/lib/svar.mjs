// Smart søgesvar (16/12-2026, Jacobs ja): søgesiden viser øverst det ene afsnit fra sitets artikler,
// der bedst svarer på søgningen - ordret, med link til stedet i artiklen. Ingen AI, ingen server, ingen pris.
//
// Ved byg (node): lavAfsnit() skærer hver artikel i korte "svar-afsnit": første afsnit under hver ##-overskrift,
// indledningen og FAQ-svarene. Kun artikler Google må se (src/pages/svar-afsnit.json.ts).
// I browseren: bedsteSvar() rangerer afsnittene med den fælles søgeregel (src/lib/soeg.mjs).
import { renTekst } from './mcp-data.mjs';

const MIN = 60, MAKS = 700;
const godt = (t) => t.length >= MIN && t.length <= MAKS;

// md = artiklens markdown uden frontmatter. ankerAf = github-slugger (samme id'er som Astro giver overskrifterne).
export function lavAfsnit(md, faqs, ankerAf, spoergsmaal) {
  const ud = [];
  const krop = String(md || '').replace(/\r/g, '').split(/^## Sources\s*$/m)[0];
  const dele = krop.split(/^## (.+)$/m); // [intro, overskrift1, tekst1, overskrift2, tekst2, ...]
  const foersteAfsnit = (tekst) => {
    for (const blok of tekst.split(/\n\s*\n/)) {
      const b = blok.trim();
      if (!b || /^(#|[-*+] |\d+\. |\||<|!\[|>)/.test(b)) continue; // overskrift, liste, tabel, HTML, billede, citat
      const t = renTekst(b).replace(/\s+/g, ' ');
      if (godt(t)) return t;
    }
    return '';
  };
  const intro = foersteAfsnit(dele[0] || '');
  // Indledningen svarer på artiklens målspørgsmål (frontmatter targetQuestion), så det bliver dens overskrift.
  const sp = String(spoergsmaal || '').trim();
  if (intro) ud.push({ h: sp ? sp.charAt(0).toUpperCase() + sp.slice(1) + (/\?$/.test(sp) ? '' : '?') : '', a: '', x: intro });
  for (let i = 1; i < dele.length; i += 2) {
    const h = renTekst(dele[i]).trim();
    if (!h || /^(sources|faq|frequently asked)/i.test(h)) continue;
    const x = foersteAfsnit(dele[i + 1] || '');
    if (x) ud.push({ h, a: ankerAf(dele[i].trim()), x });
  }
  for (const f of faqs || []) {
    const h = renTekst(f?.question || '').trim(), x = renTekst(f?.answer || '').replace(/\s+/g, ' ').trim();
    if (h && godt(x)) ud.push({ h, a: 'paa-heading', x });
  }
  return ud;
}

// afsnit: [{ s: slug, t: artikeltitel, h: overskrift, a: anker, x: tekst }]. Giver { bedste, andre, ord } eller null.
// Hvert søgeord testes for sig: ordret, eller med stavefejl, hvis ordet ikke står nogen steder. Et afsnit kommer
// i betragtning, når mindst 60 % af ordene (50 % ved 4+ ord) står i dets overskrift eller tekst (søgesidens liste kræver alle ord;
// her må "difference between trading and investing" gerne finde afsnittet om trading og investing).
export function bedsteSvar(q, afsnit, soegning) {
  const ord = soegning.ord(q);
  if (!ord.length || !afsnit.length) return null;
  const norm = afsnit.map((p) => ({ h: soegning.norm(p.h), x: soegning.norm(p.x), t: soegning.norm(p.t) }));
  const alle = afsnit.map((p) => p.h + ' ' + p.x + ' ' + p.t);
  const tests = ord.map((w) => {
    if (norm.some((n) => n.h.includes(w) || n.x.includes(w) || n.t.includes(w))) return { w, vaegt: 1, f: (s) => s.includes(w) };
    const m = soegning.matcher(w, alle); // stavefejl: kun for ord, der ikke står nogen steder
    return { w, vaegt: 0.8, f: (s) => m(s) };
  });
  const qNorm = ord.join(' ');
  const kandidater = [];
  afsnit.forEach((p, i) => {
    const n = norm[i];
    let point = 0, iSvaret = 0, iOverskrift = 0;
    for (const { w, vaegt, f } of tests) {
      const ih = !!n.h && f(n.h), ix = f(n.x);
      if (ih || ix) iSvaret++;
      if (ih) iOverskrift++;
      point += vaegt * ((ih ? 3 : 0) + (ix ? 1 + Math.min(2, n.x.split(w).length - 2) * 0.3 : 0) + (f(n.t) ? 0.5 : 0));
    }
    // Lange søgninger (4+ ord) må nøjes med halvdelen: "difference between trading and investing".
    if (iSvaret / tests.length < (tests.length >= 4 ? 0.5 : 0.6)) return;
    // Præcis overskrift: "What is trading?" slår "What are trading options?", når man søger "what is trading".
    if (n.h) {
      const hOrd = soegning.ord(p.h);
      if (iOverskrift) point += 2 * (iOverskrift / Math.max(hOrd.length, tests.length));
      if (soegning.norm(p.h).includes(qNorm) && tests.length > 1) point += 2;
    }
    if (/\?$/.test(p.h)) point += 0.5; // overskrifter formuleret som spørgsmål er skrevet som svar
    point /= 1 + p.x.length / 1400;
    kandidater.push({ p, point });
  });
  if (!kandidater.length) return null;
  kandidater.sort((a, b) => b.point - a.point);
  const bedste = kandidater[0].p;
  const andre = [];
  for (const k of kandidater.slice(1)) {
    if (k.p.s !== bedste.s && !andre.some((o) => o.s === k.p.s)) andre.push(k.p);
    if (andre.length === 2) break;
  }
  return { bedste, andre, ord };
}
