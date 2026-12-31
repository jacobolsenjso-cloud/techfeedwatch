// Køres efter "astro build" (package.json): laver delebilledet til hver artikel, direkte i dist/delekort/artikler/.
// Artiklens eget billede (public/og/<slug>.jpg) med titlen nederst. Se src/lib/artikelkort.mjs for hvorfor og hvordan.
// Laver også det lodrette billede til Pinterest (dist/delekort/pin/) og skriver dets filstørrelse i RSS-feedet.
//   node lav-artikelkort.mjs --ud=<mappe> --kun=<ord>   til at se nogle få uden at bygge
import fs from 'node:fs';
import sharp from 'sharp';
import { lagSvg, udenBilledeSvg } from './src/lib/artikelkort.mjs';
import { pinLagSvg, pinUdenBilledeSvg, PIN_B, PIN_H, FOTO_H } from './src/lib/pinkort.mjs';
import { FARVER } from './src/lib/logo.mjs';
import { pinkortUrl } from './src/lib/delekort.mjs';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const UD = arg('ud') || 'dist/delekort/artikler', KUN = arg('kun'), start = Date.now();
const PIN = arg('ud') ? `${UD}/pin` : 'dist/delekort/pin';
fs.mkdirSync(UD, { recursive: true });
fs.mkdirSync(PIN, { recursive: true });
const koe = fs.readdirSync('src/content/videos').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).filter((s) => !KUN || s.includes(KUN));
const antal = koe.length;
let med = 0, reserve = 0, pins = 0;

function oplysninger(slug) {
  const fm = fs.readFileSync(`src/content/videos/${slug}.md`, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)?.[1] || '';
  const titel = fm.match(/^title:\s*(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\"/g, '"').replace(/''/g, "'");
  return { titel: titel || slug.replace(/-/g, ' '), emne: fm.match(/^tags:\s*\n\s*-\s*"?(.*?)"?\s*$/m)?.[1] || '' };
}
// Det lodrette billede: midten af artiklens billede øverst, resten er mørk bund til titlen
async function lavPin(slug, o, ren, harBillede) {
  const b = harBillede
    ? sharp(await sharp(ren).extract({ left: 0, top: 0, width: 1200, height: 590 }).resize(PIN_B, FOTO_H, { fit: 'cover' }).extend({ bottom: PIN_H - FOTO_H, background: FARVER.blaek }).keepMetadata().png().toBuffer())
      .composite([{ input: pinLagSvg(o) }]).keepMetadata()
    : sharp(pinUdenBilledeSvg(o));
  await b.jpeg({ quality: 84, chromaSubsampling: '4:4:4' }).toFile(`${PIN}/${slug}.jpg`);
  pins++;
}
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let slug; (slug = koe.shift());) {
    const ren = `public/og/${slug}.jpg`, fil = `${UD}/${slug}.jpg`;
    try {
      const o = oplysninger(slug);
      // Kun artikler med eget AI-billede (public/billeder). De andres /og/-kort har allerede en titel på.
      const harBillede = fs.existsSync(`public/billeder/${slug}.webp`) && fs.existsSync(ren);
      const b = harBillede ? sharp(ren).composite([{ input: lagSvg(o) }]).keepMetadata() : sharp(udenBilledeSvg(o));
      await b.jpeg({ quality: 82, chromaSubsampling: '4:4:4' }).toFile(fil);
      if (harBillede) med++;
    } catch (e) {
      // Et link må aldrig vise et dødt billede: så hellere kortet uden titel
      reserve++;
      console.error(`artikelkort: ${slug} fejlede (${e.message}), bruger ${ren}`);
      if (fs.existsSync(ren)) fs.copyFileSync(ren, fil);
    }
    try {
      await lavPin(slug, oplysninger(slug), ren, fs.existsSync(`public/billeder/${slug}.webp`) && fs.existsSync(ren));
    } catch (e) {
      reserve++;
      console.error(`pinkort: ${slug} fejlede (${e.message}), bruger ${ren}`);
      if (fs.existsSync(ren)) fs.copyFileSync(ren, `${PIN}/${slug}.jpg`);
    }
  }
}));
// Feedet skrives af astro build, før billederne findes. Størrelsen (RSS kræver den) sættes derfor her, og mangler et billede,
// fjernes linjen, så feedet aldrig peger på et dødt billede.
if (!arg('ud') && !KUN && fs.existsSync('dist/rss.xml')) {
  const foer = fs.readFileSync('dist/rss.xml', 'utf8');
  const efter = foer.replace(/<enclosure url="([^"]*\/delekort\/pin\/([^"/]+)\.jpg)" length="\d+"/g, (hel, url, slug) => {
    const f = `${PIN}/${slug}.jpg`;
    return url === pinkortUrl(slug) && fs.existsSync(f) ? `<enclosure url="${url}" length="${fs.statSync(f).size}"` : '<enclosure-mangler';
  }).replace(/<enclosure-mangler[^>]*?(\/>|>\s*<\/enclosure>)/g, '');
  fs.writeFileSync('dist/rss.xml', efter);
}
console.log(`artikelkort: ${pins} lodrette til Pinterest`);
console.log(`artikelkort: ${antal} artikler, ${med} med eget billede, ${reserve} reserver, ${((Date.now() - start) / 1000).toFixed(1)} s`);
