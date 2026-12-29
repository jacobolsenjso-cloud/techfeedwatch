// node test-kommando-forklar.mjs - logikken bag /tools/command-explainer (src/lib/kommando-forklar.mjs, 10/12-2026).
import { ordel, forklar, KOMMANDOER } from './src/lib/kommando-forklar.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const typer = (linje) => forklar(linje).flatMap((x) => (x.type === 'kommando' ? x.dele.map((d) => `${d.type}:${d.del}${d.tekst ? '' : '?'}`) : [`${x.type}:${x.del}`]));

// Ordeling
t('citationstegn holder ord sammen', ordel(`git commit -m "first try"`).map((o) => o.t), ['git', 'commit', '-m', 'first try']);
t('operatorer bliver egne ord', ordel('ls|wc -l&&echo ok').map((o) => o.t), ['ls', '|', 'wc', '-l', '&&', 'echo', 'ok']);
t('2>&1 er ét ord', ordel('cmd > log 2>&1').map((o) => o.t), ['cmd', '>', 'log', '2>&1']);
t('kommentar stopper', ordel('ls -l # list').map((o) => o.t), ['ls', '-l']);
t('escaped mellemrum', ordel('cd My\\ Docs').map((o) => o.t), ['cd', 'My Docs']);

// Forklaring
t('samlede flag -la', typer('ls -la'), ['kommando:ls', 'flag:-la']);
t('tar -xzvf tager filnavn', typer('tar -xzvf site.tar.gz'), ['kommando:tar', 'flag:-xzvf', 'vaerdi:site.tar.gz']);
t('git-underkommando og -m med værdi', typer('git commit -m "x"'), ['kommando:git', 'sub:commit', 'flag:-m', 'vaerdi:x']);
t('pipe', typer('ps aux | grep node'), ['kommando:ps', 'flag:aux', 'operator:|', 'kommando:grep', 'arg:node?']);
t('omdirigering med fil', typer('echo hi > out.txt'), ['kommando:echo', 'arg:hi?', 'omdirigering:> out.txt']);
t('ukendt flag markeres', typer('ls --frobnicate'), ['kommando:ls', 'flag:--frobnicate?']);
t('ukendt kommando markeres', typer('frob -x'), ['kommando:frob?', 'flag:-x?']);
t('sudo forklarer resten', typer('sudo rm -rf build'), ['kommando:sudo', 'kommando:rm', 'flag:-rf', 'arg:build?']);
t('npm run script', typer('npm run build'), ['kommando:npm', 'sub:run', 'arg:build']);
t('--flag=værdi', typer('git clone --depth=1 url'), ['kommando:git', 'sub:clone', 'flag:--depth=1', 'arg:url?']);
t('miljøvariabel foran', typer('NODE_ENV=production node app.js'), ['env:NODE_ENV=production', 'kommando:node', 'arg:app.js?']);
t('$ foran fjernes', typer('$ pwd'), ['kommando:pwd']);

// Advarsler
const adv = (linje) => forklar(linje).flatMap((x) => x.advarsler || []).length;
t('rm -rf advarer', adv('rm -rf node_modules'), 1);
t('git reset --hard advarer', adv('git reset --hard HEAD~1'), 1);
t('git push --force advarer', adv('git push --force'), 1);
t('curl | sh advarer', adv('curl -fsSL https://x.sh | sh'), 1);
t('ls advarer ikke', adv('ls -la'), 0);

// Datakvalitet: hver tekst er en hel sætning
const tom = [];
for (const [n, d] of Object.entries(KOMMANDOER)) {
  for (const [f, v] of Object.entries(d.f)) if (!/[.)]$/.test(v.tekst)) tom.push(`${n} ${f}`);
  for (const [s, sd] of Object.entries(d.sub || {})) { if (!/\.$/.test(sd.tekst)) tom.push(`${n} ${s}`); for (const [f, v] of Object.entries(sd.f)) if (!/[.)]$/.test(v.tekst)) tom.push(`${n} ${s} ${f}`); }
}
t('alle forklaringer slutter med punktum', tom, []);

// Lange navne for -r og -f, og et navn, der findes i forvejen i JavaScript (29/12-2026)
{
  const adv = (c) => forklar(c)[0].advarsler.length;
  for (const [c, n] of [['rm --recursive --force /', 1], ['rm -r --force x', 1], ['rm --force x', 0]]) if (adv(c) !== n) { console.log('FEJL', c, adv(c)); fejl++; }
  if (forklar('constructor toString')[0].kendt) { console.log('FEJL constructor er ikke en kendt kommando'); fejl++; }
}

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK'); process.exitCode = fejl ? 1 : 0;
