# Silent infarcts and small vessel disease

A teaching simulator for neurountangled.com. Plain HTML, CSS and JavaScript modules, with no build step.

- `index.html`, `style.css`, `app.js`: the page. `data.js`: all text, targets and sources. `logic.js`: scoring. `scans.js`: the list of scans.
- `scans/`: gray WebP sheets, six slices to a row, 384 by 456 pixels at 0.5 mm. `real/`: one published figure.
- The labels above the scans come from the site's `assets/label.js`.
- The scripts that made the data are not in this folder.
- Tests: `node --test tests/*.test.js`

Cases call `window.Neurountangled?.done('c1', score)` with a score from 0 to 1. There are 8 cases, `c1` to `c8`.
