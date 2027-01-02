# Start from the lesion

Mark one or more infarcts on a healthy MRI and get the structures, the artery, the signs and the likely causes. Four parts: Mark an infarct, Examples, Change the pattern, Practice.

- `shapes.js` where each lesion sits, in mm on the brain of Vascular territories
- `content.js` signs, arteries, causes, patterns, cases and references. The order of causes is a teaching judgment.
- `locate.js` works out what a mark hits. It reads `map.json`, made by `build/map.py` from the CerebrA atlas (CC0) and the pathways of Stroke syndromes and Vascular territories. The signs come from the exam of Vascular territories.
- `brain.js` the shared 3D brain, changed to show a lesion of any shape
- `grade.js` scoring, `app.js` the page
- Uses files from `../vascular-territories/` (brain, MRI, arteries, real scans) and `../stroke-cause/scans.js` (recorded causes)
- Tests: `node --test tests/content.test.mjs`. One offline file: `build/single.mjs`.
