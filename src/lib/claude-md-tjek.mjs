// CLAUDE.md, SKILL.md og MEMORY.md-tjekker (/tools/claude-md-checker, Jacobs ja 10/12-2026).
//
// Kun regler, der står i Anthropics egen dokumentation - læst ordret 10/12 og igen 14/12-2026:
//   https://code.claude.com/docs/en/memory  og  https://code.claude.com/docs/en/skills
// Hver regel bærer sin kilde (KILDER), og siden viser kilden og datoen ved hvert fund.
// Regler, dokumentationen ikke nævner (fx en maks-længde for en skills name), er IKKE med.
// Kører i browseren og i node (test-claude-md-tjek.mjs). Ingen netværk.

export const TJEKKET = '2026-12-14';

export const KILDER = {
  memory: { navn: 'Claude Code docs: How Claude remembers your project', url: 'https://code.claude.com/docs/en/memory' },
  skills: { navn: 'Claude Code docs: Extend Claude with skills', url: 'https://code.claude.com/docs/en/skills' },
};

export const GRAENSER = {
  claudeLinjer: 200, // "target under 200 lines per CLAUDE.md file"
  filBytes: 4 * 1024 * 1024, // "Claude Code skips a CLAUDE.md file over 4 MiB"
  advarselTegn: 40000, // "With a 200K context window, the warning starts at 40,000 characters per file"
  importDybde: 4, // "a maximum depth of four hops"
  skillLinjer: 500, // "Keep SKILL.md under 500 lines"
  beskrivelseTegn: 1536, // description + when_to_use "truncated at 1,536 characters"
  memoryLinjer: 200, // "the first 200 lines or 25KB of MEMORY.md, whichever comes first"
  memoryBytes: 25 * 1024,
};

// Felterne i frontmatter-tabellen på skills-siden, i tabellens rækkefølge (20 stk.).
export const SKILL_FELTER = ['name', 'description', 'when_to_use', 'argument-hint', 'arguments', 'disable-model-invocation',
  'user-invocable', 'allowed-tools', 'disallowed-tools', 'model', 'effort', 'context', 'agent', 'background', 'hooks',
  'paths', 'shell', 'metadata', 'license', 'compatibility'];

const bytes = (s) => new TextEncoder().encode(s).length;
const linjerAf = (s) => String(s).replace(/\r\n?/g, '\n').split('\n');
// Antal linjer, som en editor tæller dem: det afsluttende linjeskift er ikke en ekstra linje.
const taelLinjer = (tekst, linjer) => (!tekst.trim() ? 0 : linjer.length - (linjer.at(-1) === '' ? 1 : 0));
const ord = (n, en) => `${n.toLocaleString('en-US')} ${en}${n === 1 ? '' : 's'}`;

// Linjer uden for kodeblokke, med kode-spans tømt. Imports i kode læses ikke
// ("Import parsing skips Markdown code spans and fenced code blocks").
function udenKode(linjer) {
  let hegn = null;
  const uden = linjer.map((l) => {
    const m = l.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (hegn) {
      // Et hegn lukkes kun af samme tegn, mindst lige så mange, og uden tekst bagefter.
      if (m && m[1][0] === hegn[0] && m[1].length >= hegn.length && !m[2].trim()) hegn = null;
      return '';
    }
    if (m && !(m[1][0] === '`' && m[2].includes('`'))) { hegn = m[1]; return ''; }
    return l;
  });
  return toemKodeSpans(uden.join('\n')).split('\n');
}

// Et kode-span må gå over et linjeskift, men ikke over en tom linje, et nyt listepunkt eller en overskrift.
function toemKodeSpans(tekst) {
  const tegn = [...tekst.matchAll(/`+/g)].map((m) => ({ fra: m.index, til: m.index + m[0].length, n: m[0].length }));
  // Næste med samme længde, fundet bagfra. Ledte man forfra hver gang, frøs siden på store filer.
  const naeste = [], set = new Map();
  for (let i = tegn.length - 1; i >= 0; i--) { naeste[i] = set.get(tegn[i].n) ?? -1; set.set(tegn[i].n, i); }
  let ud = '', sidst = 0;
  for (let i = 0; i < tegn.length; i++) {
    const j = naeste[i];
    if (j < 0 || /\n\s*(?:\n|[-*+]\s|\d+\.\s|#)/.test(tekst.slice(tegn[i].til, tegn[j].fra))) continue;
    ud += tekst.slice(sidst, tegn[i].fra) + tekst.slice(tegn[i].fra, tegn[j].til).replace(/[^\n]/g, ' ');
    sidst = tegn[j].til;
    i = j;
  }
  return ud + tekst.slice(sidst);
}

// Kommentarer, der begynder en linje: [fra, til]. Uden regex, for mange "<!--" uden slutning gjorde den meget langsom.
function findKommentarer(tekst) {
  const ud = [], start = /^[ \t]*<!--/gm;
  for (let m; (m = start.exec(tekst));) {
    const slut = tekst.indexOf('-->', start.lastIndex);
    if (slut < 0) break;
    ud.push([m.index, slut + 3]);
    start.lastIndex = slut + 3;
  }
  return ud;
}

// @imports: "@path" ved linjestart eller efter mellemrum (ikke e-mails). "\ " = escaped mellemrum.
export function findImports(tekst) {
  const ud = [];
  udenKode(linjerAf(tekst)).forEach((l, i) => {
    for (const m of l.matchAll(/(^|\s)@("[^"]*"|'[^']*'|(?:\\ |[^\s])+)/g)) {
      const raa = m[2];
      if (/^["']/.test(raa)) { ud.push({ linje: i + 1, sti: raa, citeret: true }); continue; }
      // Docs-eksemplet "See @README for project overview" viser, at også et navn uden sti er en import.
      const sti = raa.replace(/[.,;:)]+$/, '').replace(/\\ /g, ' ');
      if (!sti) continue;
      // "@types/node" og "@jacob" ligner en pakke eller et navn, ikke en fil: ingen endelse, ingen ./ eller ~, og ikke README/LICENSE.
      const uvis = !/^([~./\\]|[A-Za-z]:[\\/])/.test(sti) && !/\.[A-Za-z0-9]+$/.test(sti) && !/^[A-Z][A-Z0-9_-]+$/.test(sti.split('/').pop());
      ud.push({ linje: i + 1, sti, uvis, citeret: false, hjem: sti.startsWith('~'), absolut: /^(\/|[A-Za-z]:[\\/])/.test(sti) });
    }
  });
  return ud;
}

const HEMMELIGT = [
  [/sk-ant-[A-Za-z0-9_-]{10,}/, 'an Anthropic API key'],
  [/\bsk-(?:proj-)?[A-Za-z0-9]{20,}/, 'an OpenAI-style API key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'a GitHub token'],
  [/\bAIza[0-9A-Za-z_-]{30,}/, 'a Google API key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(?:password|passwd|secret|api[_-]?key|token)\s*[:=]\s*["']?[^\s"'<>]{8,}/i, 'a password or secret assignment'],
];

// "password: changeme" og "TOKEN=${GITHUB_TOKEN}" er pladsholdere, ikke hemmeligheder.
const PLADSHOLDER = /[:=]\s*["']?(?:your|my[-_]|change|example|placeholder|replace|insert|xxx|\*\*\*|\.\.\.|\$|process\.|import\.|os\.)/i;

function hemmeligheder(linjer) {
  const fund = [];
  linjer.forEach((l, i) => {
    const m = HEMMELIGT.find(([re]) => re.test(l));
    if (m && !(m === HEMMELIGT.at(-1) && PLADSHOLDER.test(l))) fund.push({ linje: i + 1, hvad: m[1] });
  });
  return fund;
}

// --- CLAUDE.md ---------------------------------------------------------------
export function tjekClaudeMd(tekst) {
  const linjer = linjerAf(tekst);
  const n = taelLinjer(tekst, linjer);
  const r = [];
  const forStor = bytes(tekst) > GRAENSER.filBytes;
  if (forStor) r.push({ niveau: 'error', id: 'storrelse', tekst: 'The file is over 4 MiB. Claude Code skips a CLAUDE.md file this large entirely.', kilde: 'memory' });
  else if (tekst.length >= GRAENSER.advarselTegn) r.push({ niveau: 'warn', id: 'tegn', tekst: `${tekst.length.toLocaleString('en-US')} characters. With a 200K context window, Claude Code warns at startup when a file reaches ${GRAENSER.advarselTegn.toLocaleString('en-US')} characters.`, kilde: 'memory' });
  if (n > GRAENSER.claudeLinjer) r.push({ niveau: 'warn', id: 'laengde', tekst: `${n} lines. The docs recommend under ${GRAENSER.claudeLinjer} lines per CLAUDE.md file: longer files use more context and reduce adherence. Move step-by-step procedures into a skill.`, kilde: 'memory' });
  else if (n && !forStor) r.push({ niveau: 'ok', id: 'laengde', tekst: `${ord(n, 'line')} - within the recommended ${GRAENSER.claudeLinjer}.`, kilde: 'memory' });

  // Kommentarer uden for kode. Docs siger, at de fjernes, men ikke om en @sti i dem når at blive læst.
  const kodefri = udenKode(linjer).join('\n');
  const kommentarer = findKommentarer(kodefri);
  let uden = '', naaet = 0;
  for (const [fra, til] of kommentarer) { uden += kodefri.slice(naaet, fra) + kodefri.slice(fra, til).replace(/[^\n]/g, ' '); naaet = til; }
  uden += kodefri.slice(naaet);
  const imp = findImports(uden);
  const iKommentar = findImports(tekst).length - imp.length;
  for (const x of imp.filter((y) => y.citeret)) r.push({ niveau: 'warn', id: 'import-citeret', linje: x.linje, tekst: `Line ${x.linje}: ${x.sti} is in quotes, so it is not imported. Escape spaces with a backslash instead (@My\\ Docs/file.md).`, kilde: 'memory' });
  const gode = imp.filter((y) => !y.citeret && !y.uvis), uvisse = imp.filter((y) => y.uvis);
  if (gode.length) {
    r.push({ niveau: 'info', id: 'imports', tekst: `${gode.length} import(s): ${gode.map((x) => `@${x.sti} (line ${x.linje})`).join(', ')}. If the file exists, it loads into context in full, together with this file - an import does not save context. Relative paths resolve from this file's folder, and imports can nest at most ${GRAENSER.importDybde} hops deep.`, kilde: 'memory' });
    const ude = gode.filter((x) => x.hjem || x.absolut);
    if (ude.length) r.push({ niveau: 'info', id: 'import-ude', tekst: `${ude.map((x) => `@${x.sti}`).join(', ')} may point outside the project. In a project CLAUDE.md, Claude Code asks for approval before loading imports from outside the working directory.`, kilde: 'memory' });
  }
  if (uvisse.length) r.push({ niveau: 'info', id: 'import-uvis', tekst: `${uvisse.map((x) => `@${x.sti} (line ${x.linje})`).join(', ')}: this looks like a package name or a handle, but an @path outside code is import syntax. If you do not mean a file, put it in backticks.`, kilde: 'memory' });
  if (iKommentar > 0) r.push({ niveau: 'info', id: 'import-kommentar', tekst: `${ord(iKommentar, '@path')} inside an HTML comment. The docs do not say whether such a file is still imported, so remove the @ if you do not want it.`, kilde: 'memory' });

  if (kommentarer.length) r.push({ niveau: 'info', id: 'kommentarer', tekst: `${kommentarer.length} HTML comment block(s). Block-level comments are stripped before Claude sees the file, so use them for notes to humans only.`, kilde: 'memory' });

  for (const h of hemmeligheder(linjer)) r.push({ niveau: 'error', id: 'hemmelig', linje: h.linje, tekst: `Line ${h.linje} looks like ${h.hvad}. CLAUDE.md is loaded into every session and is often committed to git - remove it and rotate the key.`, kilde: null });

  const set = new Map();
  udenKode(linjer).forEach((l, i) => { const k = l.trim().replace(/^[-*]\s+|^\d+\.\s+/, '').toLowerCase(); if (k.length >= 15 && !k.startsWith('#') && /[\p{L}\p{N}]/u.test(k)) (set.get(k) || set.set(k, []).get(k)).push(i + 1); });
  const dobbelt = [...set.values()].filter((v) => v.length > 1);
  if (dobbelt.length) r.push({ niveau: 'warn', id: 'dubletter', tekst: `${dobbelt.length} instruction(s) appear more than once (lines ${dobbelt.slice(0, 5).map((v) => v.slice(0, 4).join(' and ') + (v.length > 4 ? ` and ${v.length - 4} more` : '')).join('; ')}${dobbelt.length > 5 ? '; ...' : ''}). Duplicates cost context; if two copies drift apart they contradict, and Claude may pick one arbitrarily.`, kilde: 'memory' });

  if (n > 20 && !linjer.some((l) => /^#{1,6}\s/.test(l))) r.push({ niveau: 'warn', id: 'overskrifter', tekst: 'No markdown headings. The docs recommend grouping instructions under headers with bullets so they are easy to scan.', kilde: 'memory' });
  return { type: 'claude', linjer: n, bytes: bytes(tekst), resultater: r };
}

// --- SKILL.md ----------------------------------------------------------------
// Enkel frontmatter-læser: kun topniveau-nøgler, og værdien inkl. indrykkede fortsættelseslinjer.
export function laesFrontmatter(tekst) {
  const linjer = linjerAf(tekst);
  if (linjer[0].trim() !== '---') return null;
  const slut = linjer.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (slut < 0) return null;
  const felter = [];
  for (let i = 1; i < slut; i++) {
    const m = linjer[i].match(/^([A-Za-z_][\w-]*)\s*:\s?(.*)$/);
    if (!m) { if (felter.length && /^\s+\S/.test(linjer[i])) felter[felter.length - 1].vaerdi += `\n${linjer[i].trim()}`; continue; }
    felter.push({ navn: m[1], vaerdi: m[2], linje: i + 1 });
  }
  const ren = (v) => String(v).replace(/^[|>][+-]?\s*\n?/, '').replace(/^(["'])([\s\S]*)\1$/, '$2').trim();
  for (const f of felter) f.tekst = ren(f.vaerdi);
  return { felter, slutLinje: slut + 1, krop: linjer.slice(slut + 1) };
}

// Frontmatter, som Claude Code ikke kan læse. Facit er "claude plugin validate" 2.1.332 (14/12-2026, 38 prøver):
// den retter selv et løst kolon, "@", "*" og "[" i en værdi, så de er IKKE fejl her. Giver { linje, hvad } eller null.
export function yamlFejl(linjer, slut) {
  let felt = null;
  const citatFejl = () => {
    if (!felt || !/^["']/.test(felt.v) || felt.v.includes(': ')) return null;
    const hel = felt.v[0] === '"' ? /^"(?:[^"\\]|\\[\s\S])*"\s*(?:#.*)?$/ : /^'(?:[^']|'')*'\s*(?:#.*)?$/;
    return hel.test(felt.v.trim()) ? null : { linje: felt.linje, hvad: `the quoted value does not end where the line ends. Close the ${felt.v[0]} quote, or write a ${felt.v[0]} inside it as ${felt.v[0] === '"' ? '\\"' : "''"}` };
  };
  for (let i = 1; i < slut; i++) {
    const l = linjer[i];
    if (!l.trim() || /^\s*#/.test(l)) continue;
    if (/^\s/.test(l)) {
      if (!felt) continue;
      if (felt.plain && /^\s+[^\s"'#].*?:(?:\s|$)/.test(l)) return { linje: i + 1, hvad: 'it is indented under a field that already has a value. Start the field at the beginning of the line' };
      felt.v += `\n${l.trim()}`;
      continue;
    }
    const m = l.match(/^([^\s:#-][^:]*?|"[^"]*"|'[^']*')\s*:(?:\s+(.*))?$/);
    if (m) {
      const f = citatFejl();
      if (f) return f;
      const v = (m[2] || '').trim();
      felt = { v, linje: i + 1, plain: !!v && !/^["'|>[{&!#]/.test(v) };
    } else if (felt && !felt.v.replace(/^#.*/, '') && /^-(\s|$)/.test(l)) { /* liste uden indryk under et tomt felt */
    } else if (felt && /^[[{]/.test(felt.v) && /^[\]}]/.test(l)) felt.v += l;
    else return { linje: i + 1, hvad: 'it is neither a "field: value" line nor indented under one' };
  }
  return citatFejl();
}

const NAVN_AFVIST = [
  [/[​-‍⁠﻿]/u, 'a zero-width character'],
  [/\p{Cc}/u, 'a control character'],
  [/[‎‏‪-‮⁦-⁩؜]/u, 'a character that changes text direction'],
  [/\p{Co}/u, 'a private-use character'],
  [/\p{Cn}/u, 'an unassigned character'],
  [/[<>]/, '< or >'],
  [/[^\S ]|\s{2,}|^\s|\s$/u, 'a blank other than one plain space between words'],
];

export function tjekSkillMd(tekst) {
  const linjer = linjerAf(tekst);
  const r = [];
  const fm = laesFrontmatter(tekst);
  if (!fm) {
    const senere = linjer.findIndex((l, i) => i > 0 && l.trim() === '---');
    if (linjer[0].trim() !== '---' && senere > 0 && linjer.slice(0, senere).every((l) => !l.trim()))
      r.push({ niveau: 'error', id: 'fm-start', tekst: `The frontmatter starts on line ${senere + 1}, not line 1. Claude Code only reads frontmatter when the opening --- is the first line; otherwise the whole file, --- included, becomes skill content.`, kilde: 'skills' });
    else if (linjer[0].trim() === '---') r.push({ niveau: 'error', id: 'fm-slut', tekst: 'The frontmatter opens with --- on line 1 but is never closed with a second --- line.', kilde: 'skills' });
    else r.push({ niveau: 'warn', id: 'fm-mangler', tekst: 'No frontmatter. Every field is optional, but without a description Claude uses the first non-empty line of the file to decide when the skill applies.', kilde: 'skills' });
  }
  const felt = (navn) => fm?.felter.find((f) => f.navn === navn);
  const yf = fm && yamlFejl(linjer, fm.slutLinje - 1);
  const regelfil = fm && !yf && fm.felter.length === 1 && fm.felter[0].navn === 'paths';
  if (yf) r.push({ niveau: 'error', id: 'fm-yaml', linje: yf.linje, tekst: `Line ${yf.linje}: the frontmatter does not parse - ${yf.hvad}. The skill still loads, but with no fields set, so the description is lost. Confirm with: claude plugin validate <skills folder>`, kilde: 'skills' });
  else if (regelfil) r.push({ niveau: 'info', id: 'regelfil', tekst: 'Only a paths field: this looks like a rule from .claude/rules/. That is fine - paths is the only field Claude Code reads from a rule.', kilde: 'memory' });
  else if (fm) {
    // "tools" er subagenternes felt; i en skill hedder det allowed-tools (fundet i en rigtig skill 10/12).
    const ALIAS = { tools: 'allowed-tools' };
    const forslag = (navn) => ALIAS[navn.toLowerCase()] || SKILL_FELTER.find((k) => k.replace(/[-_]/g, '') === navn.toLowerCase().replace(/[-_]/g, ''));
    for (const f of fm.felter.filter((x) => !SKILL_FELTER.includes(x.navn)))
      r.push({ niveau: 'warn', id: 'ukendt-felt', linje: f.linje, tekst: `Line ${f.linje}: "${f.navn}" is not a known frontmatter field, so Claude Code ignores it without an error.${forslag(f.navn) ? ` Did you mean "${forslag(f.navn)}"?` : ''}`, kilde: 'skills' });
    const navn = felt('name');
    if (navn) {
      const fejl = NAVN_AFVIST.find(([re]) => re.test(navn.tekst));
      if (fejl) r.push({ niveau: 'error', id: 'navn', linje: navn.linje, tekst: `The name contains ${fejl[1]}. Claude Code refuses a name like that: the skill still loads, but the / menu does not show this name and typing it does not run the skill.`, kilde: 'skills' });
    } else r.push({ niveau: 'info', id: 'navn-mangler', tekst: 'No name field: the skill takes the name of its folder.', kilde: 'skills' });
    const besk = felt('description'), naar = felt('when_to_use');
    if (!besk || !besk.tekst) r.push({ niveau: 'warn', id: 'beskrivelse', tekst: 'No description. Claude falls back to the first non-empty line of the body to decide when to use the skill. Put the main use case first in a description.', kilde: 'skills' });
    const laengde = (besk?.tekst.length || 0) + (naar?.tekst.length || 0);
    if (laengde > GRAENSER.beskrivelseTegn) r.push({ niveau: 'warn', id: 'beskrivelse-lang', tekst: `description${naar ? ' + when_to_use' : ''} is ${laengde} characters. The skill listing truncates the combined text at ${GRAENSER.beskrivelseTegn.toLocaleString('en-US')} characters, so the end is never seen.`, kilde: 'skills' });
    else if (besk?.tekst) r.push({ niveau: 'ok', id: 'beskrivelse-lang', tekst: `description${naar ? ' + when_to_use' : ''}: ${laengde} of ${GRAENSER.beskrivelseTegn.toLocaleString('en-US')} characters.`, kilde: 'skills' });
    for (const b of ['disable-model-invocation', 'user-invocable', 'background']) {
      const f = felt(b);
      if (f && !/^(true|false|yes|no|on|off|1|0)$/i.test(f.tekst.replace(/\s+#.*$/, ''))) r.push({ niveau: 'warn', id: 'bool', linje: f.linje, tekst: `Line ${f.linje}: ${b} should be true or false, not "${f.tekst}".`, kilde: 'skills' });
    }
  }
  const n = taelLinjer(tekst, linjer);
  if (regelfil) { /* 500-linjers-rådet gælder skills, ikke regler */ }
  else if (n > GRAENSER.skillLinjer) r.push({ niveau: 'warn', id: 'laengde', tekst: `${n} lines. The docs say to keep SKILL.md under ${GRAENSER.skillLinjer} lines and move detailed reference material to separate files.`, kilde: 'skills' });
  else if (n) r.push({ niveau: 'ok', id: 'laengde', tekst: `${ord(n, 'line')} - within the recommended ${GRAENSER.skillLinjer}.`, kilde: 'skills' });
  for (const h of hemmeligheder(linjer)) r.push({ niveau: 'error', id: 'hemmelig', linje: h.linje, tekst: `Line ${h.linje} looks like ${h.hvad}. Skills are often shared or committed - remove it and rotate the key.`, kilde: null });
  return { type: 'skill', linjer: n, bytes: bytes(tekst), felter: fm?.felter.map((f) => f.navn) || [], resultater: r };
}

// --- MEMORY.md ---------------------------------------------------------------
// Hvor meget der faktisk indlæses: de første 200 linjer eller 25 KB, det der kommer først.
export function tjekMemoryMd(tekst) {
  const linjer = linjerAf(tekst);
  const n = taelLinjer(tekst, linjer);
  let b = 0, indlaest = 0;
  for (const l of linjer.slice(0, n)) {
    const nb = bytes(l) + 1;
    if (indlaest >= GRAENSER.memoryLinjer || b + nb > GRAENSER.memoryBytes + 1) break;
    b += nb; indlaest++;
  }
  const r = [];
  if (indlaest < n) r.push({ niveau: 'warn', id: 'afskaaret', linje: indlaest + 1, tekst: `Only lines 1-${indlaest} load at session start (${indlaest >= GRAENSER.memoryLinjer ? `the ${GRAENSER.memoryLinjer}-line limit` : 'the 25 KB limit'}). Lines ${indlaest + 1}-${n} are not seen unless Claude opens the file. Keep MEMORY.md a short index and move details into topic files.`, kilde: 'memory' });
  else if (n) r.push({ niveau: 'ok', id: 'afskaaret', tekst: `All of it (${ord(n, 'line')}, ${bytes(tekst).toLocaleString('en-US')} bytes) loads at session start - within ${GRAENSER.memoryLinjer} lines and 25 KB.`, kilde: 'memory' });
  for (const h of hemmeligheder(linjer)) r.push({ niveau: 'error', id: 'hemmelig', linje: h.linje, tekst: `Line ${h.linje} looks like ${h.hvad}. Remove it and rotate the key.`, kilde: null });
  return { type: 'memory', linjer: n, bytes: bytes(tekst), indlaest, resultater: r };
}

// Automatisk valg: frontmatter på linje 1 = SKILL.md, ellers CLAUDE.md. MEMORY.md vælges på siden.
export function tjek(tekst, type = 'auto') {
  // En vandret streg øverst i en CLAUDE.md er ikke frontmatter: der skal følge et felt efter.
  const l = linjerAf(tekst);
  const felt = l.slice(1).find((x) => x.trim() && !/^\s*#/.test(x)) || '';
  const t = type === 'auto' ? (l[0].trim() === '---' && (/^[\w-]+\s*:/.test(felt) || felt.trim() === '---') ? 'skill' : 'claude') : type;
  return t === 'skill' ? tjekSkillMd(tekst) : t === 'memory' ? tjekMemoryMd(tekst) : tjekClaudeMd(tekst);
}
