# Dural arteriovenous fistula

Static page. Serve the folder with any web server and open `index.html`.

- `js/flow.js` solves the flow through the veins and names the Borden and Cognard type from it. `js/story.js` turns the result into words. `js/model.js` draws it in 3D.
- `js/cases.js` holds the 8 models to name and 12 published patients. `js/refs.js` holds the sources.
- Addresses: `#lab/ts/2` opens a step in the lab, `#practice/type-1` a model and `#practice/case-tin` a patient.
- `build/paths.py` makes `data/`, `build/images.py` makes `img/`.
- Test: `node --test tests/check.test.mjs`

Code MIT. Text, cases and drawings CC BY 4.0. Article images CC BY 3.0 or 4.0, credited in `js/refs.js`.
3D veins: TopBrain, Yang K and colleagues, https://zenodo.org/records/25041249. Free for non-commercial use with credit. Commercial use needs permission from University Hospital Zurich.
