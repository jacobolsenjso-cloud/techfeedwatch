// Hjernen bag AI Answer Checker (29/12-2026): deler et indsat AI-svar op i kode, kommandoer, instruktionsfiler og tekst,
// og sender hvert stykke til det samme modul, som den enkelte værktøjsside bruger. Alt sker i browseren.
// Pakkeopslag (npm/PyPI) laves af siden bagefter med slaaAlleOp fra kode-tjek.mjs.
import { tjekKode, gaetSprog, samlPakker, findNoegler, skjulNoegler } from './kode-tjek.mjs';
import { forklar, KOMMANDOER } from './kommando-forklar.mjs';
import { tjek as tjekInstruks } from './claude-md-tjek.mjs';
import { analyser } from './slop-check.mjs';
import { findCitater, findTal } from './ai-quote-checker.mjs';

export const MAX_TEGN = 400000;
export const MAX_KOMMANDOER = 60;
export const TYPER = { kode: 'Code', kommando: 'Commands', instruks: 'Instruction file', tekst: 'Text', andet: 'Not checked' };

// ---------- Hvad er det for et stykke? ----------
// En fejlbesked, man har fået med. Den skal hverken læses som kommandoer eller som tekst med citater.
const FEJLBESKED = /^[ \t]*npm (?:ERR!|error|warn)(?=\s)|^Traceback \(most recent call last\)|^[ \t]+at (?:async )?[^\n(]{1,200}\(?[^\n()]{1,300}:\d+:\d+\)?\s*$|^(?:Uncaught (?:\(in promise\) )?)?(?:[A-Za-z_]\w{0,60}\.){0,6}(?:[A-Z]\w{0,60})?(?:Error|Exception)(?: \[\w+\])?: \S/m;
export const erFejlbesked = (t) => FEJLBESKED.test(t.slice(0, 20000));
const FEJLNAVN = 'an error message';
const SPROG = {
  js: 'js', jsx: 'js', javascript: 'js', mjs: 'js', cjs: 'js', node: 'js', ts: 'js', tsx: 'js', typescript: 'js', vue: 'js', svelte: 'js', astro: 'js',
  py: 'py', python: 'py', python3: 'py',
};
const SKAL = new Set(['bash', 'sh', 'shell', 'console', 'zsh', 'terminal', 'shell-session', 'shellsession', 'powershell', 'pwsh', 'ps1', 'cmd', 'bat', 'batch']);
const DOK = new Set(['md', 'markdown', 'mdx']);
// Linjer, som ChatGPT og andre sætter over en kodeboks, og som følger med, når man kopierer fra siden
const MAERKAT = /^(?:bash|sh|shell|zsh|powershell|cmd|python|py|javascript|js|jsx|typescript|ts|tsx|json|html|css|sql|yaml|text|plaintext|markdown|copy|copy code|edit)$/i;

const SIKRE = new Set(('ls cd pwd mkdir rm rmdir cp mv chmod chown curl wget tar zip unzip ssh scp sudo sed awk xargs git npm npx node docker pip pip3 python python3 yarn pnpm bun bunx brew apt apt-get dnf yum pacman ' +
  'choco winget scoop cargo rustup gem bundle composer php dotnet java mvn gradle kubectl helm terraform aws az gcloud gh wrangler vercel netlify claude codex gemini systemctl journalctl uv uvx poetry conda deno uvicorn psql mysql ollama ffmpeg ' +
  'iwr irm iex del rd md ipconfig sfc dism diskpart').split(' '));
// Ord, der også kan begynde en almindelig sætning. De skal ligne en kommando på resten af linjen.
const TVETYDIGE = new Set([...Object.keys(KOMMANDOER).filter((k) => !SIKRE.has(k)), 'bash', 'sh', 'zsh', 'eval', 'dd', 'mkfs', 'wipefs', 'shred', 'dropdb', 'make', 'go', 'export', 'source', 'open', 'set', 'service', 'format', 'time', 'test', 'start', 'code', 'env', 'export', 'reg', 'net']);
const SAETNINGSORD = /^(?:is|are|was|were|has|have|had|will|can|could|should|would|may|does|do|did|and|or|but|that|which|the|a|an|you|your|it|its|we|they|for|to|in|on|of|as|with|also|lets|helps|makes|works|uses|supports|provides|allows|commands?|projects?|users?|developers?|packages?|installs|runs)$/i;
const CMDLET = /^(?:Get|Set|New|Remove|Start|Stop|Restart|Invoke|Test|Install|Uninstall|Import|Export|Add|Clear|Copy|Move|Rename|Select|Where|ForEach|Write|Read|Out|Format|ConvertTo|ConvertFrom|Enable|Disable|Update|Register|Resolve|Expand|Compress)-(?!(?:Up|Ups|On|Ons|Only|Off|In|Out)\b)[A-Z][A-Za-z]{2,40}(?=\s|$)/;
const PROMPT = /^\s{0,8}(?:\$|PS(?: [^>\n]{1,200})?>|[A-Z]:\\[^>\n]{0,200}>)\s+(?=\S)/;

export const udenPrompt = (l) => l.replace(PROMPT, '').trim();

export function erKommando(linje) {
  if (linje.length > 4000) return false;
  if (PROMPT.test(linje)) return !/^\$\s+\d/.test(linje.trim());
  let ord = linje.trim().split(/\s+/);
  while (ord.length > 1 && /^[A-Za-z_]\w*=\S*$/.test(ord[0])) ord = ord.slice(1);
  if (CMDLET.test(ord[0] || '')) return true;
  if (ord[0] === 'sudo') ord = ord.slice(1);
  // /bin/bash er bash, og mkfs.ext4 er mkfs
  const navn = (ord[0] || '').replace(/^(?:\/usr(?:\/local)?)?\/s?bin\//, '').replace(/^mkfs\.\w+$/, 'mkfs'), rest = ord.slice(1);
  if (/^\.{0,2}\/[\w./-]+$/.test(navn) && /\.(?:sh|py|exe|bat|ps1)$|^\.\/\w/.test(navn)) return true;
  const sikker = SIKRE.has(navn), tvetydig = TVETYDIGE.has(navn);
  if (!sikker && !tvetydig) return false;
  if (rest.length && SAETNINGSORD.test(rest[0])) return false;
  const slut = /[.!?:,]$/.test(linje.trim()) && !/(?:^|\s)\.{1,2}$/.test(linje.trim());
  if (sikker) return !(slut && rest.length > 3) && !(rest.length > 6 && !/[-/.=|&"'$@:\\]/.test(rest.join(' ')));
  if (!rest.length) return false;
  return !slut && (/(?:^|\s)-{1,2}\w|[/|>$*=~\\]|\w\.\w/.test(rest.join(' ')) || (rest.length === 1 && navn !== 'go' && navn !== 'time'));
}

const KODELINJE = [
  /[;{}]\s*$/, /^\s*[)\]}]+[;,)\]}]*\s*$/, /=>/, /^\s*(?:\/\/|\/\*|\*\/|\* )/, /^\s*@[\w.]+(?:\(.*\))?\s*$/,
  /^\s*import\s+(?:[\w*{].*\sfrom\s+)?['"][^'"]+['"]/, /^\s*from\s+[\w.]+\s+import\s+[\w(*]/, /^\s*import\s+[\w.]+(?:\s+as\s+\w+)?(?:\s*,\s*[\w.]+)*\s*$/,
  /^\s*(?:const|let|var)\s+[\w$[{]/, /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|class|interface|enum)\b.*[({:]?\s*$/,
  /^\s*(?:async\s+)?def\s+\w+\s*\(/, /^\s*(?:if|elif|for|while|with|except|try|else|finally)\b.*:\s*(?:#.*)?$/, /^\s*(?:return|raise|yield|await|throw)\b(?!.*[a-z]\.\s*$)/,
  /^\s*[A-Za-z_$][\w$.[\]'"]*\s*[-+*/|&]?=\s*\S/, /^\s*[A-Za-z_$][\w$.]*\(.*\)\s*;?\s*(?:#.*)?$/, /^\s*["'][\w$ -]+["']\s*:\s*\S/, /^\s*<\/?[A-Za-z][\w.-]*(?:\s[^<>]*)?\/?>/,
];
// "Roses are red;" er en sætning, selv om den ender på semikolon
// Kildemærker og {{felter}} ender på en krølleparentes, men er ikke kode
const UDEN = /:?contentReference\[oaicite:\d+\](?:\{index=\d+\})?|\{\{\s*[\w .-]{1,40}\s*\}\}/g;
const erKode = (l) => l.length <= 4000 && KODELINJE.some((r) => r.test(l.includes('{') ? l.replace(UDEN, '') : l)) && !/^\s*[A-Z][\w'’]*(?:,? [\w'’-]+){2,};\s*$/.test(l) && !/^\s*(?:if|for|while|with|try|else|class|import|return)\b[^()=[\]{}'"]*[a-z],? [a-z]+ [a-z]+ [^()=[\]{}'"]*:\s*$/i.test(l.slice(0, 400));
const erListe = (l) => /^\s*(?:[-*+•]|\d{1,3}[.)])\s/.test(l);

// Sprog, vi ikke har et tjek til. Navnet vises, så man ved, at stykket blev sprunget over.
function andetSprog(t) {
  const s = t.trimStart().slice(0, 20000);
  if (/^<(?:!doctype|html|head|body|div|section|svg|\?xml)\b/i.test(s)) return 'HTML';
  if (/^(?:SELECT|INSERT INTO|CREATE (?:TABLE|INDEX|VIEW|DATABASE)|UPDATE \w+ SET|DELETE FROM|ALTER TABLE)\b/i.test(s)) return 'SQL';
  if (/^<\?php/.test(s)) return 'PHP';
  if (/^(?:package \w+\s*$|func \w+\()/m.test(s) && /\bfunc\b/.test(s)) return 'Go';
  if (/^\s*(?:use [\w:]+(?:::[\w{]).*;|(?:pub )?fn \w+)/m.test(s) && /\bfn \w+/.test(s)) return 'Rust';
  if (/^\s*#include\s*[<"]/m.test(s)) return 'C or C++';
  if (/^\s*(?:using [A-Z][\w.]+;|namespace [\w.]+)/m.test(s)) return 'C#';
  if (/^\s*(?:import java|package [\w.]+;|public (?:final |abstract )?class )/m.test(s)) return 'Java';
  if (/^(?:@media\b|:root\b|[.#]?[a-z][\w.#: >-]*)\s*\{\s*$/im.test(s) && /^\s*[a-z-]+\s*:\s*[^;{}]+;\s*$/m.test(s) && !/\b(?:const|let|var|function|return)\b/.test(s)) return 'CSS';
  if (/^(?:FROM \S+|# syntax=docker)/.test(s) && /^(?:RUN|CMD|COPY|ENTRYPOINT|WORKDIR)\b/m.test(s)) return 'Dockerfile';
  if (/^(?:diff --git|--- a\/|@@ -)/.test(s)) return 'diff';
  return null;
}
const pakkefil = (t) => gaetSprog(t.slice(0, 200000)) === 'json';

// CLAUDE.md, AGENTS.md eller SKILL.md. Kun når teksten selv viser det; ellers er det bare et dokument.
// Overskriften skal være filens navn. "# Setting up AGENTS.md" er en vejledning om filen.
const FILTITEL = /^#{1,2} `?(?:CLAUDE|AGENTS)(?:\.local)?\.md`?\s*(?:(?:[-–—:(]|for\s)[^\n]*)?$/i;
export function erInstruks(t) {
  const s = t.trimStart().slice(0, 6000);
  const fm = /^---[ \t]*\n([\s\S]{1,5000}?)\n---[ \t]*(?:\n|$)/.exec(s);
  if (fm) return /^name\s*:/m.test(fm[1]) && /^description\s*:/m.test(fm[1]) || /^(?:allowed-tools|disable-model-invocation|when_to_use|argument-hint)\s*:/m.test(fm[1]);
  // Et svar, der viser filen i en kodeboks, er ikke selv filen: så skal hver boks tjekkes for sig
  if (!/^#{1,2} /.test(s) || /^\s{0,3}(?:`{3,}|~{3,})[ \t]*(?:markdown|md)\b/im.test(s)) return false;
  const g = /This file provides guidance to Claude Code/i.exec(s.slice(0, 1500));
  return FILTITEL.test(s.split('\n', 1)[0]) || !!g && !/^\s{0,3}(?:`{3}|~{3})/m.test(s.slice(0, g.index));
}

// En .env-fil: kun NAVN=værdi. Den ligner kode linje for linje, men skal kun søges igennem for nøgler.
const erEnv = (t) => { const l = t.split('\n').filter((x) => x.trim() && !/^\s*#/.test(x)); return l.length > 0 && l.every((x) => /^\s*[A-Z][A-Z0-9_]{1,80}=(?:"[^"]*"|'[^']*'|\S*)\s*$/.test(x)); };
const erJson = (t) => { if (!/^\s*[[{]/.test(t) || !/["{]/.test(t)) return false; try { JSON.parse(t); return true; } catch { return false; } };

function gaetBoks(t) {
  if (erInstruks(t)) return { type: 'instruks' };
  if (erEnv(t)) return { type: 'andet', navn: 'a .env file' };
  if (/^\s*[[{]/.test(t)) { if (pakkefil(t)) return { type: 'kode', sprog: 'json' }; if (/^\s*(?:\{\s*(?:"|\}|$)|\[\s*(?:["{[\]]|-?\d[\d.eE+-]*\s*(?:,|$|\]\s*(?:$|[,}\]]))|$))/.test(t)) return { type: 'andet', navn: 'JSON', json: true }; }
  const andet = andetSprog(t);
  if (andet) return { type: 'andet', navn: andet };
  if (erFejlbesked(t)) return { type: 'andet', navn: FEJLNAVN };
  const l = t.split('\n').filter((x) => x.trim() && !/^\s*#/.test(x));
  const k = l.filter(erKommando).length, c = l.filter(erKode).length;
  if (k && k >= c) return { type: 'kommando' };
  if (c && c >= l.length * 0.3) return { type: 'kode', sprog: gaetSprog(t) };
  if (l.length && gaetSprog(t) === 'req') return { type: 'kode', sprog: 'req' };
  return { type: 'andet', navn: 'plain text' };
}
function boksType(navn, t, valgt = 'auto') {
  const n = navn.toLowerCase();
  if (Object.hasOwn(SPROG, n)) return { type: 'kode', sprog: SPROG[n] };
  if (SKAL.has(n)) return erFejlbesked(t) && !t.split('\n').some((x) => PROMPT.test(x)) ? { type: 'andet', navn: FEJLNAVN } : { type: 'kommando' };
  if (DOK.has(n)) return erInstruks(t) ? { type: 'instruks' } : { type: 'andet', navn: 'a Markdown document' };
  if (n === 'json') return pakkefil(t) ? { type: 'kode', sprog: 'json' } : { type: 'andet', navn: 'JSON', json: true };
  if (!n || ['text', 'txt', 'plaintext', 'plain'].includes(n)) {
    // Ingen sprog på boksen: så bestemmer "What is it?"
    if (valgt === 'kommando' || valgt === 'tekst') return { type: valgt };
    return valgt === 'kode' ? { type: 'kode', sprog: gaetSprog(t) } : gaetBoks(t);
  }
  return { type: 'andet', navn };
}

// ---------- Del svaret op ----------
const HEGN = /^\s{0,40}(`{3,}|~{3,})[ \t]*([^`\n]*)$/;
function delHegn(l, valgt) {
  const dele = [];
  let tekstFra = 0, afbrudt = false;
  const tekst = (til) => { if (l.slice(tekstFra, til).some((x) => x.trim())) dele.push({ type: 'tekst', fra: tekstFra, til }); };
  for (let i = 0; i < l.length; i++) {
    const m = HEGN.exec(l[i]);
    if (!m) continue;
    tekst(i);
    const navn = (m[2].trim().match(/^\{?\.?([\w+#.-]*)/) || ['', ''])[1], dok = DOK.has(navn.toLowerCase());
    let j = i + 1, inde = false, lukket = false;
    for (; j < l.length; j++) {
      const x = HEGN.exec(l[j]);
      if (!x || x[1][0] !== m[1][0]) continue;
      // Et dokument med egne kodebokse: ```markdown … ```bash … ``` … ```
      if (x[2].trim()) { if (dok && x[1].length >= m[1].length) inde = true; continue; }
      if (inde) { inde = false; continue; }
      if (x[1].length >= m[1].length) { lukket = true; break; }
    }
    const t = l.slice(i + 1, j).join('\n');
    if (t.trim()) dele.push({ ...boksType(navn, t, valgt), fra: i + 1, til: j });
    if (!lukket) afbrudt = true;
    i = j; tekstFra = j + 1;
  }
  tekst(l.length);
  return { dele, afbrudt };
}

const PROSA = /^[A-ZÆØÅÄÖÜ][^\s=(){};]*(?:\s+[^\s={};]+){2,}[.!?\]]\s*$/;
// Uden hegn: ét afsnit ad gangen (linjer mellem tomme linjer)
function delAfsnit(l) {
  const dele = [];
  let i = 0, aabenDoc = false, maerkat = '';
  while (i < l.length) {
    if (!l[i].trim()) { i++; continue; }
    let fra = i;
    while (i < l.length && l[i].trim()) i++;
    while (fra < i && MAERKAT.test(l[fra].trim())) { if (!/^(?:copy|copy code|edit)$/i.test(l[fra].trim())) maerkat = l[fra].trim().toLowerCase(); fra++; }
    if (fra === i) continue;
    // Sætninger lige under koden, uden en tom linje imellem, hører til teksten og bliver deres eget stykke
    if (!aabenDoc && (erKode(l[fra]) || erKommando(l[fra])) && !/"""|'''/.test(l.slice(fra, i).join('\n'))) while (i > fra + 1 && PROSA.test(l[i - 1]) && !erKode(l[i - 1]) && !erKommando(l[i - 1])) i--;
    const a = l.slice(fra, i), sidst = dele[dele.length - 1], t = a.join('\n');
    const doc = (t.match(/"""|'''/g) || []).length % 2 === 1;
    let d = null;
    const varAaben = aabenDoc;
    if (aabenDoc) { d = { type: 'kode', sprog: 'py' }; if (doc) aabenDoc = false; }
    else if (maerkat) { d = boksType(maerkat, t); if (d.type === 'andet' && d.navn === 'plain text') d = null; }
    if (!d) {
      const tael = a.filter((x) => !/^\s*#(?!include)/.test(x)), k = tael.filter((x, n) => erKommando(x) || (n && /[\\`|]\s*$/.test(tael[n - 1]) && erKommando(tael[0]))).length;
      const c = tael.filter((x) => erKode(x) && !erListe(x)).length, andet = c || /^\s*</.test(t) ? andetSprog(t) : null;
      if (andet) d = { type: 'andet', navn: andet };
      else if (erEnv(t)) d = { type: 'andet', navn: 'a .env file' };
      else if (!pakkefil(t) && erJson(t)) d = { type: 'andet', navn: 'JSON', json: true };
      else if (erFejlbesked(t)) d = { type: 'andet', navn: FEJLNAVN };
      else if (k && k >= tael.length * 0.6 && k >= c) d = { type: 'kommando' };
      else if (c && c >= tael.length * 0.5) d = pakkefil(t) ? { type: 'kode', sprog: 'json' } : { type: 'kode' };
      else if (sidst?.type === 'kode' && (tael.length ? a.every((x) => /^\s{2,}\S/.test(x) && !erListe(x)) : /^\s*#\s*\.{3}/.test(t))) d = { type: 'kode' };
      else d = { type: 'tekst' };
    }
    if (d.type === 'kode' && doc && !varAaben) aabenDoc = true;
    if (d.type !== 'kode') aabenDoc = false;
    maerkat = '';
    if (sidst && sidst.type === d.type && (d.type !== 'andet' || sidst.navn === d.navn)) { sidst.til = i; sidst.sprog = sidst.sprog && d.sprog && sidst.sprog !== d.sprog ? undefined : sidst.sprog || d.sprog; } else dele.push({ ...d, fra, til: i });
  }
  // En liste af pakker (requirements.txt) ligner ikke kode linje for linje
  if (dele.length === 1 && dele[0].type === 'tekst' && gaetSprog(l.join('\n')) === 'req' && /[=<>~]=/.test(l.join('\n'))) return [{ ...dele[0], type: 'kode', sprog: 'req' }];
  for (const d of dele) if (d.type === 'kode' && !d.sprog) d.sprog = gaetSprog(l.slice(d.fra, d.til).join('\n'));
  return dele;
}

export function delSvar(raa, valgt = 'auto') {
  const l = String(raa).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n'), t = l.join('\n');
  const faerdig = (dele, afbrudt = false) => ({ linjer: l.length, afbrudt, dele: dele.map((d) => ({ ...d, fra: d.fra + 1, til: d.til, tekst: l.slice(d.fra, d.til).join('\n') })) });
  if (!t.trim()) return { linjer: 0, afbrudt: false, dele: [] };
  const hel = { fra: 0, til: l.length };
  if (valgt === 'instruks' || (valgt === 'auto' && erInstruks(t))) return faerdig([{ type: 'instruks', ...hel }]);
  // "Here is your CLAUDE.md:" og så selve filen
  if (valgt === 'auto') for (let i = 1; i < Math.min(l.length, 12) && !HEGN.test(l[i - 1]); i++) if (FILTITEL.test(l[i]) && erInstruks(l.slice(i).join('\n'))) return faerdig([{ type: 'tekst', fra: 0, til: i }, { type: 'instruks', fra: i, til: l.length }]);
  if (l.some((x) => HEGN.test(x))) { const r = delHegn(l, valgt); return faerdig(r.dele, r.afbrudt); }
  if (valgt === 'kommando' || valgt === 'tekst') return faerdig([{ type: valgt, ...hel }]);
  if (valgt === 'kode') return faerdig([{ type: 'kode', sprog: gaetSprog(t), ...hel }]);
  if (/^\s*[[{]/.test(t)) { const g = gaetBoks(t); if (g.sprog === 'json' || g.json && (/[\]}]\s*$/.test(t) || erJson(t))) return faerdig([{ ...g, ...hel }]); }
  return faerdig(delAfsnit(l));
}

// ---------- Kommandoer ----------
const SKALORD = /^(?:if|then|else|elif|fi|for|do|done|while|until|case|esac|function|return|break|continue|\{|\}|[\w-]+\(\)\s*\{?)(?=\s|;|$)/;
// Det, Command Explainer ikke advarer om, men som man bør se på først. Den første springes over, når der alt er en advarsel om rm.
const HENTER = 'Downloads a script and runs it at once. Open the address and read the script first.';
const DISK = 'Can erase a whole drive.';
const FARE = [
  [/(?:^|[;&|({]\s*|["']|\b(?:sudo|xargs|then|do|-exec)\s+(?:-\w+\s+)*)(?:(?:\/usr)?\/bin\/)?(?:Remove-Item|ri|rm|rd|rmdir|del)\s(?=[^\n|;]*(?<=\s)-R(?:e(?:c(?:u(?:r(?:s(?:e)?)?)?)?)?)?\b)/i, 'Deletes a folder and everything in it. Check the path first.'],
  [/\b(?:rd|rmdir|del|erase)\b(?=[^\n|;&]*\s\/s\b)/i, 'Deletes files in all the folders below. Check the path first.'],
  [/\b(?:irm|iwr|Invoke-RestMethod|Invoke-WebRequest|DownloadString)\b[^\n;]{0,2000}\|\s*(?:iex|Invoke-Expression)\b|\b(?:iex|Invoke-Expression)\b[^\n]{0,200}\b(?:irm|iwr|Invoke-RestMethod|Invoke-WebRequest|DownloadString)\b/i, 'Downloads a script and runs it at once. Open the address and read the script first.'],
  [/\bSet-ExecutionPolicy\b[^\n;|]*\b(?:Bypass|Unrestricted)\b/i, 'Turns off a protection against running unknown scripts.'],
  // En fortolker uden argumenter kører det, den får. "| python3 -m json.tool" læser det kun.
  [/\b(?:ba|z)?sh\s+(?:-\w*c\s+["']?\$\(|<\()\s*(?:curl|wget)\b|\beval\s+["']?\$\(\s*(?:curl|wget)\b|\bsource\s+<\(\s*(?:curl|wget)\b/i, HENTER],
  [/\b(?:curl|wget)\b[^\n;]{0,2000}\|\s*(?:sudo\s+(?:-\w+\s+)?)?(?:python3?|node|perl|ruby|php)(?:\s+-)?\s*(?:$|[;&|])/i, HENTER],
  [/\b(?:curl|wget)\b[^\n;]{0,2000}\|\s*(?:sudo\s+)?tee\b[^\n;|]{0,300}\|\s*(?:sudo\s+)?(?:ba|z)?sh\b/i, HENTER],
  [/\b(?:Format-Volume|Clear-Disk|diskpart)\b|^\s*format\s+[a-z]:|\bdd\b[^\n]{0,1000}\bof=\/dev\/(?!null|stdout|stderr|tty)|\b(?:mkfs(?:\.\w+)?|wipefs)\s|>\s*\/dev\/(?:sd|hd|nvme|disk|mmcblk)/i, DISK],
  [/\bshred\s+\S/i, 'Overwrites files so they cannot be brought back.'],
  [/(?<![>&\d])>\s*\/etc\/\w/, 'Replaces a system file with something else. Make a copy of the file first.'],
  [/\bch(?:own|mod)\s+(?:-\w*R\w*|--recursive)\s[^\n;|&]*\s\/(?:\*|\s|$)/, 'Changes who can use every file on the computer. That can stop it from working.'],
  [/:\(\)\s*\{\s*:\s*\|\s*:/, 'Starts copies of itself until the computer stops answering.'],
  [/\bgit\s+(?:clean\b(?![^\n|;&]*\s-\w*n)[^\n|;&]*\s-(?:\w*f|-force)|checkout\s+(?:--\s|\.(?:\s|$))|restore\b(?![^\n|;&]*\s(?:--staged|-S)\b)\s+\S|stash\s+(?:clear|drop))/, 'Throws away changes that are not committed. They cannot be brought back.'],
  [/\bgit\s+(?:filter-branch|filter-repo)\b/, 'Rewrites the history of the project. Make a copy of the folder first.'],
  [/\bDROP\s+(?:DATABASE|SCHEMA|TABLE)\b|\bTRUNCATE\s+TABLE\b|\bdropdb\s+\S/i, 'Deletes data in a database. Check that you have a backup.'],
  [/\bterraform\s+(?:destroy\b|apply\b[^\n;|&]*\s-destroy\b)|\bkubectl\s+delete\s|\baws\s+s3\s+(?:rb\s|rm\b[^\n;|&]*\s--recursive\b)|\bdocker(?:-compose|\s+compose)\s+down\b[^\n;|&]*\s(?:-v|--volumes)\b|\bdocker\s+(?:volume\s+(?:rm|prune)|system\s+prune\b[^\n;|&]*\s--volumes)\b/, 'Deletes things that are running or stored. Check which project or server it is pointed at.'],
  [/\breg\s+delete\b|\bRemove-ItemProperty\b/i, 'Deletes settings in the Windows registry.'],
  [/\bAdd-MpPreference\b[^\n]*-Exclusion|\bSet-MpPreference\b[^\n]*-Disable/i, 'Turns off part of the virus protection.'],
];

// Det, en kommando kun nævner, er ikke det, den gør: en besked til git commit, noget, der søges efter, og en kommentar
function udenOmtale(s) {
  let u = s.replace(/(^|\s)#\s.*$/, '$1');
  if (/\bgit\b[^\n|;&]*\scommit\b/.test(u)) u = u.replace(/(\s(?:-\w*m|--message)[ =]?)(?:"[^"]*"|'[^']*')/g, '$1""');
  if (!/\|\s*(?:sudo\s+)?(?:psql|mysql|sqlite3|(?:ba|z)?sh)\b/.test(u)) u = u.replace(/(^|[;&|]\s*)((?:echo|printf|grep|rg|ack)\s)([^;&|"']*(?:"[^"]*"|'[^']*'))+/g, (m) => m.replace(/"[^"]*"|'[^']*'/g, '""'));
  return u;
}

export function kommandolinjer(tekst, fra = 1) {
  const l = tekst.split('\n'), harPrompt = l.some((x) => PROMPT.test(x)), ud = [];
  let slut = null;
  for (let i = 0; i < l.length; i++) {
    if (slut) { if (l[i].trim() === slut) slut = null; continue; }
    if (!l[i].trim() || /^\s*(?:#|::|rem\s)/i.test(l[i])) continue;
    if (harPrompt && !PROMPT.test(l[i])) continue; // det, kommandoen svarede
    const start = i;
    let s = udenPrompt(l[i]);
    while (i + 1 < l.length && /(?:[^\\]\\|\s`|\|\|?|&&)$/.test(s) && s.length < 4000 && l[i + 1].trim()) { i++; s = s.replace(/(?:\\|\s`)$/, '').trimEnd() + ' ' + udenPrompt(l[i]); }
    const h = /<<-?\s*(["']?)([A-Za-z_]\w*)\1/.exec(s);
    if (h) slut = h[2];
    if (SKALORD.test(s) || /^[A-Za-z_]\w*=[^\s]*$/.test(s)) continue;
    ud.push({ linje: fra + start, tekst: s });
  }
  return ud;
}
export function tjekKommandoer(tekst, fra = 1) {
  return kommandolinjer(tekst, fra).map(({ linje, tekst: s }) => {
    const kort = s.slice(0, 4000), dele = forklar(kort), advarsler = new Set(), hvad = [];
    for (const d of dele) {
      if (d.type !== 'kommando') continue;
      (d.advarsler || []).forEach((a) => advarsler.add(a));
      for (const x of d.dele) if (x.type === 'kommando' || x.type === 'sub') hvad.push({ navn: x.del, tekst: x.tekst || null });
    }
    const sletter = [...advarsler].some((a) => /^(?:rm -rf|This deletes)/.test(a)), kun = udenOmtale(kort);
    if (!/\s(?:--dry-?run\b|-WhatIf\b)/i.test(kort)) FARE.forEach(([re, a], n) => { if ((n || !sletter) && re.test(kun)) advarsler.add(a); });
    return { linje, tekst: s, hvad, advarsler: [...advarsler] };
  });
}

// ---------- Tekst ----------
// Ting, der hører til samtalen eller til modellens egen mekanik og ikke til det færdige svar
const RESTER = [
  ['fejl', 'A source mark that lost its source', 'This mark belongs inside the chat and points to nothing outside it. Remove it, and find the source again.', /(?:cite)?(?:turn\d{1,3}(?:search|news|view|fetch|file|image|academia)\d{1,3})+|contentReference\[oaicite:\d+\](?:\{index=\d+\})?|\boaicite:\d+|【\d+[^】\n]{0,60}】|\[cite_start\]|\[cite:\s*[\d,\s]{1,60}\]/g],
  ['fejl', 'A blank you must fill in', 'Put in the real text, or take the line out.', /\[(?:insert|your|add|enter|company|name|date|link|url|source|recipient|city|product)\b[^\]\n]{0,60}\](?![([])|\{\{\s*[\w .-]{1,40}\s*\}\}|\bLorem ipsum\b/gi],
  ['se', 'A link that shows it came from an AI', 'The end of the address tells the site, and your readers, that the link came from an AI chat. Take out the part from utm_source.', /\butm_source=(?:chatgpt\.com|openai|perplexity(?:\.ai)?|copilot\.com|gemini|claude(?:\.ai)?)\b/gi],
  ['se', 'The AI is talking about itself', 'This part is about the chat, not about your subject. Take it out if you are going to share the text.', /\bas an AI(?: language)? (?:model|assistant)\b|\bmy (?:knowledge cut-?off|training data)\b|\bI (?:can(?:no|')t|am unable to|don['’]t have (?:the ability to |access to )?)(?: browse| access)? (?:the internet|real-time)[^.\n]{0,60}/gi],
  ['se', 'A line meant for you', 'The AI said this to you. Take it out before you share the text.', /^(?:certainly|sure|absolutely|of course|great question)[!,.][^\n]{0,120}|\b(?:let me know if you(?:['’]d| would| want| need| have)|would you like me to|I hope this helps|feel free to ask)\b[^\n]{0,120}/gim],
];
const renLink = (u) => { let s = u.replace(/[.,;:!?'"*_]+$/, ''); while (s.endsWith(')') && s.split(')').length > s.split('(').length) s = s.slice(0, -1); return s; };
const EKSEMPEL = /^(?:(?:www|api|cdn|app)\.)?(?:example\.(?:com|org|net)|(?:your|my)-?(?:site|domain|website|app|company)\.\w+)$/i;
const EGEN = /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i; // siden på ens egen computer er hverken en kilde eller et eksempel

const HALE = /\S{0,2000}/y;
export function tjekTekst(tekst) {
  // Kode midt i en sætning tæller ikke som påstande
  const t = tekst.replace(/`[^`\n]{1,300}`/g, (m) => ' '.repeat(m.length));
  const brud = [0]; for (let i = t.indexOf('\n'); i >= 0; i = t.indexOf('\n', i + 1)) brud.push(i + 1);
  const linje = (p) => { let a = 0, b = brud.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (brud[m] <= p) a = m; else b = m - 1; } return a + 1; };
  const rester = [], links = new Map();
  for (const [niveau, titel, hjaelp, re] of RESTER) for (const m of t.matchAll(re)) {
    // Hele det sidste ord med, og skjult før der klippes. Ellers kan en halv nøgle blive vist.
    HALE.lastIndex = m.index + m[0].length; const hale = /\s$/.test(m[0]) ? '' : HALE.exec(t)[0];
    rester.push({ niveau, titel, tekst: hjaelp, linje: linje(m.index), kode: hale.length > 7 ? skjulNoegler((m[0] + hale).trim()).slice(0, 160) : m[0].trim().slice(0, 160) });
  }
  for (const m of t.matchAll(/https?:\/\/[^\s<>[\]"'`|\\^{}]{3,2000}/gi)) {
    const u = renLink(m[0]); let vaert = '';
    try { vaert = new URL(u).hostname; } catch { continue; }
    if (!EGEN.test(vaert) && !links.has(u)) links.set(u, { url: u, vaert, linje: linje(m.index), eksempel: EKSEMPEL.test(vaert) });
  }
  const udenLinks = t.replace(/https?:\/\/[^\s<>[\]"'`]{3,2000}/gi, (m) => ' '.repeat(m.length));
  const citater = findCitater(udenLinks).map((c) => ({ tekst: c.tekst, linje: linje(c.fra) }));
  // Kun tal, der kan slås op: procent, beløb, årstal, store tal og decimaltal. "3 steps" er ikke en påstand.
  const set = new Set(), tal = [];
  for (const x of findTal(udenLinks)) {
    const v = Math.abs(x.v?.[0] ?? 0), raa = x.raa.trim().replace(/[.,;:]+$/, '');
    if (!(x.pct || x.valuta || x.faktor > 1 || v >= 100 || !Number.isInteger(v)) || set.has(raa)) continue;
    set.add(raa); tal.push({ tekst: raa, linje: linje(x.fra) });
  }
  const s = analyser(t), taelle = new Map();
  for (const f of s.fund) { const n = f.tekst.toLowerCase(); taelle.set(n, { tekst: f.tekst, antal: (taelle.get(n)?.antal || 0) + 1, forslag: f.forslag }); }
  return { ord: s.antalOrd, rester, citater, tal, links: [...links.values()], fraser: [...taelle.values()].sort((a, b) => b.antal - a.antal) };
}

// ---------- Det hele ----------
const NIVEAU = { error: 'fejl', warn: 'se' };
export function tjekSvar(raa, valgt = 'auto') {
  const { dele, linjer, afbrudt } = delSvar(raa, valgt);
  const kode = { sprog: [], fund: [], pakker: [] }, kommandoer = [], instruks = [], andre = [];
  const pakker = [], sprog = new Set();
  for (const d of dele) {
    const flyt = d.fra - 1;
    // Nøgler er lige farlige i en .env-fil eller et brev. De andre typer har deres eget tjek.
    const findes = new Set();
    if (d.type === 'kode' || d.type === 'kommando') {
      const r = tjekKode(d.tekst.replace(/^(\s*)(`{3,}|~{3,})/gm, (m) => ' '.repeat(m.length)), d.type === 'kommando' ? 'sh' : d.sprog);
      for (const f of r.fund) { const linje = f.linje ? f.linje + flyt : f.linje; if (f.gruppe === 'noegle') findes.add(linje); kode.fund.push({ ...f, linje }); }
      r.sprog.forEach((s) => sprog.add(s));
      for (const { linjer: paa, ...p } of r.pakker) for (const x of paa) pakker.push({ ...p, linje: x + flyt });
    }
    if (d.type !== 'kode' && d.type !== 'instruks') { let paa = d.fra, sidst = 0; for (const n of findNoegler(d.tekst)) {
      for (let i = d.tekst.indexOf('\n', sidst); i >= 0 && i < n.pos; i = d.tekst.indexOf('\n', i + 1)) { paa++; sidst = i + 1; }
      const linje = paa;
      if (d.type === 'kommando' && findes.has(linje)) continue;
      kode.fund.push({ gruppe: 'noegle', niveau: 'fejl', titel: n.titel, tekst: 'Take it out before you save or share this. If it is a real key and has been shared, make a new one and turn the old one off.', linje, kode: skjulNoegler(n.vist).slice(0, 160) });
    } }
    if (d.type === 'kommando') for (const x of tjekKommandoer(d.tekst, d.fra)) kommandoer.push(x);
    // Kommandoer midt i en sætning: "Run `sudo rm -rf …`". Kun dem, man skal se på, ellers bliver listen lang.
    if (d.type === 'tekst') d.tekst.split('\n').forEach((x, i) => {
      for (const m of x.matchAll(/`([^`]{2,400})`/g)) if (/\S\s+\S/.test(m[1]) && erKommando(m[1].trim())) for (const y of tjekKommandoer(m[1].trim(), d.fra + i)) if (y.advarsler.length) kommandoer.push(y);
    });
    if (d.type === 'instruks') {
      for (const x of delHegn(d.tekst.split('\n'), 'auto').dele) if (x.type === 'kommando') for (const y of tjekKommandoer(d.tekst.split('\n').slice(x.fra, x.til).join('\n'), d.fra + x.fra)) if (y.advarsler.length) kommandoer.push(y);
      const r = tjekInstruks(d.tekst, 'auto');
      instruks.push({ type: r.type, fra: d.fra, til: d.til, tekst: d.tekst, fund: r.resultater.filter((x) => NIVEAU[x.niveau]).map((x) => ({ niveau: NIVEAU[x.niveau], linje: x.linje ? x.linje + flyt : null, tekst: x.tekst })) });
    }
    if (d.type === 'andet') {
      const x = { navn: d.navn, fra: d.fra, til: d.til, fejl: null };
      if (d.json) try { JSON.parse(d.tekst); x.ok = true; } catch { x.fejl = 'This is not valid JSON. Often it is a missing quote or a comma too many. Comments and "..." are not allowed either.'; }
      andre.push(x);
    }
  }
  kode.pakker = samlPakker(pakker); kode.sprog = [...sprog];
  // Teksten beholder sin plads, så linjenumrene passer til det, man indsatte
  const tekstdele = dele.filter((d) => d.type === 'tekst');
  let tekst = null;
  if (tekstdele.length) {
    const l = Array(linjer).fill('');
    for (const d of tekstdele) d.tekst.split('\n').forEach((x, i) => { l[d.fra - 1 + i] = x; });
    tekst = { ...tjekTekst(l.join('\n')), raa: tekstdele.map((d) => d.tekst.trim()).join('\n\n') };
  }
  return { linjer, afbrudt, dele: dele.map(({ tekst: _, ...d }) => d), kode, kommandoer, instruks, tekst, andre };
}
