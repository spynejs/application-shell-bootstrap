// Says which theme the project is built in, or changes it.
//
//   npm run theme                                  which theme, and the themes there are
//   npm run theme -- bootstrap-6                   change to a theme
//   npm run theme -- bootstrap-6 --primary violet  and give primary another scale
//   npm run theme -- --accent pink                 keep the theme, change accent's scale
//   npm run theme -- bootstrap-5                   the default: Bootstrap 5 as it is
//
// A theme is a file in src/scss/00-bootstrap/themes. The choice is one small
// Sass file, src/scss/00-bootstrap/customize/_theme.scss, which this writes and
// the build reads; nothing else changes. Build, or let `npm start` rebuild, to
// see it. A `$primary` set in customize/_variables.scss still wins over a
// theme's and over `--primary`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const themesDir = path.join(root, 'src/scss/00-bootstrap/themes');
const choiceFile = path.join(
  root,
  'src/scss/00-bootstrap/customize/_theme.scss',
);
const recipeFile = path.join(root, 'src/scss/00-bootstrap/tokens/_recipe.scss');

const themes = fs
  .readdirSync(themesDir)
  .map((file) => /^_(bootstrap-[\w-]+)\.scss$/.exec(file)?.[1])
  .filter(Boolean)
  .sort();

// The scales' names are read from the recipe, so this list cannot fall behind it.
const scales = [
  ...fs
    .readFileSync(recipeFile, 'utf8')
    .split('$bases: (')[1]
    .split(');')[0]
    .matchAll(/'([a-z]+)':/g),
].map((match) => match[1]);

const read = () => {
  const text = fs.existsSync(choiceFile)
    ? fs.readFileSync(choiceFile, 'utf8')
    : '';

  return {
    theme: /@import '\.\.\/themes\/([\w-]+)';/.exec(text)?.[1] ?? null,
    primary: /\$theme-primary-scale: '([a-z]+)';/.exec(text)?.[1] ?? null,
    accent: /\$theme-accent-scale: '([a-z]+)';/.exec(text)?.[1] ?? null,
  };
};

const describe = ({ theme, primary, accent }) =>
  [
    theme,
    primary ? `primary: ${primary}` : null,
    accent ? `accent: ${accent}` : null,
  ]
    .filter(Boolean)
    .join(', ');

const fail = (message) => {
  console.error(`theme: ${message}`);
  process.exit(2);
};

const args = process.argv.slice(2);
const current = read();

if (args.length === 0) {
  console.log(`theme: ${describe(current)}`);
  console.log(`themes: ${themes.join(', ')}`);
  console.log(`scales, for --primary and --accent: ${scales.join(', ')}`);
  process.exit(0);
}

const next = { theme: current.theme, primary: null, accent: null };
// Changing only a scale keeps the other one; naming a theme starts it clean.
let named = false;

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];

  if (arg === '--primary' || arg === '--accent') {
    const scale = args[i + 1];

    if (!scales.includes(scale)) {
      fail(`${arg} takes one of: ${scales.join(', ')}`);
    }

    next[arg.slice(2)] = scale;
    i += 1;
  } else if (themes.includes(arg)) {
    next.theme = arg;
    named = true;
  } else {
    fail(`no theme is named "${arg}". The themes: ${themes.join(', ')}`);
  }
}

if (!named) {
  next.primary ??= current.primary;
  next.accent ??= current.accent;
}

if (!next.theme) fail(`name a theme: ${themes.join(', ')}`);

const lines = [
  "// The project's theme. Written by `npm run theme`; see ../tokens/README.md.",
  '//',
  '//   npm run theme                                  says which theme this is',
  "//   npm run theme -- bootstrap-6                   Bootstrap 6's colours",
  '//   npm run theme -- bootstrap-6 --primary violet  and violet for primary',
  "//   npm run theme -- bootstrap-5                   Bootstrap 5's, the default",
  next.primary ? `$theme-primary-scale: '${next.primary}';` : null,
  next.accent ? `$theme-accent-scale: '${next.accent}';` : null,
  `@import '../themes/${next.theme}';`,
  '',
].filter((line) => line !== null);

fs.writeFileSync(choiceFile, lines.join('\n'));
console.log(`theme: ${describe(next)}`);
console.log('Build, or let `npm start` rebuild, to see it.');
