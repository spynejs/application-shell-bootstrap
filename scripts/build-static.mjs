// The static build: every page of the app as its own HTML file.
//
//   npm run build:static        (runs `npm run build`, then this)
//
// The app draws its pages in the browser, so a reader that does not run
// scripts (a search engine's first pass, a link preview, an agent's fetch) gets
// the same near-empty file for every address. This writes, into dist/, one file
// per page that already holds that page's title, description and text:
//
//   <route>/index.html    the built index.html with the page's own title,
//                         description, canonical address and Open Graph tags,
//                         and the page's text in the body
//   <route>.md            the page as Markdown (the home page is index.md)
//   llms.txt              the index agents look for, one line per page
//   llms-full.txt         every page's Markdown in one file
//   sitemap.xml, robots.txt
//   static-report.json    what was written for each route, and what was not
//
// How a page's text is found. The built app itself is run here, in Node, on a
// DOM made by jsdom: no browser is started and none is downloaded. So the text
// is what the app's own views, traits and templates draw, and there is no
// second renderer to keep in step with the first. What jsdom cannot do (it
// draws nothing, so it has no computed styles and no layout) is reported, not
// guessed: a route that reads the drawn page's styles, asks another host for
// data, throws, or draws nothing is marked incomplete, with the reason.
//
// Nothing here writes words of its own. A title is the page's `title`; a
// description is the page's `description`, or the site's where a page has
// none; the text is what the app drew.
//
// What it reads from src/static/data/app.model.json:
//
//   site.url      the site's public address (https://example.com). Required:
//                 a canonical address and a sitemap cannot be written without
//                 it, so the build stops when it is empty.
//   site.image    the picture a link to the site is shown with: an address,
//                 or a path under the site. Optional.
//   content       the pages. A node with a `pageId` is a page; its address is
//                 its `pageId`, `topicId` and `optionId`. `home` is "/".
//   title         on a page's node: the page's title.
//   description   on a page's node: the page's description. Optional.
//
// The serving rule this build needs from a host is in HOSTING.md: a page's own
// file where there is one, index.html where there is not.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole, requestInterceptor } from 'jsdom';
import {
  BLOCK_ID,
  PAGE_START,
  PAGE_END,
  tidy,
  toMarkdown,
  wordsIn,
  markdownOf,
  writeReport,
  printReport,
} from './static-pages.mjs';
import { pageTitle } from '../src/app/traits/utils/page-title.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const modelFile = path.join(root, 'src/static/data/app.model.json');
const MODEL_NAME = 'src/static/data/app.model.json';

// The app runs at this address while it is read. It is not the site's own, so
// that anything the page loads only where it is hosted (analytics, say) stays
// off, and so that a request to any real host is plainly another host's.
const ORIGIN = 'http://static-build.localhost';
const SETTLE_QUIET_MS = 400;
const SETTLE_LIMIT_MS = 10000;
const AT_ONCE = 4;

const stop = (message) => {
  console.error(`build:static: ${message}`);
  process.exit(1);
};

// ---------------------------------------------------------------------------
// What the build starts from
// ---------------------------------------------------------------------------

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  stop(
    'dist/index.html is missing. Run `npm run build` first, or `npm run build:static`, which does.',
  );
}
const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (shell.includes(`id="${BLOCK_ID}"`)) {
  stop(
    'dist/index.html already holds a static page. Run `npm run build:static`, which builds afresh first.',
  );
}

const model = JSON.parse(fs.readFileSync(modelFile, 'utf8'));
const siteUrl = String(model.site?.url ?? '')
  .trim()
  .replace(/\/+$/, '');
if (!siteUrl) {
  stop(
    `the site's address is not set. Give \`site.url\` in ${MODEL_NAME} the address the site is hosted at, such as "https://example.com".`,
  );
}
if (!/^https?:\/\/[^/]+/.test(siteUrl)) {
  stop(
    `\`site.url\` in ${MODEL_NAME} is "${siteUrl}", which is not an address. It starts with https://.`,
  );
}

const attr = (html, tag, key, value, wanted) => {
  const found = html.match(
    new RegExp(`<${tag}\\b[^>]*\\b${key}="${value}"[^>]*>`, 'i'),
  );
  return found?.[0].match(new RegExp(`\\b${wanted}="([^"]*)"`, 'i'))?.[1];
};
const decode = (text) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const escape = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const siteTitle = decode(
  (shell.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim(),
);
const siteDescription = decode(
  (attr(shell, 'meta', 'name', 'description', 'content') ?? '').trim(),
);
// A page is never written without a picture: where site.image is empty, the
// template's placeholder stands in, and the report says so.
const PLACEHOLDER_IMAGE = '/assets/static/imgs/og-placeholder.png';
const imageGiven = String(model.site?.image ?? '').trim();
const placeholderThere = fs.existsSync(path.join(dist, PLACEHOLDER_IMAGE));
const imagePath = imageGiven || (placeholderThere ? PLACEHOLDER_IMAGE : '');
const siteImage = imagePath ? new URL(imagePath, `${siteUrl}/`).href : '';
const imageNote =
  imagePath === PLACEHOLDER_IMAGE
    ? `a shared link shows the template's placeholder picture; give \`site.image\` in ${path.relative(root, modelFile)} your own`
    : imagePath === ''
      ? `no picture for a shared link: \`site.image\` is empty in ${path.relative(root, modelFile)}`
      : '';

// ---------------------------------------------------------------------------
// The pages, from the model
// ---------------------------------------------------------------------------

const pages = [];
const collect = (node) => {
  if (node === null || typeof node !== 'object') return;
  if (typeof node.pageId === 'string') {
    const parts = [
      node.pageId === 'home' ? '' : node.pageId,
      node.topicId,
      node.optionId,
    ].filter((part) => typeof part === 'string' && part !== '');
    const route = `/${parts.join('/')}`;
    if (!pages.some((page) => page.route === route)) {
      pages.push({
        route,
        node,
        title: typeof node.title === 'string' ? node.title.trim() : '',
        description:
          typeof node.description === 'string' ? node.description.trim() : '',
      });
    }
  }
  if (Array.isArray(node.content)) node.content.forEach(collect);
};
(model.content ?? []).forEach(collect);
if (pages.length === 0)
  stop(
    `no page was found in ${MODEL_NAME}: no node under \`content\` has a \`pageId\`.`,
  );

const addressOf = (route) => `${siteUrl}${route}`;
const fileOf = (route, name) =>
  path.join(dist, ...route.split('/').filter(Boolean), name);
const markdownAddressOf = (route) =>
  route === '/' ? '/index.md' : `${route}.md`;
// The rule the running app writes a page's title by, so the two agree.
const titleOf = (page) => pageTitle(page.node, siteTitle);

// ---------------------------------------------------------------------------
// Running the built app on a route, without a browser
// ---------------------------------------------------------------------------

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

// A request the app makes while it is read: a file of the build is answered
// from dist/, an application address with the built index.html, and another
// host is refused and noted. What a page's markup asks another host for to
// dress the page (a stylesheet, a typeface, a picture) is not the page's
// text: it is answered with nothing, and not noted.
const DRESSING = new Set(['link', 'img', 'source', 'video', 'audio']);
const answer = (address, blocked, element = null) => {
  const url = new URL(address);
  if (url.origin !== ORIGIN) {
    if (element && DRESSING.has(element.localName))
      return new Response('', { headers: { 'Content-Type': 'text/css' } });
    blocked.add(url.host);
    return new Response('', { status: 503 });
  }
  const pathname = decodeURIComponent(url.pathname);
  const file = path.join(dist, pathname);
  if (
    file.startsWith(dist) &&
    path.extname(pathname) &&
    fs.existsSync(file) &&
    fs.statSync(file).isFile()
  ) {
    return new Response(fs.readFileSync(file), {
      headers: {
        'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      },
    });
  }
  if (path.extname(pathname)) return new Response('', { status: 404 });
  return new Response(shell, { headers: { 'Content-Type': TYPES['.html'] } });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const read = async (page) => {
  const blocked = new Set();
  const errors = new Set();
  let styleReads = 0;
  let reading = false;
  const fromStyles = new Set();
  let canvasReads = 0;
  let browserWords = 0;

  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => {
    const message = String(error?.message ?? error).split('\n')[0];
    // jsdom has no stylesheet parser for every rule a build writes; that is its
    // own limit and says nothing of the page.
    if (!/Could not parse CSS stylesheet/i.test(message))
      errors.add(message.slice(0, 200));
  });

  const dom = new JSDOM(shell, {
    url: `${ORIGIN}${page.route}`,
    contentType: 'text/html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole,
    resources: {
      interceptors: [
        requestInterceptor((request, { element }) =>
          answer(request.url, blocked, element),
        ),
      ],
    },
    beforeParse(window) {
      // What a browser has and jsdom does not. Each is the least that lets a
      // page be drawn: nothing matches, nothing is observed, nothing scrolls.
      window.fetch = async (input, init) => {
        const address = new URL(
          typeof input === 'string' ? input : input.url,
          window.location.href,
        ).href;
        const response = answer(address, blocked);
        if (init?.method && init.method.toUpperCase() !== 'GET')
          return new Response('', { status: 405 });
        return response;
      };
      window.Request = Request;
      window.Response = Response;
      window.Headers = Headers;
      window.matchMedia =
        window.matchMedia ??
        ((media) => ({
          matches: false,
          media,
          onchange: null,
          addListener() {},
          removeListener() {},
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent: () => false,
        }));
      const Observer = class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      };
      window.IntersectionObserver = window.IntersectionObserver ?? Observer;
      window.ResizeObserver = window.ResizeObserver ?? Observer;
      window.scrollTo = () => {};
      // innerText, which jsdom leaves out. Read, it is the element's text;
      // written, it is that text put in, a line break for each new line.
      if (!('innerText' in window.HTMLElement.prototype)) {
        Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
          configurable: true,
          get() {
            return this.textContent;
          },
          set(value) {
            this.textContent = '';
            String(value ?? '')
              .split('\n')
              .forEach((line, index) => {
                if (index > 0)
                  this.appendChild(window.document.createElement('br'));
                if (line)
                  this.appendChild(window.document.createTextNode(line));
              });
          },
        });
      }
      window.scroll = () => {};
      window.Element.prototype.scrollIntoView =
        window.Element.prototype.scrollIntoView ?? (() => {});

      // What a page asks of the drawn page, which is not drawn here. The asking
      // is counted; the route is then reported as one a browser would draw
      // more fully.
      const computed = window.getComputedStyle.bind(window);
      // A value jsdom cannot work out (it resolves no custom property) is
      // still written `var(--name)`. A page that prints what it reads would
      // print that, which no visitor is ever shown; so here it reads as empty.
      const unresolved = (value) =>
        typeof value === 'string' && value.includes('var(') ? '' : value;
      window.getComputedStyle = (...given) => {
        styleReads += 1;
        // What the page writes in the same turn as a read of the drawn
        // page's styles is taken to be made from them. Nothing is drawn here,
        // so such a value can be wrong (a colour read as none), and a wrong
        // value is worse than a gap: it is noted, and left out of the page.
        if (!reading) {
          reading = true;
          setTimeout(() => {
            reading = false;
          }, 0);
        }
        const style = computed(...given);
        return new Proxy(style, {
          get(target, key) {
            const value = Reflect.get(target, key);
            if (typeof value === 'function') {
              return (...asked) => unresolved(value.apply(target, asked));
            }
            return unresolved(value);
          },
        });
      };
      new window.MutationObserver((records) => {
        if (!reading) return;
        for (const record of records) {
          if (record.type === 'characterData') fromStyles.add(record.target);
          // Only words put in: a whole element drawn in the same turn (the
          // page itself may be) is the template's, not a value read.
          record.addedNodes.forEach((node) => {
            if (node.nodeType === 3) fromStyles.add(node);
          });
        }
      }).observe(window.document, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      // Words only a browser has: the message it gives a field that does not
      // hold what it should. jsdom words its own, which no visitor is shown,
      // so here a field has none, and the asking is counted.
      for (const name of [
        'HTMLInputElement',
        'HTMLTextAreaElement',
        'HTMLSelectElement',
      ]) {
        Object.defineProperty(window[name].prototype, 'validationMessage', {
          configurable: true,
          get() {
            browserWords += 1;
            return '';
          },
        });
      }
      window.HTMLCanvasElement.prototype.getContext = () => {
        canvasReads += 1;
        return null;
      };
    },
  });

  const { document } = dom.window;
  const started = Date.now();
  let changed = Date.now();
  // The element last seen changing, to name in the report when a page never
  // comes to rest.
  let changing = null;
  const observer = new dom.window.MutationObserver((records) => {
    changed = Date.now();
    const target = records[records.length - 1].target;
    changing = target.nodeType === 1 ? target : target.parentElement;
  });
  observer.observe(document, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  let settled = false;
  while (Date.now() - started < SETTLE_LIMIT_MS) {
    await sleep(50);
    const drawn =
      document.querySelector('.page-body, .spyne-page-body, #page-404') !==
      null;
    if (drawn && Date.now() - changed >= SETTLE_QUIET_MS) {
      settled = true;
      break;
    }
  }
  observer.disconnect();

  const container =
    document.querySelector('.slot-page') ??
    document.querySelector('main') ??
    document.body;
  let leftOut = 0;
  for (const node of fromStyles) {
    if (!container.contains(node)) continue;
    if (node.textContent.trim() !== '') leftOut += 1;
    node.remove();
  }
  const notFound = document.querySelector('#page-404') !== null;
  const stillChanging =
    !settled && changing
      ? ` (last to change: <${changing.localName}${changing.id ? ` id="${changing.id}"` : ''}${changing.className && typeof changing.className === 'string' ? ` class="${changing.className}"` : ''}>)`
      : '';
  const content = tidy(container.cloneNode(true), dom.window);
  const html = content.innerHTML.trim();
  const markdown = toMarkdown(content).trim();
  const words = wordsIn(content.textContent);
  dom.window.close();

  const gaps = [];
  if (notFound)
    gaps.push({
      reason: 'other',
      detail:
        'the app drew its not-found page: the model has this page and the routes in src/index.js do not',
    });
  if (!settled)
    gaps.push({
      reason: 'other',
      detail: `the page was still changing after ${SETTLE_LIMIT_MS / 1000} seconds, or drew no page${stillChanging}`,
    });
  if (words === 0) gaps.push({ reason: 'other', detail: 'nothing was drawn' });
  for (const host of blocked)
    gaps.push({
      reason: 'fetched data',
      detail: `the page asked ${host} for data, which this build does not fetch`,
    });
  if (styleReads > 0) {
    gaps.push({
      reason: 'content built in code',
      detail:
        leftOut > 0
          ? `the page read the drawn page's styles and wrote ${leftOut} piece${leftOut === 1 ? '' : 's'} of text from them; nothing is drawn here, so ${leftOut === 1 ? 'it is' : 'they are'} left out`
          : `the page read the drawn page's styles ${styleReads} time${styleReads === 1 ? '' : 's'}; nothing is drawn here, so what depends on them may differ`,
    });
  }
  if (browserWords > 0)
    gaps.push({
      reason: 'content built in code',
      detail:
        "the page shows a message the browser words itself (a field's validation message); it is left out here",
    });
  if (canvasReads > 0)
    gaps.push({
      reason: 'content built in code',
      detail: 'the page draws on a canvas, which is not drawn here',
    });
  for (const message of errors)
    gaps.push({ reason: 'other', detail: `the page threw: ${message}` });

  return {
    html: notFound ? '' : html,
    markdown: notFound ? '' : markdown,
    words: notFound ? 0 : words,
    gaps,
  };
};

// ---------------------------------------------------------------------------
// A page's file
// ---------------------------------------------------------------------------

// One tag in the head: the tag already there is rewritten in its place, and a
// tag not there is added before the head closes.
// A tag inside an HTML comment is not there: a template's head may keep
// examples commented out, and a tag written into one would reach no reader.
const COMMENT = /<!--[\s\S]*?-->/g;
const setTag = (html, pattern, tag) => {
  let done = false;
  const kept = [];
  const written = html
    .replace(COMMENT, (comment) => `<!--${kept.push(comment) - 1}-->`)
    .replace(pattern, () => {
      done = true;
      return tag;
    })
    .replace(/<!--(\d+)-->/g, (mark, index) => kept[Number(index)]);
  return done
    ? written
    : html.replace(/<\/head>/i, () => `  ${tag}\n  </head>`);
};
const meta = (key, name) =>
  new RegExp(`<meta\\b[^>]*\\b${key}="${name}"[^>]*>`, 'i');

const listOfPages = `<nav><ul>${pages
  .filter((page) => page.title || page.route === '/')
  .map(
    (page) =>
      `<li><a href="${escape(page.route)}">${escape(page.title || siteTitle)}</a></li>`,
  )
  .join('')}</ul></nav>`;

const pageFile = (page, drawn) => {
  const title = titleOf(page);
  const description = page.description || siteDescription;
  const address = addressOf(page.route);
  let html = shell;
  // The site's own title, left where the running app reads it: in a page's
  // own file the document's title is already the page's.
  html = html.replace(
    /<html\b([^>]*)>/i,
    (tag, given) => `<html${given} data-site-title="${escape(siteTitle)}">`,
  );
  html = /<title>[\s\S]*?<\/title>/i.test(html)
    ? html.replace(
        /<title>[\s\S]*?<\/title>/i,
        () => `<title>${escape(title)}</title>`,
      )
    : html.replace(
        /<\/head>/i,
        () => `  <title>${escape(title)}</title>\n  </head>`,
      );
  if (description) {
    html = setTag(
      html,
      meta('name', 'description'),
      `<meta name="description" content="${escape(description)}" />`,
    );
    html = setTag(
      html,
      meta('property', 'og:description'),
      `<meta property="og:description" content="${escape(description)}" />`,
    );
  }
  html = setTag(
    html,
    /<link\b[^>]*\brel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escape(address)}" />`,
  );
  html = setTag(
    html,
    meta('property', 'og:title'),
    `<meta property="og:title" content="${escape(title)}" />`,
  );
  html = setTag(
    html,
    meta('property', 'og:url'),
    `<meta property="og:url" content="${escape(address)}" />`,
  );
  if (siteImage) {
    html = setTag(
      html,
      meta('property', 'og:image'),
      `<meta property="og:image" content="${escape(siteImage)}" />`,
    );
    if (meta('name', 'twitter:image').test(html.replace(COMMENT, ''))) {
      html = setTag(
        html,
        meta('name', 'twitter:image'),
        `<meta name="twitter:image" content="${escape(siteImage)}" />`,
      );
    }
  }
  // The page, for a reader that does not run it. They are ordinary elements in
  // the body, where such a reader is sure to be handed them. The script under
  // them takes them out as soon as a browser that runs the page reads this
  // far, before anything is drawn, and the app then draws the page itself.
  const block = [
    `<div id="${BLOCK_ID}">`,
    PAGE_START,
    drawn.html,
    PAGE_END,
    listOfPages,
    '</div>',
    `<script>document.getElementById('${BLOCK_ID}').remove();</script>`,
  ].join('\n');
  return html.replace(/<\/body>/i, () => `${block}\n  </body>`);
};

// ---------------------------------------------------------------------------
// The build
// ---------------------------------------------------------------------------

const results = new Array(pages.length);
let next = 0;
const worker = async () => {
  while (next < pages.length) {
    const index = next;
    next += 1;
    results[index] = await read(pages[index]);
  }
};
await Promise.all(
  Array.from({ length: Math.min(AT_ONCE, pages.length) }, worker),
);

const report = [];
const allMarkdown = [];
pages.forEach((page, index) => {
  const drawn = results[index];
  const gaps = [...drawn.gaps];
  const written = [];
  const notFound = gaps.some((gap) =>
    gap.detail.startsWith('the app drew its not-found page'),
  );

  if (!notFound) {
    const file = fileOf(page.route, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, pageFile(page, drawn));
    written.push(path.relative(dist, file));

    const markdown = markdownOf({
      heading: page.title || siteTitle,
      address: addressOf(page.route),
      description: page.description,
      body: drawn.markdown,
    });
    const markdownFile = path.join(dist, markdownAddressOf(page.route));
    fs.mkdirSync(path.dirname(markdownFile), { recursive: true });
    fs.writeFileSync(markdownFile, `${markdown}\n`);
    written.push(path.relative(dist, markdownFile));
    allMarkdown.push(markdown);
  }

  report.push({
    route: page.route,
    title: notFound ? '' : titleOf(page),
    heading: page.title || siteTitle,
    ownDescription: page.description,
    drawnIn: 'node',
    description: notFound
      ? ''
      : page.description
        ? 'the page’s own'
        : siteDescription
          ? 'the site’s'
          : 'none',
    words: drawn.words,
    written,
    complete: gaps.length === 0,
    gaps,
  });
});

const listed = pages.filter((page, index) => report[index].written.length > 0);

fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...listed.map(
      (page) => `  <url><loc>${escape(addressOf(page.route))}</loc></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n'),
);
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
);
fs.writeFileSync(
  path.join(dist, 'llms.txt'),
  [
    `# ${siteTitle}`,
    siteDescription ? `> ${siteDescription}` : '',
    '## Pages',
    listed
      .map((page) => {
        const line = `- [${page.title || siteTitle}](${siteUrl}${markdownAddressOf(page.route)})`;
        return page.description ? `${line}: ${page.description}` : line;
      })
      .join('\n'),
    '',
  ]
    .filter((part) => part !== '')
    .join('\n\n')
    .concat('\n'),
);
fs.writeFileSync(
  path.join(dist, 'llms-full.txt'),
  `${allMarkdown.join('\n\n---\n\n')}\n`,
);

writeReport(root, siteUrl, report);
printReport('build:static', siteUrl, report, { suggestFull: true });
if (imageNote) console.log(`\n  ${imageNote}`);
process.exit(0);
