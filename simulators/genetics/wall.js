/* Cross-section of a small artery, drawn as SVG in H&E colors. s = severity 0..1 (for 'av', the stage number). Schematic. */
const Wall = (() => {
  const P = (r, a) => [r * Math.cos(a), r * Math.sin(a)], f = n => n.toFixed(1);
  const ring = (r, amp = 0, n = 0, ph = 0) => { let d = ''; for (let i = 0; i <= 120; i++) { const a = i / 120 * 2 * Math.PI, q = r + amp * Math.sin(n * a + ph), [x, y] = P(q, a); d += (i ? 'L' : 'M') + f(x) + ' ' + f(y); } return d + 'Z'; };
  const blob = (r, w, seed) => { const R = Scan.rng(seed), o = [1, 2, 3].map(k => [R() * 6.3, w / k * R()]); let d = ''; for (let i = 0; i <= 90; i++) { const a = i / 90 * 2 * Math.PI, q = r + o.reduce((s, [p, m], k) => s + m * Math.sin((k + 2) * a + p), 0), [x, y] = P(q, a); d += (i ? 'L' : 'M') + f(x) + ' ' + f(y); } return d + 'Z'; };
  const nuc = (r, a, l, w, c) => { const [x, y] = P(r, a); return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${l}" ry="${w}" transform="rotate(${f(a * 57.3 + 90)} ${f(x)} ${f(y)})" fill="${c}"/>`; };
  const C = { adv: '#f6c9d5', med: '#e5819b', int: '#f9dbe3', iel: '#7b1238', smc: '#c74f72', nuc: '#40206b', blood: '#fff6f3', rbc: '#d3353f', gom: '#1f1233', amy: '#f07f8f', gb3: '#8fa5dc', bm: '#5b2a86' };
  const rbcs = (R, n, seed) => { const r = Scan.rng(seed); let h = ''; for (let i = 0; i < n; i++) { const [x, y] = P(Math.sqrt(r()) * Math.max(0, R - 7), r() * 6.3); h += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="6" ry="4.6" fill="${C.rbc}" opacity=".85" transform="rotate(${r() * 180 | 0} ${f(x)} ${f(y)})"/>`; } return h; };

  function artery(t, s) {
    let out = 98, med = 82, iel = 54, lum = 50, keep = 1, wav = 1.6, n = 26, extra = '', rot = Scan.rng(9);
    if (t === 'gom') { keep = 1 - .72 * s; lum -= 9 * s; iel -= 5 * s; out += 6 * s; }
    if (t === 'intima') { keep = 1 - .8 * s; lum -= 27 * s; }
    if (t === 'fibro') { lum -= 41 * s; wav = 1.6 + 3.2 * s; med -= 11 * s; out -= 9 * s; iel -= 2 * s; }
    if (t === 'smc') { lum -= 34 * s; med += 6 * s; out += 5 * s; }
    if (t === 'gb3') lum -= 13 * s;
    if (t === 'lamina') { lum -= 25 * s; keep = 1 - .4 * s; }
    if (t === 'amyloid') { keep = 1 - .95 * s; lum += 3 * s; }
    if (t === 'bm') keep = 1 - .45 * s;
    let h = `<path d="${blob(out, 5, 3)}" fill="${C.adv}"/><path d="${ring(med)}" fill="${C.med}"/>`;
    const N = 30;
    for (let row = 0; row < 2; row++) for (let i = 0; i < N; i++) {
      const a = (i + row * .5) / N * 2 * Math.PI, r0 = iel + (med - iel) * (row ? .72 : .32), alive = rot() < keep;
      if (alive) { h += nuc(r0, a, 9.5, (med - iel) * .19, C.smc) + nuc(r0, a, 4.2, 1.7, C.nuc); if (t === 'gb3') for (let k = 0; k < 3 * s; k++) { const [x, y] = P(r0 + (rot() - .5) * 8, a + (rot() - .5) * .13); h += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.6 + 1.6 * s)}" fill="${C.gb3}"/>`; } }
      else h += nuc(r0, a, 8, (med - iel) * .15, t === 'amyloid' ? C.amy : '#f1b7c6');
    }
    if (t === 'smc') for (let i = 0; i < 90 * s; i++) { const a = rot() * 6.3, r0 = lum + 5 + rot() * Math.max(1, iel - lum - 6); extra += nuc(r0, a + rot(), 6, 2.4, C.smc) + nuc(r0, a + rot(), 2.8, 1.2, C.nuc); }
    if (t === 'fibro') for (let i = 0; i < 60 * s; i++) { const a = rot() * 6.3; extra += nuc(lum + 4 + rot() * Math.max(1, iel - lum - 7), a, 5, 1.3, '#a06a9f'); }
    h += `<path d="${ring(iel, wav, n)}" fill="${C.int}"/>`;
    if (t === 'amyloid') { h += `<path d="${ring((med + iel) / 2)}" fill="none" stroke="#ea5a6f" stroke-width="${f((med - iel) * .95 * s)}" opacity=".6"/>`; if (s > .6) h += `<path d="${ring(iel + 13)}" fill="none" stroke="#fff4f2" stroke-width="4" stroke-dasharray="70 26 110 20" opacity=".95"/>`; }
    h += extra;
    if (t === 'intima') { for (let k = 1; k <= 3 * s; k++) h += `<path d="${ring(iel - k * 5, 1.2, 19 + k, k)}" fill="none" stroke="${C.iel}" stroke-width="1.5" stroke-dasharray="${20 + k * 7} ${5 * k}"/>`; }
    h += `<path d="${ring(iel, wav, n)}" fill="none" stroke="${C.iel}" stroke-width="2.4" ${t === 'bm' ? `stroke-dasharray="${f(60 - 48 * s)} ${f(8 * s)}"` : ''}/>`;
    if (t === 'gom') for (let i = 0; i < 70 * s; i++) { const [x, y] = P(iel + 3 + rot() * (med - iel - 2), rot() * 6.3); h += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.5 + rot() * 2)}" fill="${C.gom}"/>`; }
    if (t === 'lamina') for (let k = 0; k < 6 * s; k++) h += `<path d="${ring(lum + 4 + k * 4, .7, 12, k)}" fill="none" stroke="${C.bm}" stroke-width="1.5" opacity=".85"/>`;
    if (t === 'bm' && s) for (let i = 0; i < 9 * s; i++) { const a = rot() * 6.3, l = 30 + rot() * 26; for (let k = 0; k < 7; k++) { const [x, y] = P(iel + k / 7 * l, a + (rot() - .5) * .22); h += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="4.6" ry="3.6" fill="${C.rbc}"/>`; } }
    lum = Math.max(lum, 5);
    h += `<path d="${ring(lum)}" fill="${C.blood}" stroke="#b8456b" stroke-width="1.6"/>`;
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; if (lum > 12) h += nuc(lum + .6, a, Math.min(4.6, lum / 7), 1.6, C.nuc); if (t === 'gb3' && s) { const [x, y] = P(lum - 2, a + .15); h += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(4.4 * s)}" fill="${C.gb3}"/>`; } }
    return { svg: h + rbcs(lum, Math.round(lum * lum / 105), 5) };
  }
  function cavern(s) {
    const r = Scan.rng(12), pts = [[-46, -40, 38], [26, -52, 33], [62, 4, 30], [-8, 6, 34], [-64, 26, 28], [30, 56, 34], [-28, 66, 27]], n = Math.max(1, Math.round(1 + s * 6));
    let h = `<circle r="106" fill="${C.adv}"/><circle r="${f(70 + 32 * s)}" fill="#c78a4a" opacity=".45"/>`;
    for (const [x, y, q] of pts.slice(0, n).concat(n < 7 ? [] : [])) {
      h += `<g transform="translate(${n === 1 ? 0 : x} ${n === 1 ? 0 : y})"><path d="${blob(q, 4, q)}" fill="#9d1d2d" stroke="${C.nuc}" stroke-width="1.4"/>`;
      for (let i = 0; i < 7; i++) h += nuc(q, i * .9 + q, 3.6, 1.3, C.nuc);
      if (r() > .45) h += `<path d="${blob(q * .55, 4, q + 3)}" fill="#5e0d1c"/><path d="${blob(q * .3, 2, q + 5)}" fill="#e9a9a0"/>`;
      h += '</g>';
    }
    return { svg: h };
  }
  // artery on the left, vein on the right. k: 0 normal, 1 capillary malformation, 2 nidus, 3 direct fistula
  function shunt(k) {
    const big = k > 1, aw = big ? 38 : 30, vw = [22, 22, 42, 50][k], stroke = (d, w, edge, col) => `<path d="${d}" fill="none" stroke="${edge}" stroke-width="${w + 5}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    let h = `<clipPath id="disc${k}"><circle r="106"/></clipPath><circle r="106" fill="${C.adv}"/><g clip-path="url(#disc${k})">` + stroke('M-110 -8 Q-66 -14 -44 0', aw - 12, '#7b1238', C.rbc) + stroke('M110 10 Q68 16 44 0', vw - 5, '#5a3a8c', big ? '#c93a55' : '#8a6cc0');
    if (k < 2) for (let i = -4; i <= 4; i++) h += `<path d="M-42 0 C-20 ${i * 18} 20 ${i * 18} 42 0" fill="none" stroke="#b0477a" stroke-width="3.2"/>`;
    if (k === 1) { const r = Scan.rng(4); for (let i = 0; i < 9; i++) { const x = -20 + r() * 40, y = -4 + r() * 36; h += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(6 + r() * 4)}" ry="${f(5 + r() * 3)}" fill="#c9527f" stroke="#7b1238" stroke-width="1.6" transform="rotate(${r() * 180 | 0} ${f(x)} ${f(y)})"/>`; } }
    if (k === 2) { const r = Scan.rng(21); for (let i = 0; i < 9; i++) { const p = () => `${f(-34 + r() * 68)} ${f(-40 + r() * 80)}`; h += stroke(`M-44 0 C${p()} ${p()} ${p()} S${p()} 44 0`, 5 + r() * 4, '#7b1238', i % 3 ? '#d3353f' : '#b04a7e'); } }
    if (k === 3) h += stroke('M-46 0 C-24 -26 16 34 46 2', 26, '#7b1238', C.rbc);
    h += `</g><g font-family="Figtree,sans-serif" font-size="14" font-weight="700" fill="#26143a" text-anchor="middle"><text x="-66" y="-36">Artery</text><text x="68" y="54">Vein</text><text y="-66">${['Capillaries', 'Widened capillaries', 'Nidus', 'Direct opening'][k]}</text></g>`;
    return { svg: h };
  }
  const draw = (t, s) => t === 'cavern' ? cavern(s) : t === 'av' ? shunt(s) : artery(t, s);
  return { draw };
})();
