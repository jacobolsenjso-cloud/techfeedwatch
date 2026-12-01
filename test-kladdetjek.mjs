// Selvtest af src/lib/kladdetjek.mjs med de rigtige fejl fra de fire kladder 30/11-2026. Intet net, ingen Gemini.
import { vendtMening, iSvaret, fjernLoeseKlammer, retKladde, kladdeAdvarsler } from './src/lib/kladdetjek.mjs';
import { anvendRettelser } from './src/lib/faktatjek.mjs';
import { laesFelter, medFelter } from './src/lib/artikelfelter.mjs';
let ok = 0, fejl = 0;
const tjek = (n, b, d = '') => { if (b) ok++; else { fejl++; console.log(`FEJL ${n} ${d}`); } };
const md = (krop, { q = 'what is an seo firm', faqs = [], fakta = [], resume = 'A short summary of the article.', kilder = '- [A](https://a.com)' } = {}) => `---\ntitle: "T"\nsummary: ${JSON.stringify(resume)}\nmetaDescription: "M"\ntargetQuestion: "${q}"\nfaqs:\n${faqs.map(([a, b]) => `  - question: ${JSON.stringify(a)}\n    answer: ${JSON.stringify(b)}`).join('\n')}\nkeyFacts:\n${fakta.map(([t, s, u]) => `  - text: ${JSON.stringify(t)}\n    source: "${s}"\n    url: "${u}"`).join('\n')}\n---\n\n${krop}\n\n## Sources\n\n${kilder}\n`;

// 1. Årsagen: sletning af en sætning, der begynder med et link
const sletLink = anvendRettelser('Robots build things. [Stanford University](https://s.edu/a) explains that AI is software without a body.\n\nNext.', [{ saetning: 'Stanford University explains that AI is software without a body.', rettet: '' }]).md;
tjek('sletning efterlader ingen klamme', !/\[/.test(sletLink), sletLink);
const bytLink = anvendRettelser('One. [NASA](https://n.gov/x) says rovers rely on arms.', [{ saetning: 'NASA says rovers rely on arms.', rettet: '[NASA](https://n.gov/x) notes that rovers explore Mars.' }]).md;
tjek('erstatning efterlader ingen klamme', bytLink === 'One. [NASA](https://n.gov/x) notes that rovers explore Mars.', bytLink);
tjek('link midt i sætningen virker stadig', anvendRettelser('A [b c](https://x.y) d e. Next one.', [{ saetning: 'A b c d e.', rettet: '' }]).md.trim() === 'Next one.');

// 2. Løse klammer
tjek('"[ Businesses" ryddes', fjernLoeseKlammer('[ Businesses hire them to rank.') === 'Businesses hire them to rank.');
tjek('"thinking. [" ryddes, rigtige links bliver', fjernLoeseKlammer('It mimics thinking. [\n\nSee [a b](https://x.y/z_(1)) now.') === 'It mimics thinking.\n\nSee [a b](https://x.y/z_(1)) now.', JSON.stringify(fjernLoeseKlammer('It mimics thinking. [\n\nSee [a b](https://x.y/z_(1)) now.')));

// 3. Vendt mening
tjek('can -> cannot fanges', vendtMening('Industrial arms locked behind cages can shut down instantly, but close contact requires sensitive pressure feedback so a simple mechanical glitch never injures a bystander.', 'Industrial arms locked behind cages cannot shut down instantly, but close contact requires sensitive pressure feedback so a simple mechanical glitch is less likely to injure a bystander.'));
tjek('rarely -> do not always er ikke en vending', !vendtMening('Corporate fiscal years (accounting years) rarely match calendar years that run from January to December.', 'Corporate fiscal years (accounting years) do not always match calendar years that run from January to December.'));
tjek('almindelig talrettelse er ikke en vending', !vendtMening('Metacritic ranks Asgard at 87.', 'Metacritic ranks Asgard at 86.'));

// 4. Svaret øverst
const seo = '[Google](https://g.com) describes an SEO firm as an agency or consultant. Businesses hire them to rank.\n\nMore text here.';
tjek('sætning i svaret genkendes', iSvaret(seo, 'Google describes an SEO firm as an agency or consultant.'));
tjek('sætning længere nede er ikke svaret', !iSvaret(seo, 'More text here.'));

// 5. Faktaboks: to fakta fra samme kilde, og $ i teksten
const to = md('An SEO firm is an agency.', { fakta: [['First fact about dashboards and tiles.', 'Microsoft Learn', 'https://m.com/a'], ['Second fact about reports and slicers.', 'Microsoft Learn', 'https://m.com/a']] });
const l = laesFelter(to); l.f.faktaboks[1].text = 'Second fact costs $19 million in total.';
const raw = medFelter(to, l).raw;
tjek('to fakta fra samme kilde forbliver to', raw.includes('First fact about dashboards') && raw.includes('"Second fact costs $19 million in total."'), raw.slice(0, 600));
const l2 = laesFelter(to); l2.f.faktaboks.shift();
tjek('fjernes den ene, bliver den anden', !medFelter(to, l2).raw.includes('First fact') && medFelter(to, l2).raw.includes('Second fact about reports'));
const rk = retKladde(md('[ An SEO firm is an agency.', { faqs: [['Q one?', 'A [b](https://x.y) c.']], fakta: [['[NASA](https://n.gov) notes rovers.', 'N', 'https://n.gov'], ['Same fact here.', 'A', 'https://a.b'], ['Same fact here.', 'A', 'https://a.b']] }));
tjek('retKladde: klamme, link-kode og dobbelt fakta', !rk.markdown.includes('[ An') && rk.markdown.includes('"NASA notes rovers."') && rk.markdown.includes('"A b c."') && rk.markdown.split('Same fact here.').length === 2, JSON.stringify(rk.rettet));
const ren = md('An SEO firm is an agency you hire. It helps [your site](https://x.y).');
tjek('en ren kladde ændres ikke, ingen advarsler', retKladde(ren).markdown === ren && kladdeAdvarsler(ren).length === 0, JSON.stringify(kladdeAdvarsler(ren)));

// 5b. Interne kildekoder "[S1]" fra robottens kildeliste (fundet live 30/11 i to artikler)
const sk = retKladde(md('An SEO firm has a deep effect [S1]. It uses OpenXR [S1, S2].\n\n| A | Google Help [S1, S4] |', { resume: 'Short [S2].', faqs: [['Q one?', 'It works [S3].']], fakta: [['Fact here [S1].', 'N', 'https://n.gov']] }));
tjek('interne koder fjernes i tekst og tabel', sk.markdown.includes('a deep effect. It uses OpenXR.') && sk.markdown.includes('| A | Google Help |'), sk.markdown);
tjek('interne koder fjernes i resume, FAQ og faktaboks', sk.markdown.includes('"Short."') && sk.markdown.includes('"It works."') && sk.markdown.includes('"Fact here."'), sk.markdown);
const skRen = md('An SEO firm reads the [R5 fact sheet (PDF)](https://x.y/a) and [S1](https://x.y/s1). An array [S] and [1] stay.');
tjek('rigtige links og andre klammer røres ikke af kodefjernelsen', retKladde(skRen).markdown === skRen, retKladde(skRen).markdown);

// 6. Advarsler
const har = (a, re) => a.some((x) => re.test(x));
const a1 = kladdeAdvarsler(md('Businesses hire them to make websites easier to find, use, and browse on search engines.\n\nIndependent consultants charge between 100 and 250 bucks an hour.', { kilder: '- [Cẩm nang SEO: Kiến thức cơ bản | Trung tâm Google Tìm kiếm](https://g.com)\n- [Membuat Konten yang Bermanfaat](https://g.com/b)' }));
tjek('slettet svar vises', har(a1, /er svaret slettet/) || har(a1, /henviser til noget/), JSON.stringify(a1));
tjek('fremmede kildetitler vises', a1.filter((x) => /andet sprog/.test(x)).length === 2, JSON.stringify(a1));
tjek('talesprog vises', har(a1, /bucks/));
const vr = md("Half-Life: Alyx is the best virtual reality game.\n\nSanzaru Games also reached an 87 Metascore for Asgard’s Wrath 2 after launching in 2023.\n\n| Game | Score |\n|---|---|\n| Asgard’s Wrath 2 | 87 / 100 |", { q: 'what is the best virtual reality game', faqs: [['What are VR games?', "Metacritic ranks titles like Asgard's Wrath 2 at 86 and Batman at 85."]] });
tjek('87 mod 86 vises', har(kladdeAdvarsler(vr, [{ foer: "followed by Asgard's Wrath 2 at 87 and Batman: Arkham Shadow at 85.", efter: "alongside Asgard's Wrath 2 at 86 and Batman: Arkham Shadow at 85." }]), /Tallet 87 blev rettet til 86/), JSON.stringify(kladdeAdvarsler(vr, [])));
const mars = md('Robotics is a branch of engineering.\n\nIn NASA’s account, robotic rovers on Mars use sensors, moving arms, and preset loops to travel across ground. NASA uses these autonomous systems to collect scientific samples where humans cannot go.', { q: 'what is robotics' });
tjek('samme påstand andetsteds vises', har(kladdeAdvarsler(mars, [{ type: 'PARTLY', foer: 'Robotic exploration systems such as the rovers deployed on Mars rely on sensors, actuated arms, and pre-programmed autonomous execution loops to traverse terrain and collect scientific samples where human presence is impossible.', efter: 'NASA notes that robotic exploration systems include the rovers that explore the surface of Mars.' }]), /står måske også her/), JSON.stringify(kladdeAdvarsler(mars, [])));
tjek('ens FAQ vises', har(kladdeAdvarsler(md('A financial dashboard is a view.', { q: 'power bi financial dashboard', faqs: [['What is a financial dashboard?', 'x y z'], ['What are financial dashboards?', 'x y w']] })), /næsten ens FAQ/));
tjek('vendt mening vises', har(kladdeAdvarsler(ren, [{ foer: 'Arms behind cages can shut down instantly.', efter: 'Arms behind cages cannot shut down instantly.' }]), /vendte måske/));
// 7. Kildetitler på fremmede sprog (SEO-kladden 30/11): rettes af koden, for robotten må ikke ændre kildelisten
const kt = md('An SEO firm is an agency.', { kilder: '- [Cẩm nang SEO: Kiến thức cơ bản | Trung tâm Google Tìm kiếm &nbsp;|&nbsp; Documentation](https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=vi) — google.com\n- [Membuat Konten yang Bermanfaat, Tepercaya, dan Mengutamakan Pengguna](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) — google.com\n- [Café culture, a Beyoncé résumé](https://a.com/x-y) — a.com\n- [Wikipedia 日本](https://ja.wikipedia.org/wiki/123) — wikipedia.org' });
const kr = retKladde(kt);
tjek('fremmed kildetitel bliver engelsk efter adressen', kr.markdown.includes('[SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=vi) — google.com') && kr.markdown.includes('[Creating helpful content](https://developers.google.com/'), kr.markdown.slice(-600));
tjek('kan adressen ikke læses, bruges domænet', kr.markdown.includes('[ja.wikipedia.org](https://ja.wikipedia.org/wiki/123)'));
tjek('engelsk titel med accenter røres ikke', kr.markdown.includes('[Café culture, a Beyoncé résumé](https://a.com/x-y)'));
tjek('bagefter er der ingen advarsel om kildetitler', !har(kladdeAdvarsler(kr.markdown), /Kildetitel/));
// 8. FAQ: "best" er et andet spørgsmål
tjek('"What are VR games?" og "What are the best VR games?" er ikke ens', !har(kladdeAdvarsler(md('VR games are games.', { q: 'vr games', faqs: [['What are the best virtual reality games?', 'x y z'], ['What are virtual reality games?', 'x y w']] })), /næsten ens FAQ/));
tjek('"How" og "why" er forskellige spørgsmål', !har(kladdeAdvarsler(md('VR games are games.', { q: 'vr games', faqs: [['How do VR games work?', 'x y z'], ['Why do VR games work?', 'x y w']] })), /næsten ens FAQ/));
console.log(fejl ? `${fejl} FEJL (${ok} ok)` : `alt OK (${ok} test)`);
process.exit(fejl ? 1 : 0);
