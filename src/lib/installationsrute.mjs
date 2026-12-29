// Logikken bag /tools/why-wont-it-install (28/12-2026). Kører kun i browseren og i test-installationsrute.mjs. Intet net, intet gemmes.
// Kodernes betydning er fra Microsofts egne lister (KILDER). De seks stop er vores egen inddeling, og det står på siden.
// Regel: trinene må aldrig bede nogen rette i registreringsdatabasen, slette i Windows' mapper eller slå sikkerhed fra.

export const KILDER = {
  setup: ['Windows Installer error codes', 'https://learn.microsoft.com/en-us/windows/win32/msi/error-codes'],
  besked: ['Windows Installer error messages', 'https://learn.microsoft.com/en-us/windows/win32/msi/windows-installer-error-messages'],
  system: ['Windows system error codes', 'https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes'],
  winget: ['winget return codes', 'https://github.com/microsoft/winget-cli/blob/master/doc/windows/package-manager/winget/returnCodes.md'],
  update: ['Common Windows Update errors', 'https://learn.microsoft.com/en-us/troubleshoot/windows-client/installing-updates-features-roles/common-windows-update-errors'],
  hjaelp: ['Troubleshoot problems updating Windows', 'https://support.microsoft.com/en-us/windows/troubleshoot-problems-updating-windows-188c2b0f-10a7-d72f-65b8-32d177eb136c'],
};

export const STOP = [
  { navn: 'Download', hvad: 'The setup file or update could not be fetched.', opskrift: 'net' },
  { navn: 'Safety check', hvad: 'The file is damaged, or it did not pass a check.', opskrift: 'nyfil' },
  { navn: 'Room and access', hvad: 'The PC lacks space or permission, or the program does not fit this PC.', opskrift: 'rum' },
  { navn: 'Old version out', hvad: 'An older or existing version is in the way.', opskrift: 'gammel' },
  { navn: 'New files in', hvad: 'Something stopped Windows while it put the new files in place.', opskrift: 'optaget' },
  { navn: 'Finish', hvad: 'The files are in place, but the last bit is missing.', opskrift: 'genstart' },
];

const IGEN = { t: 'Restart your PC', d: 'Save your work and restart. Then run the setup again.' };
const NYFIL = { t: 'Download the setup file again', d: "Delete the file you have. Get a new one from the maker's own site." };
const STOETTE = { t: 'Ask the maker for help', d: 'Copy the note below and send it to the support team of the program.' };
const LUK = { t: 'Close the program', d: 'Close all its windows. Look near the clock too: right-click its icon and pick Exit or Quit.' };
const ADMIN = { t: 'Run the setup as administrator', d: "Do this only if the file is from the maker's own site. Right-click the setup file and pick Run as administrator." };
const ARBEJDE = { t: 'Is it a work or school PC?', d: 'Then ask the IT department. They may have to install it for you.' };
const FEJLFINDER = { t: 'Run the Windows Update troubleshooter', d: 'On Windows 11: open Settings, System, Troubleshoot, Other troubleshooters. Pick Run next to Windows Update.', link: KILDER.hjaelp[1], linkTekst: "See Microsoft's guide, also for Windows 10" };
const SOEG = { t: 'Check for updates again', d: 'Restart your PC. Then open Settings, Windows Update, and pick Check for updates.' };
const MSHJAELP = { t: "Follow Microsoft's guide", d: 'It has more steps for updates that will not install.', link: KILDER.hjaelp[1], linkTekst: 'Troubleshoot problems updating Windows' };

export const OPSKRIFTER = {
  net: [{ t: 'Check your connection', d: 'Open two other websites. If they are slow or do not open, restart your router first.' }, { t: 'Try again a little later', d: 'The server may be busy. Wait half an hour and try once more.' }, { t: 'Try another network', d: 'Work, school and hotel networks can block downloads. Try at home or share the connection from your phone.' }, ARBEJDE],
  nyfil: [NYFIL, { t: 'Check that it is the right file', d: 'The file name should end in .exe or .msi, and the size should match what the maker writes.' }, IGEN, STOETTE],
  plads: [{ t: 'See what takes up space', d: 'Open Settings, System, Storage.' }, { t: 'Empty the Recycle Bin', d: 'Look inside first. What you empty is gone.' }, { t: 'Move or remove something big', d: 'Uninstall a program you no longer use, or move videos to another drive. Then run the setup again.' }],
  adgang: [ADMIN, { t: 'Use an administrator account', d: 'Open Settings, Accounts, Your info. It should say Administrator under your name. If not, ask the person who set up the PC.' }, IGEN, ARBEJDE, STOETTE],
  rum: [{ t: 'Check the space on your PC', d: 'Open Settings, System, Storage.' }, ADMIN, { t: 'Check that the program fits your PC', d: "Open Settings, System, About. Compare System type and Windows version with the maker's requirements." }, ARBEJDE, STOETTE],
  regel: [ARBEJDE, { t: 'Is it your own PC?', d: 'Then a rule on the PC still blocks this setup. Ask the person who set it up.' }, STOETTE],
  passer: [{ t: 'See which Windows you have', d: 'Open Settings, System, About. Look at System type and Windows version.' }, { t: 'Find the version that fits', d: "Look at the maker's download page for your system type: x64, ARM or 32-bit." }, STOETTE],
  gammel: [{ ...IGEN, d: 'Save your work and restart. Then run the new setup file again.' }, { t: 'Remove the old version', d: 'Open Settings, Apps, Installed apps. Find the program and pick Uninstall. Make a copy of your own files first if the program stores any.' }, { t: 'Get the same old version again', d: "Download the exact old setup file from the maker's own site. Run it and pick Repair or Remove. Then install the new version." }, STOETTE],
  findes: [{ t: 'Open the program you have', d: 'Look at its version, often under Help or About. You may already have the newest one.' }, { t: 'Want the other version instead?', d: 'Open Settings, Apps, Installed apps, and uninstall the one you have. Make a copy of your own files first. Then run the setup again.' }, STOETTE],
  optaget: [LUK, IGEN, NYFIL, STOETTE],
  anden: [{ t: 'Let the other install finish', d: 'Look for another setup window. Windows Update can also be busy: see Settings, Windows Update.' }, IGEN, { t: 'Still busy after a restart?', d: 'Wait ten minutes, so programs that update themselves can finish. Then try again.' }, STOETTE],
  mangler: [{ t: 'Find out what is missing', d: "Read the maker's requirements. It is often a shared package, such as .NET or Visual C++." }, { t: 'Install that first', d: 'Get it from the company that makes it. Then run the setup again.' }, STOETTE],
  hukommelse: [{ t: 'Close other programs', d: 'Browsers with many tabs use a lot of memory. Then try again.' }, IGEN, STOETTE],
  genstart: [{ t: 'Restart your PC', d: 'Save your work and restart. This is the last step of the install.' }, { t: 'Open the program', d: 'If it starts, you are done. If not, run the setup once more.' }, STOETTE],
  annulleret: [{ t: 'Run the setup again', d: 'Someone pressed Cancel, or a window was closed. If Windows asks for permission, read the name of the program and answer Yes if you trust it.' }, { t: 'Did you not cancel it?', d: 'Look for a hidden permission window. It can blink on the taskbar.' }, STOETTE],
  tjeneste: [{ ...IGEN, d: 'Save your work and restart normally, not in Safe Mode. Then run the setup again.' }, { t: 'Install waiting Windows updates', d: 'Open Settings, Windows Update, and pick Check for updates.' }, ARBEJDE, STOETTE],
  pakke: [IGEN, NYFIL, ADMIN, STOETTE],
  sti: [{ t: 'Install in the suggested folder', d: 'Run the setup again and keep the folder it suggests.' }, { t: 'Connect the missing drive', d: 'If you once installed the program on a USB drive or network drive, connect it first.' }, STOETTE],
  generel: [IGEN, { t: 'Close other programs', d: 'Then run the setup again.' }, NYFIL, { t: 'Look for more numbers', d: 'Click Details or View log in the setup window, if it is there. Paste the text above. A second number often tells more.' }, STOETTE],
  wgsoeg: [{ t: 'Search for the right name', d: 'Run this in Terminal. Then use the exact Id from the list.', kommando: 'winget search "program name"' }, { t: 'Refresh the list', d: 'This makes winget fetch its list of programs again.', kommando: 'winget source update' }],
  wghash: [{ t: 'Do not skip the check', d: 'The file is not the one winget expected. Often the maker has just released a new one. Wait a day.' }, { t: 'Refresh the list', d: 'Then run your install command again.', kommando: 'winget source update' }, { ...NYFIL, t: "Use the maker's own site" , d: "Download the setup file there instead." }],
  wgvilkaar: [{ t: 'Run the command again', d: 'winget shows the terms. Read them, and answer Y if you agree.' }],
  wgingen: [{ t: 'You may already be up to date', d: 'This list shows what winget can update.', kommando: 'winget upgrade' }, { t: 'Look inside the program', d: 'Some programs only update themselves. Look for Check for updates in the menu.' }],
  wgfast: [{ t: 'See what is pinned', d: 'A pin keeps a program on its current version. Someone set it on purpose.', kommando: 'winget pin list' }, { t: 'Want the update anyway?', d: 'Remove the pin with winget pin remove and the Id from the list. Then update again.' }],
  wgadmin: [{ t: 'Open Terminal as administrator', d: 'Press the Windows key, type terminal, right-click it and pick Run as administrator. Then run the command again.' }, ARBEJDE],
  wgbruger: [{ t: 'Open Terminal the normal way', d: 'This setup must not run as administrator. Close Terminal, open it normally and run the command again.' }, STOETTE],
  wgdele: [{ t: 'Find the one that failed', d: 'Scroll up in the window. Paste the number next to the program that failed.' }, { t: 'Update one at a time', d: 'Pick the program from this list and update only that one.', kommando: 'winget upgrade' }],
  butik: [{ t: 'Try in the Microsoft Store', d: 'Open Microsoft Store, find the app and install it there.' }, { t: 'Update the Store', d: 'In the Store, open Library or Downloads and pick Check for updates.' }, IGEN],
  opdatering: [SOEG, FEJLFINDER, MSHJAELP],
  opnet: [{ t: 'Check your connection', d: 'Open two other websites. Then try the update again.' }, { t: 'Try again a little later', d: 'The update server may be busy.' }, FEJLFINDER, ARBEJDE],
  opur: [{ t: 'Check date and time', d: 'Open Settings, Time & language, Date & time. Turn on Set time automatically.' }, SOEG, FEJLFINDER],
  opfiler: [SOEG, { t: 'Let Windows repair its files', d: 'Open Terminal as administrator and run this. It can take a while. Let it finish.', kommando: 'DISM.exe /Online /Cleanup-Image /RestoreHealth' }, { t: 'Check the files', d: 'Run this in the same window. Then restart and check for updates.', kommando: 'sfc /scannow' }, MSHJAELP],
  opgenstart: [{ t: 'Restart your PC', d: 'Save your work. Open Start, Power, and pick Update and restart if it is there.' }, SOEG, FEJLFINDER],
  opbruger: [{ t: 'Sign in and stay signed in', d: 'Use an administrator account. Start the update again and let the PC restart.' }, FEJLFINDER, ARBEJDE],
};

// kode, stop (null = siger ikke hvor), forklaring, opskrift, kilde. G = siger kun, at noget gik galt.
const G = true;
const RAEKKER = [
  // Setup-filer (Windows Installer)
  ['1602', null, 'The install was cancelled.', 'annulleret', 'setup'],
  ['1603', null, 'The install failed. The number does not say why.', 'generel', 'setup', G],
  ['1604', 5, 'The install was paused and is not complete.', 'genstart', 'setup'],
  ['1610', 3, 'The information about the installed program is damaged.', 'gammel', 'setup'],
  ['1612', 3, 'Windows cannot find the setup file of the version you have.', 'gammel', 'setup'],
  ['1613', 2, 'The setup needs a newer Windows Installer.', 'tjeneste', 'setup'],
  ['1618', 4, 'Another install is already running.', 'anden', 'setup'],
  ['1619', 1, 'The setup file could not be opened.', 'nyfil', 'setup'],
  ['1620', 1, 'The setup file is not valid.', 'nyfil', 'setup'],
  ['1623', 2, 'The language of this setup file does not fit your PC.', 'passer', 'setup'],
  ['1625', 2, 'A rule on the PC does not allow this install.', 'regel', 'setup'],
  ['1631', 2, 'The Windows Installer service did not start.', 'tjeneste', 'setup'],
  ['1632', 2, 'The Temp folder is full or cannot be used.', 'plads', 'setup'],
  ['1633', 2, 'This setup file is not made for your type of PC.', 'passer', 'setup'],
  ['1638', 3, 'Another version of the program is already installed.', 'findes', 'setup'],
  ['1641', 5, 'The install went well, and the PC is restarting.', 'genstart', 'setup'],
  ['1642', 3, 'The update does not match the version you have.', 'gammel', 'setup'],
  ['1652', 2, 'Programs cannot be installed this way in Safe Mode.', 'tjeneste', 'setup'],
  ['1654', 2, 'The program does not support this version of Windows.', 'passer', 'setup'],
  ['3010', 5, 'The install went well. It only needs a restart.', 'genstart', 'setup'],
  ['1303', 2, 'The setup may not use a folder it needs.', 'adgang', 'besked'],
  ['1304', 4, 'A file could not be written.', 'optaget', 'besked'],
  ['1305', 4, 'A file could not be read.', 'optaget', 'besked'],
  ['1306', 4, 'A file is in use by another program.', 'optaget', 'besked'],
  ['1307', 2, 'There is not enough space on the drive.', 'plads', 'besked'],
  ['1310', 4, 'A new file could not be created.', 'optaget', 'besked'],
  ['1311', 1, 'A part of the setup package is missing.', 'nyfil', 'besked'],
  ['1316', 3, 'A setup file could not be read. Microsoft calls it a network error, but it also happens without a network.', 'gammel', 'besked'],
  ['1321', 2, 'The setup may not change a file it needs.', 'adgang', 'besked'],
  ['1327', 2, 'The setup points to a drive that is not there.', 'sti', 'besked'],
  ['1335', 1, 'A part of the setup package is damaged.', 'nyfil', 'besked'],
  ['1500', 4, 'Another install is already running.', 'anden', 'besked'],
  ['1704', 4, 'An earlier install is still paused.', 'anden', 'besked'],
  ['1706', 3, 'Windows cannot find the setup file of the program.', 'gammel', 'besked'],
  ['1714', 3, 'The older version could not be removed.', 'gammel', 'besked'],
  ['1719', 2, 'The Windows Installer service could not be used.', 'tjeneste', 'besked'],
  ['1720', 4, 'A script inside the setup could not run.', 'pakke', 'besked'],
  ['1721', 4, 'A program inside the setup could not run.', 'pakke', 'besked'],
  ['1722', 4, 'A program inside the setup did not finish as expected.', 'pakke', 'besked'],
  ['1723', 4, 'A file inside the setup could not run.', 'pakke', 'besked'],
  ['1730', 3, 'Only an administrator can remove this program.', 'adgang', 'besked'],
  ['1920', 4, 'A background service of the program did not start.', 'pakke', 'besked'],
  ['1923', 4, 'A background service of the program could not be installed.', 'pakke', 'besked'],
  ['1925', 2, 'You need an administrator account to install for all users.', 'adgang', 'besked'],
  // Windows' egne numre, som står inde i de andre beskeder
  ['5', 2, 'Windows said no: access denied.', 'adgang', 'system'],
  ['32', 4, 'A file is in use by another program.', 'optaget', 'system'],
  ['112', 2, 'There is not enough space on the drive.', 'plads', 'system'],
  // winget
  ['0x8A150008', 0, 'The setup file could not be downloaded.', 'net', 'winget'],
  ['0x8A150010', 2, 'There is no setup file that fits this PC.', 'passer', 'winget'],
  ['0x8A150011', 1, 'The file is not the one winget expected.', 'wghash', 'winget'],
  ['0x8A150014', 0, 'winget found no program with that name.', 'wgsoeg', 'winget'],
  ['0x8A150019', 2, 'The command needs administrator rights.', 'wgadmin', 'winget'],
  ['0x8A15001E', 4, 'The app from the Microsoft Store could not be installed.', 'butik', 'winget'],
  ['0x8A15002B', null, 'winget found no update that fits.', 'wgingen', 'winget'],
  ['0x8A15002C', null, 'At least one of the programs was not updated.', 'wgdele', 'winget', G],
  ['0x8A15002D', 1, 'The setup file did not pass a security check.', 'wghash', 'winget'],
  ['0x8A15003A', 2, 'A rule on the PC does not allow this.', 'regel', 'winget'],
  ['0x8A150041', 2, 'The terms of the program were not accepted.', 'wgvilkaar', 'winget'],
  ['0x8A150046', 0, 'The terms of the program list were not accepted.', 'wgvilkaar', 'winget'],
  ['0x8A15004F', 3, 'You already have this version or a newer one.', 'findes', 'winget'],
  ['0x8A150056', 2, 'This setup must not run as administrator.', 'wgbruger', 'winget'],
  ['0x8A15005C', 1, 'The downloaded package could not be unpacked.', 'wghash', 'winget'],
  ['0x8A150061', 3, 'The program is already installed.', 'findes', 'winget'],
  ['0x8A150068', 3, 'The program is pinned, so it is not updated.', 'wgfast', 'winget'],
  ['0x8A150101', 4, 'The program is open right now.', 'optaget', 'winget'],
  ['0x8A150102', 4, 'Another install is already running.', 'anden', 'winget'],
  ['0x8A150103', 4, 'A file is in use by another program.', 'optaget', 'winget'],
  ['0x8A150104', 2, 'The program needs something that is not on your PC.', 'mangler', 'winget'],
  ['0x8A150105', 2, 'There is no more space on your PC.', 'plads', 'winget'],
  ['0x8A150106', 2, 'There is not enough free memory.', 'hukommelse', 'winget'],
  ['0x8A150107', 0, 'The setup needs an internet connection.', 'net', 'winget'],
  ['0x8A150108', null, 'The setup failed. The number does not say why.', 'generel', 'winget', G],
  ['0x8A150109', 5, 'The install only needs a restart to finish.', 'genstart', 'winget'],
  ['0x8A15010A', 2, 'The PC must restart before the program can be installed.', 'tjeneste', 'winget'],
  ['0x8A15010B', 5, 'The PC is restarting to finish the install.', 'genstart', 'winget'],
  ['0x8A15010C', null, 'The install was cancelled.', 'annulleret', 'winget'],
  ['0x8A15010D', 3, 'Another version of the program is already installed.', 'findes', 'winget'],
  ['0x8A15010E', 3, 'You already have a newer version.', 'findes', 'winget'],
  ['0x8A15010F', 2, 'A rule on the PC does not allow this install.', 'regel', 'winget'],
  ['0x8A150110', 2, 'Something the program needs could not be installed.', 'mangler', 'winget'],
  ['0x8A150111', 4, 'Another program is using this program.', 'optaget', 'winget'],
  ['0x8A150113', 2, 'The program does not support this PC.', 'passer', 'winget'],
  ['0x8A150114', 3, 'This setup cannot update the version you have.', 'findes', 'winget'],
  ['0x8A150115', null, "The setup failed with the maker's own error.", 'generel', 'winget', G],
  // Windows Update
  ['0x80072EFD', 0, 'Windows could not reach the update server in time.', 'opnet', 'update'],
  ['0x80072EFE', 0, 'The connection was cut while Windows was downloading.', 'opnet', 'update'],
  ['0x80072EE2', 0, 'The connection to the update server took too long.', 'opnet', 'update'],
  ['0x80D02002', 0, 'The download took too long.', 'opnet', 'update'],
  ['0x80244022', 0, 'The update server is busy.', 'opnet', 'update'],
  ['0x8024401B', 0, 'The network wants a sign-in before it lets Windows through.', 'opnet', 'update'],
  ['0x8024402F', 0, 'The contact with the update server had errors.', 'opnet', 'update'],
  ['0x80072F8F', 0, 'Windows could not make a secure connection to the update server.', 'opur', 'update'],
  ['0x80200053', 1, 'The downloaded update did not pass a check.', 'opdatering', 'update'],
  ['0x8007000D', 1, 'The downloaded update is damaged.', 'opdatering', 'update'],
  ['0x80242006', 1, 'The update has invalid information in it.', 'opdatering', 'update'],
  ['0x80246017', 2, 'Your account may not download this update.', 'opbruger', 'update'],
  ['0x80070422', 2, 'The Windows Update service is not running.', 'opdatering', 'update'],
  ['0x80240022', null, 'All the updates failed. The number does not say why.', 'opdatering', 'update', G],
  ['0x8024000B', null, 'The update was cancelled.', 'opdatering', 'update'],
  ['0x80070570', 4, 'A Windows file is damaged.', 'opfiler', 'update'],
  ['0x800F081F', 4, 'Windows is missing a file it needs for the update.', 'opfiler', 'update'],
  ['0x800F0831', 4, "Windows' own store of files is damaged.", 'opfiler', 'update'],
  ['0x80073701', 4, 'Windows is missing a part it needs for the update.', 'opfiler', 'update'],
  ['0x8007371B', 4, 'Windows is missing a part it needs for the update.', 'opfiler', 'update'],
  ['0x80240020', 5, 'Nobody was signed in, so the update did not finish.', 'opbruger', 'update'],
  ['0x80242014', 5, 'The update only needs a restart.', 'opgenstart', 'update'],
  ['0x80070BC9', 5, 'Windows must restart before it can go on.', 'opgenstart', 'update'],
];
export const KODER = new Map(RAEKKER.map(([kode, stop, hvad, opskrift, kilde, generel = false]) => [kode, { kode, stop, hvad, opskrift, kilde, generel }]));

// Koder skrives på flere måder: 0x80070643, 80070643, -2147023293 og 1603 er samme fejl.
const heks = (n) => '0x' + n.toString(16).toUpperCase().padStart(8, '0');
export function normaliser(raa) {
  let s = String(raa).trim();
  if (/^-\d{9,10}$/.test(s)) s = heks(Number(s) + 2 ** 32);
  else if (/^\d{10}$/.test(s) && Number(s) >= 2 ** 31 && Number(s) < 2 ** 32) s = heks(Number(s));
  else if (/^(0x)?[0-9a-f]{8}$/i.test(s)) s = '0x' + s.slice(-8).toUpperCase();
  else if (/^\d{1,4}$/.test(s)) return String(Number(s));
  else return s;
  // 0x8007XXXX er et almindeligt Windows-nummer pakket ind. Står det ikke selv på listen, slås tallet indeni op.
  if (!KODER.has(s) && s.startsWith('0x8007')) {
    const inde = String(parseInt(s.slice(6), 16));
    if (KODER.has(inde)) return inde;
  }
  return s;
}

// Heksadecimale koder tages altid. Korte tal kun, når ordet foran viser, at det er en fejl, så årstal og versioner ikke tæller.
const ORD = 'errors?|codes?|status|hresult|returned|returning|result|fejl|fejlkode|fehler|fehlercode|erreur|fout|foutcode|c[oó]digo|errore|kod|fel|felkod|feil|feilkode';
// "Status: 32%", "status: 5 of 10" og "result: 5 files" er fremskridt og ikke fejl.
const FREMSKRIDT = /^\s*(?:%|per ?cent\b|pct\b|procent\b|prozent\b|pour cent\b|(?:(?:out )?of|af|av|von|van|sur|de)\s+\d|(?:files|items|updates|packages|steps|sec|secs|seconds|mins|minutes|bytes|[kmgt]i?b|filer|dateien|fichiers|bestanden|sekunder|sekunden|secondes|minutter|minuten|ms)\b)/i;
// Efter "status" og "result" er der endnu flere måder. "Error 1612/1603" og "error 32 file in use" er stadig fejl.
const FREMSKRIDT_STATUS = /^\s*(?:\/\s*\d|on\s+\d+(?![\d]*[-/.:]\d)|(?:s|file|item|update|package|step|second|minute|min)\b)/i;
const erFremskridt = (ord, efter) => FREMSKRIDT.test(efter) || (/^(?:status|result)/i.test(ord) && !/\d{4}$/.test(ord) && FREMSKRIDT_STATUS.test(efter));
const altid = () => true;
export function findKoder(tekst) {
  const t = String(tekst ?? '').slice(0, 200000), fund = [];
  const tag = (re, gruppe = 1, hvis = altid) => { for (const m of t.matchAll(re)) if (hvis(m)) fund.push({ plads: m.index + m[0].lastIndexOf(m[gruppe]), vist: m[gruppe], medOrd: hvis !== altid }); };
  tag(/(?<![\w.])(0x[0-9a-f]{8})(?!\w)/gi);
  tag(/(?<![\w.-])(8[0-9a-f]{7})(?![\w-])/gi);
  tag(/(?<![\w.])(-\d{9,10})(?![\w.]*\d)/g);
  tag(/(?<![\w.,:/+-])(\d{10})(?![\w-]|[.,:/]\d)/g);
  if (/^\s*\d{1,4}\s*[.!]?\s*$/.test(t)) tag(/(\d{1,4})/g);
  else tag(new RegExp(`(?<![a-z])(?:${ORD})(?:\\s+(?:code|kode|number|no\\.?|is|was))?\\s*[:=#(\\[]?\\s*(\\d{1,4}|\\d{10})(?![\\w]|[.,]\\d)`, 'gi'), 1, (m) => !erFremskridt(m[0], t.slice(m.index + m[0].length, m.index + m[0].length + 20)));
  const ud = new Map();
  for (const f of fund.sort((a, b) => a.plads - b.plads)) {
    const kode = normaliser(f.vist);
    if (kode === '0' || kode === '0x00000000') continue;
    // Rene 8- og 10-cifrede tal uden 0x kan være datoer, telefon- eller varenumre. De tæller kun, hvis vi kender koden,
    // eller hvis et 10-cifret tal står lige efter et ord som "exit code" og kan være en Windows-kode.
    if (/^(?:8[0-9a-f]{7}|\d{10})$/i.test(f.vist) && !KODER.has(kode) && !(f.medOrd && /^0x(?:80[0-4]|8A15|C000)/.test(kode))) continue;
    // Samme fejl skrevet to gange tæller én gang, men på den sidste plads.
    const foer = ud.get(kode);
    ud.delete(kode);
    ud.set(kode, { kode, vist: foer?.vist ?? f.vist.replace(/^0X/, '0x') });
  }
  return [...ud.values()].slice(-40);
}

// Beskeder uden nummer. Kun tydelige sætninger på engelsk.
const SAETNINGER = [
  [/another (?:installation|program) is (?:already )?(?:in progress|being installed)/i, '1618'],
  [/not enough (?:disk )?space|disk is full|no more space/i, '112'],
  [/older version .{0,120}cannot be removed/i, '1714'],
  [/another version of this product is already installed/i, '1638'],
  [/access is denied/i, '5'],
  [/is not a valid win32 application|this app can.t run on your pc/i, '1633'],
  [/(?:file|application) is (?:currently )?in use|being used by another process/i, '32'],
  [/package could not be opened/i, '1619'],
  [/system administrator has set policies to prevent this installation/i, '1625'],
];
const erOpdatering = (t) => /windows update|cumulative update|\bKB\d{6,7}\b/i.test(t);

/** @returns status: tom | ukendt | ingen | fundet */
export function laesBesked(tekst) {
  const t = String(tekst ?? '');
  if (!t.trim()) return { status: 'tom' };
  const alle = findKoder(t), ukendte = alle.filter((k) => !KODER.has(k.kode)).map((k) => k.vist).slice(-4);
  let koder = alle.filter((k) => KODER.has(k.kode)).map((k) => ({ ...KODER.get(k.kode), vist: k.vist }));
  let fraTekst = false;
  if (!koder.some((k) => !k.generel)) {
    const s = SAETNINGER.find(([re]) => re.test(t));
    if (s) { koder.push({ ...KODER.get(s[1]), vist: '' }); fraTekst = true; }
  }
  if (!koder.length) return { status: ukendte.length ? 'ukendt' : 'ingen', ukendte };
  // Årsagen står næsten altid inderst: den sidste kode, der siger noget bestemt.
  const aarsag = koder.filter((k) => !k.generel).at(-1) ?? koder.at(-1);
  // Et langt log kan have mange koder. Vis de sidste fire og altid årsagen.
  if (koder.length > 4) koder = koder.filter((k, i) => k === aarsag || i >= koder.length - 3);
  // "Setup failed" i Windows Update skal have trin til Windows Update, ikke til en setup-fil.
  const opskrift = erOpdatering(t) && ['generel', 'adgang', 'optaget', 'pakke', 'nyfil'].includes(aarsag.opskrift) ? 'opdatering' : aarsag.opskrift;
  return { status: 'fundet', koder, aarsag, stop: aarsag.stop, trin: OPSKRIFTER[opskrift], ukendte, fraTekst };
}

export const fraStop = (nr) => ({ status: 'valgt', koder: [], aarsag: null, stop: nr, trin: OPSKRIFTER[STOP[nr].opskrift], ukendte: [], fraTekst: false });

// Teksten til support. Den indsatte besked kommer aldrig med, for den kan indeholde mapper og brugernavne.
export function supportNote(r, proevet) {
  const linjer = ['Program: (write the name and version)', 'Windows version: (write it here)'];
  if (r.koder.some((k) => k.vist)) linjer.push(`Codes: ${r.koder.filter((k) => k.vist).map((k) => k.vist).join(', ')}`);
  if (r.aarsag) linjer.push(`Meaning: ${r.aarsag.hvad}`);
  linjer.push(r.stop === null ? 'Where it stopped: the code does not say' : `Where it stopped: ${STOP[r.stop].navn}`);
  const gjort = r.trin.slice(0, proevet).filter((t) => t !== STOETTE);
  linjer.push(gjort.length ? `Already tried:\n${gjort.map((t) => `- ${t.t}`).join('\n')}` : 'Already tried: nothing yet');
  return linjer.join('\n');
}

export const EKSEMPLER = [
  ['Old version in the way', 'Setup failed: 0x80070643\nError 1714. The older version of Example App cannot be removed.\nSystem Error 1612.'],
  ['No space left', "0x8A150105 : There's no more space on your PC. Make space, then try again."],
  ['Windows Update', 'Windows Update: some updates failed to install.\nInstall error - 0x80072efe'],
];
