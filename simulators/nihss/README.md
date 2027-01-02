# NIHSS simulator
Plain static page. Serve the folder and open index.html.
- cases.js: the patients. logic.js: item rules, scoring from findings, the quiz.
- stage.js: what the 3D patient does in each test. face3d.js and body3d.js come unmodified from the Stroke syndrome simulator.
- app.js: page logic. voice.mp3 with voice-at.js and voice.js: the voices, their positions, and loudness for the lips.
- Change a spoken line: edit cases.js, run build/voices.py with the clip name, then build/pack.py.
- Test the scoring: node --test tests/logic.test.mjs
Licences: license.txt (code), license-content.txt (teaching content), ict-facekit-license.txt (face).
- What the patient sees in item 3: ownView in stage.js, from the same lost quadrants as the score. build/examiner.py makes the still picture behind the hands.
- Make the one-file offline version: python3 build/single.py
