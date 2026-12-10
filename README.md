# Application Shell — Bootstrap

The [SpyneJS Application Shell](https://github.com/spynejs/application-shell) with
[Bootstrap](https://getbootstrap.com) 5.3.9: Bootstrap's own CSS, compiled unmodified
from its Sass, and Bootstrap's own markup. What Bootstrap's components do when they
are pressed, focused or scrolled is done in SpyneJS, through channels. No Bootstrap
JavaScript is in the app or its build, and no positioning library.

Bootstrap is an open-source project of the Bootstrap Authors. This template is an
independent implementation, and is not affiliated with, endorsed by or produced by
the Bootstrap project. See [NOTICE.md](NOTICE.md).

Use it as the starting point for an application that needs routing and a page
structure from the outset, and is written in Bootstrap's classes.

See it running at [bootstrap.spynejs.com](https://bootstrap.spynejs.com): a gallery
built on this template, with a page for each page of Bootstrap's documentation of
its components, forms, layout, content and customization.

For the Shell in its own design, see
[application-shell](https://github.com/spynejs/application-shell). For a minimal
starting point, see
[application-starter](https://github.com/spynejs/application-starter).

## What is Bootstrap here

- **The CSS.** `bootstrap` is a dev dependency pinned to exactly 5.3.9. Its Sass is
  compiled as published; nothing in it is edited. To customize it, set Bootstrap's
  own variables, maps and utilities in `src/scss/00-bootstrap/customize/`, which
  are read at the places Bootstrap's documentation gives for them.
- **The markup.** An example from Bootstrap's documentation is pasted into a page
  item's template as it is written there, `data-bs-*` attributes included.
- **The behavior.** Alert, button toggle, carousel, collapse and accordion,
  dropdown, modal, navbar, offcanvas, popover, scrollspy, tabs, toast and tooltip.
  Each is a set of views and traits listening to one channel, `CHANNEL_BOOTSTRAP`;
  dropdowns, tooltips and popovers are placed by `CHANNEL_BOOTSTRAP_PLACEMENT`.
  The components with no script in Bootstrap (badges, cards, forms and the rest)
  are its CSS alone.
- **Data attributes are values, not triggers.** A `data-bs-*` attribute rides the
  payload of the press that carries it. The same values sent by any view, with no
  attribute at all, do the same thing: `CHANNEL_BOOTSTRAP_MODAL_SHOW_REQUEST` with
  `{ target: '#myModal' }` opens the modal. Every request and event is listed at
  the top of `src/app/channels/channel-bootstrap.js`.

Where a component stops short of Bootstrap's own script is listed in
[AGENTS.md](AGENTS.md), under "Bootstrap".

## Color themes

There is one template and one Bootstrap: 5.3.9. A color theme changes its colors
and nothing else.

- **The themes.** `classic`, the default, is Bootstrap's own colors. `vivid` is
  the same components in a brighter palette, in light and dark.
- **Changing theme.** `npm run theme -- vivid` changes it, and
  `npm run theme -- classic` changes it back. `--primary violet` or
  `--accent pink` gives a theme color another of sixteen color scales. A
  `$primary` of your own, set in `src/scss/00-bootstrap/customize/_variables.scss`,
  wins over any theme.
- **The color tokens.** In every theme the project also writes a fuller set of
  color variables: a palette (`--bs-blue-025` to `--bs-pewter-975`, sixteen
  scales of thirteen stops), nine roles for each theme color
  (`--bs-primary-fg`, `--bs-success-bg-muted`, `--bs-accent-border`) and numbered
  layers (`--bs-bg-1`, `--bs-fg-2`). They are named the way the Bootstrap project
  has shown for its next version, so a rule written with them now keeps its
  names.

The whole of it is in
[src/scss/00-bootstrap/tokens/README.md](src/scss/00-bootstrap/tokens/README.md).

## Requirements

Node.js 18 or newer.

## Getting started

```bash
git clone https://github.com/spynejs/application-shell-bootstrap.git my-app
cd my-app
rm -rf .git && git init
npm install
npm start
```

`npm start` runs the webpack dev server with hot reload.

## Scripts

| Script | Description |
| --- | --- |
| `npm start` | Development server with hot reload; debug on, with the CMS and the console |
| `npm run build` | Production build into `dist/`; debug off, no CMS and no console |
| `npm run build:static` | The build to deploy: the production build, and one HTML file for each page |
| `npm run build:static:full` | Optional: draws in a browser the pages the static build reports as incomplete |
| `npm test` | Unit tests via Web Test Runner |
| `npm run lint` | ESLint |
| `npm run lint:fix` | ESLint with autofix |
| `npm run format` | Prettier over `src/` |
| `npm run theme` | Says which color theme the project is built in; `npm run theme -- vivid` changes it |

Under `npm start`, ctrl+alt+p turns the CMS and the console off for the browser tab, and the same keys turn them on again.

## Structure

```
src/
  app/
    channels/      Channels — event flow and application state
    components/    ViewStreams — nav, pages, page items, UI elements
    traits/        SpyneTraits — reusable behavior
  scss/            Styles: Bootstrap's Sass, its variables, and the Shell's own
  static/          Data, fonts, and images
  index.js         Application entry: config, channel registration, root view
```

SpyneJS separates rendering (`ViewStream`), event flow (`Channel`), and
behavior (`SpyneTrait`). Components are organized by those roles rather than by
feature.

## Content

Page content is read from `src/static/data/app.model.json` through a
`ChannelFetch`. Editing that file changes the rendered pages without touching
component code.

## Deployment

`npm run build:static` writes the site to deploy into `dist/`: the single-page
application, and beside it one HTML file for each page with that page's own
title, description and text, so that search engines, link previews and agents
that do not run JavaScript read each page as its own. Set the site's address
first, as `site.url` in `src/static/data/app.model.json`.

A host must serve a page's own file where there is one, `index.html` for every
other application route, and static assets directly. See
[HOSTING.md](HOSTING.md) for the rule and for platform configuration.

## Images

The photographs in `src/static/imgs/` are placeholders from
[Pexels](https://www.pexels.com), provided under the
[Pexels License](https://www.pexels.com/license/). They are not covered by this
project's MIT license. If you keep them, you are responsible for following the
Pexels terms; if you replace them, remove the `photoCredit` entry from
`src/static/data/app.model.json` to drop the footer credit. See
[NOTICE.md](NOTICE.md) for details and photo credits.

## License

Source code: MIT — see [LICENSE](LICENSE). Photographs are excluded. Bootstrap's
CSS is Bootstrap's, under its own MIT license. See [NOTICE.md](NOTICE.md).
