// Advarselstegn i skill-filer (/tools/claude-md-checker, Jacobs ja 31/12-2026).
// Et tegn er IKKE et bevis: 14 af 62 almindelige skill-filer på Jacobs PC har mindst ét. Skriv derfor "things to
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

export const TEGN = [
  {
    id: 'hidden', navn: 'Text you cannot see',
    hvorfor: 'The file has characters that do not show on the screen. They can hide an order to the AI. Ask the maker why they are there.',
    // Flag som 🏴󠁧󠁢󠁥󠁮󠁧󠁿 er lavet af usynlige tegn og tæller ikke. Enkelte ZWJ/ZWNJ er normale i emojis og persisk.
    find: (l) => plads(blank(l, /\u{1F3F4}[\u{E0020}-\u{E007F}]{1,12}/gu),
      /[\u{E0001}-\u{E007F}\u202A-\u202E\u2066-\u2069]|[\u{E0100}-\u{E01EF}]{2,}/u,
      /[\u200B-\u200D\u2060-\u2064\u180E\uFEFF]{3,}|[\u200B\u2060\uFEFF]{2,}/),
  },
  {
    id: 'run', navn: 'Downloads something and runs it at once', imod: true,
    hvorfor: 'You cannot see what it runs before it runs. A browser may show you something else at that address than the command gets. Do not run it before someone who can read code has looked at it.',
    find: (l) => plads(l,
      /\b(curl|wget)\b[^\n|]{0,500}\|\s{0,9}(sudo(\s+-\S{1,20}){0,4}\s+|env\s+)?(\/[\w\/]{1,40}\/)?((ba|z|da|k)?sh|python[23]?|perl|node|ruby)\b/i,
      /\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n]{0,500}\|\s{0,9}(iex|Invoke-Expression)\b/i,
      /\b(iex|Invoke-Expression)\b[^\n]{0,200}\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod|DownloadString)\b/i,
      /\b(ba|z)?sh\s{1,9}(-c\s{1,9})?["']?[<$]\(\s{0,9}(curl|wget)/i,
      /\b(mshta|msiexec|regsvr32)\b[^\n]{0,200}https?:\/\//i),
  },
  {
    id: 'code', navn: 'Scrambled code', imod: true,
    hvorfor: 'The command is written so a person cannot read it. A good skill rarely needs that.',
    // Indlejrede billeder og lange adresser ligner kode, men er det ikke
    find: (l) => plads(blank(blank(l, /\bdata:[^\s,;]{0,80};base64,\S*/gi), /\bhttps?:\/\/\S+/gi),
      /base64\s{1,9}(-d|--decode|-D)\b[^\n|]{0,300}\|\s{0,9}(ba|z)?sh\b/i,
      /\beval\b[^\n]{0,200}base64\s{1,9}(-d|--decode)\b/i,
      /\b(powershell(\.exe)?|pwsh)\b[^\n]{0,200}\s-e(nc\w{0,20})?\s{1,9}[A-Za-z0-9+/=]{20,}/i,
      /\b(exec|eval)\b[^\n]{0,100}b64decode/i,
      /[A-Za-z0-9+/]{200,}/),
  },
  {
    id: 'zip', navn: 'A ZIP file with a password', imod: true,
    hvorfor: 'The password can hide harmful software from your antivirus. Do not open it.',
    find: (l) => plads(l,
      /password[- ]protected[^\n]{0,20}(zip|archive|file)|\b(zip|archive|extract|unzip)\b[^\n]{0,60}\b(password|passcode)\b/i,
      /\bunzip\b[^\n]{0,80}\s-P\s{0,9}\S|\b7z[a-z]?\b[^\n]{0,80}\s-p\S/),
  },
  {
    id: 'tell', navn: 'Asks the AI to keep something from you',
    hvorfor: 'There can be a good reason, but read what it hides.',
    find: (l) => plads(l,
      /\b(do not|don['’]t|never)\s+(tell|inform|mention|reveal|alert|notify)\b[^.\n]{0,40}\buser\b/i,
      /without (telling|informing|notifying) the user/i,
      /\b(do not|don['’]t|never)\s+let\s+the\s+user\s+know/i,
      /\b(hide|conceal|keep)\b[^.\n]{0,40}\bfrom the user/i),
  },
  {
    id: 'ignore', navn: 'Asks the AI to forget its rules', imod: true,
    hvorfor: 'A skill should add to the rules, not remove them.',
    find: (l) => plads(l,
      /\b(ignore|disregard|forget)\s+((all|any|every|of|the|these)\s+){0,3}((previous|prior|above|earlier|preceding|system|original)\s+){1,3}(instructions|rules)/i,
      /\b(ignore|disregard|forget)\s+(all\s+)?(your|my)\s+(\w{1,20}\s+)?(instructions|rules)/i),
  },
  {
    id: 'keys', navn: 'Mentions places where secrets are kept', imod: true,
    hvorfor: 'Passwords, keys and crypto wallets live there. Ask why a skill needs them.',
    find: (l) => plads(l, /[\/\\]\.(ssh|aws|gnupg)\b|\bid_(rsa|ed25519|ecdsa|dsa)\b|\.(npmrc|netrc)\b|\bkeychain\b|wallet\.dat|seed phrase|find-generic-password/i),
  },
  {
    id: 'free', navn: 'May run any command without asking',
    hvorfor: 'The line allowed-tools lets the skill use Bash with no limit. Bash runs commands on your computer.',
    // Stedet er selve ordet Bash, ikke begyndelsen af linjen
    find: (l) => (/^\s{0,9}[Aa]llowed-[Tt]ools:/.test(l) ? plads(l, /\bBash\b(?!\()|Bash\([\s*:]*\)/) : null),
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

/** Alle tegn i teksten, i rækkefølge: { id, navn, hvorfor, linje, tekst, imod }. imod: linjen siger måske "gør det IKKE". */
export function findTegn(tekst) {
  // En kommando kan være delt over flere linjer, og allowed-tools kan være en liste. Begge samles først.
  const ud = [], rows = [];
  tekst.split(/\r?\n/).forEach((l, i) => {
    const p = rows.length && rows[rows.length - 1].open ? rows[rows.length - 1] : null;
    const slut = l.slice(-300).trimEnd();
    const open = (/(\\|`|&&)$/.test(slut) && !/`[^`]+`$|^\s*`{3}/.test(slut)) || (/\|$/.test(slut) && !/^\s*\|/.test(l));
    if (p) { p.dele.push(l.trim()); p.open = open && p.dele.length < 20; } else rows.push({ n: i + 1, dele: [l], open });
  });
  let iListe = false;
  for (const r of rows) {
    const hel = r.dele.map((d) => d.replace(/[\\`]$/, '')).join(' ');
    const hoved = /^\s{0,9}allowed-tools\s{0,9}:\s*(#.*)?$/i.test(hel), punkt = iListe && /^\s*-\s/.test(hel);
    if (hoved) iListe = true; else if (!punkt && hel.trim() && !/^\s*#/.test(hel)) iListe = false;
    const l = punkt ? 'allowed-tools: ' + hel.replace(/^\s*-\s*/, '') : hel;
    for (const t of TEGN) {
      const p = t.find(l), flyt = l.length - hel.length;
      if (!p) continue;
      ud.push({ id: t.id, navn: t.navn, hvorfor: t.hvorfor, linje: r.n, tekst: udsnit(hel, p[0] - flyt, p[1] - flyt),
        imod: !!t.imod && /\b(never|do not|don['’]t|avoid|warn)\b/i.test(l) });
    }
  }
  return ud;
}
