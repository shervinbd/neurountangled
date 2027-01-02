# Cerebrovascular genetics lab

An interactive teaching page on inherited cerebrovascular diseases: CADASIL, CARASIL, HTRA1 disease from one variant, moyamoya, familial cavernomas, COL4A1/COL4A2 disease, HHT, Fabry disease, RVCL-S, Dutch-type CAA and ACTA2 arteriopathy.

- Scroll through MRI stacks with simulated lesions at each disease stage
- Follow a variant through a family, and see how NOTCH3 cysteine changes work
- Match findings to diseases
- Work through 14 invented cases, with published sources cited

## Use it

Open https://shervinbd.github.io/cerebrovascular-genetics-lab/, or download the folder and open `index.html` in a browser. Nothing needs installing. To make one file that works offline, run `python3 tools/bundle.py`; it needs an internet connection once, to fetch the font.

## Status

For education only. It does not cover treatment. This educational resource was developed with AI-assisted content creation and software development. Simulated annotations are educational representations and are not diagnostic ground truth.

## Files

| File | Contents |
| --- | --- |
| `data.js` | Disease text, cases, findings and references |
| `lesions.js` | Position of every simulated lesion |
| `scan.js`, `wall.js` | Drawing of scans, angiograms and vessel walls |
| `app.js`, `style.css`, `index.html` | The page |
| `mri/` | Reference brain images |

## Reuse

© 2026 Shervin Badihian. You may share, translate and adapt this work for any purpose if you give credit, under [CC BY 4.0](LICENSE). [COPYRIGHT.md](COPYRIGHT.md) has a suggested credit line. The reference MRI (CC0), the Figtree typeface (SIL OFL 1.1) and the cited studies keep their own terms.
