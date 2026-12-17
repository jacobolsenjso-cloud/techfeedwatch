// Omskriver gamle artikler med den nye opskrift, N pr. kørsel (14/10-2026, Jacob: 5 om dagen,
// nyeste først). Kører på GitHub (workflow "Omskriv gamle artikler").
//
// 25/10 (Jacob): ALLE artikler skrives om med opskrift 3 (journalist-regler, klassetrin 9-10,
// faktatjek - add-video.mjs). Gammel artikel = mangler "recipe: 3" i frontmatter og har et
// søgespørgsmål (targetQuestion — opskriften kræver det). Før: mangler "## Sources". Hver omskrivning laver selv sit AI-billede,
// eller genbruger et eksisterende (add-video.mjs).
//
// Sikringer:
// - En artikel, som tjekkene stoppede, prøves ikke igen (src/data/omskriv-fejl.json) — ellers
//   ville den koste penge hver dag uden at lykkes. Den beholder sin gamle tekst.
// - 3 fejl i træk = stop (typisk tom Gemini-kredit, set 9.-10/10).
// - Hver kørsels resultat og MÅLTE pris (FORBRUG-linjerne) gemmes i src/data/omskriv-log.json.
// Kør: node omskriv-gamle.mjs --antal=4 [--parallelt=4]
import fs from 'node:fs';
import 'dotenv/config'; // 26/10: YOUTUBE_API_KEY til videosøgningen ved lokale kørsler (GitHub giver den som env)
import { spawn } from 'node:child_process';
import { laesHjerne } from './src/lib/hjerne.mjs';
import { STOPFIL, claudeKlar } from './src/lib/claude-skriv.mjs';
import { meldClaudeStop } from './src/lib/model.mjs';
import { hentTal, ordn, normaliser, talTekst, logLinje } from './src/lib/dataforseo.mjs';
// 19/11-2026 (Jacob): omskrivningen rører ALDRIG den levende artikel - add-video --erstat gemmer en krypteret
// kladde, som Jacob godkender på /godkend. Først da erstattes den levende artikel (kladder.mjs).
import { koeFuld, antalVenter, KLADDE_LOFT, optagetAfKladder } from './src/lib/kladder.mjs';
import { faktaDato, erForaeldet, udvaelg, MAKS_BRAIN, BRAIN_MAANEDER } from './src/lib/brain-check.mjs';
// Lykkedes omskrivningen? add-video skriver "KLADDE: {...}" med artiklens navn, når kladden er gemt.
const kladdeGemt = (ud, slug) => [...String(ud).matchAll(/^KLADDE: (\{.*\})/gm)].some((m) => { try { return JSON.parse(m[1]).slug === slug; } catch { return false; } });

// 5 om dagen fra 25/10 (Jacob). 16/10-25/10: 3 (prisen).
const antal = Number((process.argv.find((a) => a.startsWith('--antal=')) || '--antal=3').split('=')[1]) || 3; // 5/11 (Jacob): 3 om dagen, alle 7 dage, for prisens skyld (ca. 0,51 USD pr. forsøg; før 4, 26/10: 4, før 8)
// 24/10 (Jacob): --kun=<slug> + --nyvideo=<url> målretter én bestemt artikel — fx når en
// allerede udgivet artikel viser sig at bygge på en dårlig video (set 24/10: fabrikskanal
// med baggrundsmusik oven i stemmen). --kun springer "gammel"-filteret over (artiklen må
// gerne have ## Sources), og --nyvideo giver add-video en NY video — uden den genbruger
// --erstat artiklens gamle youtubeId, og så ville musikken bare komme igen.
const kun = (process.argv.find((a) => a.startsWith('--kun=')) || '').split('=')[1] || '';
const nyVideo = ((process.argv.find((a) => a.startsWith('--nyvideo=')) || '').split('=').slice(1).join('=')) || '';
const FEJL_FIL = './src/data/omskriv-fejl.json';
const LOG_FIL = './src/data/omskriv-log.json';
const laes = (f, std) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return std; } };
const fejl = laes(FEJL_FIL, {});
// 25/10 (Jacob: artikler må ikke springes over): en artikel, der stoppede under opskrift 3, prøves
// igen efter 7 dage - Gemini skriver forskelligt hver gang - højst 3 gange i alt. Derefter står den i
// status til Jacob og faktatjekkes i stedet (faktatjek-gamle.mjs).
const MAKS_FORSOEG = 3;
// 19/11-2026: en omskrivning, Jacob har afvist, hviler 30 dage (afvistTil, sat af kladder.mjs)
const opgivet = (f) => (f?.afvistTil && f.afvistTil > new Date().toISOString().slice(0, 10))
  || (f?.recipe === 3 && ((f.forsoeg || 1) >= MAKS_FORSOEG || (Date.now() - Date.parse(f.dato || 0)) < 7 * 864e5));
// Artikler, der allerede har en kladde i køen, skrives ikke om igen, før Jacob har besluttet sig
const iKoeen = (await optagetAfKladder()).slugs;
// 25/10 (Jacob: "én opskrift til alle artikler, nye som gamle"): artikler, Google har vist
// (Search Console, 3 mdr.), skrives om først; derefter alle andre, nyeste først. Indtil de når
// frem, faktatjekkes de uden omskrivning (faktatjek-gamle.mjs).
const prioFil = laes('./src/data/omskriv-prioritet.json', null);
const prio = prioFil ? new Set(prioFil.slugs) : null;
// 13/11-2026 (Jacobs ja): artikler, Google har crawlet og VALGT FRA (Search Console, "Crawlet – endnu ikke
// indekseret"), står allerforrest - Google har set dem og sagt nej, så en bedre udgave er den hurtigste vej ind.
// Målt 13/11: 11 artikler i rækken, heraf var 8 allerede omskrevet (de står ikke i køen); de 3 gamle står i "afvist".
const afvist = new Set(prioFil?.afvist || []);
// 17/12-2026 (Jacobs ja): Brain-check - fakta ældre end ca. 6 mdr. (src/lib/brain-check.mjs) står lige efter de Google-afviste.
const gruppeFor = (a) => (afvist.has(a.slug) ? 0 : a.brain ? 1 : prio && prio.has(a.slug) ? 2 : 3);

const alle = fs.readdirSync('./src/content/videos').filter((f) => f.endsWith('.md')).map((f) => {
  const raw = fs.readFileSync(`./src/content/videos/${f}`, 'utf8').replace(/\r/g, '');
  return {
    slug: f.replace(/\.md$/, ''),
    dato: raw.match(/^date:\s*"(.*)"/m)?.[1] || '',
    spm: raw.match(/^targetQuestion:\s*"(.*)"/m)?.[1] || '',
    ny: /^recipe:\s*3\b/m.test(raw),
    fakta: faktaDato(raw),
    brain: erForaeldet(faktaDato(raw)),
    short: /^isShort:\s*true/m.test(raw),
  };
});

// --kun: tag præcis dén artikel (kræver stadig targetQuestion — uden spørgsmål kan
// den nye opskrift ikke skrive den). Ellers: den normale kø af gamle artikler.
const gamle = kun
  ? alle.filter((a) => kun.split(',').includes(a.slug) && a.spm) // 25/10: flere slugs med komma
  : alle.filter((a) => (!a.ny || a.brain) && !a.short && a.spm && !opgivet(fejl[a.slug]) && !iKoeen.has(a.slug))
    .sort((a, b) => gruppeFor(a) - gruppeFor(b) || (gruppeFor(a) === 1 ? a.fakta.localeCompare(b.fakta) : b.dato.localeCompare(a.dato)));
if (kun && !gamle.length) { console.log(`Fejl: --kun=${kun} findes ikke (eller mangler targetQuestion).`); process.exit(1); }

// Søgetal (DataForSEO, Jacob 10/11-2026: "samme setup som Tech Media Archive"): køen tager de artikler, folk
// faktisk søger på, først. Hvert artikelspørgsmål (targetQuestion) slås op (src/lib/dataforseo.mjs; hukommelsen
// i 30 dage gør det gratis efter første gang). Google-viste artikler (omskriv-prioritet.json) står stadig først;
// inden for begge grupper: søgninger × lethed, derefter de ukendte, til sidst dem med under 20 søgninger -
// og ved lige stand nyeste først som før. Fejler DataForSEO, er køen præcis som før (nyeste først).
let dfsLinje = null, dfsLog = null;
if (!kun) {
  const dfs = await hentTal(gamle.map((a) => a.spm));
  dfsLog = dfs.log;
  const talFor = (a) => dfs.tal.get(normaliser(a.spm));
  dfsLinje = logLinje(dfs.log, gamle, talFor);
  // Tre grupper i fast rækkefølge (afvist af Google → vist af Google → resten); søgetal ordner inden for hver
  // Brain-check-gruppen (1) holder sin rækkefølge: ældste fakta først, ikke søgetal
  const ordnet = [0, 1, 2, 3].flatMap((g) => (g === 1 ? gamle.filter((a) => gruppeFor(a) === 1) : ordn(gamle.filter((a) => gruppeFor(a) === g), talFor)));
  gamle.splice(0, gamle.length, ...ordnet);
  for (const a of gamle) a.tal = talFor(a);
}

console.log(kun
  ? `Målrettet omskrivning af "${kun}"${nyVideo ? ' med ny video' : ''}`
  : `${gamle.length} gamle artikler kan skrives om — tager ${Math.min(antal, gamle.length)} nu (Google-afviste først, så Brain-check: ${gamle.filter((a) => a.brain).length} med fakta over ${BRAIN_MAANEDER} mdr., højst ${MAKS_BRAIN} pr. kørsel, så Google-viste, så flest søgninger, så nyeste)`);
if (dfsLinje) console.log(dfsLinje);
// --vis: vis kun, hvilke artikler der står for tur — intet skrives (søgetal koster første gang ca. $0,06, derefter intet)
if (process.argv.includes('--vis')) { for (const a of udvaelg(gamle, antal)) console.log(`  ${a.dato}  ${a.slug}  (${a.brain ? `Brain-check, fakta ${a.fakta.slice(0, 10)}` : talTekst(a.tal)})`); process.exit(0); }
// 25/10: uden Jacobs hjerne startes ingen omskrivning (ellers betales research for intet - add-video stopper alligevel).
// Kø-loft (19/11-2026): venter KLADDE_LOFT kladder på Jacob, betales der ikke for flere
if (koeFuld()) { console.log(`Køen er fuld: ${antalVenter()}/${KLADDE_LOFT} kladder venter på Jacobs Godkend - ingen omskrivning i dag.`); console.log(`\nOMSKRIV: ${JSON.stringify({ omskrevet: 0, stoppet: 0, usd: 0, tilbage: gamle.length, koeFuld: true })}`); process.exit(0); }
if (!laesHjerne()) { console.log('Stop: hjernen mangler (_hjerne / HJERNE_DIR) - ingen omskrivning uden Jacobs stemme.'); process.exit(1); }
// 14/12-2026: Claude skriver omskrivningerne. Kan den ikke, må Gemini ikke bruge penge på forarbejdet.
fs.rmSync(STOPFIL, { force: true });
if (process.env.SKRIV_MODEL) {
  const c = await claudeKlar(process.env.SKRIV_MODEL);
  if (!c.klar) {
    if (c.blokeret) meldClaudeStop(c.fejl); else console.log(`⏸️ Claude svarer ikke lige nu (${c.fejl}). Ingen omskrivning i dag.`);
    process.exit(0);
  }
}
const kørsel = { dato: new Date().toISOString(), omskrevet: [], stoppet: [], usd: 0, soegninger: 0 };
// Søgetallenes pris står for sig (DataForSEO-saldoen er en anden konto end Gemini/YouTube)
if (dfsLog) kørsel.dataforseo = { usd: dfsLog.pris, sendt: dfsLog.sendt, fraHusk: dfsLog.fraHusk, fejl: dfsLog.fejl };
// 25/10 (Jacob: 8 om dagen): op til PARALLELT omskrivninger ad gangen. Én tager ca. 26 min (målt
// 25/10), så 8 i træk ville spærre robottens kø i 3,5 time. Hver omskrivning skriver kun sine egne
// filer (artikel, billede, cache pr. video), så de kan køre samtidig.
const PARALLELT = Number((process.argv.find((x) => x.startsWith('--parallelt=')) || '--parallelt=4').split('=')[1]) || 4;
const koerAddVideo = (slug, video) => new Promise((resolve) => {
  // --nyvideo lægges FØR --erstat: add-video tager URL'en som første argument.
  const p = spawn('node', ['add-video.mjs', ...(video ? [video] : []), '--erstat', slug], { env: process.env });
  let ud = '';
  p.stdout.on('data', (d) => { ud += d; });
  p.stderr.on('data', (d) => { ud += d; });
  p.on('close', () => resolve(ud));
  p.on('error', (e) => resolve(`Fejl: ${e.message}`));
});

// 26/10 (Jacob): artiklen skrives ud fra søgespørgsmålet; videoen er kun et supplement og skal være
// den, der passer TÆTTEST til spørgsmålet. Ved gamle artikler følger den gamle video med - passer
// den ikke (eller kan den ikke bruges), stoppede omskrivningen før hver gang. Nu prøves op til 3 nye
// videoer fundet på YouTube ud fra spørgsmålet. add-video kører sine egne kontroller på hver af dem.
const VIDEO_STOP = /Sprunget over: (kilden handler ikke om|ingen undertekster|video er ikke på engelsk|transskriptet er overvejende ikke-latinsk|kilden er for tynd|kilde for tynd|kilden er en salgsvideo|videoen er \d+s)/;
const brugteVideoer = new Set(fs.readdirSync('./src/content/videos').map((f) => fs.readFileSync(`./src/content/videos/${f}`, 'utf8').match(/^youtubeId:\s*"([^"]+)"/m)?.[1]).filter(Boolean));
async function findVideoer(spm) {
  if (!process.env.YOUTUBE_API_KEY) return [];
  const fund = [];
  for (const varighed of ['medium', 'long']) {
    try {
      const q = new URLSearchParams({ part: 'snippet', q: spm, type: 'video', videoEmbeddable: 'true', relevanceLanguage: 'en', regionCode: 'US', videoDuration: varighed, order: 'relevance', maxResults: '5', publishedAfter: new Date(Date.now() - 2 * 365 * 864e5).toISOString(), key: process.env.YOUTUBE_API_KEY });
      const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${q}`);
      const d = await r.json();
      if (!r.ok || d.error) { console.log(`  ⚠️ YouTube-søgning fejlede (HTTP ${r.status})`); continue; }
      for (const it of d.items || []) if (it.id?.videoId && !brugteVideoer.has(it.id.videoId)) fund.push(it.id.videoId);
    } catch (e) { console.log(`  ⚠️ YouTube-søgning fejlede: ${String(e.message).slice(0, 80)}`); }
  }
  return [...new Set(fund)].slice(0, 3);
}

// 26/10: jobbet har et loft på 150 min (så gemmes intet). Efter 90 min startes ingen nye
// video-forsøg og ingen ny runde - faktatjekket og gemningen skal også nå at køre.
const jobMin = () => (process.env.JOB_START ? (Date.now() / 1000 - Number(process.env.JOB_START)) / 60 : (Date.now() - T0) / 60000);
const T0 = Date.now();
const SENEST_NY_START_MIN = 90;

const koersel1 = async (a) => {
  const foer = fs.readFileSync(`./src/content/videos/${a.slug}.md`, 'utf8');
  let ud = await koerAddVideo(a.slug, nyVideo);
  if (!nyVideo && VIDEO_STOP.test(ud) && !kladdeGemt(ud, a.slug)) {
    const kandidater = await findVideoer(a.spm);
    ud += `\nNY VIDEO: den gamle video kunne ikke bruges (${(ud.match(VIDEO_STOP) || [''])[0].replace('Sprunget over: ', '').slice(0, 80)}) - ${kandidater.length} nye kandidater`;
    for (const id of kandidater) {
      if (jobMin() > SENEST_NY_START_MIN) { ud += `\nNY VIDEO: stoppet - jobbet har kørt ${Math.round(jobMin())} min`; break; }
      brugteVideoer.add(id); // to parallelle omskrivninger må ikke tage samme video
      const ud2 = await koerAddVideo(a.slug, `https://www.youtube.com/watch?v=${id}`);
      ud += `\nNY VIDEO ${id}:\n${ud2}`;
      if (kladdeGemt(ud2, a.slug)) break;
      if (!VIDEO_STOP.test(ud2)) break; // stoppede af en anden grund end videoen - flere videoer hjælper ikke
    }
  }
  return { a, foer, ud };
};
let iTraek = 0, stop = false;
// Aldrig flere end der er plads til i køen (omskrivningerne kører parallelt og ville ellers kunne gå over loftet)
const valgte = kun ? gamle.slice(0, Math.min(antal, KLADDE_LOFT - antalVenter())) : udvaelg(gamle, Math.min(antal, KLADDE_LOFT - antalVenter()));
for (let i = 0; i < valgte.length && !stop; i += PARALLELT) {
  if (i > 0 && jobMin() > SENEST_NY_START_MIN) { console.log(`\nIngen ny runde: jobbet har kørt ${Math.round(jobMin())} min (grænse ${SENEST_NY_START_MIN}).`); break; }
  const runde = await Promise.all(valgte.slice(i, i + PARALLELT).map(koersel1));
  for (const { a, foer, ud } of runde) {
    console.log(`\n=== ${a.slug} (${a.dato}) ===`);
    // Vis de vigtige linjer i GitHubs log (hele robotloggen er for stor til at blive vist).
    // 9/12-2026: også kontrollantens linjer og fund ("- [TYPE] ...") og KLADDE - før stod de kun på /godkend.
    for (const l of ud.split('\n')) if (/^(KILDETJEK|LAESBARHED|STEMME|SLUTKONTROL|FLYD|FORBRUG|NY VIDEO|AFVIST|KLADDE:|kontrollant |- \[[A-Z_]+\] )|Læsbarhed:|Succes!|Sprunget over|Fejl:|AI-billede|Hjernen er med|før rettelse - /.test(l.trim().replace(/^🧠 /, ''))) console.log('  ' + l.trim());
    // Én FORBRUG-linje pr. add-video-kørsel (flere ved nye videoer) - alle tælles med.
    for (const m of ud.matchAll(/^FORBRUG: (\{.*\})/gm)) { try { const j = JSON.parse(m[1]); kørsel.usd += j.usd || 0; kørsel.soegninger += j.soegninger || 0; } catch { /* linjen var ikke hel */ } }
    // 19/11-2026: succes = kladden er gemt (add-video's KLADDE-linje). Den levende artikel skal være URØRT -
    // er den ændret, er der en vej udenom Jacobs Godkend, og så stopper kørslen rødt.
    if (fs.readFileSync(`./src/content/videos/${a.slug}.md`, 'utf8') !== foer) { console.log(`::error::${a.slug}: den levende artikel blev ændret af omskrivningen - det må kun ske ved Jacobs Godkend`); process.exitCode = 1; }
    // 26/10: lykkes en artikel, fjernes dens gamle fejlnotat (ellers stod den som fejlet i status).
    if (kladdeGemt(ud, a.slug)) { kørsel.omskrevet.push(a.slug); delete fejl[a.slug]; iTraek = 0; continue; }
    // Den SIDSTE grund tæller (ved nye videoer er det den sidste kandidats grund).
    const grund = ([...ud.matchAll(/(Sprunget over:[^\n]*|Fejl: [^\n]*)/g)].pop() || [, 'ukendt'])[1].slice(0, 200);
    kørsel.stoppet.push({ slug: a.slug, grund });
    // Midlertidige fejl hos Google (500/503/429, overbelastet, timeout) er ikke artiklens skyld —
    // den prøves igen næste dag. Kun egentlige stop huskes (og prøves igen efter 7 dage, højst 3 gange).
    const midlertidig = /\[(500|502|503|504|429)\b|Internal Server Error|overloaded|high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|ETIMEDOUT|ECONNRESET|fetch failed|midlertidig fejl|KLADDE_NOEGLE|rate_limit_error|api_error|Connection error/i.test(grund) || fs.existsSync(STOPFIL); // tom Claude-konto er ikke artiklens skyld
    if (fs.existsSync(STOPFIL)) stop = true;
    if (!midlertidig) fejl[a.slug] = { grund, recipe: 3, dato: new Date().toISOString().slice(0, 10), forsoeg: (fejl[a.slug]?.recipe === 3 ? (fejl[a.slug].forsoeg || 1) : 0) + 1 };
    iTraek++;
  }
  // En hel runde uden en eneste succes = noget er galt (fx Gemini-kreditten): stop.
  if (runde.length >= 2 && iTraek >= runde.length) { console.log('\nStopper: en hel runde lykkedes ikke — tjek Gemini-kreditten (AI Studio -> Billing) og loggen.'); stop = true; }
}
kørsel.usd = Math.round(kørsel.usd * 10000) / 10000;
fs.writeFileSync(FEJL_FIL, JSON.stringify(fejl, null, 1) + '\n');
const log = laes(LOG_FIL, []);
log.push(kørsel);
fs.writeFileSync(LOG_FIL, JSON.stringify(log.slice(-60), null, 1) + '\n');
// Linjen læses af statusarbejdet. Ændr ikke formatet.
console.log(`\nOMSKRIV: ${JSON.stringify({ omskrevet: kørsel.omskrevet.length, stoppet: kørsel.stoppet.length, usd: kørsel.usd, tilbage: gamle.length - kørsel.omskrevet.length - kørsel.stoppet.length })}`);
