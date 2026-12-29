// Logikken bag /tools/command-explainer (Jacobs ja 10/12-2026). Deler en terminal-kommando op og
// forklarer hver del ud fra en håndskrevet liste (KOMMANDOER). Står en kommando eller et flag ikke på
// listen, siger værktøjet det i stedet for at gætte. Forklaringerne følger GNU/Linux-udgaverne
// (coreutils, findutils, grep m.fl.) og git/npm/docker's egen dokumentation; macOS (BSD) kan afvige.

export const OPERATORER = {
  '|': 'Pipe: sends the output of the command on the left into the command on the right.',
  '&&': 'Runs the next command only if the previous one succeeded.',
  '||': 'Runs the next command only if the previous one failed.',
  ';': 'Runs the next command afterwards, whether or not the previous one succeeded.',
  '&': 'Runs the command before it in the background.',
};
export const OMDIRIGERING = {
  '>': 'Writes the output to a file, replacing what was in it.',
  '>>': 'Adds the output to the end of a file.',
  '<': 'Reads the input from a file.',
  '2>': 'Writes error messages to a file.',
  '2>&1': 'Sends error messages to the same place as normal output.',
  '&>': 'Writes both output and error messages to a file.',
};

// f: flag -> forklaring. Et flag med værdi skrives 'n' i v (fx { '-n': ['lines', ...] }).
// sub: underkommandoer (git, npm, docker). 'n' i arg betyder, at flaget tager det næste ord som værdi.
const F = (tekst, vaerdi) => ({ tekst, vaerdi: !!vaerdi });
export const KOMMANDOER = {
  ls: { tekst: 'Lists the files and folders in a directory.', f: {
    '-l': F('Long format: permissions, owner, size and date for each entry.'), '-a': F('Shows hidden entries too (names starting with a dot).'),
    '-A': F('Shows hidden entries, but not . and ..'), '-h': F('Human-readable sizes such as 4.0K and 2.1M (with -l).'),
    '-t': F('Sorts by modification time, newest first.'), '-r': F('Reverses the sort order.'), '-R': F('Lists subdirectories recursively.'),
    '-S': F('Sorts by file size, largest first.'), '-1': F('One entry per line.'), '-d': F('Lists directories themselves, not their contents.') } },
  cd: { tekst: 'Changes the current directory. "cd -" goes back to the previous one, "cd" alone goes home.', f: {} },
  pwd: { tekst: 'Prints the full path of the current directory.', f: {} },
  mkdir: { tekst: 'Creates directories.', f: { '-p': F('Creates parent directories as needed, and does not complain if the directory exists.'), '-v': F('Prints each directory it creates.') } },
  rm: { tekst: 'Removes files. Removed files do not go to a trash can.', f: {
    '-r': F('Recursive: removes directories and everything inside them.'), '-R': F('Same as -r.'), '-f': F('Force: never asks, and ignores files that do not exist.'),
    '-i': F('Asks before every removal.'), '-v': F('Prints each file as it is removed.'), '-d': F('Removes empty directories.') } },
  rmdir: { tekst: 'Removes empty directories.', f: { '-p': F('Also removes the parent directories if they become empty.') } },
  cp: { tekst: 'Copies files and directories.', f: {
    '-r': F('Copies directories recursively.'), '-R': F('Same as -r.'), '-i': F('Asks before overwriting.'), '-n': F('Never overwrites an existing file.'),
    '-v': F('Prints each file as it is copied.'), '-p': F('Keeps timestamps, ownership and permissions.'), '-a': F('Archive: recursive and keeps all attributes and links.') } },
  mv: { tekst: 'Moves or renames files and directories.', f: { '-i': F('Asks before overwriting.'), '-n': F('Never overwrites an existing file.'), '-v': F('Prints each file as it is moved.'), '-f': F('Never asks before overwriting.') } },
  touch: { tekst: 'Creates an empty file, or updates the timestamp of an existing one.', f: {} },
  cat: { tekst: 'Prints the contents of files (and can join several files).', f: { '-n': F('Numbers every line.'), '-b': F('Numbers non-empty lines.'), '-A': F('Shows hidden characters such as tabs and line ends.') } },
  less: { tekst: 'Shows a file one screen at a time. Press q to quit, / to search.', f: {} },
  head: { tekst: 'Shows the first lines of a file (10 by default).', f: { '-n': F('Number of lines to show.', true), '-c': F('Number of bytes to show.', true) } },
  tail: { tekst: 'Shows the last lines of a file (10 by default).', f: { '-n': F('Number of lines to show.', true), '-f': F('Follow: keeps showing new lines as the file grows (Ctrl+C to stop).'), '-c': F('Number of bytes to show.', true) } },
  wc: { tekst: 'Counts lines, words and bytes.', f: { '-l': F('Counts lines only.'), '-w': F('Counts words only.'), '-c': F('Counts bytes only.'), '-m': F('Counts characters only.') } },
  sort: { tekst: 'Sorts lines of text.', f: { '-n': F('Sorts by number.'), '-r': F('Reverses the order.'), '-u': F('Removes duplicate lines.'), '-h': F('Sorts human-readable sizes such as 2K and 1G.'), '-k': F('Sorts by a given column.', true), '-t': F('Sets the column separator.', true) } },
  uniq: { tekst: 'Removes repeated lines that are next to each other (usually after sort).', f: { '-c': F('Prefixes each line with how many times it occurred.'), '-d': F('Shows only repeated lines.'), '-u': F('Shows only lines that are not repeated.') } },
  grep: { tekst: 'Searches for lines that match a pattern.', f: {
    '-i': F('Ignores upper and lower case.'), '-r': F('Searches all files in directories recursively.'), '-R': F('Recursive, and follows symbolic links.'),
    '-n': F('Shows line numbers.'), '-v': F('Shows lines that do NOT match.'), '-l': F('Shows only the names of files with a match.'),
    '-c': F('Counts matching lines instead of showing them.'), '-w': F('Matches whole words only.'), '-E': F('Extended regular expressions (|, +, ? without backslashes).'),
    '-F': F('Treats the pattern as plain text, not a regular expression.'), '-o': F('Shows only the matching part of each line.'),
    '-A': F('Also shows this many lines after each match.', true), '-B': F('Also shows this many lines before each match.', true), '-C': F('Also shows this many lines around each match.', true),
    '--include': F('Only searches files whose names match this pattern.', true), '--exclude': F('Skips files whose names match this pattern.', true) } },
  find: { tekst: 'Searches for files and directories under a starting directory.', f: {
    '-name': F('Matches the file name (wildcards such as "*.js" allowed, case-sensitive).', true), '-iname': F('Like -name, but ignores case.', true),
    '-type': F('Only this type: f = file, d = directory, l = symbolic link.', true), '-mtime': F('Modified this many days ago (-7 = within the last 7 days).', true),
    '-size': F('File size, for example +10M for over 10 MB.', true), '-maxdepth': F('How many directory levels deep to search.', true),
    '-delete': F('Deletes every file it finds. There is no undo.'), '-exec': F('Runs a command on each file found ({} is the file).', true), '-print': F('Prints each path found (the default).') } },
  chmod: { tekst: 'Changes the permissions of files (who can read, write and run them).', f: { '-R': F('Changes permissions recursively in directories.'), '-v': F('Prints each file it changes.') } },
  chown: { tekst: 'Changes the owner (and group) of files.', f: { '-R': F('Changes ownership recursively in directories.') } },
  echo: { tekst: 'Prints text.', f: { '-n': F('Does not add a newline at the end.'), '-e': F('Interprets escapes such as \\n and \\t.') } },
  curl: { tekst: 'Sends a request to a URL and prints the response.', f: {
    '-o': F('Saves the response to this file.', true), '-O': F('Saves the response to a file named like the URL.'), '-L': F('Follows redirects.'),
    '-s': F('Silent: no progress bar or error messages.'), '-S': F('With -s: still shows errors.'), '-f': F('Fails quietly on HTTP errors (exit code 22) instead of printing the error page.'),
    '-I': F('Fetches only the response headers.'), '-i': F('Includes the response headers in the output.'), '-v': F('Verbose: shows the full request and response.'),
    '-X': F('HTTP method to use, for example POST.', true), '-H': F('Adds a request header.', true), '-d': F('Sends this data in the body (and makes it a POST).', true),
    '-u': F('User name and password for the server.', true) } },
  wget: { tekst: 'Downloads files from the web.', f: { '-O': F('Saves to this file name.', true), '-q': F('Quiet: no output.'), '-c': F('Continues a partly downloaded file.'), '-r': F('Downloads recursively (follows links).') } },
  tar: { tekst: 'Packs files into an archive, or unpacks one.', f: {
    '-c': F('Creates a new archive.'), '-x': F('Extracts (unpacks) an archive.'), '-t': F('Lists the contents of an archive.'),
    '-z': F('Uses gzip compression (.tar.gz / .tgz).'), '-j': F('Uses bzip2 compression (.tar.bz2).'), '-J': F('Uses xz compression (.tar.xz).'),
    '-v': F('Verbose: lists each file.'), '-f': F('The archive file name. Must come right before the name.', true), '-C': F('Changes to this directory first.', true) } },
  zip: { tekst: 'Packs files into a .zip archive.', f: { '-r': F('Includes directories recursively.') } },
  unzip: { tekst: 'Unpacks a .zip archive.', f: { '-d': F('Unpacks into this directory.', true), '-l': F('Lists the contents without unpacking.'), '-o': F('Overwrites existing files without asking.') } },
  ssh: { tekst: 'Opens a secure shell on another computer.', f: { '-p': F('Port to connect to (default 22).', true), '-i': F('Private key file to log in with.', true), '-L': F('Forwards a local port to the remote side.', true), '-v': F('Verbose: shows connection details for troubleshooting.') } },
  scp: { tekst: 'Copies files to or from another computer over SSH.', f: { '-r': F('Copies directories recursively.'), '-P': F('Port to connect to (note: capital P for scp).', true), '-i': F('Private key file to use.', true) } },
  ps: { tekst: 'Lists running processes.', f: { aux: F('All processes from all users, with owner and resource use (BSD style, no dash).'), '-e': F('All processes.'), '-f': F('Full format listing.') } },
  kill: { tekst: 'Sends a signal to a process, by default asking it to stop (SIGTERM).', f: { '-9': F('SIGKILL: stops the process immediately; it cannot clean up.'), '-15': F('SIGTERM: asks the process to stop (the default).'), '-l': F('Lists signal names.') } },
  top: { tekst: 'Shows running processes and resource use live. Press q to quit.', f: {} },
  df: { tekst: 'Shows free and used disk space per drive.', f: { '-h': F('Human-readable sizes.') } },
  du: { tekst: 'Shows how much disk space files and directories use.', f: { '-h': F('Human-readable sizes.'), '-s': F('Shows only a total for each argument.'), '-a': F('Shows files too, not only directories.') } },
  which: { tekst: 'Shows the full path of the program a command runs.', f: { '-a': F('Shows every match on the PATH, not just the first.') } },
  sudo: { tekst: 'Runs the rest of the line as another user, by default the administrator (root).', f: { '-u': F('Runs as this user instead of root.', true), '-i': F('Opens a login shell as root.') }, prefiks: true },
  sed: { tekst: 'Edits text line by line with commands such as s/old/new/.', f: { '-i': F('Edits the file in place instead of printing the result.'), '-n': F('Prints only lines you ask for (with p).'), '-e': F('Adds an editing command.', true), '-E': F('Extended regular expressions.') } },
  awk: { tekst: 'Processes text column by column ($1 is the first column).', f: { '-F': F('Sets the column separator.', true) } },
  xargs: { tekst: 'Turns input lines into arguments for another command.', f: { '-n': F('Max arguments per command run.', true), '-I': F('Replaces this placeholder with each input line.', true), '-0': F('Input items end with a null character (pairs with find -print0).') }, prefiks: true },
  git: { tekst: 'Version control: tracks changes to files.', f: { '-C': F('Runs as if started in this directory.', true), '--version': F('Shows the Git version.') }, sub: {
    init: { tekst: 'Creates a new Git repository in the current directory.', f: {} },
    clone: { tekst: 'Copies a remote repository to your computer.', f: { '--depth': F('Fetches only this many recent commits (a shallow clone).', true), '-b': F('Checks out this branch.', true) } },
    status: { tekst: 'Shows changed, staged and untracked files.', f: { '-s': F('Short format.'), '--short': F('Short format.') } },
    add: { tekst: 'Stages changes for the next commit.', f: { '-A': F('Stages all changes, including deletions and new files.'), '-p': F('Lets you choose parts of each change interactively.'), '.': F('Everything in the current directory.') } },
    commit: { tekst: 'Saves the staged changes as a new commit.', f: { '-m': F('Commit message.', true), '-a': F('Stages all changed tracked files first.'), '--amend': F('Replaces the last commit instead of making a new one.') } },
    push: { tekst: 'Uploads your commits to a remote repository.', f: {
      '-u': F('Remembers the remote branch for later push and pull.'), '--force': F('Overwrites the remote branch even if that discards commits others pushed.'),
      '-f': F('Same as --force.'), '--force-with-lease': F('Overwrites the remote branch only if nobody else has pushed to it since you last fetched.') } },
    pull: { tekst: 'Fetches remote commits and merges them into your branch.', f: { '--rebase': F('Rebases your commits on top instead of merging.') } },
    fetch: { tekst: 'Downloads remote commits without changing your files.', f: { '--all': F('From all remotes.'), '--prune': F('Removes local references to deleted remote branches.') } },
    checkout: { tekst: 'Switches branches or restores files.', f: { '-b': F('Creates a new branch and switches to it.', true) } },
    switch: { tekst: 'Switches to another branch.', f: { '-c': F('Creates a new branch and switches to it.', true) } },
    branch: { tekst: 'Lists, creates or deletes branches.', f: { '-a': F('Lists remote branches too.'), '-d': F('Deletes a branch (only if it is merged).', true), '-D': F('Deletes a branch even if it is not merged.', true) } },
    merge: { tekst: 'Joins another branch into the current one.', f: { '--no-ff': F('Always makes a merge commit.'), '--abort': F('Cancels a merge with conflicts.') } },
    rebase: { tekst: 'Moves your commits so they start from another commit.', f: { '-i': F('Interactive: lets you edit, squash or reorder commits.'), '--abort': F('Cancels the rebase.'), '--continue': F('Continues after you fixed a conflict.') } },
    log: { tekst: 'Shows the commit history.', f: { '--oneline': F('One short line per commit.'), '--graph': F('Draws the branch structure.'), '-n': F('Shows only this many commits.', true), '-p': F('Shows the changes in each commit.') } },
    diff: { tekst: 'Shows changes between versions.', f: { '--staged': F('Shows changes that are staged for commit.'), '--cached': F('Same as --staged.'), '--stat': F('Shows only a summary per file.') } },
    reset: { tekst: 'Moves the current branch to another commit.', f: { '--hard': F('Also throws away all uncommitted changes in your files. There is no undo.'), '--soft': F('Keeps your changes staged.'), '--mixed': F('Keeps your changes, unstaged (the default).') } },
    stash: { tekst: 'Puts your uncommitted changes aside so you can get them back later.', f: { pop: F('Brings back the latest stash and removes it from the list.'), list: F('Lists saved stashes.'), '-u': F('Includes untracked files.') } },
    restore: { tekst: 'Restores files to an earlier state.', f: { '--staged': F('Unstages the file but keeps your changes.') } },
    remote: { tekst: 'Manages the remote repositories you push to and pull from.', f: { '-v': F('Shows the remote URLs.') } },
    tag: { tekst: 'Lists or creates tags (named points in history).', f: { '-a': F('Creates an annotated tag.', true), '-m': F('Tag message.', true) } },
  } },
  npm: { tekst: 'The Node.js package manager.', f: {}, sub: {
    install: { tekst: 'Installs packages (all from package.json if none is named).', f: { '-D': F('Saves as a development dependency.'), '--save-dev': F('Saves as a development dependency.'), '-g': F('Installs globally, for the whole computer.'), '--global': F('Installs globally.') } },
    i: { tekst: 'Short for npm install.', f: { '-D': F('Saves as a development dependency.'), '-g': F('Installs globally.') } },
    ci: { tekst: 'Clean install: installs exactly what package-lock.json says, after deleting node_modules.', f: {} },
    run: { tekst: 'Runs a script from the "scripts" section of package.json.', f: {} },
    test: { tekst: 'Runs the "test" script from package.json.', f: {} },
    start: { tekst: 'Runs the "start" script from package.json.', f: {} },
    init: { tekst: 'Creates a package.json.', f: { '-y': F('Accepts all default answers.') } },
    update: { tekst: 'Updates packages within the versions package.json allows.', f: {} },
    uninstall: { tekst: 'Removes a package.', f: { '-g': F('Removes a global package.') } },
    outdated: { tekst: 'Lists packages that have newer versions.', f: {} },
    audit: { tekst: 'Checks installed packages for known security problems.', f: { fix: F('Upgrades packages to fix the problems where possible.') } },
  } },
  npx: { tekst: 'Runs a command from an npm package, downloading it first if needed.', f: { '-y': F('Answers yes to installing the package.') }, prefiks: true },
  node: { tekst: 'Runs a JavaScript file with Node.js.', f: { '-e': F('Runs this code directly.', true), '-v': F('Shows the Node.js version.'), '--version': F('Shows the Node.js version.') } },
  docker: { tekst: 'Builds and runs containers.', f: {}, sub: {
    run: { tekst: 'Starts a new container from an image.', f: {
      '-d': F('Detached: runs in the background.'), '-it': F('Interactive with a terminal (-i plus -t).'), '-i': F('Keeps input open.'), '-t': F('Gives the container a terminal.'),
      '-p': F('Publishes a port: host:container, for example 8080:80.', true), '-v': F('Mounts a volume or folder: host:container.', true), '--rm': F('Deletes the container when it stops.'),
      '--name': F('Gives the container a name.', true), '-e': F('Sets an environment variable.', true) } },
    ps: { tekst: 'Lists running containers.', f: { '-a': F('Lists stopped containers too.') } },
    build: { tekst: 'Builds an image from a Dockerfile.', f: { '-t': F('Names (tags) the image.', true), '-f': F('Uses this Dockerfile.', true) } },
    images: { tekst: 'Lists the images on this computer.', f: {} },
    exec: { tekst: 'Runs a command inside a running container.', f: { '-it': F('Interactive with a terminal.') } },
    stop: { tekst: 'Stops running containers.', f: {} },
    rm: { tekst: 'Deletes stopped containers.', f: { '-f': F('Stops and deletes running containers too.') } },
    pull: { tekst: 'Downloads an image.', f: {} },
    logs: { tekst: 'Shows the output of a container.', f: { '-f': F('Follows new output live.') } },
    compose: { tekst: 'Runs a set of containers described in a compose file.', f: { up: F('Starts the services.'), down: F('Stops and removes the services.'), '-d': F('Runs in the background.') } },
  } },
};

// Deler en linje i ord. Citationstegn holder ord sammen; operatorer bliver egne ord.
export function ordel(linje) {
  const ud = [];
  let i = 0;
  const n = linje.length;
  while (i < n) {
    const c = linje[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#' ) break;
    const op = ['2>&1', '&&', '||', '>>', '2>', '&>', '|', ';', '&', '>', '<'].find((o) => linje.startsWith(o, i));
    if (op) { ud.push({ t: op, op: true }); i += op.length; continue; }
    let ord = '';
    let citeret = false;
    while (i < n && !/\s/.test(linje[i]) && !['|', ';', '&', '>', '<'].includes(linje[i])) {
      const q = linje[i];
      if (q === '"' || q === "'") {
        citeret = true;
        const slut = linje.indexOf(q, i + 1);
        if (slut === -1) { ord += linje.slice(i + 1); i = n; break; }
        ord += linje.slice(i + 1, slut); i = slut + 1;
      } else if (q === '\\' && i + 1 < n) { ord += linje[i + 1]; i += 2; }
      else { ord += q; i++; }
    }
    ud.push({ t: ord, citeret });
  }
  return ud;
}

const advarsler = (navn, sub, flagListe, args) => {
  const a = [];
  if (navn === 'rm') flagListe = flagListe.map((x) => ({ '--recursive': '-r', '--force': '-f' })[x] ?? x);
  const har = (x) => flagListe.includes(x);
  if (navn === 'rm' && (har('-r') || har('-R')) && har('-f') && args.some((x) => x === '/' || x === '/*' || x === '~' || x === '*')) a.push('This deletes a whole tree without asking, and there is no undo. Double-check the path.');
  else if (navn === 'rm' && (har('-r') || har('-R')) && har('-f')) a.push('rm -rf deletes everything under the path without asking. There is no undo.');
  if (navn === 'git' && sub === 'reset' && har('--hard')) a.push('git reset --hard throws away uncommitted work for good.');
  if (navn === 'git' && sub === 'push' && (har('--force') || har('-f'))) a.push('A force push can delete commits other people pushed. --force-with-lease is safer.');
  if (navn === 'chmod' && args.includes('777')) a.push('777 lets every user read, change and run the file. That is rarely what you want.');
  if (navn === 'find' && har('-delete')) a.push('-delete removes every match. Run the same find without -delete first to see the list.');
  return a;
};

// Kun egne navne: en kommando, der hedder "constructor", må ikke finde noget arvet
const slaa = (o, n) => (Object.hasOwn(o, n) ? o[n] : undefined);

// Forklarer én kommando (ord fra ordel uden operatorer).
function forklarKommando(ord) {
  const dele = [];
  const flagSet = [];
  let k = 0;
  // Miljøvariabler foran kommandoen (FOO=bar cmd)
  while (k < ord.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(ord[k].t) && !ord[k].citeret) {
    dele.push({ del: ord[k].t, type: 'env', tekst: 'Sets an environment variable for this command only.' }); k++;
  }
  if (k >= ord.length) return { dele, navn: null, kendt: true, advarsler: [] };
  const navn = ord[k].t;
  const def = slaa(KOMMANDOER, navn);
  dele.push({ del: navn, type: 'kommando', tekst: def ? def.tekst : null });
  k++;
  if (def?.prefiks && k < ord.length) {
    // sudo/xargs/npx: flag til prefikset, resten er en ny kommando
    while (k < ord.length && ord[k].t.startsWith('-')) {
      const fl = slaa(def.f, ord[k].t);
      dele.push({ del: ord[k].t, type: 'flag', tekst: fl ? fl.tekst : null });
      k++;
      if (fl?.vaerdi && k < ord.length) { dele.push({ del: ord[k].t, type: 'vaerdi', tekst: 'Value for the option before it.' }); k++; }
    }
    if (navn === 'npx') { if (k < ord.length) dele.push({ del: ord[k].t, type: 'arg', tekst: 'The package or command to run.' }); k++; return { dele: dele.concat(ord.slice(k).map((o) => ({ del: o.t, type: 'arg', tekst: 'Passed on to that command.' }))), navn, kendt: true, advarsler: [] }; }
    const rest = forklarKommando(ord.slice(k));
    return { dele: dele.concat(rest.dele), navn, kendt: !!def && rest.kendt, advarsler: rest.advarsler, under: rest.navn };
  }
  let sub = null;
  let flagDef = def ? def.f : {};
  const args = [];
  let foerSub = !!def?.sub;
  for (; k < ord.length; k++) {
    const o = ord[k];
    const t = o.t;
    if (foerSub && !t.startsWith('-')) {
      foerSub = false;
      const sd = slaa(def.sub, t);
      sub = t;
      dele.push({ del: t, type: 'sub', tekst: sd ? sd.tekst : null });
      flagDef = sd ? sd.f : {};
      if (navn === 'npm' && t === 'run' && k + 1 < ord.length) { dele.push({ del: ord[k + 1].t, type: 'arg', tekst: 'The name of the script in package.json to run.' }); k++; }
      continue;
    }
    if (o.citeret || !t.startsWith('-') || t === '-') {
      const fl = slaa(flagDef, t);
      if (fl && !o.citeret) { dele.push({ del: t, type: 'flag', tekst: fl.tekst }); flagSet.push(t); continue; }
      dele.push({ del: t, type: 'arg', tekst: null }); args.push(t); continue;
    }
    if (t === '--') { dele.push({ del: t, type: 'flag', tekst: 'Everything after this is treated as a name, not an option.' }); continue; }
    // --flag=værdi
    const lig = t.indexOf('=');
    if (t.startsWith('--') && lig > 0) {
      const fl = slaa(flagDef, t.slice(0, lig));
      dele.push({ del: t, type: 'flag', tekst: fl ? `${fl.tekst} Value: ${t.slice(lig + 1)}` : null }); flagSet.push(t.slice(0, lig)); continue;
    }
    if (slaa(flagDef, t)) {
      const fl = slaa(flagDef, t);
      dele.push({ del: t, type: 'flag', tekst: fl.tekst }); flagSet.push(t);
      if (fl.vaerdi && k + 1 < ord.length) { k++; dele.push({ del: ord[k].t, type: 'vaerdi', tekst: `Value for ${t}.` }); }
      continue;
    }
    // Samlede korte flag: -la = -l -a, -xzvf = -x -z -v -f
    if (!t.startsWith('--') && t.length > 2 && /^-[A-Za-z0-9]+$/.test(t)) {
      const enkelte = [...t.slice(1)].map((c) => `-${c}`);
      if (enkelte.every((e) => slaa(flagDef, e))) {
        const tekster = enkelte.map((e) => `${e}: ${slaa(flagDef, e).tekst}`);
        dele.push({ del: t, type: 'flag', tekst: tekster.join(' '), samlet: true }); flagSet.push(...enkelte);
        const sidste = slaa(flagDef, enkelte[enkelte.length - 1]);
        if (sidste.vaerdi && k + 1 < ord.length) { k++; dele.push({ del: ord[k].t, type: 'vaerdi', tekst: `Value for ${enkelte[enkelte.length - 1]}.` }); }
        continue;
      }
    }
    dele.push({ del: t, type: 'flag', tekst: null }); flagSet.push(t);
  }
  return { dele, navn, kendt: !!def, advarsler: advarsler(navn, sub, flagSet, args) };
}

// Hele linjen: kommandoer, operatorer og omdirigeringer i rækkefølge.
export function forklar(linje) {
  const ord = ordel(String(linje).trim().replace(/^\$\s+/, ''));
  const ud = [];
  let buf = [];
  const toem = () => { if (buf.length) { ud.push({ type: 'kommando', ...forklarKommando(buf) }); buf = []; } };
  for (let i = 0; i < ord.length; i++) {
    const o = ord[i];
    if (o.op && OPERATORER[o.t]) { toem(); ud.push({ type: 'operator', del: o.t, tekst: OPERATORER[o.t] }); continue; }
    if (o.op && OMDIRIGERING[o.t]) {
      toem();
      const maal = o.t !== '2>&1' && i + 1 < ord.length && !ord[i + 1].op ? ord[++i].t : null;
      ud.push({ type: 'omdirigering', del: maal ? `${o.t} ${maal}` : o.t, tekst: OMDIRIGERING[o.t] });
      continue;
    }
    buf.push(o);
  }
  toem();
  // curl/wget ... | sh: kode fra nettet køres direkte
  const navne = ud.map((x) => (x.type === 'kommando' ? x.under || x.navn : x.del));
  for (let i = 0; i + 2 < navne.length; i++) {
    if ((navne[i] === 'curl' || navne[i] === 'wget') && navne[i + 1] === '|' && ['sh', 'bash', 'zsh'].includes(navne[i + 2])) {
      ud[i].advarsler = [...(ud[i].advarsler || []), 'This downloads a script and runs it straight away. Read the script first, and only do this with sources you trust.'];
    }
  }
  return ud;
}
