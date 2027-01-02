# Vascular territories in 3D
Open index.html through a local web server (`python3 -m http.server`), or open Vascular-territories-3D.html directly. Tests: `node --test tests/logic.test.mjs`.
- logic.js: flow through the artery tree and the signs. facts.js: names, teaching text, presets, quiz. volume.js: infarct volume and MRI slices. brain3d.js: 3D view. figure.js: patient and circle of Willis. app.js: the page.
- build/: reg.py and reg2.py align the atlas with the scan, vessels2.py and build.py draw the arteries and share out the territories, tatu.py moves the brainstem limits to the section maps of Tatu 1996, export.py writes mri/tree.json, halves.py writes mri/brain.json, single.mjs packs one file.
Code: MIT (license.txt). Text and drawings: CC BY 4.0 (LICENSE-CONTENT). Territory map: CC BY-SA 4.0 (LICENSE-TERRITORIES). MRI: OpenNeuro ds000221, CC0.

## Quiz grading

`grade()` in logic.js decides by the signs: a clot is right only if it gives exactly the signs of the case. Side, artery and overlap of the two territories are reported but do not change the score, because very different strokes can overlap by more than 95% (M1 before and past the deep branches, or vertebral and PICA). A different artery with the same signs counts as right.

If WebGL is missing, the artery menu, the signs, the flat patient and the MRI slices still work.

## The patient

`patient3d.js` poses a realistic 3D person from the findings in `logic.js`. The models are reused from the NIHSS simulator in this project: `face3d.js` and `face.json` (adapted from ICT FaceKit, © 2020 USC Institute for Creative Technologies, MIT, see `patient/ict-facekit-license.txt`; an invented face), `body3d.js` and `body.json` (adapted from MakeHuman, CC0). They need three.js r128, kept in `lib/three-r128.module.min.js` beside the newer version that draws the brain. If 3D fails, a flat drawing is shown instead.

`stem.js` draws the brainstem sections from `mri/stem.json` (made by build/stem.py). Pathways next to the midline are kept on their own side by `ownSide()` in `logic.js`, because the atlas is about 2 mm off the midline there.

`real/` holds slices of real diffusion MRI, made by build/real.py from the Stroke Outcome Optimization Project (Rorden C, Absher J, Newman-Norlund R. OpenNeuro ds004889 v1.1.2, CC0, https://doi.org/10.18112/openneuro.ds004889.v1.1.2). The territory for each scan was judged from the place and shape of the infarct. No angiogram was available, so the occlusion sites are hypotheses.
