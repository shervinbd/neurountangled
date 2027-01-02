# Coma and herniation exam simulator

Examine an unconscious 3D patient and work out which level of the brain has failed. For education only.

- `index.html`, `app.js`, `style.css`: the page
- `logic.js`: findings at each level, reflexes, wording, Glasgow and FOUR scores
- `cases.js`: nine practice patients
- `stage.js`: room, patient movements, examiner's hands and tools. `face3d.js` and `body3d.js` started from the NIHSS simulator
- `skin.jpg`, `bodyskin.jpg`, `pores.webp`, `hair-*.webp`, `eyebrow012.webp`, `look.json`, `cloth.webp`: skin, hair, brows and fabric
- `brain.js`, `brain.json`: brain model
- The offline packing script is not in this folder.
- `node --test tests/*.test.mjs`: checks

To run from the folder: `python3 -m http.server`, then open the address it prints.

This educational resource was developed with AI-assisted content creation and software development.

## License

© 2026 Shervin Badihian. Code: MIT (`license.txt`). Text, patients and design: CC BY 4.0 (`license-content.txt`). `brain.json` is BodyParts3D, © 2008 Life Science Integrated Database Center, CC BY-SA 2.1 Japan, simplified and recolored. Face: ICT FaceKit, MIT (`ict-facekit-license.txt`). Body, hands, skin, hair and eyebrows: MakeHuman, CC0 (`makehuman-assets-license.txt`). three.js: MIT. Figtree and Rounded M+ 1c: SIL Open Font License.
