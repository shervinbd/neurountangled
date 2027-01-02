# Endocarditis and stroke

Tell infective from sterile (marantic, nonbacterial thrombotic) endocarditis after a stroke. 13 lessons, 12 cases, each from a published case report.

- `cases.js`, `lessons.js`, `debriefs.js`, `sources.js`: the content. `media.js`: sizes of the pictures and clips, made by `build/media.mjs`.
- `heart.js`: the beating heart. It bends a painted picture, `img/heart.webp` (made by `build/heart.py`), with WebGL and draws the valves, blood and growths on top.
- `draw.js`: the artery wall, the angiogram and the findings on the brain. `logic.js`: the scores and the balance.
- `build/images.py`, `build/clips.py`, `build/brain.py`: how the pictures, clips and the healthy brain were prepared. `build/license.mjs`: writes `LICENSE-SCANS.txt`. `build/single.mjs`: packs the single-file version.
- Tests: `node --test simulators/endocarditis/tests/logic.test.mjs`
