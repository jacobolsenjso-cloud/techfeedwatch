// TechFeedWatch Originals (28/12-2026): specialværktøjerne på /tools/originals/.
// Listen her styrer siden, båndet på /tools/ og hvilke fotos, der tages. Den første vises stort.
// Nyt værktøj: skriv det ind her, giv det et foto i SKUD i lav-delekort.mjs, og kør "node lav-delekort.mjs --fotos --kun=<slug>".
// hel: true viser hele fotoet; de andre beskæres nederst, så kortene bliver lige høje.
// Teksterne beskriver kun det, værktøjets egen side siger.
export const ORIGINALS = [
  { slug: 'news-globe', overskrift: 'Who is behind the news?', tekst: 'Spin the globe and meet new and old news sites from around the world. Pick an age, tap a dot and see who runs the site.', knap: 'Spin the globe', alt: 'A dark globe with glowing dots for news sites' },
  { slug: 'ai-bot-radar', hel: true, overskrift: 'Which AI companies show where their bots come from?', tekst: 'Each dot is a list of bot addresses. The closer to the middle, the newer the list.', knap: 'Open the radar', alt: 'A round radar screen with dots for the address lists of AI companies' },
  { slug: 'ai-bot-verifier', hel: true, overskrift: 'Is that really GPTBot?', tekst: 'Any bot can use a famous name. Paste an address or your server log and send the visitors through passport control.', knap: 'Check a bot', alt: 'A passport control desk where bots are checked' },
  { slug: 'ai-crawler-checker', overskrift: 'Can ChatGPT read your site?', tekst: 'Paste your robots.txt and see which AI crawlers are allowed in, and which line decides it.', knap: 'Check a robots.txt', alt: 'A list of AI crawlers marked as allowed or blocked' },
  { slug: 'site-passport', hel: true, overskrift: 'What is in a website’s passport?', tekst: 'Type a web address and get its passport: its age, the AI bots it lets in and what it tells search engines.', knap: 'Issue a passport', alt: 'An open passport with facts about a website' },
  { slug: 'website-history-checker', hel: true, overskrift: 'How old is that website?', tekst: 'Type a domain and see its life on a timeline: when it was born and when it moved.', knap: 'See a timeline', alt: 'A timeline of the life of a domain' },
  { slug: 'ai-quote-checker', overskrift: 'Did the source really say that?', tekst: 'Paste an AI answer and its source. See which quotes and numbers are there, and which are nowhere to be found.', knap: 'Check a quote', alt: 'A result showing which quotes were found in the source' },
  { slug: 'ai-code-checker', overskrift: 'Does that package even exist?', tekst: 'Paste code an AI wrote. See packages that do not exist, missing code and the lines to look at first.', knap: 'Check some code', alt: 'A result listing problems found in code written by AI' },
  { slug: 'ai-search-clicks', overskrift: 'How many clicks come from Google’s AI?', tekst: 'Use two exports from Search Console to see the share of your clicks that comes from AI Overviews and AI Mode.', knap: 'Count the clicks', alt: 'A result showing the share of clicks from AI answers' },
];
