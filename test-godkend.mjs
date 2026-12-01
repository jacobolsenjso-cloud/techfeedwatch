// Selvtest af den nye godkend-side (30/11-2026, Jacobs "Ja, kod det"). Intet net, ingen Gemini.
import fs from 'node:fs';
import * as laas from './src/lib/godkendlaas.mjs';
const { laasGrunde, jegSaetninger, retNote, gaarLive, VENT_TIMER } = laas;
import { aktuelle } from './kladder.mjs';
import { oversaet } from './src/lib/oversaet.mjs';
import { resterendeAdvarsler } from './src/lib/kladder.mjs';
let ok = 0, fejl = 0;
const tjek = (n, b, d = '') => { if (b) ok++; else { fejl++; console.log(`FEJL ${n} ${d}`); } };

// 1. Låsen
const v = { advarsler: ['Fejl et', 'Fejl to'], jeg: ['I remember watching a robot.'] };
tjek('kendte fejl låser', laasGrunde(v, { passer: 'ja' }).length === 2);
tjek('"Det er ikke en fejl" låser op for netop den', laasGrunde(v, { passer: 'ja', ikkeFejl: ['Fejl et'] }).join() === 'Fejl to');
tjek('alle håndteret: åben', laasGrunde(v, { passer: 'ja', ikkeFejl: ['Fejl et', 'Fejl to'] }).length === 0);
tjek('jeg-sætning uden svar låser', laasGrunde({ advarsler: [], jeg: ['I saw it.'] }, {}).length === 1);
tjek('jeg-sætning med nej låser (skal slettes først)', laasGrunde({ advarsler: [], jeg: ['I saw it.'] }, { passer: 'nej' }).length === 1);
tjek('ingen fejl, ingen jeg: åben', laasGrunde({ advarsler: [], jeg: [] }, {}).length === 0);
tjek('gammel kladde uden felter: åben', laasGrunde({}, {}).length === 0);
tjek('fremmede ikkeFejl-tekster og skrald tåles', laasGrunde(v, { passer: 'ja', ikkeFejl: 'x' }).length === 2 && laasGrunde(null, null).length === 0);

// 2. Jeg-sætninger
tjek('jeg-sætninger findes', jegSaetninger('Robots work. I remember watching a robot. In my experience, it fails. We at IBM say so.').length === 2, JSON.stringify(jegSaetninger('Robots work. I remember watching a robot. In my experience, it fails. We at IBM say so.')));
tjek('"I" i citat, romertal og forkortelser tæller ikke', jegSaetninger('Phase I ended. The Type I error is common. He said “I like it” today. "I think so," she said. I/O ports matter.').length === 0, JSON.stringify(jegSaetninger('Phase I ended. The Type I error is common. He said “I like it” today. "I think so," she said. I/O ports matter.')));
tjek('overskrifter, tabeller og kilder tæller ikke', jegSaetninger('## Why I care\n\n| I am | x |\n\nText.\n\n## Sources\n\n- I made it').length === 0);

// 3. Noten, robotten får
const n = retNote(v, { passer: 'nej', ikkeFejl: ['Fejl et'] });
tjek('noten har kun de rigtige fejl og jeg-sætningen', n.includes('Fejl to') && !n.includes('Fejl et\n') && n.includes('I remember watching a robot.') && /Ret intet andet/.test(n), n);
tjek('egen erfaring kommer med', retNote({ advarsler: [], jeg: [] }, { erfaring: 'Jeg har spillet Beat Saber.' }).includes('Jeg har spillet Beat Saber.'));
tjek('intet at rette: tom note', retNote({ advarsler: [], jeg: ['I saw.'] }, { passer: 'ja' }) === '');
tjek('noten holder loftet på 2000 tegn', retNote({ advarsler: Array(30).fill(0).map((_, i) => `Fejl ${i} ${'x'.repeat(150)}`) }, {}).length <= 2000);

tjek('kildetitler sendes ikke til robotten (koden retter dem)', !/Kildetitel/.test(retNote({ advarsler: ['Kildetitel på et andet sprog: "x"', 'Talesprog: 20k'] }, {})) && /Talesprog/.test(retNote({ advarsler: ['Kildetitel på et andet sprog: "x"', 'Talesprog: 20k'] }, {})));
// 4. 24 timer
const k = [{ id: 'a'.repeat(16), version: 1 }];
const b = (handling, t) => [{ id: 'a'.repeat(16), version: 1, handling, tid: t }];
const nu = Date.parse('2026-12-02T12:00:00Z');
tjek('fristen er 24 timer', VENT_TIMER === 24);
tjek('godkendt for 23 timer siden: ikke endnu', aktuelle(b('godkend', '2026-12-01T13:00:00Z'), k, nu).length === 0);
tjek('godkendt for 25 timer siden: nu', aktuelle(b('godkend', '2026-12-01T11:00:00Z'), k, nu).length === 1);
tjek('omskriv og afvis venter ikke', aktuelle(b('omskriv', '2026-12-02T11:59:00Z'), k, nu).length === 1 && aktuelle(b('afvis', '2026-12-02T11:59:00Z'), k, nu).length === 1);
tjek('ugyldig tid på en godkendelse udføres ikke', aktuelle(b('godkend', 'x'), k, nu).length === 0);
tjek('gaarLive = tid + 24 timer', gaarLive('2026-12-01T13:00:00Z') === '2026-12-02T13:00:00.000Z');

// 4b. En rettelse, der mislykkedes, skal tilbage til Jacob (1/12-2026: siden sagde "Robotten retter den", men robotten ventede på ham)
const gb = laas.gaeldendeBeslutning || (() => undefined);
const kf = { id: 'd'.repeat(16), version: 2, fejl: 'x', fejltid: '2026-12-01T10:40:00.000Z' };
const bf = (handling, tid, version = 2) => ({ id: kf.id, version, handling, tid });
const foerFejl = '2026-12-01T09:56:29.711Z', efterFejl = '2026-12-01T19:00:00.000Z';
tjek('mislykket rettelse: artiklen vises igen', gb(kf, bf('omskriv', foerFejl)) === null);
tjek('nyt tryk efter fejlen: robotten er i gang', gb(kf, bf('omskriv', efterFejl))?.tid === efterFejl);
tjek('rettelse uden fejl: robotten er i gang', gb({ ...kf, fejltid: undefined }, bf('omskriv', foerFejl))?.handling === 'omskriv');
tjek('godkend og drop påvirkes ikke af en gammel fejl', gb(kf, bf('godkend', foerFejl))?.handling === 'godkend' && gb(kf, bf('afvis', foerFejl))?.handling === 'afvis');
tjek('beslutning om en anden version eller ingen beslutning gælder ikke', gb(kf, bf('godkend', efterFejl, 1)) === null && gb(kf, undefined) === null);
for (const t of [foerFejl, kf.fejltid, efterFejl]) tjek(`siden og robotten er enige (${t})`, !!gb(kf, bf('omskriv', t)) === (aktuelle([bf('omskriv', t)], [kf]).length === 1));
tjek('siden bruger reglen', /gaeldendeBeslutning\(k, beslutninger\[k\.id\]\)/.test(fs.readFileSync('src/pages/godkend.astro', 'utf8')));

// 5. Dansk oversættelse
const md = '---\ntitle: "T"\nsummary: "S"\nmetaDescription: "M"\nfaqs:\n  - question: "Q?"\n    answer: "A."\nkeyFacts:\n  - text: "F"\n    source: "X"\n    url: "https://x.com"\n---\n\nBody text.\n\n## Sources\n\n- [X](https://x.com)\n';
let prompt = '';
const da = await oversaet(md, async (p) => { prompt = p; return { title: 'Titel', meta: 'Besk', summary: 'Res', faqs: [{ question: 'Sp?', answer: 'Sv.' }], facts: ['Fakta'], body: 'Brødtekst.' }; });
tjek('oversættelsen har alle felter', da.title === 'Titel' && da.faqs[0].answer === 'Sv.' && da.facts[0] === 'Fakta' && da.body === 'Brødtekst.');
tjek('kilder sendes ikke til oversættelse', !prompt.includes('## Sources') && prompt.includes('Body text.'));
tjek('fejler oversættelsen: null, ikke en fejl', await oversaet(md, async () => { throw new Error('x'); }) === null);
tjek('tomt svar: null', await oversaet(md, async () => ({ title: 'x' })) === null);

// 6. Advarsler efter "Ret fejlene"
tjek('en advarsel, noten tog med, forsvinder - andre bliver', resterendeAdvarsler(['Aaa fejl', 'Bbb fejl'], 'Ret disse fejl:\n- Aaa fejl').join() === 'Bbb fejl');

// 7. Tempo: højst 4 om ugen
const ay = fs.readFileSync('auto-youtube.mjs', 'utf8'), wf = fs.readFileSync('.github/workflows/omskriv-gamle.yml', 'utf8');
const fri = JSON.parse(ay.match(/const FRIDAGE_UTC = (\[[^\]]*\])/)[1]);
tjek('nye artikler kun mandag og fredag', [0, 1, 2, 3, 4, 5, 6].filter((d) => !fri.includes(d)).join() === '1,5', fri.join());
tjek('højst 1 ny pr. dag', /function dagensLoft[\s\S]{0,200}return 1;\s*\}/.test(ay));
tjek('omskrivning kun onsdag, højst 2', /"\$D" = 3 \]; then/.test(wf) && !/"\$D" = 1/.test(wf) && !/"\$D" = 5/.test(wf) && /antal \|\| '2'/.test(wf));
// 8. Serveren bruger låsen (en gammel fane må ikke kunne godkende en kladde med fejl)
const api = fs.readFileSync('functions/api/godkend.js', 'utf8');
tjek('serveren tjekker låsen ved godkend', /laasGrunde\(/.test(api) && /409/.test(api));
// 8b. Serveren i virkeligheden: ægte underskrevet billet, falsk KV og en krypteret kladde
process.env.KLADDE_NOEGLE ||= Buffer.alloc(32, 7).toString('base64');
const { krypterJson } = await import('./src/lib/kryptering.mjs');
const { onRequest } = await import('./functions/api/godkend.js');
const W = (await import('node:crypto')).webcrypto;
const par = await W.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await W.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' };
globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
const u = (x) => Buffer.from(x).toString('base64url');
const h = u(JSON.stringify({ alg: 'RS256', kid: 'k1' })), pl = u(JSON.stringify({ iss: 'https://test.cloudflareaccess.com', aud: ['aud'], email: 'a@example.com', exp: Math.floor(Date.now() / 1000) + 600 }));
const billet = `${h}.${pl}.${u(Buffer.from(await W.subtle.sign('RSASSA-PKCS1-v1_5', par.privateKey, Buffer.from(`${h}.${pl}`))))}`;
const id = 'c'.repeat(16), kv = new Map();
const fil = await krypterJson({ id, slug: 's', version: 2, oprettet: 'x', visning: { advarsler: ['Fejl et'], jeg: [] } }, process.env.KLADDE_NOEGLE);
const env = { KLADDE_NOEGLE: process.env.KLADDE_NOEGLE, ACCESS_TEAM: 'test', ACCESS_AUD: 'aud', GODKEND_EMAIL: 'a@example.com', GODKEND: { put: async (n, x) => kv.set(n, x), delete: async (n) => kv.delete(n), get: async () => null, list: async () => ({ keys: [], list_complete: true }) }, ASSETS: { fetch: async (r) => (String(r.url).endsWith('liste.json') ? new Response(JSON.stringify([{ id }])) : new Response(fil)) } };
const post = (b) => onRequest({ request: new Request('https://techfeedwatch.com/api/godkend', { method: 'POST', headers: { 'cf-access-jwt-assertion': billet }, body: JSON.stringify({ id, version: 2, ...b }) }), env });
const r1 = await post({ handling: 'godkend' });
tjek('server: kendt fejl giver 409, intet gemmes', r1.status === 409 && kv.size === 0, String(r1.status));
tjek('server: forkert version giver 409', (await post({ handling: 'godkend', version: 1, svar: { ikkeFejl: ['Fejl et'] } })).status === 409 && kv.size === 0);
const r2 = await post({ handling: 'godkend', svar: { ikkeFejl: ['Fejl et'], erfaring: 'hemmelig' } });
tjek('server: afklaret fejl kan godkendes, og svarene gemmes ikke', r2.status === 200 && kv.size === 1 && !JSON.stringify([...kv]).includes('hemmelig'), String(r2.status));
await post({ handling: 'fortryd' });
tjek('server: fortryd virker', kv.size === 0);
tjek('server: omskriv er ikke låst', (await post({ handling: 'omskriv', note: 'Ret det her' })).status === 200);
console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
