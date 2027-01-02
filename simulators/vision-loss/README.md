# Vision loss simulator

30 invented patients, 23 causes of vision loss, each with how fast to act (`fast` in `conditions.js`). For education only. Do not use it to care for a patient.

- `deficits.js` the ways in: each visual deficit with its causes and cases
- `cases.js` patients, `conditions.js` conditions, look-alike pairs and references
- `fields.js` visual fields, the ten practice charts and pupil model (read by the charts, the patient's view and the tests)
- `view.js` what the patient sees, `app.js` the page, `face.js` the 3D face
- `model.js` what happens inside in each disease: blood flow, pressure, stages and captions; `sim.js` draws it
- `build/offline.mjs` packs the offline file; the rest of `build/` shows how the retina photographs, MRI pictures and café scene were prepared
- Tests: `node --test tests/logic.test.mjs`. To run the page, serve this folder with any static server.

© 2026 Shervin Badihian. Open for reuse: code MIT (`LICENSE`), text and pictures CC BY 4.0 (`LICENSE-CONTENT`). Sources of the photographs, MRI, face, café scene and libraries are listed under "Copyright and reuse" on the page.

`Vision-loss-simulator.html` is the same simulator packed into one file that works offline. After any change, rebuild it: `node build/offline.mjs <esbuild binary> Vision-loss-simulator.html`.
