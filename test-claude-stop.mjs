// node test-claude-stop.mjs - Claude skriver de nye artikler (14/12-2026). Ingen netværk, ingen udgifter.
// Vagten: løber Claude-kontoen tør, skal kørslen blive RØD (mail til Jacob), og Gemini må ikke koste noget imens.
import fs from 'node:fs';
import { claudeBlokeret, claudeKlar, claudeMidlertidig } from './src/lib/claude-skriv.mjs';
import { STOPFIL, meldClaudeStop, ruting } from './src/lib/model.mjs';
import { laesJson } from './kladder.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const f = (status, message) => Object.assign(new Error(message), { status });

// Fejl, kun et menneske kan rette
t('betaling', claudeBlokeret(f(402, '402 billing_error')), true);
t('forkert nøgle', claudeBlokeret(f(401, '401 invalid x-api-key')), true);
t('ingen adgang', claudeBlokeret(f(403, '403 permission_error')), true);
t('tom saldo som 400', claudeBlokeret(f(400, '400 Your credit balance is too low to access the Anthropic API.')), true);
t('eget loft som 400', claudeBlokeret(f(400, '400 You have reached your specified API usage limits.')), true);
t('nøgle mangler helt', claudeBlokeret(new Error('Could not resolve authentication method.')), true);
// Går over af sig selv, eller er en fejl i ét kald
t('travlt', claudeBlokeret(f(529, '529 overloaded_error')), false);
t('for mange kald', claudeBlokeret(f(429, '429 rate_limit_error')), false);
t('travlt er midlertidigt', [f(529, 'x'), f(429, 'x'), f(500, 'x'), new Error('Connection error.')].map(claudeMidlertidig), [true, true, true, true]);
t('tom saldo og forkert kald er ikke midlertidigt', [f(402, 'x'), f(400, 'x'), new Error('nye links')].map(claudeMidlertidig), [false, false, false]);
t('ét forkert kald', claudeBlokeret(f(400, '400 prompt is too long')), false);

// Prøvekaldet, før Gemini koster noget
const klient = (svar) => ({ messages: { create: async () => { if (svar) throw svar; return {}; } } });
t('klar', await claudeKlar('claude-sonnet-5-5', klient(null)), { klar: true, blokeret: false, fejl: '' });
t('tom saldo', await claudeKlar('m', klient(f(402, '402 billing_error'))), { klar: false, blokeret: true, fejl: '402 billing_error' });
t('travlt i prøvekaldet', await claudeKlar('m', klient(f(529, 'travlt'))), { klar: false, blokeret: false, fejl: 'travlt' });

// Beskeden når frem til det sidste trin i daily-update.yml, også fra add-video (egen proces, der sluger fejl)
const foer = fs.existsSync(STOPFIL) ? fs.readFileSync(STOPFIL) : null;
meldClaudeStop('402 billing_error');
const besked = fs.existsSync(STOPFIL) ? fs.readFileSync(STOPFIL, 'utf8') : '';
if (foer) fs.writeFileSync(STOPFIL, foer); else fs.rmSync(STOPFIL, { force: true });
t('stopfil', [/CLAUDE STOPPET/.test(besked), besked.includes('402 billing_error'), /platform\.claude\.com/.test(besked)], [true, true, true]);

// Opsætningen
const wf = fs.readFileSync('.github/workflows/daily-update.yml', 'utf8');
const robot = fs.readFileSync('auto-youtube.mjs', 'utf8');
t('Claude skriver nye artikler', /^ +SKRIV_MODEL: claude-sonnet-5-5$/m.test(wf), true);
t('nøglen sendes med', wf.includes('ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}'), true);
t('sidste trin læser stopfilen', wf.includes(STOPFIL), true);
const flow = (x) => fs.readFileSync('.github/workflows/' + x, 'utf8');
const medClaude = fs.readdirSync('.github/workflows').filter((x) => /^ +SKRIV_MODEL: claude-sonnet-5-5$/m.test(flow(x)));
t('Claude skriver nye, gamle og rettelser fra /godkend', medClaude, ['daily-update.yml', 'kladder.yml', 'omskriv-gamle.yml']);
t('alle tre har nøglen og bliver røde ved stop', medClaude.map((x) => flow(x).includes('secrets.ANTHROPIC_API_KEY') && flow(x).includes(`[ -f ${STOPFIL} ]`)), [true, true, true]);
t('faktatjekket af gamle artikler bliver hos Gemini', flow('omskriv-gamle.yml').split('node faktatjek-gamle.mjs')[1].includes('SKRIV_MODEL'), false);
const gamle = fs.readFileSync('omskriv-gamle.mjs', 'utf8');
t('gamle: prøvekald før første omskrivning', gamle.indexOf('await claudeKlar(') > gamle.indexOf('koeFuld()') && gamle.indexOf('await claudeKlar(') < gamle.indexOf('.map(koersel1)'), true);

// Rettelser fra /godkend: Claude svarer somme tider med tekst rundt om JSON
t('ren JSON', laesJson('{"a":1}'), { a: 1 });
t('JSON i kodeblok', laesJson('```json\n{"a":1}\n```'), { a: 1 });
t('JSON med tekst omkring', laesJson('Here is the draft:\n```json\n{"a":"x } y"}\n```\nDone.'), { a: 'x } y' });
let kastet = ''; try { laesJson('I cannot do that.'); } catch (e) { kastet = e.message; }
t('intet JSON giver en forståelig fejl', kastet, 'svaret kunne ikke læses');

// Kontrollanten låser til Gemini, men kun mens den kører - ellers skrev Gemini rettelse nr. 2 i samme kørsel
const { kontrollerMarkdown } = await import('./src/lib/kontrollant.mjs');
for (const start of [false, true]) {
  ruting.kunGemini = start;
  // log kaster, så kontrollanten stopper ved første fejl i stedet for at vente på genforsøg
  await kontrollerMarkdown({ getGenerativeModel() { throw new Error('[403 Forbidden] falsk'); } }, 'ikke en artikel', () => { throw new Error('stop'); }).catch(() => {});
  t(`skribenten er den samme efter kontrollen (${start})`, ruting.kunGemini, start);
}
ruting.kunGemini = false;
t('robottens eget valg af emner bliver hos Gemini', robot.includes('ruting.kunGemini = true'), true);
t('faktaark til kandidater bliver hos Gemini', /--faktaark-only'\], \{[^}]*env: \{ \.\.\.process\.env, SKRIV_MODEL: '' \}/.test(robot), true);
const i = (s) => robot.indexOf(s);
t('prøvekaldet kommer efter fridag og fuld kø, før YouTube', i('await claudeKlar(') > i('const remainingToday') && i('await claudeKlar(') < i('Info: Udgivet i dag:'), true);

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests OK');
process.exit(fejl ? 1 : 0);
