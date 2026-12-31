// Færdige CLAUDE.md- og SKILL.md-filer (/tools/claude-md-templates/, Jacobs ja 31/12-2026).
// Teksterne ligger i src/skabeloner/<id>.md. Siden viser dem, og /ai-files/<id>.md er samme fil til download.
// Krav til hver fil (test-skabeloner.mjs): ingen problemer, advarsler eller advarselstegn i vores egen CLAUDE.md-tjekker.
// Steder og grænser er læst i Anthropics docs på datoen herunder (memory, skills og claude.com/docs/skills/how-to).
export const LAEST = '2026-12-31';
export const DOCS = {
  memory: 'https://code.claude.com/docs/en/memory',
  skills: 'https://code.claude.com/docs/en/skills',
  app: 'https://claude.com/docs/skills/how-to',
};

const projekt = 'the main folder of your project';
const skill = (id) => `.claude/skills/${id}/ in your project`;
export const SKABELONER = [
  { id: 'starter', fil: 'CLAUDE.md', titel: 'Any project', hvad: 'A short start for any kind of project. Pick this one if you are not sure.', sted: projekt },
  { id: 'website', fil: 'CLAUDE.md', titel: 'Website or blog', hvad: 'Rules for pages, images, links and addresses, so an edit does not break the site.', sted: projekt },
  { id: 'writing', fil: 'CLAUDE.md', titel: 'Writing in your voice', hvad: 'For posts, emails and newsletters that should still sound like you.', sted: 'the folder with your texts' },
  { id: 'office-files', fil: 'CLAUDE.md', titel: 'Office files', hvad: 'For documents, spreadsheets and invoices. Originals stay as they are.', sted: 'the folder with your files' },
  { id: 'personal', fil: 'CLAUDE.md', titel: 'About you', hvad: 'Your own wishes, used in every project on your computer.', sted: '~/.claude/ (your own user folder)' },
  { id: 'proofread', fil: 'SKILL.md', titel: 'Proofread a text', hvad: 'Fixes spelling and grammar, and lets you decide on the rest.', sted: skill('proofread') },
  { id: 'fact-check', fil: 'SKILL.md', titel: 'Check the facts', hvad: 'Looks up each claim and shows what holds and what could not be checked.', sted: skill('fact-check') },
  { id: 'meeting-notes', fil: 'SKILL.md', titel: 'Meeting notes to tasks', hvad: 'Turns rough notes into decisions, tasks and open questions.', sted: skill('meeting-notes') },
  { id: 'tidy-folder', fil: 'SKILL.md', titel: 'Tidy a folder safely', hvad: 'Shows a plan, waits for your yes, and never deletes a file.', sted: skill('tidy-folder') },
];

// Steder, man selv skal udfylde: [tekst] på én linje, men ikke et link [tekst](adresse).
export const felter = (tekst) => String(tekst).match(/\[[^\][\n]{2,120}\](?!\()/g) || [];
export const antalLinjer = (tekst) => (tekst.trim() ? tekst.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').length : 0);
