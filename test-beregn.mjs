// Selvtest af src/lib/beregn.mjs (16/10-2026). Kør: node test-beregn.mjs - alle linjer OK, ellers exitkode 1.
// Forventede tal er regnet i hånden (står i kommentaren), ikke kopieret fra koden.
import { dca, fifo, gebyrer, aiPris, lokalAI, kvBytesPrToken, gpuTjek, laan, inflation, videoStoerrelse, overfoerselsTid, tidTekst, stroem, lagerplads, kvante } from './src/lib/beregn.mjs';
let fejl = 0;
const t = (navn, faktisk, forventet, tol = 0.01) => {
  const ok = typeof forventet === 'number' ? Math.abs(faktisk - forventet) <= tol : JSON.stringify(faktisk) === JSON.stringify(forventet);
  if (!ok) fejl++;
  console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : ` - fik ${JSON.stringify(faktisk)}, ventede ${JSON.stringify(forventet)}`}`);
};
// DCA: 100/md til 10, 20, 40 -> 10 + 5 + 2,5 = 17,5 stk, værdi 17,5 x 40 = 700, investeret 300
const d = dca([['2020-01', 10], ['2020-02', 20], ['2020-03', 40]], 100, '2020-01');
t('dca: stk', d.coins, 17.5); t('dca: værdi', d.vaerdi, 700); t('dca: investeret', d.investeret, 300);
t('dca: snitkurs 300/17,5', d.snitKurs, 17.142857, 1e-5); t('dca: alt på én gang 300/10 x 40', d.engangVaerdi, 1200);
t('dca: start efter første måned', dca([['2020-01', 10], ['2020-02', 20]], 100, '2020-02').coins, 5);
t('dca: intet beløb = null', dca([['2020-01', 10]], 0, '2020-01'), null);
// FIFO: køb 1 @100 (+1 gebyr), køb 1 @200, sælg 1 @300 (-1 gebyr) -> 300 - 1 - 101 = 198
const f = fifo([{ type: 'buy', antal: 1, pris: 100, gebyr: 1 }, { type: 'buy', antal: 1, pris: 200 }, { type: 'sell', antal: 1, pris: 300, gebyr: 1 }], 30);
t('fifo: gevinst', f.realiseret, 198); t('fifo: skat 30 %', f.skat, 59.4); t('fifo: beholdning', f.beholdning, 1); t('fifo: kostpris af resten', f.kostBeholdning, 200);
t('fifo: tab giver 0 skat', fifo([{ type: 'buy', antal: 1, pris: 100 }, { type: 'sell', antal: 1, pris: 50 }], 30).skat, 0);
t('fifo: solgt mere end købt', fifo([{ type: 'sell', antal: 1, pris: 50 }]).fejl, 'You sold more than you had bought.');
// Gebyrer: 1000 x (0,5 % + 1 %/2) = 10 pr. handel; 2 handler/md -> 240/år
const g = gebyrer({ beloeb: 1000, handlerPrMd: 2, gebyrPct: 0.5, spreadPct: 1 });
t('gebyr: pr. handel', g.prHandel, 10); t('gebyr: pr. år', g.prAar, 240);
// AI: 10 beskeder/dag, 100 ord ind, 300 ud -> 39.900 ind + 119.700 ud tokens/md; pris 2/10 pr. 1M -> 0,0798 + 1,197 = 1,2768
const a = aiPris({ beskederPrDag: 10, ordInd: 100, ordUd: 300, prisInd: 2, prisUd: 10, abonnement: 20 });
t('ai: tokens ind', a.tokInd, 39900); t('ai: api-pris', a.api, 1.2768, 1e-4); t('ai: billigst', a.billigst, 'api');
t('ai: break-even = 20 / (1,2768/300) / 30', a.breakEvenBeskederPrDag, 156.64, 0.01);
// Lokal AI: 8 mia x 4 bit = 4 GB vægte, x1,1 = 4,4 GB + samtale 8192 x 147.456 bytes = 1,208 GB -> 5,608 GB
const l = lokalAI({ paramsMia: 8, bits: 4, vramGB: 8, ramGB: 16 });
t('lokal: vægte', l.vaegteGB, 4); t('lokal: samtale', l.samtaleGB, 1.208, 0.001); t('lokal: brug', l.brugGB, 5.608, 0.001); t('lokal: passer i GPU', l.dom, 'gpu');
t('lokal: 70 mia x 4 bit = over 38 GB > 8 + 16x0,75', lokalAI({ paramsMia: 70, bits: 4, vramGB: 8, ramGB: 16 }).dom, 'nej');
t('lokal: delt mellem GPU og RAM', lokalAI({ paramsMia: 14, bits: 8, vramGB: 8, ramGB: 32 }).dom, 'delt');
// Lang samtale: 4,4 + 32.768 x 147.456 = 4,832 -> 9,232 GB > 8 GB grafikkort. 8K-samtale (5,608) passer.
const lang = lokalAI({ paramsMia: 8, bits: 4, vramGB: 8, ramGB: 16, tokens: 32768 });
t('lokal: lang samtale fylder', lang.samtaleGB, 4.832, 0.001); t('lokal: lang samtale passer ikke i GPU', lang.dom, 'delt');
t('lokal: foreslår 8K', lang.kortere, 8192); t('lokal: 8K giver GPU', lang.kortereDom, 'gpu');
t('lokal: kort samtale har intet forslag', l.kortere, null);
// MoE: 30B-A3B bruger 98.304 bytes/token -> 32.768 tokens = 3,221 GB, mindre end almindelig 8B
t('lokal: MoE 30B samtale', lokalAI({ paramsMia: 30, bits: 4, vramGB: 8, ramGB: 16, tokens: 32768, moe: true }).samtaleGB, 3.221, 0.001);
// 35 mia MoE x 4 bit = 17,5 x 1,1 = 19,25 + 0,824 = 20,074 > 8 + 12 = 20 -> nej; med 4K-samtale 19,662 -> delt
const moe = lokalAI({ paramsMia: 35, bits: 4, vramGB: 8, ramGB: 16, moe: true });
t('lokal: MoE 35B er lige for stor ved 8K', moe.dom, 'nej'); t('lokal: MoE 35B foreslår 4K', moe.kortere, 4096); t('lokal: 4K giver delt', moe.kortereDom, 'delt');
t('lokal: mellem punkter (23B = 163.840 + halvdelen af 98.304)', kvBytesPrToken(23), 212992, 1);
t('lokal: tomt felt = 0 GB', lokalAI({ paramsMia: '', bits: 4, vramGB: 8, ramGB: 16 }).brugGB, 0);
// GPU
t('gpu: 65/80 = 15 normal', gpuTjek({ gpu: 65, hotspot: 80, maerke: 'nvidia' }).dDom, 'normal');
t('gpu: 60/88 = 28 problem', gpuTjek({ gpu: 60, hotspot: 88, maerke: 'amd' }).dDom, 'problem');
t('gpu: nvidia 105 tæt på 107', gpuTjek({ gpu: 85, hotspot: 105, maerke: 'nvidia' }).lDom, 'taet-paa');
t('gpu: amd 110 ved loftet', gpuTjek({ gpu: 90, hotspot: 110, maerke: 'amd' }).lDom, 'ved-loft');
// Lån: 100.000 over 10 år til 5 % -> 1.060,66/md (standard annuitetstabel)
const ln = laan({ hovedstol: 100000, rentePct: 5, aar: 10 });
t('lån: ydelse', ln.ydelse, 1060.66, 0.01); t('lån: renter', ln.renter, 27278.62, 0.05);
t('lån: 0 % rente', laan({ hovedstol: 1200, rentePct: 0, aar: 1 }).ydelse, 100);
// Inflation: 1000 ved 3 % i 10 år -> 1343,92; købekraft 744,09
const inf = inflation({ beloeb: 1000, inflationPct: 3, aar: 10 });
t('inflation: fremtidig pris', inf.fremtidigPris, 1343.92); t('inflation: købekraft', inf.koebekraft, 744.09);
// Video: 8 Mbit/s + 384 kbit/s i 10 min -> 8,384 x 600 / 8 = 628,8 MB
const v = videoStoerrelse({ videoMbps: 8, lydKbps: 384, minutter: 10 });
t('video: MB', v.mb, 628.8); t('video: MB pr. minut', v.mbPrMinut, 62.88);
// Upload: 1000 MB ved 100 Mbit/s, 100 % -> 80 s; ved 80 % -> 100 s
t('upload: 80 s', overfoerselsTid({ mb: 1000, mbps: 100 }).sekunder, 80);
t('upload: 80 % effektivitet', overfoerselsTid({ mb: 1000, mbps: 100, effektivitetPct: 80 }).sekunder, 100);
t('upload: ingen fart = null', overfoerselsTid({ mb: 1, mbps: 0 }), null);
t('tid: 3725 s', tidTekst(3725), '1 h 2 min'); t('tid: 95 s', tidTekst(95), '1 min 35 s');
// Strøm: 300 W x 4 t x 365 = 438 kWh; x 2,5 = 1095
const st = stroem({ watt: 300, timerPrDag: 4, prisPrKwh: 2.5 });
t('strøm: kWh', st.kwh, 438); t('strøm: pris', st.pris, 1095);
// Lager: 1000 GB / 5 MB = 200.000 filer; 1 TB = 931,32 GiB
const lg = lagerplads({ diskGB: 1000, filMB: 5 });
t('lager: antal', lg.antal, 200000); t('lager: Windows-visning', lg.windowsGB, 931.32);
t('lager: 10 % reserve', lagerplads({ diskGB: 1000, filMB: 5, reservePct: 10 }).antal, 180000);
// Kvante: 10 qubits = 1024 tilstande; N = 1.000.000 -> klassisk 500.000, Grover ~785,4
const kv = kvante({ qubits: 10, muligheder: 1e6 });
t('kvante: tilstande', kv.tilstande, 1024); t('kvante: klassisk', kv.klassisk, 500000); t('kvante: Grover', kv.grover, 785.4, 0.05);
console.log(fejl ? `\n${fejl} FEJL` : '\nAlle OK');
process.exit(fejl ? 1 : 0);
