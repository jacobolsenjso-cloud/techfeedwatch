// Logikken bag /tools/ai-code-checker (27/12-2026): typiske fejl i AI-skrevet JavaScript, TypeScript og Python.
// Alt undtagen slaaOp() er ren tekstanalyse i browseren. slaaOp() sender KUN pakkenavne til npm og PyPI.
// Koden bliver aldrig kørt. Test: test-kode-tjek.mjs.

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const SPROG = { js: 'JavaScript / TypeScript', py: 'Python', json: 'package.json', req: 'requirements.txt' };
export const MAX_PAKKER = 60;

// ---------- Hvilket sprog er det? ----------
export function gaetSprog(t) {
  const s = t.trim();
  if (/^\{/.test(s) && /"(dependencies|devDependencies|peerDependencies|optionalDependencies)"\s*:/.test(s)) return 'json';
  const l = s.split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));
  if (l.length && l.every((x) => /^(\w+\+\w+:\/\/.*|-{1,2}[a-z][\w-]*.*|[A-Za-z0-9][\w.-]*(\[[\w,\s.-]+\])?\s*((===|==|>=|<=|~=|!=|<|>|@).*|;.*)?(#.*)?)$/.test(x)) && (l.length > 1 || /[=<>~]=/.test(l[0]))) return 'req';
  const taelle = (re) => (s.match(re) || []).length;
  const py = taelle(/^\s*(def |class \w+.*:\s*$|from [\w.]+ import |import [\w.]+(\s+as \w+)?\s*$|elif |except\b.*:|if .*:\s*$|for .* in .*:\s*$|with .*:\s*$|pip3? install )/gm) + taelle(/\bself\.|\bNone\b|\bTrue\b|\bFalse\b/g);
  const js = taelle(/\b(const|let|var|function|await|typeof|export|interface)\b|=>|===|\brequire\(|;\s*$|^\s*(npm|yarn|pnpm|bun) (i|install|add) |\}\s*from\s*['"]/gm);
  return py > js ? 'py' : 'js';
}

// Et helt AI-svar: kun det, der står mellem ``` og ```, er kode. Linjenumrene bevares ved at tømme de andre linjer.
const HEGN = { js: 'js', jsx: 'js', javascript: 'js', mjs: 'js', cjs: 'js', ts: 'js', tsx: 'js', typescript: 'js', vue: 'js', svelte: 'js', astro: 'js', py: 'py', python: 'py', python3: 'py', bash: 'sh', sh: 'sh', shell: 'sh', console: 'sh', powershell: 'sh', zsh: 'sh' };
export function delOp(tekst, valgt = 'auto') {
  const t = tekst.replace(/\r\n?/g, '\n');
  const linjer = t.split('\n');
  const hegn = linjer.map((l, i) => [i, l.match(/^\s*(?:`{3,}|~{3,})\s*([\w+-]*)/)]).filter(([, m]) => m);
  if (!hegn.length) return { blokke: [{ sprog: valgt === 'auto' ? gaetSprog(t) : valgt, tekst: t }], hegn: false, sprunget: [] };
  const blokke = [], sprunget = [];
  for (let k = 0; k < hegn.length; k += 2) {
    const fra = hegn[k][0] + 1, til = hegn[k + 1]?.[0] ?? linjer.length;
    const indhold = linjer.slice(fra, til).join('\n');
    if (!indhold.trim()) continue;
    const navn = hegn[k][1][1].toLowerCase();
    let sprog = HEGN[navn];
    if (!sprog && (!navn || ['json', 'txt', 'text', 'plaintext'].includes(navn))) {
      sprog = gaetSprog(indhold);
      if (navn === 'json' && sprog !== 'json') sprog = null;
    }
    if (!sprog) { sprunget.push(navn); continue; }
    if (valgt !== 'auto' && sprog !== 'sh' && !navn) sprog = valgt;
    blokke.push({ sprog, tekst: '\n'.repeat(fra) + indhold });
  }
  return { blokke, hegn: true, sprunget: [...new Set(sprunget)] };
}

// ---------- Lille lexer ----------
// Giver koden i samme længde med indholdet af strenge og kommentarer tømt, så et mønster i en tekst ikke tæller som kode.
export function laes(t, sprog) {
  const ud = t.split('');
  const kommentarer = [], strenge = [], stak = [];
  const tom = (a, b) => { for (let i = a; i < b; i++) if (ud[i] !== '\n') ud[i] = ' '; };
  let i = 0, forrige = '', ord = '', uafsluttet = null;
  const py = sprog === 'py', n = t.length;
  const kommentar = (a, b) => { kommentarer.push({ pos: a, tekst: t.slice(a, b) }); tom(a, b); };
  while (i < n) {
    const c = t[i];
    if (py ? c === '#' : c === '/' && t[i + 1] === '/') { let j = t.indexOf('\n', i); if (j < 0) j = n; kommentar(i, j); i = j; continue; }
    if (!py && c === '/' && t[i + 1] === '*') { let j = t.indexOf('*/', i + 2); if (j < 0) { uafsluttet = { pos: i, hvad: 'comment' }; j = n; } else j += 2; kommentar(i, j); i = j; continue; }
    if (c === '"' || c === "'" || (!py && c === '`')) {
      const tre = py && t.startsWith(c.repeat(3), i), slut = tre ? c.repeat(3) : c, flere = tre || c === '`';
      const f = py && /(^|[^\w])(f|rf|fr)$/i.test(t.slice(Math.max(0, i - 3), i));
      const a = i + slut.length; let j = a, lukket = false, dybde = 0;
      while (j < n) {
        if (t[j] === '\\') { j += 2; continue; }
        if (c === '`' && t[j] === '$' && t[j + 1] === '{') { dybde++; j += 2; continue; }
        if (c === '`' && dybde) { if (t[j] === '{') dybde++; else if (t[j] === '}') dybde--; j++; continue; }
        if (!flere && t[j] === '\n') break;
        if (t.startsWith(slut, j)) { lukket = true; break; }
        j++;
      }
      j = Math.min(j, n);
      if (!lukket && flere) uafsluttet = { pos: i, hvad: 'string' };
      strenge.push({ pos: i, a, b: j, tekst: t.slice(a, j), tegn: slut, f, foerste: tre && (!forrige || /[:\n]/.test(forrige)) });
      tom(a, j);
      i = lukket ? j + slut.length : j; forrige = '"'; ord = ''; continue;
    }
    if (!py && c === '/' && (!forrige || /[(,=:[!&|?{;+]/.test(forrige) || /^(return|typeof|case|in|of)$/.test(ord))) {
      let j = i + 1, klasse = false;
      while (j < n && t[j] !== '\n') { if (t[j] === '\\') { j += 2; continue; } if (t[j] === '[') klasse = true; else if (t[j] === ']') klasse = false; else if (t[j] === '/' && !klasse) break; j++; }
      if (t[j] === '/') { tom(i + 1, j); i = j + 1; forrige = '"'; ord = ''; continue; }
    }
    if ('([{'.includes(c)) stak.push({ c, pos: i });
    else if (')]}'.includes(c)) { const par = { ')': '(', ']': '[', '}': '{' }[c]; if (stak.at(-1)?.c === par) stak.pop(); }
    if (/\w/.test(c)) ord = /\w/.test(t[i - 1] || '') ? ord + c : c; else if (!/\s/.test(c)) ord = '';
    if (!/\s/.test(c)) forrige = c;
    i++;
  }
  return { kode: ud.join(''), kommentarer, strenge, aabne: stak, uafsluttet };
}

// ---------- Pakker ----------
const NODE = new Set('assert buffer child_process cluster console constants crypto dgram diagnostics_channel dns domain events fs http http2 https inspector module net os path perf_hooks process punycode querystring readline repl stream string_decoder sys timers tls trace_events tty url util v8 vm wasi worker_threads zlib async_hooks'.split(' '));
const PYSTD = new Set('__future__ abc aifc argparse array ast asynchat asyncio asyncore atexit audioop base64 bdb binascii bisect builtins bz2 calendar cgi cgitb chunk cmath cmd code codecs codeop collections colorsys compileall concurrent configparser contextlib contextvars copy copyreg cProfile crypt csv ctypes curses dataclasses datetime dbm decimal difflib dis distutils doctest email encodings ensurepip enum errno faulthandler fcntl filecmp fileinput fnmatch fractions ftplib functools gc genericpath getopt getpass gettext glob graphlib grp gzip hashlib heapq hmac html http idlelib imaplib imghdr imp importlib inspect io ipaddress itertools json keyword lib2to3 linecache locale logging lzma mailbox mailcap marshal math mimetypes mmap modulefinder msvcrt multiprocessing netrc nis nntplib ntpath nturl2path numbers opcode operator optparse os ossaudiodev pathlib pdb pickle pickletools pipes pkgutil platform plistlib poplib posix posixpath pprint profile pstats pty pwd py_compile pyclbr pydoc pyexpat queue quopri random re readline reprlib resource rlcompleter runpy sched secrets select selectors shelve shlex shutil signal site smtpd smtplib sndhdr socket socketserver spwd sqlite3 sre_compile sre_constants sre_parse ssl stat statistics string stringprep struct subprocess sunau symtable sys sysconfig syslog tabnanny tarfile telnetlib tempfile termios test textwrap this threading time timeit tkinter token tokenize tomllib trace traceback tracemalloc tty turtle turtledemo types typing unicodedata unittest urllib uu uuid venv warnings wave weakref webbrowser winreg winsound wsgiref xdrlib xml xmlrpc zipapp zipfile zipimport zlib zoneinfo compression annotationlib'.split(' '));
// Python: navnet i "import x" er ikke altid navnet i "pip install".
const PYNAVN = { cv2: 'opencv-python', PIL: 'pillow', yaml: 'PyYAML', sklearn: 'scikit-learn', bs4: 'beautifulsoup4', dotenv: 'python-dotenv', skimage: 'scikit-image', dateutil: 'python-dateutil', jwt: 'PyJWT', Crypto: 'pycryptodome', serial: 'pyserial', git: 'GitPython', docx: 'python-docx', pptx: 'python-pptx', fitz: 'PyMuPDF', MySQLdb: 'mysqlclient', telegram: 'python-telegram-bot', discord: 'discord.py', OpenSSL: 'pyOpenSSL', magic: 'python-magic', attr: 'attrs', pkg_resources: 'setuptools', jose: 'python-jose', slugify: 'python-slugify', websocket: 'websocket-client', zmq: 'pyzmq', usb: 'pyusb', nacl: 'PyNaCl', win32com: 'pywin32', win32api: 'pywin32', win32con: 'pywin32', win32gui: 'pywin32', gi: 'PyGObject', wx: 'wxPython', rest_framework: 'djangorestframework', corsheaders: 'django-cors-headers', environ: 'django-environ', decouple: 'python-decouple', socketio: 'python-socketio', engineio: 'python-engineio', multipart: 'python-multipart', faiss: 'faiss-cpu', haystack: 'haystack-ai', ruamel: 'ruamel.yaml', umap: 'umap-learn', mpl_toolkits: 'matplotlib', pylab: 'matplotlib', OpenGL: 'PyOpenGL', Xlib: 'python-xlib', ldap: 'python-ldap', kafka: 'kafka-python', speech_recognition: 'SpeechRecognition', psycopg2: 'psycopg2', googleapiclient: 'google-api-python-client', google_auth_oauthlib: 'google-auth-oauthlib', flask_cors: 'flask-cors', whisper: 'openai-whisper', Bio: 'biopython', rdkit: 'rdkit', pytz: 'pytz' };
const GOOGLE = { generativeai: 'google-generativeai', genai: 'google-genai', auth: 'google-auth', oauth2: 'google-auth', protobuf: 'protobuf', adk: 'google-adk' };
// Fælles navnerum, hvor ét importnavn dækker mange pakker. De kan ikke slås op ud fra importen alene.
const PYRUM = new Set(['google', 'azure', 'opentelemetry', 'snowflake', 'zope', 'backports', 'airflow']);
// Kendte pakker: bruges til "mente du" og til at nøjes med et lille opslag hos PyPI.
const KENDT = {
  npm: 'express react react-dom next vue lodash axios chalk commander moment dayjs uuid dotenv typescript webpack vite eslint prettier jest mocha zod mongoose mongodb mysql2 redis sequelize prisma socket.io cors body-parser jsonwebtoken bcrypt bcryptjs passport nodemailer puppeteer playwright cheerio sharp multer openai langchain stripe tailwindcss postcss autoprefixer rxjs three date-fns node-fetch cross-env nodemon winston helmet svelte astro fastify koa discord.js electron vitest turbo react-router-dom framer-motion'.split(' '),
  pypi: 'requests numpy pandas flask django fastapi scipy matplotlib tensorflow torch scikit-learn opencv-python pillow pyyaml beautifulsoup4 selenium sqlalchemy boto3 botocore pytest pydantic uvicorn aiohttp httpx cryptography celery redis psycopg2 psycopg2-binary pymongo jinja2 click rich tqdm seaborn plotly transformers openai anthropic langchain streamlit gunicorn python-dotenv lxml nltk spacy keras xgboost paramiko setuptools black mypy ruff playwright scrapy'.split(' '),
};
const NPMNAVN = /^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-zA-Z0-9~-][a-zA-Z0-9._~-]*$/;
const LOKAL = new Set('src app lib components utils hooks pages styles assets config types services store shared features common'.split(' '));

export function npmNavn(sti) {
  if (!sti || /^[.\/~#$]|^@\/|:|\$\{|\s/.test(sti)) return null;
  const d = sti.split('/'), navn = sti[0] === '@' ? d.slice(0, 2).join('/') : d[0];
  if (!NPMNAVN.test(navn) || NODE.has(navn) || (d.length > 1 && LOKAL.has(navn))) return null;
  return navn;
}
export const pyNorm = (s) => s.toLowerCase().replace(/[-_.]+/g, '-');
function pyNavn(sti) {
  const d = sti.split('.'), rod = d[0];
  if (!rod || PYSTD.has(rod)) return null;
  if (rod === 'google' && d[1] === 'cloud' && d[2]) return `google-cloud-${d[2].replace(/_v\d.*$/, '').replace(/_/g, '-')}`;
  if (rod === 'google' && GOOGLE[d[1]]) return GOOGLE[d[1]];
  if (PYRUM.has(rod)) return null;
  return Object.hasOwn(PYNAVN, rod) ? PYNAVN[rod] : rod;
}
// Linjeskiftene huskes for den seneste tekst, så mange fund i en lang tekst ikke tæller forfra hver gang.
let talt = null, skift = [];
const linjeAf = (t, pos) => {
  if (t !== talt) { talt = t; skift = []; for (let i = t.indexOf('\n'); i >= 0; i = t.indexOf('\n', i + 1)) skift.push(i); }
  let a = 0, b = skift.length;
  while (a < b) { const m = (a + b) >> 1; if (skift[m] < pos) a = m + 1; else b = m; }
  return a + 1;
};

// Installationslinjer: "npm install x", "pip install y". Uden flag, stier og adresser.
// En kommando kan fortsætte på næste linje med \ (bash), ` (PowerShell) eller ^ (cmd).
const FORTSAT = /(?:\\|[ \t][`^])[ \t]*\r?$/;
const KOMMANDO = /^[ \t]*(?:[$>%!]\s*)?(?:sudo )?(npm|pnpm|yarn|bun|pip3?|python3? -m pip|py -m pip|poetry|uv) /;
// "pip \" på sin egen linje kan være pakken pip i en lang liste. Kun med en underkommando er det en ny kommando.
const NY_KOMMANDO = /^[ \t]*(?:[$>%!]\s*)?(?:sudo )?(?:npm|pnpm|yarn|bun|pip3?|python3? -m pip|py -m pip|poetry|uv) +[a-z]/;
// Kun kommandoerne, og hver samlet på én linje. Alt andet bliver til mellemrum, så pladserne stadig passer til linjenumrene.
// En linje, der selv er en kommando, samles ikke med den før: "cd app && \" og så "npm install x".
// "cd app && npm install x": hvert led får sin egen linje. Pladserne er de samme, og tegn i citat og kommentarer røres ikke.
const LED = /(?<!\S)#[^\n]*|'[^'\n]*'?|"(?:\\.|[^"\\\n])*"?|&&|\|\||;/g;
function delLed(kode, raa) {
  const ny = raa.split('');
  for (const m of kode.matchAll(LED)) if (/^(&&|\|\||;)$/.test(m[0])) { for (let i = 0; i < m[0].length; i++) ny[m.index + i] = ' '; ny[m.index + m[0].length - 1] = '\n'; }
  return ny.join('');
}
function kunKommandoer(kode0, raa0) {
  const raa = delLed(kode0, raa0), kode = kode0 === raa0 ? raa : delLed(kode0, kode0);
  const r = raa.split('\n'), er = kode.split('\n').map((l, i) => KOMMANDO.test(l) && (NY_KOMMANDO.test(l) || !i || !FORTSAT.test(r[i - 1])));
  let ud = '', med = false;
  for (let i = 0; i < r.length; i++) {
    med = er[i] || (med && FORTSAT.test(r[i - 1]));
    const videre = med && i + 1 < r.length && !er[i + 1] && FORTSAT.test(r[i]);
    ud += (med ? (videre ? r[i].replace(FORTSAT, (x) => ' '.repeat(x.length)) : r[i]) : ' '.repeat(r[i].length)) + (i + 1 < r.length ? (videre ? ' ' : '\n') : '');
  }
  return ud;
}
// Flag, hvor næste ord er en værdi og ikke en pakke.
const VAERDI = {
  npm: new Set('--workspace --registry --prefix --filter --tag --cache --userconfig --omit --include --install-strategy --script-shell --dir --cwd --modules-folder --cache-dir --backend --config -F -C'.split(' ')),
  pip: new Set('-r -c -e -t -i -f -p -C --requirement --constraint --editable --target --index-url --extra-index-url --index --default-index --find-links --platform --python-version --implementation --abi --prefix --root --src --proxy --cache-dir --log --timeout --retries --trusted-host --no-binary --only-binary --progress-bar --upgrade-strategy --report --config-settings --cert --client-cert --python'.split(' ')),
  poetry: new Set('-G -E -C -P --group --extras --python --platform --source --markers --directory --project'.split(' ')),
  uv: new Set('-r -c -m -p --group --extra --optional --python --marker --index --default-index --index-url --extra-index-url --find-links --tag --branch --rev --package --requirements --constraints --bounds --script --directory --project'.split(' ')),
};
function fraKommandoer(kode, raa, ud) {
  const t = kunKommandoer(kode, raa);
  const re = /^[ \t]*(?:[$>%!]\s*)?(?:sudo )?(?:(npm|pnpm|yarn|bun) (?:install|i|add)|(?:python3? -m |py -m |uv )?(pip3?) install|(poetry|uv) add)[ \t]+(.+)$/gm;
  for (const m of t.matchAll(re)) {
    const npm = !!m[1], fra = m.index + m[0].length - m[4].length;
    const ord = [...m[4].replace(/\s+#.*$/, '').split(/&&|\|\||;|\|/)[0].matchAll(/\S+/g)];
    // "npm -w navn" vælger en mappe, men "pnpm -w" og "yarn -W" har ingen værdi. "bun -c" er en indstillingsfil.
    const vaerdi = VAERDI[npm ? 'npm' : m[2] ? 'pip' : m[3]], medVaerdi = (o) => vaerdi.has(o) || (o === '-w' && m[1] === 'npm') || (o === '-c' && m[1] === 'bun');
    for (let i = 0; i < ord.length; i++) {
      const linje = linjeAf(raa, fra + ord[i].index);
      const o = ord[i][0].replace(/^['"]|['"]$/g, '');
      if (medVaerdi(o)) { i++; continue; }
      if (!o || /^[-.\/~\\<]|:|\.(txt|whl|tgz|zip|gz)$/.test(o)) continue;
      if (npm) { const navn = o.replace(/(.)@.*$/, '$1'); if (NPMNAVN.test(navn)) ud('npm', navn, linje, false); }
      else { const navn = o.match(/^[A-Za-z0-9][\w.-]*/)?.[0]; if (navn) ud('pypi', navn, linje, false); }
    }
  }
}

export function findPakker(blok, laest) {
  const { sprog, tekst: t } = blok, liste = [];
  const ud = (oeko, navn, linje, gaettet, importnavn) => { liste.push({ oeko, navn, linje, gaettet, importnavn: importnavn && importnavn !== navn ? importnavn : undefined }); };
  if (sprog === 'json') {
    let j; try { j = JSON.parse(t); } catch { return liste; }
    for (const felt of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      const o = j?.[felt]; if (!o || typeof o !== 'object') continue;
      const start = t.indexOf(`"${felt}"`);
      for (const [navn, v] of Object.entries(o)) {
        const alias = String(v).match(/^npm:(@?[^@]+)/);
        if (!alias && /^(file|link|workspace|portal|git|github|https?|git\+\w+):|^[\w-]+\/[\w.-]+(#.*)?$/.test(String(v))) continue;
        const rigtig = alias ? alias[1] : navn;
        if (NPMNAVN.test(rigtig)) ud('npm', rigtig, linjeAf(t, Math.max(0, t.indexOf(`"${navn}"`, start))), false);
      }
    }
    return liste;
  }
  if (sprog === 'req') {
    t.split('\n').forEach((l, i) => {
      const s = l.replace(/(^|\s)#.*$/, '').trim();
      if (!s || s[0] === '-' || /^[.\/]|^\w+(\+\w+)?:\/\//.test(s) || /@\s*(https?|git|file)/.test(s)) return;
      const navn = s.match(/^[A-Za-z0-9][\w.-]*/)?.[0];
      if (navn) ud('pypi', navn, i + 1, false);
    });
    return liste;
  }
  fraKommandoer(sprog === 'sh' ? t : laest.kode, t, ud);
  if (sprog === 'js') {
    for (const m of laest.kode.matchAll(/(?:\bfrom|\bimport|\brequire\s*\(|\bimport\s*\()\s*(['"`])/g)) {
      const s = laest.strenge.find((x) => x.a === m.index + m[0].length);
      const navn = s && npmNavn(s.tekst);
      if (navn) ud('npm', navn, linjeAf(t, s.a), false);
    }
  } else if (sprog === 'py') {
    for (const m of laest.kode.matchAll(/^[ \t]*(?:from[ \t]+([A-Za-z_][\w.]*)[ \t]+import[ \t]+\(?[ \t]*(\w+)?|import[ \t]+([A-Za-z_][^\n;]*))/gm)) {
      const linje = linjeAf(t, m.index + m[0].length);
      const stier = m[1] ? [/^google(\.cloud)?$/.test(m[1]) && m[2] ? `${m[1]}.${m[2]}` : m[1]] : m[3].split(',').map((x) => x.trim().split(/\s+/)[0]);
      for (const sti of stier) { if (!/^[A-Za-z_][\w.]*$/.test(sti)) continue; const navn = pyNavn(sti); if (navn) ud('pypi', navn, linje, !Object.hasOwn(PYNAVN, sti.split('.')[0]), sti.split('.')[0]); }
    }
  }
  return liste;
}

// Samme pakke nævnt flere steder bliver til én. Et navn fra "pip install" vinder over et gæt ud fra importen.
export function samlPakker(liste) {
  const m = new Map();
  for (const p of liste) {
    const id = p.oeko + ' ' + (p.oeko === 'pypi' ? pyNorm(p.navn) : p.navn), g = m.get(id);
    if (!g) m.set(id, { ...p, linjer: [p.linje] });
    else { if (!g.linjer.includes(p.linje)) g.linjer.push(p.linje); if (g.gaettet && !p.gaettet) { g.gaettet = false; g.navn = p.navn; } }
  }
  return [...m.values()].map(({ linje, ...p }) => ({ ...p, linjer: p.linjer.sort((a, b) => a - b) }));
}

// Afstand, hvor to ombyttede nabobogstaver tæller som én fejl (reqeusts -> requests).
export function afstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
export function ligner(oeko, navn) {
  const x = oeko === 'pypi' ? pyNorm(navn) : navn.toLowerCase();
  if (KENDT[oeko].includes(x) || x.length < 4) return null;
  return KENDT[oeko].find((k) => k.length > 3 && afstand(x, k) <= (k.length > 7 ? 2 : 1)) || null;
}

const DAG = 864e5;
const dato = (ms) => new Date(ms).toISOString().slice(0, 10);

// Ét opslag. Svaret er kun "findes ikke", når registret selv svarer 404. Alt andet er "kunne ikke tjekkes".
export async function slaaOp(p, hent, nu = Date.now()) {
  const ukendt = { ...p, status: 'ukendt', tekst: 'Could not be checked right now. Try again in a moment.' };
  const lig = ligner(p.oeko, p.navn);
  const mente = lig ? ` The name is close to the well-known package "${lig}".` : '';
  const vaek = () => (p.gaettet
    ? { ...p, status: 'se', tekst: `Nothing on PyPI is called "${p.navn}". That is fine if it is a file in your own project, or if the package is installed under another name. If neither is true, the AI may have made it up.${mente}` }
    : { ...p, status: 'fejl', tekst: `Not found on ${p.oeko === 'npm' ? 'npm' : 'PyPI'}. Do not install it. The AI may have made it up, or it is a private package.${mente}` });
  try {
    let oprettet = null, faa = null, udgaaet = '';
    if (p.oeko === 'npm') {
      const sti = p.navn.replaceAll('/', '%2F');
      const r = await hent(`https://registry.npmjs.org/${sti}/latest`);
      if (r.status === 404) return vaek();
      if (!r.ok) return ukendt;
      const j = await r.json();
      if (/-security/.test(j.version || '')) return { ...p, status: 'fejl', tekst: `npm has replaced this package with an empty security placeholder. Do not use it.${mente}` };
      if (typeof j.deprecated === 'string' && j.deprecated) udgaaet = j.deprecated.slice(0, 200);
      const d = await hent(`https://api.npmjs.org/downloads/point/last-month/${p.navn}`);
      if (d.ok) faa = (await d.json()).downloads; else if (d.status === 404) faa = 0;
      // Oprettelsesdatoen kræver hele pakkens side (op til flere MB). Den hentes kun for de lidt brugte.
      if (faa !== null && faa < 5000) { const h = await hent(`https://registry.npmjs.org/${sti}`); if (h.ok) oprettet = Date.parse((await h.json()).time?.created) || null; }
    } else {
      const kendt = KENDT.pypi.includes(pyNorm(p.navn));
      const r = await hent(`https://pypi.org/pypi/${p.navn}/json`, kendt ? { method: 'HEAD' } : undefined);
      if (r.status === 404) return vaek();
      if (!r.ok) return ukendt;
      if (!kendt) {
        const j = await r.json();
        const tider = Object.values(j.releases || {}).flat().map((f) => Date.parse(f.upload_time_iso_8601)).filter(Boolean);
        if (!tider.length) return { ...p, status: 'se', tekst: `The name is registered on PyPI, but there are no files to install.${mente}` };
        oprettet = tider.reduce((a, b) => Math.min(a, b));
      }
    }
    if (oprettet && nu - oprettet < 90 * DAG) return { ...p, status: 'se', tekst: `Very new: first published ${dato(oprettet)}. Look at who made it before you install it.${mente}` };
    if (lig && (p.oeko === 'pypi' || (faa !== null && faa < 5000))) return { ...p, status: 'se', tekst: `It exists.${mente} Check that you have the right one.` };
    if (udgaaet) return { ...p, status: 'se', tekst: `It exists, but the maintainer has marked it as deprecated: ${udgaaet}` };
    if (faa !== null && faa < 100) return { ...p, status: 'se', tekst: `It exists, but had only ${faa} downloads last month. Look at it before you install it.` };
    return { ...p, status: 'ok', tekst: 'It exists.' };
  } catch { return ukendt; }
}

export async function slaaAlleOp(pakker, hent, fremskridt = () => {}, nu) {
  const ud = Array(pakker.length); let naeste = 0, faerdige = 0;
  await Promise.all(Array.from({ length: Math.min(6, pakker.length) }, async () => {
    while (naeste < pakker.length) { const i = naeste++; ud[i] = await slaaOp(pakker[i], hent, nu); fremskridt(++faerdige, pakker.length); }
  }));
  return ud;
}

// ---------- Fund i selve koden ----------
// niveau: fejl = ret det, se = kig på det.
const skjul = (s) => (s.length <= 8 ? '•'.repeat(s.length) : s.slice(0, 4) + '•'.repeat(6));
const PLADS = /^(x+|\*+|\.+|changeme|change[-_ ]me|secret|password|token|none|null|undefined|test|example)$|your[-_ ]|[-_ ]here$|<[^>]*>|\$\{|\{\{|xxx|placeholder|example|dummy|sample|replace[-_ ]?(me|with)|insert[-_ ]|\.\.\./i;
// "sk-fading-circle-container" er et navn i CSS. En rigtig nøgle har flere tal, eller tal og store bogstaver.
// Det afgøres her og ikke i det regulære udtryk, så en lang tekst ikke kan få browseren til at hænge.
const tilfaeldig = (s) => { const n = s.slice(3); return (/[A-Z]/.test(n) && /\d/.test(n)) || (n.match(/\d/g) || []).length > 3 || n.split(/[-_]/).some((d) => d.length >= 16 && (/\d/.test(d) || (/[a-z]/.test(d) && /[A-Z]/.test(d)))); };
const NOEGLER = [
  ['an AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g], ['an Anthropic API key', /\bsk-ant-[\w-]{20,}/g], ['an OpenAI-style API key', /\bsk-(?!ant-)(?:proj-|svcacct-)?[\w-]{20,}/g, tilfaeldig],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,})/g], ['a Google API key', /\bAIza[\w-]{35}/g], ['a Hugging Face token', /\bhf_[A-Za-z0-9]{30,}/g], ['an npm token', /\bnpm_[A-Za-z0-9]{36,}/g], ['a GitLab token', /\bglpat-[\w-]{20,}/g], ['a Slack webhook address', /\bhttps:\/\/hooks\.slack\.com\/(?:services|workflows|triggers)\/[\w/-]{20,200}/g], ['a Discord webhook address', /\bhttps:\/\/(?:\w{2,10}\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,200}/g], ['a Telegram bot token', /(?<=\bbot|\b)\d{6,12}:[A-Za-z0-9][\w-]{33,50}\b/g], ['a SendGrid key', /\bSG\.[\w-]{16,40}\.[\w-]{16,80}/g], ['a webhook secret', /\bwhsec_[A-Za-z0-9+/=]{24,}/g], ['a Slack token', /\bxox[abprs]-[\w-]{10,}/g],
  ['a live Stripe key', /\b[sr]k_live_[A-Za-z0-9]{16,}/g], ['a private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g],
];
// ---------- Nøgler uden for koden, og det, der må vises ----------
// Adgangskode i en adresse: postgres://bruger:kode@vaert. Længderne har loft, så en lang tekst ikke hænger.
const ADRESSE = /(?<![a-z0-9+])[a-z][a-z0-9+]{0,20}:\/\/[^\s:@/'"`]{0,200}:([^\s@/'"`]{3,200})@[\w.-]+/gi;
// "pass", eller postgres://postgres:postgres@localhost, som er standarden på ens egen computer
const erStandard = (m) => {
  const [, type, bruger] = /^([^:]*):\/\/([^:]*):/.exec(m[0]), kode = m[1].toLowerCase();
  return /^(?:pass|pw|pwd)$/.test(kode) || kode === bruger.toLowerCase() || kode === type.toLowerCase();
};
const HEMNAVN = String.raw`[\w.-]{0,60}(?:api[-_]?key|secret|token|passw(?:or)?d|private[-_]?key|encryption[-_]?key|access[-_]?key|(?:[-_]|\b)(?:pass|pwd|passphrase))[\w-]{0,20}`;
const HEMFLAG = String.raw`(?<=^|\s)--?(?:password|passphrase|pass|token|api-?key|secret|access-?token|auth-?token|client-?secret|private-?key)(?:\s+|=)["']?`;
// Navnet i en melding skal ENDE på det hemmelige: "DB_PASSWORD" ja, "password_hash" og "token_model" nej. Skjulingen er bredere.
const HEMSLUT = String.raw`(?<n>[\w.-]{0,60}(?:(?:api|private|encryption|access|auth)[-_ ]?key|secret(?:[-_ ]?(?:access[-_ ]?)?key(?:[-_]base)?)?|token|passw(?:or)?d|(?:[-_]|\b)(?:pass|pwd|passphrase))(?:_?\d{1,3})?)`;
const hem = (foer, efter, flag = 'gi') => new RegExp(foer + HEMSLUT + efter, flag);
// Hver regel har gruppen v (værdien) og måske n (navnet). Længderne har loft, så en lang tekst ikke hænger.
const HEMREGLER = [
  hem(String.raw`(?:^|[{,])[ \t]*(?:(?:export|set|[-*])[ \t]+)?["'\x60]?`, String.raw`["'\x60]?[ \t]*[=:][ \t]*["'\x60]?(?<v>[^\s"'\x60,}]{8,2000})["'\x60]?(?=[ \t]*(?:[,}#]|$))`, 'gim'),
  hem(String.raw`(?:^|[ \t]|literal=)["']?`, String.raw`=["']?(?<v>[^\s"'\x60$]{8,2000})(?=["']?(?:\s|$))`, 'gim'),
  /(?<=^|\s)--?(?:password|passphrase|pass|token|api-?key|access-?token|auth-?token|client-?secret|private-?key)(?:\s+|=)["']?(?<v>[^\s"'$<-][^\s"']{7,500})/gim,
];
const HEMANDRE = [
  /\bAuthorization["']?\s?[:=]\s?["']?(?:[A-Za-z]{2,20}\s+)?(?<v>[^\s"'$<{]{12,2000})/gi,
  // -u er brugernavn og kode i curl, men bruger og gruppe i docker
  /\b(?:curl|wget|https?)\b[^\n]{0,300}?\s(?:-u\s*|--user(?:\s+|=))["']?[^\s:"']{1,100}:(?<v>[^\s"'$]{8,500})/g,
  /\bmysql(?:dump|admin)?\b[^\n]{0,300}?\s-p(?<v>[^\s"'$]{8,500})/g, /\bsshpass\s+-p\s*["']?(?<v>[^\s"'$]{8,500})/g,
  /\bdocker\s+login\b[^\n]{0,300}?\s-p\s*["']?(?<v>[^\s"'$]{8,500})/g, /\bredis-cli\b[^\n]{0,300}?\s-a\s+["']?(?<v>[^\s"'$]{8,500})/g,
  /-pass(?:in|out)?\s+["']?pass:(?<v>[^\s"'$]{8,500})/g,
  hem(String.raw`["']`, String.raw`:[ \t]?(?<v>[^\s"']{12,2000})["']`),
  hem('[?&;]', String.raw`=(?<v>[^\s"'&;]{12,2000})`),
  hem(String.raw`(?:\bsetx?\s+"?|\$env:)`, String.raw`"?(?:\s+|\s?=\s?)["']?(?<v>[^\s"'=]{8,2000})`),
  hem(String.raw`\*\*`, String.raw`:?\*\*:?[ \t]*["'\x60]?(?<v>[^\s"'\x60|*]{8,500})`),
  hem(String.raw`\|[ \t]*\*{0,2}`, String.raw`\*{0,2}[ \t]*\|[ \t]*["'\x60]?(?<v>[^\s"'\x60|]{8,500})`),
];
// Ord og korte tal sat sammen, som "us-east-1", "scram-sha-256" og "var.db1_password", er et navn og ikke en kode
const erNavn = (s) => { const d = s.replace(/[;,.]+$/, '').split(/[-_./:]+/).filter(Boolean); return d.length > 1 && d.every((x) => /^(?:[A-Za-z]+\d{0,3}|\d{1,4})$/.test(x)); };
const erOrdKode = (s) => !PLADS.test(s) && /\d/.test(s) && /[a-z]/i.test(s) && !erNavn(s)
  && !/:\/\/|::|[()[\]]|^[$%&!<{]|^(?:~|\.{1,2})?\/|^[A-Z]:\\|^(?:process\.env|os\.environ|import\.meta)|^(?:id|type|src|file|env|name)[=:]|\.(?:key|pem|crt|cer|pub|json|txt|ya?ml)$/i.test(s);
const IKKE_HEM = /(?:page|next|csrf|xsrf|continuation|sync)[-_]?token\d*$/i;
// Nøgler i tekst, der ikke er kode: en .env-fil, YAML, et brev, en kommando. Bruges af AI Answer Checker (29/12-2026).
export function findNoegler(t) {
  const ud = [], taget = new Set(), pladser = new Set();
  for (const [navn, re, hvis] of NOEGLER) for (const m of t.matchAll(re)) if (!PLADS.test(m[0]) && (!hvis || hvis(m[0]))) { ud.push({ titel: `This looks like ${navn}`, pos: m.index, vist: skjul(m[0]) }); taget.add(m[0]); }
  for (const m of t.matchAll(ADRESSE)) {
    if (PLADS.test(m[1]) || erStandard(m)) continue;
    ud.push({ titel: 'A password inside an address', pos: m.index, vist: m[0].replace(`:${m[1]}@`, ':••••••@') });
  }
  [...HEMREGLER, ...HEMANDRE].forEach((re, nr) => {
    for (const m of t.matchAll(re)) {
      const { n, v } = m.groups, plads = m.index + m[0].lastIndexOf(v);
      if (pladser.has(plads) || taget.has(v) || (n && IKKE_HEM.test(n)) || !erOrdKode(v)) continue;
      pladser.add(plads);
      ud.push({ titel: nr === 2 ? 'A password written in a command' : 'This looks like a password or key', pos: m.index + m[0].search(/[^\s{,]/), vist: m[0].replace(v, () => skjul(v)).replace(/^[\s{,]+/, '') });
    }
  });
  return ud.sort((a, b) => a.pos - b.pos);
}
// Til visning og rapport: alt, der ligner en nøgle eller en adgangskode, bliver delvist skjult. Hellere én gang for meget.
// Skjul altid, før der klippes: en halv nøgle passer ikke længere på mønstret og ville stå helt.
const KUN_SKJUL = [/\b[sr]k_test_[A-Za-z0-9]{16,}/g, /\beyJ[\w-]{10,2000}\.[\w-]{10,4000}(?:\.[\w-]{0,2000})?/g];
export function skjulNoegler(t) {
  const h = (_, a, b) => (b.includes('•') ? a + b : a + skjul(b));
  // Kun selve nøglen efter overskriften. En sætning, der nævner overskriften, må ikke tage resten af rapporten med.
  let s = String(t).replace(/(-----BEGIN (?:[A-Z]+ ){0,4}PRIVATE KEY-----)(?:(?:\s|\\[nr]){0,20}(?:(?:Proc-Type|DEK-Info): [^\n]{0,200}|[A-Za-z0-9+/=]{16,}))+(?:(?:\s|\\[nr]){0,20}[A-Za-z0-9+/=]{1,15}(?=(?:\s|\\[nr]){0,20}-----END))?/g, '$1 ••••••');
  for (const [, re, hvis] of NOEGLER) if (!re.source.includes('BEGIN')) s = s.replace(re, (m) => (hvis && !hvis(m) ? m : skjul(m)));
  for (const re of KUN_SKJUL) s = s.replace(re, skjul);
  for (const re of HEMANDRE) s = s.replace(re, (...a) => { const { v } = a.at(-1); return v.includes('•') || PLADS.test(v) || !/\d/.test(v) ? a[0] : a[0].slice(0, a[0].lastIndexOf(v)) + skjul(v) + a[0].slice(a[0].lastIndexOf(v) + v.length); });
  return s
    .replace(/(:\/\/[^\s:@/'"`]{0,200}:)([^\s@/'"`]{3,200})(?=@)/g, h)
    .replace(/(:\/\/)([^\s:@/'"`]{16,200})(?=@)/g, h)
    .replace(/(\bAuthorization["']?\s?[:=]\s?["']?(?:Basic|Bearer|Digest|token)\s+)([^\s"']{6,2000})/gi, h)
    .replace(/(\bBearer\s+)([\w.~+/=-]{12,2000})/gi, h)
    .replace(new RegExp(`(${HEMFLAG})([^\\s"'$<-][^\\s"']{2,500})`, 'gim'), h)
    .replace(/((?<=\s)(?:-u\s*|--user(?:\s+|=))["']?[^\s:"']{0,100}:)([^\s"'$]{3,500})/g, (m, a, b) => (/^\d+$/.test(b) ? m : h(m, a, b)))
    .replace(/(\bmysql(?:dump|admin)?\b[^\n]{0,500}?\s-p|\bsshpass\s+-p\s*)(["']?[^\s"'$]{3,500})/g, h)
    .replace(new RegExp(String.raw`(\bsetx?\s+(?:"?${HEMNAVN}"?)\s+["']?)([^\s"'=]{4,2000})`, 'gi'), h)
    .replace(new RegExp(String.raw`((?<![\w.-])${HEMNAVN}["']?\s?[=:]\s?(["']?))([^\s"'&]{4,2000})`, 'gi'), (m, a, citat, b) => (
      b.includes('•') || PLADS.test(b) || /^(?:\d+|true|false|yes|no)[,;]?$/i.test(b)
      || (!citat && (/^(?:await$|new$|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\()|^(?:process\.env|os\.environ|import\.meta)|:\/\//.test(b) || (/:\s?$/.test(a) && !/\d/.test(b)))) ? m : a + skjul(b)));
}
const visLinje = (s) => skjulNoegler(s.trim().slice(0, 2000)).slice(0, 160);
const REST = [
  [/\b(?:rest|remainder) of (?:the |your )?(?:\w+ ){0,2}(?:code|function|file|component|logic|implementation|imports|methods|class|script|styles)\b|\b(?:existing|previous|other|same|remaining) (?:\w+ )?(?:code|imports|methods|functions|logic)\b.*(?:\.\.\.|…|unchanged|as before|stays)|^\W*(?:existing|previous|other|same|remaining) (?:\w+ )?(?:code|imports|methods|functions|logic)(?: goes?)?(?: here)?\W*$|(?:\.\.\.|…)\s+(?:existing|previous|other|same|remaining|rest)\b|\bremains? (?:the same|unchanged)\b|\bsame as (?:before|above)\b/i, 'fejl', 'Code is left out here', 'The AI skipped part of the code. If you paste this over your file, the missing part is lost.'],
  [/\b(?:your|add|insert|put|implement|replace)\b.{0,40}\b(?:code|logic|implementation|key|token|url|id|credentials|password) (?:goes )?here\b|^\W*(?:TODO\W*)?implement(?:ation)? (?:this|here|me)\b/i, 'fejl', 'A blank you must fill in', 'The AI left this for you to write.'],
  [/\bin an? (?:real|production|actual)[- ]?(?:world )?(?:app|application|environment|project|code|system|scenario|implementation)?\b,? (?:you|this|use|we|it|the)|\bfor (?:demo|demonstration|simplicity|brevity)\b|\b(?:mock|dummy|fake|placeholder|hardcoded|simulated?) (?:data|response|implementation|value|values|api|result)\b|\bsimulat(?:e|es|ing) (?:an? |the )?(?:api|network|database|delay|call)\b/i, 'se', 'Not the real thing yet', 'The comment says this part is simplified or made up. Check that it does the real job.'],
  [/\b(?:TODO|FIXME|XXX|HACK)\b/, 'se', 'Unfinished work', 'A note says something still has to be done here.'],
];

// Tomme Python-funktioner, linje for linje. Ét stort regulært udtryk kunne få browseren til at hænge (CodeQL, PR 94).
function tommePy(kode) {
  const ud = [], l = kode.split('\n');
  let pos = 0;
  for (let i = 0; i < l.length; pos += l[i].length + 1, i++) {
    if (!/^[ \t]*(?:async[ \t]+)?def[ \t]+\w/.test(l[i])) continue;
    if (/@(?:\w+\.)?(?:abstractmethod|overload)\b/.test(l.slice(Math.max(0, i - 3), i).join('\n'))) continue;
    let k = i;
    while (k < l.length - 1 && k < i + 40 && !/:[ \t]*(?:pass|\.\.\.)?[ \t]*$/.test(l[k])) k++;
    if (/:[ \t]*(?:pass|\.\.\.)[ \t]*$/.test(l[k])) { ud.push(pos); continue; }
    do k++; while (k < l.length && /^[\s"']*$/.test(l[k])); // tomme linjer og docstring (indholdet er tømt)
    if (/^[ \t]+(?:pass|\.\.\.)[ \t]*$/.test(l[k] || '')) ud.push(pos);
  }
  return ud;
}

// Teksten fra lige efter "(" til den ")", der hører til, også over flere linjer. Mangler den, bruges resten af linjen.
function iParentes(kode, fra) {
  for (let i = fra, dybde = 1; i < kode.length && i < fra + 4000; i++) {
    if (kode[i] === '(') dybde++;
    else if (kode[i] === ')' && !--dybde) return kode.slice(fra, i);
  }
  const slut = kode.indexOf('\n', fra);
  return kode.slice(fra, Math.min(fra + 4000, slut < 0 ? kode.length : slut));
}

export function findFund(blok, laest) {
  const { sprog, tekst: t } = blok, fund = [];
  const linjer = t.split('\n');
  const ud = (gruppe, niveau, titel, tekst, pos, vis) => { const linje = linjeAf(t, pos); fund.push({ gruppe, niveau, titel, tekst, linje, kode: visLinje(vis ?? linjer[linje - 1]) }); };
  // Nøgler ledes der efter i den rå tekst, også i kommentarer og package.json. De vises aldrig helt.
  const taget = [];
  for (const [navn, re, hvis] of NOEGLER) for (const m of t.matchAll(re)) {
    if (PLADS.test(m[0]) || (hvis && !hvis(m[0]))) continue;
    taget.push([m.index, m.index + m[0].length]);
    ud('noegle', 'fejl', `This looks like ${navn}`, 'Remove it from the code and read it from an environment variable. If the code has been shared, make a new key and turn the old one off.', m.index, skjul(m[0]));
  }
  for (const m of t.matchAll(ADRESSE)) {
    if (PLADS.test(m[1]) || erStandard(m)) continue;
    ud('noegle', 'fejl', 'A password inside an address', 'Anyone who sees the code can use it. Read the address from an environment variable.', m.index, m[0].replace(`:${m[1]}@`, ':••••••@'));
  }
  for (const m of t.matchAll(/\b([\w-]*(?:api[-_]?key|secret|passwd|password|access[-_]?token|auth[-_]?token|private[-_]?key)[\w-]*)["']?\s*(?::\s*(?:str|string)\s*)?[:=]\s*(["'`])([^"'`\n]{8,})\2/gi)) {
    if (taget.some(([a, b]) => a < m.index + m[0].length && b > m.index)) continue;
    if (/\s/.test(m[3])) continue;
    if (PLADS.test(m[3])) { ud('rest', 'fejl', 'A placeholder value', `"${m[1]}" still has an example value. The code will not work until you add the real one, preferably from an environment variable.`, m.index); continue; }
    if (/^[a-z_.-]+$/i.test(m[3]) && !/\d/.test(m[3])) continue; // et feltnavn eller en etiket, ikke en nøgle
    ud('noegle', 'fejl', 'This looks like a secret in the code', `"${m[1]}" has a fixed value. Read it from an environment variable instead.`, m.index, `${m[1]} = ${skjul(m[3])}`);
  }
  if (sprog === 'json') {
    try { JSON.parse(t); } catch (e) { fund.push({ gruppe: 'rest', niveau: 'fejl', titel: 'Not valid JSON', tekst: 'The file cannot be read, so the packages were not checked. Common causes are a comma too many, a missing bracket or a comment.', linje: null, kode: String(e.message).slice(0, 140) }); }
    return fund;
  }
  if (sprog === 'req' || sprog === 'sh') return fund;

  const { kode, kommentarer, strenge } = laest;
  const alleKommentarer = [...kommentarer, ...strenge.filter((s) => s.foerste).map((s) => ({ pos: s.a, tekst: s.tekst }))];
  for (const k of alleKommentarer) {
    let pos = k.pos;
    for (const l of k.tekst.split('\n')) { const r = REST.find(([re]) => re.test(l)); if (r) ud('rest', r[1], r[2], r[3], pos); pos += l.length + 1; }
  }
  const find = (re, gruppe, niveau, titel, tekst, hvis = () => true) => { for (const m of kode.matchAll(re)) if (hvis(m)) ud(gruppe, niveau, titel, tekst, m.index + (m[0].length - m[0].trimStart().length)); };
  const streng = (pos) => strenge.find((s) => s.pos >= pos);
  const SQL = /^\s*(select\b[\s\S]*\bfrom|insert\s+into|update\b[\s\S]*\bset|delete\s+from|drop\s+table)\b/i;
  const sql = (s) => ud('fare', 'fejl', 'Values put straight into a database query', 'If a value comes from a user, they can change what the query does (SQL injection). Use a parameterized query.', s.pos);

  if (sprog === 'js') {
    find(/^[ \t]*\.\.\.[ \t]*$/gm, 'rest', 'fejl', 'Code is left out here', 'Three dots on their own line are not code. The AI skipped something.');
    find(/\bfunction\s+\w+\s*\([^()]*\)\s*(?::\s*[\w<>[\]| ]+)?\{\s*\}|\b(?:const|let)\s+\w+\s*=\s*(?:async\s*)?\([^()]*\)\s*=>\s*\{\s*\}/g, 'rest', 'se', 'An empty function', 'It does nothing when it is called. Check whether something is missing.');
    find(/\bthrow new Error\(\s*(["'`])/g, 'rest', 'fejl', 'Not written yet', 'This part stops with an error because the AI did not write it.', (m) => /not (yet )?implemented|implement me/i.test(streng(m.index)?.tekst || ''));
    find(/\bcatch\s*(?:\([^()]*\))?\s*\{\s*\}|\.catch\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*\{\s*\}\s*\)/g, 'fare', 'se', 'An error is hidden', 'If something goes wrong here, nobody is told. Log the error or handle it.');
    find(/(?<![.\w])eval\s*\(|\bnew\s+Function\s*\(/g, 'fare', 'fejl', 'Text is run as code', 'If any of the text comes from a user or the network, they can run their own code.');
    find(/\.(?:innerHTML|outerHTML)\s*\+?=(?!=)\s*(?!\s*(?:""|''|``)\s*(?:;|$))|\binsertAdjacentHTML\s*\(|\bdangerouslySetInnerHTML\b|\bdocument\.write(?:ln)?\s*\(/gm, 'fare', 'se', 'Text is inserted as HTML', 'If the text comes from a user, they can add a script (XSS). Use textContent, or clean the text first.', (m) => {
      if (!/HTML\s*\+?=/.test(m[0])) return true;
      const p = m.index + m[0].length, s = strenge.find((x) => x.pos === p);
      return !(s && !/\$\{/.test(s.tekst) && /^\s*(;|\n|$)/.test(kode.slice(s.b + 1, s.b + 40)));
    });
    find(/\brejectUnauthorized\s*:\s*false\b/g, 'fare', 'fejl', 'The security check of the connection is off', 'Others on the network can read or change the traffic. Remove this line.');
    find(/\b(?:token|secret|password|sessionId|session_id|apiKey|otp|resetCode)\w*\s*=\s*[^;\n]*\bMath\.random\s*\(/gi, 'fare', 'fejl', 'A secret made with Math.random', 'It can be guessed. Use crypto.randomUUID() or crypto.getRandomValues().');
    find(/\bexec(?:Sync)?\s*\(\s*(["'`])/g, 'fare', 'fejl', 'A system command built from values', 'A value with special characters can run other commands. Use execFile with a list of arguments.', (m) => { const s = streng(m.index); return !/\.\s*$/.test(kode.slice(0, m.index)) && s && (/\$\{/.test(s.tekst) || /^\s*\+/.test(kode.slice(s.b + 1, s.b + 20))); });
    for (const k of kommentarer) if (/@ts-(?:nocheck|ignore)\b/.test(k.tekst)) ud('fare', 'se', 'Type checking is turned off', 'TypeScript found something here, and the check was silenced instead of fixed.', k.pos);
    for (const s of strenge) if (SQL.test(s.tekst) && ((s.tegn === '`' && /\$\{/.test(s.tekst) && !/\b(?:sql|raw)\s*$/i.test(kode.slice(Math.max(0, s.pos - 12), s.pos))) || (s.tegn !== '`' && /^\s*\+\s*[\w(]/.test(kode.slice(s.b + 1, s.b + 20))))) sql(s);
  } else {
    for (const pos of tommePy(kode)) ud('rest', 'se', 'An empty function', 'It does nothing when it is called. Check whether something is missing.', pos);
    find(/^[ \t]*raise[ \t]+NotImplementedError\b/gm, 'rest', 'se', 'Not written yet', 'This part stops with an error. That is normal in a base class, but not in finished code.');
    find(/^[ \t]*except\b[^\n]*:[ \t]*(?:\n[ \t]*)*pass\b/gm, 'fare', 'se', 'An error is hidden', 'If something goes wrong here, nobody is told. Log the error or handle it.');
    find(/^[ \t]*except[ \t]*:(?![ \t]*(?:\n[ \t]*)*pass\b)/gm, 'fare', 'se', 'Catches every error', 'This also catches Ctrl+C and typing mistakes. Name the error you expect.');
    find(/(?<![.\w])(?:eval|exec)\s*\(/g, 'fare', 'fejl', 'Text is run as code', 'If any of the text comes from a user or the network, they can run their own code.', (m) => !/def\s+$/.test(kode.slice(0, m.index)));
    find(/\bshell\s*=\s*True\b|\bos\.system\s*\(/g, 'fare', 'se', 'Runs a command through the shell', 'A value with special characters can run other commands. Use subprocess.run with a list and without shell=True.');
    find(/\b(?:pickle|dill|joblib)\.loads?\s*\(/g, 'fare', 'se', 'Loads a file that can contain code', 'Only open files you made yourself. A changed file can run code on your computer.');
    find(/\byaml\.load\s*\(/g, 'fare', 'fejl', 'Unsafe reading of YAML', 'Use yaml.safe_load() instead.', (m) => !/Safe|\bBaseLoader\b/.test(iParentes(kode, m.index + m[0].length)));
    find(/\bverify\s*=\s*False\b/g, 'fare', 'fejl', 'The security check of the connection is off', 'Others on the network can read or change the traffic. Remove verify=False.');
    find(/\.run\s*\([^()\n]*\bdebug\s*=\s*True\b/g, 'fare', 'se', 'Debug mode is on', 'Fine on your own computer. On a public server it can let visitors run code.');
    find(/^[ \t]*(?:async[ \t]+)?def[ \t]+\w+\s*\([^)]*=[ \t]*(?:\[\s*\]|\{\s*\})/gm, 'fare', 'se', 'A list or dict as default value', 'It is shared between calls, so old values stay in it. Use None and create it inside the function.');
    for (const s of strenge) if (SQL.test(s.tekst) && ((s.f && /\{[^{}]+\}/.test(s.tekst)) || /^\s*(?:%\s*[\w(]|\+\s*[\w(]|\.format\s*\()/.test(kode.slice(s.b + s.tegn.length, s.b + s.tegn.length + 20)))) sql(s);
  }
  // Afkortet svar. JSX-tekst kan forstyrre optællingen, så dér gættes der ikke.
  const jsx = sprog === 'js' && /<\/|\/>/.test(kode);
  if (laest.uafsluttet && !jsx) ud('rest', 'fejl', 'The code looks cut off', `A ${laest.uafsluttet.hvad} starts here but never ends. Ask the AI to continue, or copy the whole answer again.`, laest.uafsluttet.pos);
  else if (laest.aabne.length && !jsx) ud('rest', 'fejl', 'The code looks cut off', `The bracket "${laest.aabne.at(-1).c}" is opened here but never closed. Ask the AI to continue, or copy the whole answer again.`, laest.aabne.at(-1).pos);
  return fund;
}

export function tjekKode(tekst, valgt = 'auto') {
  talt = null; // en ny, men ens tekst skal ikke sammenlignes tegn for tegn ved hvert fund
  const { blokke, hegn, sprunget } = delOp(tekst, valgt);
  let fund = [], pakker = [];
  for (const b of blokke) {
    const l = b.sprog === 'js' || b.sprog === 'py' ? laes(b.tekst, b.sprog) : null;
    for (const f of findFund(b, l)) fund.push(f);
    for (const p of findPakker(b, l)) pakker.push(p); // ikke push(...): en meget lang liste får browseren til at give op
  }
  const set = new Set();
  fund = fund.filter((f) => { const id = `${f.linje}|${f.titel}`; if (set.has(id)) return false; set.add(id); return true; });
  fund.sort((a, b) => (a.niveau === b.niveau ? (a.linje ?? 0) - (b.linje ?? 0) : a.niveau === 'fejl' ? -1 : 1));
  const sprog = [...new Set(blokke.map((b) => b.sprog))].filter((s) => SPROG[s]);
  return { sprog, hegn, sprunget, linjer: tekst.trim() ? tekst.split('\n').length : 0, fund, pakker: samlPakker(pakker) };
}
