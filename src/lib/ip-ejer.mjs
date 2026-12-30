// Hvem ejer adressen? (30/12-2026, til /tools/attack-tracer). Browseren spørger rdap.org, som sender videre til det
// offentlige register for den del af verden (ARIN, RIPE, APNIC, LACNIC eller AFRINIC). Ingen nøgle og ingen server hos os.
// Opslaget sker kun, når man trykker, for adressen sendes ud af browseren.
// Svaret er skrevet af fremmede. Vis det kun som ren tekst.
import { laesIp } from './robot-tjek.mjs';

const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const tekst = (v, maks = 120) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, maks) : '');

export function laesRdap(j) {
  const alle = [];
  const gaa = (l, dybde) => {
    if (!Array.isArray(l) || dybde > 4) return;
    for (const e of l.slice(0, 50)) {
      const kort = Array.isArray(e?.vcardArray?.[1]) ? e.vcardArray[1].filter(Array.isArray) : [];
      const find = (n) => kort.filter((r) => r[0] === n).map((r) => tekst(r[3])).filter(Boolean);
      alle.push({ roller: Array.isArray(e?.roles) ? e.roles : [], id: tekst(e?.handle), navn: find('fn')[0] || find('org')[0] || '', slags: find('kind')[0] || '', email: find('email').filter((x) => EMAIL.test(x)) });
      gaa(e?.entities, dybde + 1);
    }
  };
  gaa(j?.entities, 0);
  // Et navn på et menneske vises ikke. Så bruges netværkets navn. "-MNT" er en teknisk post hos RIPE.
  const ejer = alle.find((e) => e.roller.includes('registrant') && e.navn && e.slags !== 'individual' && !/-MNT$/i.test(e.id) && !/-MNT$/i.test(e.navn));
  const netnavn = tekst(j?.name);
  const fra = tekst(j?.startAddress, 45).split('/')[0], til = tekst(j?.endAddress, 45).split('/')[0];
  return {
    ejer: ejer?.navn || netnavn,
    netnavn,
    land: /^[A-Z]{2}$/i.test(j?.country || '') ? j.country.toUpperCase() : '',
    net: fra && til ? `${fra} - ${til}` : '',
    abuse: alle.filter((e) => e.roller.includes('abuse')).flatMap((e) => e.email)[0] || '',
  };
}

// Kaster en fejl med .art: 'ukendt' (ikke i registret) eller 'fejl'.
// rdap.org tager kun få opslag ad gangen (30/12-2026: 429 med "Retry-After: 10"). Det svar mangler CORS, så i browseren ligner det
// en netværksfejl. Derfor ventes der én gang, og så prøves igen. venter() kaldes, når ventetiden begynder.
export async function slaaEjerOp(ip, { hent = fetch, venter = () => {}, pause = 10500 } = {}) {
  const v = laesIp(ip);
  const fejl = (art) => Object.assign(new Error(art), { art });
  if (!v) throw fejl('ukendt');
  const spoerg = async () => { try { const s = await hent(`https://rdap.org/ip/${v.tekst}`, { headers: { Accept: 'application/rdap+json' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }); return s.status === 429 ? null : s; } catch { return null; } };
  let svar = await spoerg();
  if (!svar) { venter(); await new Promise((r) => setTimeout(r, pause)); svar = await spoerg(); }
  if (!svar) throw fejl('fejl');
  if (svar.status === 404 || svar.status === 400) throw fejl('ukendt');
  if (!svar.ok) throw fejl('fejl');
  let j;
  try { j = await svar.json(); } catch { throw fejl('fejl'); }
  return laesRdap(j);
}

// En saglig klage til netværkets ejer. a = adressen fra lavAngrebsSamler. ejer = svaret ovenfor eller null.
// Serverens svar er ikke med: en fremmed skal ikke vide, at en følsom fil svarede.
// Linjerne kommer fra loggen og kan være skrevet af angriberen. Linjeskift og styretegn fjernes, så en linje forbliver én linje.
export function lavKlage(a, ejer, visTid) {
  const tid = (t) => tekst(visTid(t), 40);
  const linjer = a.bevis.map((b) => `${tid(b.tid) || 'no time'} | ${tekst(b.metode, 10)} ${tekst(b.sti, 200)}`);
  return [
    `To: ${ejer?.abuse || '[abuse address of the network owner]'}`,
    `Subject: Unwanted requests from ${a.ip}`,
    '',
    'Hello,',
    '',
    `My web server received unwanted requests from ${a.ip}${ejer?.net ? `, which is in your network ${ejer.net}` : ''}.`,
    'The server may be rented, or it may have been hacked without the owner knowing. Please look into it.',
    '',
    `Requests that match known attack patterns: ${a.forsoeg.toLocaleString('en-US')}`,
    ...(a.foerst ? [`First and last visit in my log: ${tid(a.foerst)} to ${tid(a.sidst)}`] : []),
    'My website: [your website]',
    'Time zone of my log: [your time zone, if the times below do not show it]',
    '',
    linjer.length < a.forsoeg ? `Some of the lines from my log (${linjer.length} of ${a.forsoeg.toLocaleString('en-US')}):` : 'Lines from my log:',
    ...linjer,
    '',
    'Kind regards,',
    '[your name]',
  ].join('\n');
}
