// Forskningstjek (Jacobs ja 14/12-2026): henviser kladden til et studie, slås det op i OpenAlex (openalex.org):
// er det trukket tilbage, er det en preprint, og hvor meget er det citeret? Svaret kommer fra en database, ikke fra
// en model. Gratis og uden nøgle: opslag på ét studies nummer koster intet, og data er CC0 (også kommercielt).
// Kun studiets nummer sendes ud. Er OpenAlex nede, gemmes kladden som ellers - tjekket stopper aldrig noget.
const API = 'https://api.openalex.org/works/';
const FELTER = 'title,type,cited_by_count,is_retracted,publication_year';
const START = 'Studie trukket tilbage';

// Studiets nummer ud fra linket. null = ikke et studie, eller en side uden nummer i adressen (fx ieeexplore).
export function forskningsId(url) {
  let u; try { u = new URL(url); } catch { return null; }
  const vaert = u.hostname.replace(/^www\./, ''); let sti; try { sti = decodeURIComponent(u.pathname); } catch { return null; }
  let m;
  if (/(^|\.)arxiv\.org$/.test(vaert) && (m = sti.match(/^\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})/))) return `doi:10.48550/arxiv.${m[1]}`;
  if (vaert === 'pubmed.ncbi.nlm.nih.gov' && (m = sti.match(/^\/(\d+)/))) return `pmid:${m[1]}`;
  if (/(^|\.)ncbi\.nlm\.nih\.gov$/.test(vaert) && (m = sti.match(/\/(PMC\d+)/))) return `pmcid:${m[1]}`;
  if (vaert === 'nature.com' && (m = sti.match(/^\/articles\/([a-z]\d{5}-[\w-]+|nature\d+)/))) return `doi:10.1038/${m[1]}`;
  m = `${sti} ${u.searchParams.get('id') || ''}`.match(/\b(10\.\d{4,9}\/[^\s]+)/);
  return m ? `doi:${m[1].replace(/\/(full|abstract|pdf|epdf|meta)\/?$/, '').replace(/[/.,;]+$/, '').toLowerCase()}` : null;
}

export const erForskningsadvarsel = (a) => String(a).startsWith(START);

// null = kladden henviser ikke til studier med et nummer
export async function tjekForskning(markdown, { hent = fetch, log = console.log } = {}) {
  // Adressen må have parenteser i sig, som i doi.org/10.1016/S0140-6736(97)11096-0
  const ids = new Map();
  for (const [, url] of String(markdown).matchAll(/\]\((https?:\/\/(?:[^()\s]|\([^()\s]*\))+)\)/g)) {
    const id = forskningsId(url); if (id && !ids.has(id)) ids.set(id, url);
  }
  if (!ids.size) return null;
  const ud = { advarsler: [], studier: [], ukendte: 0, ikkeTjekket: 0 };
  for (const [id, url] of ids) {
    try {
      const r = await hent(`${API}${encodeURIComponent(id)}?select=${FELTER}`, { headers: { 'user-agent': 'techfeedwatch-robot/1.0' }, signal: AbortSignal.timeout(20000) });
      if (r.status === 404) { ud.ukendte++; continue; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      const s = { url, titel: String(j.title || id).slice(0, 200), aar: j.publication_year || null, citeret: j.cited_by_count || 0, preprint: j.type === 'preprint', trukket: j.is_retracted === true };
      ud.studier.push(s);
      if (s.trukket) ud.advarsler.push(`${START}: ${url} - fjern alt, der bygger på det, og linket til det. ("${s.titel}")`);
    } catch (e) { ud.ikkeTjekket++; log(`   forskningstjek: ${id} kunne ikke slås op (${String(e.message).slice(0, 80)})`); }
  }
  log(`   forskningstjek: ${ud.studier.length} studie(r) slået op, ${ud.advarsler.length} trukket tilbage`);
  return ud;
}
