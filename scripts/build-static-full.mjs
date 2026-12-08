// The fuller static build: the pages the first build could not finish, drawn
// in a browser.
//
//   npm run build:static:full              the routes the report marks incomplete
//   npm run build:static:full -- --all     every route
//
// build-static.mjs draws every page without a browser, and reports the routes
// it could not finish: a page that prints what it reads from the drawn page's
// styles, say. This draws those routes in a real browser and puts what it
// draws where the first build's page stood: in the route's index.html, in its
// Markdown, in llms-full.txt and in the report.
//
// It is opt-in, and it adds nothing to the app. Its one tool, playwright-core,
// is not in package.json and is not installed by `npm install`; this script
// never installs it and never edits package.json. It drives a browser already
// on the machine (Chrome or Edge), so nothing is downloaded either. When the
// tool or a browser is missing it stops and says exactly what to run.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import {
  BLOCK_ID,
  PAGE_START,
  PAGE_END,
  REPORT_NAME,
  tidy,
  toMarkdown,
  wordsIn,
  markdownOf,
  writeReport,
  printReport,
} from './static-pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SETTLE_QUIET_MS = 400;
const SETTLE_LIMIT_MS = 15000;
const INSTALL = 'npm install --no-save playwright-core';

const stop = (message) => {
  console.error(`build:static:full: ${message}`);
  process.exit(1);
};

// ---------------------------------------------------------------------------
// What it starts from: the first build's files and report
// ---------------------------------------------------------------------------

const reportFile = path.join(root, REPORT_NAME);
if (!fs.existsSync(reportFile)) {
  stop(
    `${REPORT_NAME} is missing. Run \`npm run build:static:full\`, which runs the first build before this one.`,
  );
}
const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
const all = process.argv.includes('--all');
const wanted = report.pages.filter(
  (entry) => entry.written.length > 0 && (all || !entry.complete),
);
if (wanted.length === 0) {
  console.log(
    '\nbuild:static:full: every route is complete already; nothing to draw in a browser. `-- --all` draws every route in one anyway.',
  );
  process.exit(0);
}

// ---------------------------------------------------------------------------
// The tool and the browser: looked for, never installed
// ---------------------------------------------------------------------------

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  stop(
    [
      'this build draws pages in a browser, and the tool that drives one, playwright-core, is not installed.',
      'It is left out of package.json on purpose. To install it for this project without changing package.json (about 14 MB, no browser downloaded):',
      '',
      `  ${INSTALL}`,
      '',
      'Then run `npm run build:static:full` again. Nothing was changed.',
    ].join('\n'),
  );
}

let browser;
const tried = [];
for (const channel of ['chrome', 'msedge']) {
  try {
    browser = await chromium.launch({ channel });
    break;
  } catch (error) {
    tried.push(`${channel}: ${String(error.message).split('\n')[0]}`);
  }
}
if (!browser) {
  try {
    browser = await chromium.launch();
  } catch {
    stop(
      [
        'no browser was found to draw the pages in. It looks for Google Chrome, then Microsoft Edge, then a browser playwright has downloaded.',
        ...tried.map((line) => `  ${line}`),
        'Install Chrome or Edge, or download one for playwright (about 200 MB, kept outside this project):',
        '',
        '  npx playwright-core install chromium-headless-shell',
        '',
        'Then run `npm run build:static:full` again. Nothing was changed.',
      ].join('\n'),
    );
  }
}

// ---------------------------------------------------------------------------
// The build, served as a host serves it
// ---------------------------------------------------------------------------

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml',
};

// A page's own file where there is one, index.html where there is not.
const server = http.createServer((request, response) => {
  const pathname =
    decodeURIComponent(new URL(request.url, 'http://x').pathname).replace(
      /\/+$/,
      '',
    ) || '/';
  let file = path.join(dist, pathname);
  const isFile =
    file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isFile();
  if (!isFile) {
    if (path.extname(pathname)) {
      response.writeHead(404);
      response.end();
      return;
    }
    const own = path.join(dist, pathname, 'index.html');
    file = fs.existsSync(own) ? own : path.join(dist, 'index.html');
  }
  response.writeHead(200, {
    'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
  });
  fs.createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---------------------------------------------------------------------------
// A route, drawn in the browser
// ---------------------------------------------------------------------------

const draw = async (entry) => {
  const blocked = new Set();
  const errors = new Set();
  const tab = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  // Only this build is asked for anything: a request to another host is
  // refused and noted, as in the first build.
  await tab.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin || url.protocol === 'data:')
      return route.continue();
    blocked.add(url.host);
    return route.abort();
  });
  tab.on('pageerror', (error) =>
    errors.add(String(error.message).split('\n')[0].slice(0, 200)),
  );

  await tab.goto(origin + entry.route, { waitUntil: 'domcontentloaded' });
  // Drawn, and then still: the page is there and nothing has changed in it
  // for a moment.
  const settled = await tab
    .waitForFunction(
      (quiet) => {
        if (!window.__staticWatch) {
          window.__staticWatch = { changed: Date.now() };
          new MutationObserver(() => {
            window.__staticWatch.changed = Date.now();
          }).observe(document, {
            childList: true,
            subtree: true,
            characterData: true,
          });
        }
        const drawn =
          document.querySelector('.page-body, .spyne-page-body, #page-404') !==
          null;
        return drawn && Date.now() - window.__staticWatch.changed >= quiet;
      },
      SETTLE_QUIET_MS,
      { timeout: SETTLE_LIMIT_MS, polling: 50 },
    )
    .then(() => true)
    .catch(() => false);

  const drawn = await tab.evaluate(() => {
    const container =
      document.querySelector('.slot-page') ??
      document.querySelector('main') ??
      document.body;
    return {
      notFound: document.querySelector('#page-404') !== null,
      html: container.innerHTML,
    };
  });
  await tab.close();

  // The same tidying and the same Markdown as the first build's, so the two
  // differ only in what a browser draws and Node does not.
  const dom = new JSDOM(`<!doctype html><body>${drawn.html}</body>`);
  const content = tidy(dom.window.document.body, dom.window);
  const html = content.innerHTML.trim();
  const markdown = toMarkdown(content).trim();
  const words = wordsIn(content.textContent);

  const gaps = [];
  if (drawn.notFound)
    gaps.push({ reason: 'other', detail: 'the app drew its not-found page' });
  if (!settled)
    gaps.push({
      reason: 'other',
      detail: `the page was still changing after ${SETTLE_LIMIT_MS / 1000} seconds, or drew no page`,
    });
  if (words === 0) gaps.push({ reason: 'other', detail: 'nothing was drawn' });
  for (const host of blocked)
    gaps.push({
      reason: 'fetched data',
      detail: `the page asked ${host} for data, which this build does not fetch`,
    });
  for (const message of errors)
    gaps.push({ reason: 'other', detail: `the page threw: ${message}` });
  return { html, markdown, words, gaps, notFound: drawn.notFound };
};

// ---------------------------------------------------------------------------
// The build
// ---------------------------------------------------------------------------

const before = new Map(wanted.map((entry) => [entry.route, entry.words]));
for (const entry of wanted) {
  const drawn = await draw(entry);
  if (drawn.notFound || drawn.words === 0) {
    // The first build's page stands; the report says why this one was not kept.
    entry.gaps = [...entry.gaps, ...drawn.gaps];
    continue;
  }

  const file = path.join(
    dist,
    ...entry.route.split('/').filter(Boolean),
    'index.html',
  );
  const page = fs.readFileSync(file, 'utf8');
  const start = page.indexOf(PAGE_START);
  const end = page.indexOf(PAGE_END);
  if (
    !page.includes(`id="${BLOCK_ID}"`) ||
    start === -1 ||
    end === -1 ||
    end < start
  ) {
    entry.gaps = [
      ...entry.gaps,
      {
        reason: 'other',
        detail: `${path.relative(dist, file)} does not hold the first build's page, so it was left as it is`,
      },
    ];
    continue;
  }
  fs.writeFileSync(
    file,
    `${page.slice(0, start + PAGE_START.length)}\n${drawn.html}\n${page.slice(end)}`,
  );

  const markdownFile = entry.written.find((name) => name.endsWith('.md'));
  if (markdownFile) {
    fs.writeFileSync(
      path.join(dist, markdownFile),
      `${markdownOf({
        heading: entry.heading,
        address: `${report.site}${entry.route}`,
        description: entry.ownDescription,
        body: drawn.markdown,
      })}\n`,
    );
  }

  entry.words = drawn.words;
  entry.drawnIn = 'browser';
  entry.gaps = drawn.gaps;
  entry.complete = drawn.gaps.length === 0;
}
await browser.close();
server.close();

// Every page's Markdown in one file, again, from the files as they now are.
const allMarkdown = report.pages
  .map((entry) => entry.written.find((name) => name.endsWith('.md')))
  .filter(Boolean)
  .map((name) => fs.readFileSync(path.join(dist, name), 'utf8').trimEnd());
fs.writeFileSync(
  path.join(dist, 'llms-full.txt'),
  `${allMarkdown.join('\n\n---\n\n')}\n`,
);

writeReport(root, report.site, report.pages);
printReport('build:static:full', report.site, report.pages, {
  suggestFull: false,
});
console.log(
  `\n  drawn in a browser: ${wanted
    .map(
      (entry) =>
        `${entry.route} (${before.get(entry.route)} to ${entry.words} words)`,
    )
    .join(', ')}`,
);
process.exit(0);
