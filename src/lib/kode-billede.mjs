// Logikken bag /tools/code-to-image (Jacobs ja 10/12-2026): en lille farvelægger (tokenizer) og
// temaerne. Selve tegningen sker på et <canvas> i siden. Ingen DOM her, så det kan testes i Node
// (test-kode-billede.mjs). Farvelæggeren er bevidst enkel: kommentarer, tekst, tal, nøgleord.

export const SPROG = {
  javascript: { navn: 'JavaScript / TypeScript', linje: ['//'], blok: ['/*', '*/'], tekst: ['"', "'", '`'],
    ord: 'const let var function return if else for while do switch case break continue new class extends import export from default async await try catch finally throw typeof instanceof in of this super null undefined true false void yield static get set interface type enum implements public private protected readonly as' },
  python: { navn: 'Python', linje: ['#'], blok: null, tekst: ['"', "'"],
    ord: 'def return if elif else for while in not and or is import from as class try except finally raise with lambda yield pass break continue global nonlocal None True False async await self' },
  bash: { navn: 'Bash / Shell', linje: ['#'], blok: null, tekst: ['"', "'"],
    ord: 'if then else elif fi for in do done while until case esac function return local export echo cd sudo exit' },
  css: { navn: 'CSS', linje: [], blok: ['/*', '*/'], tekst: ['"', "'"], ord: 'important media import from to' },
  json: { navn: 'JSON', linje: [], blok: null, tekst: ['"'], ord: 'true false null' },
  html: { navn: 'HTML', linje: [], blok: ['<!--', '-->'], tekst: ['"', "'"], ord: '' },
  tekst: { navn: 'Plain text', linje: [], blok: null, tekst: [], ord: '' },
};

export const TEMAER = {
  midnight: { navn: 'Midnight', bg: ['#4f46e5', '#0d9488'], vindue: '#0f172a', tekst: '#e2e8f0', kw: '#c084fc', str: '#86efac', com: '#64748b', num: '#fbbf24', tag: '#60a5fa', nr: '#475569' },
  sunset: { navn: 'Sunset', bg: ['#f97316', '#db2777'], vindue: '#1c1917', tekst: '#f5f5f4', kw: '#fb7185', str: '#fde68a', com: '#78716c', num: '#5eead4', tag: '#fdba74', nr: '#57534e' },
  paper: { navn: 'Paper (light)', bg: ['#e0f2fe', '#fef3c7'], vindue: '#ffffff', tekst: '#1e293b', kw: '#7c3aed', str: '#15803d', com: '#94a3b8', num: '#b45309', tag: '#1d4ed8', nr: '#cbd5e1' },
  mono: { navn: 'Mono', bg: ['#27272a', '#09090b'], vindue: '#18181b', tekst: '#fafafa', kw: '#ffffff', str: '#d4d4d8', com: '#71717a', num: '#e4e4e7', tag: '#ffffff', nr: '#3f3f46' },
};

export const GRAENSER = { linjer: 150, tegnPrLinje: 160 };

// Gætter sproget ud fra indholdet, når brugeren vælger "auto".
export function gaetSprog(kode) {
  const k = kode.trim();
  if (/^[[{]/.test(k)) { try { JSON.parse(k); return 'json'; } catch { /* ikke JSON */ } }
  if (/^\s*</.test(k) && /<\/?[a-z][\w-]*[\s>]/i.test(k)) return 'html';
  if (/^#!.*\b(ba|z)?sh\b/.test(k) || /^\s*(\$ |sudo |npm |git |cd |echo )/m.test(k)) return 'bash';
  if (/^\s*(def |class \w+(\(|:)|import \w+$|from \w+ import|print\()/m.test(k)) return 'python';
  if (/^\s*[.#]?[\w-]+(\s*[,>+~]\s*[.#]?[\w-]+)*\s*\{[^}]*:[^}]*;/m.test(k)) return 'css';
  if (/\b(const|let|function|=>|import|export|console\.)/.test(k)) return 'javascript';
  return 'tekst';
}

// Deler koden i linjer af stykker { t: tekst, k: 'kw' | 'str' | 'com' | 'num' | 'tag' | '' }.
// En blokkommentar eller en `skabelon`-tekst kan gå over flere linjer.
export function farvelaeg(kode, sprogNavn) {
  const s = SPROG[sprogNavn] || SPROG.tekst;
  const ord = new Set(s.ord.split(' ').filter(Boolean));
  const linjer = kode.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').split('\n');
  const ud = [];
  let iBlok = false;
  let iTekst = null; // citationstegnet for en tekst der fortsætter på næste linje (kun `)
  for (const linje of linjer) {
    const stk = [];
    const add = (t, k) => { if (!t) return; const sidste = stk[stk.length - 1]; if (sidste && sidste.k === k) sidste.t += t; else stk.push({ t, k }); };
    let i = 0;
    while (i < linje.length) {
      if (iBlok) {
        const slut = linje.indexOf(s.blok[1], i);
        if (slut === -1) { add(linje.slice(i), 'com'); i = linje.length; } else { add(linje.slice(i, slut + s.blok[1].length), 'com'); i = slut + s.blok[1].length; iBlok = false; }
        continue;
      }
      if (iTekst) {
        let j = i;
        while (j < linje.length && linje[j] !== iTekst) j += linje[j] === '\\' ? 2 : 1;
        if (j >= linje.length) { add(linje.slice(i), 'str'); i = linje.length; } else { add(linje.slice(i, j + 1), 'str'); i = j + 1; iTekst = null; }
        continue;
      }
      const rest = linje.slice(i);
      if (s.blok && rest.startsWith(s.blok[0])) { iBlok = true; add(s.blok[0], 'com'); i += s.blok[0].length; continue; }
      const lk = s.linje.find((m) => rest.startsWith(m));
      if (lk && (lk !== '#' || i === 0 || /\s/.test(linje[i - 1]))) { add(rest, 'com'); break; }
      const c = linje[i];
      if (s.tekst.includes(c)) {
        let j = i + 1;
        while (j < linje.length && linje[j] !== c) j += linje[j] === '\\' ? 2 : 1;
        if (j >= linje.length) { add(rest, 'str'); if (c === '`') iTekst = c; i = linje.length; } else { add(linje.slice(i, j + 1), 'str'); i = j + 1; }
        continue;
      }
      if (sprogNavn === 'html' && c === '<') {
        const m = /^<\/?[A-Za-z][\w-]*/.exec(rest);
        if (m) { add(m[0], 'tag'); i += m[0].length; continue; }
      }
      const tal = /^(0x[\da-fA-F]+|\d+(\.\d+)?([eE][+-]?\d+)?)/.exec(rest);
      if (tal && (i === 0 || !/[\w$]/.test(linje[i - 1]))) { add(tal[0], 'num'); i += tal[0].length; continue; }
      const id = /^[A-Za-z_$][\w$-]*/.exec(rest);
      if (id) {
        const w = sprogNavn === 'css' || sprogNavn === 'html' || sprogNavn === 'bash' ? id[0] : id[0].replace(/-.*$/, '');
        add(w, ord.has(w) ? 'kw' : ''); i += w.length; continue;
      }
      add(c, ''); i++;
    }
    ud.push(stk);
  }
  return ud;
}
