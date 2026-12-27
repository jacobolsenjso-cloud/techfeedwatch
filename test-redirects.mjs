// node test-redirects.mjs - logikken bag /tools/redirect-generator (src/lib/redirects.mjs, 27/12-2026).
import { tolk, lavKode } from './src/lib/redirects.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const kode = (s, f, o, k) => lavKode(tolk(s, o).regler, f, k).tekst;
const par = (s, o) => tolk(s, o).regler.map((r) => [r.stier[0], r.til]);

for (const [n, s] of [['mellemrum', '/a /b'], ['tab', '/a\t/b'], ['pil', '/a -> /b'], ['komma', '/a,/b'], ['komma og mellemrum', '/a, /b'], ['semikolon', '/a;/b'], ['citationstegn', '"/a","/b"']]) t(`skilletegn: ${n}`, par(s), [['/a', '/b']]);
t('overskrift, kommentar og tomme linjer', par('Old URL,New URL\n# hej\n\n/a /b'), [['/a', '/b']]);
t('domænet fjernes fra den gamle', par('https://x.dk/a https://x.dk/b'), [['/a', 'https://x.dk/b']]);
t('manglende skråstreg er en fejl', tolk('a.html /b').fejl.length, 1);
t('for få og for mange dele', tolk('/a\n/a /b /c').fejl.map((f) => f.nr), [1, 2]);
t('//andet-site afvises', tolk('/a //ond.dk').fejl.length, 1);
t('javascript: afvises', tolk('/a javascript:alert(1)').fejl.length, 1);
t('stjerne afvises med forklaring', tolk('/a/* /b').fejl[0].tekst.includes('wildcards'), true);
t('dublet springes over', [tolk('/a /b\n/a/ /b').regler.length, tolk('/a /b\n/a/ /b').advarsler.length], [1, 1]);
t('modstrid meldes', tolk('/a /b\n/a /c').fejl.map((f) => f.nr), [2]);

t('kæde rettes', par('/a /b\n/b /c'), [['/a', '/c'], ['/b', '/c']]);
t('kæde kan beholdes', par('/a /b\n/b /c', { direkte: false }), [['/a', '/b'], ['/b', '/c']]);
t('ring udelades', [tolk('/a /b\n/b /a\n/c /d').regler.length, tolk('/a /b\n/b /a\n/c /d').fejl.length], [1, 2]);
t('vej ind i en ring udelades også', tolk('/x /a\n/a /b\n/b /a').regler.length, 0);
t('til sig selv', tolk('/a /a').regler.length, 0);
t('til sig selv med søgestreng er en ring', tolk('/a /a?x=1').regler.length, 0);
t('søgestreng væk er ikke en ring', par('/a?x=1 /a'), [['/a', '/a']]);
t('/a -> /a/ rammer kun /a', tolk('/a /a/').regler[0].stier, ['/a']);
t('nyt domæne med samme sti er ikke en ring', par('/a https://ny.dk/a'), [['/a', 'https://ny.dk/a']]);
t('samme domæne med samme sti er en ring', tolk('https://x.dk/a https://x.dk/a').regler.length, 0);
t('flere domæner advares', tolk('https://x.dk/a /b\nhttps://y.dk/c /d').advarsler.length, 1);

t('apache', kode('/a.html /b', 'apache'), 'RewriteEngine On\nRewriteRule "^/?a\\.html/?$" "/b" [R=301,L,NE]\n');
t('apache: forsiden', kode('/ /b', 'apache').split('\n')[1], 'RewriteRule "^/?$" "/b" [R=301,L,NE]');
t('apache: søgestreng først og fjernet', kode('/p /x\n/p?id=5 /y', 'apache', {}, 302), 'RewriteEngine On\nRewriteCond %{QUERY_STRING} "^id=5$"\nRewriteRule "^/?p/?$" "/y" [R=302,L,NE,QSD]\nRewriteRule "^/?p/?$" "/x" [R=302,L,NE]\n');
t('apache: % i målet beskyttes', kode('/a /caf%C3%A9', 'apache').includes('"/caf\\%C3\\%A9"'), true);
t('apache: gammel sti er afkodet', kode('/caf%C3%A9 /b', 'apache').includes('^/?café/?$'), true);
t('nginx', kode('/a /b', 'nginx'), 'location = "/a" { return 301 "/b$is_args$args"; }\nlocation = "/a/" { return 301 "/b$is_args$args"; }\n');
t('nginx: egen søgestreng i målet', kode('/a /b?x=1', 'nginx', { skraa: false }), 'location = "/a" { return 301 "/b?x=1"; }\n');
t('nginx: gammel søgestreng', kode('/p?id=5 /y', 'nginx', { skraa: false }), 'if ($request_uri = "/p?id=5") { return 301 "/y"; }\n');
t('_redirects', kode('/a /b', 'redirects', {}, 308), '/a /b 308\n/a/ /b 308\n');
t('_redirects udelader søgestreng', lavKode(tolk('/p?id=5 /y').regler, 'redirects').udeladt.length, 1);
t('vercel', JSON.parse(kode('/a(1) /b', 'vercel', { skraa: false })), { redirects: [{ source: '/a\\(1\\)', destination: '/b', statusCode: 301 }] });
t('$ i målet kan ikke blive en variabel', kode('/a /b$host', 'nginx', { skraa: false }).includes('/b%24host'), true);
for (const ond of ['/a"; /b', '/a%0Areturn /b', '/a%22 /b', '/a\\ /b', '/$x /b']) t(`farlige tegn afvises: ${ond}`, tolk(ond).regler.length, 0);
t('citationstegn i målets søgestreng', /"[^"]*%22[^"]*"/.test(kode('/a\t/b?q=%22x', 'nginx', { skraa: false })), true);
// Andet værn: også hvis en omvendt skråstreg slap forbi tolk(), må den ikke stå uden escape i filen.
const raa = [{ nr: 1, stier: ['/a\\b'], rene: ['/a\\b'], query: '', til: '/c\\d' }];
t('omvendt skråstreg escapes i apache', lavKode(raa, 'apache').tekst.split('\n')[1], 'RewriteRule "^/?a\\\\b$" "/c\\\\d" [R=301,L,NE]');
t('omvendt skråstreg escapes i vercel', JSON.parse(lavKode(raa, 'vercel').tekst).redirects[0].source, '/a\\\\b');
t('tom', lavKode([], 'apache').tekst, '');

// Prøv Apache-mønstrene, som serveren ville: i .htaccess er den første skråstreg væk.
const m = new RegExp(kode('/a.html /b', 'apache').match(/"(\^[^"]+)"/)[1]);
t('rammer kun den rigtige adresse', ['a.html', '/a.html', 'a.html/', 'axhtml', 'a.html/mere', 'xa.html'].map((s) => m.test(s)), [true, true, true, false, false, false]);
console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests bestået'); process.exit(fejl ? 1 : 0);
