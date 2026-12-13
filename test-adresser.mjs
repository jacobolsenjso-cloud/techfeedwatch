// Selvtest af adressetjekket (13/12-2026, Jacobs ja). Kodescanningen på GitHub fandt to steder, der kun så efter
// teksten "youtube.com" / "schema.org" et sted i adressen. Nu skal selve domænet passe. Intet net.
import { onRequestGet } from './functions/api/video-data.js';
import { valider } from './src/lib/schema-check.mjs';
let ok = 0, fejl = 0;
const tjek = (n, b, d = '') => { if (b) ok++; else { fejl++; console.log(`FEJL ${n} ${d}`); } };

const ID = 'dQw4w9WgXcQ';
let kaldt = '';
globalThis.fetch = async (u) => { kaldt = String(u); return new Response(JSON.stringify({ items: [] }), { status: 200 }); };
const spoerg = async (v) => { kaldt = ''; await onRequestGet({ request: new Request(`https://x.test/api/video-data?id=${encodeURIComponent(v)}`), env: { YOUTUBE_API_KEY: 'test' } }); return kaldt.includes(`id=${ID}&`); };
for (const u of [ID, `https://www.youtube.com/watch?v=${ID}`, `https://youtube.com/watch?v=${ID}&t=5`, `https://m.youtube.com/watch?v=${ID}`, `https://music.youtube.com/watch?v=${ID}`, `https://www.youtube.com/shorts/${ID}`, `https://www.youtube.com/embed/${ID}`, `https://youtu.be/${ID}`]) tjek(`godtages: ${u}`, await spoerg(u));
for (const u of [`https://youtube.com.example.com/watch?v=${ID}`, `https://notyoutube.com/watch?v=${ID}`, `https://example.com/youtube.com/watch?v=${ID}`]) tjek(`afvises: ${u}`, !(await spoerg(u)) && !kaldt, kaldt);

const mangler = (ctx) => valider(JSON.stringify({ '@context': ctx, '@type': 'Article' })).fund.some((f) => f.sti === 'root' && /@context/.test(f.tekst));
for (const c of ['https://schema.org', 'http://schema.org/', 'https://www.schema.org', 'schema.org', ['https://schema.org', { x: 'https://example.com/' }], { '@vocab': 'https://schema.org/' }, { schema: 'http://schema.org/' }]) tjek(`context godtages: ${JSON.stringify(c)}`, !mangler(c));
for (const c of [undefined, '', 'https://example.com', 'https://schema.org.example.com', 'https://notschema.org', 'https://example.com/schema.org']) tjek(`context afvises: ${JSON.stringify(c)}`, mangler(c));

console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
