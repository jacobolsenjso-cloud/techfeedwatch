// node test-kode-tjek.mjs - logikken bag /tools/ai-code-checker (27/12-2026). Netværket er erstattet af faste svar.
import { esc, gaetSprog, delOp, laes, npmNavn, afstand, ligner, slaaOp, slaaAlleOp, tjekKode } from './src/lib/kode-tjek.mjs';
let fejl = 0, antal = 0;
const t = (navn, f, v) => { antal++; const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) { fejl++; console.log(`FEJL ${navn}\n  fik   ${JSON.stringify(f)}\n  ville ${JSON.stringify(v)}`); } };
const titler = (k, s) => tjekKode(k, s).fund.map((f) => `${f.linje}:${f.titel}`);
const pk = (k, s) => tjekKode(k, s).pakker.map((p) => p.navn);

t('esc', esc('<a b="c">&\''), '&lt;a b=&quot;c&quot;&gt;&amp;&#39;');
t('sprog json', gaetSprog('{"name":"x","dependencies":{}}'), 'json');
t('sprog req', gaetSprog('flask==3.0\nrequests>=2\n# hej\nnumpy'), 'req');
t('sprog py', gaetSprog('import os\n\ndef f(x):\n    return None'), 'py');
t('sprog js', gaetSprog("import x from 'y';\nconst a = 1;"), 'js');
t('sprog py pip', gaetSprog('pip install flask\nimport flask'), 'py');

// Lexer
t('kommentar i streng', laes('const a = "// nej"; // ja', 'js').kommentarer.map((k) => k.tekst), ['// ja']);
t('samme længde', laes('a = `x${b}y` /* c */', 'js').kode.length, 20);
t('regex er ikke streng', titler('const r = /["\'`(]/g;\nconst b = 1;', 'js'), []);
t('division', titler('const r = a / b; const s = c / d;', 'js'), []);
t('py tredobbelt', laes('x = """a "b" c"""\ny = 1', 'py').strenge.length, 1);

// Pakker
t('npm navne', ['express', 'lodash/fp', '@a/b/c', './x', '@/x', 'node:fs', 'fs', 'fs/promises', '~/x', '#x', 'https://x.y/z', 'components/Button', 'astro:content'].map(npmNavn), ['express', 'lodash', '@a/b', null, null, null, null, null, null, null, null, null, null]);
t('js import', pk("import a, { b } from 'aa';\nimport 'bb';\nconst c = require('cc');\nconst d = await import('dd');\nexport * from 'ee';\nimport {\n f\n} from 'ff';", 'js'), ['aa', 'bb', 'cc', 'dd', 'ee', 'ff']);
t('import i kommentar og streng', pk("// import x from 'nej'\nconst s = \"import y from 'nej2'\";", 'js'), []);
t('py import', pk('import os, requests as r\nfrom bs4 import BeautifulSoup\nfrom . import lokal\nfrom .a import b\nimport cv2\nfrom google.cloud import storage\nfrom google import genai\nimport concurrent.futures', 'py'), ['requests', 'beautifulsoup4', 'opencv-python', 'google-cloud-storage', 'google-genai']);
t('pip slår gæt', tjekKode('pip install flask-corsx\nimport flask_corsx', 'py').pakker.map((p) => [p.navn, p.gaettet, p.linjer]), [['flask-corsx', false, [1, 2]]]);
t('flere kommandoer på én linje', pk('```bash\ncd app && npm install express\nmkdir a; cd a; pip install flask\nnpm install lodash && npm install left-pad || yarn add chalk\n# cd b && npm install zod\necho "x; npm install y" && ls\n```'), ['express', 'flask', 'lodash', 'left-pad', 'chalk']);
t('kommandoer', pk('```bash\nnpm install express @types/node@20 -D ./lokal && npm start\npip install -r requirements.txt\npip install "uvicorn[standard]" flask==3.0\n$ yarn add left-pad\n```'), ['express', '@types/node', 'uvicorn', 'flask', 'left-pad']);
t('package.json', pk('{\n"dependencies":{"a":"^1","b":"file:../b","c":"npm:@x/y@1","d":"user/repo"},\n"devDependencies":{"e":"*"}}'), ['a', '@x/y', 'e']);
t('package.json linje', tjekKode('{\n"dependencies":{\n"aa":"1",\n"bb":"1"}}').pakker.map((p) => p.linjer), [[3], [4]]);
t('ødelagt json', titler('{"dependencies":{"a":"1",}}'), ['null:Not valid JSON']);
t('requirements', pk('flask==3.0 # web\n-r andet.txt\nuvicorn[standard]>=0.1\ngit+https://x.y/z\nmit @ https://x.y/z.whl\n\nPillow'), ['flask', 'uvicorn', 'Pillow']);

// Hegn
t('hegn: linjenumre', titler("Her er koden:\n```js\neval(x)\n```\nFærdig\n```python\nexec(y)\n```"), ['3:Text is run as code', '7:Text is run as code']);
t('hegn: tekst udenfor tæller ikke', titler("TODO: eval(x)\n```js\nconst a = 1;\n```"), []);
t('hegn: andet sprog springes over', delOp('```rust\nfn x(){}\n```').sprunget, ['rust']);
t('hegn: ingen kode', tjekKode('```rust\nfn x(){}\n```').sprog, []);

// Rester
for (const [k, v] of [['// ... existing code ...', 'Code is left out here'], ['// rest of the code remains the same', 'Code is left out here'], ['/* rest of your component */', 'Code is left out here'], ['// your code here', 'A blank you must fill in'], ['// Add your logic here', 'A blank you must fill in'], ['// other imports here', 'Code is left out here'], ['// implement this', 'A blank you must fill in'], ['// TODO: fix', 'Unfinished work'], ['// In a real app, you would call the API', 'Not the real thing yet'], ['// Simulate an API call', 'Not the real thing yet']]) t(k, titler(`const a = 1;\n${k}`, 'js'), [`2:${v}`]);
for (const k of ['// Returns the rest of the list', '// The existing code path is slow', '// Use the same key as the server', '// todos are loaded from disk', '// Add the user id to the list', '// Spread the other props', '// In production, it is in the cache', '// `[...rest]` syntax', '// True if other code jumps to here', '// Providers are not required to implement this, and they']) t(`ikke rest: ${k}`, titler(k, 'js'), []);
t('tre prikker', titler('function a() {\n  ...\n}', 'js'), ['2:Code is left out here']);
t('spread er fint', titler('const a = [\n  ...b,\n];', 'js'), []);
t('tom funktion', titler('function a() {}\nconst b = () => {};\nconst c = () => { d(); };', 'js'), ['1:An empty function', '2:An empty function']);
t('ikke skrevet js', titler("throw new Error('Not implemented');\nthrow new Error('Bad id');", 'js'), ['1:Not written yet']);
t('py tom', titler('def a():\n    pass\n\ndef b(x):\n    """Doc."""\n    ...\n\ndef c():\n    return 1', 'py'), ['1:An empty function', '4:An empty function']);
t('py abstrakt', titler('@abstractmethod\ndef a(self):\n    pass', 'py'), []);
t('afkortet js', titler('function a() {\n  if (b) {\n    c();', 'js'), ['2:The code looks cut off']);
t('afkortet py', titler('x = foo(1,\n  2', 'py'), ['1:The code looks cut off']);
t('jsx gætter ikke', titler("const A = () => <p>Don't {b}</p>;", 'js'), []);

// Nøgler: sat sammen her, så ingen scanner tror, at de er rigtige
const A = 'AK' + 'IA' + 'ABCDEFGHIJKLMN12', G = 'gh' + 'p_' + 'a1B2'.repeat(9);
{ const r = tjekKode(`const k = "${A}";\n// ${G}`, 'js').fund; t('nøgler', r.map((f) => f.titel), ['This looks like an AWS access key', 'This looks like a GitHub token']); t('nøgler vises ikke', r.some((f) => f.kode.includes(A) || f.kode.includes(G)), false); }
t('fast kode', titler('password = "hun7er2abc"', 'py'), ['1:This looks like a secret in the code']);
t('fast kode skjult', tjekKode('password = "hun7er2abc"', 'py').fund[0].kode.includes('hun7er2abc'), false);
t('pladsholder', titler('const apiKey = "YOUR_API_KEY";', 'js'), ['1:A placeholder value']);
t('env er fint', titler('const apiKey = process.env.API_KEY;\nconst passwordField = "password-input";', 'js'), []);
t('adresse', titler('DB = "postgres://admin:s3cretpw@db.test/x"', 'py'), ['1:A password inside an address']);

// Farlige mønstre
t('html', titler('a.innerHTML = b;\na.innerHTML = "";\na.innerHTML = "<b>x</b>";\na.innerHTML = `<b>${x}</b>`;\nif (a.innerHTML == b) c();', 'js'), ['1:Text is inserted as HTML', '4:Text is inserted as HTML']);
t('eval', titler('eval(x);\nmodel.eval();\nretrieval(x);', 'js'), ['1:Text is run as code']);
t('py model.eval', titler('model.eval()\nx = eval(y)', 'py'), ['2:Text is run as code']);
t('catch', titler('try { a(); } catch (e) {}\ntry { a(); } catch (e) { log(e); }\np.catch(() => {});', 'js'), ['1:An error is hidden', '3:An error is hidden']);
t('except', titler('try:\n    a()\nexcept Exception:\n    pass\ntry:\n    a()\nexcept:\n    print(1)', 'py'), ['3:An error is hidden', '7:Catches every error']);
t('sql js', titler('db.query(`SELECT * FROM u WHERE id = ${id}`);\ndb.query("SELECT * FROM u WHERE id = " + id);\ndb.query("SELECT * FROM u WHERE id = ?", [id]);\nsql`SELECT * FROM u WHERE id = ${id}`;', 'js').map((x) => x[0]), ['1', '2']);
t('sql py', titler('c.execute(f"SELECT * FROM u WHERE id = {i}")\nc.execute("SELECT * FROM u WHERE id = %s" % i)\nc.execute("SELECT * FROM u WHERE id = %s", (i,))\nc.execute("SELECT * FROM u WHERE id = {}".format(i))', 'py').map((x) => x[0]), ['1', '2', '4']);
t('exec', titler('exec(`ls ${dir}`);\nexec("ls");\nre.exec("a" + b);', 'js'), ['1:A system command built from values']);
t('tls', titler('https.request({ rejectUnauthorized: false });', 'js').length, 1);
t('random', titler('const token = Math.random().toString(36);\nconst x = Math.random();', 'js').map((x) => x[0]), ['1']);
t('py diverse', titler('requests.get(u, verify=False)\nsubprocess.run(c, shell=True)\nyaml.load(f)\nyaml.load(f, Loader=yaml.SafeLoader)\ndef a(x=[]):\n    return x', 'py').map((x) => x[0]).sort(), ['1', '2', '3', '5']);
t('ts-ignore', titler('// @ts-ignore\na.b();', 'js').length, 1);
t('mønster i streng tæller ikke', titler('const s = "eval(x) // TODO";', 'js'), []);

t('py tom, flere linjer', titler('def a(\n    x,\n    y=1,\n):\n    pass\ndef b(): ...\ndef c(x):\n    return x', 'py'), ['1:An empty function', '6:An empty function']);
// Ondsindet eller skæv tekst må ikke få browseren til at hænge
for (const [n, g] of Object.entries({ def: ['def\t0:\n""', ' \n""'], def2: ['def a(', '=[ '], except: ['except:', '\n '], except2: ['', 'except :\n'], mellemrum: ['x', ' '], tab: ['', '\t'], linjer: ['', '\n'], backtick: ['', '`${'], citat: ['', '"\''], paren: ['', '(('], slash: ['', '/ '], ord: ['', 'a'], bindestreg: ['', 'a-'], punkt: ['', 'a.'], kommentar: ['// ', 'your '], rest: ['// ', 'rest of the '], other: ['// ', 'other '], inA: ['// ', 'in a real '], noegle: ['', 'password'], noegle2: ['', 'api_key '], adresse: ['', 'a://'], adresse2: ['a://b:', 'c:'], begin: ['', '-----BEGIN '], begin2: ['-----BEGIN ', 'A '], sql: ['x = "select ', 'from '], sql2: ['x = f"insert ', 'into {'], pip: ['pip install ', 'a '], npm: ['', 'npm install a\n'], import: ['', 'import a\n'], import2: ['import ', 'a, '], from: ['', "from '"], catch: ['', 'catch ('], func: ['', 'function a('], pil: ['const a = ', '('], token: ['', 'token'], token2: ['', 'token = '], dict: ['{"dependencies":{', '"a":"1",'], req: ['', 'a\n'], req2: ['a[', 'b,'], hegn: ['', '```\n'], run: ['', '.run ('], raise: ['', 'raise '] })) for (const sp of ['auto', 'js', 'py']) {
  const k = g[0] + g[1].repeat(Math.ceil(20000 / g[1].length)) + '!', a = performance.now(); tjekKode(k, sp); const ms = performance.now() - a;
  t(`hurtig: ${n} ${sp} (${Math.round(ms)} ms)`, ms < 1500, true);
}

// Opslag
t('afstand', [afstand('reqeusts', 'requests'), afstand('lodahs', 'lodash'), afstand('a', 'abc')], [1, 1, 2]);
t('ligner', [ligner('npm', 'lodahs'), ligner('npm', 'lodash'), ligner('pypi', 'reqeusts'), ligner('npm', 'minpakke')], ['lodash', null, 'requests', null]);
const nu = Date.parse('2026-12-27');
const svar = (status, j) => ({ status, ok: status === 200, json: async () => j });
const net = (kort) => async (u, o) => { const s = kort[(o?.method ? o.method + ' ' : '') + u]; if (!s) throw new Error('intet svar ' + u); return s; };
const N = 'https://registry.npmjs.org/', D = 'https://api.npmjs.org/downloads/point/last-month/', P = 'https://pypi.org/pypi/';
const op = async (oeko, navn, kort, gaettet = false) => { const r = await slaaOp({ oeko, navn, gaettet }, net(kort), nu); return [r.status, r.tekst]; };
t('npm ok', await op('npm', 'aaa', { [N + 'aaa/latest']: svar(200, { version: '1.0.0' }), [D + 'aaa']: svar(200, { downloads: 9e6 }) }), ['ok', 'It exists.']);
t('npm findes ikke', (await op('npm', 'aaa', { [N + 'aaa/latest']: svar(404) }))[0], 'fejl');
t('npm mente du', (await op('npm', 'lodahs', { [N + 'lodahs/latest']: svar(404) }))[1].includes('"lodash"'), true);
t('npm spærret', (await op('npm', 'aaa', { [N + 'aaa/latest']: svar(200, { version: '0.0.1-security' }) }))[0], 'fejl');
t('npm ny', (await op('npm', '@a/b', { [N + '@a%2Fb/latest']: svar(200, { version: '1.0.0' }), [D + '@a/b']: svar(404), [N + '@a%2Fb']: svar(200, { time: { created: '2026-12-20' } }) }))[1].slice(0, 41), 'Very new: first published 2026-12-20. Loo');
t('npm udgået', (await op('npm', 'aaa', { [N + 'aaa/latest']: svar(200, { version: '1.0.0', deprecated: 'brug b' }), [D + 'aaa']: svar(200, { downloads: 9e6 }) }))[0], 'se');
t('fejl er ukendt, ikke "findes ikke"', [(await op('npm', 'aaa', {}))[0], (await op('npm', 'aaa', { [N + 'aaa/latest']: svar(500) }))[0], (await op('pypi', 'aaa', { [P + 'aaa/json']: svar(429) }))[0]], ['ukendt', 'ukendt', 'ukendt']);
t('pypi ok', (await op('pypi', 'aaa', { [P + 'aaa/json']: svar(200, { releases: { 1: [{ upload_time_iso_8601: '2020-01-01T00:00:00Z' }], 2: [] } }) }))[0], 'ok');
t('pypi ny', (await op('pypi', 'aaa', { [P + 'aaa/json']: svar(200, { releases: { 1: [{ upload_time_iso_8601: '2026-12-01T00:00:00Z' }] } }) }))[0], 'se');
t('pypi tom', (await op('pypi', 'aaa', { [P + 'aaa/json']: svar(200, { releases: {} }) }))[0], 'se');
t('pypi kendt bruger HEAD', (await op('pypi', 'numpy', { ['HEAD ' + P + 'numpy/json']: svar(200) }))[0], 'ok');
t('gættet import er kun "se"', (await op('pypi', 'minfil', { [P + 'minfil/json']: svar(404) }, true))[0], 'se');
{ const u = []; const r = await slaaAlleOp(Array.from({ length: 9 }, (_, i) => ({ oeko: 'npm', navn: 'x' + i })), async () => svar(404), (a) => u.push(a)); t('alle i rækkefølge', [r.map((x) => x.navn).join(''), u.length], ['x0x1x2x3x4x5x6x7x8', 9]); }

// Kommandoer over flere linjer, flag med værdi og færre falske alarmer (29/12-2026)
{ const p = (s, sp = 'auto') => tjekKode(s, sp).pakker.map((x) => [x.navn, x.linjer]), f = (s, sp = 'auto') => tjekKode(s, sp).fund.map((x) => x.titel);
  const N = String.fromCharCode(10), H = '\x60\x60\x60', bash = (s) => H + 'bash' + N + s + N + H, TO = [['express', [3]], ['lodash', [4]]];
  t('npm over flere linjer', [p(bash('npm install \\\n  express \\\n  lodash')), p(bash('npm install \\\r\n  express \\\r\n  lodash'))], [TO, TO]);
  t('PowerShell og cmd over flere linjer', [p(H + 'powershell\nnpm install \x60\n  express \x60\n  lodash\n' + H), p(bash('npm install ^\n  express ^\n  lodash'))], [TO, TO]);
  t('uden hegn', p('npm install \\\n  express \\\n  lodash'), [['express', [2]], ['lodash', [3]]]);
  t('pip over flere linjer', p(bash('pip install \\\n  flask \\\n  requests\necho hej')), [['flask', [3]], ['requests', [4]]]);
  t('kommando i en python-celle', p('!pip install \\\n  flask\nimport os\nx = 1\n', 'py'), [['flask', [2]]]);
  t('næste linje uden tegn er ikke med', p(bash('npm install express\nlodash')), [['express', [2]]]);
  t('flag med værdi', [p(bash('poetry add --group dev pytest')), p(bash('uv add --optional web flask')), p(bash('pip install --python-version 3.12 flask')), p(bash('npm install --tag beta express -w app')), p(bash('pnpm add -w express'))].map((x) => x.map((y) => y[0])), [['pytest'], ['flask'], ['flask'], ['express'], ['express']]);
  const falsk = ['sk-fading-circle-container', 'sk-folding-cube-animation', 'sk-chasing-dot-before-wrapper-2', 'sk-learn-pipeline-helper-x'];
  t('css-navne er ikke nøgler', falsk.map((x) => f('const a = "' + x + '";', 'js').length), [0, 0, 0, 0]);
  const TAL = 'a1B2c3D4e5F6g7H8i9J0', HEX = '0123456789abcdef'.repeat(2);
  t('nøgler findes stadig', ['sk-' + TAL + TAL, 'sk-proj-' + TAL + '-' + TAL, 'sk-svcacct-' + TAL, 'sk-' + HEX, 'sk-or-v1-' + HEX].map((x) => f('const a = "' + x + '";', 'js')), Array(5).fill(['This looks like an OpenAI-style API key']));
  t('sikker yaml over flere linjer', [f('import yaml\nd = yaml.load(\n    open(p),\n    Loader=yaml.SafeLoader,\n)\n', 'py'), f('import yaml\nd = yaml.load(f, Loader=yaml.CSafeLoader)\n', 'py')], [[], []]);
  t('usikker yaml', [f('import yaml\nd = yaml.load(\n    f,\n)\ne = yaml.SafeLoader\n', 'py'), f('import yaml\nd = yaml.load(f)  # SafeLoader\n', 'py'), f('import yaml\nd = yaml.load(f, Loader=yaml.UnsafeLoader)\n', 'py')], [['Unsafe reading of YAML'], ['Unsafe reading of YAML'], ['Unsafe reading of YAML']]);
  { const a = performance.now(); tjekKode('sk-a-'.repeat(4000), 'js'); tjekKode('yaml.load('.repeat(20000), 'py'); tjekKode('npm install \\\n'.repeat(20000), 'sh'); const ms = performance.now() - a; t('fart på lange tekster', ms < 4000 || ms, true); } }
// Fundet af kontrollanter, der prøvede at bryde rettelserne
{ const p = (s) => tjekKode('\x60\x60\x60bash\n' + s + '\n\x60\x60\x60', 'auto').pakker.map((x) => [x.navn, x.linjer]);
  t('kommando efter && og ny linje', [p('cd my-app && \\\n  npm install express cors'), p('sudo apt-get update && \\\n  pip install requests'), p('NODE_ENV=dev \\\nnpm install express'), p('npm install a && \\\n  npm install \\\n  b')], [[['express', [3]], ['cors', [3]]], [['requests', [3]]], [['express', [3]]], [['a', [2]], ['b', [4]]]]);
  t('samme flag i to værktøjer', [p('poetry add --optional numpy'), p('uv add --optional web numpy'), p('bun add -c bunfig.toml react')], [[['numpy', [2]]], [['numpy', [2]]], [['react', [2]]]]);
  const uuid = 'sk-' + ['12ab34cd', '56ef', '78ab', '90cd', '1234567890ab'].join('-');
  t('nøgle i små grupper', tjekKode('// ' + uuid, 'js').fund.map((x) => x.titel), ['This looks like an OpenAI-style API key']);
  t('linjenumre følger teksten', ['\n\neval(x)', 'eval(x)', '\n\neval(x)'].map((s) => tjekKode(s, 'js').fund[0].linje), [3, 1, 3]); }
t('pakker, der hedder som et værktøj', ['pip install --upgrade \\\n  pip \\\n  setuptools \\\n  wheel', 'pip install \\\n  flask \\\n  pip \\\n  requests', 'npm install -g \\\n  yarn \\\n  typescript'].map((s) => tjekKode('\x60\x60\x60bash\n' + s + '\n\x60\x60\x60', 'auto').pakker.map((x) => x.navn)), [['pip', 'setuptools', 'wheel'], ['flask', 'pip', 'requests'], ['yarn', 'typescript']]);
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`);
process.exit(fejl ? 1 : 0);
