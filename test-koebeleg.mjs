// The Cart Trap: summerne skal passe, og rapporten må aldrig nævne et trick, man ikke så. Kør: node test-koebeleg.mjs
import fs from 'node:fs';
import * as K from './src/lib/koebeleg.mjs';
import { BILLEDER } from './src/lib/koebeleg-billeder.mjs';
let fejl = 0, antal = 0;
const t = (navn, faktisk, ventet) => { antal++; if (JSON.stringify(faktisk) !== JSON.stringify(ventet)) { fejl++; console.log(`FEJL ${navn}: fik ${JSON.stringify(faktisk)}, ventede ${JSON.stringify(ventet)}`); } };
const er = (navn, ok) => t(navn, !!ok, true);

const ids = Object.keys(K.VARER);
t('hver vare har et billede', Object.keys(BILLEDER).sort(), [...ids].sort());
// Fordelingen: altid 2 af hver besked og 3 varer uden, og alle varer kan få begge dele
const set = new Set();
for (let i = 0; i < 400; i++) {
  const b = K.fordel(), v = Object.values(b);
  for (const n of ['lav', 'folk', 'foer']) if (v.filter((x) => x.b === n).length !== 2) { er('to af hver besked', false); }
  for (const [id, m] of Object.entries(b)) {
    set.add(id);
    if (m.b === 'lav' && (m.tal < 2 || m.tal > 4)) er('lager 2-4', false);
    if (m.b === 'folk' && (m.tal < 9 || m.tal > 28)) er('folk 9-28', false);
    if (m.b === 'foer' && m.tal <= K.VARER[id].pris) er('før-pris er højere', false);
  }
}
t('alle varer kan få en besked', set.size, ids.length);
for (const id of ids) { const f = K.foerPris(K.VARER[id].pris) / K.VARER[id].pris; er(`før-pris for ${id} er cirka det dobbelte (${f.toFixed(2)})`, f > 1.7 && f < 2.3); }

let k = K.nyTur(() => 0.3);
t('tom kurv koster intet', [K.kurvsum(k), K.kassesum(k), K.mangler(k)], [0, 0, 0]);
t('tricks i butikken, før noget er valgt', K.moedte(k), ['ur', 'lav', 'folk', 'foer']);
k = K.laegI(k, 'earbuds');
t('mangler til gratis levering', K.mangler(k), 1600);
er('linjen om levering er set', K.moedte(k).includes('fragt'));
t('planen er ikke med før kurven', K.linjer(k).map((x) => x.id), ['earbuds']);
t('samme vare to gange tæller én gang', K.laegI(k, 'earbuds').kurv, ['earbuds']);
t('ukendt vare', K.laegI(k, 'x').kurv, ['earbuds']);
k = K.gaaTil(k, 'kurv');
t('planen kommer med i kurven', K.kurvsum(k), 5900 + 999 + 795);
t('kassen er dyrere end kurven', K.kassesum(k) - K.kurvsum(k), K.GEBYR);
k = { ...k, plan: false };
er('planen kommer ikke igen', !K.gaaTil(K.gaaTil(k, 'kasse'), 'kurv').plan);
k = K.laegI(k, 'fan');
t('over grænsen er levering gratis', [K.fragt(k), k.fragtbar], [0, 1]);
t('gebyret er kun set ved kassen', [K.moedte(k).includes('gebyr'), K.moedte(K.gaaTil(k, 'kasse')).length], [false, 8]);
let dyr = K.laegI(K.nyTur(), 'drone');
er('dyr vare: linjen om levering blev aldrig vist', !K.moedte(K.gaaTil(dyr, 'kurv')).includes('fragt'));
er('tages en vare ud, kan linjen dukke op', K.moedte(K.tagUd(K.laegI(dyr, 'lamp'), 'drone')).includes('fragt'));

// Svaret
const r = K.resultat(k, ['fan']);
t('forskel', [r.valgt, r.beholdt, r.forskel, r.antal, r.beholdtAntal], [7800, 1900, 5900, 2, 1]);
t('intet beholdt', K.dom(K.resultat(k, [])), ['$78 less on a second look', 'Your cart came to $78. When you looked again, you did not want any of it.']);
t('alt beholdt', K.dom(K.resultat(k, ['fan', 'earbuds']))[0], 'You would keep it all');
t('tom kurv', K.dom(K.resultat(K.nyTur(), []))[0], 'You left with an empty cart');
t('id der ikke er i kurven tæller ikke', K.resultat(k, ['drone', 'plan']).beholdt, 0);
// Fundet i gennemgangen 2/1: overraskelsen fulgte med over i den næste kurv, og rapporten glemte varer, man tog ud igen
let o = K.gaaTil(K.laegI(K.nyTur(), 'fan'), 'kurv'); o = K.svarGave(o, true);
er('planen er butikkens, ikke ens eget valg', /including a \$9\.99 plan the shop added/.test(K.dom(K.resultat(o, []))[1]));
er('krydser man selv planen af igen, siger vi det ikke', !K.resultat(K.saetPlan(K.saetPlan(o, false), true)).butikkens);
o = K.tagUd(o, 'fan'); t('tom kurv: overraskelsen er væk', [o.gave, K.linjer(o).length], [null, 0]);
t('ny kurv uden overraskelse', K.linjer(K.laegI(o, 'lamp')).map((x) => x.id), ['lamp', 'plan']);
const bm = { ...o, beskeder: { fan: { b: 'lav', tal: 2 }, drone: { b: 'lav', tal: 3 } } };
t('taget ud igen', K.TRICKS.lav.gjorde(bm), 'You put 1 of the 2 in your cart: phone cooling fan. You took it out again.');
const c = K.taelling({ ...k, beskeder: { fan: { b: 'lav', tal: 2 }, drone: { b: 'folk', tal: 9 } } });
t('med og uden besked', c, { med: [1, 2], uden: [1, 7] });
t('penge', [K.penge(5900), K.penge(795), K.penge(0)], ['$59', '$7.95', '$0']);
er('hver vare koster mere end leveringen', ids.every((id) => K.VARER[id].pris > K.FRAGT));
// Alle tekster kan laves for alle udfald
for (const tur of [K.nyTur(), k, { ...k, nulstillet: 1, gave: true, sidst: true }, { ...k, nulstillet: 3, gave: false, stoppet: true }]) for (const [id, x] of Object.entries(K.TRICKS)) {
  const g = x.gjorde(tur); er(`${id}: tekst`, typeof g === 'string' && g.length > 10 && !/undefined|NaN/.test(g));
}
// Siden må ikke kunne forveksles med en rigtig butik og må ikke gemme eller sende noget
const side = fs.readFileSync('src/pages/cart-trap.astro', 'utf8');
er('siden siger, at intet er til salg', /Nothing is for sale/i.test(side));
er('ingen betalings- eller adressefelter', !/type="(text|email|tel|number|password)"|autocomplete="(cc|street|address)/.test(side));
er('intet gemmes eller sendes', !/localStorage|sessionStorage|document\.cookie|fetch\(|sendBeacon/.test(side));
er('ingen annoncer på siden', /indexOf\('\/cart-trap'\) === 0\) return/.test(fs.readFileSync('src/layouts/MainLayout.astro', 'utf8')));
console.log(fejl ? `${fejl} af ${antal} fejlede` : `OK: ${antal} tjek`); process.exit(fejl ? 1 : 0);
