# Malignant infarction and cerebral edema

A large infarct swells inside a real CT scan over two weeks. The page shows what shifts and what is pressed, how the patient changes, why the brain swells, which early signs predict it, and seven real scans to read.

Open `index.html`.

## Files
- `logic.js` time course, readouts, patient, scores. `brain.js` draws the bent CT. `content.js` text and references. `cases.js` practice. `app.js` the page.
- `brain/` two CT volumes, infarct maps and bending fields. `scans/` the practice scans. `face/` the patient's face, one sheet per state (open, half shut, shut) and one of the eyes close up.
- `node --test tests/logic.test.mjs` runs the checks.

The scripts that made the data are not in this folder.

## How it was fitted
The peak edema and the springs around the pineal were set by hand so that a whole MCA infarct in a tight brain moves the pineal 10 mm and the septum 13 mm on day 4. Ropper 1986 found 8 to 13 mm at the pineal in coma, with the septum moving further. The fluid ratio at 24 hours (0.41, infarct side divided by other side, as in Dhar 2021) falls under the published cutoff of one half. The waking level follows Ropper's bands. The cerebellum has its own curve: fast growth for two days, then a plateau (Wang 2022). Its limits were set by hand so that the first signs come on day 3 and coma within 24 hours of them (Hornig 1994: third day in most, range 1 to 6; 14 of 19 comatose within 24 hours). In the shrunken brain the sleepiness comes from the widened lateral ventricles.

`patient()` keeps the patient as at the worst point once a run has reached stupor, and the clock stops there. Fast and Slow are the same course at twice and half the speed.

## Licenses
Code MIT. Text and drawings CC BY 4.0. Pictures: see `LICENSE-SCANS.txt`.
