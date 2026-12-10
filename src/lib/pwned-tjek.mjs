// Logikken bag /tools/password-leak-checker (Jacobs ja 10/12-2026). Bruger Have I Been Pwned's
// Pwned Passwords-API med k-anonymitet (læst på haveibeenpwned.com/API/v3 10/12-2026):
// kun de første 5 tegn af passwordets SHA-1 sendes; svaret er alle kendte hash-endelser med det
// præfiks, og sammenligningen sker lokalt. Ingen nøgle, ingen grænse, CORS tilladt.
// Add-Padding: true giver 800-1.000 linjer pr. svar; fyldlinjerne har tallet 0 og skal ignoreres.

export const API = 'https://api.pwnedpasswords.com/range/';
export const KILDE = { navn: 'Have I Been Pwned - Pwned Passwords API', url: 'https://haveibeenpwned.com/API/v3#PwnedPasswords', tjekket: '2026-12-10' };

// SHA-1 som 40 store hex-tegn. crypto.subtle findes både i browseren (kun over https) og i Node.
export async function sha1Hex(tekst) {
  const buf = await globalThis.crypto.subtle.digest('SHA-1', new TextEncoder().encode(tekst));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function delHash(hash) {
  return { prefiks: hash.slice(0, 5), rest: hash.slice(5) };
}

// Finder hvor mange gange endelsen optræder i API-svaret. Fyldlinjer (0) tæller ikke.
export function findAntal(svar, rest) {
  const maal = rest.toUpperCase();
  for (const linje of String(svar).split(/\r?\n/)) {
    const [suf, n] = linje.trim().split(':');
    if (suf && suf.toUpperCase() === maal) { const tal = parseInt(n, 10) || 0; return tal; }
  }
  return 0;
}

// Et groft, lokalt styrke-tjek ved siden af lækage-tjekket.
export function styrke(pw) {
  const klasser = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const raad = [];
  if (pw.length < 12) raad.push('Use at least 12 characters - length matters more than symbols.');
  if (klasser < 3 && pw.length < 16) raad.push('Mix upper and lower case, numbers and symbols, or use a longer passphrase.');
  if (/(.)\1{2,}/.test(pw)) raad.push('Avoid repeating the same character.');
  if (/^(?:123|abc|qwe|pass|admin|welcome)/i.test(pw)) raad.push('Avoid common starts like 123, abc, qwerty or password.');
  return { laengde: pw.length, klasser, raad };
}
