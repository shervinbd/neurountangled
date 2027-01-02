# CNS vasculopathies

A static page. Serve this folder and open `index.html`. Run `npm test` for the model and content checks.

- `arteries.js` how each disease reshapes the artery tree over time
- `angio.js` WebGL angiogram and 3D drawing; `wall.js` artery slice and wall MRI drawing
- `data.js` diseases, presentations, cases, references and image credits
- `vessels.json` the artery tree, traced from OpenNeuro ds003949 subject 091 (CC0) with `build/*.py`
- `figs/` published patient images, CC BY, cropped with `build/figures.py`; credits are in `data.js`

`CNS-vasculopathies.html` is the whole simulator in one offline file, made with `build/single.mjs`.

Code: MIT (`LICENSE.txt`). Text, cases and drawings: CC BY 4.0 (`LICENSE-CONTENT.txt`). © 2026 Shervin Badihian.
