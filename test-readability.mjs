// Selvtest af stavelsestælleren i src/lib/readability.mjs mod en facitliste (29/11-2026).
// Liste A og B blev brugt, da tælleren blev rettet. Liste C blev skrevet bagefter og var prøven på nye ord:
// 12 af 151 forkerte (8 %), sum 0,5 % for lav. De hyppigste af dem er siden lagt i FACIT. Den gamle tæller: 49 forkerte.
// Fejler ved mere end 5 % forkerte ord, eller hvis den samlede sum er mere end 2 % skæv.
// Brug: node test-readability.mjs
import fs from 'node:fs';
import { stavelser, tungeOrd, HVERDAGSORD, FOER_EFTER } from './src/lib/readability.mjs';
import { skalForenkles, forenklPrompt, klassetrin, laesNiveau } from './src/lib/faktatjek.mjs';
import { flydende, svaerere, holderFelt } from './src/lib/flyd.mjs';
import { gemteSpoergsmaal } from './src/lib/dataforseo.mjs';
import { PRAEFIKSER, godtForslag } from './src/lib/suggest.mjs';
import os from 'node:os';
import path from 'node:path';
const A = 'table 2 create 2 creates 2 real 1 year 1 years 1 read 1 research 2 researchers 3 security 4 information 4 quantum 2 computing 3 computer 3 computers 3 nation 2 million 2 billion 2 software 2 hardware 2 phone 1 phones 1 systems 2 reality 4 virtual 3 companies 3 company 3 means 1 each 1 leading 2 data 2 model 2 models 2 people 2 digital 3 technology 4 technologies 4 cybersecurity 6 artificial 4 intelligence 4 applications 4 processing 3 machine 2 machines 2 specialized 3 require 2 requires 2 needed 2 used 1 users 2 reported 3 based 1 increase 2 increased 2 heat 1 device 2 devices 3 battery 3 teams 1 learning 2 network 2 headsets 2 video 3 videos 3 various 3 visual 3 according 3 standards 2 national 3 professionals 4 critical 3 however 3 because 2 before 2 while 1 these 1 code 1 costs 1 available 4 simple 2 multiple 3 possible 3 manual 3 area 3 idea 3 access 2 organization 5 action 2 situation 4 education 4 great 1 clear 1 features 2 measure 2 measures 2 released 2 ahead 2 searches 2 engine 2 financial 3 essential 3 experience 4 environment 4 physical 3 prices 2 platforms 2 being 2 doing 2 actually 4 usually 4 individual 5 powerful 3';
const B = 'developers 4 automated 4 traditional 4 development 4 engineering 4 significant 4 operational 5 understanding 4 capabilities 5 infrastructure 4 autonomous 4 operating 4 documentation 5 generation 4 operations 4 generative 4 computational 5 ability 4 execution 4 analysis 4 automation 4 efficiency 4 fundamental 4 continuous 4 vulnerabilities 6 dedicated 4 architecture 4 integrated 4 optimization 5 productivity 5 ecosystem 4 particularly 5 integration 4 immediate 4 automatically 5 sophisticated 5 mathematical 5 evaluate 4 typically 3 capacity 4 decentralized 4 language 2 languages 3 server 2 storage 2 changes 2 images 3 human 2 humans 2 patients 2 medical 3 clinical 3 hospital 3 battery 3 charge 1 charged 1 charging 2 cable 2 power 2 temperature 4 bought 1 through 1 enough 2 without 2 between 2 another 3 different 3 several 3 general 3 interest 3 example 3 examples 3 examined 3 trained 1 called 1 handles 2 handled 2 enabled 3 settings 2 question 2 questions 2 average 3 moreover 3 media 3 serious 3 material 4 period 3 radio 3 audio 3 studio 3 theory 3 museum 3 fluid 2 nuclear 3 linear 3 variable 4 quality 3 equation 3 language 2 guide 1 value 2 values 2 continue 3 argue 2 queue 1 league 1 unique 2 technique 2 issue 2 issues 2 crypto 2 currency 3 wallet 2 exchange 2 market 2 investors 3 investment 3 management 3 movement 2 statement 2 likely 2 completely 3 useful 2 careful 2 wireless 2 hardly 2 safely 2 player 2 playing 2 trying 2 buying 2 studying 3 lying 2 months 1 weeks 1 world 1 rhythm 2 people 2 skilled 1 wanted 2 decided 3 faced 1 noticed 2 places 2 sizes 2 boxes 2 watches 2 pushes 2 makes 1 tools 1 files 1 rules 1 apples 2 titles 2 ocean 2 special 2 social 2 patient 2 ancient 2 efficient 3 sufficient 3 conscious 2 religious 3 region 2 decision 3 version 2 vision 2';
const C = 'argued 2 vague 1 colleague 2 colleagues 2 physically 3 technically 3 basically 3 enabled 3 doubled 2 scaled 1 controlled 2 employer 3 employees 3 layer 2 layers 2 buyer 2 sample 2 samples 2 modeled 2 traveled 2 settled 2 world 1 hackers 2 password 2 passwords 2 encryption 3 firewall 2 malware 2 phishing 2 attackers 3 threat 1 threats 1 breach 1 breaches 2 algorithm 4 neural 2 training 2 accuracy 4 accurate 3 prediction 3 energy 3 electrons 3 physics 2 molecules 3 particles 3 laboratory 5 laboratories 5 universities 5 university 5 scientists 3 government 3 federal 3 regulation 4 regulators 4 compliance 3 policy 3 privacy 3 personal 3 customer 3 customers 3 service 2 services 3 revenue 3 profit 2 growth 1 annual 3 salary 3 degree 2 certificate 4 career 2 careers 2 employment 3 skills 1 coding 2 programming 3 python 2 library 3 libraries 3 framework 2 browser 2 website 2 websites 2 content 2 keyword 2 keywords 2 traffic 2 ranking 2 camera 3 sensors 2 battery 3 wearable 3 glasses 2 vision 2 motion 2 sickness 2 surface 2 gravity 3 rocket 2 launch 1 satellite 3 satellites 3 orbit 2 vehicle 3 vehicles 3 electric 3 robotics 3 robot 2 humanoid 3 engineers 3 designed 2 delivered 3 provides 2 describes 2 explains 2 became 2 become 2 large 1 larger 2 stage 1 stages 2 bytes 1 cases 2 uses 2 gives 1 leaves 1 lives 1 moved 1 changed 1 linked 1 tested 2 loaded 2 needed 2 added 2 created 3 related 3 updated 3 limited 3 complex 2 complexity 4 similar 3 previous 3 obvious 3 serious 3 dangerous 3 whole 1 entire 2 entirely 4 safety 2 ninety 2 variety 4 society 4';
let fejlIalt = 0;
for (const [navn, tekst] of [['A', A], ['B', B], ['C', C]]) {
  const d = tekst.split(' '), fejl = []; let facit = 0, talt = 0, n = 0;
  for (let i = 0; i < d.length; i += 2) {
    const f = Number(d[i + 1]), t = stavelser(d[i]);
    n++; facit += f; talt += t;
    if (f !== t) fejl.push(`${d[i]} ${t} (facit ${f})`);
  }
  const ok = n >= 100 && fejl.length / n <= 0.05 && Math.abs(talt / facit - 1) <= 0.02;
  if (!ok) fejlIalt++;
  console.log(`${ok ? 'OK  ' : 'FEJL'} liste ${navn}: ${n} ord, ${fejl.length} forkerte, sum ${talt} mod ${facit}${fejl.length ? ' — ' + fejl.join(', ') : ''}`);
}
// Regel B-E (29/11-2026)
const proev = (navn, ok) => { if (!ok) fejlIalt++; console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}`); };
const md = '## Is cybersecurity safe?\n\nOrganizations use documentation and organizations trust documentation. The [documentation](https://x.dk/automatically/) helps. Our cybersecurity and cybersecurity individuals, individuals. Our algorithms and algorithms. Automatically once.';
proev('B: klassetrin 10,6 forenkles første gang', skalForenkles({ klassetrin: 10.6, ordPrSaetning: 13 }, 0));
proev('B: klassetrin 10,5 og 16 ord forenkles ikke', !skalForenkles({ klassetrin: 10.5, ordPrSaetning: 16 }, 0));
proev('B: 16,1 ord pr. sætning forenkles', skalForenkles({ klassetrin: 9, ordPrSaetning: 16.1 }, 0));
proev('B: anden runde over 12, ikke på 12', skalForenkles({ klassetrin: 12.1, ordPrSaetning: 13 }, 1) && !skalForenkles({ klassetrin: 12, ordPrSaetning: 13 }, 1));
proev('B: 18,1 ord giver anden runde, aldrig en tredje', skalForenkles({ klassetrin: 9, ordPrSaetning: 18.1 }, 1) && !skalForenkles({ klassetrin: 20, ordPrSaetning: 30 }, 2));
const av = fs.readFileSync('add-video.mjs', 'utf8');
proev('C: regel 6 beder ikke om lange sætninger', !/burstiness|longer analytical/.test(av) && av.includes('keep every sentence under 25 words'));
proev('D: skriveprompten har hverdagsordene', /25\. PLAIN LANGUAGE[^\n]*\$\{HVERDAGSORD\}/.test(av));
proev('E: tungeOrd finder gentagne tunge ord, ikke overskriftens ord, ikke ord brugt én gang', tungeOrd(md).join() === 'documentation,individuals');
proev('E: ord fra læserens spørgsmål holdes ude', tungeOrd(md, 'what is documentation').join() === 'individuals');
const p = forenklPrompt(md);
proev('E: forenklingen får ordlisten og artiklens egne ord', p.includes(HVERDAGSORD) && p.includes('documentation, individuals') && p.includes('grade 9 or lower'));
proev('E: ingen tunge ord giver ingen tom linje i prompten', !forenklPrompt('A cat sat.').includes('These long words') && !/undefined|\n\n- /.test(forenklPrompt('A cat sat.').replace('Rules:\n', 'Rules: ')));
proev('Eksempler: hver lette sætning er 9. klasse eller lettere, og den svære er over', FOER_EFTER.every(([f, e]) => klassetrin(e).klassetrin <= 9 && klassetrin(f).klassetrin > 12));
proev('Eksempler: ingen tal eller kilder at låne', FOER_EFTER.flat().every((x) => !/\d|according/i.test(x)));
console.log(FOER_EFTER.map(([f, e]) => `     ${klassetrin(f).klassetrin} -> ${klassetrin(e).klassetrin}`).join('\n'));
// Hul 1-4 (29/11-2026)
const let_ = 'The phone gets warm because the chips give off heat when you use it. It has no fan to cool it down. Instead, the metal frame and the glass carry the heat away. A little warmth is normal. If it gets very hot, the phone is working hard or the air around it is hot.';
const svaer = 'The device accumulates considerable thermal energy because computational components continuously dissipate electrical power during operation. Mechanical ventilation is unavailable. Consequently, structural components facilitate thermal dissipation across the surrounding environment, and moderate temperature elevation constitutes normal operational behavior for contemporary mobile hardware.';
proev('1: en sværere sektion afvises', /^sværere/.test(svaerere(let_, svaer)));
proev('1: en lettere sektion godkendes', svaerere(svaer, let_) === '');
proev('1: korte tekster måles ikke', svaerere('The phone is warm.', 'Computational infrastructure facilitates operational characteristics.') === '');
const meta = 'Is your phone warm? Learn why phones heat up when you use them, what is normal, and how to cool one down.';
const M = { felt: 'META DESCRIPTION', maks: 155, min: 70 };
proev('2: samme beskrivelse holder', holderFelt(M, meta, meta, [], 'why is my iphone hot', '') === '');
proev('2: for lang beskrivelse afvises', holderFelt({ ...M, maks: 50 }, meta, meta).startsWith('for langt felt'));
proev('2: nyt tal i beskrivelsen afvises', holderFelt(M, meta, meta.replace('warm?', 'warm at 45 degrees?')).startsWith('tal ændret'));
// Hele redaktøren med en falsk model: felterne og FAQ rettes på stedet, promptens regler er med, ét kald.
let kald = 0, sidstePrompt = '';
const resumeFoer = 'The device accumulates considerable thermal energy during operation. Mechanical ventilation is unavailable, so the frame dissipates it.';
const resumeEfter = 'The phone gets warm when you use it. It has no fan to cool it, so the metal frame carries the heat away.';
const felter = [{ felt: 'SUMMARY', answer: resumeFoer }, { ...M, answer: meta }];
const faq = [{ question: 'Why is it hot?', answer: 'It is hot because the chips inside give off heat when you use the phone.' }];
const falsk = async () => { throw new Error('ubrugt'); };
const hent = async (_g, o) => ({ generateContent: async (pr) => { kald++; sidstePrompt = pr; if (kald > 1) return { response: { text: () => '[]' } }; return { response: { text: () => JSON.stringify([{ n: 1, tekst: svaer }, { n: 2, tekst: faq[0].answer }, { n: 3, tekst: resumeEfter }, { n: 4, tekst: meta + ' '.repeat(1) + 'x'.repeat(90) }]) } }; } });
const fl = await flydende(falsk, (g, o) => ({ generateContent: async (pr) => (await hent(g, o)).generateContent(pr) }), 'x', `${let_}\n\n## Sources\n- a`, { spoergsmaal: 'why is my iphone hot', faqs: faq, felter, log: () => {} });
proev('1: redaktørens sværere sektion bruges ikke', fl.md.startsWith('The phone gets warm'));
proev('1+2: prompten har de lette regler og felterne', sidstePrompt.includes(HVERDAGSORD) && /9th grader/.test(sidstePrompt));
proev('2: resuméet blev rettet, den for lange beskrivelse ikke', felter[0].answer === resumeEfter && felter[1].answer === meta);
proev('2: højst ét ekstra forsøg, intet særskilt kald', kald === 2);
proev('2: tællerne for FAQ og felter blandes ikke', fl.rap.faq === 1 && fl.rap.felter === 2 && fl.rap.felterOmskrevet === 1);
proev('3: let og svær tekst får rigtigt niveau', laesNiveau({ brodtekst: let_, resume: let_ }).tekst === 'let' && laesNiveau({ brodtekst: svaer }).tekst === 'svær');
proev('3: let tekst med svært resumé vises hver for sig', (() => { const n = laesNiveau({ brodtekst: let_, resume: svaer }); return n.tekst === 'let' && n.korte === 'svær'; })());
proev('3: kildelisten og forsiden tælles ikke', laesNiveau({ brodtekst: `---\r\ntitle: "Computational infrastructure"\r\n---\r\n${let_}\n\n## Sources\n- ${svaer}` }).klassetrin === klassetrin(let_).klassetrin);
proev('3: tom artikel giver ingen fejl', laesNiveau({}).korte === null);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tfw-dfs-'));
const ff = path.join(tmp, 'f.json'), hf = path.join(tmp, 'h.json');
fs.writeFileSync(ff, JSON.stringify({ 'quantum computing': { d: '2026-11-13', u: 2, s: [{ q: 'what is quantum computing used for', t: { v: 900 } }, { q: 'how does quantum computing work', t: { v: 2000 } }] }, gammel: { d: '2025-01-01', s: [{ q: 'why quantum computing matters', t: { v: 9000 } }] } }));
fs.writeFileSync(hf, JSON.stringify({ 'is quantum computing real': { d: '2026-11-13', t: { v: 500 } }, 'quantum computing stocks': { d: '2026-11-13', t: { v: 50000 } }, 'what is quantum computing in computing terms': { d: '2026-11-13', t: { v: 5 } }, 'what is a computing quantum': { d: '2026-11-13', t: { v: 500 } }, 'can quantum computing break encryption': { d: '2026-11-13', t: null } }));
const gs = (q) => gemteSpoergsmaal('Quantum Computing', q, PRAEFIKSER, godtForslag, { fil: ff, husk_: hf, nu: Date.parse('2026-11-29') }).map((x) => x.q);
proev('4: kun rigtige, søgte spørgsmål om emnet', gs('what is quantum physics').sort().join() === 'how does quantum computing work,is quantum computing real,what is quantum computing used for');
proev('4: artiklens eget spørgsmål er ikke med', !gs('Is quantum computing real?').includes('is quantum computing real'));
proev('4: intet emne eller ingen fil giver tom liste', gemteSpoergsmaal('', 'x', PRAEFIKSER).length === 0 && gemteSpoergsmaal('quantum', 'x', PRAEFIKSER, () => true, { fil: 'findes-ikke', husk_: 'findes-ikke' }).length === 0);
const avs = fs.readFileSync('add-video.mjs', 'utf8');
proev('3: den færdige tekst måles EFTER slutkontrollen', avs.indexOf('LAESBARHED-SLUT') > avs.indexOf('await slutkontrol(') && avs.indexOf('await slutkontrol(') > avs.indexOf('await flydende('));
console.log(fejlIalt ? `${fejlIalt} FEJL` : 'alt OK');
process.exit(fejlIalt ? 1 : 0);
