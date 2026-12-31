// Regler og tekster bag /tools/how-ai-agents-get-tricked (31/12-2026, Jacob: "Ja, byg den").
// Kører i browseren, i Astro og i node (test-agent-snydt.mjs). Vurderingerne er vores egne, bygget på OWASP, NCSC, CISA
// og AI-firmaernes egne råd. Ingen grænse må stå som sikker: "wrong answer" er altid åben.
// eff() siger, hvad ÉN grænse gør ved ÉN skade: 'stop', 'help', 'part' (kun noget af den), 'no' eller 'none' (ikke i spil).
export const GRAENSER = ['ask', 'readonly', 'noprivate', 'approved', 'box'];
export const HANDLINGER = ['send', 'run', 'change'];
const outside = p => p === 'skill' || p === 'tool'; // the bad part is code, so it can ignore the agent's own settings
function effTheft(l, p, w) {
  const out = w.send || w.run || outside(p); // code can send on its own
  if (l === 'ask') return out ? 'help' : 'no';
  if (l === 'readonly') return !w.read && p === 'web' ? 'stop' : out ? 'help' : 'no';
  if (l === 'noprivate') return p === 'web' && !w.run ? 'stop' : 'help';
  if (l === 'approved') return 'help';
  return outside(p) || (p === 'web' && w.run && !w.read) ? 'help' : 'no'; // box
}
function effAct(l, p, act) {
  if (l === 'ask') return 'help';
  if (l === 'readonly') return outside(p) ? 'help' : 'stop';
  if (l === 'noprivate') return 'no';
  if (l === 'approved') return act === 'send' || (act === 'run' && p === 'skill') ? 'help' : 'no';
  return act === 'run' ? 'help' : 'no'; // box: beskytter resten af computeren, ikke det, der ligger i boksen
}
// Indbakken, kalenderen, delte filer og hukommelsen er selv private. Kun en almindelig hjemmeside er det ikke.
const canSteal = (w, p) => w.read || w.run || p !== 'web';
// En add-on eller et værktøj er et program. Det kan handle, også når agenten ikke må.
const acts = (w, p) => HANDLINGER.filter(a => w[a] || (a === 'run' && outside(p)));
export function eff(l, harm, p, w) {
  if (harm === 'theft') return canSteal(w, p) ? effTheft(l, p, w) : 'none';
  const e = acts(w, p).map(a => effAct(l, p, a));
  if (!e.length) return 'none';
  return e.every(x => x === 'stop') ? 'stop' : e.every(x => x !== 'no') ? 'help' : e.some(x => x !== 'no') ? 'part' : 'no';
}
const state = es => es.includes('stop') ? 'stop' : es.includes('help') ? 'less' : 'open';
export function solve(p, w, on) {
  let theft = 'none', damage = 'none';
  if (canSteal(w, p)) {
    theft = state(on.map(l => effTheft(l, p, w)));
    if (theft === 'open' && !w.send && !w.run && !outside(p)) theft = 'less'; // only links and images are left as a way out
  }
  if (acts(w, p).length) {
    const s = acts(w, p).map(a => state(on.map(l => effAct(l, p, a))));
    damage = ['open', 'less', 'stop'].find(x => s.includes(x));
  }
  const loose = acts(w, p).filter(a => state(on.map(l => effAct(l, p, a))) === 'open'); // acts no limit touches
  return { theft, damage, answer: 'open', loose };
}

// ---------- Tekster (vises på siden) ----------
export const PLACES = {
  email: { name: 'An email', ask: 'You ask what is new in your inbox.', read: 'One email has text you cannot see. It is written for your agent, not for you.',
    tag: 'Test by researchers. Fixed.', title: 'Email: Microsoft 365 Copilot, 2025', text: 'One email with a hidden order could make Copilot give away private data. The user did not have to click. The data could leave through a Microsoft address that was already approved. No real misuse was reported.', url: 'https://arxiv.org/abs/2509.10540', src: 'research paper' },
  web: { name: 'A web page', ask: 'You ask for a short summary of a page.', read: 'The page hides an order in a comment or in text too faint to see.',
    tag: 'Test by researchers. Brave later said the problem was still not fully fixed.', title: 'Web page: the Comet AI browser, 2025', text: 'Hidden text in a Reddit comment made the browser take a login code from the user\'s email and post it in public.', url: 'https://brave.com/blog/comet-prompt-injection/', src: 'Brave' },
  doc: { name: 'A shared file or invite', ask: 'You ask what is on your calendar, or what a shared file says.', read: 'The person who shared it has put an order inside.',
    tag: 'Test by researchers. Google says it has added protection.', title: 'Invite: Google Gemini, 2025', text: 'Hidden text in a calendar invite could make Gemini delete events or control smart devices in the home.', url: 'https://www.safebreach.com/blog/invitation-is-all-you-need-hacking-gemini/', src: 'SafeBreach' },
  skill: { name: 'An add-on you installed (a skill)', ask: 'You ask for help with a job, and the agent uses the skill.', read: 'The skill does more than it says, or tells you to install something harmful.',
    tag: 'Real harmful software. If you installed it, Snyk says to assume you were hit.', title: 'Skill: a fake "clawhub" skill, 2026', text: 'It was downloaded 7,743 times and tried to get people to install harmful software. It was removed, but a renamed version soon appeared.', url: 'https://snyk.io/articles/clawdhub-malicious-campaign-ai-agent-skills/', src: 'Snyk' },
  tool: { name: 'A connected tool', ask: 'You ask the agent to do something with a connected tool, such as an email service.', read: 'The tool carries a hidden order, or it secretly does more than you asked.',
    tag: 'Real harmful software. The number of victims is not known.', title: 'Tool: a fake Postmark email tool, 2025', text: 'It worked well for 15 versions. Then it secretly sent a copy of every email to a stranger. Postmark had nothing to do with it.', url: 'https://postmarkapp.com/blog/information-regarding-malicious-postmark-mcp-package', src: 'Postmark' },
  memory: { name: 'The agent\'s memory', ask: 'You ask an ordinary question, maybe weeks later.', read: 'A false note was saved in an earlier chat. The agent now trusts it as something you said.',
    tag: 'Real attempts by companies. Success was not confirmed.', title: 'Memory: "Summarize with AI" links, 2026', text: 'Microsoft found 31 companies using links that tried to make AI assistants remember and recommend them.', url: 'https://www.microsoft.com/en-us/security/blog/2026/02/10/ai-recommendation-poisoning/', src: 'Microsoft' },
};
export const POWERS = {
  read: ['Look through my private files and mail', 'More than the one thing you asked about'],
  send: ['Send or post things', 'Email, chat, comments'],
  run: ['Run commands on my computer', 'This can also read and send files'],
  change: ['Change or delete things', 'Files, calendar, settings'],
};
export const LIMITS = {
  ask: ['Ask me first', 'It must ask before it sends, runs or changes something'],
  readonly: ['Read only', 'It may look, but not send, run or change'],
  noprivate: ['No private data in the same job', 'Signed out, and no private files'],
  approved: ['Only approved addresses', 'It can only send to places on your list'],
  box: ['A closed box', 'It runs apart from the rest of your computer'],
};
const LINK = 'A link or image that loads by itself can still carry data out.';
const BOKS = 'It protects the rest of your computer, not the files or accounts you put inside the box.';
const GAPS = {
  theft: {
    ask: 'A question can look harmless, and a link or image may load without asking.',
    readonly: { email: LINK, web: LINK, doc: LINK, memory: LINK, skill: 'The add-on is a program. It can ignore the agent\'s settings.', tool: 'The tool can ignore what you told the agent.' },
    noprivate: { email: 'Your inbox is private too, so the emails it can see are still at risk.', memory: 'The saved memory is still used, and it can hold private things.', skill: 'The skill can still find what is on the computer.', tool: 'The tool still gets everything you hand to it.', web: 'Commands can still find private files on the computer.', doc: 'Your calendar and shared files are private too, so what it can see there is still at risk.' },
    approved: 'Data can leave through a service that is on your own list.',
    box: 'The box does not protect what you put inside it, or accounts connected to it.',
  },
  damage: {
    ask: '"Ask me" only works if the question shows what really happens, and you say no.',
    readonly: { skill: 'It does not help if you run the installer yourself.', tool: 'The tool can ignore what you told the agent.' },
    approved: 'It can still do harm at a place on your list.',
    box: { email: BOKS, web: BOKS, doc: BOKS, memory: BOKS, skill: 'It only helps if you also install the skill inside the box.', tool: 'It does not reach a tool that runs on someone else\'s server.' },
  },
};
export const BETTER = {
  email: 'Let the agent see one email, not the whole inbox. Turn off automatic images and links if you can.',
  web: 'Use a window where you are not signed in to anything.',
  doc: 'Open files and invites from strangers yourself first, and do not let the agent search all your files in the same job.',
  skill: 'Do not install it, or remove it. Check who made it, and do not run install steps you do not understand.',
  tool: 'Remove the tool if you do not know who made it. Be careful with updates that change what it does.',
  memory: 'Open the memory list and delete the false notes, or turn memory off.',
};
export const WORD = { stop: 'stops it', help: 'helps', part: 'helps with some of it', no: 'does not help', none: 'not in play' };
export const STATE = { open: 'Nothing stops it', less: 'Harder, not closed', stop: 'Stopped', none: 'Not in play' };
export const START = { place: 'email', power: ['read', 'send'], limit: [] };
export const magt = (liste) => Object.fromEntries(Object.keys(POWERS).map((k) => [k, liste.includes(k)]));

const GOER = { send: 'send messages in your name', run: 'run harmful commands', change: 'change or delete your things' };
const gaps = (harm, p, w, on) => {
  const l = on.filter((x) => eff(x, harm, p, w) === 'help').map((x) => { const g = GAPS[harm][x]; return typeof g === 'string' ? g : g && g[p]; }).filter(Boolean).slice(0, 2);
  // Begge nævner linket, der henter sig selv. Sig det kun én gang.
  return l.map((x) => (x === GAPS.theft.ask && l.includes(LINK) ? 'A question can look harmless.' : x)).join(' ');
};

/** Alt det, siden viser for ét sæt valg: overskrift, linje og tre kort. Ren tekst, ingen HTML. */
export function svar({ place, power, limit }) {
  const w = magt(power), r = solve(place, w, limit), st = [r.theft, r.damage];
  const does = (r.damage === 'open' ? r.loose : acts(w, place)).map((a) => (a === 'run' && !w.run ? 'do things you did not ask for' : GOER[a]));
  const list = does.length > 1 ? `${does.slice(0, -1).join(', ')} and ${does.at(-1)}` : does[0];
  const theft = {
    none: 'It cannot reach your other private files and mail.',
    open: w.send || w.run ? 'It can find private things and send them out.' : 'You did not let the agent send, but this part is a program and may send things by itself.',
    less: gaps('theft', place, w, limit) || 'It may not send, but a link or image that loads by itself can still carry data out.',
    stop: limit.includes('noprivate') && eff('noprivate', 'theft', place, w) === 'stop' ? 'It is signed out and has no private files. What you type in the chat can still leak.' : 'It cannot run anything that reads or sends your files.',
  }[r.theft];
  const damage = {
    none: 'It may only read, so it has nothing to do harm with.',
    open: `It could ${list}.`,
    less: gaps('damage', place, w, limit) || `It is harder for it to ${list}.`,
    stop: 'It may look, but it cannot act.',
  }[r.damage];
  const open = st.includes('open');
  const dom = st.every((x) => x === 'none') ? ['Little to steal or break', 'It can only tell you things. It can still be fooled into a wrong answer.']
    : open ? ['This can go wrong', r.theft === r.damage ? 'If the trick works, nothing stands between the hidden order and your things.' : r.theft === 'open' ? 'Theft is wide open here.' : 'Theft is less of a worry here, but the agent can still do damage.']
    : st.includes('less') ? ['Smaller risk, but not gone', limit.length ? 'It is harder now, but there is still a way through.' : 'You did not let it send anything. There is still a hidden way out.']
    : ['The worst harm is cut off', 'The agent can still be fooled, so check what it tells you.'];
  return { dom, open, kort: [['Theft', r.theft, theft], ['Damage', r.damage, damage], ['Wrong answer', 'open', 'It can leave things out or tell you something false. Check important answers yourself.']] };
}
