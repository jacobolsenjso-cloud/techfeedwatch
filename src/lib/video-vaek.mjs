// Når en artikels YouTube-video forsvinder (13/12-2026, Jacobs ja).
// Videoen er et tilvalg i artikler med egne webkilder. Før slettede prune-deleted-videos.mjs hele artiklen, når
// videoen blev slettet eller gjort privat. Nu får artiklen et mærke (videoVaek: "<dato>") i frontmatter, og sitet
// skjuler alt om videoen. Teksten i filen er urørt: kommer videoen tilbage, fjernes mærket, og alt er som før.
// Artikler, der KUN har videoen som kilde, og Shorts (videoen er siden) slettes stadig med 301.
// Vagt: node test-video-vaek.mjs
import { erVideoOverskrift } from './kildetjek.mjs';

const MAERKE = /^videoVaek:.*(?:\r?\n)/m;
const YOUTUBE = /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i;

const deling = (raw) => {
  const m = String(raw).match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  return m ? { fm: m[1], krop: raw.slice(m[0].length) } : { fm: '', krop: String(raw) };
};
const felt = (fm, navn) => (fm.match(new RegExp(`^${navn}:[ \\t]*"?(.*?)"?[ \\t]*\\r?$`, 'm')) || [])[1] || '';

// Værten afgør det, ikke ordet "youtube" i adressen: support.google.com/youtube er en rigtig webkilde.
export function antalWebKilder(raw) {
  const kilder = deling(raw).krop.split(/^## Sources[ \t]*\r?$/m)[1] || '';
  return [...kilder.matchAll(/^- \[.*?\]\(https?:\/\/([^/)\s]+)/gm)].filter((m) => !YOUTUBE.test(m[1])).length;
}
export const kanStaaUdenVideo = (raw) => felt(deling(raw).fm, 'isShort') !== 'true' && antalWebKilder(raw) > 0;

export const harMaerke = (raw) => MAERKE.test(deling(raw).fm + '\n');
export function saetMaerke(raw, dato) {
  if (harMaerke(raw)) return raw;
  return raw.replace(/^(youtubeId:.*?)(\r?\n)/m, (_, linje, skift) => `${linje}${skift}videoVaek: "${dato}"${skift}`);
}
export const fjernMaerke = (raw) => (harMaerke(raw) ? raw.replace(MAERKE, '') : raw);

// artikler: [{ raw, doed, ... }] — kun dem, YouTube har svaret på.
export function fordelDoede(artikler) {
  const maerk = [], slet = [], tilbage = [];
  for (const a of artikler) {
    if (!a.doed) { if (harMaerke(a.raw)) tilbage.push(a); }
    else if (!kanStaaUdenVideo(a.raw)) slet.push(a);
    else if (!harMaerke(a.raw)) maerk.push(a);
  }
  return { maerk, slet, tilbage };
}

// Står kanalen eller "the video" også uden for videoens eget afsnit, skal et menneske læse teksten igennem.
export function naevnerVideoUdenfor(raw) {
  const { fm, krop } = deling(raw);
  const kanal = felt(fm, 'channelTitle');
  const rest = krop.split(/^## Sources[ \t]*\r?$/m)[0].split(/^(?=## )/m)
    .filter((s) => !erVideoOverskrift((s.match(/^## (.*)/) || [])[1], kanal)).join('\n');
  const faq = fm.split(/^faqs:/m)[1] || '';
  const alt = `${rest}\n${faq}`;
  return /\bthe video\b/i.test(alt) || (kanal.length >= 2 && alt.includes(kanal));
}

// Remark: kører i astro.config.mjs FØR læsetiden regnes ud. Fjerner videoens afsnit af teksten og videoens
// oplysninger fra artiklens data, så kort, lister, "Popular" og indholdsfortegnelse følger med af sig selv.
const VIDEOFELTER = ['channelTitle', 'channelId', 'publishedAt', 'duration', 'viewCount', 'viewsUpdated', 'thumbMax'];
const tekst = (n) => (n.value || '') + (n.children || []).map(tekst).join('');
export function skjulVideo(tree, frontmatter) {
  if (!frontmatter?.videoVaek) return;
  const kanal = frontmatter.channelTitle || '';
  let skjul = false;
  tree.children = tree.children.filter((n) => {
    if (n.type === 'heading' && n.depth <= 2) skjul = n.depth === 2 && erVideoOverskrift(tekst(n), kanal);
    return !skjul;
  });
  for (const f of VIDEOFELTER) delete frontmatter[f];
}
