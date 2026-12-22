// Fælles udtræk til /data/ai-api-prices/ og dens CSV/JSON (22/12-2026, "links udefra" punkt B).
// Tallene kommer KUN fra src/lib/ai-priser.mjs, så siden, filerne og værktøjerne aldrig er uenige.
// Prisskift (`skift`) vælges ud fra byggedatoen; sitet bygges hver dag, så skiftet slår igennem af sig selv.
import { MODEL_PRICING, PRIS_KILDER, PRIS_TJEKKET } from './ai-priser.mjs';

export function prisraekker(nu = new Date()) {
  const dag = nu.toISOString().slice(0, 10);
  return MODEL_PRICING.map((m) => {
    const aktiv = m.skift && dag >= m.skift.dato ? { ...m, ...m.skift } : m;
    const kilde = PRIS_KILDER.find((k) => k.name === m.provider)?.url ?? '';
    return {
      provider: m.provider,
      model: m.name,
      input_usd_per_1m: aktiv.input,
      output_usd_per_1m: aktiv.output,
      // Et typisk kald: 2.000 tokens ind, 500 ud. Gør modellerne sammenlignelige i én kolonne.
      typical_request_usd: Math.round(((aktiv.input * 2000 + aktiv.output * 500) / 1e6) * 1e6) / 1e6,
      note: (m.skift && dag >= m.skift.dato ? m.skift.note : m.note) ?? '',
      source: kilde,
      checked: PRIS_TJEKKET,
    };
  });
}
export { PRIS_KILDER, PRIS_TJEKKET };
