// Radaren på /tools/ai-bot-radar (27/12-2026). Et felt pr. firma og en prik pr. officiel liste.
// Tæt på midten = listen er opdateret for nylig. Strålen kan sættes på pause, står stille ved "reduceret bevægelse"
// og stopper, når radaren ikke er på skærmen. Alt, den viser, står også som tekst på siden.
import { afstand, RINGE } from './robot-radar.mjs';

const TAU = Math.PI * 2;
const OMGANG = 42000; // ms pr. omgang: godt 3 sekunder pr. firma, så navnet kan læses
const HALE = 1.1;     // strålens hale i radianer

// firmaer: [{ id, navn, punkter: [{ dage, ny }] }]. vaelg(id): der blev trykket på et felt. fejer(id): strålen er nået til et nyt felt.
export function lavRadar({ canvas, firmaer, vaelg, fejer }) {
  const c = canvas.getContext('2d');
  const felt = TAU / firmaer.length;
  const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = 0, R = 0, Ri = 0, baand = 0;
  let vinkel = felt / 2, valgt = null, naaet = -1, pause = rolig, synlig = true, sidst = 0, ur = 0, ramme = 0;

  // Vinkler regnes med uret fra toppen.
  const sted = (v, r) => [s / 2 + Math.sin(v) * r, s / 2 - Math.cos(v) * r];
  const lærred = (v) => v - Math.PI / 2;
  const kile = (fra, til, r) => { c.beginPath(); c.moveTo(s / 2, s / 2); c.arc(s / 2, s / 2, r, lærred(fra), lærred(til)); c.closePath(); };

  function buetekst(tekst, midt, farve) {
    const nede = midt > Math.PI / 2 && midt < Math.PI * 1.5; // vendes, så den ikke står på hovedet
    let px = s < 460 ? 12 : 15;
    const skrift = () => { c.font = `600 ${px}px system-ui, sans-serif`; };
    const r = R - baand / 2;
    skrift();
    while (px > 9 && c.measureText(tekst).width > felt * r - 8) { px -= 0.5; skrift(); }
    const retning = nede ? -1 : 1;
    let v = midt - retning * c.measureText(tekst).width / r / 2;
    c.fillStyle = farve; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of tekst) {
      const w = c.measureText(b).width / r;
      v += retning * w / 2;
      const [x, y] = sted(v, r);
      c.save(); c.translate(x, y); c.rotate(nede ? v + Math.PI : v); c.fillText(b, 0, 0); c.restore();
      v += retning * w / 2;
    }
  }

  function tegn() {
    if (!s) return;
    c.clearRect(0, 0, s, s);
    const bund = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, Ri);
    bund.addColorStop(0, '#1d3a6b'); bund.addColorStop(1, '#0e1a38');
    c.fillStyle = '#1a2447'; c.beginPath(); c.arc(s / 2, s / 2, R, 0, TAU); c.fill();
    c.fillStyle = bund; c.beginPath(); c.arc(s / 2, s / 2, Ri, 0, TAU); c.fill();

    const i = firmaer.findIndex((f) => f.id === valgt);
    if (i !== -1) { c.fillStyle = 'rgba(96, 165, 250, 0.28)'; kile(i * felt, (i + 1) * felt, R); c.fill(); }

    c.lineWidth = 1;
    c.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    firmaer.forEach((_, n) => { c.beginPath(); c.moveTo(...sted(n * felt, Ri * 0.12)); c.lineTo(...sted(n * felt, R)); c.stroke(); });
    c.strokeStyle = 'rgba(147, 197, 253, 0.4)';
    for (const r of [...RINGE.map(([d]) => afstand(d) * Ri), Ri]) { c.beginPath(); c.arc(s / 2, s / 2, r, 0, TAU); c.stroke(); }

    // Strålen: lysest forrest
    const trin = 26;
    for (let n = 0; n < trin; n++) {
      c.fillStyle = `rgba(52, 211, 153, ${0.3 * (1 - n / trin) ** 2})`;
      kile(vinkel - (n + 1) * HALE / trin, vinkel - n * HALE / trin + 0.004, Ri); c.fill();
    }
    c.strokeStyle = '#6ee7b7'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s / 2, s / 2); c.lineTo(...sted(vinkel, Ri)); c.stroke();

    const lille = s < 460;
    firmaer.forEach((f, n) => {
      const midt = (n + 0.5) * felt;
      buetekst(f.navn, midt, f.id === valgt ? '#ffffff' : '#dbe4f3');
      if (!f.punkter.length) {
        const [x, y] = sted(midt, Ri * 0.76);
        c.fillStyle = '#cbd5e1'; c.font = `700 ${lille ? 11 : 14}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('No list', x, y);
      }
      f.punkter.forEach((p, k) => {
        const v = (n + (f.punkter.length === 1 ? 0.5 : 0.14 + 0.72 * k / (f.punkter.length - 1))) * felt;
        const [x, y] = sted(v, afstand(p.dage) * Ri);
        const bag = (vinkel - v + TAU * 2) % TAU; // hvor længe siden strålen passerede
        const lys = Math.max(0, 1 - bag / 1.6), r = (lille ? 3.6 : 5.5) + lys * (lille ? 1.4 : 2.5);
        c.fillStyle = `rgba(52, 211, 153, ${0.14 + 0.3 * lys})`;
        c.beginPath(); c.arc(x, y, r * 2, 0, TAU); c.fill();
        c.fillStyle = p.ny ? '#fbbf24' : lys > 0.05 ? '#a7f3d0' : '#34d399';
        c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        if (p.ny) {
          const b = rolig ? 0.4 : (ur % 2200) / 2200;
          c.strokeStyle = `rgba(251, 191, 36, ${1 - b * 0.9})`; c.lineWidth = 2;
          c.beginPath(); c.arc(x, y, r + 3 + b * (lille ? 8 : 13), 0, TAU); c.stroke();
        }
      });
    });

    // Ringenes navne står på linjen lige over midten, oven på strålen
    c.font = `700 ${lille ? 10.5 : 13}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [d, navn] of RINGE) {
      const [x, y] = sted(0, afstand(d) * Ri), w = c.measureText(navn).width + 8, h = lille ? 14 : 18;
      c.fillStyle = '#0e1a38'; c.fillRect(x - w / 2, y - h / 2, w, h);
      c.fillStyle = '#e2e8f0'; c.fillText(navn, x, y);
    }
  }

  const meld = () => { const n = Math.floor(((vinkel % TAU) + TAU) % TAU / felt) % firmaer.length; if (n !== naaet) { naaet = n; fejer?.(firmaer[n].id); } };
  function trin(nu) {
    ramme = 0;
    const d = sidst ? Math.min(60, nu - sidst) : 16;
    sidst = nu; ur += d;
    vinkel = (vinkel + TAU * d / OMGANG) % TAU;
    meld(); tegn(); koer();
  }
  function koer() { if (!ramme && !pause && synlig && !document.hidden) ramme = requestAnimationFrame(trin); }
  function stop() { cancelAnimationFrame(ramme); ramme = 0; sidst = 0; }
  const skift = () => { if (synlig && !document.hidden) koer(); else stop(); };
  function maal() {
    const ny = Math.floor(canvas.clientWidth);
    if (!ny) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    s = ny; baand = s < 460 ? 22 : 30; R = s / 2 - 2; Ri = R - baand;
    canvas.width = canvas.height = Math.round(s * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    tegn();
  }

  canvas.addEventListener('click', (e) => {
    const k = canvas.getBoundingClientRect();
    const x = e.clientX - k.left - k.width / 2, y = e.clientY - k.top - k.height / 2;
    if (Math.hypot(x, y) > k.width / 2) return;
    vaelg(firmaer[Math.floor(((Math.atan2(x, -y) + TAU) % TAU) / felt) % firmaer.length].id);
  });
  new ResizeObserver(maal).observe(canvas);
  new IntersectionObserver(([e]) => { synlig = e.isIntersecting; skift(); }).observe(canvas);
  document.addEventListener('visibilitychange', skift);
  maal(); meld(); koer();

  return {
    vis(id) { valgt = id; tegn(); },
    pause() { pause = !pause; if (pause) stop(); else koer(); return pause; },
  };
}
