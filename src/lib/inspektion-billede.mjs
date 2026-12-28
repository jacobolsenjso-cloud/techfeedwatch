// Tegner huset fra /tools/website-inspection som et billede (1200x630). Kun webadresse, vinduer og antal, aldrig sidernes navne.
const SKRIFT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
export const FARVER = { ret: ['#b91c1c', '#ffffff', '!'], se: ['#fdba74', '#431407', '?'], fin: ['#fef3c7', '#422006', '✓'], ikke: ['#334155', '#e2e8f0', '–'] };

/** @param d { vaert: string, vinduer: ('ret'|'se'|'fin'|'ikke')[], n: { ret, se, fin, ikke }, eksempel: boolean } */
export function tegnHus(d) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  const x = c.getContext('2d');
  const skriv = (t, px, py, str, farve, vaegt = 500, maks = 520, midt = false) => {
    x.font = `${vaegt} ${str}px ${SKRIFT}`; x.fillStyle = farve; x.textAlign = midt ? 'center' : 'left';
    let s = t; while (s.length > 1 && x.measureText(s).width > maks) s = s.slice(0, -2) + '…';
    x.fillText(s, px, py);
  };
  const g = x.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, '#0f1c3f'); g.addColorStop(1, '#251a4d');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
  // Huset til venstre
  x.fillStyle = '#7c3f58'; x.fillRect(500, 70, 44, 110);
  x.beginPath(); x.moveTo(330, 40); x.lineTo(620, 190); x.lineTo(40, 190); x.closePath(); x.fillStyle = '#9f4a63'; x.fill();
  x.fillStyle = '#22305c'; x.fillRect(70, 190, 520, 380);
  const antal = d.vinduer.length, kol = antal <= 12 ? 4 : antal <= 25 ? 5 : antal <= 36 ? 6 : 8, raek = Math.max(3, Math.ceil(antal / kol));
  const b = 480 / kol, h = 350 / raek;
  d.vinduer.forEach((v, i) => {
    const px = 90 + (i % kol) * b, py = 205 + Math.floor(i / kol) * h, [bund, tekst, tegn] = FARVER[v];
    x.fillStyle = bund; x.fillRect(px + 5, py + 5, b - 10, h - 10);
    skriv(tegn, px + b / 2, py + h / 2 + Math.min(h, 60) * 0.17, Math.min(h * 0.5, 34), tekst, 800, b, true);
  });
  x.fillStyle = '#1e293b'; x.fillRect(0, 570, 1200, 60);
  // Tallene til højre
  skriv(d.eksempel ? 'WEBSITE INSPECTION · EXAMPLE' : 'WEBSITE INSPECTION', 670, 110, 24, '#cbd5e1', 700);
  skriv(d.vaert, 670, 172, 46, '#ffffff', 800, 490);
  skriv(`${antal} ${antal === 1 ? 'page' : 'pages'} inspected`, 670, 216, 26, '#e2e8f0');
  [['ret', 'Fix first'], ['se', 'Worth a look'], ['fin', 'Fine'], ['ikke', 'Not checked']].forEach(([k, navn], i) => {
    const y = 270 + i * 68, [bund, tekst, tegn] = FARVER[k];
    x.fillStyle = bund; x.fillRect(670, y, 48, 48); skriv(tegn, 694, y + 35, 30, tekst, 800, 48, true);
    skriv(String(d.n[k]), 740, y + 37, 36, '#ffffff', 800, 80); skriv(navn, 805, y + 35, 28, '#e2e8f0');
  });
  skriv('techfeedwatch.com/tools/website-inspection', 40, 608, 22, '#e2e8f0', 500, 1100);
  return new Promise((ja, nej) => c.toBlob((f) => (f ? ja(f) : nej(new Error('billede'))), 'image/png'));
}
