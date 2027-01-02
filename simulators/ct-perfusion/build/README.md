How the scans were prepared, in order. Run from this folder, with the ISLES'24 patients listed in `cases.json` unpacked in `isles/`.

1. `bake.py` lines up the CT, contrast scan, maps and MRI and saves the image sheets.
2. `vc.py` finds the artery and vein curves. `move.py` measures head movement.
3. `cut3.py` and `cutcase.py` stop a complete scan early and calculate its maps again.
4. `vol.mjs` measures core and slow tissue with the page's own code. `data.py` writes `data.js`.
