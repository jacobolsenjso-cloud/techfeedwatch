// Tegner PC-passet som et billede på 1200 x 630 (28/12-2026). Kun tal og dato fra start.
// Programnavne og Windows-version kommer kun med, når d.detaljer er sat, og det vælger brugeren selv.
const SKRIFT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

export function tegnPcPas(d) {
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
  skriv(d.eksempel ? 'PC PASSPORT · EXAMPLE' : 'PC PASSPORT', 76, 96, 24, '#6b5a1e', 800);
  skriv(d.eksempel ? 'An example, not a real PC' : d.detaljer?.windows || 'What needs a look on my PC', 76, 146, 36, '#111827', 800, 1040);
  const hoej = d.detaljer ? 150 : 230;
  d.tal.forEach(({ tal, tekst, farve }, i) => {
    const px = 76 + i * 265, py = 186;
    x.save(); x.translate(px + 122, py + hoej / 2); x.rotate(i % 2 ? 0.012 : -0.012);
    x.strokeStyle = farve; x.lineWidth = 4; kasse(-122, -hoej / 2, 244, hoej, 14); x.stroke();
    skriv(tal, -100, d.detaljer ? 14 : 20, d.detaljer ? 66 : 96, farve, 800, 200);
    skriv(tekst, -100, hoej / 2 - 24, 22, farve, 700, 204);
    x.restore();
  });
  if (d.detaljer) d.detaljer.linjer.slice(0, 4).forEach(([navn, svar], i) => {
    const y = 382 + i * 34;
    skriv(navn, 76, y, 21, '#1c1917', 700, 600); skriv(svar, 700, y, 21, '#44403c', 500, 420);
  });
  x.font = '600 24px ui-monospace, Consolas, monospace'; x.fillStyle = '#44403c'; x.fillText(d.linje, 76, 526);
  skriv(`${d.eksempel ? 'Example' : `Issued ${d.dato}`} · techfeedwatch.com/tools/pc-passport`, 76, 564, 18, '#57534e', 500, 1040);
  return new Promise((ok, nej) => c.toBlob((b) => (b ? ok(b) : nej(new Error('billede'))), 'image/png'));
}
