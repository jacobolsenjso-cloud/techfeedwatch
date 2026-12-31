// Værktøjerne på Pinterest (31/12-2026, Jacob: "Byg de første 20").
//
// Ét sted med rækkefølge og tekster. Billederne (1000x1500) ligger i public/pin-tools/ og laves med:
//   node lav-delekort.mjs --pins              kun dem, der mangler eller har ny tekst
//   node lav-delekort.mjs --pins --kun=pdf    kun dem med det ord i navnet (laves altid igen)
// Feedet er /pinterest-tools.xml (src/pages/pinterest-tools.xml.js). Pinterest lægger dem på tavlen "Free Online Tools".
//
// fra = den dag, værktøjet må komme med i feedet. Pinterest kan lægge op til 200 op om dagen, så datoerne holder farten
// nede: mandag, onsdag og fredag. Sitet er statisk, så værktøjet kommer med ved første bygning på eller efter datoen
// (prune-videos.yml bygger ca. hver 3. dag). Ret aldrig fra eller slug på et værktøj, der er kommet ud: så kan det blive lagt op igen.
//
// overskrift + punkter står på billedet. titel (højst 100 tegn) og tekst bliver opslagets titel og beskrivelse.
// Skriv kun det, værktøjets egen side siger, og ingen tal, der ændrer sig.
export const VAERKTOEJSPINS = [
  { slug: 'merge-pdf', fra: '2026-12-31', overskrift: 'Merge PDF Files Free',
    punkter: ['Put the files in any order', 'Download one combined PDF', 'Nothing is uploaded'],
    titel: 'Merge PDF Files Free: Combine PDFs in Your Browser',
    tekst: 'Pick two or more PDF files, put them in the right order and download one combined PDF. It runs in your browser, so your files never leave your computer. Free, no sign-up.' },
  { slug: 'password-leak-checker', fra: '2027-01-04', overskrift: 'Has Your Password Been Leaked?',
    punkter: ['Checks known data breaches', 'Your password stays on your device', 'Free, no sign-up'],
    titel: 'Has Your Password Been Leaked? Free Password Check',
    tekst: 'Find out if a password shows up in known data breaches. Only the first 5 characters of its scrambled code (a hash) are sent, never the password itself. Free, no sign-up.' },
  { slug: 'news-globe', fra: '2027-01-06', overskrift: 'See the World’s News Sites on a Globe',
    punkter: ['Spin the globe', 'Choose an age or a country', 'See who is behind each site'],
    titel: 'News Globe: Explore News Sites Around the World',
    tekst: 'Spin a globe of new and old news sites from many countries. Choose an age, pick a country and see who is behind each site. Free, no sign-up.' },
  { slug: 'image-compressor', fra: '2027-01-08', overskrift: 'Make Your Images Smaller',
    punkter: ['Resize and compress', 'Save as JPG, PNG or WebP', 'Nothing is uploaded'],
    titel: 'Free Image Compressor: Resize and Convert to JPG, PNG or WebP',
    tekst: 'Resize, compress and convert images in your browser. See the size before and after, then download the smaller file. Your pictures are not uploaded. Free, no sign-up.' },
  { slug: 'password-generator', fra: '2027-01-11', overskrift: 'Make a Strong Password',
    punkter: ['Choose the length', 'Add numbers and symbols', 'Check one you already have'],
    titel: 'Strong Password Generator: Free and Private',
    tekst: 'Make a strong, random password in one click. Choose the length and the types of characters, or check how strong an old password is. Everything happens in your browser. Free, no sign-up.' },
  { slug: 'storage-calculator', fra: '2027-01-13', overskrift: 'How Many Photos Fit on Your Drive?',
    punkter: ['Works for photos, video and music', 'Pick your drive or card size', 'See why 1 TB shows as 931 GB'],
    titel: 'How Many Photos, Videos or Songs Fit on Your Drive?',
    tekst: 'Choose the size of your drive or memory card and see how many photos, songs or minutes of video fit. It also shows the size Windows will display, and why. Free, no sign-up.' },
  { slug: 'word-counter', fra: '2027-01-15', overskrift: 'Free Word and Character Counter',
    punkter: ['Counts while you type', 'Shows the reading time', 'See if it fits a title or a post'],
    titel: 'Free Word Counter: Words, Characters and Reading Time',
    tekst: 'Paste or type your text and see words, characters, sentences and reading time right away. You can also see if it fits a Google title or a post on X. Free, no sign-up.' },
  { slug: 'pc-passport', fra: '2027-01-18', overskrift: 'Which PC Programs Need an Update?',
    punkter: ['Find old programs', 'See what has lost support', 'Spot double installs'],
    titel: 'PC Passport: See Which Windows Programs Need an Update',
    tekst: 'Paste one list from Windows and see which programs need an update, which have lost support and which are installed twice. Your list stays in your browser. Free, for Windows PCs.' },
  { slug: 'loan-calculator', fra: '2027-01-20', overskrift: 'How Much Interest Will You Pay?',
    punkter: ['See the monthly payment', 'See the total interest', 'For fixed-rate loans'],
    titel: 'Loan Payment Calculator: Monthly Payment and Total Interest',
    tekst: 'Enter the amount, the yearly interest rate and the number of years. See the monthly payment and what the loan costs in interest. For fixed-rate loans, without fees. Free, no sign-up.' },
  { slug: 'website-history-checker', fra: '2027-01-22', overskrift: 'How Old Is That Website?',
    punkter: ['See when it was registered', 'Follow it on a timeline', 'Open old copies of the site'],
    titel: 'How Old Is That Website? Free Website History Checker',
    tekst: 'Type a web address and see on a timeline when it was registered and last changed company. Then open old copies at the Internet Archive. Works for .com and many other endings, but not all. Free, no sign-up.' },
  { slug: 'split-pdf', fra: '2027-01-25', overskrift: 'Take Pages Out of a PDF',
    punkter: ['Choose the pages you want', 'Or save each page as a file', 'Nothing is uploaded'],
    titel: 'Split a PDF Free: Save Only the Pages You Need',
    tekst: 'Choose a PDF and type the pages you want. Each part becomes its own file. It runs in your browser, so your document never leaves your computer. Free, no sign-up.' },
  { slug: 'contrast-checker', fra: '2027-01-27', overskrift: 'Can People Read Your Colors?',
    punkter: ['Pick a text and background color', 'See a live preview', 'Check it against WCAG'],
    titel: 'Color Contrast Checker: Is Your Text Easy to Read?',
    tekst: 'Pick a text color and a background color and see at once if they are easy to read together. Checks the WCAG AA and AAA rules for accessible design. Free, no sign-up.' },
  { slug: 'percentage-calculator', fra: '2027-01-29', overskrift: 'Percentages Made Easy',
    punkter: ['Discounts, tips and VAT', 'Change between two numbers', 'Work back from a total'],
    titel: 'Percentage Calculator: Discounts, Tips, VAT and Change',
    tekst: 'Work out discounts, tips, VAT and the change between two numbers. You can also work backwards from a total. Free, no sign-up.' },
  { slug: 'why-wont-it-install', fra: '2027-02-01', overskrift: 'Why Won’t It Install?',
    punkter: ['Paste the Windows error', 'See where it got stuck', 'Get one step at a time'],
    titel: 'Why Won’t It Install? Help With Windows Install Errors',
    tekst: 'Paste the error code or the whole message from Windows. See where the install got stuck and what to try first, one step at a time. Your message stays in your browser. Free.' },
  { slug: 'inflation-calculator', fra: '2027-02-03', overskrift: 'What Will Your Money Be Worth?',
    punkter: ['Choose amount and years', 'See future prices', 'See what your money can buy'],
    titel: 'Inflation Calculator: What Will Your Money Be Worth?',
    tekst: 'Enter an amount, an inflation rate and a number of years. See what the same things could cost later, and what your money would buy. Free, no sign-up.' },
  { slug: 'ai-answer-checker', fra: '2027-02-05', overskrift: 'Check an AI Answer Before You Use It',
    punkter: ['Paste the whole answer', 'See what to fix', 'See what to look up yourself'],
    titel: 'AI Answer Checker: Check What ChatGPT, Claude or Gemini Wrote',
    tekst: 'Paste a whole AI answer. The tool checks its code, commands and text and gives you one list of what to fix and what to look up yourself. Free, no sign-up.' },
  { slug: 'pc-power-cost-calculator', fra: '2027-02-08', overskrift: 'What Does Your PC Cost to Run?',
    punkter: ['Enter watts and hours', 'Use your own power price', 'See cost per month and year'],
    titel: 'What Does Your PC Cost to Run? Power Cost Calculator',
    tekst: 'Enter how many watts your computer uses, how many hours a day it runs and your electricity price. See the cost per month and per year. Free, no sign-up.' },
  { slug: 'readability-checker', fra: '2027-02-10', overskrift: 'Is Your Text Easy to Read?',
    punkter: ['Get a reading score', 'See the school grade level', 'Nothing is uploaded'],
    titel: 'Free Readability Checker: Is Your Text Easy to Read?',
    tekst: 'Paste your text and see its Flesch Reading Ease score and U.S. grade level. Short sentences and simple words make it easier to read. Free, no sign-up.' },
  { slug: 'local-ai-calculator', fra: '2027-02-12', overskrift: 'Can Your PC Run Its Own AI?',
    punkter: ['Enter the model size', 'Enter your memory', 'See if it should fit'],
    titel: 'Can My Computer Run This AI Model? Free Check',
    tekst: 'Want to run an AI model on your own computer? Enter the model size and your memory and get an estimate of whether it fits. Free, no sign-up.' },
  { slug: 'code-to-image', fra: '2027-02-15', overskrift: 'Turn Code Into a Nice Picture',
    punkter: ['Choose a color theme', 'Add a window frame', 'Download or copy the image'],
    titel: 'Code to Image: Turn a Code Snippet Into a Clean Picture',
    tekst: 'Paste a piece of code and get a clean image for a slide, a post or a README. Choose the theme, the font size and the frame, then download the PNG. Free, no sign-up.' },
];

export const PINFEED = '/pinterest-tools.xml';
export const vaerktoejspinUrl = (slug) => `https://techfeedwatch.com/pin-tools/${slug}.jpg`;
// Dem, der må være i feedet nu. Den nyeste øverst.
export const pinsNu = (nu = new Date()) => VAERKTOEJSPINS.filter((p) => new Date(`${p.fra}T00:00:00Z`) <= nu).reverse();
// Gemmes i pin-tekster.json, så testen kan se, om et billede er forældet
export const pinTekst = (p) => [p.overskrift, ...p.punkter].join(' | ');
