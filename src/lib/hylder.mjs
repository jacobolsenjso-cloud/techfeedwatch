// Sitets seks hylder ét sted (Jacobs ja 13/12-2026). Læses af Shelves-menuen (alle sider) og bogreolen (forsiden).
// En hylde er kun en gruppe af emner - den har ikke sin egen side, og ingen adresser er ændret.
// test-hylder.mjs sikrer, at alle emner i emner.mjs står på præcis én hylde, og at værktøjerne findes.
import { kunAabne, tilEmneside } from './aabne-artikler.mjs';

export const HYLDER = [
  { navn: 'AI & automation', emner: ['AI & Tech', 'AI Agents', 'Automation', 'AI Video'], vaerktoej: 'ai-token-calculator' },
  { navn: 'Money & markets', emner: ['Fintech', 'Crypto', 'Business & Money', 'Investing & Trading'], vaerktoej: 'crypto-profit-calculator' },
  { navn: 'Code & security', emner: ['Coding', 'Cybersecurity'], vaerktoej: 'password-leak-checker' },
  { navn: 'Hardware & gadgets', emner: ['Hardware & Chips', 'PC Building & Gaming', 'Smartphones & Gadgets', 'AR & VR'], vaerktoej: 'local-ai-calculator' },
  { navn: 'Quantum & robotics', emner: ['Quantum Computing', 'Robotics'], vaerktoej: 'quantum-speedup-calculator' },
  { navn: 'SEO & productivity', emner: ['SEO', 'Productivity'], vaerktoej: 'keyword-idea-generator' },
];

export const slugAf = (v) => v.file.split(/[\\/]/).pop().replace(/\.md$/, '');
export const maerker = (v) => [v.frontmatter.tags || v.frontmatter.tag || []].flat().filter(Boolean);
const nyesteFoerst = (a, b) => new Date(b.frontmatter.date).valueOf() - new Date(a.frontmatter.date).valueOf();

// Åbne artikler, hvis FØRSTE mærke er et af emnerne, nyeste først. Det første mærke er artiklens hovedemne,
// så en hylde ikke viser en artikel, der kun strejfer emnet.
export const hovedartikler = (videos, emner) =>
  kunAabne(videos).filter((v) => !v.frontmatter.isShort && emner.includes(maerker(v)[0])).sort(nyesteFoerst);

// Et emnes artikler til bogreolen: hovedemnet først, derefter dem der har emnet som 2. mærke.
// antal = det samme tal, som emnesiden viser.
export function emneartikler(videos, emne) {
  const medEmnet = videos.filter((v) => maerker(v).includes(emne)).sort(nyesteFoerst);
  const primaere = hovedartikler(medEmnet, [emne]);
  const resten = kunAabne(medEmnet).filter((v) => !v.frontmatter.isShort && !primaere.includes(v));
  return { antal: tilEmneside(medEmnet).length, artikler: [...primaere, ...resten] };
}

// Emnefarven gjort så mørk, at hvid tekst på bogryggen har mindst 5,2:1 i kontrast (WCAG AA kræver 4,5:1).
const lys = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export function rygfarve(hex) {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  while (1.05 / (lys(rgb) + 0.05) < 5.2) rgb = rgb.map((v) => Math.round(v * 0.96));
  return `rgb(${rgb.join(' ')})`;
}
