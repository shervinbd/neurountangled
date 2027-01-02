# Venous thrombosis simulator

Static page. Serve the folder with any web server and open `index.html`.

- `js/volume.js` packs and unpacks scans and adds clot, swelling and blood. `js/viewer.js` shows three linked planes. `js/veins3d.js` draws the 3D veins.
- `js/sites.js`, `js/reads.js`, `js/cases.js` hold the teaching text. `js/refs.js` holds sources.
- `build/` holds the Python scripts that made `scans/` and `mesh/` from the TopBrain dataset, and `img/` from the articles. Paths in them point to the build machine.
- Test: `node --test tests/check.test.mjs`
- `Venous-thrombosis-simulator.html` is the offline copy in one file. `build/standalone.mjs` makes it.

Code MIT. Text and questions CC BY 4.0. Article images CC BY 3.0 or 4.0, credited in `js/refs.js`.
CT data and everything derived from it (`scans/`, `mesh/`): TopBrain, Yang K and colleagues, https://zenodo.org/records/25041249. Free for non-commercial use with credit. Commercial use needs permission from University Hospital Zurich.
