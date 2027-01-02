# Was it a TIA?

Teaching page on transient ischemic attack: which brief spells are vascular, and what the scan can and cannot show. For education only.

- `cases.js` patients, questions, symptoms over time, readings and references
- `next.js` what happens next for each patient, with sources, shown after the answer and not scored
- `logic.js` symptoms over time, scoring, blood flow model (tested by `node --test tests/logic.test.mjs`)
- `views.js` what the patient sees, body figure, time strip, scan viewer
- `learn.js` the three teaching tabs, `app.js` practice, replay, voices and tabs
- `stage.js`, `face3d.js`, `body3d.js` the 3D patient
- `scans/`, `real/` brain scans and published figures, see `LICENSE-SCANS.txt`
- `build/voices.py` then `build/pack.py` make the voices, `build/sheets.py` packs the scans

