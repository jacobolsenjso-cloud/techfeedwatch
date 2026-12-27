// Tidslinjen på /tools/website-history-checker (27/12-2026). Vandret på PC og lodret på mobil. Tegnes som SVG, så teksten er skarp.
// Søjlen vokser fra domænets fødsel til i dag (CSS, slået fra ved "reduceret bevægelse"). Alt står også som tekst på siden.
import { aarstal, startAar, milepaele, begivenheder, fordel } from './domaene-historie.mjs';

const NS = 'http://www.w3.org/2000/svg';
const lav = (navn, felter, tekst) => { const e = document.createElementNS(NS, navn); for (const [k, v] of Object.entries(felter)) e.setAttribute(k, String(v)); if (tekst !== undefined) e.textContent = tekst; return e; };
const kortDato = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric' });

export function lavTidslinje(boks) {
  let sidst = null, bredde = 0;
  function tegn(r, idag, nyt) {
    const b = Math.floor(boks.clientWidth);
    if (!b) return;
    bredde = b;
    const vandret = b >= 860;
    const start = startAar(r.oprettet), slut = aarstal(idag);
    const L = vandret ? b : 600, H = vandret ? 210 : L;
    const kant = vandret ? [60, 70] : [34, 34], akse = vandret ? 100 : Math.max(122, Math.round(b * 0.4));
    const plads = (aar) => kant[0] + ((aar - start) / (slut - start)) * (L - kant[0] - kant[1]);
    const pkt = (langs, tvaers) => (vandret ? [langs, tvaers] : [tvaers, langs]);
    const svg = lav('svg', { viewBox: `0 0 ${b} ${H}`, width: b, height: H, class: 'th-svg' });
    const linje = (a1, t1, a2, t2, klasse, mere = {}) => { const [x1, y1] = pkt(a1, t1), [x2, y2] = pkt(a2, t2); svg.append(lav('line', { x1, y1, x2, y2, class: klasse, ...mere })); };

    // Aksen med et mærke for hvert femte år
    linje(kant[0], akse, L - kant[1], akse, 'th-akse');
    for (let y = Math.ceil(start / 5) * 5; y < slut; y += 5) linje(plads(y), akse - 5, plads(y), akse + 5, 'th-streg');

    // Domænets levetid
    const foedt = plads(aarstal(r.oprettet)), nu = plads(slut);
    linje(Math.min(foedt, nu - 2), akse, nu, akse, 'th-liv', { pathLength: 1 });

    const skilt = (steder, side, luft, min, maks, punkter, klasse) => {
      fordel(steder, luft, min, maks).forEach((p, i) => {
        const [oeverst, nederst, dato] = punkter[i];
        const g = lav('g', { class: klasse, style: `--th:${Math.max(0, Math.min(1, (steder[i] - foedt) / Math.max(1, nu - foedt))).toFixed(3)}` });
        const fjern = akse + side * (vandret ? 44 : 30), [x1, y1] = pkt(steder[i], akse + side * 9), [x2, y2] = pkt(p, fjern);
        g.append(lav('path', { d: `M${x1} ${y1}L${x2} ${y2}`, class: 'th-snor' }));
        const [cx, cy] = pkt(steder[i], akse);
        g.append(lav('circle', { cx, cy, r: klasse === 'th-mil' ? 4 : 8, class: 'th-prik' }));
        if (vandret) {
          const y = side < 0 ? fjern - 26 : fjern + 20;
          g.append(lav('text', { x: p, y, 'text-anchor': 'middle', class: 'th-navn' }, oeverst), lav('text', { x: p, y: y + 18, 'text-anchor': 'middle', class: 'th-aar' }, nederst));
        } else {
          const x = fjern + side * 6;
          g.append(lav('text', { x, y: p - 2, 'text-anchor': side < 0 ? 'end' : 'start', class: 'th-navn' }, oeverst), lav('text', { x, y: p + 15, 'text-anchor': side < 0 ? 'end' : 'start', class: 'th-aar' }, nederst));
        }
        if (dato) g.append(lav('title', {}, dato));
        svg.append(g);
      });
    };
    const mil = milepaele(start), beg = begivenheder(r, idag);
    const kort = { 'The web goes public': vandret ? 'The web goes public' : 'Public web' };
    skilt(mil.map(([d]) => plads(aarstal(d))), -1, vandret ? 74 : 40, vandret ? 66 : 20, vandret ? L - 40 : L - 24, mil.map(([d, n]) => [kort[n] || n, d.slice(0, 4)]), 'th-mil');
    skilt(beg.map(([d]) => plads(aarstal(d))), 1, vandret ? 176 : 46, vandret ? 70 : 24, vandret ? L - 66 : L - 24, beg.map(([d, n]) => [vandret ? n : n.replace('Moved to a new registrar', 'New registrar'), kortDato(d)]), 'th-beg');
    svg.setAttribute('data-nyt', nyt ? '1' : '0');
    boks.replaceChildren(svg);
  }
  new ResizeObserver(() => { if (sidst && Math.floor(boks.clientWidth) !== bredde) tegn(...sidst, false); }).observe(boks);
  return { vis(r, idag) { sidst = [r, idag]; tegn(r, idag, true); }, ryd() { sidst = null; boks.replaceChildren(); } };
}
