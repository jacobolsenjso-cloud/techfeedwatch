// Køres efter "astro build" (package.json): laver delebilledet til hver artikel, direkte i dist/delekort/artikler/.
// Artiklens eget billede (public/og/<slug>.jpg) med titlen nederst. Se src/lib/artikelkort.mjs for hvorfor og hvordan.
//   node lav-artikelkort.mjs --ud=<mappe> --kun=<ord>   til at se nogle få uden at bygge
import fs from 'node:fs';
import sharp from 'sharp';
import { lagSvg, udenBilledeSvg } from './src/lib/artikelkort.mjs';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const UD = arg('ud') || 'dist/delekort/artikler', KUN = arg('kun'), start = Date.now();
fs.mkdirSync(UD, { recursive: true });
const koe = fs.readdirSync('src/content/videos').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).filter((s) => !KUN || s.includes(KUN));
const antal = koe.length;
let med = 0, reserve = 0;

function oplysninger(slug) {
  const fm = fs.readFileSync(`src/content/videos/${slug}.md`, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/)?.[1] || '';
  const titel = fm.match(/^title:\s*(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\"/g, '"').replace(/''/g, "'");
  return { titel: titel || slug.replace(/-/g, ' '), emne: fm.match(/^tags:\s*\n\s*-\s*"?(.*?)"?\s*$/m)?.[1] || '' };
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
  }
}));
console.log(`artikelkort: ${antal} artikler, ${med} med eget billede, ${reserve} reserver, ${((Date.now() - start) / 1000).toFixed(1)} s`);
