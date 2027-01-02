// Home Tech Check: listen skal passe til svarene, og delteksten må aldrig røbe dem. Kør: node test-hjemmetjek.mjs
import fs from 'node:fs';
import * as H from './src/lib/hjemmetjek.mjs';
import { RUM } from './src/lib/hjemmetjek-billeder.mjs';
let fejl = 0, antal = 0;
const t = (navn, faktisk, ventet) => { antal++; if (JSON.stringify(faktisk) !== JSON.stringify(ventet)) { fejl++; console.log(`FEJL ${navn}: fik ${JSON.stringify(faktisk)}, ventede ${JSON.stringify(ventet)}`); } };
const er = (navn, ok) => t(navn, !!ok, true);
const ids = Object.keys(H.TING);
const alle = (v) => ids.reduce((h, id) => Object.keys(H.TING[id].spoerg).reduce((x, q) => H.svarPaa(x, id, q, v), h), H.nytHus());

t('hver ting har et rum', Object.keys(RUM).sort(), [...ids].sort());
for (const [id, x] of Object.entries(H.TING)) {
  const q = Object.values(x.spoerg);
  er(`${id}: 2-3 spørgsmål`, q.length >= 2 && q.length <= 3);
  er(`${id}: mindst én producentside på https`, x.maerker.length && x.maerker.every((m) => m.navn && /^https:\/\//.test(m.url)));
  er(`${id}: spørger om opdateringer først`, Object.keys(x.spoerg)[0] === 'opdatering');
  for (const [n, s] of Object.entries(x.spoerg)) for (const v of ['nej', 'ved']) {
    er(`${id}-${n}-${v}: tekst, kilde og gruppe`, s.q.endsWith('?') && s.hjaelp && s[v].t && s[v].h && H.KILDER[s[v].kilde] && H.NAAR[s[v].naar]);
    er(`${id}-${n}-${v}: ingen tankestreg eller undefined`, !/—|undefined/.test(s.q + s.hjaelp + s[v].t + s[v].h));
  }
}

const tomt = H.nytHus();
t('tomt hus', H.status(tomt), { tjekket: 0, ialt: 7, har: 0, opgaver: 0, foerst: 0 });
t('"ja" giver aldrig en opgave', H.opgaver(alle('ja')), []);
t('alt i orden', [H.status(alle('ja')).tjekket, H.overskrift(alle('ja'))[0]], [7, 'Your list is empty']);
const sp = ids.reduce((n, id) => n + Object.keys(H.TING[id].spoerg).length, 0);
t('"nej" og "ved ikke" giver altid en opgave', [H.opgaver(alle('nej')).length, H.opgaver(alle('ved')).length], [sp, sp]);
for (const v of ['nej', 'ved']) {
  const n = H.opgaver(alle(v)).map((x) => x.naar); t(`${v}: det vigtigste først`, n, [...n].sort());
  t(`${v}: hver opgave har sit eget id`, new Set(H.opgaver(alle(v)).map((x) => x.id)).size, sp);
}

let h = H.svarPaa(tomt, 'router', 'opdatering', 'ved');
t('halvt svar', [H.skilt(h, 'router'), H.faerdig(h, 'router')], [{ slags: 'delvis', tekst: '1 of 3' }, false]);
h = H.svarPaa(H.svarPaa(h, 'router', 'kode', 'nej'), 'router', 'fjern', 'ja');
t('router tjekket', [H.skilt(h, 'router').tekst, H.faerdig(h, 'router')], ['2 to do', true]);
t('kodeordet kommer før det, der skal undersøges', H.opgaver(h).map((x) => x.id), ['router-kode', 'router-opdatering']);
t('overskrift', H.overskrift(h), ['2 things to do', 'You looked at 1 thing in your home. Start with the one at the top.']);
t('skifter man svar, forsvinder opgaven', H.opgaver(H.svarPaa(h, 'router', 'kode', 'ja')).map((x) => x.id), ['router-opdatering']);
const v = H.harIkke(h, 'router');
t('har ikke: ingen opgaver, men rummet er tjekket', [H.opgaver(v), H.skilt(v, 'router').tekst, H.status(v).tjekket, H.status(v).har], [[], 'Not here', 1, 0]);
t('svarer man bagefter, har man den igen', H.skilt(H.svarPaa(v, 'router', 'kode', 'ja'), 'router').tekst, '1 of 3');
t('ukendt ting, spørgsmål og svar', [H.svarPaa(h, 'x', 'kode', 'ja'), H.svarPaa(h, 'tv', 'x', 'ja'), H.svarPaa(h, 'tv', 'apps', 'x'), H.harIkke(h, 'x')], [h, h, h, h]);
t('intet valgt', H.overskrift(ids.reduce(H.harIkke, tomt))[0], 'Nothing to check');
er('ingen hastesager', /None of them are urgent/.test(H.overskrift(H.svarPaa(tomt, 'tv', 'apps', 'nej'))[1]));
er('listen har alle opgaver', H.opgaver(alle('nej')).every((x) => H.listeTekst(alle('nej')).includes(`[ ] ${x.t}`)));
er('delteksten er fast og røber ingen svar', typeof H.DELTEKST === 'string' && !/\bI\b|\bmy\b|to do|password|old|missing|router|camera|phone/i.test(H.DELTEKST));

const side = fs.readFileSync('src/pages/home-tech-check.astro', 'utf8');
er('intet gemmes eller sendes', !/localStorage|sessionStorage|document\.cookie|fetch\(|sendBeacon/.test(side));
er('klik i listen tælles ikke med (linkene røber svarene)', /closest\('\.ht-liste'\)\) return/.test(fs.readFileSync('src/layouts/MainLayout.astro', 'utf8')));
er('siden siger, at vi ikke scanner hjemmet', /We do not scan your home/.test(side));
er('ingen score', !/\bscore\b|\bgrade\b/i.test(side.replace(/^---[\s\S]*?\n---/, '') + JSON.stringify(H.TING)));
console.log(fejl ? `${fejl} af ${antal} fejlede` : `OK: ${antal} tjek`); process.exit(fejl ? 1 : 0);
