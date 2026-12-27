// Siden /tools/free-alternatives (Jacobs ja 13/12-2026: "skjult værktøjskasse").
// Hvert punkt peger på et værktøj i tools.ts via slug: titel, ikon og beskrivelse hentes derfra,
// så siden aldrig siger noget andet end værktøjet selv. Et ukendt slug stopper buildet.
// "instead" er kendte sider, der løser samme opgave. Ingen påstande om deres priser eller vilkår.
import { TOOLS, type Tool } from './tools';

export interface Alternative {
  slug: string;
  /** Kendte sider eller apps, der løser samme opgave */
  instead: string[];
  /** Hvad vores værktøj gør anderledes - kun det, værktøjets egen side lover */
  edge: string;
}

export interface AlternativeGroup {
  id: string;
  heading: string;
  items: Alternative[];
}

export const ALTERNATIVE_GROUPS: AlternativeGroup[] = [
  {
    id: 'pdf-and-images',
    heading: 'PDF and image tools',
    items: [
      { slug: 'merge-pdf', instead: ['Smallpdf', 'iLovePDF'], edge: 'Merges in your browser. The files are never uploaded.' },
      { slug: 'split-pdf', instead: ['Smallpdf', 'iLovePDF'], edge: 'Splits in your browser. The files are never uploaded.' },
      { slug: 'image-compressor', instead: ['TinyPNG', 'Squoosh'], edge: 'Resizes, compresses and converts to JPG, PNG or WebP without uploading the image.' },
      { slug: 'image-to-base64', instead: ['base64-image.de'], edge: 'Gives ready-to-copy HTML and CSS snippets for the data URI.' },
      { slug: 'code-to-image', instead: ['Carbon', 'ray.so'], edge: 'Syntax colours, a window frame and a gradient background, saved as PNG.' },
    ],
  },
  {
    id: 'developer',
    heading: 'Developer tools',
    items: [
      { slug: 'regex-tester', instead: ['regex101'], edge: 'Live highlighted matches, capture groups, flags and a replace preview for JavaScript regex.' },
      { slug: 'command-explainer', instead: ['explainshell'], edge: 'Explains every flag, pipe and redirect, and warns about risky commands.' },
      { slug: 'json-formatter', instead: ['JSONFormatter.org', 'JSONLint'], edge: 'Formats, minifies and validates with instant error messages.' },
      { slug: 'xml-formatter', instead: ['Code Beautify', 'FreeFormatter'], edge: 'Pretty prints, minifies and validates, with the exact line and column of any error.' },
      { slug: 'css-formatter', instead: ['Code Beautify', 'CSS Beautifier'], edge: 'Handles @media and nesting, and finds a missing brace by line.' },
      { slug: 'text-diff', instead: ['Diffchecker'], edge: 'Shows added, removed and changed lines side by side.' },
      { slug: 'encoder-decoder', instead: ['base64decode.org', 'urlencoder.org'], edge: 'Base64 and URL encoding in one place, with full UTF-8 support.' },
    ],
  },
  {
    id: 'writing',
    heading: 'Writing and text tools',
    items: [
      { slug: 'word-counter', instead: ['WordCounter.net'], edge: 'Words, characters, sentences, paragraphs and reading time, live as you type.' },
      { slug: 'readability-checker', instead: ['Hemingway Editor'], edge: 'Flesch Reading Ease and grade level for any text you paste.' },
      { slug: 'case-converter', instead: ['ConvertCase'], edge: 'Also converts to camelCase, snake_case and kebab-case for code.' },
      { slug: 'remove-duplicate-lines', instead: ['TextFixer'], edge: 'You decide whether capitalisation and stray spaces count as a difference.' },
      { slug: 'sort-list', instead: ['TextFixer'], edge: 'Sorts A-Z, by number or length, or shuffles with a genuinely even random order.' },
    ],
  },
  {
    id: 'security',
    heading: 'Security and privacy',
    items: [
      { slug: 'password-leak-checker', instead: ['Have I Been Pwned (password search)'], edge: 'Uses the same Pwned Passwords data. Only the first 5 characters of the password hash leave your browser.' },
      { slug: 'password-generator', instead: ['1Password and Bitwarden password generators'], edge: 'Cryptographically secure passwords, plus a strength check for one you already use.' },
    ],
  },
  {
    id: 'seo',
    heading: 'SEO tools',
    items: [
      { slug: 'serp-preview', instead: ['Yoast SEO snippet preview'], edge: 'Previews the Google result and generates the meta tags, without a WordPress plugin.' },
      { slug: 'open-graph-generator', instead: ['metatags.io'], edge: 'Generates og: and Twitter Card tags with a live social preview.' },
      { slug: 'schema-generator', instead: ['TechnicalSEO.com Schema Markup Generator'], edge: 'Eight JSON-LD types, with missing Google fields flagged as you type.' },
      { slug: 'hreflang-generator', instead: ['Aleyda Solis’ hreflang tags generator'], edge: 'Adds x-default and catches invalid language and region codes.' },
      { slug: 'utm-builder', instead: ['Google’s Campaign URL Builder'], edge: 'Builds trackable campaign links for Google Analytics.' },
      { slug: 'xml-sitemap-generator', instead: ['XML-Sitemaps.com'], edge: 'Turns a list of URLs into a de-duplicated, escaped sitemap.xml, split at 50,000 URLs.' },
    ],
  },
  {
    id: 'media-and-money',
    heading: 'Media and money',
    items: [
      { slug: 'subtitle-converter', instead: ['Subtitle Tools'], edge: 'Converts SRT to WebVTT and back in your browser.' },
      { slug: 'contrast-checker', instead: ['WebAIM Contrast Checker'], edge: 'Checks text and background colours against WCAG AA and AAA.' },
      { slug: 'ai-token-calculator', instead: ['OpenAI Tokenizer'], edge: 'Estimates tokens and cost across GPT, Claude and Gemini, with dated official prices.' },
      { slug: 'loan-calculator', instead: ['Calculator.net loan calculator'], edge: 'Monthly payment, total interest and total cost of a fixed-rate loan.' },
      { slug: 'percentage-calculator', instead: ['Calculator.net percentage calculator'], edge: 'Also works backwards from a total and shows what a headline return actually means.' },
    ],
  },
];

const BY_SLUG = new Map(TOOLS.map((t) => [t.slug, t]));

export function resolvedGroups(): { id: string; heading: string; items: (Alternative & { tool: Tool })[] }[] {
  return ALTERNATIVE_GROUPS.map((g) => ({
    ...g,
    items: g.items.map((a) => {
      const tool = BY_SLUG.get(a.slug);
      if (!tool) throw new Error(`alternatives.ts: unknown tool slug "${a.slug}"`);
      return { ...a, tool };
    }),
  }));
}

export const ALTERNATIVES_COUNT = ALTERNATIVE_GROUPS.reduce((n, g) => n + g.items.length, 0);
