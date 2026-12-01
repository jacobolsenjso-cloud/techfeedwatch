// Låsen på /godkend (30/11-2026, Jacobs "Ja, kod det"). Rene funktioner uden pakker: bruges af siden (browseren),
// af functions/api/godkend.js (serveren - låsen der er den, der tæller) og af kladder.mjs.
//
// Hvorfor: 30/11 blev tre kladder med kendte fejl godkendt ved en fejl, og én gik live. Nu kan en kladde med kendte
// fejl ikke godkendes, før hver fejl er rettet eller markeret "Det er ikke en fejl".
export const VENT_TIMER = 24; // en godkendelse går live så mange timer efter trykket - til da kan den fortrydes
export const gaarLive = (tid) => new Date(Date.parse(tid) + VENT_TIMER * 3600e3).toISOString();

// Gælder Jacobs beslutning for den kladde, der ligger nu? Kun for den version, han så - og en rettelse, robotten har
// prøvet uden held (fejltid), er ikke længere en beslutning: artiklen skal tilbage til ham, til han trykker på ny.
// Siden og kladder.mjs bruger den samme regel (1/12-2026: siden sagde "Robotten retter den", mens robotten ventede på ham).
export function gaeldendeBeslutning(k, b) {
  if (!b || Number(b.version) !== k.version) return null;
  if (b.handling === 'omskriv' && k.fejltid && String(b.tid) <= k.fejltid) return null;
  return b;
}

const liste = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === 'string') : []);
// v = kladdens visning ({ advarsler, jeg }), s = Jacobs svar ({ ikkeFejl: [tekst], passer: 'ja'|'nej', erfaring })
export function laasGrunde(v, s) {
  const ikke = new Set(liste(s?.ikkeFejl));
  const ud = liste(v?.advarsler).filter((a) => !ikke.has(a));
  if (liste(v?.jeg).length && s?.passer !== 'ja') ud.push(s?.passer === 'nej' ? 'Det, der står i dit navn, passer ikke - det skal slettes først.' : 'Svar på, om det, der står i dit navn, passer.');
  return ud;
}

// Sætninger, hvor artiklen taler som Jacob ("I remember ...", "in my experience"). Citater, overskrifter, tabeller,
// kilder, romertal ("Phase I", "Type I") og "I/O" tæller ikke.
export function jegSaetninger(md) {
  const krop = String(md || '').replace(/\r/g, '').split(/\n## Sources\s*\n/)[0];
  const ud = [];
  for (const l of krop.split('\n')) {
    const t = l.trim();
    if (!t || /^(#|\||>)/.test(t)) continue;
    const ren = t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '');
    for (const s of ren.split(/(?<=[.!?])\s+(?=[A-Z"“])/)) {
      const uden = s.replace(/[“"][^”"]*[”"]/g, '').replace(/\b(Phase|Type|Part|Chapter|Class|Level|Tier|World War|Stage|Category) I\b/g, '').replace(/\bI\/O\b/g, '');
      if (/\bI(?:'|’)?(?:m|ve|d|ll)?\s+(?:[a-z])/.test(uden) || /\b[Mm]y (?:own|experience|view|opinion|home|phone|computer|desk|PC|laptop)\b/.test(uden) || /\bIn my\b|\bin my\b/.test(uden)) ud.push(s.trim());
    }
  }
  return ud;
}

// Noten, robotten får, når Jacob trykker "Ret" - han skriver den ikke selv.
export function retNote(v, s) {
  const ikke = new Set(liste(s?.ikkeFejl));
  const fejl = liste(v?.advarsler).filter((a) => !ikke.has(a) && !/^Kildetitel på et andet sprog/.test(a)); // dem retter koden selv (retKildetitler)
  const jeg = s?.passer === 'nej' ? liste(v?.jeg) : [];
  const erfaring = String(s?.erfaring || '').trim();
  if (!fejl.length && !jeg.length && !erfaring) return '';
  const dele = [];
  if (erfaring) dele.push(`Sæt min egen erfaring ind, hvor den passer bedst (kun det, jeg skriver her): "${erfaring.slice(0, 500)}"`);
  if (jeg.length) dele.push(`Slet disse sætninger, de passer ikke på mig:\n${jeg.slice(0, 6).map((x) => `- ${x.slice(0, 160)}`).join('\n')}`);
  if (fejl.length) dele.push(`Ret disse fejl:\n${fejl.map((x) => `- ${x.slice(0, 220)}`).join('\n')}`);
  const slut = '\nRet intet andet.';
  return dele.join('\n').slice(0, 2000 - slut.length) + slut;
}
