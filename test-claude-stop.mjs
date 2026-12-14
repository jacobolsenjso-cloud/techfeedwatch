// node test-claude-stop.mjs - Claude skriver de nye artikler (14/12-2026). Ingen netværk, ingen udgifter.
// Vagten: løber Claude-kontoen tør, skal kørslen blive RØD (mail til Jacob), og Gemini må ikke koste noget imens.
import fs from 'node:fs';
import { claudeBlokeret, claudeKlar } from './src/lib/claude-skriv.mjs';
import { STOPFIL, meldClaudeStop } from './src/lib/model.mjs';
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
t('omskrivninger er uændret', fs.readdirSync('.github/workflows').filter((x) => x !== 'daily-update.yml' && /^ +SKRIV_MODEL:/m.test(fs.readFileSync('.github/workflows/' + x, 'utf8'))), []);
t('robottens eget valg af emner bliver hos Gemini', robot.includes('ruting.kunGemini = true'), true);
t('faktaark til kandidater bliver hos Gemini', /--faktaark-only'\], \{[^}]*env: \{ \.\.\.process\.env, SKRIV_MODEL: '' \}/.test(robot), true);
const i = (s) => robot.indexOf(s);
t('prøvekaldet kommer efter fridag og fuld kø, før YouTube', i('await claudeKlar(') > i('const remainingToday') && i('await claudeKlar(') < i('Info: Udgivet i dag:'), true);

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests OK');
process.exit(fejl ? 1 : 0);
