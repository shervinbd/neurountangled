// Writes LICENSE-SCANS.txt from the credits in sources.js: node build/license.mjs
import fs from 'node:fs';
import { CREDITS } from '../sources.js';
const dot = s => s.endsWith('.') ? s : s + '.';
fs.writeFileSync(new URL('../LICENSE-SCANS.txt', import.meta.url), `Files in img/ and clips/ are adapted from figures and videos in open-access articles (PubMed Central). Each stays under the license of its article.
Changes to all: cropped, some machine text and panel letters blacked out, some dark scans made brighter, clips shortened, resized, saved as WebP (clips as sheets of frames). No finding was added or altered. Arrows, circles and stars were drawn by the authors of the articles.

${Object.entries(CREDITS).map(([p, c]) => `- ${c[5].join(', ')}\n  ${dot(c[0])} ${c[1]}. ${c[2]}. https://doi.org/${c[3]} (PMC${p}). ${c[4][0]}, ${c[4][1]}`).join('\n')}

- img/brain.webp
  One healthy volunteer from the MPI-Leipzig Mind-Brain-Body dataset, OpenNeuro ds000221, https://doi.org/10.18112/openneuro.ds000221.v1.0.0. CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/
  Changes: three slices, skull removed, brightness changed to resemble diffusion and blood-sensitive MRI. The infarcts and microbleeds shown on it are drawn by the page.

img/heart.webp is not a photograph. It was painted by build/heart.py for this simulator and is under CC BY 4.0 like the other drawings.
`);
