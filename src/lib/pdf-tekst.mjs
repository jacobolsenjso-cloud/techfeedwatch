// Læser teksten i en PDF side for side (27/12-2026) med Mozillas pdf.js (pdfjs-dist, Apache-2.0).
// pdf-lib, som Merge og Split PDF bruger, kan ikke læse tekst. Biblioteket gives ind som parameter, så siden
// først henter det, når brugeren vælger en PDF, og testen kan bruge samme kode i Node.

// pdf.js giver stumper med placering. Et lille hævet tal (fodnote) skilles fra, så "2019" + "12" ikke bliver "201912".
export const samlSide = (stumper) => {
  let ud = '', sidst = null;
  for (const s of stumper) {
    if (typeof s.str !== 'string') continue;
    if (sidst && s.str.trim() && s.height && sidst.height && /\S$/.test(ud)) {
      const mindre = Math.min(s.height, sidst.height) / Math.max(s.height, sidst.height) < 0.8;
      const forskudt = Math.abs((s.transform?.[5] ?? 0) - (sidst.transform?.[5] ?? 0)) > 0.5;
      if (mindre && forskudt) ud += ' ';
    }
    ud += s.str + (s.hasEOL ? '\n' : '');
    if (s.str.trim()) sidst = s;
  }
  return ud;
};

// Giver { sider, tomme, ulaeselig }. tomme = sider uden tekst (typisk scannede billeder).
// ulaeselig = skrifttypen mangler oversættelsen fra tegn til bogstaver, så teksten er volapyk.
export const laesPdf = async (pdfjs, data, meld = () => {}) => {
  const opgave = pdfjs.getDocument({ data, verbosity: 0 });
  try {
    const dok = await opgave.promise;
    const sider = [];
    for (let i = 1; i <= dok.numPages; i++) {
      const side = await dok.getPage(i);
      sider.push(samlSide((await side.getTextContent()).items));
      side.cleanup();
      meld(i, dok.numPages);
    }
    const alt = sider.join('').replace(/\s/g, '');
    const skidt = (alt.match(/[\ue000-\uf8ff\ufffd\u0000-\u001f]/g) || []).length;
    return { sider, tomme: sider.filter((s) => s.replace(/\s/g, '').length < 5).length, ulaeselig: skidt > alt.length * 0.1 };
  } finally {
    await opgave.destroy();
  }
};
