# Spinal cord stroke in 3D
Open index.html through a local web server (`python3 -m http.server`). Tests: `node --test tests/logic.test.mjs`.
- shape.js: size, gray matter and tracts of the 30 cord segments. logic.js: flow through the arteries, lost tissue and signs. facts.js: teaching text, presets, cases, references. section.js: the cut face. cord3d.js: 3D view. patient.js: patient and dermatomes. mri.js: scrolls through the scan in mri/ (101 cuts, 17 side views) and adds the infarct to it (real T2, OpenNeuro ds005616, CC0; DWI and ADC calculated from it). app.js: the page.
- The scripts that made the data are not in this folder.
Code: MIT (license.txt). Text, cases and drawings: CC BY 4.0 (LICENSE-CONTENT).
Other material: BodyParts3D (CC BY 4.0), six published MRI figures in real/ (five CC BY 4.0, one CC BY 3.0, credited on the page), ICT FaceKit (MIT), MakeHuman (CC0), three.js (MIT), Figtree (OFL).
