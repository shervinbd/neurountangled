# Stroke or mimic?
Plain static page. Serve the folder and open index.html.
- cases.js: the patients, their clues, the look-alike pairs, the examiner's lines and the references.
- logic.js: how a clue is judged, and the symptom time lines. onset.js draws "How it starts".
- stage.js: what the 3D patient does. It is the NIHSS simulator's stage with seizure jerks, drift without pronation and the Hoover sign added. face3d.js and body3d.js come from the Stroke syndrome simulator. This copy adds a woman's version of the same head, hair and body (person() in both files), worked out from the man's shape when the page loads. body.json is the version with narrower hips.
- app.js: page logic. voice.mp3 with voice-at.js and voice.js: the voices, their positions, and loudness for the lips.
- Tests: node --test tests/logic.test.mjs
- The scripts that made the data are not in this folder.
Licences: license.txt (code), license-content.txt (teaching content), ict-facekit-license.txt (face).
