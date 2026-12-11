// Logikken bag /tools/css-formatter (Jacobs ja 11/12-2026). Ren JS uden DOM, testet i
// test-css-formater.mjs. Deler CSS i strenge, kommentarer og { ; } og bygger den op igen.
// Den forstår ikke hver egenskab - den rører kun mellemrum, linjeskift og sidste semikolon,
// så værdierne kommer ud som de gik ind. Intet sendes nogen steder.

import { position } from './xml-formater.mjs';

export const GRAENSER = { tegn: 1_000_000 };

class CssFejl extends Error {
  constructor(besked, i) { super(besked); this.i = i; }
}

// Tokens: { t: 'str'|'kom'|'{'|'}'|';'|'ws'|'tekst', v, i }
function tokens(src) {
  const ud = [];
  let i = 0, tekst = '', tekstStart = 0;
  const flush = () => { if (tekst) { ud.push({ t: 'tekst', v: tekst, i: tekstStart }); tekst = ''; } };
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      flush();
      const j = src.indexOf('*/', i + 2);
      if (j < 0) throw new CssFejl('This comment is never closed with */.', i);
      ud.push({ t: 'kom', v: src.slice(i, j + 2), i });
      i = j + 2;
    } else if (c === '"' || c === "'") {
      flush();
      let j = i + 1;
      for (; j < src.length; j++) {
        if (src[j] === '\\') { j++; continue; }
        if (src[j] === c) break;
        if (src[j] === '\n') throw new CssFejl('This string is never closed.', i);
      }
      if (j >= src.length) throw new CssFejl('This string is never closed.', i);
      ud.push({ t: 'str', v: src.slice(i, j + 1), i });
      i = j + 1;
    } else if (/^url\(\s*[^\s"')]/i.test(src.slice(i, i + 6)) && !/[\w-]/.test(src[i - 1] || '')) {
      // url(uden citat) er ét stykke: // og ; inde i den må ikke tolkes.
      flush();
      const j = src.indexOf(')', i);
      if (j < 0) throw new CssFejl('This url( is never closed with ).', i);
      ud.push({ t: 'str', v: src.slice(i, j + 1), i });
      i = j + 1;
    } else if (c === '{' || c === '}' || c === ';') {
      flush();
      ud.push({ t: c, i });
      i++;
    } else if (/\s/.test(c)) {
      flush();
      let j = i;
      while (j < src.length && /\s/.test(src[j])) j++;
      ud.push({ t: 'ws', i });
      i = j;
    } else {
      if (!tekst) tekstStart = i;
      if (c === '\\' && i + 1 < src.length) { tekst += c + src[i + 1]; i += 2; }
      else { tekst += c; i++; }
    }
  }
  flush();
  return ud;
}

// Deler i udsagn: { slags: 'aaben'|'udsagn'|'luk'|'kommentar', tekst, i }
function udsagn(src) {
  const ud = [];
  let buf = [], dybde = 0;
  const aabne = [];
  const tekst = () => {
    const s = buf.map((t) => (t.t === 'ws' ? ' ' : t.v)).join('').replace(/\s+/g, ' ').trim();
    const i = buf.find((t) => t.t !== 'ws')?.i;
    buf = [];
    return { s, i };
  };
  for (const t of tokens(src)) {
    if (t.t === 'kom' && !buf.some((b) => b.t !== 'ws')) { buf = []; ud.push({ slags: 'kommentar', tekst: t.v }); continue; }
    if (t.t === '{') {
      const { s, i } = tekst();
      if (!s) throw new CssFejl('A { needs a selector or an @rule in front of it.', t.i);
      ud.push({ slags: 'aaben', tekst: s, i });
      aabne.push(t.i);
      dybde++;
    } else if (t.t === ';') {
      const { s, i } = tekst();
      if (s) ud.push({ slags: 'udsagn', tekst: s, i });
    } else if (t.t === '}') {
      if (!dybde) throw new CssFejl('This } has no matching {.', t.i);
      const { s, i } = tekst();
      if (s) ud.push({ slags: 'udsagn', tekst: s, i });
      ud.push({ slags: 'luk' });
      aabne.pop();
      dybde--;
    } else buf.push(t);
  }
  const { s, i } = tekst();
  if (dybde) throw new CssFejl('This { is never closed with }.', aabne[aabne.length - 1]);
  if (s) {
    if (!s.startsWith('@')) throw new CssFejl(`"${s.slice(0, 40)}" is not inside a rule. Is a { missing?`, i);
    ud.push({ slags: 'udsagn', tekst: s, i });
  }
  return ud;
}

function lesCss(src) {
  if (src.length > GRAENSER.tegn) return { fejl: { besked: `The input is over ${GRAENSER.tegn.toLocaleString('en-US')} characters.`, linje: 1, kol: 1 } };
  if (!src.trim()) return { fejl: { besked: 'Paste some CSS first.', linje: 1, kol: 1 } };
  try {
    return { liste: udsagn(src) };
  } catch (e) {
    if (!(e instanceof CssFejl)) throw e;
    return { fejl: { besked: e.message, ...position(src, e.i) } };
  }
}

// Kører fn på stykkerne uden for citater, så "a , b" i en streng ikke røres.
function udenforStrenge(s, fn) {
  return s.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/).map((d, k) => (k % 2 ? d : fn(d))).join('');
}

// Deler en selektorliste ved kommaer, der ikke står i (), [] eller en streng.
export function delSelektorer(s) {
  const dele = [];
  let dybde = 0, start = 0, citat = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (citat) { if (c === '\\') i++; else if (c === citat) citat = null; continue; }
    if (c === '"' || c === "'") citat = c;
    else if (c === '(' || c === '[') dybde++;
    else if (c === ')' || c === ']') dybde--;
    else if (c === ',' && dybde === 0) { dele.push(s.slice(start, i).trim()); start = i + 1; }
  }
  dele.push(s.slice(start).trim());
  return dele;
}

// "color:red" -> "color: red". @-udsagn som @import røres ikke.
function erklaering(s) {
  if (s.startsWith('@')) return s;
  const k = s.indexOf(':');
  if (k < 0) return s;
  return `${s.slice(0, k).trim()}: ${s.slice(k + 1).trim()}`;
}

export function formaterCss(src, indryk = '  ') {
  const { liste, fejl } = lesCss(src);
  if (fejl) return { fejl };
  const ud = [];
  let d = 0, tomLinje = false;
  const skriv = (linje) => {
    if (tomLinje && d === 0 && ud.length) ud.push('');
    tomLinje = false;
    ud.push(indryk.repeat(d) + linje);
  };
  for (const u of liste) {
    if (u.slags === 'kommentar') skriv(u.tekst);
    else if (u.slags === 'aaben') {
      const hoved = u.tekst.startsWith('@') ? u.tekst : delSelektorer(u.tekst).join(',\n' + indryk.repeat(d));
      skriv(hoved + ' {');
      d++;
    } else if (u.slags === 'udsagn') skriv(erklaering(u.tekst) + ';');
    else {
      d--;
      skriv('}');
      if (d === 0) tomLinje = true;
    }
  }
  return { resultat: ud.join('\n') + '\n' };
}

const tetHoved = (s) => udenforStrenge(s, (d) => (s.startsWith('@') ? d.replace(/\s*,\s*/g, ',') : d.replace(/\s*([,>~+])\s*/g, '$1')));

export function minificerCss(src) {
  const { liste, fejl } = lesCss(src);
  if (fejl) return { fejl };
  let ud = '';
  for (const u of liste) {
    if (u.slags === 'kommentar') { if (u.tekst.startsWith('/*!')) ud += u.tekst; }
    else if (u.slags === 'aaben') ud += tetHoved(u.tekst) + '{';
    else if (u.slags === 'udsagn') {
      const s = u.tekst.startsWith('@') ? u.tekst : erklaering(u.tekst).replace(': ', ':');
      ud += udenforStrenge(s, (d) => d.replace(/,\s+/g, ',').replace(/\s*!\s*important/gi, '!important')) + ';';
    } else ud = ud.replace(/;$/, '') + '}';
  }
  return { resultat: ud };
}

export function taelCss(src) {
  const { liste } = lesCss(src);
  if (!liste) return { regler: 0, erklaeringer: 0 };
  return {
    regler: liste.filter((u) => u.slags === 'aaben' && !u.tekst.startsWith('@')).length,
    erklaeringer: liste.filter((u) => u.slags === 'udsagn' && !u.tekst.startsWith('@')).length,
  };
}
