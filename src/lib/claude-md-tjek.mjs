// CLAUDE.md, SKILL.md og MEMORY.md-tjekker (/tools/claude-md-checker, Jacobs ja 10/12-2026).
//
// Kun regler, der står i Anthropics egen dokumentation - læst ordret 10/12-2026:
//   https://code.claude.com/docs/en/memory  og  https://code.claude.com/docs/en/skills
// Hver regel bærer sin kilde (KILDER), og siden viser kilden og datoen ved hvert fund.
// Regler, dokumentationen ikke nævner (fx en maks-længde for en skills name), er IKKE med.
// Kører i browseren og i node (test-claude-md-tjek.mjs). Ingen netværk.

export const TJEKKET = '2026-12-10';

export const KILDER = {
  memory: { navn: 'Claude Code docs: How Claude remembers your project', url: 'https://code.claude.com/docs/en/memory' },
  skills: { navn: 'Claude Code docs: Extend Claude with skills', url: 'https://code.claude.com/docs/en/skills' },
};

export const GRAENSER = {
  claudeLinjer: 200, // "target under 200 lines per CLAUDE.md file"
  filBytes: 4 * 1024 * 1024, // "Claude Code skips a CLAUDE.md file over 4 MiB"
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

// Linjer uden for kodeblokke, med kode-spans tømt. Imports i kode læses ikke
// ("Import parsing skips Markdown code spans and fenced code blocks").
function udenKode(linjer) {
  let iBlok = false, hegn = '';
  return linjer.map((l) => {
    const m = l.match(/^\s*(```+|~~~+)/);
    if (m) {
      if (!iBlok) { iBlok = true; hegn = m[1][0]; return ''; }
      if (m[1][0] === hegn) { iBlok = false; return ''; }
    }
    return iBlok ? '' : l.replace(/`+[^`]*`+/g, (x) => ' '.repeat(x.length));
  });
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
      ud.push({ linje: i + 1, sti, citeret: false, hjem: sti.startsWith('~'), absolut: /^(\/|[A-Za-z]:[\\/])/.test(sti) });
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

function hemmeligheder(linjer) {
  const fund = [];
  linjer.forEach((l, i) => { for (const [re, hvad] of HEMMELIGT) if (re.test(l)) { fund.push({ linje: i + 1, hvad }); break; } });
  return fund;
}

// --- CLAUDE.md ---------------------------------------------------------------
export function tjekClaudeMd(tekst) {
  const linjer = linjerAf(tekst);
  const n = tekst.trim() ? linjer.length : 0;
  const r = [];
  if (bytes(tekst) > GRAENSER.filBytes) r.push({ niveau: 'error', id: 'storrelse', tekst: 'The file is over 4 MiB. Claude Code skips a CLAUDE.md file this large entirely.', kilde: 'memory' });
  if (n > GRAENSER.claudeLinjer) r.push({ niveau: 'warn', id: 'laengde', tekst: `${n} lines. The docs recommend under ${GRAENSER.claudeLinjer} lines per CLAUDE.md file: longer files use more context and reduce adherence. Move step-by-step procedures into a skill.`, kilde: 'memory' });
  else if (n) r.push({ niveau: 'ok', id: 'laengde', tekst: `${n} lines - under the recommended ${GRAENSER.claudeLinjer}.`, kilde: 'memory' });

  const imp = findImports(tekst);
  for (const x of imp.filter((y) => y.citeret)) r.push({ niveau: 'warn', id: 'import-citeret', linje: x.linje, tekst: `Line ${x.linje}: ${x.sti} is in quotes, so it is not imported. Escape spaces with a backslash instead (@My\\ Docs/file.md).`, kilde: 'memory' });
  const gode = imp.filter((y) => !y.citeret);
  if (gode.length) {
    r.push({ niveau: 'info', id: 'imports', tekst: `${gode.length} import(s): ${gode.map((x) => `@${x.sti} (line ${x.linje})`).join(', ')}. Each imported file loads into context in full, together with this file - an import does not save context. Relative paths resolve from this file's folder, and imports can nest at most ${GRAENSER.importDybde} hops deep.`, kilde: 'memory' });
    const ude = gode.filter((x) => x.hjem || x.absolut);
    if (ude.length) r.push({ niveau: 'info', id: 'import-ude', tekst: `${ude.map((x) => `@${x.sti}`).join(', ')} may point outside the project. In a project CLAUDE.md, Claude Code asks for approval before loading imports from outside the working directory.`, kilde: 'memory' });
  }

  const kommentarer = (tekst.match(/^\s*<!--[\s\S]*?-->/gm) || []).length;
  if (kommentarer) r.push({ niveau: 'info', id: 'kommentarer', tekst: `${kommentarer} HTML comment block(s). Block-level comments are stripped before Claude sees the file, so use them for notes to humans only.`, kilde: 'memory' });

  for (const h of hemmeligheder(linjer)) r.push({ niveau: 'error', id: 'hemmelig', linje: h.linje, tekst: `Line ${h.linje} looks like ${h.hvad}. CLAUDE.md is loaded into every session and is often committed to git - remove it and rotate the key.`, kilde: null });

  const set = new Map();
  udenKode(linjer).forEach((l, i) => { const k = l.trim().replace(/^[-*]\s+|^\d+\.\s+/, '').toLowerCase(); if (k.length >= 15 && !k.startsWith('#')) (set.get(k) || set.set(k, []).get(k)).push(i + 1); });
  const dobbelt = [...set.values()].filter((v) => v.length > 1);
  if (dobbelt.length) r.push({ niveau: 'warn', id: 'dubletter', tekst: `${dobbelt.length} instruction(s) appear more than once (lines ${dobbelt.map((v) => v.join(' and ')).join('; ')}). Duplicates cost context; if two copies drift apart they contradict, and Claude may pick one arbitrarily.`, kilde: 'memory' });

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
  if (fm) {
    // "tools" er subagenternes felt; i en skill hedder det allowed-tools (fundet i en rigtig skill 10/12).
    const ALIAS = { tools: 'allowed-tools' };
    const forslag = (navn) => ALIAS[navn.toLowerCase()] || SKILL_FELTER.find((k) => k.replace(/[-_]/g, '') === navn.toLowerCase().replace(/[-_]/g, ''));
    for (const f of fm.felter.filter((x) => !SKILL_FELTER.includes(x.navn)))
      r.push({ niveau: 'warn', id: 'ukendt-felt', linje: f.linje, tekst: `Line ${f.linje}: "${f.navn}" is not a known frontmatter field, so Claude Code ignores it without an error.${forslag(f.navn) ? ` Did you mean "${forslag(f.navn)}"?` : ''}`, kilde: 'skills' });
    const navn = felt('name');
    if (navn) {
      const fejl = NAVN_AFVIST.find(([re]) => re.test(navn.tekst));
      if (fejl) r.push({ niveau: 'error', id: 'navn', linje: navn.linje, tekst: `The name contains ${fejl[1]}. Claude Code refuses a name like that.`, kilde: 'skills' });
    } else r.push({ niveau: 'info', id: 'navn-mangler', tekst: 'No name field: the skill takes the name of its folder.', kilde: 'skills' });
    const besk = felt('description'), naar = felt('when_to_use');
    if (!besk || !besk.tekst) r.push({ niveau: 'warn', id: 'beskrivelse', tekst: 'No description. Claude falls back to the first non-empty line of the body to decide when to use the skill. Put the main use case first in a description.', kilde: 'skills' });
    const laengde = (besk?.tekst.length || 0) + (naar?.tekst.length || 0);
    if (laengde > GRAENSER.beskrivelseTegn) r.push({ niveau: 'warn', id: 'beskrivelse-lang', tekst: `description${naar ? ' + when_to_use' : ''} is ${laengde} characters. The skill listing truncates the combined text at ${GRAENSER.beskrivelseTegn.toLocaleString('en-US')} characters, so the end is never seen.`, kilde: 'skills' });
    else if (besk?.tekst) r.push({ niveau: 'ok', id: 'beskrivelse-lang', tekst: `description${naar ? ' + when_to_use' : ''}: ${laengde} of ${GRAENSER.beskrivelseTegn.toLocaleString('en-US')} characters.`, kilde: 'skills' });
    for (const b of ['disable-model-invocation', 'user-invocable']) {
      const f = felt(b);
      if (f && !/^(true|false)$/i.test(f.tekst)) r.push({ niveau: 'warn', id: 'bool', linje: f.linje, tekst: `Line ${f.linje}: ${b} should be true or false, not "${f.tekst}".`, kilde: 'skills' });
    }
  }
  const n = tekst.trim() ? linjer.length : 0;
  if (n > GRAENSER.skillLinjer) r.push({ niveau: 'warn', id: 'laengde', tekst: `${n} lines. The docs say to keep SKILL.md under ${GRAENSER.skillLinjer} lines and move detailed reference material to separate files.`, kilde: 'skills' });
  else if (n) r.push({ niveau: 'ok', id: 'laengde', tekst: `${n} lines - under the recommended ${GRAENSER.skillLinjer}.`, kilde: 'skills' });
  for (const h of hemmeligheder(linjer)) r.push({ niveau: 'error', id: 'hemmelig', linje: h.linje, tekst: `Line ${h.linje} looks like ${h.hvad}. Skills are often shared or committed - remove it and rotate the key.`, kilde: null });
  return { type: 'skill', linjer: n, bytes: bytes(tekst), felter: fm?.felter.map((f) => f.navn) || [], resultater: r };
}

// --- MEMORY.md ---------------------------------------------------------------
// Hvor meget der faktisk indlæses: de første 200 linjer eller 25 KB, det der kommer først.
export function tjekMemoryMd(tekst) {
  const linjer = linjerAf(tekst);
  const n = tekst.trim() ? linjer.length : 0;
  let b = 0, indlaest = 0;
  for (const l of linjer) {
    const nb = bytes(l) + 1;
    if (indlaest >= GRAENSER.memoryLinjer || b + nb > GRAENSER.memoryBytes + 1) break;
    b += nb; indlaest++;
  }
  const r = [];
  if (indlaest < n) r.push({ niveau: 'warn', id: 'afskaaret', linje: indlaest + 1, tekst: `Only lines 1-${indlaest} load at session start (${indlaest >= GRAENSER.memoryLinjer ? `the ${GRAENSER.memoryLinjer}-line limit` : 'the 25 KB limit'}). Lines ${indlaest + 1}-${n} are not seen unless Claude opens the file. Keep MEMORY.md a short index and move details into topic files.`, kilde: 'memory' });
  else if (n) r.push({ niveau: 'ok', id: 'afskaaret', tekst: `All ${n} lines (${bytes(tekst).toLocaleString('en-US')} bytes) load at session start - under ${GRAENSER.memoryLinjer} lines and 25 KB.`, kilde: 'memory' });
  for (const h of hemmeligheder(linjer)) r.push({ niveau: 'error', id: 'hemmelig', linje: h.linje, tekst: `Line ${h.linje} looks like ${h.hvad}. Remove it and rotate the key.`, kilde: null });
  return { type: 'memory', linjer: n, bytes: bytes(tekst), indlaest, resultater: r };
}

// Automatisk valg: frontmatter på linje 1 = SKILL.md, ellers CLAUDE.md. MEMORY.md vælges på siden.
export function tjek(tekst, type = 'auto') {
  const t = type === 'auto' ? (linjerAf(tekst)[0].trim() === '---' ? 'skill' : 'claude') : type;
  return t === 'skill' ? tjekSkillMd(tekst) : t === 'memory' ? tjekMemoryMd(tekst) : tjekClaudeMd(tekst);
}
