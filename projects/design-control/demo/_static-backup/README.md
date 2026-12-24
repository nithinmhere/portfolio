# Design Control — UI prototype

A clickable, static UI design for the Design Control module (eQMS): a dashboard plus one page
per screen. No build step. Open `index.html` in a browser. Designed at 1600 × 1000.

## Structure

```
index.html                  Dashboard (also redirects old index.html#<screen> links)
screens/<screen>.html       One page per screen (thin shell, rendered from data.js)
assets/js/data.js           People, records, sidebar and the screen list: edit data here
assets/js/main.js           Icons, components, screen renderers, shared shell
assets/css/styles.css       Design tokens and components
```

## Navigating

- Sidebar: stages and common sub-modules.
- Bottom bar: previous / next screen, and a screen index. Keys: ← → to step, I for the index, H to hide the bar.
- Each screen has its own page, for example `screens/inputs-register.html`.
- Add `?clean` to hide the bar for screenshots: `screens/inputs-register.html?clean`.
  The hidden state carries over to the next page in the same tab; press H to bring the bar back.

## Screens

30 screens: Dashboard, Design History File, Design Changes, and the 27 screens named in
the case study's `assets/js/data.js`. Each page's file name matches the screenshot file name
(`screens/inputs-register.html` → `inputs-register.png`).

## Adding a screen

1. Add an entry to `screens` in `assets/js/data.js` (`id`, `nav`, `group`, `title`). The order there is the prev / next order.
2. Add its renderer in `assets/js/main.js`: `screen('<id>', () => ({ main: `…` }))`.
3. Copy any file in `screens/`, rename it to `<id>.html`, and set `data-screen="<id>"` and the `<title>`.

## Data

All people, products, document numbers and records are fictional. Screens show the same
project at different points in its lifecycle, so stage statuses differ between screens.
