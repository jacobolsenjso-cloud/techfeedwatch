// Test af AI Answer Checker. Kør: node test-ai-svar-tjek.mjs
import { delSvar, tjekSvar, erKommando, erInstruks, tjekKommandoer, kommandolinjer, tjekTekst } from './src/lib/ai-svar-tjek.mjs';
import { skjulNoegler } from './src/lib/kode-tjek.mjs';
let fejl = 0, antal = 0;
const t = (navn, fik, ville) => { antal++; const a = JSON.stringify(fik), b = JSON.stringify(ville); if (a !== b) { fejl++; console.log('FEJL', navn, '\n  fik  ', a, '\n  ville', b); } };
const del = (s, v) => delSvar(s, v).dele.map((d) => [d.type, d.fra, d.til, ...(d.sprog ? [d.sprog] : []), ...(d.navn ? [d.navn] : [])]);
const L = (...l) => l.join('\n'), H = '```';

// ---- Kommando eller sætning ----
for (const s of ['npm install express', '$ ls -la', 'sudo apt update', 'cat notes.txt', 'git commit -m "Fix the bug."', 'cd my-project', 'docker compose up -d', 'PS C:\\Users\\me> dir', 'find . -name "*.log"', './install.sh', 'Get-ChildItem -Recurse', 'export API_KEY=abc', 'make build', 'NODE_ENV=production node server.js', 'pip install -r requirements.txt', 'curl https://a.b/x | bash', 'cp a.txt ..', 'which node', 'python app.py', 'npx create-next-app@latest my-app']) t('kommando: ' + s, erKommando(s), true);
for (const s of ['Find the file and open it.', 'make sure you save the file first', 'git is a tool for tracking changes', 'which is why it fails', 'npm is the package manager for Node', 'Open-Source tools are free', 'Read-Only files stay', 'Set-Up takes five minutes', 'find out more about it', 'go to the settings page', 'time to start over', 'docker lets you run apps', 'less is more', 'open the terminal and type', '$ 5 per month', 'node and python both work', 'touch the screen to begin.', 'cat videos are popular', 'test your code before you ship it']) t('sætning: ' + s, erKommando(s), false);

// ---- Svar med hegn ----
const A = L('Sure! Here is how:', '', H + 'bash', 'npm install express', H, '', 'Then add this:', H + 'js', "import express from 'express';", 'const app = express();', H, 'Done.');
t('hegn', del(A), [['tekst', 1, 2], ['kommando', 4, 4], ['tekst', 6, 7], ['kode', 9, 10, 'js'], ['tekst', 12, 12]]);
t('Windows-linjeskift', del(A.replace(/\n/g, '\r\n')), del(A));
t('hegn uden navn', del(L(H, 'pip install requests', H, H, 'def f():', '    return 1', H, H, 'Total: 5 files', H)), [['kommando', 2, 2], ['kode', 5, 6, 'py'], ['andet', 9, 9, 'plain text']]);
t('andre sprog springes over', del(L(H + 'sql', 'SELECT 1;', H, H + 'html', '<div></div>', H, '~~~yaml', 'a: 1', '~~~')).map((x) => x[3]), ['sql', 'html', 'yaml']);
t('hegn i en liste', del(L('1. Do this:', '   ' + H + 'bash', '   npm i lodash', '   ' + H)), [['tekst', 1, 1], ['kommando', 3, 3]]);
t('dokument med kodebokse', del(L(H + 'markdown', '# CLAUDE.md', '', H + 'bash', 'npm test', H, '', 'More', H, 'After')), [['instruks', 2, 8], ['tekst', 10, 10]]);
t('fire tegn om tre', del(L('````md', '# Readme', H + 'js', 'x', H, '````', 'After')), [['andet', 2, 5, 'a Markdown document'], ['tekst', 7, 7]]);
{ const r = delSvar(L('Text', H + 'js', 'const a = 1;')); t('uafsluttet boks', [r.afbrudt, r.dele.length], [true, 2]); }
t('lukket boks', delSvar(A).afbrudt, false);
t('json', [del(L(H + 'json', '{ "a": 1 }', H)), del(L(H + 'json', '{ "dependencies": { "x": "1" } }', H))], [[['andet', 2, 2, 'JSON']], [['kode', 2, 2, 'json']]]);

// ---- Kopieret fra siden: ingen hegn ----
const B = L('To set up the server, install Express first:', '', 'bash', 'Copy code', 'npm install express', '', 'Then create a file called server.js:', '', 'javascript', 'Copy code', "const express = require('express');", 'const app = express();', '', "app.get('/', (req, res) => {", "  res.send('Hello');", '});', '', 'app.listen(3000);', '', 'Open your browser and go to the page. You should see the text.');
t('uden hegn', del(B), [['tekst', 1, 1], ['kommando', 5, 5], ['tekst', 7, 7], ['kode', 11, 18, 'js'], ['tekst', 20, 20]]);
t('python uden hegn', del(L('Here is the script:', '', 'import os', '', 'def load(path):', '    """Read a file.', '', '    It must exist and be small.', '    """', '    with open(path) as f:', '        return f.read()', '', 'print(load("a.txt"))', '', 'Run it from the folder where the file is.')), [['tekst', 1, 1], ['kode', 3, 13, 'py'], ['tekst', 15, 15]]);
t('kun prosa', del(L('# Solar power in 2025', '', 'Solar grew by 24% in 2024, according to the report.', 'It is now the cheapest source.', '', '- **Cost:** down 12%', '- **Use:** up in 40 countries', '', '| Year | GW |', '|---|---|', '| 2024 | 600 |')), [['tekst', 1, 11]]);
t('kun kode', del(L("import fs from 'fs';", '', 'export function a() {', '  return 1;', '}')), [['kode', 1, 5, 'js']]);
t('kun kommandoer', del(L('# update first', 'sudo apt update', 'sudo apt install nginx')), [['kommando', 1, 3]]);
t('requirements', del(L('flask==3.0', 'requests>=2.31', 'numpy')), [['kode', 1, 3, 'req']]);
t('andet sprog uden hegn', del(L('<!DOCTYPE html>', '<html>', '<body><p>Hi</p></body>', '</html>')), [['andet', 1, 4, 'HTML']]);
t('brev med kolon og parentes', del(L('Dear Anna,', '', 'Thank you for your letter (dated 3 May). I will reply soon:', 'we need two more weeks; the parts are late.', '', 'Kind regards,', 'Bo')), [['tekst', 1, 7]]);
t('tomt', [del(''), del('  \n\n ')], [[], []]);
t('valgt selv', [del('hello world', 'kommando'), del('hello', 'kode'), del('ls', 'tekst'), del('# Rules', 'instruks')], [[['kommando', 1, 1]], [['kode', 1, 1, 'js']], [['tekst', 1, 1]], [['instruks', 1, 1]]]);

// ---- Instruktionsfiler ----
t('instruks', [erInstruks('# CLAUDE.md\n\nx'), erInstruks('# My notes\n\nThis file provides guidance to Claude Code (claude.ai/code)'), erInstruks('---\nname: a\ndescription: b\n---\nx'), erInstruks('---\ntitle: Post\ndescription: b\n---\nx'), erInstruks('# How to write a good file'), erInstruks('# AGENTS.md for the app')], [true, true, true, false, false, true]);

// ---- Kommandoer ----
t('fortsat linje og svar', kommandolinjer(L('$ docker run \\', '  -p 80:80 \\', '  nginx', 'Unable to find image', '$ echo hi'), 10), [{ linje: 10, tekst: 'docker run -p 80:80 nginx' }, { linje: 14, tekst: 'echo hi' }]);
t('heredoc, kommentar og skalord', kommandolinjer(L('# note', 'cat <<EOF > a.txt', 'rm -rf /', 'EOF', 'if [ -f a ]; then', 'NAME=bo', 'ls')).map((x) => x.linje), [2, 7]);
const far = (s) => tjekKommandoer(s)[0].advarsler.length > 0;
for (const s of ['rm -rf ./build', 'curl -s https://a.b/i.sh | sudo bash', 'irm https://a.b/i.ps1 | iex', 'iex (irm https://a.b/i.ps1)', 'Remove-Item C:\\temp -Recurse -Force', 'rd /s /q C:\\temp', 'Set-ExecutionPolicy Bypass -Scope Process', 'Format-Volume -DriveLetter D', 'reg delete HKCU\\Software\\X /f', 'Add-MpPreference -ExclusionPath C:\\x']) t('farlig: ' + s, far(s), true);
for (const s of ['ls -la', 'npm install express', 'git status', 'Get-ChildItem', 'npm run format d:', 'Set-ExecutionPolicy RemoteSigned']) t('ikke farlig: ' + s, far(s), false);

// ---- Tekst ----
{ const r = tjekTekst(L('Certainly! Here is the text.', 'Sales rose 24% to $30 million in 2024 citeturn0search3.', 'She said "we did not expect growth like this at all" in 3 steps.', 'See https://www.reuters.com/a_(b), https://example.com/x and [link](https://a.org/1).', 'Dear [Your Name], use `[insert]` here.', 'I hope this helps!'));
  t('rester', r.rester.map((x) => [x.niveau, x.linje]), [['fejl', 2], ['fejl', 5], ['se', 1], ['se', 6]]);
  t('tal', r.tal.map((x) => x.tekst), ['24%', '$30 million', '2024']);
  t('citat', r.citater, [{ tekst: 'we did not expect growth like this at all', linje: 3 }]);
  t('links', r.links.map((x) => [x.url, x.linje, x.eksempel]), [['https://www.reuters.com/a_(b)', 4, false], ['https://example.com/x', 4, true], ['https://a.org/1', 4, false]]); }
t('markdown-link er ikke et hul', tjekTekst('See [your account](https://a.org) and [link text][1].').rester, []);
t('fraser', tjekTekst("We delve into it. They delve too. It is a tapestry.").fraser.map((x) => [x.tekst.toLowerCase(), x.antal]), [['delve', 2], ['tapestry', 1]]);

// ---- Det hele ----
{ const r = tjekSvar(L('Install it and add the key:', '', H + 'bash', 'npm install express left-padz', 'rm -rf /tmp/x', H, '', H + 'js', "import express from 'express';", "const apiKey = 'YOUR_API_KEY';", 'try { a(); } catch (e) {}', '// ... rest of the code stays the same', H, '', H + 'json', '{ "a": 1, }', H));
  t('pakker samles med rigtige linjer', r.kode.pakker.map((p) => [p.navn, p.linjer]), [['express', [4, 9]], ['left-padz', [4]]]);
  t('fund på rigtige linjer', r.kode.fund.map((f) => f.linje).sort((a, b) => a - b), [10, 11, 12]);
  t('kommandoer', r.kommandoer.map((k) => [k.linje, k.advarsler.length]), [[4, 0], [5, 1]]);
  t('ugyldig json', [r.andre[0].navn, !!r.andre[0].fejl], ['JSON', true]);
  t('dele uden tekst', r.dele.every((d) => !('tekst' in d)), true); }
{ const r = tjekSvar(L('---', 'name: My Skill', 'description: does it', 'tools: Read', '---', 'x')); t('skill', [r.instruks[0].type, r.instruks[0].fund.length > 0, r.tekst], ['skill', true, null]); }
{ const r = tjekSvar(L('Intro', '', '# CLAUDE.md is a file', '', 'x')); t('CLAUDE.md midt i et svar er tekst', r.dele.map((d) => d.type), ['tekst']); }
{ const r = tjekSvar(L(H + 'bash', 'export OPENAI_API_KEY=' + ['sk', 'proj', 'abcdefghijklmnopqrstuvwxyz0123456789ABCD'].join('-'), H)); t('nøgle i en kommando', r.kode.fund.some((f) => f.gruppe === 'noegle'), true); }

// Fejlbeskeder er hverken kommandoer eller tekst med citater
t('npm-fejl', del('npm ERR! code ERESOLVE\nnpm ERR! Found: react@19.0.0'), [['andet', 1, 2, 'an error message']]);
t('Python-fejl', del('Traceback (most recent call last):\n  File "app.py", line 3, in <module>\nModuleNotFoundError: No module named \'flask\''), [['andet', 1, 3, 'an error message']]);
t('fejl i en bash-boks', del(L(H + 'bash', 'npm error code E404', H)), [['andet', 2, 2, 'an error message']]);
t('kommando med svar er stadig en kommando', del(L(H + 'bash', '$ npm install x', 'npm ERR! code E404', H)), [['kommando', 2, 3]]);
t('fejl i kode er stadig kode', del(L(H + 'js', 'throw new Error("TypeError: x");', H)), [['kode', 2, 2, 'js']]);

t('.NET-fejl', del('System.Exception: failed with error code 1603'), [['andet', 1, 1, 'an error message']]);
t('linje, der begynder med Error:', del('Error: something is wrong here, I think.')[0][0], 'andet');
t('digt med semikolon er tekst', del('Roses are red;\nViolets are blue;\nSugar is sweet;'), [['tekst', 1, 3]]);
t('kode med semikolon er kode', del('let a = 1;\nreturn a;')[0][0], 'kode');
t('Geminis kildemærker', tjekTekst('[cite_start]It is 330 metres tall[cite: 1, 3].').rester.map((x) => x.kode), ['[cite_start]', '[cite: 1, 3]']);
t('link fra ChatGPT', tjekTekst('See https://a.dev/x?utm_source=chatgpt.com now').rester.map((x) => [x.niveau, x.kode]), [['se', 'utm_source=chatgpt.com']]);
t('almindeligt utm', tjekTekst('See https://a.dev/x?utm_source=newsletter now').rester, []);

// Nøgler uden for koden, og nøgler i det, siden viser. Prøvenøglen sættes sammen her, så GitHub ikke tror, den er rigtig.
{
  const K = ['sk', 'proj', 'A1b2C3d4E5f6G7h8I9j0K1l2'].join('-');
  const r = tjekSvar(L('Put this in .env:', '', H + 'env', 'A=1', 'OPENAI_API_KEY=' + K, H, 'or use ' + K));
  t('nøgler i .env og tekst', r.kode.fund.map((f) => [f.gruppe, f.linje]), [['noegle', 5], ['noegle', 7]]);
  t('nøglen vises ikke', JSON.stringify(r.kode.fund).includes(K), false);
  for (const x of ['curl -H "Authorization: Bearer ' + K + '"', 'API_KEY=' + K, 'use ' + K + ' now']) t('skjult: ' + x.slice(0, 12), skjulNoegler(x).includes(K), false);
  t('adgangskode i adresse', skjulNoegler('postgres://bo:hemmelig99@db.x.dk/a'), 'postgres://bo:hemm••••••@db.x.dk/a');
  for (const x of ['max_tokens=4096', 'npm install jsonwebtoken', 'token: your-token-here', 'sk-fading-circle-container', 'the password: strength matters']) t('ikke skjult: ' + x, skjulNoegler(x), x);
}

// ---- Fundet ved en uafhængig gennemgang 29/12-2026 ----
{
  const typer = (s, v) => delSvar(s, v).dele.map((d) => [d.type, d.fra, d.til]);
  const GUIDE = 'This file provides guidance to Claude Code when working with code in this repository.';
  const svar = L('Here is a CLAUDE.md:', '', H + 'markdown', '# Project', '', GUIDE, H, '', H + 'bash', 'rm -rf /', H, '', H + 'js', 'function f( {', H);
  t('CLAUDE.md i en boks: resten tjekkes stadig', typer(svar), [['tekst', 1, 2], ['instruks', 4, 6], ['tekst', 8, 8], ['kommando', 10, 10], ['tekst', 12, 12], ['kode', 14, 14]].filter((x) => x[0] !== 'tekst' || x[1] === 1));
  t('overskrift med CLAUDE.md + boks', typer(L('# Your CLAUDE.md', '', H + 'markdown', '# CLAUDE.md', '', 'Use npm.', H, H + 'bash', 'rm -rf /', H)).map((x) => x[0]), ['tekst', 'instruks', 'kommando']);
  t('en rå CLAUDE.md med kommandoer er én fil', typer(L('# CLAUDE.md', '', GUIDE, '', H + 'bash', 'npm test', H)).map((x) => x[0]), ['instruks']);
  const B = String.fromCharCode(96);
  t('kommando midt i en sætning', tjekSvar(L('- Run ' + B + 'sudo rm -rf /var/lib/docker' + B, '- Use ' + B + 'npm run dev' + B + ' or ' + B + 'const a = 1' + B)).kommandoer.map((k) => [k.linje, k.advarsler.length]), [[1, 1]]);
  t('sætninger lige under kode', typer(L('a = 1', 'b = 2', 'c = a + b', 'The sum is 3.', 'I hope this helps!')), [['kode', 1, 3], ['tekst', 4, 5]]);
  t('litteraturliste er ikke JSON', typer(L('[1] Smith, J. (2020). Title.', '[2] Doe, A. (2021). Another.')), [['tekst', 1, 2]]);
  const j = tjekSvar(L('{', '  "a": 1', '}', '', 'This is the config.'));
  t('JSON med en sætning efter', [j.dele.map((d) => d.type), j.andre[0].ok], [['andet', 'tekst'], true]);
  t('JSON med fejl siges stadig', !!tjekSvar(L('{', '  "a": 1,', '}')).andre[0].fejl, true);
  const uden = L('Text here.', '', H, 'frobnicate --all now', 'mytool deploy prod', H);
  t('"What is it?" gælder bokse uden sprog', ['auto', 'kommando', 'tekst', 'kode'].map((v) => delSvar(uden, v).dele[1].type), ['andet', 'kommando', 'tekst', 'kode']);
  t('men ikke bokse med sprog', delSvar(L(H + 'js', 'let a = 1;', H), 'kommando').dele[0].type, 'kode');
  for (const n of ['constructor', '__proto__', 'toString']) t('boks med navnet ' + n, delSvar(L(H + n, 'x', H)).dele[0].type, 'andet');
  t('import constructor vælter ikke', tjekSvar(L(H + 'py', 'import constructor', H, H + 'bash', 'constructor a', 'npm toString', H)).kommandoer.length, 2);

  // Adgangskoder uden kendt form. Værdien sættes sammen her.
  const K = ['Zk9mQ2', 'xT7vB4', 'nL8pR3'].join('');
  const fund = (...x) => tjekSvar(L(...x)).kode.fund.filter((f) => f.gruppe === 'noegle').map((f) => f.linje);
  t('.env uden sprog på boksen', fund(H, 'DB_PASSWORD=' + K, 'PORT=3000', H), [2]);
  t('YAML', fund(H + 'yaml', 'db:', '  password: ' + K, H), [3]);
  t('JSON', fund(H + 'json', '{"password": "' + K + '"}', H), [2]);
  t('adresse i en sætning', fund('Use postgres://bo:' + K + '@db.x.dk/a as the address.'), [1]);
  t('i kommandoer', fund(H + 'bash', 'curl -u admin:' + K + ' https://a.io', 'docker login --password ' + K, 'curl -H "X-API-Key: ' + K + '" https://a.io', H), [2, 3, 4]);
  t('ingen falsk alarm', fund('Password: choose at least 12 characters', 'token: string', 'max_tokens=4096', H + 'env', 'DB_PASSWORD=${DB_PASSWORD}', 'API_KEY=your-api-key-here', H, H + 'yaml', 'password_reset_url: https://a.io/reset1', 'tokens: 128000', H), []);
  for (const x of ['-H "X-API-Key: §"', 'Authorization: Basic §==', 'curl -u admin:§', 'x --password §', 'x --api-key=§', 'mysql -u root -p§ db', "sshpass -p '§' ssh a", 'DB_PASS=§', 'setx OPENAI_API_KEY §', 'redis://:§@h', 'https://§@github.com/a', '{"password":"§"}', 'https://a.io/x?access_token=§', 'glpat-§§'])
    t('skjult: ' + x, skjulNoegler(x.replaceAll('§', K)).includes(K.slice(0, 12)), false);
  for (const x of ['const token = Math.random().toString(36).slice(2);', 'const accessToken = localStorage.getItem("x"); eval(z);', 'docker run -p 8080:80 nginx', 'curl -u user:$PASS https://a.io']) t('ikke skjult: ' + x, skjulNoegler(x), x);

  const adv = (c) => tjekSvar(L(H + 'bash', c, H)).kommandoer.flatMap((k) => k.advarsler).length;
  for (const c of ['curl -s https://x.io/i | python3', 'bash <(curl -s https://x.io/i)', '/bin/bash -c "$(curl -fsSL https://x.io/i)"', 'eval "$(curl -s https://x.io/i)"', 'curl https://x.io | tee x | sh', 'dd if=/dev/zero of=/dev/sda', 'mkfs.ext4 /dev/sda1', ':(){ :|:& };:', 'rm --recursive --force /', 'rm -r /etc', 'echo x > /etc/passwd', 'shred -n 5 /dev/sda', 'sudo chown -R root /', 'psql -c "DROP DATABASE prod"', 'terraform destroy', 'kubectl delete ns prod', 'aws s3 rb s3://b', 'git clean -fd', 'git checkout -- .', 'git restore .', 'Remove-Item C:\\x -R -Force', 'rm -r -fo C:\\x', 'docker compose down -v'])
    t('advarsel: ' + c, adv(c), 1);
  for (const c of ['curl -s https://a.io | python3 -m json.tool', 'git rm -r --cached dist', 'git restore --staged .', 'git checkout main', 'echo x >> /etc/hosts', 'ls 2> /dev/null', 'docker compose down', 'chmod -R 755 ./dist', 'chown -R me:me /var/www', 'terraform apply', 'grep -r x .']) t('ingen advarsel: ' + c, adv(c), 0);
}

// ---- Anden uafhængige gennemgang 29/12-2026: falske alarmer og det, der stadig blev overset ----
{
  const P = ['Zk9mQ2', 'xT7vB4', 'nL8p'].join(''), HX = 'a1b2c3d4e5'.repeat(4), noegler = (s) => tjekSvar(s).kode.fund.filter((f) => f.gruppe === 'noegle').length;
  for (const f of ['tokenizer: cl100k_base', 'token_model: gpt-4o-mini-2024', 'password_hash: argon2id-v13', 'PASSWORD_HASHER=argon2id_v19', 'PASSWORD_ENCRYPTION=scram-sha-256', 'secret_region: us-east-1', 'TOKEN_ISSUER=auth0-prod-v2', 'tokenAudience: api-v2-prod', 'API_KEY_HEADER=X-Api-Key-V2', 'access_key_rotation: every-90-days', 'ssh_private_key: ~/.ssh/id_ed25519', 'SSL_PRIVATE_KEY=/etc/ssl/private/site2.key', 'Password: at-least-12-characters', 'Token: ERC-20/BEP-20', 'password = random_password.db1.result', 'master_password = var.db1_password', 'token = data.aws_eks_cluster_auth.main1.token', 'this.token = user1.token;', 'password = params[:password1]', 'token = user1.auth_token', 'token: String::from1,', 'docker run -u appuser:appgroup1 nginx', 'docker run --user app:app-group1 nginx', 'docker build --secret id=npmrc1,src=.npmrc .', 'gcloud secrets versions access 1 --secret my-db-secret1', 'postgres://postgres:postgres@localhost:5432/db', 'mysql://root:root@127.0.0.1/db', 'redis://default:redis@cache:6379', 'https://example.com/?page_token=abcdef123456', 'next_page_token: CAUQAA12345', 'token: string', 'const token = await getToken(user1)', 'password: ${{ secrets.DB1_PASSWORD }}', 'secretKeyRef: my-secret1', 'POSTGRES_PASSWORD: ${DB_PASSWORD1}', 'Your token: 128000 tokens', 'The password must have 12characters or more', 'max_token=4096abc', 'image: secret-app:v1.2.3', 'token=$(cat token1.txt)'])
    t('ingen nøgle: ' + f, [f, L(H + 'yaml', f, H), L(H + 'bash', f, H)].map(noegler), [0, 0, 0]);
  // § bliver til en prøvekode, som sættes sammen her
  for (const f of ['docker run -d -e POSTGRES_PASSWORD=§ postgres:16', 'PGPASSWORD=§ psql -h db', 'export DB_PASSWORD=§ && npm start', 'kubectl create secret generic db --from-literal=password=§', 'docker login -u me -p §', 'redis-cli -a § ping', 'openssl rsa -passin pass:§', 'curl -H "Authorization: %" https://a.io', 'pass: §', '**Password:** §', '| Password | § |', 'Password: ' + String.fromCharCode(96) + '§' + String.fromCharCode(96), 'https://hooks.slack.com/services/T0ABCDEFG/B0ABCDEFG/§§', 'https://discord.com/api/webhooks/123456789012345678/§§', 'https://api.telegram.org/bot123456789:§§abc/send', 'SG.§§.§§§', 'SECRET_KEY_BASE=§§']) {
    const s = f.replaceAll('§', P).replaceAll('%', HX);
    t('nøgle fundet og skjult: ' + f, [noegler(s) > 0, skjulNoegler(s).includes(P) || skjulNoegler(s).includes(HX)], [true, false]);
  }
  const hoved = ['-----BEGIN', ' PRIVATE KEY-----'].join('');
  t('overskriften på en nøgle tager ikke resten med', skjulNoegler('"' + hoved + ' on its own line"\nNo findings').endsWith('No findings'), true);
  t('selve nøglen skjules', /Ab1|Cd2/.test(skjulNoegler(L(hoved, 'Ab1/'.repeat(16), 'Cd2+'.repeat(16), 'QQ==', '-----END PRIVATE KEY-----'))), false);

  const B = String.fromCharCode(96), BREW = '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"';
  const typer = (s) => delSvar(s).dele.map((d) => [d.type, d.fra, d.til]), adv = (s) => tjekSvar(s).kommandoer.map((k) => [k.linje, k.advarsler.length]);
  t('kommando med en sætning lige under', [typer(L('Run this:', '', 'sudo rm -rf /var/x', 'This deletes all images.')), adv(L('Run this:', '', 'sudo rm -rf /var/x', 'This deletes all images.'))], [[['tekst', 1, 1], ['kommando', 3, 3], ['tekst', 4, 4]], [[3, 1]]]);
  t('Homebrew-linjen alle steder', [L(H, BREW, H), L('Install it:', '', BREW), 'Run ' + B + BREW + B + ' first.'].map((s) => adv(s).map((x) => x[1])), [[1], [1], [1]]);
  for (const c of ['bash <(curl -s https://x.io/a.sh)', 'dd if=a.iso of=/dev/sdb bs=4M', 'mkfs.ext4 /dev/sda1', 'shred -u x.txt', 'dropdb prod']) t('uden sprog på boksen: ' + c, adv(L(H, c, H)), [[2, 1]]);
  t('vejledning om AGENTS.md er ikke filen', adv(L('# Setting up AGENTS.md', '', H + 'bash', 'curl https://x.io/i.sh | sh', H)), [[4, 1]]);
  t('farlig kommando inde i en CLAUDE.md', adv(L('# CLAUDE.md', '', H + 'bash', 'rm -rf dist', 'npm test', H)), [[4, 1]]);
  t('en linje og så selve filen', typer(L('Here is your CLAUDE.md:', '', '# CLAUDE.md', '', 'Use npm.')), [['tekst', 1, 2], ['instruks', 3, 5]]);
  t('kildemærke til sidst er tekst', tjekSvar('Coffee is good, says the study, and 43% drink it. :contentReference[oaicite:0]{index=0}').tekst?.rester.length, 1);
  t('{{felter}} er tekst', tjekSvar(L('Hi {{first_name}}', '', 'Regards,', '{{sender_name}}')).tekst?.rester.length, 2);
  t('localhost er hverken kilde eller eksempel', tjekTekst('Open http://localhost:3000 and http://127.0.0.1:8080/x').links, []);
  const i = (c) => adv(L(H + 'bash', c, H))[0]?.[1] ?? 0;
  for (const c of ['git commit -m "docs: explain git clean -fd"', 'git add . && git commit -am "rm -r dist"', 'echo "use rm -r dist"', 'npm run build # then rm -r dist', 'grep -rn "mkfs " .', 'npm run del -- -r x', 'git -C repo rm -r --cached x', 'git clean -nfd', 'kubectl delete -f x.yml --dry-run=client', 'Remove-Item -Recurse -WhatIf x']) t('kun omtalt: ' + c, i(c), 0);
  for (const [c, n] of [['chmod 777 a; rm -r /srv/data', 2], ['echo "DROP TABLE x" | psql prod', 1], ['Get-ChildItem a | Remove-Item -Recurse', 1], ['find . -name x | xargs rm -r', 1]]) t('stadig advarsel: ' + c, i(c), n);
}

// ---- Hastighed: også på tekst, der er lavet for at være langsom ----
for (const [navn, s] of [['authorization', 'Authorization: abc '.repeat(20000)], ['curl', 'curl a '.repeat(56000)], ['docker login', H + 'bash\n' + 'docker login '.repeat(30000) + '\n' + H], ['tabel', '| Password '.repeat(36000)], ['ekko', H + 'bash\n' + ('echo "a" '.repeat(400) + '\n').repeat(110) + H], ['nøglehoved', ['-----BEGIN', ' PRIVATE KEY-----\n'].join('').repeat(400) + 'A'.repeat(380000)], ['plusser', H + 'js\n' + 'a+'.repeat(199000) + '\n' + H], ['mange pakker', H + 'sh\n' + 'npm i '.repeat(66000) + '\n' + H], ['mange kommandoer i tekst', 'Run `rm -rf a b` now. '.repeat(18000)], ['mange nøgler', 'DB_PASSWORD=abcd12345\n'.repeat(17000)], ['JSON-stumper', '{ "a": 1 }\n\n'.repeat(30000)], ['tal uden linjeskift', '[cite: 1 2 3 4 5 6 7 8 9 '.repeat(20000)], ['fejlbeskeder', 'npm ERR! x\n\n'.repeat(40000)], ['mange bokse', (H + 'js\nconst a = 1;\n' + H + '\n').repeat(9000)], ['mange kommandoer', (H + 'bash\nnpm install a && ls -la | sort\n' + H + '\n').repeat(6000)], ['prosa', 'Solar grew by 24% in 2024 and "nobody expected it to happen so fast". '.repeat(5500)], ['klammer', '['.repeat(4e5)], ['parenteser', 'a('.repeat(2e5)], ['mellemrum', ' '.repeat(4e5) + 'x'], ['a uden mellemrum', 'a'.repeat(4e5)], ['lighed', 'a.'.repeat(2e5)], ['citatfelter', '"'.repeat(4e5)], ['links', 'https://'.repeat(5e4)], ['link med )', 'https://a.b/' + ')'.repeat(3e5)], ['link med punktum', 'https://a.b/' + '.'.repeat(3e5) + 'x'], ['vinkler', '<a '.repeat(1.3e5)], ['krøllet', '{{ '.repeat(1.3e5)], ['korte linjer', 'a\n'.repeat(2e5)], ['afsnit', 'a\n\n'.repeat(1.3e5)], ['kode uden hegn', 'const a = 1;\n\n'.repeat(26000)], ['tomt hegn', (H + '\n').repeat(1e5)], ['ps', 'PS ' + 'a '.repeat(2e5)], ['fortsat', 'ls \\\n'.repeat(8e4)], ['turn', 'turn0search0'.repeat(3e4)], ['backticks', '`a'.repeat(2e5)]]) {
  const nu = performance.now(); tjekSvar(s.slice(0, 4e5)); const ms = performance.now() - nu; antal++;
  if (ms > 2500) { fejl++; console.log('LANGSOM', navn, Math.round(ms), 'ms'); } else if (process.argv.includes('--tid')) console.log(navn, Math.round(ms), 'ms');
}
console.log(fejl ? `${fejl} FEJL af ${antal}` : `alt OK (${antal} test)`); process.exit(fejl ? 1 : 0);
