// Pretend Shop (/tools/pretend-shop/, Jacobs ja 2/1-2027): en butik, hvor intet kan købes. Bagefter ser man salgstricksene.
// Ren logik uden DOM: varer, tricks, kurv og svar. Test: test-koebeleg.mjs. Billederne ligger i koebeleg-billeder.mjs.
// Regler: ingen rigtige varemærker, ingen betalings- eller adressefelter, intet gemmes eller sendes.
// Vi ved ikke, HVORFOR nogen valgte en vare. Teksterne må kun sige, hvad der stod på skærmen, og hvad man gjorde.

// Priser i cent, så summerne altid passer.
export const VARER = {
  earbuds: { navn: 'Wireless earbuds', tekst: 'Small, light, in a charging case', pris: 5900 },
  robot: { navn: 'Desk robot', tekst: 'Waves when you sit down', pris: 7900 },
  keyboard: { navn: 'Glow keyboard', tekst: 'Clicky keys, soft light', pris: 8900 },
  projector: { navn: 'Pocket projector', tekst: 'Film night on any wall', pris: 11900 },
  lamp: { navn: 'Mood lamp', tekst: 'Sixteen colors, one button', pris: 2900 },
  fan: { navn: 'Phone cooling fan', tekst: 'Clips on the back', pris: 1900 },
  bottle: { navn: 'Smart water bottle', tekst: 'Blinks when you forget to drink', pris: 3900 },
  drone: { navn: 'Mini drone', tekst: 'Fits in your hand', pris: 9900 },
  tracker: { navn: 'Key finder', tekst: 'Beeps when your keys hide', pris: 1400 },
};
export const FRI_FRAGT = 7500, FRAGT = 795, GEBYR = 490;
export const EKSTRA = {
  plan: { navn: '2-year protection plan', pris: 999 },
  gave: { navn: 'Surprise gadget', pris: 1299 },
};

// Seks varer får hver én besked, og tre får ingen. Fordelingen er tilfældig, så varen selv ikke afgør svaret.
export const BESKEDER = ['lav', 'lav', 'folk', 'folk', 'foer', 'foer'];
export function fordel(tilfaeldig = Math.random) {
  const ids = Object.keys(VARER);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(tilfaeldig() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return Object.fromEntries(BESKEDER.map((b, i) => {
    const id = ids[i];
    const tal = b === 'lav' ? 2 + Math.floor(tilfaeldig() * 3) : b === 'folk' ? 9 + Math.floor(tilfaeldig() * 20) : foerPris(VARER[id].pris);
    return [id, { b, tal }];
  }));
}
// Den opfundne "før-pris": cirka det dobbelte, og altid et helt dollarbeløb, der ender på 9
export const foerPris = (pris) => Math.ceil((pris * 1.9) / 1000) * 1000 - 100;

export const penge = (cent) => `$${(cent / 100).toFixed(cent % 100 ? 2 : 0)}`;
const flertal = (n, en, flere = `${en}s`) => `${n} ${n === 1 ? en : flere}`;

export function beskedTekst(m) {
  if (!m) return '';
  if (m.b === 'lav') return `Only ${m.tal} left!`;
  if (m.b === 'folk') return `${m.tal} people are looking at this`;
  return `Was ${penge(m.tal)}`;
}

export const nyTur = (tilfaeldig) => ({ beskeder: fordel(tilfaeldig), kurv: [], lagt: [], plan: false, planSelv: false, gave: null, gaveSagt: null, naaet: 'butik', setFragt: false, fragtbar: 0, nulstillet: 0, stoppet: false, sidst: false });
const TRIN = { butik: 0, kurv: 1, kasse: 2 };
// Planen krydses af, første gang man åbner kurven - ikke før, for så ville rapporten nævne noget, man aldrig så.
export function gaaTil(t, trin) {
  if (TRIN[trin] <= TRIN[t.naaet]) return t;
  return { ...t, naaet: trin, plan: t.naaet === 'butik' ? true : t.plan };
}

export const varesum = (t) => t.kurv.reduce((s, id) => s + VARER[id].pris, 0);
export const ekstrasum = (t) => (t.plan ? EKSTRA.plan.pris : 0) + (t.gave ? EKSTRA.gave.pris : 0);
export const fragt = (t) => (!t.kurv.length || varesum(t) >= FRI_FRAGT ? 0 : FRAGT);
export const mangler = (t) => (t.kurv.length ? Math.max(0, FRI_FRAGT - varesum(t)) : 0);
// Gebyret vises først ved kassen. Kurven viser derfor en lavere sum end kassen - det er tricket.
export const kurvsum = (t) => (t.kurv.length ? varesum(t) + ekstrasum(t) + fragt(t) : 0);
export const kassesum = (t) => (t.kurv.length ? kurvsum(t) + GEBYR : 0);

export function laegI(t, id) {
  if (!VARER[id] || t.kurv.includes(id)) return t;
  // Talte varen med, mens linjen "N til gratis levering" stod på skærmen?
  const ny = { ...t, fragtbar: t.fragtbar + (mangler(t) > 0 ? 1 : 0), kurv: [...t.kurv, id], lagt: [...new Set([...t.lagt, id])] };
  return { ...ny, setFragt: t.setFragt || mangler(ny) > 0 };
}
export function tagUd(t, id) {
  const ny = { ...t, kurv: t.kurv.filter((x) => x !== id) };
  // Tom kurv: tilbuddet om overraskelsen starter forfra, så den ikke følger med over i den næste kurv
  return { ...ny, gave: ny.kurv.length ? t.gave : null, setFragt: t.setFragt || mangler(ny) > 0 };
}
export const svarGave = (t, ja) => ({ ...t, gave: ja, gaveSagt: t.gaveSagt === 'ja' || ja ? 'ja' : 'nej' });
export const saetPlan = (t, ja) => ({ ...t, plan: ja, planSelv: t.planSelv || ja });

// Det, man kiggede på igen: varerne og de tilvalg, der kom med.
export const linjer = (t) => [
  ...t.kurv.map((id) => ({ id, navn: VARER[id].navn, pris: VARER[id].pris })),
  ...(t.kurv.length && t.plan ? [{ id: 'plan', ...EKSTRA.plan }] : []),
  ...(t.kurv.length && t.gave ? [{ id: 'gave', ...EKSTRA.gave }] : []),
];

// Hvor mange af varerne med en besked kom på noget tidspunkt i kurven - og hvor mange uden?
export function taelling(t) {
  const med = Object.keys(t.beskeder), uden = Object.keys(VARER).filter((id) => !med.includes(id));
  const i = (l) => l.filter((id) => t.lagt.includes(id)).length;
  return { med: [i(med), med.length], uden: [i(uden), uden.length] };
}

// behold: id'er fra linjer(), man stadig ville have ved det andet kig
export function resultat(t, behold = []) {
  const l = linjer(t), valgt = l.reduce((s, x) => s + x.pris, 0);
  const beholdt = l.filter((x) => behold.includes(x.id)).reduce((s, x) => s + x.pris, 0);
  return { antal: l.length, beholdtAntal: l.filter((x) => behold.includes(x.id)).length, valgt, beholdt, forskel: valgt - beholdt, kasse: kassesum(t), butikkens: l.some((x) => x.id === 'plan') && !t.planSelv };
}

// Planen har butikken lagt i. Derfor står der aldrig "you chose" om summen.
export function dom(r) {
  const kurv = `Your basket came to ${penge(r.valgt)}${r.butikkens ? `, including a ${penge(EKSTRA.plan.pris)} plan the shop added for you` : ''}.`;
  if (!r.antal) return ['You left with an empty basket', 'There was nothing left to pay for.'];
  if (!r.forskel) return ['You would keep it all', `${kurv} You still want every line after a second look.`];
  if (!r.beholdt) return [`${penge(r.forskel)} less on a second look`, `${kurv} When you looked again, you did not want any of it.`];
  return [`${penge(r.forskel)} less on a second look`, `${kurv} When you looked again, you would keep ${penge(r.beholdt)} of it.`];
}

const RAEKKE = (t, b) => Object.entries(t.beskeder).filter(([, m]) => m.b === b).map(([id]) => id);
const iKurv = (t, b) => {
  const alle = RAEKKE(t, b), ja = alle.filter((id) => t.lagt.includes(id)), ud = ja.filter((id) => !t.kurv.includes(id)).length;
  return ja.length ? `You put ${ja.length} of the ${alle.length} in your basket: ${ja.map((id) => VARER[id].navn.toLowerCase()).join(' and ')}.${ud ? ` You took ${ud === ja.length ? (ud === 1 ? 'it' : 'both') : 'one'} out again.` : ''}` : `You put neither of the ${alle.length} in your basket.`;
};

// Otte tricks. gjorde(t) = hvad man gjorde; sandt = hvad der var rigtigt i vores butik. Rækkefølgen er den, man møder dem i.
// naaede: 'butik' | 'kurv' | 'kasse' - hvor langt man skal være kommet for at have set tricket.
export const TRICKS = {
  ur: {
    navn: 'The countdown', ikon: '⏳', naaede: 'butik', stod: '"Today\'s prices end in 2:00"',
    gjorde: (t) => (t.stoppet ? 'You stopped the clock.' : t.nulstillet ? `The clock reached zero ${flertal(t.nulstillet, 'time')} while you were here. No price changed.` : 'You finished before the clock reached zero.'),
    sandt: 'The clock was connected to nothing. At zero it simply started again.',
  },
  lav: {
    navn: 'Almost sold out', ikon: '📦', naaede: 'butik', stod: '"Only 3 left!"', gjorde: (t) => iKurv(t, 'lav'),
    sandt: 'We made the number up. There is no stock, because there are no products.',
  },
  folk: {
    navn: 'Everyone is looking', ikon: '👀', naaede: 'butik', stod: '"14 people are looking at this"', gjorde: (t) => iKurv(t, 'folk'),
    sandt: 'Nobody was looking. Your browser picked a random number.',
  },
  foer: {
    navn: 'The old price', ikon: '🏷️', naaede: 'butik', stod: 'A high price with a line through it', gjorde: (t) => iKurv(t, 'foer'),
    sandt: 'The gadget never cost more. We doubled the price, roughly, and crossed it out.',
  },
  fragt: {
    navn: 'Almost free delivery', ikon: '🚚', naaede: 'butik', stod: `"Only $16 more for free delivery"`,
    gjorde: (t) => (t.fragtbar ? `You added ${flertal(t.fragtbar, 'thing')} while that line was on the screen.` : 'You added nothing while that line was on the screen.'),
    sandt: `Delivery cost ${penge(FRAGT)}. Any gadget you add to avoid it costs more than that.`,
  },
  plan: {
    navn: 'The box that was already ticked', ikon: '☑️', naaede: 'kurv', stod: `A ${penge(EKSTRA.plan.pris)} protection plan, ticked for you`,
    gjorde: (t) => (!t.plan ? 'You found it and removed it.' : t.kurv.length ? 'The plan was still ticked at the end.' : 'You emptied the basket, so the plan went away too.'),
    sandt: 'You never asked for it. We put it in and hoped you would not look.',
  },
  skam: {
    navn: 'The button that makes you feel bad', ikon: '😔', naaede: 'kurv', stod: '"No thanks, I don\'t like nice surprises"',
    gjorde: (t) => (t.gaveSagt === 'ja' ? (t.gave ? 'You said yes to the surprise.' : 'You said yes to the surprise, but it was not in your basket at the end.') : t.gaveSagt ? 'You pressed the grumpy button and said no.' : 'You did not answer the offer.'),
    sandt: 'It was a plain no. The words were chosen to make no feel rude.',
  },
  gebyr: {
    navn: 'The fee at the end', ikon: '🧾', naaede: 'kasse', stod: `A ${penge(GEBYR)} service fee on the very last page`,
    gjorde: (t) => (t.sidst ? 'You placed the order with the fee on it.' : 'You saw the fee and did not place the order.'),
    sandt: 'We knew about the fee from the start. We told you when you were almost done.',
  },
};
// Et trick, man aldrig så, skal ikke stå i rapporten.
export const moedte = (t) => Object.keys(TRICKS).filter((id) => TRIN[TRICKS[id].naaede] <= TRIN[t.naaet] && (id !== 'fragt' || t.setFragt));

export const delTekst = (r) => (r.antal
  ? `A pretend shop got ${penge(r.valgt)} into my basket. On a second look, I wanted ${r.beholdt ? penge(r.beholdt) : 'none'} of it. Try it: https://techfeedwatch.com/tools/pretend-shop/`
  : 'I walked out of a pretend shop full of sales tricks with an empty basket. Try it: https://techfeedwatch.com/tools/pretend-shop/');
