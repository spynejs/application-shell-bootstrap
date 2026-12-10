# Themes and Bootstrap 6's tokens

This project is Bootstrap 5.3.9. Bootstrap 6 is in alpha, and names its colours
another way: a palette of scales, and a set of roles for each theme colour. This
folder gives the project those names now, on Bootstrap 5, as a layer of custom
properties, and `../themes` gives it more than one set of colours to build in.

Nothing in Bootstrap's Sass is edited, and no component is added or changed. A
theme sets Bootstrap 5's own variables, at the place Bootstrap 5's documentation
gives for them.

The recipe is read from `bootstrap@6.0.0-alpha.2` (`scss/_colors.scss`,
`scss/_theme.scss`; MIT, Copyright The Bootstrap Authors). Bootstrap may change
any of it before 6.0.0.

## Choosing a theme

```bash
npm run theme                                  # which theme, the themes, the scales
npm run theme -- bootstrap-6                   # Bootstrap 6's colours
npm run theme -- bootstrap-6 --primary violet  # and another scale for primary
npm run theme -- --accent pink                 # keep the theme, change accent
npm run theme -- bootstrap-5                   # the default
```

It writes one file, `../customize/_theme.scss`. Build to see it.

| Theme         | What it is                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `bootstrap-5` | The default. Sets none of Bootstrap's variables: Bootstrap 5 as it is. The tokens carry Bootstrap 5's colours.                           |
| `bootstrap-6` | Bootstrap 6's palette and roles, given to Bootstrap 5 through its variables. The components are Bootstrap 5's, in Bootstrap 6's colours. |

A `$primary` set in `../customize/_variables.scss` wins over both and over
`--primary`. It becomes a scale of its own, `brand` (`--bs-brand-025` to
`--bs-brand-975`), and primary's roles are made from it.

To add a theme, copy `../themes/_bootstrap-6.scss` under another name beginning
`bootstrap-`, and change what it sets.

## What is written

| Tokens        | Names                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------- |
| Palette       | `--bs-<scale>-<stop>`: sixteen scales, thirteen stops (025, 050, 100 to 900, 950, 975)                               |
| Theme colours | `--bs-<colour>-base`, `-fg`, `-fg-emphasis`, `-bg`, `-bg-subtle`, `-bg-muted`, `-border`, `-focus-ring`, `-contrast` |
| Layers        | `--bs-bg-body`, `--bs-bg-1` to `-4`, `--bs-fg-body`, `--bs-fg-1` to `-4`                                             |
| Borders       | `--bs-border-bg`, `-body`, `-muted`, `-subtle`, `-emphasized`                                                        |
| Helpers       | `.theme-primary` and the other seven, `.theme-reset`, `.theme-contrast`, `.theme-muted`                              |
| Layer classes | `.bg-1` to `.bg-4`, `.fg-1` to `.fg-4`                                                                               |

The scales: blue, indigo, violet, purple, pink, red, orange, amber, yellow, lime,
green, teal, cyan, brown, gray, pewter. The theme colours: primary, accent,
success, danger, warning, info, inverse, secondary.

A value that differs between light and dark is one `light-dark()`, as in
Bootstrap 6. Stops are `color-mix()` in oklch. Both need a browser from 2024 or
later.

## Where a Bootstrap 6 name is already Bootstrap 5's

Bootstrap 5 writes these itself, and they are left to it.

| Name                                                      | In Bootstrap 5                                                                                                                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--bs-primary-bg-subtle` and the five like it             | The same meaning. In `bootstrap-6` the theme sets it to Bootstrap 6's value.                                                                                             |
| `--bs-secondary-bg`                                       | **Another meaning.** In Bootstrap 6, the background of the secondary theme colour. In Bootstrap 5, the body's second background, which its components read. Not written. |
| `--bs-gray-100` to `--bs-gray-900`                        | `bootstrap-5`: Bootstrap 5's nine grays stand. `bootstrap-6`: Bootstrap 6's, written after them. Bootstrap 5's CSS does not read these.                                  |
| `--bs-border-color`, `--bs-link-color`, `--bs-code-color` | The same meaning. In `bootstrap-6` the theme sets them.                                                                                                                  |

## Where the `bootstrap-6` theme is not Bootstrap 6

- **The components are Bootstrap 5's.** Bootstrap 6's buttons are a style and a
  colour (`.btn-solid` with `.theme-primary`); here a button is `.btn-primary`.
  The `.theme-*` helpers set their properties, and nothing of Bootstrap 5's reads
  them: they are for the project's own rules.
- **`accent` and `inverse` are tokens only.** There is no `.btn-accent` or
  `.alert-inverse`. Bootstrap 5's `light` and `dark` are kept, on Bootstrap 6's
  grays.
- **`$secondary` is one colour.** Bootstrap 6's secondary is a light gray with
  dark words and a darker colour for text. Bootstrap 5 has one, so it is the one
  that reads as text (gray-600): `.btn-secondary` stays dark.
- **A theme colour used as text is its base.** `.text-primary` is primary's base
  where Bootstrap 6 would use `--bs-primary-fg`, a stop darker.
- **The words on a button are chosen by Bootstrap 5's contrast rule**, with its
  least ratio set to 3 where Bootstrap 5's own is 4.5. That gives what Bootstrap 6
  gives: white on primary, success and danger, gray-900 on warning and info.
  White on Bootstrap 6's primary is about 3.8:1.
- **Bootstrap 5's variables are sRGB.** A custom property holds Bootstrap 6's
  oklch colour; the same colour given to Bootstrap 5 is brought inside sRGB
  first. Several of Bootstrap 6's are outside it, so on a wide-gamut screen
  `var(--bs-blue-500)` is a little more vivid than `.btn-primary`.
- **Colours only.** Bootstrap 6's radii, shadows, type and spacing tokens are not
  here, nor its cascade layers, nor `data-bs-color-scheme`.
