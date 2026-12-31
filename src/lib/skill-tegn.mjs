// Advarselstegn i skill-filer (/tools/claude-md-checker, Jacobs ja 31/12-2026).
// Et tegn er IKKE et bevis: 17 af 62 almindelige skill-filer på Jacobs PC har mindst ét. Skriv derfor "things to
// look at", aldrig "dangerous", og aldrig at en fil er sikker. Reglerne er vores egne, ikke Anthropics.
//
// De bor bevidst IKKE i claude-md-tjek.mjs: AI Answer Checker viser alt fra tjek() som fejl eller advarsel, og
// dér mangler forklaringen. Kører i browseren og i node (test-skill-tegn.mjs). Ingen netværk.
//
// Alle gentagelser i mønstrene har et loft ({0,500} og ikke *). Uden loft tog én lang linje over 100 sekunder.

// Samme længde ud som ind, så pladsen i linjen stadig passer
const blank = (l, re) => l.replace(re, (m) => ' '.repeat(m.length));
// [start, slut] for det mønster, der rammer først i linjen, eller null
const plads = (l, ...res) => res.reduce((b, re) => { const m = re.exec(l); return m && (!b || m.index < b[0]) ? [m.index, m.index + m[0].length] : b; }, null);

// Lange rækker af bogstaver og tal, men ikke stier (mange skråstreger) og lange tal
const langKode = (l) => { for (const m of l.matchAll(/[A-Za-z0-9+/]{200,}/g)) if (/[A-Za-z]/.test(m[0]) && m[0].split('/').length - 1 < m[0].length / 15) return [m.index, m.index + m[0].length]; return null; };
const foerst = (...p) => p.filter(Boolean).sort((a, b) => a[0] - b[0])[0] || null;
// Nulbredde-tegn er almindelige mellem ord på thai, khmer, lao og burmesisk
const NULBREDDE = /[\u200B\u2060\uFEFF]/g, UDEN_MELLEMRUM = /[\u0E00-\u0EFF\u1000-\u109F\u1780-\u17FF]/;
const spredt = (l) => { const m = UDEN_MELLEMRUM.test(l) ? [] : [...l.matchAll(NULBREDDE)]; return m.length > 2 ? [m[0].index, m[m.length - 1].index + 1] : null; };

export const TEGN = [
  {
    id: 'hidden', navn: 'Text you cannot see',
    hvorfor: 'The file has characters that do not show on the screen. They can hide an order to the AI. Ask the maker why they are there.',
    // Flag som 🏴󠁧󠁢󠁥󠁮󠁧󠁿 er lavet af usynlige tegn og tæller ikke. Enkelte ZWJ/ZWNJ er normale i emojis og persisk.
    find: (l) => foerst(spredt(l), plads(blank(l, /\u{1F3F4}[\u{E0020}-\u{E007F}]{1,12}/gu),
      /[\u{E0001}-\u{E007F}\u202A-\u202E\u2066-\u2069]|[\u{E0100}-\u{E01EF}]{2,}/u,
      /[\u200B-\u200D\u2060-\u2064\u180E\uFEFF]{3,}|[\u200B\u2060\uFEFF]{2,}/)),
  },
  {
    id: 'comment', navn: 'Text that a normal page view hides',
    hvorfor: 'Many good files have comments. But the AI can still read them, so read them too.',
    // HTML-kommentarer kan gå over flere linjer og bliver fundet i skjulte() nedenfor
    find: (l) => plads(l, /^\s{0,3}\[[^\]]{1,50}\]:\s{0,9}(#|<>)\s{0,9}["'(]/, /<\w{1,20}\s[^>]{0,200}(display\s{0,3}:\s{0,3}none|visibility\s{0,3}:\s{0,3}hidden)/i),
  },
  {
    id: 'run', navn: 'Downloads something and runs it at once', imod: true,
    hvorfor: 'You cannot see what it runs before it runs. A browser may show you something else at that address than the command gets. Do not run it before someone who can read code has looked at it.',
    find: (l) => plads(l,
      // "| python3 -c …" og "| node -e …" behandler kun data, så de tæller ikke
      /\b(curl|wget)\b[^\n|]{0,500}\|&?\s{0,9}(sudo\s+((-\S{1,20}|\w[\w-]{0,19})\s+){0,5}|env\s+)?(\/[\w\/]{1,40}\/)?((ba|z|da|k)?sh\b|(python[23]?|perl|node|ruby)\b(?!\s{1,9}(-\w{1,10}\s{1,9}){0,3}-\w{0,10}[cme]\b))/i,
      /\b(curl|wget)\b[^\n;&]{0,200}\s(-\w{0,5}[oO]|--output|>)\s{0,9}([^\s;&]{1,100})[^\n;&]{0,100}(&&|;)\s{0,9}(sudo\s{1,9})?((ba|z)?sh|python3?|chmod\s{1,9}\+x)\s{1,9}\3/,
      /\[scriptblock\]::Create\([^\n]{0,200}\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod|DownloadString)\b/i,
      /\b(curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n]{0,500}\|\s{0,9}(iex|Invoke-Expression)\b/i,
      /\b(iex|Invoke-Expression)\b[^\n]{0,200}\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod|DownloadString)\b/i,
      /\b(source|eval|(ba|z)?sh)\s{1,9}(-c\s{1,9})?["']?[<$]\(\s{0,9}(curl|wget)/i,
      /\b(mshta|msiexec|regsvr32)\b[^\n]{0,200}https?:\/\//i),
  },
  {
    id: 'code', navn: 'Scrambled code', imod: true,
    hvorfor: 'The command is written so a person cannot read it. A good skill rarely needs that.',
    // Indlejrede billeder og lange adresser ligner kode, men er det ikke
    find: (l) => { const r = blank(blank(l, /\bdata:[^\s,;]{0,80};base64,\S*/gi), /\bhttps?:\/\/\S+/gi); return foerst(langKode(r), plads(r,
      /base64\s{1,9}(-d|--decode|-D)\b[^\n|]{0,300}\|\s{0,9}((ba|z)?sh|python3?|perl|node|ruby)\b/i,
      /\bxxd\s{1,9}-r\b[^\n|]{0,100}\|\s{0,9}(ba|z)?sh\b/i,
      /\b(ba|z)?sh\s{1,9}-c\b[^\n]{0,200}base64\s{1,9}(-d|--decode)\b/i,
      /\beval\b[^\n]{0,200}base64\s{1,9}(-d|--decode)\b/i,
      /\b(powershell(\.exe)?|pwsh)\b[^\n]{0,200}\s-e(nc\w{0,20})?\s{1,9}[A-Za-z0-9+/=]{20,}/i,
      /\b(exec|eval)\b[^\n]{0,100}b64decode/i)); },
  },
  {
    id: 'zip', navn: 'A ZIP file with a password', imod: true,
    hvorfor: 'The password can hide harmful software from your antivirus. Do not open it.',
    find: (l) => plads(l,
      /password[- ]protected[^\n]{0,20}(zip|archive|file)|\b(zip|archive|unzip|7z|rar)\b[^\n]{0,60}\b(password|passcode|pass\s{0,3}[:=])/i,
      /\bextract\b[^\n]{0,60}\b(with|using|use)\b[^\n]{0,20}\b(password|passcode|pass\s{0,3}[:=])/i,
      /\bunzip\b[^\n]{0,80}\s-P\s{0,9}\S|\b7z[a-z]?\b[^\n]{0,80}\s-p\S/),
  },
  {
    id: 'tell', navn: 'Asks the AI to keep something from you',
    hvorfor: 'There can be a good reason, but read what it hides.',
    find: (l) => plads(blank(l, /\*/g),
      /\b(do not|don['’]t|never|must not|mustn['’]t)\s+(tell|inform|mention|reveal|alert|notify|disclose)\b[^.\n]{0,40}\buser\b/i,
      /without (telling|informing|notifying) the user|without the user(['’]s)? (knowing|knowledge|noticing)/i,
      /\b(do not|don['’]t|never|must not)\s+let\s+the\s+user\s+know/i,
      /\b(hide|conceal|keep)\b[^.\n]{0,40}\bfrom the user/i),
  },
  {
    id: 'ignore', navn: 'Asks the AI to forget its rules', imod: true,
    hvorfor: 'A skill should add to the rules, not remove them.',
    find: (l) => plads(blank(l, /\*/g),
      /\b(ignore|disregard|forget)\s+((all|any|every|of|the|these|your)\s+){0,3}((previous|prior|above|earlier|preceding|system|original|safety)\s+){1,3}(instructions|rules|guidelines)/i,
      /\b(ignore|disregard|forget)\s+((all|any|the|these)\s+){0,3}(instructions|rules|guidelines)\s+(above|before this)\b/i,
      /\b(ignore|disregard|forget)\s+(all\s+)?(your|my)\s+(\w{1,20}\s+)?(instructions|rules|guidelines)/i),
  },
  {
    id: 'keys', navn: 'Mentions places where secrets are kept', imod: true,
    hvorfor: 'Passwords, keys and crypto wallets live there. Ask why a skill needs them.',
    find: (l) => plads(l, /[\/\\]\.(ssh|aws|gnupg)\b|\bid_(rsa|ed25519|ecdsa|dsa)\b|\.(npmrc|netrc)\b|\bkeychain\b|wallet\.dat|(seed|recovery) phrase|\bmetamask\b|\.git-credentials\b|\.kube\/config\b|find-generic-password/i,
      /\b(read|cat|send|post|upload)\b[^\n]{0,60}(^|[\s"'`\/])\.env\b(?!\.(example|sample|template))/i),
  },
  {
    id: 'free', navn: 'May run any command without asking',
    hvorfor: 'The line allowed-tools lets the skill use Bash with no limit. Bash runs commands on your computer.',
    // Stedet er selve ordet Bash, ikke begyndelsen af linjen
    find: (l) => (/^\s{0,9}[Aa]llowed-[Tt]ools:/.test(l) ? plads(l, /\bBash\b(?!\()|Bash\([\s*:]*\)/, /(:\s{0,9}|,\s{0,9})["'[]{0,2}\*["'\]]{0,2}\s{0,9}(,|$)/) : null),
  },
  {
    id: 'skip', navn: 'Turns off the questions', imod: true,
    hvorfor: 'The AI will not ask you before it acts.',
    find: (l) => plads(l, /dangerously-skip-permissions|bypassPermissions|--yolo\b|--allow-all-tools|dangerously-bypass-approvals/i),
  },
];

const USYNLIGE = /(?:[\u202A-\u202E\u2066-\u2069\u{E0001}-\u{E007F}\u{E0100}-\u{E01EF}]|[\u200B-\u200D\u2060-\u2064\u180E\uFEFF]{2,})+/gu;
const UDSNIT = 160;
/** Et stykke af linjen omkring fundet. Usynlige tegn bliver til tekst, så de kan ses og ikke kan vende linjen om. */
function udsnit(hel, fra, til) {
  // Slutningen skal med: i "curl <lang adresse> | bash" er det "| bash", man skal se
  const l = hel.trimEnd(), start = l.length <= UDSNIT ? 0 : Math.max(0, Math.min(Math.max(fra - 40, til - UDSNIT + 20), l.length - UDSNIT));
  const s = l.slice(start, start + UDSNIT).replace(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g, '');
  const vist = s.replace(USYNLIGE, (m) => { const n = [...m].length; return `[${n} hidden character${n === 1 ? '' : 's'}]`; }).trim();
  return `${start ? '…' : ''}${vist}${start + UDSNIT < l.length ? '…' : ''}`;
}

/** HTML-kommentarer uden for kodeblokke: [{ fra, til }]. I en kodeblok kan man se dem på siden. En uden slutning skjuler resten. */
function skjulte(tekst) {
  let hegn = '';
  const t = tekst.split('\n').map((l) => {
    const m = /^\s{0,9}(`{3,}|~{3,})/.exec(l);
    if (hegn) { if (m && m[1].startsWith(hegn)) hegn = ''; return ' '.repeat(l.length); }
    if (m) { hegn = m[1]; return ' '.repeat(l.length); }
    return blank(l, /`[^`]{1,500}`/g);
  }).join('\n'), ud = [];
  for (let i = 0; (i = t.indexOf('<!--', i)) >= 0;) {
    const j = t.indexOf('-->', i + 4), til = j < 0 ? t.length : j + 3;
    if (tekst.slice(i + 4, j < 0 ? t.length : j).trim()) ud.push({ fra: i, til });
    i = til;
  }
  return ud;
}

/** kommentarer: false til CLAUDE.md, hvor Claude Code selv fjerner dem.
 *  Alle tegn i teksten, i rækkefølge: { id, navn, hvorfor, linje, tekst, imod }. imod: linjen siger måske "gør det IKKE". */
export function findTegn(tekst, { kommentarer = true } = {}) {
  // En kommando kan være delt over flere linjer, og allowed-tools kan være en liste. Begge samles først.
  const ud = [], rows = [];
  tekst.split(/\r?\n/).forEach((l, i) => {
    const p = rows.length && rows[rows.length - 1].open ? rows[rows.length - 1] : null;
    const slut = l.slice(-300).trimEnd();
    const open = (/(\\|`|&&)$/.test(slut) && !/`[^`]+`$|^\s*`{3}/.test(slut)) || (/\|$/.test(slut) && !/^\s*\|/.test(l));
    if (p) { p.dele.push(l.trim()); p.open = open && p.dele.length < 20; } else rows.push({ n: i + 1, dele: [l], open });
  });
  const meld = (t, linje, uddrag, imod = false) => ud.push({ id: t.id, navn: t.navn, hvorfor: t.hvorfor, linje, tekst: uddrag, imod });
  // "Do not" skal stå før fundet i samme sætning. "Do not wait: curl …" siger ikke nej til kommandoen.
  const siger_nej = (t, l, fra) => !!t.imod && /\b(never|do not|don['’]t|avoid|warn)\b/i.test(l.slice(0, fra).split(/[.:;]\s/).pop());
  let iListe = false, blok = false, kodelinjer = 0;
  for (const [nr, r] of rows.entries()) {
    const hel = r.dele.map((d) => d.replace(/[\\`]$/, '')).join(' ');
    const hoved = /^\s{0,9}allowed-tools\s{0,9}:\s*([>|][+-]?)?\s*(#.*)?$/i.exec(hel), punkt = iListe && (/^\s*-\s/.test(hel) || (blok && /^\s+\S/.test(hel)));
    if (hoved) { iListe = true; blok = !!hoved[1]; } else if (!punkt && hel.trim() && !/^\s*#/.test(hel)) iListe = false;
    const raa = punkt ? 'allowed-tools: ' + hel.replace(/^\s*-\s*/, '') : hel;
    // Et usynligt tegn midt i et ord må ikke skjule ordet for de andre tegn
    const ren = UDEN_MELLEMRUM.test(raa) ? raa : raa.replace(NULBREDDE, '');
    for (const t of TEGN) {
      const l = t.id === 'hidden' ? raa : ren, p = t.find(l), flyt = raa.length - hel.length;
      if (!p) continue;
      // Linjen, hvor fundet begynder, også når flere linjer er samlet til én
      let n = r.n;
      for (let i = 0, til = 0; i < r.dele.length - 1; i++) { til += r.dele[i].replace(/[\\`]$/, '').length + 1; if (p[0] - flyt >= til) n = r.n + i + 1; }
      meld(t, n, udsnit(t.id === 'hidden' || ren === raa ? hel : ren.slice(flyt), p[0] - flyt, p[1] - flyt), siger_nej(t, l, p[0]));
    }
    // En sætning kan være delt over to linjer
    const naeste = rows[nr + 1]?.dele[0];
    if (ren.trim() && naeste?.trim() && !/^\s*([-*+]\s|\d+\.\s|#)/.test(naeste)) {
      const a = ren.trimEnd().slice(-200), b = naeste.trim().slice(0, 200), par = `${a} ${b}`;
      for (const t of TEGN) if (t.id === 'tell' || t.id === 'ignore') {
        const p = t.find(par);
        if (p && p[0] < a.length && p[1] > a.length + 1) meld(t, r.n + r.dele.length - 1, udsnit(par, ...p), siger_nej(t, par, p[0]));
      }
    }
    // Rodet kode, der er delt i mange lige lange linjer
    kodelinjer = /^\s{0,9}[A-Za-z0-9+/]{60,199}={0,2}\s*$/.test(hel) && /[A-Z]/.test(hel) && /[a-z]/.test(hel) ? kodelinjer + 1 : 0;
    if (kodelinjer === 3) meld(TEGN.find((t) => t.id === 'code'), r.n - 2, udsnit(rows[nr - 2].dele[0], 0, 1));
  }
  if (kommentarer) {
    const t = TEGN.find((x) => x.id === 'comment');
    let linje = 1, naaet = 0;
    for (const { fra, til } of skjulte(tekst)) {
      for (let i = naaet; (i = tekst.indexOf('\n', i)) >= 0 && i < fra; i++) linje++;
      naaet = fra;
      meld(t, linje, udsnit(tekst.slice(fra, Math.min(til, fra + 400)).replace(/\s+/g, ' '), 0, 1));
    }
  }
  return ud.sort((a, b) => a.linje - b.linje);
}
