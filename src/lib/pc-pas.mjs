// Logikken bag /tools/pc-passport (28/12-2026). Kører kun i browseren og i test-pc-pas.mjs. Intet net, intet gemmes.
// Læser teksten fra "winget list". Støttedatoerne ligger i src/data/stoettedatoer.json (hent-stoettedatoer.mjs).
// Grundregel: ved vi det ikke, siger vi det. Et program kobles kun til en dato på sit winget-Id, aldrig på et navn, der ligner.

// ---------- Tegn, der er blevet læst med Windows' gamle tegnsæt ----------
// "winget list | Set-Clipboard" i PowerShell læser UTF-8 som tegnsæt 850 (Europa) eller 437 (USA), så "é" bliver til "├®".
const CP437 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';
const CP850 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0';
export const TEGNSAET = [CP850, CP437];
const utf8 = new TextDecoder('utf-8', { fatal: true });
export function retTegn(linje) {
  if (!/[^\x00-\x7f]/.test(linje)) return linje;
  for (const saet of TEGNSAET) {
    const bytes = [];
    for (const c of linje) {
      const k = c.charCodeAt(0);
      if (k < 128) { bytes.push(k); continue; }
      const i = saet.indexOf(c);
      if (i < 0) { bytes.length = 0; break; }
      bytes.push(128 + i);
    }
    if (!bytes.length) continue;
    try { return utf8.decode(new Uint8Array(bytes)); } catch { /* var ikke ødelagt på den måde */ }
  }
  return linje;
}

// ---------- Tabellen ----------
// winget retter kolonnerne ind efter bredden på skærmen, hvor kinesiske, japanske og koreanske tegn fylder to pladser.
const BRED = /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u{1f300}-\u{1faff}]/u;
const NUL = /[\u0300-\u036f\u200b-\u200f\ufe00-\ufe0f]/;
const bredde = (c) => (NUL.test(c) ? 0 : BRED.test(c) ? 2 : 1);
function klip(linje, fra, til = Infinity) {
  let p = 0, ud = '';
  for (const c of linje) { if (p >= til) break; if (p >= fra) ud += c; p += bredde(c); }
  return ud;
}
const plads = (linje, indeks) => [...linje.slice(0, indeks)].reduce((s, c) => s + bredde(c), 0);

// Overskrifterne i wingets egne oversættelser (microsoft/winget-cli, læst 28/12-2026). Dansk findes ikke; der vises engelsk.
const OVERSKRIFTER = [
  ['Name', 'Nombre', 'Nome', 'Nom', '名前', '이름', 'Имя', '名称', '名稱'],
  ['Id', 'ID', '장치 ID', 'ИД', '識別碼'],
  ['Version', 'Versión', 'Versione', 'Versão', 'バージョン', '버전', 'Версия', '版本'],
  ['Available', 'Verfügbar', 'Disponible', 'Disponibile', 'Disponível', '利用可能', '사용 가능', 'Доступно', '可用'],
  ['Source', 'Quelle', 'Origen', 'Origine', 'Origem', 'ソース', '원본', 'Источник', '源', '來源'],
];
function findKolonner(linje) {
  const ord = ` ${linje} `;
  let fra = 0;
  const ud = [];
  for (const navne of OVERSKRIFTER) {
    const fund = navne.map((n) => [ord.indexOf(` ${n} `, fra), n]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0] || b[1].length - a[1].length)[0];
    if (!fund) { ud.push(null); continue; }
    ud.push(plads(linje, fund[0]));
    fra = fund[0] + fund[1].length;
  }
  return ud[0] === null || ud[1] === null || ud[2] === null ? null : ud;
}

// Svar: { status: 'ok', raekker, klippet, kunOpdateringer } eller { status: 'tom' | 'kommando' | 'ingen-winget' | 'ukendt' | 'ingen-raekker' }
export function laesListe(tekst) {
  const raa = String(tekst || '').replace(/^\ufeff/, '');
  if (!raa.trim()) return { status: 'tom' };
  const linjer = raa.split(/\r\n|\r|\n/).map((l) => retTegn(l));
  const raekker = [];
  let kol = null, fundet = false;
  for (let i = 0; i < linjer.length; i++) {
    const l = linjer[i];
    const ny = /^\s*-{10,}\s*$/.test(linjer[i + 1] || '') ? findKolonner(l) : null;
    if (ny) { kol = ny; fundet = true; i++; continue; }
    if (!kol || !l.trim()) continue;
    const start = kol.filter((k) => k !== null);
    const felt = (nr) => (kol[nr] === null ? '' : klip(l, kol[nr], start.find((k) => k > kol[nr])).trim());
    const r = { navn: felt(0), id: felt(1), version: felt(2), ny: felt(3), kilde: felt(4) };
    // En rigtig linje har mellemrum før Id, og et winget-Id har aldrig mellemrum. Så falder wingets egne sætninger under tabellen fra.
    if (!r.navn || !r.id || !r.version || klip(l, kol[1] - 1, kol[1]) !== ' ') continue;
    if (!/^(ARP|MSIX)\\/.test(r.id) && /\s/.test(r.id)) continue;
    raekker.push(r);
  }
  // Selve kommandoen sat ind i stedet for listen. Kun én linje: Windows' egne fejl gentager også kommandoen, men fylder flere.
  if (!fundet && /^(PS [^>\r\n]*>\s*)?winget\s+(list|upgrade)\b[^\r\n]*$/i.test(raa.trim())) return { status: 'kommando' };
  if (!fundet) return { status: /winget/i.test(raa) && raa.length < 2000 ? 'ingen-winget' : 'ukendt' };
  if (!raekker.length) return { status: 'ingen-raekker' };
  return {
    status: 'ok', raekker,
    klippet: raekker.some((r) => r.id.endsWith('…') && !/^(ARP|MSIX)\\/.test(r.id)),
    kunOpdateringer: raekker.length > 1 && raekker.every((r) => r.ny),
  };
}

// ---------- Fælles pakker, som programmer deler ----------
// Flere årgange ved siden af hinanden er meningen. De må aldrig vises som dobbelte.
const FAELLES_ID = /^(MSIX\\)?Microsoft\.(VCRedist|VCLibs|DotNet|NET\.|UI\.Xaml|WindowsAppRuntime|WinAppRuntime|WindowsAppSDK|EdgeWebView2|Services\.Store\.Engagement)/i;
const FAELLES_NAVN = /^(Microsoft )?(Visual C\+\+|Windows App Runtime|WindowsAppRuntime|ASP\.NET Core|Windows Desktop Runtime|\.NET (Framework|Runtime|Host|SDK|Native)|Edge WebView2)/i;
export const erFaelles = (r) => FAELLES_ID.test(r.id) || FAELLES_NAVN.test(r.navn);

// ---------- Støtte ----------
const major = (v) => /^(\d+)/.exec(v)?.[1];
const toTal = (v) => /^(\d+\.\d+)/.exec(v)?.[1];
// [winget-Id, produkt hos endoflife.date, udgave]. Kun produkter, hvor flere udgaver støttes samtidig med offentlige slutdatoer.
const KOBLING = [
  [/^Microsoft\.DotNet\.(?:Runtime|DesktopRuntime|AspNetCore|HostingBundle|SDK)\.(\d+)(?:_(\d+))?$/, 'dotnet', (m) => (m[2] ? `${m[1]}.${m[2]}` : m[1])],
  [/^OpenJS\.NodeJS(?:\.LTS|\.\d+)?$/, 'nodejs', (m, v) => major(v)],
  [/^Python\.Python\.(\d+\.\d+)$/, 'python', (m) => m[1]],
  [/^Microsoft\.PowerShell$/, 'powershell', (m, v) => toTal(v)],
  [/^TheDocumentFoundation\.LibreOffice(?:\.LTS)?$/, 'libreoffice', (m, v) => toTal(v)],
  [/^Oracle\.VirtualBox$/, 'virtualbox', (m, v) => toTal(v)],
  [/^BlenderFoundation\.Blender(?:\.LTS(?:\.\d+\.\d+)?)?$/, 'blender', (m, v) => toTal(v)],
  [/^WiresharkFoundation\.Wireshark$/, 'wireshark', (m, v) => toTal(v)],
  [/^EclipseAdoptium\.Temurin\.(\d+)\.(?:JDK|JRE)$/, 'eclipse-temurin', (m) => m[1]],
];
export const PRODUKTER = ['windows', ...KOBLING.map((k) => k[1])];

// slut: dato eller null. status: 'stoettet', 'slut' eller 'ukendt'. Den sidste dag tæller stadig som støttet.
const stand = (u, idag) => (u.slut ? { status: u.slut < idag ? 'slut' : 'stoettet', dato: u.slut } : { status: u.ude ? 'slut' : 'stoettet', dato: null });
export function stoette(r, produkter, idag) {
  for (const [id, produkt, udgave] of KOBLING) {
    const m = id.exec(r.id);
    if (!m) continue;
    const u = produkter[produkt]?.find((x) => x.navn === udgave(m, r.version));
    return u ? stand(u, idag) : { status: 'ukendt', dato: null };
  }
  return { status: 'ukendt', dato: null };
}

// ---------- Windows (står ikke i listen, så brugeren vælger selv) ----------
export function windowsValg(produkter) {
  return produkter.windows.flatMap((u) => {
    const m = /^(1[01])-(\d\dh\d)(?:-([ew]))?$/.exec(u.navn);
    if (!m) return [];
    const kort = `Windows ${m[1]} ${m[2].toUpperCase()}`;
    return [{ id: u.navn, kort, navn: kort + (m[3] === 'w' ? ', Home or Pro' : m[3] === 'e' ? ', Enterprise or Education' : ''), udgave: u }];
  });
}
export function windowsStand(id, produkter, idag) {
  const v = windowsValg(produkter).find((x) => x.id === id);
  return v ? { kort: v.kort, ...stand(v.udgave, idag), ekstra: Boolean(v.udgave.ekstra && v.udgave.ekstra >= idag) } : null;
}

// ---------- Mere end én ----------
const ARK = /\b(x64|x86|arm64|amd64|64[- ]?bit|32[- ]?bit)\b/gi;
const arkitektur = (s) => { const f = s.match(ARK)?.[0].toLowerCase() || ''; return /64/.test(f) && !/arm/.test(f) ? '64-bit' : /86|32/.test(f) ? '32-bit' : f; };
const kendtVersion = (v) => /^\d/.test(v);
// Navnet uden version og 32/64 bit. Et klippet navn kan ikke bruges.
export function grundnavn(r) {
  if (r.navn.endsWith('…')) return '';
  let n = r.navn.replace(ARK, ' ');
  if (kendtVersion(r.version)) {
    // "Demo 3.11.9" i version 3.11.9150.0 skal også genkendes, så hvert tal i navnet, som versionen begynder med, fjernes.
    n = n.replace(/\bv?(\d+(?:\.\d+)+)\b/gi, (hel, tal) => (r.version.startsWith(tal) ? ' ' : hel));
  }
  return n.toLowerCase().replace(/[()[\],-]+/g, ' ').replace(/\s+/g, ' ').trim();
}
export function dobbelte(raekker) {
  const grupper = [];
  const noegler = new Map();
  for (const r of raekker) {
    if (erFaelles(r) || /^MSIX\\/.test(r.id)) continue; // Store-pakker ligger ofte i flere udgaver med vilje
    const egne = [/^ARP\\/.test(r.id) || r.id.endsWith('…') ? '' : `id:${r.id}`, grundnavn(r) && `navn:${grundnavn(r)}`].filter(Boolean);
    const ramte = [...new Set(egne.map((n) => noegler.get(n)).filter(Boolean))];
    const g = ramte[0] || { r: [] };
    if (!ramte.length) grupper.push(g);
    for (const x of ramte.slice(1)) { g.r.push(...x.r); x.r = []; for (const [n, v] of noegler) if (v === x) noegler.set(n, g); }
    g.r.push(r);
    egne.forEach((n) => noegler.set(n, g));
  }
  return grupper.filter((g) => g.r.length > 1).flatMap((g) => {
    const versioner = [...new Set(g.r.map((r) => r.version).filter(kendtVersion))];
    const ark = [...new Set(g.r.map((r) => arkitektur(r.navn)).filter(Boolean))];
    // Samme version to gange er som regel ét program, der står to steder i Windows' liste.
    if (versioner.length < 2 && ark.length < 2) return [];
    const navn = g.r.map((r) => r.navn).sort((a, b) => a.length - b.length)[0];
    const og = (l) => (l.length > 2 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l.join(' and '));
    return [{ navn, hvorfor: versioner.length > 1 ? `${versioner.length} versions installed` : ark.length > 2 ? `${ark.length} builds installed` : `Both ${og(ark.sort())}`, detalje: og(versioner.length > 1 ? versioner : ark.sort()) }];
  });
}

// ---------- Hele passet ----------
export function lavPcPas({ raekker, windows, produkter, idag }) {
  const programmer = raekker.filter((r) => !erFaelles(r));
  const medNy = raekker.filter((r) => r.ny);
  const win = windowsStand(windows, produkter, idag);
  const st = raekker.map((r) => ({ navn: r.navn, version: r.version, faelles: erFaelles(r), ...stoette(r, produkter, idag) }));
  const unik = (l) => l.filter((x, i) => l.findIndex((y) => y.navn === x.navn && y.dato === x.dato) === i);
  const slut = unik(st.filter((x) => x.status === 'slut'));
  return {
    programmer: programmer.length,
    faelles: raekker.length - programmer.length,
    kendt: programmer.filter((r) => r.kilde).length,
    opdateringer: medNy.filter((r) => kendtVersion(r.version)).map((r) => ({ navn: r.navn, fra: r.version, til: r.ny })),
    ulaeseligVersion: medNy.filter((r) => !kendtVersion(r.version)).length,
    udenKilde: programmer.filter((r) => !r.kilde && !r.ny).length,
    windows: win,
    slut,
    stoettet: unik(st.filter((x) => x.status === 'stoettet')).sort((a, b) => (a.dato || '9').localeCompare(b.dato || '9')),
    udenDato: programmer.filter((r) => stoette(r, produkter, idag).status === 'ukendt').map((r) => r.navn),
    antalSlut: slut.length + (win?.status === 'slut' ? 1 : 0),
    dobbelte: dobbelte(raekker),
  };
}

// ---------- Eksemplet på siden: opdigtede programmer plus to, der findes, så støttedatoerne er rigtige ----------
const EKSEMPEL_RAEKKER = [
  ['Example Player', 'Example.Player', '4.1', '4.3', 'winget'],
  ['Sample Notes', 'Sample.Notes', '2.0.5', '2.1.0', 'winget'],
  ['Demo Zip', 'Demo.Zip', '23.1', '24.0', 'winget'],
  ['Demo Editor 7.2', 'ARP\\Machine\\X64\\DemoEditor72', '7.2', '', ''],
  ['Demo Editor 8.0', 'ARP\\Machine\\X64\\DemoEditor80', '8.0', '', ''],
  ['Sample Printer Tools', 'ARP\\Machine\\X86\\SamplePrinter', '1.9', '', ''],
  ['Example Photos', 'MSIX\\Example.Photos_1.0_x64', '1.0', '', ''],
  ['Node.js', 'OpenJS.NodeJS.23', '23.11.1', '', 'winget'],
  ['Python 3.14.2 (64-bit)', 'Python.Python.3.14', '3.14.2', '', 'winget'],
  ['Microsoft Visual C++ 2013 Redistributable (x64)', 'Microsoft.VCRedist.2013.x64', '12.0.40664.0', '', 'winget'],
  ['Microsoft Visual C++ v14 Redistributable (x64)', 'Microsoft.VCRedist.2015+.x64', '14.44.35211.0', '', 'winget'],
];
export function tabel(raekker, overskrifter = ['Name', 'Id', 'Version', 'Available', 'Source']) {
  const alle = [overskrifter, ...raekker];
  const b = (s) => [...s].reduce((n, c) => n + bredde(c), 0);
  const maks = overskrifter.map((_, i) => Math.max(...alle.map((r) => b(r[i]))));
  const linje = (r) => r.map((f, i) => f + ' '.repeat(maks[i] - b(f))).join(' ').trimEnd();
  return [linje(overskrifter), '-'.repeat(maks.reduce((x, y) => x + y + 1, -1)), ...raekker.map(linje)].join('\n');
}
export const EKSEMPEL = tabel(EKSEMPEL_RAEKKER);
export const EKSEMPEL_WINDOWS = '11-25h2-w';
