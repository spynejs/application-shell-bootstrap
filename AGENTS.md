# AGENTS.md — application-shell

This is a SpyneJS application. **Before writing or modifying any SpyneJS code in this repo, read `node_modules/@spynejs/grammar/AGENTS.md`** — it is the working contract for the SpyneJS Grammar installed with this project (`@spynejs/grammar`, stackVersion v50-r12): the fetch discipline, the ambient rules, and the task-recognition table that routes a task to the cards and records that govern it. The Grammar itself lives under `node_modules/@spynejs/grammar/grammar/` — `trees.md` routes a task, `cards/` are the operations, `records/` are the constructions, `01-mental-model.md` is what kind of thing everything is; `manifest.json` at the package root is the machine-readable index.

If `node_modules/@spynejs/grammar` is missing, run `npm install` first — the Grammar is a declared devDependency, and SpyneJS code should not be authored without it.

## This repo specifically

- All page content lives in `src/static/data/app.model.json`; the route tree lives in `config.channels.ROUTE` in `src/index.js`. Adding a page is a data edit (see the Grammar's `author-app-model-node` card), not a new view class.
- `npm start` — dev server; `npm test` — web-test-runner suite; `npm run build` — production build; `npm run build:static` — the build to deploy (see Deploying).
- `debug` in `src/index.js` follows the build: on under `npm start`, off in `npm run build`, and the CMS and the console load the same way. The framework's warnings are written only while debug is on, so read them under `npm start`, not in a build.

## Deploying

A reader that does not run JavaScript (a search engine's first pass, a link preview, an agent's fetch) must be given each page's own HTML. `npm run build` alone gives every address the same file. So build a site for deployment with the static build:

- `npm run build:static` builds the app and then writes, into `dist/`, one `index.html` per page with that page's own title, description, canonical address and text, and from the same pass a Markdown file per page, `llms.txt`, `llms-full.txt`, `sitemap.xml` and `robots.txt`. It runs the built app in Node; it starts no browser and downloads none.
- Before it will run, set the site's public address in `src/static/data/app.model.json`: `"site": { "url": "https://example.com", "image": "/assets/static/imgs/og-placeholder.png" }`. `site.url` is required and the build stops without it. `site.image` is the picture a shared link shows (an address, or a path under the site). It starts as the template's placeholder, a plain picture with no words: put the site's own in `src/static/imgs/` (1200 by 630 is the size a preview asks for) and name it here. Never leave it empty.
- A page's title is its `title` in the model, written as "title | the site's title"; the home page has the site's title alone. The site's title and description are the `<title>` and the description in `src/index.tmpl.html`. A page's node may carry a `description` of its own; one without it gets the site's. Do not write a description the person did not give you or that the page's own words do not say.
- **Rebuild whenever content changes.** The pages' files are written at build time. After any edit to `app.model.json`, a template or a view, run `npm run build:static` again before deploying.
- The host must serve a page's own file where there is one and `index.html` where there is not. `HOSTING.md` has the rule and a prompt to give a hosting tool.

The build prints a report, saved as `static-report.json` at the project's root (it is not part of the site, and `.gitignore` names it): each route, what was written, and what could not be, with the reason. Read it after every run.

- If every route is complete, you are done. Say nothing of the full build.
- If routes are incomplete, the report's last line counts them and names `npm run build:static:full`, which draws those routes in a real browser. Tell the person which routes are incomplete and why, as the report says it, and ask once whether to run the full build. It needs `playwright-core`, which is deliberately not in `package.json`: the command is `npm install --no-save playwright-core` (about 14 MB), and it drives Chrome or Edge already on the machine, so no browser is downloaded and `package.json` does not change.
- Never install `playwright-core` or run `build:static:full` without a yes. After a no, do not ask again until the report's incomplete routes change.

## Bootstrap

This app is on the Bootstrap template: Bootstrap 5.3.9's CSS and markup on the SpyneJS Application Shell, with the components' behavior written in SpyneJS. Bootstrap is an open-source project of the Bootstrap Authors; the template is an independent implementation, not affiliated with or endorsed by the Bootstrap project, and an app made from it should not say otherwise.

**No Bootstrap JavaScript is here, and none should be added.** Do not import `bootstrap`'s scripts, Popper or jQuery, and do not write `new bootstrap.Modal(...)` or `bootstrap.Tooltip.getOrCreateInstance(...)`: there is no `bootstrap` object. Do not edit anything under `node_modules/bootstrap`.

### Putting a component on a page

1. Write Bootstrap's markup, as its documentation gives it, in a template file in `src/app/components/page-items/templates/` (`my-section.tmpl.html`). Keep the `data-bs-*` attributes.
2. Name the file in the page's `pageItems` in `src/static/data/app.model.json`:

```json
{
  "viewClass": "ViewStream",
  "isPrototype": false,
  "props": { "tagName": "div", "class": "my-section", "template": "my-section.tmpl.html" },
  "container": { "isEnabled": false }
}
```

A page item is drawn by `BootstrapRegionView`, which makes the markup in it behave. Nothing is initialised by hand, tooltips and popovers included.

Write the markup in a template file, not as a string in the model: a template written inline in `app.model.json` is sanitised as data, and `<button>` and `data-*` attributes do not survive it.

An element that a tooltip, a popover, a carousel or a scrollspy belongs to needs an `id`; one that has none is given one.

### What behaves, and where it is made

| Component | Asked for in markup by | From a view, on `CHANNEL_BOOTSTRAP` |
|---|---|---|
| Alert | `data-bs-dismiss="alert"` | `CHANNEL_BOOTSTRAP_ALERT_CLOSE_REQUEST { target }` |
| Button toggle | `data-bs-toggle="button"` | `CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_REQUEST { target }` |
| Carousel | `.carousel`, with `data-bs-slide`, `data-bs-slide-to`, `data-bs-ride` | `CHANNEL_BOOTSTRAP_CAROUSEL_NEXT_REQUEST`, `…_PREV_REQUEST`, `…_TO_REQUEST { target, index }`, `…_PAUSE_REQUEST`, `…_CYCLE_REQUEST` |
| Collapse, accordion | `data-bs-toggle="collapse"`, with `data-bs-parent` for an accordion | `CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_REQUEST`, `…_HIDE_REQUEST`, `…_TOGGLE_REQUEST { target }` |
| Dropdown | `data-bs-toggle="dropdown"` | `CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_REQUEST`, `…_HIDE_REQUEST { target }` |
| Modal | `data-bs-toggle="modal"`, `data-bs-dismiss="modal"` | `CHANNEL_BOOTSTRAP_MODAL_SHOW_REQUEST { target, backdrop, keyboard, focus }`, `…_HIDE_REQUEST { target }` |
| Navbar | its toggler is a collapse or an offcanvas | as those |
| Offcanvas | `data-bs-toggle="offcanvas"`, `data-bs-dismiss="offcanvas"` | `CHANNEL_BOOTSTRAP_OFFCANVAS_SHOW_REQUEST { target, backdrop, keyboard, scroll }`, `…_HIDE_REQUEST { target }` |
| Scrollspy | `data-bs-spy="scroll"` | `CHANNEL_BOOTSTRAP_SCROLLSPY_REFRESH_REQUEST { target }` |
| Tabs, pills, list tabs | `data-bs-toggle="tab"`, `"pill"`, `"list"` | `CHANNEL_BOOTSTRAP_TAB_SHOW_REQUEST { target }` |
| Toast | nothing: a toast is always asked for | `CHANNEL_BOOTSTRAP_TOAST_SHOW_REQUEST { target, autohide, delay }`, `…_HIDE_REQUEST { target }` |
| Tooltip, popover | `data-bs-toggle="tooltip"`, `"popover"` | `CHANNEL_BOOTSTRAP_TIP_SHOW_REQUEST { target }`, or with no element of Bootstrap's `{ owner, reference, kind, title, content, placement }`; `…_TIP_HIDE_REQUEST` |

`target` is a selector, as `data-bs-target` gives it. A view sends a request with `this.sendInfoToChannel('CHANNEL_BOOTSTRAP', { target: '#myModal' }, 'CHANNEL_BOOTSTRAP_MODAL_SHOW_REQUEST')`.

What Bootstrap's script announces as an event (`show.bs.modal`, `hidden.bs.collapse`) is an action on the channel (`CHANNEL_BOOTSTRAP_MODAL_SHOW_EVENT`, `CHANNEL_BOOTSTRAP_COLLAPSE_HIDDEN_EVENT`). A view hears one by listing `CHANNEL_BOOTSTRAP` in `props.channels` and the action in `addActionListeners`. Every request and event, with its payload, is listed at the top of `src/app/channels/channel-bootstrap.js`.

A channel trait reads the payload and nothing else. The payload of a press is the pressed element's dataset, so what the element alone knows (a link's `href`, the modal a dismiss button is in, the dropdown a toggle belongs to) is written onto its dataset by the view that owns it, in that view's `…$Prepare` trait method, and arrives as `href`, `modalId`, `offcanvasId` or `dropdownId`.

The channel's side of each component is in `src/app/traits/channel/channel-bootstrap-*-traits.js`; its views are in `src/app/components/bootstrap/`, with their traits in `src/app/traits/bootstrap/`. Where a dropdown's menu or a tip goes is worked out in `src/app/traits/utils/bootstrap-placement.js`, behind `CHANNEL_BOOTSTRAP_PLACEMENT`.

Everything else in Bootstrap's documentation (badges, breadcrumbs, cards, forms, list groups, pagination, placeholders, progress, spinners, the grid and the utilities) is its CSS alone and needs nothing here.

### Styling

Customize Bootstrap the way its documentation says to, in `src/scss/00-bootstrap/customize/`: `_variables.scss` for its variables and `$enable-*` options, `_maps.scss` for its maps (`$theme-colors`, `$spacers`), `_utilities.scss` for its utilities API. `src/scss/00-bootstrap/_bootstrap.scss` is Bootstrap's own entry written out in its documented order, with those three files at the places that order leaves for them; a part of Bootstrap that is not used can be commented out there. Never edit `node_modules/bootstrap`.

What SpyneJS's Shell needs of Bootstrap is in `src/scss/00-bootstrap/spynejs/`: `_bridge.scss` gives the Shell's own chrome (header, menu drawer, footer, breadcrumbs, cards) Bootstrap's values through CSS variables, so it follows a customization and the colour modes by itself; `_shell.scss` is the page's frame. The Shell's page-item container is the class `shell-page-item`; `page-item` is Bootstrap's pagination class.

### Where it stops short of Bootstrap's script

- No event can be cancelled: an action on the channel has already happened.
- Tooltips and popovers: `data-bs-container` is ignored (a tip is always put in the app's overlay host); `placement: 'auto'` and the `selector`, `template`, `sanitize`, `boundary` and `popperConfig` options are not taken; HTML in a tip goes through Bootstrap's default allow-list. When a modal hides, every tip that is shown hides.
- Modal-to-modal: the page behind stays locked until the last modal has closed (Bootstrap unlocks it as the first one finishes hiding).
- Dropdown: the `boundary` and `popperConfig` options are not taken.
- Tabs: there is no action for the end of a tab's fade (`shown.bs.tab`, `hidden.bs.tab`), and a dropdown's toggle is not marked active for a tab inside its menu.
- Carousel: its controls must be inside it or name it with `data-bs-target`; a swipe is read from pointer events only.
- Scrollspy: verified on an element that scrolls itself; a spy on the `<body>` is coarse. Vertical only.
- Verified in Chromium, at a desktop width, with a mouse and a keyboard.
