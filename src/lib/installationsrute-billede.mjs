// Tegner ruten fra /tools/why-wont-it-install som et billede (1200x630). Kun stop og koder kommer med, aldrig den indsatte besked.
import { STOP } from './installationsrute.mjs';
const SKRIFT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

/** @param d { stop: 0-5 | null, faerdig: boolean, koder: string[], hvad: string, eksempel: boolean } */
export function tegnRute(d) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
  const x = c.getContext('2d');
  const skriv = (t, px, py, str, farve, vaegt = 500, maks = 1080, midt = false) => {
    x.font = `${vaegt} ${str}px ${SKRIFT}`; x.fillStyle = farve; x.textAlign = midt ? 'center' : 'left';
    let s = t; while (s.length > 1 && x.measureText(s).width > maks) s = s.slice(0, -2) + '…';
    x.fillText(s, px, py);
  };
  const g = x.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, '#0f1c3f'); g.addColorStop(1, '#251a4d');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
  const ukendt = d.stop === null && !d.faerdig, naaet = d.faerdig ? 6 : d.stop ?? -1;
  skriv(d.eksempel ? 'INSTALL ROUTE · EXAMPLE' : 'INSTALL ROUTE', 60, 92, 26, '#cbd5e1', 700);
  skriv(d.faerdig ? 'Delivered' : ukendt ? 'Stuck somewhere on the way' : `Stuck at: ${STOP[d.stop].navn}`, 60, 158, 54, '#ffffff', 800);
  skriv(d.faerdig ? 'The program is in place.' : d.hvad, 60, 208, 28, '#e2e8f0');
  const px = (i) => 140 + i * 184, y = 340;
  for (let i = 0; i < 5; i++) { x.fillStyle = i < naaet ? '#34d399' : '#52628c'; x.fillRect(px(i), y - 4, 184, 8); }
  STOP.forEach((s, i) => {
    const ok = i < naaet, her = i === naaet;
    x.beginPath(); x.arc(px(i), y, 44, 0, 7); x.fillStyle = her ? '#fbbf24' : ok ? '#065f46' : '#1a2447'; x.fill();
    x.lineWidth = 5; x.strokeStyle = her ? '#fbbf24' : ok ? '#34d399' : '#7485b3'; x.stroke();
    x.lineCap = x.lineJoin = 'round'; x.lineWidth = 6;
    if (ok) { x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(px(i) - 17, y + 1); x.lineTo(px(i) - 5, y + 13); x.lineTo(px(i) + 18, y - 12); x.stroke(); }
    else skriv(her ? '!' : ukendt ? '?' : String(i + 1), px(i), y + 13, 36, her ? '#422006' : '#e2e8f0', 800, 80, true);
    skriv(s.navn, px(i), y + 84, 22, her ? '#fde68a' : '#e2e8f0', her ? 800 : 500, 178, true);
  });
  if (d.koder.length) skriv(`Codes: ${d.koder.join('  →  ')}`, 60, 510, 26, '#e2e8f0', 600);
  skriv('techfeedwatch.com/tools/why-wont-it-install', 60, 575, 22, '#cbd5e1', 500);
  return new Promise((ja, nej) => c.toBlob((b) => (b ? ja(b) : nej(new Error('billede'))), 'image/png'));
}
