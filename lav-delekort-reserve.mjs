// Køres efter "astro build" (package.json): enhver side, der peger på et delebillede i /delekort/,
// som ikke findes, får et enkelt kort med titel og logo direkte i dist/. Så viser et nyt værktøj
// aldrig et dødt billede, selv om lav-delekort.mjs ikke er kørt endnu.
import fs from 'node:fs';
import sharp from 'sharp';
import { kortSvg } from './og-card.mjs';
import { delekortSider } from './src/lib/delekort-sider.mjs';

const EMNE = { tools: 'Free tool', guides: 'Guide', data: 'Data' };
fs.mkdirSync('dist/delekort', { recursive: true });
const sider = delekortSider('dist');
let lavet = 0;
for (const s of sider) {
  const fil = `dist/delekort/${s.navn}.jpg`;
  if (fs.existsSync(fil)) continue;
  await sharp(kortSvg({ titel: s.titel, emne: EMNE[s.navn.split('-')[0]] })).jpeg({ quality: 84 }).toFile(fil);
  lavet++;
  console.log(`delekort-reserve: ${s.navn} manglede. Kør "node lav-delekort.mjs" for det rigtige kort.`);
}
console.log(`delekort: ${sider.length} sider, ${lavet} reservekort lavet`);
