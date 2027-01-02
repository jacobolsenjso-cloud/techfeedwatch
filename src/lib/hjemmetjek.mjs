// Home Tech Check (/home-tech-check/, Jacobs ja 2/1-2027): et hus, man går rundt i. Lyset tændes i hvert rum, man har tjekket,
// og til sidst får man en huskeliste. Ren logik uden DOM. Test: test-hjemmetjek.mjs. Tegninger: hjemmetjek-billeder.mjs.
// Faste regler: "Yes" er altid det gode svar. Ingen karakter eller score. Ingen slutdatoer hos os - vi linker til producentens egen side.
export const TJEKKET = 'January 2, 2027';

// Hver side er åbnet 2/1-2027
export const KILDER = {
  smart: { navn: 'NCSC: smart devices at home', url: 'https://www.ncsc.gov.uk/guidance/smart-devices-in-the-home' },
  kamera: { navn: 'NCSC: smart security cameras', url: 'https://www.ncsc.gov.uk/guidance/smart-security-cameras-using-them-safely-in-your-home' },
  enheder: { navn: 'NCSC: protect your devices', url: 'https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/protect-your-devices' },
  brugt: { navn: 'NCSC: second-hand devices', url: 'https://www.ncsc.gov.uk/guidance/buying-selling-second-hand-devices' },
  fbi: { navn: 'FBI: old routers', url: 'https://www.ic3.gov/PSA/2025/PSA250507' },
  cisa: { navn: 'CISA: home Wi-Fi', url: 'https://www.cisa.gov/audiences/high-risk-communities/projectupskill/module5' },
};

const GOOGLE_HJEM = { navn: 'Google Nest', url: 'https://support.google.com/product-documentation/answer/10231940?hl=en' };
const RING = { navn: 'Ring', url: 'https://ring.com/support/articles/ri2p1/Information-on-Device-Security-Updates' };
const APPLE = { navn: 'Apple', url: 'https://support.apple.com/en-us/100100' };
const SAMSUNG = { navn: 'Samsung Galaxy', url: 'https://security.samsungmobile.com/workScope.smsb' };
const amazon = (navn, id) => ({ navn, url: `https://www.amazon.com/gp/help/customer/display.html?nodeId=${id}` });

// naar: 1 = først, 2 = denne uge, 3 = når der er tid
export const NAAR = { 1: 'Do this first', 2: 'Do this week', 3: 'When you have time' };
export const SVAR = { ja: 'Yes', nej: 'No', ved: 'Not sure' };

const opdatering = (ting, hvor, kilde = 'enheder', naar = 1) => ({
  q: 'Does it still get updates?', hjaelp: hvor,
  nej: { naar, t: `Plan to replace your ${ting}`, h: 'New security problems may not be fixed on it. Replace it when you can.', kilde },
  ved: { naar: 2, t: `Find out if your ${ting} still gets updates`, h: hvor, kilde, maerker: true },
});
const kode = (ting, kilde) => ({
  q: 'Did you change the password it came with?', hjaelp: 'Say yes if you made your own password when you set it up.',
  nej: { naar: 1, t: `Change the password on your ${ting}`, h: 'Put three random words together. Do not use a password you have on other accounts.', kilde },
  ved: { naar: 1, t: `Set a new password on your ${ting}`, h: 'If you cannot remember changing it, make a new one now. Three random words work well.', kilde },
});
const laas = (ting) => ({
  q: 'Does it ask for a code, face or fingerprint?', hjaelp: 'This is the screen lock. It keeps others out if you lose it.',
  nej: { naar: 1, t: `Turn on the screen lock on your ${ting}`, h: 'Look in Settings for Security or Screen lock.', kilde: 'enheder' },
  ved: { naar: 1, t: `Check the screen lock on your ${ting}`, h: 'Turn the screen off and on again. If it opens without a code, face or fingerprint, turn the lock on in Settings.', kilde: 'enheder' },
});
const totrin = (ting) => ({
  q: 'Is 2-step verification on in its app?', hjaelp: 'You then need a code or a tap on your phone, and not only a password, to sign in.',
  nej: { naar: 2, t: `Turn on 2-step verification for your ${ting}`, h: 'Look in the app under Account or Security. Not every app has it.', kilde: 'smart' },
  ved: { naar: 2, t: `Check 2-step verification for your ${ting}`, h: 'Look in the app under Account or Security. Turn it on if it is there.', kilde: 'smart' },
});
const apps = (ting) => ({
  q: 'Did you remove the apps you do not use?', hjaelp: 'Say yes if there are none. Fewer apps means fewer things to keep updated.',
  nej: { naar: 3, t: `Remove old apps from your ${ting}`, h: 'Delete the ones you never open. Get new ones only from the official app store.', kilde: 'enheder' },
  ved: { naar: 3, t: `Look through the apps on your ${ting}`, h: 'Delete the ones you never open.', kilde: 'enheder' },
});

// Rækkefølgen er husets rækkefølge, oppefra og ned
export const TING = {
  tablet: {
    navn: 'Old tablet', kort: 'tablet', rum: 'Bedroom',
    kan: 'An old tablet may still be signed in to your mail, photos and other accounts.',
    maerker: [APPLE, SAMSUNG, amazon('Amazon Fire', 'G3YFLQ5Z33MZA6FT')],
    spoerg: { opdatering: opdatering('tablet', 'Open Settings and look for Software update. Then look for your model on the maker\'s page.'), laas: laas('tablet'), apps: apps('tablet') },
  },
  router: {
    navn: 'Wi-Fi router', kort: 'router', rum: 'Office',
    kan: 'Your home internet goes through it. The FBI has warned that criminals use routers that no longer get updates to hide who they are online.',
    maerker: [{ navn: 'ASUS', url: 'https://www.asus.com/event/network/EOL-product/' }, { navn: 'Linksys', url: 'https://www.linksys.com/pages/linksys-product-end-of-life' }, { navn: 'NETGEAR', url: 'https://www.netgear.com/about/eos/' }, { navn: 'TP-Link', url: 'https://www.tp-link.com/us/support/faq/3562/' }],
    spoerg: {
      opdatering: opdatering('router', 'Find the model on the label under the router. Then look at the maker\'s page. Did it come from your internet provider? Ask them.', 'fbi'),
      kode: { ...kode('router', 'smart'), hjaelp: 'This is the password for the router\'s settings. It is not the same as your Wi-Fi password.' },
      fjern: {
        q: 'Is remote management off?', hjaelp: 'It lets someone log in to the router over the internet. Turn it off if you do not need it.',
        nej: { naar: 1, t: 'Turn off remote management on your router', h: 'Open the router\'s settings or app. It may also be called remote access.', kilde: 'cisa' },
        ved: { naar: 2, t: 'Check remote management on your router', h: 'Open the router\'s settings or app and turn it off if you do not need it. Your internet provider can help.', kilde: 'cisa' },
      },
    },
  },
  tv: {
    navn: 'Smart TV', kort: 'TV', rum: 'Living room',
    kan: 'A smart TV is a computer with a big screen. It has apps and accounts, and it needs updates too.',
    maerker: [amazon('Amazon Fire TV', 'G6SH55LKBSAZ2BAK'), { ...GOOGLE_HJEM, navn: 'Google TV Streamer' }],
    spoerg: {
      opdatering: {
        ...opdatering('TV', 'Open Settings on the TV and look for Software update or About. Then look at the maker\'s page.', 'enheder', 2),
        nej: { naar: 2, t: 'Plan to replace your TV', h: 'New security problems may not be fixed on it. Replace it when you can.', kilde: 'enheder' },
      },
      apps: apps('TV'),
    },
  },
  hoejttaler: {
    navn: 'Smart speaker', kort: 'smart speaker', rum: 'Kitchen',
    kan: 'It has a microphone, and it may control other things in your home. Anyone who gets into the account may be able to use it too.',
    maerker: [amazon('Amazon Echo', 'GMZQWNQRVENX4GTQ'), GOOGLE_HJEM],
    spoerg: { opdatering: opdatering('smart speaker', 'Open the app you use with the speaker and look for the device\'s settings. Then look at the maker\'s page.', 'enheder', 2), totrin: totrin('smart speaker') },
  },
  telefon: {
    navn: 'Phone', kort: 'phone', rum: 'Hall',
    kan: 'It may hold your photos, messages and bank app. Without updates, new security problems may not get fixed.',
    maerker: [APPLE, { navn: 'Google Pixel', url: 'https://support.google.com/pixelphone/answer/4457705?hl=en' }, SAMSUNG],
    spoerg: {
      opdatering: opdatering('phone', 'Open Settings and look for Software update. Then look for your model on the maker\'s page.'),
      laas: laas('phone'),
      find: {
        q: 'Can you find or erase it if you lose it?', hjaelp: 'Phones have a feature for this. It must be on before the phone is lost.',
        nej: { naar: 2, t: 'Turn on the feature that finds your phone', h: 'Search for "find" in Settings. You can then lock or erase the phone from another device.', kilde: 'enheder' },
        ved: { naar: 2, t: 'Check that you can find your phone', h: 'Search for "find" in Settings and turn it on.', kilde: 'enheder' },
      },
    },
  },
  doerklokke: {
    navn: 'Video doorbell', kort: 'video doorbell', rum: 'Front door',
    kan: 'It is a camera at your door. Anyone who gets into the account may be able to see who comes and goes.',
    maerker: [GOOGLE_HJEM, RING],
    spoerg: { opdatering: opdatering('video doorbell', 'Open the doorbell\'s app and look for device settings. Then look at the maker\'s page.'), kode: { ...kode('video doorbell', 'smart'), hjaelp: 'This is the password for the app or account you use with it. Say yes if you made your own.' }, totrin: totrin('video doorbell') },
  },
  kamera: {
    navn: 'Security camera', kort: 'security camera', rum: 'Garden',
    kan: 'In rare cases, strangers have been able to see the live picture from a home camera. A password that is easy to guess makes it easier.',
    maerker: [GOOGLE_HJEM, RING],
    spoerg: {
      opdatering: opdatering('security camera', 'Open the camera\'s app and look for update or software. It may be called firmware. Then look at the maker\'s page.'),
      kode: kode('security camera', 'kamera'),
      fjern: {
        q: 'Is remote viewing off, or on only because you use it?', hjaelp: 'Remote viewing lets you see the picture when you are away from home.',
        nej: { naar: 2, t: 'Turn off remote viewing on your camera', h: 'Look in the camera\'s app. Alerts may stop when it is off, so keep it on if you need them.', kilde: 'kamera' },
        ved: { naar: 2, t: 'Check remote viewing on your camera', h: 'Look in the camera\'s app. Turn it off if you never look at the picture when you are out.', kilde: 'kamera' },
      },
    },
  },
};

const ids = Object.keys(TING);
// tilstand: { [ting]: { ikke: true } | { [spørgsmål]: 'ja'|'nej'|'ved' } }
export const nytHus = () => ({});
export function svarPaa(hus, ting, q, v) {
  if (!TING[ting]?.spoerg[q] || !SVAR[v]) return hus;
  const { ikke, ...foer } = hus[ting] || {};
  return { ...hus, [ting]: { ...foer, [q]: v } };
}
export const harIkke = (hus, ting) => (TING[ting] ? { ...hus, [ting]: { ikke: true } } : hus);

const besvaret = (hus, ting) => Object.keys(TING[ting].spoerg).filter((q) => hus[ting]?.[q]);
export const faerdig = (hus, ting) => !!hus[ting]?.ikke || besvaret(hus, ting).length === Object.keys(TING[ting].spoerg).length;

export function opgaver(hus) {
  const ud = [];
  for (const ting of ids) for (const [q, s] of Object.entries(TING[ting].spoerg)) {
    const v = hus[ting]?.[q];
    if (v === 'nej' || v === 'ved') ud.push({ id: `${ting}-${q}`, ting, ...s[v] });
  }
  return ud.sort((a, b) => a.naar - b.naar); // stabil: husets rækkefølge bevares inden for hver gruppe
}

// Skiltet på rummet
export function skilt(hus, ting) {
  const h = hus[ting], alle = Object.keys(TING[ting].spoerg).length;
  if (h?.ikke) return { slags: 'ikke', tekst: 'Not here' };
  const n = besvaret(hus, ting).length;
  if (!n) return { slags: 'ny', tekst: 'Check' };
  if (n < alle) return { slags: 'delvis', tekst: `${n} of ${alle}` };
  const o = opgaver(hus).filter((x) => x.ting === ting).length;
  return o ? { slags: 'goer', tekst: `${o} to do` } : { slags: 'klar', tekst: 'Done' };
}

export function status(hus) {
  const o = opgaver(hus);
  return { tjekket: ids.filter((t) => faerdig(hus, t)).length, ialt: ids.length, har: ids.filter((t) => besvaret(hus, t).length).length, opgaver: o.length, foerst: o.filter((x) => x.naar === 1).length };
}

const flere = (n, en, mange) => `${n} ${n === 1 ? en : mange}`;
export function overskrift(hus) {
  const s = status(hus);
  if (!s.har && s.tjekket === s.ialt) return ['Nothing to check', 'You have none of the seven things. Go back to the house if you missed one.'];
  if (!s.har) return ['Nothing to check', 'You did not choose any of the seven things. Go back to the house if you missed one.'];
  const i = `You looked at ${flere(s.har, 'thing', 'things')} in your home.`;
  if (!s.opgaver) return ['Your list is empty', `${i} From your answers, we found nothing to add. Keep updates on, and look again in a few months.`];
  return [flere(s.opgaver, 'thing to do', 'things to do'), `${i} ${s.foerst ? `Start with the ${s.foerst === 1 ? 'one' : s.foerst} at the top.` : 'None of them are urgent.'}`];
}

// Listen til en selv. Det er den eneste kopi med svarene i.
export function listeTekst(hus) {
  const o = opgaver(hus), ud = ['My Home Tech Check list'];
  for (const n of [1, 2, 3]) {
    const g = o.filter((x) => x.naar === n);
    if (g.length) ud.push('', `${NAAR[n]}:`, ...g.map((x) => `[ ] ${x.t}. ${x.h}`));
  }
  return [...ud, '', 'https://techfeedwatch.com/home-tech-check/'].join('\n');
}
// Til at dele: må ALDRIG sige, hvad man har, eller hvad der er galt - det ville vise fremmede, hvor hjemmet er svagt
export const DELTEKST = 'This house has seven rooms and seven things to check. Can you turn on all the lights? https://techfeedwatch.com/home-tech-check/';
