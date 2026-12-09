// Daglig robotrapport (14/10-2026, Jacobs ønske): én kort mail hver morgen om de sidste 24 timer.
//
// Leveres som en kommentar på GitHub-issuet "Daglig robotrapport". GitHub mailer kommentarer til
// den, der følger repoet — Jacobs notifikationsmail er jacobolsenjso@gmail.com (tjekket 14/10 i
// github.com/settings/notifications). Ingen ekstra nøgler eller adgangskoder: workflowets egen
// GITHUB_TOKEN er nok.
//
// Workflowet starter flere gange hver morgen, fordi GitHub dropper mange planlagte kørsler (målt
// 14/10). Er dagens rapport allerede sendt, gør scriptet intet. RAPPORT_TVING=1 sender alligevel.
//
// Kilder (alle målte, intet skønnet): src/data/robot-log.jsonl (robot-log.mjs, én linje pr.
// robotkørsel), src/data/omskriv-log.json (omskrivningen), faktatjek-log.json og stikproeve-log.json
// (pris målt fra 26/10), GitHubs liste over kørsler, og
// techfeedwatch.com/build.json + robot-status.json.
import fs from 'node:fs';

const REPO = process.env.GITHUB_REPOSITORY || 'jacobolsenjso-cloud/techfeedwatch';
const TOKEN = process.env.GITHUB_TOKEN;
const TITEL = 'Daglig robotrapport';
const TZ = 'Europe/Copenhagen';
const nu = new Date();
const siden = new Date(nu.getTime() - 24 * 3600e3);
const dagDK = (d) => new Date(d).toLocaleDateString('da-DK', { timeZone: TZ });
const tidDK = (d) => new Date(d).toLocaleString('da-DK', { timeZone: TZ, day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
// Kroner er et skøn (kurs ca. 6,9) — USD er det målte.
const kr = (usd) => `${usd.toFixed(2)} USD (ca. ${Math.round(usd * 6.9)} kr.)`;

async function gh(sti, opts = {}) {
  const r = await fetch(`https://api.github.com${sti}`, {
    ...opts,
    headers: { ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}), accept: 'application/vnd.github+json', 'user-agent': 'techfeedwatch-rapport', ...(opts.headers || {}) },
  });
  if (!r.ok) throw new Error(`GitHub ${r.status} på ${sti}: ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? null : r.json();
}
const laesJson = (f, std) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return std; } };

// --- data ---
const robot = (fs.existsSync('src/data/robot-log.jsonl') ? fs.readFileSync('src/data/robot-log.jsonl', 'utf8').split('\n') : [])
  .filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const robot24 = robot.filter((p) => new Date(p.tid) >= siden);
// 9/12-2026: siden kladderne (19/11) går INTET live af sig selv - robotten skriver "Kladde gemt", ikke "Fil oprettet".
// Rapporten talte kun udgivne artikler og sagde "0 nye artikler" hver dag, også når en kladde var skrevet, og den
// så ikke, at robotten holdt pause, fordi køen var fuld. Kladde-loggen og listen kan læses uden nøgle.
const KLADDE_LOFT = 2; // samme som src/lib/kladder.mjs (importeres ikke: den henter kryptering og markdown-motor)
const kladder24 = laesJson('src/data/kladde-log.json', []).filter((x) => x && new Date(x.skrevet) >= siden);
const venter = laesJson('public/_kladder/liste.json', []).filter((x) => x && /^[a-f0-9]{16}$/.test(x.id)).length;
const omskriv = laesJson('src/data/omskriv-log.json', []);
const omskriv24 = omskriv.filter((p) => new Date(p.dato) >= siden);
// 26/10 (Jacob): hele dagens pris samlet - faktatjek og stikprøve gemmer deres målte pris fra 26/10.
const fakta = laesJson('src/data/faktatjek-log.json', []);
const stik = laesJson('src/data/stikproeve-log.json', []);
const fakta24 = fakta.filter((p) => new Date(p.dato) >= siden);
const stik24 = stik.filter((p) => new Date(p.dato) >= siden);
const maaned = nu.toISOString().slice(0, 7);
const maanedUsd = robot.filter((p) => p.tid.startsWith(maaned)).reduce((s, p) => s + (p.usd || 0), 0)
  + [...omskriv, ...fakta, ...stik].filter((p) => String(p.dato).startsWith(maaned)).reduce((s, p) => s + (p.usd || 0), 0);

let koersler = [];
try { koersler = (await gh(`/repos/${REPO}/actions/runs?per_page=100&created=%3E${siden.toISOString().slice(0, 19)}Z`)).workflow_runs; }
catch (e) { console.log('Kunne ikke hente kørsler:', e.message); }
const pr = {};
for (const k of koersler) {
  const n = (pr[k.name] ??= { i_alt: 0, planlagt: 0, fejl: [] });
  n.i_alt++; if (k.event === 'schedule') n.planlagt++;
  if (k.conclusion && !['success', 'skipped'].includes(k.conclusion)) n.fejl.push(`${tidDK(k.created_at)} ${k.conclusion} ${k.html_url}`);
}
// Cloudflare svarer ofte 403 til GitHubs maskiner. Derfor: navn (user-agent) OG 3 forsøg
// med 5 sekunders pause — samme opskrift som tjek-tomgang.mjs (15/10: første rapport
// fik "build.json kunne ikke læses", fordi kun navnet var med).
async function hentSitetsJson(sti) {
  for (let forsoeg = 0; forsoeg < 3; forsoeg++) {
    if (forsoeg) await new Promise((r) => setTimeout(r, 5000));
    try {
      const r = await fetch(`https://techfeedwatch.com/${sti}?t=${Date.now()}`, { headers: { 'user-agent': 'techfeedwatch-rapport' } });
      if (r.ok) return await r.json();
    } catch { /* prøv igen */ }
  }
  return null;
}
const live = await hentSitetsJson('build.json');
const status = await hentSitetsJson('robot-status.json');

// --- beregn ---
const udgivet = robot24.flatMap((p) => p.udgivet || []);
const robotUsd = robot24.reduce((s, p) => s + (p.usd || 0), 0);
const omskrevet = omskriv24.flatMap((p) => p.omskrevet || []);
const omskrivStop = omskriv24.flatMap((p) => p.stoppet || []);
const omskrivUsd = omskriv24.reduce((s, p) => s + (p.usd || 0), 0);
const faktaUsd = fakta24.reduce((s, p) => s + (p.usd || 0), 0);
const stikUsd = stik24.reduce((s, p) => s + (p.usd || 0), 0);
const faktaArtikler = fakta24.reduce((n, p) => n + (p.artikler || []).length, 0);
const stikArtikler = stik24.reduce((n, p) => n + (p.artikler || []).length, 0);
// Kørsler fra før 26/10 har ingen pris - så siges det, i stedet for at vise 0 som om det var gratis
const umaalt = [...fakta24, ...stik24].some((p) => p.usd === undefined);
const dagUsd = robotUsd + omskrivUsd + faktaUsd + stikUsd;
// 26/10: Google-søgninger (14 USD pr. 1.000, når månedens 5.000 gratis er brugt) - gemt fra 26/10
const dagSoeg = [...robot24, ...omskriv24, ...fakta24, ...stik24].reduce((s, p) => s + (p.soegninger || 0), 0);
const tomme = robot24.filter((p) => !(p.udgivet || []).length && !(p.kladder || []).length && !p.loftNaaet && !p.koeFuld).length;
const pause = robot24.filter((p) => p.koeFuld).length; // kørsler, der holdt pause, fordi køen var fuld
const klippet = robot24.reduce((s, p) => s + (p.klippet || 0), 0);
const loftReddet = robot24.reduce((s, p) => s + (p.loftReddet || 0), 0); // 24/10: reddet af nyt forsøg
const fejlLinjer = robot24.flatMap((p) => p.fejl || []);
const sprunget = robot24.reduce((s, p) => s + (p.forhaandSprunget || 0), 0);
const vurderet = robot24.reduce((s, p) => s + (p.fuldtVurderet || 0), 0);
// Kanal-værn (24/10): summeret over døgnets kørsler. Ældre logposter har feltet ikke og tæller som 0.
const kv = { tjekket: 0, afvist: 0, fejlet: 0 };
for (const p of robot24) for (const k of Object.keys(kv)) kv[k] += p.kanalVaern?.[k] || 0;

const advarsler = [];
if (!robot.length) advarsler.push('Robottens logbog er ny (startet 14/10) — robot-tallene kommer med fra næste kørsel.');
else if (!robot24.length) advarsler.push('Robotten har ikke kørt (eller ikke skrevet i sin logbog) de sidste 24 timer.');
if (venter >= KLADDE_LOFT) advarsler.push(`${venter} kladder venter på din Godkend på https://techfeedwatch.com/godkend - robotten skriver intet nyt, før du har trykket Godkend, Omskriv eller Afvis.`);
else if (robot24.length && !udgivet.length && !kladder24.length) advarsler.push('0 nye artikler og 0 nye kladder de sidste 24 timer.');
for (const [navn, n] of Object.entries(pr)) for (const f of n.fejl) advarsler.push(`Fejlet kørsel: ${navn} — ${f}`);
if (klippet) advarsler.push(`${klippet} Gemini-svar blev KLIPPET ved loftet — søg "KLIPPET" i robottens log.`);
for (const f of fejlLinjer.slice(0, 3)) advarsler.push(`Fejl i robotten: ${f}`);
if (kv.fejlet) advarsler.push(`Kanal-værnet kunne ikke slå kanaler op ${kv.fejlet} gang(e) — de videoer blev lukket igennem uden tjek. Søg "Kanal-værn" i robottens log.`);
// Venter der kladder, er det Godkend, der mangler - ikke robotten (advarslen ovenfor siger det)
if (!venter && status?.lastArticle?.at && nu - new Date(status.lastArticle.at) > 36 * 3600e3) advarsler.push(`Seneste artikel er fra ${tidDK(status.lastArticle.at)} (over 36 timer siden).`);

const rob = pr['YouTube Auto Update'] || { i_alt: 0, planlagt: 0 };
const tekst = [
  `## ${dagDK(nu)} — de sidste 24 timer`,
  '',
  advarsler.length ? `**⚠️ Værd at se på:**\n${advarsler.map((a) => `- ${a}`).join('\n')}` : '**✅ Ingen advarsler.**',
  '',
  `**Nye artikler: ${udgivet.length}**${udgivet.length ? '\n' + udgivet.map((s) => `- https://techfeedwatch.com/video/${s}/`).join('\n') : ''}`,
  `**Kladder:** ${kladder24.length} skrevet de sidste 24 timer${kladder24.length ? ` (${['ny', 'omskrevet', 'faktatjek'].map((t) => [t, kladder24.filter((x) => x.type === t).length]).filter(([, n]) => n).map(([t, n]) => `${n} ${t}`).join(', ')})` : ''} · ${venter} venter på din Godkend (loftet er ${KLADDE_LOFT}).`,
  '',
  `**Robotten:** startet ${rob.i_alt} af 24 gange (Cloudflare-starteren, hver time). ${robot24.length} kørsler i logbogen, ${tomme} uden artikel${pause ? `, ${pause} holdt pause (køen var fuld)` : ''}. Videoer vurderet fuldt: ${vurderet}; sorteret fra af forhåndstjekket: ${sprunget}. Kanal-værn: ${kv.tjekket} kanaler tjekket, ${kv.afvist} videoer afvist${kv.fejlet ? `, ${kv.fejlet} opslag fejlet` : ''}.${loftReddet ? ` Gemini-svar reddet med dobbelt loft: ${loftReddet}.` : ''} Pris: ${kr(robotUsd)}${udgivet.length ? `, ${kr(robotUsd / udgivet.length)} pr. artikel` : ''}.`,
  `**Omskrivning af gamle artikler:** ${omskrevet.length} omskrevet, ${omskrivStop.length} stoppet. Pris: ${kr(omskrivUsd)}.`,
  `**Faktatjek og stikprøve:** ${faktaArtikler} artikler faktatjekket, ${stikArtikler} i stikprøven. Pris: ${kr(faktaUsd + stikUsd)}${umaalt ? ' (en del af kørslerne er fra før prisen blev målt)' : ''}.`,
  `**Hele døgnets pris: ${kr(dagUsd)}** — robotten ${kr(robotUsd)} · omskrivning ${kr(omskrivUsd)} · faktatjek ${kr(faktaUsd)} · stikprøve ${kr(stikUsd)}. Google-søgninger: ${dagSoeg} (med i prisen). (Enkeltstående prøver uden for robotterne er ikke med.)`,
  `**Brugt i ${maaned} (målt; logbøgerne startede 13.-14/10, så tidligere forbrug er ikke med):** ${kr(maanedUsd)}. Kreditten selv kan kun ses i Google AI Studio.`,
  '',
  `**Andre kørsler:** ${Object.entries(pr).filter(([n]) => n !== 'YouTube Auto Update').map(([n, v]) => `${n} ${v.i_alt}`).join(' · ') || 'ingen'}`,
  `**Live:** ${live?.commitShort ? `commit ${live.commitShort}, bygget ${tidDK(live.builtAt)}` : 'build.json kunne ikke læses'} · ${status?.articleCount ?? '?'} artikler i alt`,
  '',
  '<sub>Automatisk rapport fra daglig-rapport.mjs. Tallene er målt; robot-tal fra src/data/robot-log.jsonl.</sub>',
].join('\n');

console.log(tekst);
if (!TOKEN) { console.log('\n(Ingen GITHUB_TOKEN — kun vist, ikke sendt.)'); process.exit(0); }

// --- send: én kommentar pr. dag på issuet ---
const issues = await gh(`/repos/${REPO}/issues?state=open&per_page=100`);
let issue = issues.find((i) => i.title === TITEL && !i.pull_request);
if (!issue) {
  issue = await gh(`/repos/${REPO}/issues`, { method: 'POST', body: JSON.stringify({ title: TITEL, body: 'Robottens daglige rapport kommer som kommentarer her. GitHub mailer hver kommentar til dem, der følger repoet. Luk ikke dette issue — så oprettes et nyt.' }) });
  console.log('Oprettede issue #' + issue.number);
}
const komm = await gh(`/repos/${REPO}/issues/${issue.number}/comments?per_page=100`);
const sendtIdag = komm.some((c) => dagDK(c.created_at) === dagDK(nu) && /de sidste 24 timer/.test(c.body || ''));
if (sendtIdag && process.env.RAPPORT_TVING !== '1') { console.log(`\nDagens rapport er allerede sendt (issue #${issue.number}) — intet gjort.`); process.exit(0); }
const ny = await gh(`/repos/${REPO}/issues/${issue.number}/comments`, { method: 'POST', body: JSON.stringify({ body: tekst }) });
console.log(`\nSendt: ${ny.html_url}`);
