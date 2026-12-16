// WebMCP-forsøget (16/12-2026, Jacobs ja). Værktøjer, som en AI-agent i læserens browser kan bruge
// på techfeedwatch.com i stedet for at klikke rundt: søg, list emner, læs en artikel, åbn en side.
// Registreres i src/components/AgentVaerktoejer.astro, kun hvis browseren har document.modelContext
// (Chrome 149+ med WebMCP slået til). Alt kører i browseren mod sitets egne filer. Ingen server, ingen pris.
//
// Logikken står her uden browser-afhængigheder, så test-agent-vaerktoejer.mjs kan køre den i node.

const STI = /^\/(video|tag|tools|glossary|guides|search|latest|library|trends|start-here|about|author)(\/|$)/;

// Kun sitets egne sider. En agent må aldrig få os til at hente eller åbne en fremmed adresse.
export function egenSti(url, origin) {
  try {
    if (!String(url || '').trim()) return null;
    const u = new URL(String(url), origin);
    if (u.origin !== origin) return null;
    if (u.pathname !== '/' && !STI.test(u.pathname)) return null;
    return u.pathname + u.search;
  } catch (e) {
    return null;
  }
}

const tal = (v, standard, min, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : standard;
};

// search_site: artikler og øvrige sider (værktøjer, ordbog, guides, emner) med den fælles søgeregel.
export function soeg({ query, limit } = {}, { artikler, sider, soegning, origin }) {
  const q = String(query || '').trim();
  if (!q) return { error: 'query is required, for example "quantum computing".' };
  const antal = tal(limit, 8, 1, 20);
  const artTekst = (v) => (v.title || '') + ' ' + (v.summary || '') + ' ' + (v.tags || []).join(' ');
  const sideTekst = (p) => p.title + ' ' + p.text + ' ' + p.type;
  const rigtige = artikler.filter((v) => !v.isShort);
  const m = soegning.matcher(q, sider.map(sideTekst).concat(rigtige.map(artTekst)));
  const art = rigtige.filter((v) => m(artTekst(v))).slice(0, antal).map((v) => ({
    title: v.title, url: origin + '/video/' + v.slug + '/', published: String(v.date || '').slice(0, 10),
    summary: v.summary || '', topics: v.tags || [],
  }));
  const andre = sider.filter((p) => m(sideTekst(p))).slice(0, 5).map((p) => ({
    title: p.title, type: p.type === 'Tools' ? 'Tool category' : p.type, url: origin + p.url, description: p.desc || '',
  }));
  return { query: q, articles: art, other_pages: andre };
}

// list_topics: de 18 emner med antal artikler.
export function emner({ artikler, sider, origin }) {
  const taelling = {};
  artikler.filter((v) => !v.isShort).forEach((v) => (v.tags || []).forEach((t) => { taelling[t] = (taelling[t] || 0) + 1; }));
  return {
    topics: sider.filter((p) => p.type === 'Topic').map((p) => ({ name: p.title, url: origin + p.url, articles: taelling[p.title] || 0 })),
  };
}

// read_article: artiklens tekst, faktaboks og kilder fra en hentet side (doc = DOMParser-dokument).
export function laesSide(doc, url) {
  const meta = (navn) => doc.querySelector(`meta[property="${navn}"], meta[name="${navn}"]`)?.getAttribute('content') || '';
  const tekst = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const dele = [...doc.querySelectorAll('.video-content')].map((el) => el.innerText || el.textContent).map((s) => String(s).replace(/\n{3,}/g, '\n\n').trim());
  const krop = dele.join('\n\n');
  const fakta = [...doc.querySelectorAll('.faktaboks li')].map(tekst).filter(Boolean);
  const kilder = [];
  doc.querySelectorAll('.video-content a[href^="http"]').forEach((a) => {
    const href = a.getAttribute('href');
    if (!kilder.some((k) => k.url === href)) kilder.push({ title: tekst(a), url: href });
  });
  // Datoer står i sidens JSON-LD (datePublished/dateModified), ikke i meta-tags.
  let udgivet = '', opdateret = '';
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
    const m1 = /"datePublished":"([0-9-]{10})/.exec(s.textContent || '');
    const m2 = /"dateModified":"([0-9-]{10})/.exec(s.textContent || '');
    if (m1 && !udgivet) udgivet = m1[1];
    if (m2 && !opdateret) opdateret = m2[1];
  });
  const MAKS = 12000;
  return {
    url,
    title: tekst(doc.querySelector('h1')) || meta('og:title'),
    description: meta('description'),
    published: udgivet,
    updated: opdateret,
    key_facts: fakta,
    text: krop.length > MAKS ? krop.slice(0, MAKS) + ' […]' : krop,
    truncated: krop.length > MAKS,
    sources: kilder.slice(0, 40),
  };
}
