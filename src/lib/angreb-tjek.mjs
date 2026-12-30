// Logikken bag /tools/attack-tracer (30/12-2026). Kører i browseren og i node (test-angreb-tjek.mjs).
// Læsningen af loggen ligger i robot-tjek.mjs. Her afgøres, hvad der blev forsøgt, og hvad serverens svar betyder.
// Tre domme: tjek (serveren svarede på noget følsomt), ukendt (en log kan ikke afgøre det) og afvist.
// Vi siger aldrig "hacket" eller "sikker", for det kan en log ikke bevise.
// Alt i en log kan være skrevet af angriberen. Vis det kun som ren tekst.
import { laesIp, lavSamler } from './robot-tjek.mjs';

const MANGE_LOGIN = 10;  // så mange login-forsøg fra én adresse er gæt. Færre kan være ejeren selv.
const MANGE_404 = 40;    // så mange sider, der ikke findes, fra én adresse
const MAX_IP = 300000, MAX_STIER = 300, MAX_BEVIS = 12;

// ---------- Gør en sti læsbar ----------
// Angribere skjuler sig bag %2e%2e og dobbelt kodning. Der pakkes ud to gange, og kommentarer i SQL fjernes.
export function pakUd(raa) {
  let s = String(raa || '').slice(0, 8000).replace(/\\x([0-9a-f]{2})/gi, '%$1');
  for (let i = 0; i < 2 && s.includes('%'); i++) {
    const foer = s;
    s = s.replace(/(?:%[0-9a-f]{2})+/gi, (x) => { try { return decodeURIComponent(x); } catch { return x.replace(/%([0-7][0-9a-f])/gi, (_, h) => String.fromCharCode(parseInt(h, 16))); } });
    if (s === foer) break;
  }
  return s.toLowerCase();
}
// Deler i sti og spørgsmål, uden domæne foran. MySQL udfører /*!…*/, så her fjernes kun tegnene. Andre kommentarer fjernes helt.
export function delSti(raa) {
  const s = pakUd(raa).replace(/^https?:\/\/[^/?#]*/, '') || '/';
  const i = s.indexOf('?');
  return { sti: (i === -1 ? s : s.slice(0, i)).replace(/\/{2,}/g, '/'), spoerg: i === -1 ? '' : s.slice(i + 1).replace(/\+/g, ' ').replace(/\/\*!\d*/g, ' ').replace(/\/\*[^]{0,200}?\*\//g, ' ').replace(/\*\//g, ' ') };
}

// ---------- Hvad blev der forsøgt? ----------
// Navne som powershell og eval( står også i artikler og søgninger. Derfor skal der følge en rigtig kommando med.
const KODE = /\$\{jndi:|\(\)\s?\{ ?:;|<\?php|php:\/\/(?:input|filter)|auto_prepend_file|allow_url_include|invokefunction|call_user_func_array|[;|`&]\s?(?:wget|curl|chmod|nc|bash|sh)\s+(?:-|https?:|\/|\$|\d{3}|\d{1,3}\.|[\w-]{1,60}\.\w)|\/bin\/(?:ba)?sh\b|cmd\.exe(?:\?\s?\/|\s|\/c)|powershell(?:\.exe)?\s+(?:-|iex\b|\()/;
const KODE_SPOERG = /\bphpinfo\(|\b(?:system|eval|exec|passthru|shell_exec|base64_decode)\(\s?[^)\s]/;
const KODE_STI = /^\/(?:gponform\/|boaform\/|hnap1|_ignition\/execute-solution|actuator\/gateway|cgi-bin\/(?:luci|\.\.|[^/]*\.sh)|shell$|device\.rsp|goform\/)/;
const FILER = /(?:\.\.[/\\]){2,}|\/\.\.;\/|\.\.[/\\](?:[\w-]{1,60}[/\\]){0,3}(?:wp-config\.php|configuration\.php|\.env)|\/etc\/(?:passwd|shadow)\b|\/proc\/self\/|\bwin\.ini\b|\bboot\.ini\b|\bfile:\/\/|\?(?:[^&]*&)*(?!(?:s|q|query|search)=)[\w[\]-]{1,60}=[^&]{0,200}wp-config\.php/;
const SQL = /\bunion\s+(?:all\s+)?select\s*(?:\d|null\b|char\(|concat|@@|\*|['"(]|0x|[\w,.]{1,80}\s+from\b)|\binformation_schema\b|\bsleep\(\s?\d|\bbenchmark\(|\bpg_sleep\(|\bextractvalue\(|\bupdatexml\(|\bwaitfor\s+delay\b|\bxp_cmdshell\b|['"]\s?(?:or|and)\s+['"]?\d+['"]?\s?=\s?['"]?\d|\b(?:or|and)\s+1\s?=\s?1\b|\border\s+by\s+\d+\s?(?:--|#)/;
// 1 and 4821=4821, ' or 'a'='a
const SQL_ENS = /\b(?:or|and)\s+\(?(\d{1,6})\s?=\s?\1\b|['"]\s?(?:or|and)\s+['"](\w{0,20})['"]\s?=\s?['"]\2/;
const SCRIPT = /<script\b|<svg[\s/]+onload|<img[^>]{0,200}\bonerror\s?=|\bjavascript:\s?(?:alert|eval|document)|\bonmouseover\s?=\s?['"]?alert/i;
const HEMMELIG = /\/\.env(?:[._~-][\w.~-]*)?$|\/[\w-]+\.env$|\/\.(?:git|svn|hg)(?:\/|$)|\/\.git(?:-credentials|config)$|\/\.aws\/|\/\.ssh\/|\/\.docker\/|\/\.kube\/|\/id_(?:rsa|dsa|ed25519)\b|\/\.ht(?:passwd|access)$|\/\.(?:s3cfg|npmrc|netrc|pgpass|bash_history|dockercfg|ds_store)$|\/wp-config\.php[._~-]\w*$|\/wp-config\.(?:bak|old|txt|save|swp|orig)$|\/(?:credentials|secrets?|service-account|serviceaccountkey|sftp-config|appsettings(?:\.\w+)?)\.(?:json|ya?ml|txt)$|\/\.vscode\/|\/\.idea\/|\/web\.config$|\/docker-compose[\w.-]*\.ya?ml$|\/(?:phpinfo|info|php_info)\.php$|\/server-(?:status|info)$|\/actuator\/(?:env|heapdump|configprops)$|\/storage\/logs\/laravel\.log$|\/wp-content\/debug\.log$|\/config\/database\.ya?ml$|^\/phpinfo$|\/@vite\/env|^\/debug\/default\/view$|^\/(?:_profiler\/phpinfo|containers\/json|_cat\/indices|v2\/_catalog|telescope\/requests)$/;
const KOPI = /\.(?:sql|bak|sqlite3?|mdb|dump)(?:\.(?:gz|zip|bz2|xz))?$|\/(?:backups?|db|database|dump|www|wwwroot|site|website|web|public_html|htdocs|old|mysql|wp-content)\.(?:zip|rar|7z|tar|tgz|gz|tar\.(?:gz|bz2|xz))$/;
const BAGDOER = /\/(?:wp-content\/uploads|\.well-known|wp-content\/cache|upload|uploads)\/(?:[^/]+\/){0,6}(?!index\.php$)[^/]+\.(?:php[3-8]?|phtml|phar)$|\/(?:c99|r57|wso\d*|b374k|alfa(?:new|shell|cgiapi)?|shell\d*|webshell|cmd|indoxploit|wp_filemanager|upl|0x\w*|xleet\w*|leafmailer|marijuana|adminfuns|gecko-new|priv8)\.php[3-8]?$|\/hellopress\//;
const OPSAETNING = /^(?:\/[\w-]+)?\/wp-admin\/(?:setup-config|install)\.php$|^\/(?:install|setup|installer)\.php$/;
const WORDPRESS = /\/(?:wp-login\.php|wp-config\.php|xmlrpc\.php|wlwmanifest\.xml|wp-admin(?:\/|$)|wp-includes\/|wp-content\/|wp-json\/wp\/v2\/users)/;
// Adgang til databasen er værd at vide, også når den findes.
const DATABASE = /^\/(?:[\w-]+\/)?(?:phpmyadmin[\w.-]*|pma\d*|myadmin|mysqladmin|dbadmin|adminer[\w.-]*\.php)(?:\/|$)/;
const SYSTEM = /^\/(?:sdk\/weblanguage|\+cscoe\+\/logon\.html|evox\/about|developmentserver\/metadatauploader|actuator\/health)$|^\/(?:[\w-]+\/)?(?:solr|jenkins|hudson|manager\/html|host-manager|owa|ecp|autodiscover|telescope|geoserver|druid|remote\/login|remote\/fgt_lang|sslvpn[\w.-]*|dana-na|global-protect|nagios|zabbix|grafana|kibana|_cat\/indices|_profiler|horizon|cpanel|webdav|containers\/json|v2\/_catalog|administrator|joomla|drupal|magento|typo3)(?:\/|$)/;
// Et manglende billede eller et afvist kald fra WordPress selv er ikke et forsøg.
const WP_NORMAL = /\/wp-(?:content|includes)\/.*\.(?!php|xml)\w{2,5}$|\/wp-admin\/admin-(?:ajax|post)\.php$|\/wp-json\/wp\/v2\/users\/me$/;
const WP_I_BRUG = /\/wp-(?:content|includes)\/.*\.(?:css|js|png|jpe?g|webp|svg|gif|woff2?)$|\/wp-login\.php$|\/wp-admin\/admin-ajax\.php$/;
// Filer, som browsere selv spørger efter, og løse billeder. De tæller ikke som "mange sider, der ikke findes".
const STOEJ = /\/(?:robots|ads|app-ads|security)\.txt$|\.(?:ico|png|jpe?g|gif|webp|avif|svg|css|js|map|woff2?)$/;
const EGEN_MAALING = /\/(?:server-(?:status|info)|actuator\/\w+)$/;
const LOGIN = /\/(?:wp-login\.php|xmlrpc\.php|administrator(?:\/index\.php)?|(?:[\w-]+\/){0,3}(?:log-?in|sign-?in|sign_in|auth|authenticate|session|sessions)(?:\.(?:php|aspx?|jsp|html))?)\/?$/;
const SCANNER = /\b(sqlmap|nikto|nuclei|masscan|zgrab|gobuster|dirbuster|dirsearch|wpscan|nmap|acunetix|nessus|openvas|feroxbuster|ffuf|wfuzz|l9explore|l9tcpid|censysinspect|internetmeasurement|cms-checker|jorgee|zmeu|whatweb|arachni|leakix)\b/;

// Teksterne på siden. tjek = hvad man skal gøre, når serveren svarede. ukendt = hvorfor en log ikke kan afgøre det.
export const SLAGS = {
  hemmelig: { navn: 'Looked for your secret files', om: 'Files like these can hold passwords, keys or details about your server.', tjek: 'Open the address in a private window. If you see passwords or keys, change them first, then remove the file.', ukendt: 'The server neither said yes nor a clear no. Open the address in a private window to be sure.' },
  kopi: { navn: 'Looked for a backup or a database', om: 'A forgotten copy of your site can hold everything in it.', tjek: 'Open the address in a private window. If a file is downloaded, move it out of the public folder and change the passwords in it.', ukendt: 'The server neither said yes nor a clear no. Open the address in a private window to be sure.' },
  bagdoer: { navn: 'Looked for a back door', om: 'These are names of files that intruders leave behind to get back in.', tjek: 'Look for the file on your server. If you did not put it there, someone else may have. Ask your host for help before you delete it.', ukendt: 'The server neither said yes nor a clear no. Look for the file on your server.' },
  phpunit: { navn: 'Looked for an open test tool', om: 'An old test file from PHPUnit can let strangers run code on your server.', tjek: 'Remove PHPUnit from the public site, or block the folder it is in. Then look for files that you did not put there.', ukendt: 'The server neither said yes nor a clear no. Look for the file on your server.' },
  opsaetning: { navn: 'Looked for an unfinished installation', om: 'An open setup page can let a stranger take over a site.', ukendt: 'Open the address. If it says that the site is already installed, all is well. If it lets you set up the site, finish the setup or remove the file.' },
  login: { navn: 'Guessed passwords', om: `At least ${MANGE_LOGIN} tries to log in from the same address.`, tjek: 'After wrong tries, the server sent this address on to another page. That can mean a login worked. Check who has logged in, and change the password.', ukendt: 'Many login pages give the same answer to a right and a wrong password. Check the list of logins in your system.' },
  kode: { navn: 'Tried to run code on your server', om: 'The address holds a command and not just a page name.', ukendt: 'A log shows that the server answered, not if the command ran. Keep the system and its plugins updated.' },
  filer: { navn: 'Tried to read files outside your site', om: 'The address tries to climb out of the public folder.', ukendt: 'The answer can be a normal page. Open the address yourself. You should not see the contents of a system file.' },
  sql: { navn: 'Tried to trick your database', om: 'The address holds pieces of database language.', ukendt: 'Your site can answer with a normal page even when the trick failed. Keep the system and its plugins updated.' },
  script: { navn: 'Tried to plant a script', om: 'The address holds code meant to run in a visitor’s browser.', ukendt: 'A log cannot show if the page passed the code on. Keep the system and its plugins updated.' },
  system: { navn: 'Looked for systems you may not use', om: 'Such as WordPress or phpMyAdmin. Robots try them on every website.', ukendt: 'Something answered. That is normal if you use the system. If you do, make sure it is updated and has a strong password.' },
  scanner: { navn: 'Used a scanning program', om: 'The visitor gave the name of a program that looks for weak spots. Some belong to researchers.', ukendt: 'It opened ordinary pages. That alone is not a break-in.' },
  leder: { navn: 'Tried many pages that do not exist', om: `At least ${MANGE_404} missing pages from the same address. Old links or a search robot can also be the reason.` },
};

const FOELSOM = new Set(['hemmelig', 'kopi', 'bagdoer', 'phpunit']);

// Finder slagsen. Det farligste først, så én linje kun tæller ét sted. null = et almindeligt besøg.
export function findSlags(raaSti, andet = '', status = '') {
  const s = delSti(raaSti), a = String(andet).split('\n').map((x) => x.slice(0, 4000)).join('\n').toLowerCase();
  if (/\/eval-stdin\.php$/.test(s.sti)) return 'phpunit';
  const alt = `${s.sti}?${s.spoerg}`;
  if (KODE.test(alt) || KODE_SPOERG.test(s.spoerg) || KODE_STI.test(s.sti) || /\$\{jndi:|\(\)\s?\{ ?:;/.test(a)) return 'kode';
  if (FILER.test(alt)) return 'filer';
  if (SQL.test(s.spoerg) || SQL.test(s.sti) || SQL_ENS.test(s.spoerg)) return 'sql';
  if (SCRIPT.test(alt)) return 'script';
  // "/.env/", "/ .env" og "/.env%00" er den samme fil.
  if (HEMMELIG.test(s.sti) || HEMMELIG.test(s.sti.replace(/[\u0000-\u0020]+/g, '').replace(/\/$/, ''))) return 'hemmelig';
  if (OPSAETNING.test(s.sti)) return 'opsaetning';
  if (BAGDOER.test(s.sti)) return 'bagdoer';
  if (KOPI.test(s.sti)) return 'kopi';
  if (DATABASE.test(s.sti)) return 'system';
  // Har man selv systemet, er et svar helt normalt. Kun et nej viser, at nogen ledte efter noget, der ikke er der.
  if (/^4/.test(status) && !WP_NORMAL.test(s.sti) && (WORDPRESS.test(s.sti) || SYSTEM.test(s.sti))) return 'system';
  if (SCANNER.test(a.split('\n').filter((x) => !/^https?:/.test(x)).join('\n'))) return 'scanner';
  return null;
}

// Hvad betyder serverens svar?
export function doemSvar(slags, status) {
  const n = Number(status);
  if (n >= 400 && n < 500) return 'afvist';
  if (FOELSOM.has(slags) && ((n >= 200 && n < 300 && n !== 204) || n === 304)) return 'tjek';
  return 'ukendt';
}
const ORDEN = { tjek: 0, ukendt: 1, afvist: 2 };
const vaerst = (a, b) => (a === null || ORDEN[b] < ORDEN[a] ? b : a);

// Tider som tal (Unix) gøres læsbare. Alt andet vises, som det står i loggen.
export function visTid(t) {
  const s = String(t || '');
  if (!/^\d{10}(?:\.\d+)?$|^\d{13}$|^\d{16}$|^\d{19}$/.test(s)) return s.slice(0, 40);
  const hele = s.split('.')[0];
  return new Date(Number(hele.slice(0, 10)) * 1000).toISOString().replace('.000Z', 'Z');
}

// Til at sammenligne tider. Apache skriver 29/Dec/2026:10:00:00 +0000.
const tidTal = (t) => Date.parse(visTid(t).replace(/^(\d{1,2})\/(\w{3})\/(\d{4}):/, '$1 $2 $3 '));

export function lavAngrebsSamler(lister) {
  const ipKort = new Map(), fund = new Map(), husket = new Map();
  const tal = { laest: 0, linjer: 0, ulaeste: 0, medSti: 0, udenStatus: 0, forsoeg: 0, adresser: 0, tjek: 0, ukendt: 0, afvist: 0, falskeRobotter: 0 };
  const svar200 = new Set(), svarNej = new Set();
  let brugerWp = false; // loggen viser, at siden selv kører WordPress

  const laeg = (slags, dom, sti, status, a, antal = 1) => {
    const k = `${slags}|${dom}`;
    let f = fund.get(k);
    if (!f) fund.set(k, f = { slags, dom, antal: 0, ip: new Set(), stier: new Map(), flere: 0 });
    f.antal += antal; f.ip.add(a.ip);
    const n = String(sti).slice(0, 300), x = f.stier.get(n);
    if (x) { x.antal += antal; if (status) x.status.add(status); }
    else if (f.stier.size < MAX_STIER) f.stier.set(n, { antal, status: new Set(status ? [status] : []) });
    else f.flere++;
    tal.forsoeg += antal; tal[dom] += antal;
    a.forsoeg += antal; a.dom = vaerst(a.dom, dom); a.slags.add(slags);
  };
  const bevis = (l, b, dom) => { if (l.length < MAX_BEVIS) l.push({ ...b, dom }); else if (dom === 'tjek') { const i = l.findIndex((x) => x.dom !== 'tjek'); if (i !== -1) l[i] = { ...b, dom }; } };

  const paaBesoeg = (p, d, opslag) => {
    let a = ipKort.get(d.ip);
    if (!a) {
      const h = opslag(laesIp(d.ip));
      a = { ip: d.ip, besoeg: 0, forsoeg: 0, dom: null, slags: new Set(), foerst: '', sidst: '', robot: null, login: null, wp: null, firma: '', n404: 0, stier404: null, bevis: [], bevis404: [], privat: h.has('privat'), cloudflare: h.has('cloudflare') };
      if (ipKort.size < MAX_IP) ipKort.set(d.ip, a);
    }
    a.besoeg++;
    if (p.tid) { a.foerst ||= p.tid; a.sidst = p.tid; }
    if (d.robot && (!a.robot || d.status === 'falsk')) a.robot = { navn: d.robot.token, firma: d.robot.firma, status: d.status };
    // Adressen står på et firmas liste, men loggen har intet robotnavn. Grok Builds adresser lejes ud og tæller ikke.
    if (!d.robot && (d.status === 'ok' || d.firma === 'Meta')) a.firma = d.firma;
    if (!p.sti) return;
    tal.medSti++;
    if (!p.status) tal.udenStatus++;
    const b = { tid: p.tid, metode: p.metode, sti: String(p.sti).slice(0, 300), status: p.status };

    const nogle = `${p.status}|${p.sti}|${p.andet}`;
    let v = husket.get(nogle);
    if (v === undefined) {
      const s = delSti(p.sti).sti;
      v = { slags: findSlags(p.sti, p.andet, p.status), login: LOGIN.test(s), wp: /\/wp-login\.php$/.test(s), wpSti: WORDPRESS.test(s), iBrug: WP_I_BRUG.test(s), egen: EGEN_MAALING.test(s), sti404: STOEJ.test(s) ? '' : s.slice(0, 120) };
      if (husket.size < 100000) husket.set(nogle, v);
    }
    if (v.iBrug && (p.status === '200' || p.status === '304')) brugerWp = true;
    if (v.egen && /^(?:127\.|::1$)/.test(d.ip)) return; // serverens egen overvågning
    // Login gemmes og afgøres til sidst, for først da ved vi, om der var mange.
    if (v.login && p.metode === 'POST' && (!v.slags || v.slags === 'system')) {
      const l = (a.login ??= { antal: 0, slags: v.slags, stier: new Map(), bevis: [] });
      const n = b.sti.split('?')[0], x = l.stier.get(n) || { antal: 0, wp: v.wp, status: new Map() };
      x.antal++; x.status.set(p.status, (x.status.get(p.status) || 0) + 1);
      if (l.stier.size < 20 || l.stier.has(n)) l.stier.set(n, x);
      l.antal++;
      if (l.bevis.length < MAX_BEVIS) l.bevis.push(b);
      else if (/^3/.test(p.status)) l.bevis[MAX_BEVIS - 1] = b;
      return;
    }
    if (!v.slags) {
      if (p.status === '404' || p.status === '410') {
        // Forskellige sider tæller, ikke den samme side mange gange.
        if (v.sti404) { a.n404++; if ((a.stier404 ??= new Set()).size < MANGE_404 && !a.stier404.has(v.sti404)) { a.stier404.add(v.sti404); if (a.bevis404.length < 6) a.bevis404.push(b); } }
      }
      return;
    }
    // Et nej fra WordPress' egne adresser siger kun noget, hvis siden ikke selv kører WordPress. Det ved vi først til sidst.
    if (v.slags === 'system' && v.wpSti) {
      const w = (a.wp ??= { stier: new Map(), bevis: [] }), n = w.stier.size < 50 || w.stier.has(`${p.status}|${b.sti}`) ? b.sti : '', k = `${p.status}|${n}`;
      w.stier.set(k, (w.stier.get(k) || 0) + 1);
      if (w.bevis.length < MAX_BEVIS) w.bevis.push(b);
      return;
    }
    const dom = doemSvar(v.slags, p.status);
    if (FOELSOM.has(v.slags)) { const n = delSti(p.sti).sti; if (dom === 'tjek') { if (svar200.size < 1000) svar200.add(n); } else if (dom === 'afvist' && svarNej.size < 1000) svarNej.add(n); }
    laeg(v.slags, dom, b.sti, p.status, a);
    bevis(a.bevis, b, dom);
  };

  const samler = lavSamler(lister, paaBesoeg);
  return {
    linje: samler.linje,
    erJson: samler.erJson,
    // Kaldes én gang, når alt er læst.
    resultat() {
      const r = samler.resultat().tal;
      tal.laest = r.laest; tal.linjer = r.linjer; tal.ulaeste = r.ulaeste; tal.falskeRobotter = r.falsk;
      const spredt = new Map(); // få login-forsøg fra hver adresse, men mange i alt
      for (const a of ipKort.values()) {
        if (tidTal(a.sidst) < tidTal(a.foerst)) [a.foerst, a.sidst] = [a.sidst, a.foerst]; // nyeste linje øverst
        if (a.wp && !brugerWp) {
          for (const [k, n] of a.wp.stier) laeg('system', 'afvist', k.slice(4), k.slice(0, 3), a, n);
          for (const b of a.wp.bevis) bevis(a.bevis, b, 'afvist');
        }
        const l = a.login;
        if (l && l.antal < MANGE_LOGIN) for (const [sti, x] of l.stier) { const s = spredt.get(sti) || { sti, antal: 0, ip: 0 }; s.antal += x.antal; s.ip++; spredt.set(sti, s); }
        if (l && l.antal >= MANGE_LOGIN) {
          for (const [sti, x] of l.stier) {
            const nej = [...x.status].filter(([s]) => /^4/.test(s)).reduce((n, [, m]) => n + m, 0);
            const videre = x.status.get('302') || 0, igen = x.status.get('200') || 0;
            // WordPress viser login-siden igen (200) ved forkert kode og sender videre (302) ved rigtig.
            // Kun et skift fra mange 200 til færre 302 siger noget. Er alt 302, er det bare sådan, siden er sat op.
            const lykkedes = x.wp && igen >= 5 && videre < igen ? videre : 0;
            const forkert = x.wp && igen >= 5 ? igen : 0;
            if (nej) laeg('login', 'afvist', sti, '', a, nej);
            if (forkert) laeg('login', 'afvist', sti, '200', a, forkert);
            if (lykkedes) laeg('login', 'tjek', sti, '302', a, lykkedes);
            const rest = x.antal - nej - forkert - lykkedes;
            if (rest) laeg('login', 'ukendt', sti, '', a, rest);
          }
          for (const b of l.bevis) bevis(a.bevis, b, /^302/.test(b.status) ? 'tjek' : 'afvist');
        } else if (l && !brugerWp && [...l.stier].every(([sti, x]) => WORDPRESS.test(sti.toLowerCase()) && [...x.status.keys()].every((s) => s === '404' || s === '410'))) {
          // Få forsøg mod et WordPress-login, der ikke findes.
          for (const [sti, x] of l.stier) for (const [s, n] of x.status) laeg('system', 'afvist', sti, s, a, n);
          for (const b of l.bevis) bevis(a.bevis, b, 'afvist');
        }
        if (a.stier404?.size >= MANGE_404 && !a.firma && !['ok', 'net'].includes(a.robot?.status)) {
          laeg('leder', 'afvist', '', '404', a, a.n404);
          for (const b of a.bevis404) bevis(a.bevis, b, 'afvist');
        }
      }
      const mistaenkte = [...ipKort.values()].filter((a) => a.forsoeg);
      tal.adresser = mistaenkte.length;
      const tjekStier = new Set([...fund.values()].filter((f) => f.dom === 'tjek').flatMap((f) => [...f.stier.keys()].map((s) => delSti(s).sti)));
      const sorter = (l) => l.sort((x, y) => ORDEN[x.dom] - ORDEN[y.dom] || y.forsoeg - x.forsoeg);
      return {
        tal,
        tjekSteder: tjekStier.size,
        // Mange login-forsøg fordelt på mange adresser. Ingen enkelt adresse får skylden.
        spredtLogin: [...spredt.values()].filter((s) => s.antal >= 50 && s.ip >= 10).sort((x, y) => y.antal - x.antal)[0] || null,
        // Mange følsomme adresser, der alle får ja, og ingen, der får nej: siden siger nok ja til alt.
        sigerJaTilAlt: svar200.size >= 4 && svarNej.size === 0,
        fund: [...fund.values()].sort((x, y) => ORDEN[x.dom] - ORDEN[y.dom] || y.antal - x.antal)
          .map((f) => ({ ...f, ip: f.ip.size, stier: [...f.stier].map(([sti, x]) => ({ sti, antal: x.antal, status: [...x.status] })).sort((x, y) => y.antal - x.antal) })),
        adresser: mistaenkte.length ? sorter(mistaenkte) : [...ipKort.values()].sort((x, y) => y.besoeg - x.besoeg),
      };
    },
  };
}
export function tjekAngreb(tekst, lister) {
  const s = lavAngrebsSamler(lister);
  for (const l of String(tekst).split(/\r\n|\r|\n/)) s.linje(l);
  return s.resultat();
}
