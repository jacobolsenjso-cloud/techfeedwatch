// node test-emnevaern.mjs - emneværnet for omskrivninger (src/lib/emnevaern.mjs, trin 2a 9/12-2026).
import { emneskift, indholdsord } from './src/lib/emnevaern.mjs';

let fejl = 0;
const t = (navn, faktisk, forventet) => {
  const ok = JSON.stringify(faktisk) === JSON.stringify(forventet);
  if (!ok) fejl++;
  console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn}${ok ? '' : `\n     fik ${JSON.stringify(faktisk)}\n     ville ${JSON.stringify(forventet)}`}`);
};

t('indholdsord: stopord og "ai" ud, ental, to-bogstavsord med', [...indholdsord('How Do AI Agents Pay Each Other in VR?')], ['agent', 'pay', 'each', 'other', 'vr']);
t('indholdsord: -ies og -ss', [...indholdsord('Technologies and Business')], ['technology', 'business']);

// Samme emne, ny vinkel: passerer (eksempler fra rigtige omskrivninger).
const smartGlasses = { titel: '', slug: 'ar-hardware-s-new-blueprint-from-discreet-monocles-to-screenless' };
t('samme emne, ny vinkel', emneskift('How Do AI Agents Pay Each Other with Crypto?', { slug: 'ai-agents-redefine-payments-how-stripe-and-coinbase-are-reshaping' }), { skift: false, faelles: ['agent'] });
t('samme emne, gammel titel tæller med', emneskift('What Is Smart Glasses Technology?', { ...smartGlasses, titel: 'Smart Glasses Go Screenless' }).skift, false);

// Rent emneskift: stoppes.
t('emneskift stoppes, "ai" alene er ikke nok', emneskift('Enterprise AI Reshapes Market Competition Between Firms', { slug: 'alibaba-s-quen-china-s-ai-powerhouse-puts-ecosystem-control-on-your' }), { skift: true, faelles: [] });
t('helt nyt emne stoppes', emneskift('Can Individual Sovereignty Truly Exist in the Modern World?', { slug: 'beyond-the-blockchain-understanding-bitcoin-s-philosophical-challenge', titel: 'Beyond the Blockchain: Bitcoin\'s Philosophical Challenge' }), { skift: true, faelles: [] });

// Intet at måle: stopper ikke.
t('uden gammel titel og slug', emneskift('Anything', {}).skift, false);

console.log(fejl ? `\n${fejl} fejl` : '\nAlle OK');
process.exitCode = fejl ? 1 : 0;
