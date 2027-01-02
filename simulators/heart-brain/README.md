# Heart–brain laboratory

Read real echo clips, bubble studies and 24-hour rhythm recordings, then judge whether each finding caused the stroke. 12 lessons, 16 cases.

- `cases.js`, `lessons.js`, `sources.js`: the content. `media.js`: made by the two scripts below.
- `draw.js`: the animated drawings. Each one follows its clip frame by frame, and the beating heart follows the ECG strip.
- `render.js`: lights the shapes of `draw.js` as tissue, blood, clot and metal (WebGL2, with flat colors as the fallback). Same recipe as the painted heart of the endocarditis simulator.
- `build/clips.py`, `build/rhythm.py`: how the clips and recordings were prepared. `build/single.mjs`: packs the single-file version.
- `build/site-wiring.patch`: the changes to the site's own lists. Apply it from the repository root, copy the two pictures in `build/` to `assets/shots/` and `assets/previews/`, then run `node tools/cases.mjs` and `python3 tools/build.py`.
- Tests: `node --test simulators/heart-brain/tests/logic.test.mjs`
