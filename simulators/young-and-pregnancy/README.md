# Stroke in the young and in pregnancy

Open `Stroke-in-the-young-pregnancy-children.html` in a browser. It works offline.

To run the separate files, serve this folder (`python3 -m http.server`) and open `index.html`.

- `logic.js`: RoPE and PASCAL, and the pregnancy timeline
- `data.js`: all teaching text, cases and references
- `scenes.js`: captions of all scenes, and the drawn ones (carotid web, pressure)
- `heart3d.js`, `heart/`: the beating heart (shape adapted from Rodero et al., Zenodo 4590294, CC BY 4.0; brain from OpenNeuro ds000221, CC0). `build/heart/` made it. `lib/`: three.js (MIT)
- `figs/`: published patient images (CC BY 4.0, credited on the page)
- `node --test tests/*.test.mjs` runs the tests
- `build/single.mjs` makes the single file again

Code: MIT. Text and drawings: CC BY 4.0, © 2026 Shervin Badihian.
