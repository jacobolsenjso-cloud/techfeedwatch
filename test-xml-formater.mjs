// node test-xml-formater.mjs - logikken bag /tools/xml-formatter (src/lib/xml-formater.mjs, 11/12-2026).
import { lesXml, formaterXml, minificerXml, taelElementer } from './src/lib/xml-formater.mjs';
let fejl = 0;
const t = (navn, f, v) => { const ok = JSON.stringify(f) === JSON.stringify(v); if (!ok) fejl++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(f)}\n     ville ${JSON.stringify(v)}`}`); };
const fejlAf = (s) => { const f = lesXml(s).fejl; return f && [f.besked, f.linje, f.kol]; };

// Formatering
t('simpelt træ', formaterXml('<a><b>1</b><c/></a>').resultat, '<a>\n  <b>1</b>\n  <c/>\n</a>\n');
t('4 mellemrum', formaterXml('<a><b/></a>', '    ').resultat, '<a>\n    <b/>\n</a>\n');
t('tab', formaterXml('<a><b/></a>', '\t').resultat, '<a>\n\t<b/>\n</a>\n');
t('deklaration og kommentar bevares', formaterXml('<?xml version="1.0"?><!-- hej --><a/>').resultat, '<?xml version="1.0"?>\n<!-- hej -->\n<a/>\n');
t('attributter med begge citattegn', formaterXml(`<a  x="1"   y='2'/>`).resultat, `<a x="1" y='2'/>\n`);
t('tekst trimmes i et blad', formaterXml('<a>\n   hej  \n</a>').resultat, '<a>hej</a>\n');
t('blandet indhold bevares præcis', formaterXml('<r><p>Hi <b>du</b> der</p></r>').resultat, '<r>\n  <p>Hi <b>du</b> der</p>\n</r>\n');
t('xml:space="preserve" bevares', formaterXml('<r><pre xml:space="preserve">  a\n b </pre></r>').resultat, '<r>\n  <pre xml:space="preserve">  a\n b </pre>\n</r>\n');
t('CDATA i et blad', formaterXml('<a><![CDATA[x < y]]></a>').resultat, '<a><![CDATA[x < y]]></a>\n');
t('DOCTYPE med intern del', formaterXml('<!DOCTYPE a [<!ENTITY e "x>">]><a>&e;</a>').resultat, '<!DOCTYPE a [<!ENTITY e "x>">]>\n<a>&e;</a>\n');
t('BOM i starten er ok', lesXml('﻿<?xml version="1.0"?><a/>').fejl, null);
t('unicode-navne', formaterXml('<ø:år ü="1"/>').resultat, '<ø:år ü="1"/>\n');

// Minificering
t('minify', minificerXml('<a>\n  <b> x </b>\n  <!-- c -->\n</a>').resultat, '<a><b> x </b></a>');
t('minify beholder kommentarer på ønske', minificerXml('<a> <!--c--> </a>', { fjernKommentarer: false }).resultat, '<a><!--c--></a>');
t('elementer tælles', taelElementer('<a><b/><c><d/></c></a>'), 4);

// Fejl med linje og kolonne
t('forkert sluttag', fejlAf('<a>\n<b></c></a>'), ['</c> does not match <b> opened on line 2.', 2, 4]);
t('aldrig lukket', fejlAf('<a><b></b>'), ['<a> is never closed.', 1, 1]);
t('to rodelementer', fejlAf('<a/><b/>'), ['Only one root element is allowed.', 1, 5]);
t('tekst uden for roden', fejlAf('<a/>\nhej'), ['Text is not allowed outside the root element.', 2, 1]);
t('løst &', fejlAf('<a>Tom & Jerry</a>'), ['A bare & must be written as &amp; in XML.', 1, 8]);
t('entiteter er ok', lesXml('<a>&amp;&#38;&#x26;&lt;</a>').fejl, null);
t('attribut uden citat', fejlAf('<a x=1/>'), ['The value of x must be in quotes.', 1, 6]);
t('dobbelt attribut', fejlAf('<a x="1" x="2"/>'), ['The attribute x appears twice in <a>.', 1, 10]);
t('< i attribut', fejlAf('<a x="<"/>'), ['A < inside an attribute value must be written as &lt;.', 1, 7]);
t('xml-deklaration ikke først', fejlAf(' <?xml version="1.0"?><a/>'), ['The <?xml ...?> declaration must be at the very start of the document.', 1, 2]);
t('åben kommentar', fejlAf('<a><!-- x</a>'), ['This comment is never closed with -->.', 1, 4]);
t('slut-tag uden start', fejlAf('</a>'), ['</a> closes a tag that was never opened.', 1, 1]);
t('tomt input', fejlAf('   '), ['No root element found.', 1, 4]);
t('løst <', fejlAf('<a>1 < 2</a>'), ['A < must start a tag. Write &lt; for a literal <.', 1, 6]);
t('mangler mellemrum mellem attributter', fejlAf('<a x="1"y="2"/>'), ['Put a space between the attributes in <a>.', 1, 9]);

console.log(fejl ? `\n${fejl} FEJL` : '\nAlle tests OK');
process.exit(fejl ? 1 : 0);
