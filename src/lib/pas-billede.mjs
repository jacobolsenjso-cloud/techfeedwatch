// Tegner passet som et billede på 1200 x 630 til "Save as picture" (27/12-2026). Kun tekst og figurer, ingen fremmede billeder.
const FARVE = { Allowed: '#0b6b45', Mixed: '#8a4b00', Blocked: '#a61b2b' };
const TEGN = { Allowed: '✓', Mixed: '~', Blocked: '✕' };
const SKRIFT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

export function tegnPas(d) {
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 630;
  const x = c.getContext('2d');
  const skriv = (t, px, py, str, farve, vaegt = 400, maks = 500) => {
    x.font = `${vaegt} ${str}px ${SKRIFT}`; x.fillStyle = farve;
    let s = String(t);
    if (x.measureText(s).width > maks) { while (s.length > 1 && x.measureText(s + '…').width > maks) s = s.slice(0, -1); s += '…'; }
    x.fillText(s, px, py);
  };
  const kasse = (px, py, b, h, r) => { x.beginPath(); x.roundRect(px, py, b, h, r); };
  const g = x.createLinearGradient(0, 0, 1200, 630);
  g.addColorStop(0, '#0f1c3f'); g.addColorStop(1, '#251a4d');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
  x.fillStyle = '#fbf7ec'; kasse(40, 40, 1120, 550, 22); x.fill();
  x.strokeStyle = '#d8cda9'; x.lineWidth = 2; x.beginPath(); x.moveTo(600, 60); x.lineTo(600, 490); x.stroke();
  // Venstre side: identitet
  skriv('SITE PASSPORT', 76, 92, 20, '#6b5a1e', 800);
  x.fillStyle = '#1e3a8a'; kasse(76, 116, 130, 150, 12); x.fill();
  x.textAlign = 'center'; skriv(d.bogstav, 141, 217, 74, '#ffffff', 800); x.textAlign = 'left';
  skriv(d.navn, 230, 152, 32, '#111827', 800, 350);
  skriv(d.domaene, 230, 188, 21, '#374151', 500, 350);
  skriv(d.alder, 230, 246, 27, '#1e3a8a', 800, 350);
  d.felter.slice(0, 5).forEach(([k, v], i) => { const y = 314 + i * 38; skriv(k, 76, y, 18, '#57534e', 500, 200); skriv(v, 290, y, 19, '#111827', 700, 290); });
  // Højre side: stempler
  skriv('AI VISAS', 632, 92, 20, '#6b5a1e', 800);
  if (!d.stempler.length) skriv('Could not read robots.txt', 632, 140, 22, '#374151', 600);
  d.stempler.slice(0, 8).forEach((s, i) => {
    const px = 632 + (i % 2) * 256, py = 116 + Math.floor(i / 2) * 92, f = FARVE[s.svar];
    x.save(); x.translate(px + 118, py + 37); x.rotate(((i % 3) - 1) * 0.022);
    x.strokeStyle = f; x.lineWidth = 3; kasse(-118, -37, 236, 74, 12); x.stroke();
    skriv(s.firma, -102, -5, 20, f, 800, 204); skriv(`${TEGN[s.svar]} ${s.svar}`, -102, 23, 18, f, 700, 204);
    x.restore();
  });
  x.font = '600 24px ui-monospace, Consolas, monospace'; x.fillStyle = '#44403c'; x.fillText(d.linje, 76, 536);
  skriv(`Issued ${d.dato} · techfeedwatch.com/tools/site-passport`, 76, 570, 17, '#57534e', 500, 1040);
  return new Promise((ok, nej) => c.toBlob((b) => (b ? ok(b) : nej(new Error('billede'))), 'image/png'));
}
