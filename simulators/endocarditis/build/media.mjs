// Writes media.js: the size of every picture and clip. Run after images.py and clips.py: node build/media.mjs
import fs from 'node:fs';
const at = f => new URL(`../${f}`, import.meta.url), read = f => JSON.parse(fs.readFileSync(at(f)));
fs.writeFileSync(at('media.js'), `// Made by build/media.mjs. Clips: width, height, frames, frames per second. Pictures: width, height.\nexport const CLIPS = ${JSON.stringify(read('clips/clips.json'))};\nexport const IMGS = ${JSON.stringify(read('img/img.json'))};\n`);
