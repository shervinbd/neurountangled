# Aphasia simulator
Open index.html through a local web server (`python3 -m http.server`). Tests: `node --test tests/logic.test.mjs`.
- scripts.js: the written bedside examples. types.js: facts on each type and links to AphasiaBank. lesion.js: lesion shapes and the model.
- build/speech.py makes audio/ from scripts.js (Kokoro-82M, Apache 2.0). build/brain.py makes mri/ from the CAA brain explorer (OpenNeuro ds000221, CC0).
Code: MIT (license.txt). Text, scripts and drawings: CC BY 4.0 (LICENSE-CONTENT). AphasiaBank videos are linked, never copied.

## Arteries

`mri/vessels.json` is made by `build/vessels.py`. The arteries are drawn by computer to follow the sulci of this brain. They do not come from a scan. `BLOCK` in `lesion.js` says where each blockage sits.
