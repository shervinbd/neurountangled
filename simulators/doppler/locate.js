import { el } from './dom.js?v=20261230b';
/* Where the probe sits on the skin. One profile of the head and neck; it faces right when the patient's right side is scanned and is mirrored for the left. */
const CCA = 'M100 226C104 208 107 193 104 178', TREE = `${CCA}C101 166 94 156 92 136M104 178C109 167 105 156 103 142`, VERT = 'M90 224C85 206 80 180 74 148', SUB = 'M112 230C100 212 78 212 58 228';
/* s: how the probe is drawn. 'flat' lies along an artery, 'end' points into the head, 'side' is seen from the side with its beam. a = direction in degrees, 0 to the face, 90 down. */
const SPOTS = {
  bif: { s: 'flat', x: 103, y: 175, a: 79, on: TREE, t: d => `${d} side of the neck, along the carotid.` },
  vert: { s: 'flat', x: 84, y: 188, a: 76, on: VERT, t: d => `${d} side of the neck, tilted back to the vertebral.` },
  sub: { s: 'flat', x: 85, y: 214, a: 0, on: SUB, t: d => `Above the ${d.toLowerCase()} collarbone.` },
  temple: { s: 'end', x: 111, y: 86, a: -12, t: d => `${d} temple, aimed slightly forward.` },
  back: { s: 'end', x: 111, y: 86, a: 170, t: d => `${d} temple, aimed back.` },
  eye: { s: 'end', x: 143, y: 89, t: d => `${d} closed eyelid, at low power.` },
  jaw: { s: 'side', x: 100, y: 152, a: -103, len: 36, t: d => `Under the ${d.toLowerCase()} jaw, aimed up.` },
  mast: { s: 'end', x: 79, y: 132, a: 150, t: d => `Below the tip of the ${d.toLowerCase()} mastoid.` },
  neck: { s: 'side', x: 50, y: 152, a: -34, len: 92, t: () => 'Back of the neck, aimed at the bridge of the nose.' }
};
const HEAD = 'M8 240C18 224 42 218 51 204C57 192 56 172 50 156C38 146 25 126 24 100C20 50 56 15 100 15C134 15 157 38 158 66C158 74 155 77 156 82C160 91 168 101 171 107C173 112 167 115 160 116C161 120 165 123 164 126C160 128 160 129 163 131C165 135 162 138 158 140C161 145 161 151 156 155C150 160 138 160 128 161C121 164 120 171 121 181C122 195 124 204 130 211C144 221 164 226 176 240Z';
export function locator() {
  const box = el('div', { className: 'loc' }), pic = el('div', { className: 'locp' }), txt = el('p', { className: 'cap' }); box.append(pic, txt);
  pic.innerHTML = `<svg viewBox="0 0 200 240" aria-hidden="true"><g><path d="${HEAD}" fill="#a97d64"/><path d="M50 156C38 146 25 126 24 100C20 50 56 15 100 15C130 15 151 32 156 54C140 48 128 54 122 66C116 74 108 72 102 80C98 90 90 78 82 84C72 94 76 116 66 128C60 138 58 150 50 156Z" fill="#3a2c27"/>
  <g fill="none" stroke="#6f4a3a" stroke-width="2" stroke-linecap="round"><path d="M137 88C141 92 147 92 151 89M136 78C142 73 149 73 153 76M163 129C158 130 154 130 151 129M93 122C94 134 96 142 103 147C116 154 132 157 146 158M160 116C157 115 155 113 155 110"/><path d="M60 226C84 218 112 222 134 222" stroke-width="3" opacity=".6"/><path d="M80 134C88 160 102 196 116 220" opacity=".4"/></g>
  <path d="M92 86C80 82 74 92 77 103C79 112 84 122 90 119C94 116 91 111 95 106C99 100 100 90 92 86ZM89 92C84 92 82 98 84 104" fill="#b98a6e" stroke="#6f4a3a" stroke-width="2"/>
  <g fill="none" stroke-linecap="round"><path d="${TREE}${VERT}${SUB}" stroke="#7c2a30" stroke-width="3.5" opacity=".55"/><path class="lon" stroke="#ff4a36" stroke-width="4.5"/></g><g class="lpr"></g></g></svg>`;
  const g = pic.querySelector('svg > g'), on = pic.querySelector('.lon'), pr = pic.querySelector('.lpr');
  /* at: 0 to 1 along a flat probe, 0 at the head end or the left of the ultrasound picture */
  box.show = (spot, side, at = .5, say) => {
    const p = SPOTS[spot]; g.setAttribute('transform', side === 'L' ? 'translate(200 0) scale(-1 1)' : ''); on.setAttribute('d', p.on || ''); txt.textContent = say || p.t(side === 'R' ? 'Right' : 'Left'); const cord = 'fill="none" stroke="#dfe9ea" stroke-width="3" stroke-linecap="round"', shell = 'fill="#eef5f5" stroke="#0a0f11" stroke-width="2"';
    pr.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.s === 'end' ? 0 : p.a})`);
    pr.innerHTML = p.s === 'flat' ? `<rect x="-22" y="-7" width="44" height="14" rx="6" ${shell} fill-opacity=".6"/><circle cx="${-19 + 38 * at}" cy="0" r="4.5" fill="#ffe27a" stroke="#0a0f11" stroke-width="1.5"/>`
      : p.s === 'end' ? `${p.a == null ? '' : `<g transform="rotate(${p.a})"><path d="M11 0H25M20 -5L26 0L20 5" fill="none" stroke="#0a0f11" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 0H25M20 -5L26 0L20 5" fill="none" stroke="#ffe27a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`}<circle r="10" ${shell}/><circle r="4" fill="#8fa5a9"/>`
        : `<path d="M0 0L${p.len} -9V9Z" fill="#ffe27a" opacity=".5"/><path d="M-26 0C-36 0 -40 4 -46 12" ${cord}/><path d="M0 -7H-10L-14 -5H-27V5H-14L-10 7H0Z" ${shell} stroke-linejoin="round"/>`;
  };
  return box;
}
