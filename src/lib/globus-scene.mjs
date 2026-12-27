// Tegner globussen på /tools/news-globe (27/12-2026) på et almindeligt 2D-canvas, uden 3D-bibliotek.
// Land er prikker + kystlinjer (src/data/landkort.json, Natural Earth 1:110m, public domain).
// Globussen står stille ved "reduceret bevægelse", stopper uden for skærmen, og alt indhold står også i listen på siden.
import { FARVER, vektor, drejer, kortVej, samlPunkter } from './nyhedsglobus.mjs';

const TAU = Math.PI * 2;
const FART = 4; // grader pr. sekund
const ZOOM = [1, 1.6, 2.6, 4];

// vaelg(gruppe): der blev trykket på en prik. eget: { lat, lon } for vores eget site. eget-tryk kalder vaelgEget().
export function lavGlobus({ canvas, kort, eget, vaelg, vaelgEget }) {
  const c = canvas.getContext('2d');
  const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const land = [], kyst = kort.kyst.map((r) => { const ud = []; for (let i = 0; i < r.length; i += 2) ud.push(vektor(r[i + 1] / 10, r[i] / 10)); return ud; });
  for (let i = 0; i < kort.prik.length; i += 2) land.push(vektor(kort.prik[i + 1] / 10, kort.prik[i] / 10));
  const egetV = vektor(eget.lat, eget.lon);
  let s = 0, lat = 25, lon = 10, zoom = 0, medier = [], grupper = [], valgt = null;
  let pause = rolig, synlig = true, ramme = 0, sidst = 0, maal = null, traek = null;

  const R = () => (s / 2 - 10) * ZOOM[zoom];
  const cirkel = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const saml = () => { if (s) grupper = samlPunkter(medier, 17 / R()); };
  const punkt = (d, v) => { const [x, y, z] = d(v), r = R(); return [s / 2 + x * r, s / 2 - y * r, z]; };

  function tegn() {
    if (!s) return;
    const r = R(), m = s / 2, d = drejer(lat, lon);
    c.clearRect(0, 0, s, s);
    const hav = c.createRadialGradient(m - r * 0.3, m - r * 0.35, r * 0.1, m, m, r);
    hav.addColorStop(0, '#1e3f78'); hav.addColorStop(1, '#0b1533');
    c.fillStyle = hav; cirkel(m, m, r); c.fill();
    c.strokeStyle = 'rgba(147, 197, 253, 0.45)'; c.lineWidth = 1.5; c.stroke();

    c.fillStyle = 'rgba(125, 160, 214, 0.55)';
    const pr = Math.max(1, r / 210);
    for (const v of land) { const [x, y, z] = d(v); if (z > 0.03) { const q = pr * (0.5 + z * 0.5); c.fillRect(m + x * r - q, m - y * r - q, q * 2, q * 2); } }
    c.strokeStyle = 'rgba(147, 197, 253, 0.5)'; c.lineWidth = 0.9; c.beginPath();
    for (const linje of kyst) { let i = false; for (const v of linje) { const [x, y, z] = d(v); if (z <= 0) { i = false; continue; } const px = m + x * r, py = m - y * r; if (i) c.lineTo(px, py); else c.moveTo(px, py); i = true; } }
    c.stroke();

    // Ældste først, så de nyeste ligger øverst
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const g of [...grupper].reverse()) {
      const [x, y, z] = punkt(d, g.v);
      if (z <= 0.02) continue;
      const n = g.medier.length, farve = FARVER[Math.min(...g.medier.map((o) => o.alder))], er = valgt && g.medier.some((o) => valgt.has(o.id));
      const pr2 = n > 1 ? (n > 9 ? 13 : 11) : 6;
      if (er) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; cirkel(x, y, pr2 + 5); c.stroke(); }
      c.globalAlpha = 0.3; c.fillStyle = farve; cirkel(x, y, pr2 + 4); c.fill(); c.globalAlpha = 1;
      cirkel(x, y, pr2); c.fill(); c.strokeStyle = '#0b1533'; c.lineWidth = 1.5; c.stroke();
      if (n > 1) { c.fillStyle = '#0b1533'; c.font = '700 12px system-ui, sans-serif'; c.fillText(String(n), x, y + 0.5); }
    }
    const [ex, ey, ez] = punkt(d, egetV);
    if (ez > 0.02) {
      c.fillStyle = '#f472b6'; c.strokeStyle = '#ffffff'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(ex, ey - 9); c.lineTo(ex + 9, ey); c.lineTo(ex, ey + 9); c.lineTo(ex - 9, ey); c.closePath(); c.fill(); c.stroke();
    }
  }

  function trin(nu) {
    ramme = 0;
    const t = sidst ? Math.min(60, nu - sidst) : 16;
    sidst = nu;
    if (maal) {
      const k = 1 - Math.exp(-t / 170), dl = kortVej(lon, maal.lon);
      lon += dl * k; lat += (maal.lat - lat) * k;
      if (Math.abs(dl) < 0.2 && Math.abs(maal.lat - lat) < 0.2) maal = null;
    } else if (!pause && !traek) lon += FART * t / 1000 / ZOOM[zoom];
    tegn(); koer();
  }
  function koer() { if (!ramme && synlig && !document.hidden && (maal || (!pause && !traek))) ramme = requestAnimationFrame(trin); }
  const stop = () => { cancelAnimationFrame(ramme); ramme = 0; sidst = 0; };
  const skift = () => { stop(); if (synlig && !document.hidden) koer(); };
  const klem = (l) => Math.max(-70, Math.min(70, l));

  function flyv(la, lo) {
    const til = { lat: klem(la), lon: lo };
    if (rolig) { lat = til.lat; lon = til.lon; tegn(); } else { maal = til; koer(); }
  }
  function maalOp() {
    const ny = Math.floor(canvas.clientWidth);
    if (!ny) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    s = ny; canvas.width = canvas.height = Math.round(s * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    saml(); tegn();
  }

  function ramt(e) {
    const k = canvas.getBoundingClientRect(), x = e.clientX - k.left, y = e.clientY - k.top, d = drejer(lat, lon);
    const afstand = (v) => { const [px, py, z] = punkt(d, v); return z > 0.02 ? Math.hypot(px - x, py - y) : Infinity; };
    let bedst = null, naer = 24;
    for (const g of grupper) { const a = afstand(g.v); if (a < naer) { naer = a; bedst = g; } }
    if (afstand(egetV) < naer) return 'eget';
    return bedst;
  }

  // touch-action: pan-y i CSS'en: lodrette strøg ruller siden, vandrette drejer globussen.
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; traek = { x: e.clientX, y: e.clientY, lat, lon, flyttet: false }; maal = null; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!traek) { if (e.pointerType === 'mouse') canvas.style.cursor = ramt(e) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - traek.x, dy = e.clientY - traek.y;
    if (!traek.flyttet && Math.hypot(dx, dy) < 6) return;
    traek.flyttet = true; canvas.style.cursor = 'grabbing';
    const g = 57.3 / R();
    lon = traek.lon - dx * g; lat = klem(traek.lat + dy * g); tegn();
  });
  const slip = (e) => {
    if (!traek) return;
    const tryk = !traek.flyttet && e.type === 'pointerup';
    traek = null; sidst = 0; canvas.style.cursor = 'grab';
    if (tryk) { const g = ramt(e); if (g === 'eget') vaelgEget(); else if (g) vaelg(g); }
    koer();
  };
  canvas.addEventListener('pointerup', slip);
  canvas.addEventListener('pointercancel', slip);
  new ResizeObserver(maalOp).observe(canvas);
  new IntersectionObserver(([e]) => { synlig = e.isIntersecting; skift(); }).observe(canvas);
  document.addEventListener('visibilitychange', skift);
  maalOp(); koer();

  return {
    vis(liste) { medier = liste; saml(); tegn(); },
    marker(ider) { valgt = ider ? new Set(ider) : null; tegn(); },
    flyv,
    pause(til = !pause) { pause = til; if (pause && !maal) stop(); else koer(); return pause; },
    zoom(trin) { zoom = Math.max(0, Math.min(ZOOM.length - 1, zoom + trin)); saml(); tegn(); return { mindst: zoom === 0, mest: zoom === ZOOM.length - 1 }; },
    get stille() { return pause; },
  };
}
