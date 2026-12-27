// Paskontrollen på /tools/ai-bot-verifier (27/12-2026): besøg flyver ind til en scanner og videre i hver sin bane.
// lavUdsnit er ren logik og testes i test-robot-tjek.mjs. lavPaskontrol tegner på et canvas uden biblioteker.
export const BANER = ['ok', 'net', 'ukendt', 'falsk', 'ingen'];
export const FARVER = { ok: '#34d399', net: '#fbbf24', ukendt: '#cbd5e1', falsk: '#fb7185', ingen: '#60a5fa' };

// Vælger højst maks prikker (mindst én pr. gruppe, så længe der er plads). Prikkernes antal giver sammen præcis alle besøg i de viste
// grupper; er der flere grupper end prikker, lægges resten oven i en prik med samme dom, så banernes tal altid passer.
export function lavUdsnit(grupper, maks = 36) {
  const g = grupper.map((x) => ({ navn: x.robot?.token || x.firma || 'Visitor', status: x.status, n: x.besoeg }));
  const i_alt = g.reduce((s, x) => s + x.n, 0);
  if (!i_alt) return [];
  let vist = g;
  if (g.length > maks) {
    vist = [];
    for (const s of BANER) { const f = g.find((x) => x.status === s); if (f) vist.push({ ...f }); }
    const med = new Set(BANER.map((s) => g.find((x) => x.status === s)));
    for (const x of g) if (!med.has(x)) { if (vist.length < maks) vist.push({ ...x }); else vist.find((y) => y.status === x.status).n += x.n; }
  }
  const plads = Math.max(0, maks - vist.length);
  const hold = vist.map((x) => {
    const k = Math.min(x.n, 1 + Math.floor((plads * x.n) / i_alt));
    return Array.from({ length: k }, (_, i) => ({ navn: x.navn, status: x.status, antal: Math.floor(((i + 1) * x.n) / k) - Math.floor((i * x.n) / k), plads: (i + 0.5) / k }));
  });
  // Blandes jævnt, så de store grupper ikke kommer i én lang række.
  return hold.flat().sort((a, b) => a.plads - b.plads).map(({ plads: _, ...r }) => r);
}

const EKSEMPEL = [['GPTBot', 'ok'], ['GPTBot', 'falsk'], ['ClaudeBot', 'ok'], ['Meta', 'net'], ['GrokBot', 'ukendt'], ['Googlebot', 'ok'], ['Visitor', 'ingen'], ['Googlebot', 'falsk'], ['Bingbot', 'ok']]
  .map(([navn, status]) => ({ navn, status, antal: 0 }));
// Roligt tempo, så navnene kan læses på vej ind (Jacobs ønske 27/12-2026).
const IND = 2800, SCAN = 450, UD = 1200;
const blid = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// baner: { ok: knap, ... }. Hver knap har et <b> med tallet. slut kaldes, når alle tal er på plads.
export function lavPaskontrol({ canvas, baner, slut }) {
  const c = canvas.getContext('2d');
  const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let b = 0, h = 0, prikker = [], koe = EKSEMPEL, naeste = 0, vent = 0, takt = 1150, sidst = 0, ur = 0, ramme = 0;
  let pause = rolig, synlig = true, laeser = 0, taeller = null, endelig = null, glimt = null;

  const skriv = (tal) => { for (const s of BANER) baner[s].querySelector('b').textContent = tal ? (tal[s] || 0).toLocaleString('en-US') : '–'; };
  const faerdig = () => { if (!endelig) return; const e = endelig; endelig = taeller = null; skriv(e); slut?.(); };
  const maal = () => {
    const r = canvas.getBoundingClientRect(), t = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    b = r.width; h = r.height;
    canvas.width = Math.round(b * t); canvas.height = Math.round(h * t);
    c.setTransform(t, 0, 0, t, 0, 0);
    tegn();
  };
  const sx = () => b * (b < 420 ? 0.62 : 0.6);
  const baneY = (s) => { const k = baner[s].getBoundingClientRect(), r = canvas.getBoundingClientRect(); return k.top - r.top + k.height / 2; };
  const kurve = (s, t) => { // bezier fra scanneren til banens knap
    const x0 = sx(), y0 = h / 2, x1 = b, y1 = baneY(s), m = (x0 + x1) / 2, u = 1 - t;
    return [u ** 3 * x0 + 3 * u * u * t * m + 3 * u * t * t * m + t ** 3 * x1, u ** 3 * y0 + 3 * u * u * t * y0 + 3 * u * t * t * y1 + t ** 3 * y1];
  };
  const ind = (p, t) => { const y0 = h * (0.19 + 0.18 * p.raekke), k = blid(Math.max(0, (t - 0.6) / 0.4)); return [-10 + (sx() + 10) * t, y0 + (h / 2 - y0) * k]; };

  function prik(x, y, farve, r, styrke = 1) {
    c.globalAlpha = 0.22 * styrke; c.fillStyle = farve; c.beginPath(); c.arc(x, y, r * 2.6, 0, 7); c.fill();
    c.globalAlpha = styrke; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1;
  }
  function tegn() {
    if (!b) return;
    c.clearRect(0, 0, b, h);
    c.fillStyle = 'rgba(148,163,184,.13)';
    for (let x = 14; x < b; x += 26) for (let y = 14; y < h; y += 26) c.fillRect(x, y, 1.6, 1.6);
    c.lineWidth = 1.5;
    for (const s of BANER) { c.strokeStyle = FARVER[s]; c.globalAlpha = 0.28; c.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = kurve(s, i / 24); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    c.globalAlpha = 1;
    const skrift = b < 420 ? 12.5 : 15, navne = [];
    c.font = `600 ${skrift}px "Inter Variable", system-ui, sans-serif`; c.textAlign = 'center';
    for (const p of prikker) {
      if (p.alder < IND) {
        const t = p.alder / IND;
        for (let i = 4; i > 0; i--) { const [x, y] = ind(p, Math.max(0, t - i * 0.022)); prik(x, y, '#93c5fd', 2.2, 0.32 - i * 0.06); }
        const [x, y] = ind(p, t);
        prik(x, y, '#dbeafe', 4.5);
        if (p.vis && t < 0.86) navne.push([p.navn, x, y, Math.min(1, (0.86 - t) * 8)]);
      } else if (p.alder >= IND + SCAN) {
        const t = blid(Math.min(1, (p.alder - IND - SCAN) / UD));
        for (let i = 5; i > 0; i--) { const [x, y] = kurve(p.status, Math.max(0, t - i * 0.025)); prik(x, y, FARVER[p.status], 2.6, 0.4 - i * 0.06); }
        const [x, y] = kurve(p.status, t); prik(x, y, FARVER[p.status], 5);
      }
    }
    // Navnene tegnes efter prikkerne på en mørk plade, så de altid kan læses.
    // De standser foran scanneren og forkortes kun, hvis de ikke kan være der.
    const kant = sx() - (b < 420 ? 23 : 33) - 6;
    for (const [navn, x, y, styrke] of navne) {
      let kort = navn;
      while (kort.length > 4 && c.measureText(kort).width + 16 > kant - 4) kort = kort.replace(/…$/, '').slice(0, -1) + '…';
      const br = c.measureText(kort).width + 16, hj = skrift + 10;
      const mx = Math.max(br / 2 + 4, Math.min(x, kant - br / 2)), my = y - 12 - hj;
      c.globalAlpha = styrke; c.fillStyle = 'rgba(30,41,82,.94)'; c.strokeStyle = 'rgba(147,197,253,.55)'; c.lineWidth = 1;
      c.beginPath(); c.roundRect(mx - br / 2, my, br, hj, 8); c.fill(); c.stroke();
      c.fillStyle = '#f8fafc'; c.fillText(kort, mx, my + hj / 2 + skrift * 0.35); c.globalAlpha = 1;
    }
    // Scanneren: en port med en stråle, der lyser i dommens farve.
    const x = sx(), ph = Math.min(h * 0.62, 190), pb = b < 420 ? 46 : 66, y = h / 2 - ph / 2;
    const glans = glimt ? 1 - glimt.alder / 450 : 0, farve = glans > 0 ? FARVER[glimt.status] : '#818cf8';
    const g = c.createRadialGradient(x, h / 2, 4, x, h / 2, ph * 0.75);
    g.addColorStop(0, farve + (glans > 0 ? '66' : '33')); g.addColorStop(1, farve + '00');
    c.fillStyle = g; c.fillRect(x - ph, 0, ph * 2, h);
    c.fillStyle = 'rgba(15,23,42,.72)'; c.strokeStyle = farve; c.lineWidth = 2;
    c.beginPath(); c.roundRect(x - pb / 2, y, pb, ph, 14); c.fill(); c.stroke();
    if (glans > 0) { c.globalAlpha = glans * 0.7; c.beginPath(); c.arc(x, h / 2, pb * (0.6 + (1 - glans) * 0.9), 0, 7); c.stroke(); c.globalAlpha = 1; }
    const sy = y + 12 + (ph - 24) * (0.5 + 0.5 * Math.sin(ur / (laeser ? 170 : 520)));
    const st = c.createLinearGradient(x - pb / 2, 0, x + pb / 2, 0);
    st.addColorStop(0, farve + '00'); st.addColorStop(0.5, farve); st.addColorStop(1, farve + '00');
    c.fillStyle = st; c.fillRect(x - pb / 2 + 3, sy - 1.5, pb - 6, 3);
    c.strokeStyle = farve; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); // pas-ikon
    if (glans > 0 && glimt.status === 'ok') { c.moveTo(x - 9, h / 2); c.lineTo(x - 2, h / 2 + 7); c.lineTo(x + 10, h / 2 - 8); }
    else if (glans > 0 && glimt.status === 'falsk') { c.moveTo(x - 8, h / 2 - 8); c.lineTo(x + 8, h / 2 + 8); c.moveTo(x + 8, h / 2 - 8); c.lineTo(x - 8, h / 2 + 8); }
    else { c.arc(x, h / 2 - 5, 5, 0, 7); c.moveTo(x - 10, h / 2 + 11); c.quadraticCurveTo(x, h / 2 - 1, x + 10, h / 2 + 11); }
    c.stroke();
    if (laeser) { c.fillStyle = '#e2e8f0'; c.fillText(`${laeser.toLocaleString('en-US')} lines`, x, Math.min(h - 8, y + ph + 20)); }
  }

  function trin(nu) {
    ramme = 0;
    const d = Math.min(60, nu - sidst || 16); sidst = nu; ur += d;
    vent -= d;
    if (vent <= 0 && !laeser && naeste < koe.length) {
      prikker.push({ ...koe[naeste], alder: 0, raekke: (naeste * 2) % 5, vis: takt >= 500 || naeste % 3 === 0 });
      naeste++; vent = takt;
    }
    for (const p of prikker) {
      const foer = p.alder; p.alder += d;
      if (foer < IND && p.alder >= IND) glimt = { status: p.status, alder: 0 };
      if (p.alder >= IND + SCAN + UD) {
        p.vaek = true;
        const k = baner[p.status]; k.classList.remove('pk-slag'); void k.offsetWidth; k.classList.add('pk-slag');
        if (taeller) { taeller[p.status] = (taeller[p.status] || 0) + p.antal; skriv(taeller); }
      }
    }
    prikker = prikker.filter((p) => !p.vaek);
    if (glimt && (glimt.alder += d) > 450) glimt = null;
    if (naeste >= koe.length && !prikker.length) { if (endelig) { faerdig(); takt = 1300; } naeste = 0; vent = 700; }
    tegn();
    koer();
  }
  function koer() { if (!ramme && !pause && synlig && !document.hidden) ramme = requestAnimationFrame(trin); }
  function stop() { cancelAnimationFrame(ramme); ramme = 0; sidst = 0; }
  // Kan animationen ikke ses, skal tallene ikke vente på den.
  const skift = () => { if (synlig && !document.hidden) { sidst = 0; koer(); } else { stop(); faerdig(); } };
  // Et stillbillede med en prik i hver bane, når animationen er slået fra.
  const stil = () => { prikker = koe.slice(0, 9).map((p, i) => ({ ...p, raekke: (i * 2) % 5, vis: i < 3, alder: i < 3 ? IND * (0.2 + i * 0.2) : IND + SCAN + UD * (0.35 + (i % 4) * 0.13) })); tegn(); };

  new ResizeObserver(maal).observe(canvas);
  new IntersectionObserver((e) => { synlig = e[e.length - 1].isIntersecting; skift(); }).observe(canvas);
  document.addEventListener('visibilitychange', skift);
  skriv(null); maal();
  if (pause) stil(); else koer();

  const start = (ny, t) => { prikker = []; glimt = null; koe = ny; naeste = 0; vent = 0; takt = t; laeser = 0; };
  return {
    eksempel() { endelig = taeller = null; start(EKSEMPEL, 1150); skriv(null); if (pause) stil(); else koer(); },
    laeser(n) { if (!laeser) { prikker = []; endelig = taeller = null; skriv(null); } laeser = Math.max(1, n); if (pause) tegn(); else koer(); },
    vis(grupper, tal) {
      const u = lavUdsnit(grupper);
      start(u, Math.max(180, Math.min(850, 6500 / u.length)));
      endelig = tal;
      if (pause || !synlig || document.hidden) { faerdig(); takt = 1300; if (pause) stil(); } else { taeller = {}; skriv(taeller); koer(); }
    },
    pause(v) { pause = v ?? !pause; if (pause) { stop(); faerdig(); } else { prikker = []; naeste = 0; sidst = 0; koer(); } return pause; },
  };
}
