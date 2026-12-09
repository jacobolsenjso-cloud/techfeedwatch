// Dagens dato til kontrol-modellerne (9/12-2026, målt): uden datoen tror Gemini, at 2026 ligger i fremtiden.
// Kontrollanten meldte to rigtige Gartner-undersøgelser (1/9-2026 og 30/11-2026) som "2024, ikke 2026" og
// "kan ikke være udgivet i december 2026" - Jacob fik 4 falske advarsler på /godkend. Research-trinnet
// (soegning.mjs) havde datoen; kontrollen og slutkontrollen havde den ikke.
export const idagLinje = (nu = new Date()) =>
  `Today is ${new Date(nu).toISOString().slice(0, 10)}. A date on or before today is in the past or present, not the future. A study, event, product or release that is newer than your training data is not wrong for that reason alone.`;
