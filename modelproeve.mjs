// Prøven Gemini mod Claude (Jacobs ja 11/12-2026: "forbered prøven"). Kører i GitHub Actions
// (modelproeve.yml), hvor Jacobs hjerne findes. Udgiver INTET: kladderne gemmes kun som filer
// (PROEVE_UD i src/lib/kladder.mjs) og lægges som en blind læsepakke i kørslens artefakt.
//
// For hvert emne (en eksisterende artikel, skrevet om med --erstat):
//   1. Faktaark og transskript laves én gang med Gemini (samme fakta til begge).
//   2. Gemini skriver artiklen.
//   3. Claude skriver artiklen (SKRIV_MODEL). Søgning og kontrollant er Gemini i begge.
// Bagefter: blind/index.html med tekst 1 og 2 i tilfældig rækkefølge pr. emne. Nøglen ligger i
// noegle.json - åbn den først, når du har valgt.
//
// PRISLOFT: stopper selv før næste kørsel, når det målte forbrug (FORBRUG-linjerne) når --loft-kr.
// Uden --ja køres intet betalt: --plan viser kun, hvad der ville ske.
//
// Brug: node modelproeve.mjs --ja [--emner=a,b,c] [--loft-kr=75] [--model=claude-sonnet-5-5] [--ud=modelproeve-ud]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const arg = (n, std) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : std; };
const STD_EMNER = [
  'cybersecurity-engineers-what-they-actually-do',
  'what-not-to-do-when-building-a-pc-fatal-mistakes-to-avoid',
  'difference-between-gaming-pc-and-playstation',
];
export const KURS = 6.9; // samme skøn som daglig-rapport.mjs
const emner = arg('emner', '') ? arg('emner', '').split(',').map((s) => s.trim()).filter(Boolean) : STD_EMNER;
const LOFT_KR = Number(arg('loft-kr', 75));
const MODEL = arg('model', 'claude-sonnet-5-5');
const UD = arg('ud', 'modelproeve-ud');
const ja = process.argv.includes('--ja');

// Summerer alle FORBRUG-linjer i en kørsels udskrift (én pr. proces).
export function laesForbrug(udskrift) {
  let usd = 0, claudeUsd = 0;
  for (const m of udskrift.matchAll(/^FORBRUG: (\{.*\})/gm)) {
    try { const j = JSON.parse(m[1]); usd += j.usd || 0; claudeUsd += j.claudeUsd || 0; } catch { /* halv linje */ }
  }
  return { usd, claudeUsd };
}

// Tilfældig, men gemt rækkefølge: hvilken variant er "Tekst 1" for hvert emne.
export function blindOrden(slugs, tilfaeldig = () => crypto.randomInt(2)) {
  return Object.fromEntries(slugs.map((s) => [s, tilfaeldig() ? ['claude', 'gemini'] : ['gemini', 'claude']]));
}

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
export function laesbar(md) {
  const titel = md.match(/^title:\s*"?(.*?)"?\s*$/m)?.[1] || '';
  const krop = md.replace(/^---[\s\S]*?\n---\s*/, '');
  return { titel, krop };
}

export function blindSide(par) {
  const blokke = par.map((p, i) => `
<section><h2>Emne ${i + 1}: ${esc(p.spoergsmaal || p.slug)}</h2>
<div class="par">${p.tekster.map((t, j) => `<article><h3>Tekst ${j + 1}</h3><p class="titel">${esc(t.titel)}</p><pre>${esc(t.krop)}</pre></article>`).join('')}</div></section>`).join('\n');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Blind prøve: hvilken tekst er bedst?</title>
<style>body{font-family:system-ui,sans-serif;margin:0 auto;max-width:1400px;padding:16px;line-height:1.5}
.par{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:800px){.par{grid-template-columns:1fr}}
article{border:1px solid #ccc;border-radius:10px;padding:12px;min-width:0}pre{white-space:pre-wrap;font-family:inherit;margin:0}
.titel{font-weight:700}</style></head><body>
<h1>Blind prøve</h1><p>For hvert emne: læs Tekst 1 og Tekst 2, og skriv ned, hvilken du hellere ville udgive, og hvorfor. Åbn ikke noegle.json, før du har valgt.</p>
${blokke}</body></html>`;
}

function koer(slug, ekstraEnv, ekstraArg = []) {
  const r = spawnSync(process.execPath, ['add-video.mjs', '--erstat', slug, ...ekstraArg], {
    env: { ...process.env, KONTROLLANT: 'til', ...ekstraEnv }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 45 * 60e3,
  });
  const ud = `${r.stdout || ''}\n${r.stderr || ''}`;
  return { ud, ok: /^KLADDE: /m.test(ud), ...laesForbrug(ud) };
}

async function main() {
  const plan = emner.flatMap((s) => [`${s}: faktaark (Gemini)`, `${s}: Gemini skriver`, `${s}: ${MODEL} skriver`]);
  console.log(`Prøve: ${emner.length} emner, ${plan.length} kørsler, loft ${LOFT_KR} kr. for hele prøven.`);
  plan.forEach((p) => console.log(`  - ${p}`));
  if (!ja) { console.log('\nUden --ja køres intet (koster intet).'); return; }
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY mangler - prøven kan ikke køre Claude.');
  for (const s of emner) if (!fs.existsSync(`src/content/videos/${s}.md`)) throw new Error(`Artiklen ${s} findes ikke.`);

  fs.mkdirSync(UD, { recursive: true });
  let brugtKr = 0;
  const total = { gemini: 0, claude: 0, claudeDel: 0, faktaark: 0 };
  const resultat = [];
  const tjekLoft = (hvad) => {
    if (brugtKr >= LOFT_KR) { console.log(`⛔ Loftet ${LOFT_KR} kr. er nået (${brugtKr.toFixed(1)} kr.) - stopper før: ${hvad}`); return false; }
    return true;
  };

  for (const slug of emner) {
    const r = { slug, spoergsmaal: fs.readFileSync(`src/content/videos/${slug}.md`, 'utf8').match(/^targetQuestion:\s*"(.*?)"/m)?.[1] || '' };
    if (!tjekLoft(`${slug} faktaark`)) break;
    const f = koer(slug, {}, ['--faktaark-only']);
    total.faktaark += f.usd; brugtKr += f.usd * KURS;
    for (const v of ['gemini', 'claude']) {
      if (!tjekLoft(`${slug} ${v}`)) break;
      const k = koer(slug, { PROEVE_UD: path.join(UD, 'raa', v), ...(v === 'claude' ? { SKRIV_MODEL: MODEL } : {}) });
      fs.writeFileSync(path.join(UD, `${slug}-${v}.log`), k.ud);
      total[v] += k.usd; if (v === 'claude') total.claudeDel += k.claudeUsd;
      brugtKr += k.usd * KURS;
      r[v] = k.ok;
      console.log(`${slug} ${v}: ${k.ok ? 'kladde skrevet' : 'INGEN kladde - se loggen'} (brugt i alt ${brugtKr.toFixed(1)} kr.)`);
    }
    resultat.push(r);
  }

  // Blind læsepakke: kun emner, hvor begge modeller nåede en kladde.
  const faerdige = resultat.filter((r) => r.gemini && r.claude);
  const orden = blindOrden(faerdige.map((r) => r.slug));
  const kontrol = (v, s) => { try { return JSON.parse(fs.readFileSync(path.join(UD, 'raa', v, `${s}.kontrol.json`), 'utf8')).kontrol; } catch { return null; } };
  const par = faerdige.map((r) => ({
    slug: r.slug, spoergsmaal: r.spoergsmaal,
    tekster: orden[r.slug].map((v) => laesbar(fs.readFileSync(path.join(UD, 'raa', v, `${r.slug}.md`), 'utf8'))),
  }));
  fs.mkdirSync(path.join(UD, 'blind'), { recursive: true });
  fs.writeFileSync(path.join(UD, 'blind', 'index.html'), blindSide(par));
  fs.writeFileSync(path.join(UD, 'noegle.json'), JSON.stringify(Object.fromEntries(faerdige.map((r) => [r.slug, {
    tekst1: orden[r.slug][0], tekst2: orden[r.slug][1],
    kontrollant: Object.fromEntries(['gemini', 'claude'].map((v) => { const k = kontrol(v, r.slug); return [v, { rettelser: k?.rettelser?.length ?? null, ikkeRettet: k?.ikkeRettet?.length ?? null, ekspertFund: k?.ekspertFund ?? null, kunneIkke: k?.kunneIkke || [] }]; })),
  }])), null, 1) + '\n');
  const opsummering = {
    model: MODEL, emner: emner.length, begge: faerdige.length,
    usdHeleProeven: +(total.faktaark + total.gemini + total.claude).toFixed(2),
    usdGeminiSkrivning: +total.gemini.toFixed(2), usdClaudeSkrivning: +total.claude.toFixed(2), heraafClaude: +total.claudeDel.toFixed(2),
    usdFaktaark: +total.faktaark.toFixed(2), loftKr: LOFT_KR,
    note: 'Beløbene er robottens egen måling (søgninger regnet hårdt med). Både Gemini- og Claude-kørslen bruger Gemini til søgning og kontrollant.',
  };
  fs.writeFileSync(path.join(UD, 'opsummering.json'), JSON.stringify(opsummering, null, 1) + '\n');
  console.log(`\nFærdig: ${faerdige.length} af ${emner.length} emner med begge tekster. Hele prøven: ${opsummering.usdHeleProeven} USD.`);
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  main().catch((e) => { console.error(`❌ ${e.message}`); process.exit(1); });
}
