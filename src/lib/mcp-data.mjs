// Data til MCP-serveren (functions/mcp.js, 16/12-2026, Jacobs ja). Bygges som statiske JSON-filer under
// /mcp-data/, så serveren kun læser færdige filer og holder sig inden for Cloudflares gratis CPU-tid.
// Kun artikler Google må se (ikke noindex, ikke Shorts) kommer med: AI'er får det samme, som sitet står inde for.

// Markdown til ren tekst. Links bliver til deres tekst (CLAUDE.md: [tekst](/video/x) vises som "tekst").
// HTML fjernes, indtil intet mere ændrer sig, og et "<" foran et bogstav, "!", "/" eller "?" fjernes til sidst.
// Ellers kunne "<scr<script>ipt>" blive til "<script>" (CodeQL, PR 38). "x < 5" bliver stående.
function utenHtml(s) {
  let foer;
  do { foer = s; s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^<>]*>/g, ''); } while (s !== foer);
  return s.replace(/<(?=[a-zA-Z!\/?])/g, '');
}

export function renTekst(md) {
  return utenHtml(String(md || '').replace(/\r/g, ''))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Brødtekst og kildeliste fra artiklens markdown (kilderne står under "## Sources").
export function delArtikel(md) {
  const [krop, kilder = ''] = String(md || '').split(/^## Sources\s*$/m);
  const liste = [];
  for (const m of kilder.matchAll(/^\s*[-*] \[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gm)) {
    if (!liste.some((k) => k.url === m[2])) liste.push({ title: m[1].trim(), url: m[2] });
  }
  return { tekst: renTekst(krop), kilder: liste };
}

export const slugAf = (fil) => String(fil).split('/').pop().replace(/\.md$/, '');
export const dato = (d) => (d ? String(d instanceof Date ? d.toISOString() : d).slice(0, 10) : '');
