# Color themes and color tokens

There is one template and one Bootstrap: 5.3.9. A color theme changes its colors
and nothing else. Every component, in every theme, is Bootstrap 5's.

Nothing in Bootstrap's Sass is edited, and no component is added or changed. A
theme sets Bootstrap's own variables, at the place Bootstrap's documentation
gives for them.

## Choosing a theme

```bash
npm run theme                            # which theme, the themes, the scales
npm run theme -- vivid                   # the brighter palette
npm run theme -- vivid --primary violet  # and another scale for primary
npm run theme -- --accent pink           # keep the theme, change accent
npm run theme -- classic                 # the default
```

It writes one file, `../customize/_theme.scss`. Build to see it.

| Theme     | What it is                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------ |
| `classic` | The default. Bootstrap's own colors: it sets none of Bootstrap's variables.                      |
| `vivid`   | A brighter palette, given to Bootstrap through its variables. The same components, other colors. |

A `$primary` set in `../customize/_variables.scss` wins over both and over
`--primary`. It becomes a scale of its own, `brand` (`--bs-brand-025` to
`--bs-brand-975`), and primary's roles are made from it.

To add a theme, copy `../themes/_vivid.scss` under another name and change what
it sets. `npm run theme` lists every file in `../themes` but `_resolve.scss`.

## The color tokens

In every theme the project writes a fuller set of color variables than
Bootstrap 5 has, as custom properties after Bootstrap's CSS.

| Tokens        | Names                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| Palette       | `--bs-<scale>-<stop>`: sixteen scales, thirteen stops (025, 050, 100 to 900, 950, 975)                              |
| Theme colors  | `--bs-<color>-base`, `-fg`, `-fg-emphasis`, `-bg`, `-bg-subtle`, `-bg-muted`, `-border`, `-focus-ring`, `-contrast` |
| Layers        | `--bs-bg-body`, `--bs-bg-1` to `-4`, `--bs-fg-body`, `--bs-fg-1` to `-4`                                            |
| Borders       | `--bs-border-bg`, `-body`, `-muted`, `-subtle`, `-emphasized`                                                       |
| Helpers       | `.theme-primary` and the other seven, `.theme-reset`, `.theme-contrast`, `.theme-muted`                             |
| Layer classes | `.bg-1` to `.bg-4`, `.fg-1` to `.fg-4`                                                                              |

The scales: blue, indigo, violet, purple, pink, red, orange, amber, yellow, lime,
green, teal, cyan, brown, gray, pewter. The theme colors: primary, accent,
success, danger, warning, info, inverse, secondary.

A value that differs between light and dark is one `light-dark()`. Stops are
`color-mix()` in oklch. Both need a browser from 2024 or later.

## Where the names and the vivid palette come from

The token names, the way a scale is mixed, and the vivid theme's sixteen colors
are the ones the Bootstrap project has shown for its next version, Bootstrap 6,
read from `bootstrap@6.0.0-alpha.2` (`scss/_colors.scss`, `scss/_theme.scss`;
MIT, Copyright The Bootstrap Authors). They are used so that a rule written with
these names now keeps them later. That version is an alpha, and Bootstrap may
change any of it. Nothing else of it is here: this project is Bootstrap 5.

## Where a token's name is already Bootstrap 5's

Bootstrap 5 writes these itself, and they are left to it.

| Name                                                      | In Bootstrap 5                                                                                                                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--bs-primary-bg-subtle` and the five like it             | The same meaning. In `vivid` the theme sets it.                                                                                                                                     |
| `--bs-secondary-bg`                                       | **Another meaning.** As a token it would be the background of the secondary theme color. In Bootstrap 5 it is the body's second background, which its components read. Not written. |
| `--bs-gray-100` to `--bs-gray-900`                        | `classic`: Bootstrap 5's nine grays stand. `vivid`: the vivid grays, written after them. Bootstrap 5's CSS does not read these.                                                     |
| `--bs-border-color`, `--bs-link-color`, `--bs-code-color` | The same meaning. In `vivid` the theme sets them.                                                                                                                                   |

## What to know about the vivid theme

- **The helpers are for your own rules.** `.theme-primary` and the rest set
  `--bs-theme-bg`, `--bs-theme-fg` and the other roles on an element. Nothing of
  Bootstrap 5's reads them: a button is still `.btn-primary`.
- **`accent` and `inverse` are tokens only.** There is no `.btn-accent` or
  `.alert-inverse`. Bootstrap 5's `light` and `dark` are kept, on the vivid grays.
- **`$secondary` is a dark gray**, as in classic, so that `.btn-secondary` and
  `.text-secondary` can both be read.
- **A theme color used as text is its base.** `.text-primary` is primary's base;
  `--bs-primary-fg` is a stop darker, for text.
- **The words on a button are chosen by Bootstrap's contrast rule**, with its
  least ratio set to 3 where classic's is 4.5: white on primary, success and
  danger, dark on warning and info. White on vivid's primary is about 3.8:1.
- **Bootstrap's variables are sRGB.** A custom property holds the palette's
  oklch color; the same color given to Bootstrap's variables is brought inside
  sRGB first. Several are outside it, so on a wide-gamut screen
  `var(--bs-blue-500)` is a little more vivid than `.btn-primary`.
- **Colors only.** A theme does not change radii, shadows, type or spacing.
