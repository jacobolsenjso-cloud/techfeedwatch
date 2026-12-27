// Pålidelig starter for techfeedwatch (15/10-2026).
//
// Hvorfor: GitHubs egen tidsplan dropper de fleste kørsler (målt 14.-15/10: robotten
// startede 4 af ca. 24 gange, omskrivningen 0 af 1, morgenrapporten 0 af 3). Cloudflares
// tidsplan er pålidelig. Denne Worker gør kun én ting: på faste tidspunkter beder den
// GitHub om at starte et workflow (samme som at trykke "Run workflow").
//
// Én tidsplan i wrangler.toml ("17,37 * * * *", UTC) dækker alle tre opgaver, fordi
// Cloudflares gratis plan kun giver 5 tidsplaner for hele kontoen (delt med techmediaarch).
//
// Nøglen (GITHUB_TOKEN) er en GitHub-nøgle med KUN "Actions: Read and write" på
// repoet techfeedwatch. Den sættes af Jacob med "wrangler secret put GITHUB_TOKEN" og
// står aldrig i koden eller i git.

const REPO = 'jacobolsenjso-cloud/techfeedwatch';

// Hvilke workflows der startes hvornår. Tider i UTC (dansk sommertid = UTC+2,
// vintertid fra 25/10 = UTC+1, så omskrivning og rapport rykker en time tidligere i dansk tid).
export function opgaverTil(tid) {
  const t = tid.getUTCHours(), m = tid.getUTCMinutes();
  const ud = [];
  if (m === 17) ud.push('daily-update.yml');                 // robotten, hver time
  if (m === 37) ud.push('kladder.yml');                      // Jacobs Godkend/Omskriv/Afvis udføres, hver time (19/11-2026)
  if (m === 37 && t === 6) ud.push('omskriv-gamle.yml');     // gamle artikler (antal: se omskriv-gamle.yml), 07:37 dansk vintertid
  if (m === 37 && t === 7) ud.push('daglig-rapport.yml');    // morgenrapporten, 09:37 dansk sommertid
  if (m === 37 && t === 5) ud.push('hent-robotlister.yml');  // AI-firmaernes robotlister til AI Bot Radar, 06:37 dansk vintertid (27/12-2026)
  if (m === 37 && t === 3 && tid.getUTCDate() === 1) ud.push('hent-kurser.yml'); // kryptokurser til DCA, den 1. i måneden (17/10)
  return ud;
}

// Push-beskeder: amerikansk aften (Jacob 13/11-2026; før 16:37 UTC = midt på dagen i New York, og læserne er i USA).
// Første forsøg 23:17 UTC (18:17 i New York om vinteren, 19:17 om sommeren); 23:37, 00:17 og 00:37 fortsætter kun,
// hvis udsendelsen ikke blev færdig (fx mange læsere) - er den færdig, svarer tfw-push straks "allerede".
// Jacob valgte A: højst 1 besked om dagen pr. læser; "dagen" regnes i østkystdato i tfw-push (usDag), fordi
// udsendelsen krydser UTC-midnat.
export const erPushTid = (tid) => [17, 37].includes(tid.getUTCMinutes()) && [23, 0].includes(tid.getUTCHours());

// tfw-push sender højst 40 beskeder pr. kald (gratis plans grænse). Flere portioner efter hinanden,
// til alle har fået deres - tilstanden gemmes i tfw-push, så ingen får to samme dag.
async function sendPush(env) {
  if (!env.PUSH) { console.log('FEJL: PUSH-binding mangler'); return; }
  // Tilstanden sendes med fra portion til portion (aldrig læst forældet fra lageret midt i en udsendelse).
  let st = null;
  for (let i = 0; i < 10; i++) {
    st = await env.PUSH.sendPortion(st);
    const { artikler, sendtIPortion, cursor, ...vis } = st;
    console.log(`PUSH: ${JSON.stringify(vis)}`);
    if (st.faerdig || st.afbrudt) return; // afbrudt = grænse for forespørgsler; næste time fortsætter
  }
}

async function start(fil, env) {
  // GitHub svarer 204 (intet indhold), når kørslen er sat i gang.
  for (let forsoeg = 0; forsoeg < 3; forsoeg++) {
    if (forsoeg) await new Promise((r) => setTimeout(r, 5000));
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${fil}/dispatches`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'tfw-starter',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
    });
    if (r.status === 204) { console.log(`startet: ${fil}`); return true; }
    // 401/403/404/422 er en nøgle- eller navnefejl: at prøve igen hjælper ikke.
    const tekst = (await r.text()).slice(0, 200);
    console.log(`FEJL ${r.status} for ${fil}: ${tekst}`);
    if ([401, 403, 404, 422].includes(r.status)) return false;
  }
  return false;
}

export default {
  async scheduled(controller, env, ctx) {
    const tid = new Date(controller.scheduledTime);
    if (erPushTid(tid)) ctx.waitUntil(sendPush(env).catch((e) => console.log(`PUSH FEJL: ${e.message}`)));
    const opgaver = opgaverTil(tid);
    if (!opgaver.length) return;
    if (!env.GITHUB_TOKEN) { console.log('FEJL: GITHUB_TOKEN mangler'); return; }
    ctx.waitUntil(Promise.all(opgaver.map((f) => start(f, env))));
  },
  // Ingen offentlig adresse: alt andet end tidsplanen svarer 404.
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
