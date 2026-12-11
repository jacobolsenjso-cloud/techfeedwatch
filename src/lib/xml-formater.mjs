// Logikken bag /tools/xml-formatter (Jacobs ja 11/12-2026). Ren JS uden DOM, så den kan testes
// i Node (test-xml-formater.mjs). Læser XML til et træ, finder fejl med linje og kolonne,
// og skriver træet ud igen pænt eller minificeret. Intet sendes nogen steder.
//
// Bevidst forsigtig: et element med blandet indhold (tekst og tags side om side, som i XHTML
// <p>Hi <b>du</b></p>) eller xml:space="preserve" skrives præcis som i kilden, fordi nye
// mellemrum dér ville ændre selve teksten.

export const GRAENSER = { tegn: 1_000_000 };

const NAVN = /^[\p{L}_:][\p{L}\p{N}_:.\-·]*/u;
const ENTITET = /^&(?:[\p{L}_:][\p{L}\p{N}_:.\-]*|#\d+|#x[0-9a-fA-F]+);/u;

export function position(src, i) {
  let linje = 1, start = 0;
  for (let j = 0; j < i && j < src.length; j++) if (src[j] === '\n') { linje++; start = j + 1; }
  return { linje, kol: i - start + 1 };
}

class XmlFejl extends Error {
  constructor(besked, i) { super(besked); this.i = i; }
}

// Returnerer { noder, fejl }. fejl = { besked, linje, kol } eller null.
export function lesXml(src) {
  if (src.length > GRAENSER.tegn) return { noder: [], fejl: { besked: `The input is over ${GRAENSER.tegn.toLocaleString('en-US')} characters.`, linje: 1, kol: 1 } };
  try {
    return { noder: parse(src), fejl: null };
  } catch (e) {
    if (!(e instanceof XmlFejl)) throw e;
    return { noder: [], fejl: { besked: e.message, ...position(src, e.i) } };
  }
}

function parse(src) {
  const rod = { type: 'rod', children: [] };
  const stak = [rod];
  let i = src.charCodeAt(0) === 0xfeff ? 1 : 0;
  const start0 = i;
  let rodElementer = 0;
  const top = () => stak[stak.length - 1];
  const tilfoej = (n) => {
    if (stak.length === 1 && n.type === 'element') {
      if (++rodElementer > 1) throw new XmlFejl('Only one root element is allowed.', n.start);
    }
    top().children.push(n);
  };
  const find = (tekst, fra, besked, ved) => {
    const j = src.indexOf(tekst, fra);
    if (j < 0) throw new XmlFejl(besked, ved);
    return j + tekst.length;
  };

  while (i < src.length) {
    if (src[i] !== '<') {
      const j = src.indexOf('<', i);
      const slut = j < 0 ? src.length : j;
      const tekst = src.slice(i, slut);
      tjekTekst(tekst, i);
      if (stak.length === 1 && tekst.trim()) throw new XmlFejl('Text is not allowed outside the root element.', i + tekst.search(/\S/));
      top().children.push({ type: 'tekst', raw: tekst, start: i, end: slut });
      i = slut;
      continue;
    }
    if (src.startsWith('<!--', i)) {
      const slut = find('-->', i + 4, 'This comment is never closed with -->.', i);
      top().children.push({ type: 'kommentar', raw: src.slice(i, slut), start: i, end: slut });
      i = slut;
    } else if (src.startsWith('<![CDATA[', i)) {
      if (stak.length === 1) throw new XmlFejl('CDATA is only allowed inside an element.', i);
      const slut = find(']]>', i + 9, 'This CDATA section is never closed with ]]>.', i);
      top().children.push({ type: 'cdata', raw: src.slice(i, slut), start: i, end: slut });
      i = slut;
    } else if (/^<!DOCTYPE\b/i.test(src.slice(i, i + 10))) {
      if (stak.length > 1 || rodElementer) throw new XmlFejl('The DOCTYPE must come before the root element.', i);
      const slut = doctypeSlut(src, i);
      top().children.push({ type: 'doctype', raw: src.slice(i, slut), start: i, end: slut });
      i = slut;
    } else if (src.startsWith('<?', i)) {
      const slut = find('?>', i + 2, 'This processing instruction is never closed with ?>.', i);
      const raw = src.slice(i, slut);
      if (/^<\?xml[\s?]/i.test(raw) && i !== start0) throw new XmlFejl('The <?xml ...?> declaration must be at the very start of the document.', i);
      top().children.push({ type: 'pi', raw, start: i, end: slut });
      i = slut;
    } else if (src.startsWith('</', i)) {
      const m = NAVN.exec(src.slice(i + 2));
      if (!m) throw new XmlFejl('A closing tag needs a name, like </item>.', i);
      let j = i + 2 + m[0].length;
      while (/\s/.test(src[j] || '')) j++;
      if (src[j] !== '>') throw new XmlFejl(`The closing tag </${m[0]}> is missing its >.`, j);
      const aaben = top();
      if (aaben.type !== 'element') throw new XmlFejl(`</${m[0]}> closes a tag that was never opened.`, i);
      if (aaben.navn !== m[0]) {
        const { linje } = position(src, aaben.start);
        throw new XmlFejl(`</${m[0]}> does not match <${aaben.navn}> opened on line ${linje}.`, i);
      }
      aaben.end = j + 1;
      stak.pop();
      i = j + 1;
    } else {
      const el = laesStartTag(src, i);
      tilfoej(el);
      i = el.tagSlut;
      if (!el.selvlukket) stak.push(el);
      else el.end = el.tagSlut;
    }
  }
  if (stak.length > 1) {
    const el = top();
    throw new XmlFejl(`<${el.navn}> is never closed.`, el.start);
  }
  if (!rodElementer) throw new XmlFejl('No root element found.', src.length);
  return rod.children;
}

function tjekTekst(tekst, offset) {
  let k = tekst.indexOf('&');
  while (k >= 0) {
    if (!ENTITET.test(tekst.slice(k, k + 40))) throw new XmlFejl('A bare & must be written as &amp; in XML.', offset + k);
    k = tekst.indexOf('&', k + 1);
  }
  const gt = tekst.indexOf(']]>');
  if (gt >= 0) throw new XmlFejl('The text ]]> is not allowed outside CDATA.', offset + gt);
}

function doctypeSlut(src, i) {
  let j = i + 9, dybde = 0, citat = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (citat) { if (c === citat) citat = null; continue; }
    if (c === '"' || c === "'") citat = c;
    else if (c === '[') dybde++;
    else if (c === ']') dybde--;
    else if (c === '>' && dybde <= 0) return j + 1;
  }
  throw new XmlFejl('The DOCTYPE is never closed with >.', i);
}

function laesStartTag(src, i) {
  const m = NAVN.exec(src.slice(i + 1));
  if (!m) throw new XmlFejl('A < must start a tag. Write &lt; for a literal <.', i);
  const navn = m[0];
  let j = i + 1 + navn.length;
  const attrs = [];
  const set = new Set();
  for (;;) {
    const foer = j;
    while (/\s/.test(src[j] || '')) j++;
    if (j >= src.length) throw new XmlFejl(`The tag <${navn}> is never closed with >.`, i);
    if (src[j] === '>') return { type: 'element', navn, attrs, children: [], selvlukket: false, start: i, tagSlut: j + 1 };
    if (src.startsWith('/>', j)) return { type: 'element', navn, attrs, children: [], selvlukket: true, start: i, tagSlut: j + 2 };
    if (j === foer) throw new XmlFejl(`Put a space between the attributes in <${navn}>.`, j);
    const a = NAVN.exec(src.slice(j));
    if (!a) throw new XmlFejl(`Unexpected "${src[j]}" in the tag <${navn}>.`, j);
    const aNavn = a[0];
    if (set.has(aNavn)) throw new XmlFejl(`The attribute ${aNavn} appears twice in <${navn}>.`, j);
    set.add(aNavn);
    j += aNavn.length;
    while (/\s/.test(src[j] || '')) j++;
    if (src[j] !== '=') throw new XmlFejl(`The attribute ${aNavn} needs a value, like ${aNavn}="..."`, j);
    j++;
    while (/\s/.test(src[j] || '')) j++;
    const q = src[j];
    if (q !== '"' && q !== "'") throw new XmlFejl(`The value of ${aNavn} must be in quotes.`, j);
    const slut = src.indexOf(q, j + 1);
    if (slut < 0) throw new XmlFejl(`The value of ${aNavn} is never closed with ${q}.`, j);
    const vaerdi = src.slice(j + 1, slut);
    const lt = vaerdi.indexOf('<');
    if (lt >= 0) throw new XmlFejl(`A < inside an attribute value must be written as &lt;.`, j + 1 + lt);
    tjekTekst(vaerdi, j + 1);
    attrs.push({ navn: aNavn, vaerdi, q });
    j = slut + 1;
  }
}

const tomTekst = (n) => n.type === 'tekst' && !n.raw.trim();
const aabenTag = (el) => `<${el.navn}${el.attrs.map((a) => ` ${a.navn}=${a.q}${a.vaerdi}${a.q}`).join('')}`;

function bevar(el) {
  if (el.attrs.some((a) => a.navn === 'xml:space' && a.vaerdi === 'preserve')) return true;
  const boern = el.children.filter((n) => !tomTekst(n));
  return boern.length > 1 && boern.some((n) => n.type === 'tekst' || n.type === 'cdata');
}

// indryk: '  ', '    ' eller '\t'. Returnerer den formaterede tekst.
export function formaterXml(src, indryk = '  ') {
  const { noder, fejl } = lesXml(src);
  if (fejl) return { fejl };
  const ud = [];
  const skriv = (n, d) => {
    const pad = indryk.repeat(d);
    if (n.type === 'tekst') {
      if (!tomTekst(n)) n.raw.trim().split('\n').forEach((l) => ud.push(pad + l.trim()));
    } else if (n.type !== 'element') {
      ud.push(pad + n.raw);
    } else if (n.selvlukket) {
      ud.push(pad + aabenTag(n) + '/>');
    } else if (bevar(n)) {
      ud.push(pad + src.slice(n.start, n.end));
    } else {
      const boern = n.children.filter((b) => !tomTekst(b));
      const t = boern[0];
      if (!boern.length) ud.push(pad + aabenTag(n) + `></${n.navn}>`);
      else if (boern.length === 1 && (t.type === 'tekst' || t.type === 'cdata') && !t.raw.trim().includes('\n')) {
        ud.push(pad + aabenTag(n) + '>' + t.raw.trim() + `</${n.navn}>`);
      } else {
        ud.push(pad + aabenTag(n) + '>');
        boern.forEach((b) => skriv(b, d + 1));
        ud.push(pad + `</${n.navn}>`);
      }
    }
  };
  noder.forEach((n) => skriv(n, 0));
  return { resultat: ud.join('\n') + '\n' };
}

// Fjerner mellemrum mellem tags (kun tekst, der er rene mellemrum) og evt. kommentarer.
// Tekst med indhold bevares tegn for tegn.
export function minificerXml(src, { fjernKommentarer = true } = {}) {
  const { noder, fejl } = lesXml(src);
  if (fejl) return { fejl };
  let ud = '';
  const skriv = (n) => {
    if (n.type === 'tekst') { if (!tomTekst(n)) ud += n.raw; }
    else if (n.type === 'kommentar') { if (!fjernKommentarer) ud += n.raw; }
    else if (n.type !== 'element') ud += n.raw;
    else if (n.selvlukket) ud += aabenTag(n) + '/>';
    else if (bevar(n)) ud += src.slice(n.start, n.end);
    else { ud += aabenTag(n) + '>'; n.children.forEach(skriv); ud += `</${n.navn}>`; }
  };
  noder.forEach(skriv);
  return { resultat: ud };
}

export function taelElementer(src) {
  const { noder, fejl } = lesXml(src);
  if (fejl) return 0;
  let antal = 0;
  const gaa = (n) => { if (n.type === 'element') { antal++; n.children.forEach(gaa); } };
  noder.forEach(gaa);
  return antal;
}
