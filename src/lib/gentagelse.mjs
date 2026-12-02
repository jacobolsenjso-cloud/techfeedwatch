// 2/12-2026 (Jacob): resuméet står i den blå boks øverst på artikelsiden. Artiklens første afsnit må ikke sige
// det samme igen med næsten de samme ord - så ligner artiklen, at den gentager sig selv. Koden opdager det,
// og kontrollanten retter det, før kladden kommer til Jacob. Jacob skal aldrig skrive en note om det.
//
// Målt 2/12-2026 på 241 live artikler: alle par med lighed 0,35 eller mere var reelle gentagelser
// ("An SEO firm is an outside agency that helps your website earn higher..." / "An SEO firm is a specialized
// agency that helps your website earn higher..." = 0,41). Under 0,35 var det almindelige fælles emneord.

const ord = (t) => String(t || '').toLowerCase()
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\([^)]*\)/g, ' ')
  .replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
const treOrd = (w) => { const s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(w.slice(i, i + 3).join(' ')); return s; };
const saetninger = (t) => String(t || '').split(/(?<=[.!?])\s+(?=[A-Z])/).filter((s) => s.split(/\s+/).length >= 5);

// Hvor ens to sætninger er: andel fælles ordtripler (0-1)
export function saetningsLighed(a, b) {
  const A = treOrd(ord(a)), B = treOrd(ord(b));
  if (A.size < 3 || B.size < 3) return 0;
  let n = 0; for (const x of A) if (B.has(x)) n++;
  return (2 * n) / (A.size + B.size);
}
// Den mest ens sætning i resuméet og afsnittet
export function lighed(resume, afsnit) {
  let m = 0;
  for (const a of saetninger(resume)) for (const b of saetninger(afsnit)) m = Math.max(m, saetningsLighed(a, b));
  return m;
}
export const GRAENSE = 0.35;

// Almindelige afsnit: ikke overskrift, billede, liste, tabel, citat, html eller erfaringsboksen
const ALMINDELIG = (p) => p && !/^(#|\||[-*+] |\d+\. |<|!\[|>|\*\*My experience:\*\*)/.test(p);
// Indledningens almindelige afsnit (før første overskrift)
export function indledningsAfsnit(body) {
  const ud = [];
  for (const p of String(body || '').replace(/\r/g, '').split(/\n\s*\n/).map((x) => x.trim())) {
    if (/^#/.test(p)) break;
    if (ALMINDELIG(p)) ud.push(p);
  }
  return ud;
}
export const foersteAfsnit = (body) => indledningsAfsnit(body)[0] || null;

export function gentagerResume(resume, body) {
  const afsnit = foersteAfsnit(body);
  const l = afsnit ? lighed(resume, afsnit) : 0;
  return { gentager: l >= GRAENSE, lighed: l, afsnit };
}

// Udskift (eller fjern, når ny er tom) netop det afsnit i brødteksten
export function erstatAfsnit(body, gammel, ny) {
  const tekst = String(body || '');
  const i = tekst.indexOf(gammel);
  if (i < 0) return tekst;
  const efter = tekst.slice(i + gammel.length);
  if (ny) return tekst.slice(0, i) + ny + efter;
  return (tekst.slice(0, i) + efter.replace(/^\s*\n+/, '')).replace(/\n{3,}/g, '\n\n');
}
