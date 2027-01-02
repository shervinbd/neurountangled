import { render, flat } from './render.js?v=20261227src';
/* Animated drawings that run in step with the real clips. Every drawing uses the view of its clip: x and y are percent of the picture, traced by eye over the frames.
   A track such as '0:0 6:1' gives a value at clip frames (here: closed at frame 0, open at frame 6) and is read off the frames too. */
const C = { bg: '#54303a', film: '#36424c', wall: '#d9938a', left: '#a62f3d', right: '#3d63a8', leaf: '#ffe6ca', metal: '#cfd8de', find: '#ffbf47', edge: '#fff0c4', dark: '#2a1519', pale: '#e8edf6', white: '#fff', dusk: '#b98d8d', la: '#a62f3e', ra: '#3d63a9', ao: '#a62f3f' };
const P = s => s.split(' ').map(p => p.split(',').map(Number)), cache = {}, pts = p => typeof p === 'string' ? cache[p] ||= P(p) : p;
export const mix = (a, b, t) => { a = pts(a); b = pts(b); return a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]); };
/* '0:1 5:0' or '0:46,27 9:50,30' at frame f */
export function track(s, f) {
  const k = cache['t' + s] ||= s.split(' ').map(x => { const [a, b] = x.split(':'); return [+a, b.split(',').map(Number)]; }); let i = k.findIndex(x => x[0] > f); if (i < 0) i = k.length; if (!i) i = 1;
  const a = k[i - 1], b = k[i] || a, t = b === a ? 0 : (f - a[0]) / (b[0] - a[0]), v = a[1].map((x, j) => x + (b[1][j] - x) * Math.max(0, t)); return v.length > 1 ? v : v[0];
}
/* the same track, and how much blood has run through since frame 0 */
export function open(s, f) { const a = cache['r' + s] ||= (() => { const n = +s.split(' ').at(-1).split(':')[0], A = [0]; for (let i = 0; i < n * 4; i++) A.push(A[i] + track(s, (i + .5) / 4) / 4); return A; })(), i = Math.max(0, Math.min(a.length - 1, f * 4)), j = i | 0; return [track(s, f), a[j] + ((a[j + 1] ?? a[j]) - a[j]) * (i - j)]; }
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
/* The pen draws each shape as a material on hidden canvases: chambers, solid things, and small things that float on top. render.js lights them. */
const sheets = {}, sheet = (n, w, h) => { const c = sheets[n] ||= document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; return g; };
const INK = { [C.left]: ['in', '#ffff00'], [C.right]: ['in', '#ff0000'], [C.la]: ['in', '#ffff80'], [C.ra]: ['in', '#ff0080'], [C.ao]: ['in', '#ffffff'], [C.pale]: ['in', '#ffff00'], [C.dark]: ['in', '#ffff00'], [C.wall]: ['cut'], [C.leaf]: ['on', '#ff0000'], [C.find]: ['on', '#00ff00'], [C.edge]: ['on', '#00ff00'], [C.dusk]: ['on', '#00ff00'], [C.metal]: ['on', '#0000ff'] };
function pen(g, W, H, k) {
  const w = Math.round(W * k), h = Math.round(H * k), A = sheet('cavity', w, h), B = sheet('solid', w, h), T = sheet('top', w, h), all = [A, B, T], look = { t: 0 }, late = [], glow = []; for (const x of all) x.setTransform(k, 0, 0, k, 0, 0);
  const free = []; let ox = 0, oy = 0, sx = W / 100, sy = H / 100, alpha = 1, fan = null, body = null; const X = x => ox + x * sx, Y = y => oy + y * sy, u = v => v * Math.min(W, H * 1.4) / 100;
  const curve = (g, p, shut) => {
    p = pts(p); const n = p.length, q = i => shut ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; g.beginPath(); g.moveTo(X(p[0][0]), Y(p[0][1]));
    for (let i = 0; i < (shut ? n : n - 1); i++) { const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; g.bezierCurveTo(X(b[0] + (c[0] - a[0]) / 6), Y(b[1] + (c[1] - a[1]) / 6), X(c[0] - (e[0] - b[0]) / 6), Y(c[1] - (e[1] - b[1]) / 6), X(c[0]), Y(c[1])); }
  };
  /* put a shape down as a material. lw: the width of a line, or nothing to fill */
  const lay = (color, shape, lw, level = 1) => { const [kind, code] = INK[color] || []; if (!kind) return; const g = kind === 'on' ? B : A; g.save(); g.globalAlpha = kind === 'on' && code === '#00ff00' ? level : alpha * level; if (code === '#00ff00' && alpha < 1) look.seen = alpha; g.fillStyle = g.strokeStyle = code || '#000'; g.globalCompositeOperation = kind === 'cut' ? 'destination-out' : 'source-over'; shape(g); if (lw) { g.lineWidth = u(lw); g.stroke(); } else g.fill(); g.restore(); };
  /* red cells: small, soft, lit from the upper left */
  const cell = (g, x, y, r, left, a, turn) => { g.globalAlpha = a; g.fillStyle = left ? '#8f1b1c' : '#4b3f86'; g.beginPath(); g.ellipse(x, y, r, r * (.55 + .4 * Math.abs(Math.sin(turn))), turn, 0, 7); g.fill(); g.globalAlpha = a * .75; g.fillStyle = left ? '#e07a68' : '#9d94d6'; g.beginPath(); g.arc(x - r * .28, y - r * .3, r * .36, 0, 7); g.fill(); };
  const drift = (p, left) => { p = pts(p); const xs = p.map(q => X(q[0])), ys = p.map(q => Y(q[1])), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, n = Math.min(70, Math.round(w * h / 420)), z = Math.max(1.2, u(.62)); T.save(); for (let i = 0; i < n; i++) { const a = rnd(i + .11) * 7 + look.t * .05 * (.4 + rnd(i + .3)) * (i % 2 ? 1 : -1), s = .5 + rnd(i + .77); cell(T, x0 + w * (.5 + Math.cos(a) * .46 * rnd(i + .5)) + Math.sin(look.t * .11 + i) * z, y0 + h * (.5 + Math.sin(a) * .46 * rnd(i + .7)) + Math.cos(look.t * .09 + i * 2) * z, z * s, left, .28 + .4 * rnd(i + .9), a * 2 + i); } T.restore(); };
  const bead = (x, y, r) => { T.globalAlpha = 1; const e = T.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); e.addColorStop(0, '#fff'); e.addColorStop(.45, '#e6eefa'); e.addColorStop(.85, '#a9bbd6d9'); e.addColorStop(1, '#dce8f800'); T.fillStyle = e; T.beginPath(); T.arc(x, y, r, 0, 7); T.fill(); };
  const chamber = c => [C.left, C.right, C.la, C.ra, C.ao].includes(c), red = c => c !== C.right && c !== C.ra;
  const d = {
    look, time(f) { look.t = f; },
    sub(x, y, w, h) { for (const g of all) { g.save(); g.beginPath(); g.rect(x * W / 100, y * H / 100, w * W / 100, h * H / 100); g.clip(); } ox = x * W / 100; oy = y * H / 100; sx = w * W / 1e4; sy = h * H / 1e4; }, all() { for (const g of all) g.restore(); ox = oy = 0; sx = W / 100; sy = H / 100; },
    fade(a) { alpha = a; }, bg(c) { if (c === C.film) look.film = 1; else if (INK[c]) lay(c, g => { g.beginPath(); g.rect(0, 0, W, H); }); if (chamber(c)) drift('0,0 100,0 100,100 0,100', red(c)); },
    blob(p, fill, edge = C.wall, lw = 1.6) { if (fill === C.pale) look.milk = 1; lay(fill, g => curve(g, p, true)); if (edge !== C.wall && edge !== C.edge) lay(edge, g => curve(g, p, true), lw); if (chamber(fill)) drift(p, red(fill)); if (fill === C.find) d.where(p); },
    where(p) { p = pts(p); look.at = [p.reduce((s, q) => s + X(q[0]), 0) / p.length / W * 100, p.reduce((s, q) => s + Y(q[1]), 0) / p.length / W * 100]; },
    line(p, c, lw = 1.4) { if (c === C.leaf) return d.leaf(p, lw); lay(c, g => curve(g, p), lw); },
    /* a leaflet or the septum on its cut edge: a pale band, with a little of its surface seen behind it */
    leaf(p, lw = 1.4, back = 1) { p = pts(p); if (back) lay(C.leaf, g => { g.beginPath(); const n = p.length, z = q => [X(q[0]) - u(1.1) * back, Y(q[1]) - u(2.3) * back]; p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); for (let i = n - 1; i >= 0; i--) g.lineTo(...z(p[i])); g.closePath(); }, 0, .46); lay(C.leaf, g => curve(g, p), lw * 1.05); },
    /* the surface of a leaflet or disc that faces us */
    face(p, c, level) { lay(c, g => { g.beginPath(); pts(p).forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); g.closePath(); }, 0, level); },
    /* a disc seen from its side, with a dark gap around it so that it stands out from the ring */
    gap(p, lw) { B.save(); B.globalCompositeOperation = 'destination-out'; curve(B, p); B.lineWidth = u(lw); B.stroke(); B.restore(); }, face2(p, lw) { lay(C.metal, g => curve(g, p), lw, .74); },
    hole(p) { B.save(); B.globalCompositeOperation = 'destination-out'; curve(B, p, true); B.fill(); B.restore(); },
    oval(x, y, rx, ry, fill, edge, lw = 1, rot = 0) { const s = g => { g.beginPath(); g.ellipse(X(x), Y(y), Math.abs(rx * sx), Math.abs(ry * sy), rot, 0, 7); }; if (fill === C.white) return bead(X(x), Y(y), Math.max(1.5, Math.abs(rx * sx) * 1.1)); lay(fill, s); if (edge && edge !== C.wall && edge !== C.edge) lay(edge, s, lw); if (chamber(fill)) drift([[x - rx, y - ry], [x + rx, y + ry]], red(fill)); if (fill === C.find || fill === C.dusk) d.where([[x, y]]); },
    /* rough lump: an outline that is never a perfect circle */
    lump(x, y, rx, ry, rot = 0, seed = 1, c = C.find) { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, k = .97 + .05 * Math.sin(2 * a + seed * 1.7) + .045 * Math.sin(3 * a + seed * 2.9) + .025 * Math.sin(7 * a + seed), q = Math.cos(a) * k, v = Math.sin(a) * k; p.push([x + (q * rx * sx * Math.cos(rot) - v * ry * sy * Math.sin(rot)) / sx, y + (q * rx * sx * Math.sin(rot) + v * ry * sy * Math.cos(rot)) / sy]); } lay(c, g => curve(g, p, true)); d.where([[x, y]]); },
    pit(x, y, rx, ry) { B.save(); B.globalAlpha = .62; B.fillStyle = '#000'; B.beginPath(); B.ellipse(X(x), Y(y), rx * sx, ry * sy, 0, 0, 7); B.globalCompositeOperation = 'source-atop'; B.fill(); B.restore(); },
    inside(p, f) { for (const g of all) { g.save(); curve(g, p, true); g.clip(); } f(); for (const g of all) g.restore(); },
    poly(p, fill, edge, lw = 1) { const s = g => { g.beginPath(); pts(p).forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); }; lay(fill, s); if (edge && edge !== C.edge) lay(edge, s, lw); if (chamber(fill)) drift(p, red(fill)); if (fill === C.find) d.where(p); },
    /* the fan that the probe sees */
    fan(ax, ay, lx, ly, rx, ry, b) { fan = [ax, ay, lx, ly, rx, ry, b]; },
    /* a part that lies outside the fan, listed against the clock */
    beyond(p) { free.push(pts(p)); },
    /* the outline of a whole heart, with fat on its surface */
    heart(p) { const g = body ||= sheet('body', w, h); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#f00'; curve(g, p, true); g.fill(); },
    /* blood that runs along a path. run: how far it has come. Cells crowd toward the middle of the stream. */
    flow(p, wide, run, n = 60, c = C.left, a = 1) { p = pts(p); const L = p.length - 1, z = Math.max(1.3, u(.72)); T.save(); for (let i = 0; i < n; i++) { const t = ((rnd(i + .21) + run * (.8 + .4 * rnd(i + .31))) % 1 + 1) % 1, q = Math.min(.9999, t) * L, j = q | 0, f = q - j, e = m => p[Math.max(0, Math.min(L, m))], at = m => .5 * (2 * e(j)[m] + (e(j + 1)[m] - e(j - 1)[m]) * f + (2 * e(j - 1)[m] - 5 * e(j)[m] + 4 * e(j + 1)[m] - e(j + 2)[m]) * f * f + (3 * e(j)[m] - e(j - 1)[m] - 3 * e(j + 1)[m] + e(j + 2)[m]) * f ** 3), s = (rnd(i + .41) + rnd(i + .51) - 1) * wide * (.55 + .75 * Math.abs(t - .5)); cell(T, X(at(0) + s), Y(at(1) + (rnd(i + .61) - .5) * wide * .5), z * (.7 + .8 * rnd(i + .71)), c === C.left, a * Math.min(1, t * 8, (1 - t) * 8) * .9, i + t * 9); } T.restore(); },
    /* bubbles or slow blood: n dots that wander inside a shape */
    dots(p, n, f, r = .7, c = C.white) { p = pts(p); const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; d.inside(p, () => { for (let i = 0; i < n; i++) { const a = rnd(i) * 7 + f * .16 * (rnd(i + .3) - .5) * 4, z = r * (.45 + rnd(i + .9) * .85); bead(X(x0 + rnd(i + .5) * w + Math.cos(a) * 3), Y(y0 + rnd(i + .7) * h + Math.sin(a) * 3), Math.max(1.1, u(z))); } }); },
    /* soft light or shade laid over the finished picture */
    veil(p, c, lw, blurred = 0, how = 'source-over') { glow.push(g => { g.globalCompositeOperation = how; g.shadowColor = c; g.shadowBlur = u(blurred) * k; g.fillStyle = g.strokeStyle = c; curve(g, p, !lw); if (lw) { g.lineWidth = u(lw); g.stroke(); } else g.fill(); }, alpha); },
    wave(p, x, y, r, c) { const full = alpha; glow.push(g => { curve(g, p, true); g.clip(); g.globalCompositeOperation = 'lighter'; g.shadowColor = c; g.shadowBlur = 0; g.strokeStyle = c; for (const [z, a] of [[9, .07], [5.5, .11], [2.6, .17], [1, .3]]) { g.globalAlpha = a * full; g.lineWidth = u(z); g.beginPath(); g.ellipse(X(x), Y(y), Math.max(0, r * .75 * sx), Math.max(0, r * sy), 0, 0, 7); g.stroke(); } }, alpha); },
    spot(x, y, r, c, how = 'lighter') { glow.push(g => { const e = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), u(r)); e.addColorStop(0, c); e.addColorStop(1, c.slice(0, 7) + '00'); g.globalCompositeOperation = how; g.fillStyle = e; g.beginPath(); g.arc(X(x), Y(y), u(r), 0, 7); g.fill(); }, alpha); },
    /* labels go on top. x, y: the text. tx, ty: what it points to. */
    say(t, x, y, tx, ty, hot) { late.push([t, X(x), Y(y), tx == null ? null : X(tx), ty == null ? null : Y(ty), hot]); },
    end() {
      /* cells stay inside the chambers and behind anything solid */
      T.setTransform(1, 0, 0, 1, 0, 0); T.globalAlpha = 1; T.globalCompositeOperation = 'destination-in'; T.drawImage(A.canvas, 0, 0); T.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) T.drawImage(B.canvas, 0, 0);
      const o = [A.canvas, B.canvas, body?.canvas, look], pic = render(...o) || flat(...o); g.fillStyle = '#0b0607'; g.fillRect(0, 0, W, H); g.save();
      if (fan) { const [ax, ay, lx, ly, rx, ry, b] = fan; g.beginPath(); g.moveTo(X(ax), Y(ay - 3)); g.lineTo(X(lx - 2), Y(ly)); g.quadraticCurveTo(X((lx + rx) / 2), Y(2 * b - (ly + ry) / 2), X(rx + 2), Y(ry)); g.closePath(); for (const p of free) { p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); g.closePath(); } g.clip(); }
      g.drawImage(pic, 0, 0, W, H); if (!look.film) g.drawImage(T.canvas, 0, 0, W, H); for (let i = 0; i < glow.length; i += 2) { g.save(); g.globalAlpha = glow[i + 1]; g.lineCap = g.lineJoin = 'round'; glow[i](g); g.restore(); }
      if (!body) { const e = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .56); e.addColorStop(0, '#0000'); e.addColorStop(1, '#0009'); g.fillStyle = e; g.fillRect(0, 0, W, H); } g.restore();
      const px = Math.max(12.5, Math.min(16, W / 32)); g.font = `600 ${px}px "Figtree",sans-serif`; g.textBaseline = 'middle'; g.globalAlpha = 1;
      for (const [t, x, y, tx, ty, hot] of late) {
        const w = g.measureText(t).width, l = Math.max(5, Math.min(W - w - 5, x - w / 2)), c = hot ? C.find : '#fff';
        if (tx != null) { const sxx = Math.max(l, Math.min(l + w, tx)), syy = y + Math.sign(ty - y) * px * .7; g.lineWidth = 3.5; g.strokeStyle = '#1c0e12cc'; g.beginPath(); g.moveTo(sxx, syy); g.lineTo(tx, ty); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = c; g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(tx, ty, 2.5, 0, 7); g.fill(); }
        g.fillStyle = '#1c0e12d9'; g.beginPath(); g.roundRect(l - 5, y - px * .72, w + 10, px * 1.44, 5); g.fill(); g.fillStyle = c; g.fillText(t, l, y + 1);
      }
    },
  };
  return d;
}
/* shapes used by several drawings */
const mass = (d, p, kind) => { if (kind) d.look.growth = kind; d.blob(p, C.find); };
/* a valve with three leaflets seen end-on. open: one value or one for each leaflet. */
function three(d, x, y, rx, ry, rot, open, { soft = [], fill = C.ao } = {}) {
  const at = (a, k = 1) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k], T = Math.PI * 2 / 3, o = i => Array.isArray(open) ? open[i] : open;
  const half = p => [(p[0] + x) / 2, (p[1] + y) / 2], leaf = i => { const a = rot + i * T, p = at(a, .94), q = at(a + T, .94); return mix([p, half(p), [x, y], half(q), q], [p, at(a + T * .25, .87), at(a + T / 2, .84), at(a + T * .75, .87), q], o(i)); };
  const round = k => Array.from({ length: 24 }, (_, i) => at(i * Math.PI / 12, k)), wide = Math.min(1, [0, 1, 2].reduce((s, i) => s + o(i), 0) / 2); d.oval(x, y, rx, ry, fill, C.wall, 2.2); for (const i of [0, 1, 2]) for (const [k, v] of [[1, .4], [.82, .3], [.6, .3], [.36, .3]]) { const a = rot + (i + .5) * T, m = at(a, .5); d.face([[x, y], ...Array.from({ length: 9 }, (_, j) => at(rot + (i + j / 8) * T, .99))].map(q => [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]), C.leaf, v); } const L = [0, 1, 2].map(leaf); d.hole(L.flatMap(l => l.slice(0, 4))); d.fade(.8 * wide); d.spot(x, y, Math.max(rx, ry) * .8, '#12040599', 'multiply'); d.fade(1);
  L.forEach((l, i) => { if (soft[i]) { const a = rot + i * T, out = [0, .2, .4, .6, .8, 1].map(k => at(a + T * k, .93)), inn = l.slice().reverse().map((p, k) => k % 4 ? mix([[(at(a + T * (1 - k / 4), .93))[0], at(a + T * (1 - k / 4), .93)[1]]], [p], .72)[0] : p); d.poly([...out, ...inn], C.find, C.edge, 1); d.leaf(l, 1.5, 0); } else d.leaf(l, 1.4, 0); }); return L;
}
/* a fibroelastoma: many soft fronds on one stalk */
const fronds = (d, x, y, rx, ry, f) => { d.look.growth = 'frond'; d.lump(x, y, rx * .62, ry * .62, 0, 3); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, k = .8 + .3 * rnd(i + .3), w = Math.sin(f * 1.3 + i * 1.9) * .16; d.line([[x + Math.cos(a) * rx * .4, y + Math.sin(a) * ry * .4], [x + Math.cos(a + w * .5) * rx * .75, y + Math.sin(a + w * .5) * ry * .75], [x + Math.cos(a + w) * rx * k, y + Math.sin(a + w) * ry * k]], C.find, 1); } d.where([[x, y]]); };
/* a mechanical valve with two half-moon discs seen end-on */
function twoDisc(d, x, y, rx, ry, rot, a, b) {
  d.oval(x, y, rx, ry, C.dark, C.metal, 3); const c = Math.cos(rot), s = Math.sin(rot);
  for (const [k, o] of [[-1, a], [1, b]]) { const p = []; for (let i = 0; i <= 24; i++) { const t = Math.PI * i / 24, X = Math.cos(t) * .9, Y = k * (.05 + Math.sin(t) * .86 * (1 - o * .9)); p.push([x + (X * c - Y * s) * rx, y + (X * s + Y * c) * ry]); } d.face(p, C.metal, .62); d.poly(p, null, C.metal, .8); }
}
/* the start of the aorta along its length. The heart is on the left. */
function root(d, up, low) {
  const far = p => { p = pts(p); return [[p[0][0] - 12, p[0][1]], ...p, [p.at(-1)[0] + 14, p.at(-1)[1]]]; }; up = far(up); low = far(low); d.poly([...up, ...low.slice().reverse()], C.ao); d.line(up, C.wall, 3); d.line(low, C.wall, 3);
}
const wires = d => { for (const [x, y, w] of [[42, 22, 13], [44, 48, 13], [47, 68, 19], [50, 90, 17]]) d.oval(x, y, w, 6, null, C.metal, .8, -.08); };
const bar = (d, a, b, w = 2) => { d.gap([a, b], w * 1.35 + 1.1); d.face2([a, b], w * 1.35); };

/* name: [what to see, how to draw it at frame f] */
export const DRAW = {
  'la-thrombus': ['The clot drifts free in the left atrium. It leaves the slice for a moment and comes back.', (d, f) => {
    d.fan(48, 2, 1, 71, 98, 71, 100);
    const [o, run] = open('0:1 1:0 7:0 8:.7 9:1 10:1 11:0 17:0 18:.9 19:1 20:0 27:0 28:1 29:1 30:0 36:0 37:.5 38:1 39:0 46:0 47:1', f), [x, y] = track('0:46,27 3:47,28 7:48,29 9:50,30 10:51,31 11:52,27 12:51,24 13:50,22 14:50,18 15:53,14 18:48,20 19:46,27 23:47,29 28:50,31 29:51,31 30:52,27 31:51,24 32:51,22 33:51,19 34:53,14 37:48,20 38:46,27 43:47,29 47:49,30', f), a = track('0:1 13:1 14:.6 15:0 18:0 19:1 32:1 33:.7 34:0 37:0 38:1 47:1', f);
    d.blob('46,46 64,45 70,70 73,97 47,97', C.left); d.blob('36,22 37,34 41,40 50,42 60,41 67,31 66,18 57,11 48,8 41,12', C.la); d.flow('46,14 52,26 54,40 55,56 57,76 60,96', 9, run * .16, 60);
    for (const [h, e, q] of [['52,43', '44,42', '50.5,56'], ['56,43', '64,41', '57.5,56']]) d.line([...pts(h), ...mix(e, q, o)], C.metal, 1.5); for (const x of [42.5, 65]) d.oval(x, 42.5, 2, 3, C.metal);
    d.fade(Math.max(.18, a)); d.lump(x, y, 7, 9, .4, 3); d.fade(1); d.say('Left atrium', 82, 14, 56, 18); d.say('Clot', 22, 14, x - 4, y - 3, 1); d.say('Mechanical valve', 24, 56, 44, 43); d.say('Left ventricle', 84, 72, 64, 72);
  }],
  'la-thrombus-2': ['The clot sits at the top of the left atrium. Slow blood swirls around it like smoke.', (d, f) => {
    d.fan(48, 2, 1, 71, 98, 71, 96);
    const w = Math.sin(f * .55); d.blob('33,32 38,28 44,31 48,38 56,41 50,46 40,49 34,50 31,42', C.ra); d.blob('40,54 50,49 56,50 60,60 64,69 50,71 41,68 37,61', C.right); d.blob('58,49 64,40 72,42 79,53 83,66 75,72 67,70 62,59', C.left);
    const la = '39,15 46,7 58,13 68,28 61,34 53,38 47,35 44,28 38,22'; d.blob(la, C.la); d.inside(la, () => { d.fade(.5); for (let i = 0; i < 7; i++) { const a = f * .1 + i * 1.9; d.veil([[56 + Math.cos(a) * 4, 24 + Math.sin(a) * 5], [56 + Math.cos(a + .8) * 6, 24 + Math.sin(a + .8) * 7], [56 + Math.cos(a + 1.5) * 7, 24 + Math.sin(a + 1.5) * 9]], '#f3d8d277', .7, 2.5); } d.fade(1); });
    d.lump(44 + w * .5, 16 + w * .8, 5.4, 6.9, .3, 5); d.say('Clot', 20, 12, 41, 15, 1); d.say('Left atrium', 80, 14, 60, 22); d.say('Right atrium', 15, 34, 38, 38); d.say('Right ventricle', 28, 84, 48, 62); d.say('Left ventricle', 80, 84, 73, 60);
  }],
  'mech-ok-mitral': ['Both discs swing to parallel lines when the valve opens and fold to a shallow V when it shuts.', (d, f) => {
    const o = track('0:1 1:.4 2:0 5:.1 6:1 7:0 10:0 11:.7 12:1 13:0 16:0 17:1 18:.5 19:0 22:0 23:1 24:0 27:0 28:.7 29:1 30:0 33:0 34:1 35:.4 36:0 37:0', f); d.bg(C.film);
    d.oval(61, 57, 12, 26, null, C.metal, 4); d.oval(53, 57, 12, 26, null, C.metal, 4); for (const [a, b] of [['50,36 45,57', '49,50 73,41'], ['45,58 52,76', '49,63 73,65']]) { const l = mix(a, b, o); bar(d, l[0], l[1], 1.4); }
    d.say('Metal ring', 22, 24, 45, 40); d.say('Disc', 88, 34, ...mix('48,46', '72,42', o)[0]); d.say('Disc', 88, 80, ...mix('49,69', '72,65', o)[0]);
  }],
  'lv-thrombus': ['The clot fills the tip of the left ventricle. Its free end sways with each beat.', (d, f) => {
    d.fan(48, 2, 1, 75, 98, 75, 100);
    const [s] = [track('0:0 3:0 5:1 8:1 10:0 19:0 21:1 24:1 26:0 34:0 36:1 39:1 41:0 47:0', f)], w = Math.sin(f * .8) * 1.6, run = open('0:1 3:.6 5:0 8:0 10:1 19:.6 21:0 24:0 26:1 34:.6 36:0 39:0 41:1 47:.6', f)[1];
    d.blob('29,70 36,69 43,71 44,83 37,87 29,82', C.ra); d.blob('32,52 38,43 39,54 38,65 30,66 26,60', C.right); d.blob('47,72 53,71 58,72 60,86 48,88', C.la);
    const lv = mix('41,27 46,20 54,20 60,28 65,45 64,62 57,69 48,69 41,62 40,45', '42,27 46,20 54,20 59,28 62,45 61,61 56,68 49,68 43,61 42,45', s); d.blob(lv, C.left, C.wall, 2.6);
    d.line(mix('45,69 47,62 48,58', '45,69 49,68 52.5,67', s), C.leaf, 1.3); d.line(mix('60,69 58,62 57,58', '60,69 57,68 52.5,67', s), C.leaf, 1.3);
    d.flow('54,86 53,72 53,60 56,48 60,38', 7, run * .16, 46); mass(d, [[43, 24], [48, 20.5], [54, 22], [56, 28], [54 + w * .4, 37], [53 + w, 45], [49 + w * .8, 41], [44.5 + w * .3, 36], [42.5, 29]]);
    d.say('Clot', 80, 22, 55, 27, 1); d.say('Left ventricle', 84, 52, 60, 54); d.say('Left atrium', 80, 82, 56, 80); d.say('Right ventricle', 15, 48, 33, 58); d.say('Right atrium', 14, 90, 34, 78);
  }],
  'lv-contrast': ['Contrast makes the blood bright. The clot takes up none, so it stays as a dark gap.', (d, f) => {
    d.fan(50, 3, 8, 72, 99, 68, 98);
    const a = track('0:1 7:1 8:.25 10:.4 12:1 15:1 16:.5 17:1 25:1 26:.25 29:.4 30:1 44:.8 45:.2 47:.3', f), s = Math.sin(f * .75) * .8;
    const lv = [[38 + s, 29], [46, 25], [52 - s, 31], [54 - s, 45], [55 - s, 62], [51, 73], [40, 74], [35 + s, 60], [35 + s, 43]]; d.blob(lv, C.pale, C.wall, 2.6);  d.fade(a); d.blob('42,33 46,29.5 49,38 47.5,47 43,47 40,40', C.find); d.fade(1);
    d.say('Clot', 76, 28, 48, 38, 1); d.say('Bright blood', 78, 58, 51, 60); d.say('Heart muscle', 18, 44, 34.5, 47); d.say('Tip of the heart', 46, 12, 46, 23);
  }],
  'laa-clear': ['The appendage squeezes and refills. Its tip stays empty. The fold inside is normal muscle.', (d, f) => {
    d.fan(48, 8, 1, 72, 98, 72, 98);
    const o = track('0:0 3:.4 5:1 8:1 11:.6 14:0 16:0 18:.6 19:1 24:1 27:.6 29:0 30:0', f), p = mix('51,37 56,35 61,33 63,37 63,43 58,50 53,56 50.5,56 50.5,49 51,43', '46,32 53,32 60,31 63.5,36 63.5,46 57,54 53,57.5 50,57 49,49 45,41', o); d.blob(p, C.la, C.wall, 2.4);
    d.fade(o); d.line('55.5,33 56,40 55,47 54.5,54', C.wall, 1.7); d.fade(1); d.say('Appendage', 84, 28, 60, 40); d.say('Empty tip', 30, 70, 52, 55); if (o > .6) d.say('Muscle fold', 22, 22, 55, 38);
  }],
  'laa-thrombus': ['A soft clot fills part of the pocket and rocks with it.', (d, f) => {
    const [x, y] = track('0:63,59 4:62,60 9:62,65 14:61,66 19:63,59', f), s = Math.sin(f * .33) * 1.2; d.blob([[47 + s, 53], [58, 46], [73 - s, 50], [80 - s, 62], [73, 79 + s], [58, 82], [49 + s, 71]], C.la, C.wall, 2.6); mass(d, [[x - 7, y - 3], [x - 1, y - 11], [x + 6, y - 6], [x + 7, y + 5], [x, y + 11], [x - 6, y + 7]]);
    d.say('Appendage', 26, 36, 53, 56); d.say('Clot, 12 × 8 mm', 70, 20, x + 1, y - 5, 1);
  }],
  'bubble-pfo': ['Bubbles fill the right atrium. A jet then breaks through the gap in the septum into the left atrium.', (d, f) => {
    d.fan(48, 2, 0, 67, 100, 67, 93);
    const r = track('0:.04 10:.08 24:.18 26:.5 28:1 66:1', f), l = track('0:0 29:0 30:.3 32:1 66:.9', f), b = Math.sin(f * .7) * 1.5, la = '29,25 48,5 74,32 67,37 60,34 53,28 45,25 36,26', ra = [[25, 45], [30, 34], [37, 29 + b], [46, 28 + b], [54, 32 + b * .5], [59, 39], [63, 60], [61, 91], [31, 89], [22, 62]];
    d.blob(la, C.la); d.blob(ra, C.ra); d.dots(ra, 190 * r, f, .8); d.dots(la, 80 * l, f, .8); if (l > .1) { for (let i = 0; i < 9; i++) { const t = (f * .22 + i / 9) % 1; d.oval(57 + t * 5 + rnd(i) * t * 5, 36 - t * 17, .8, 1, C.white); } }
    d.line([[27, 36], [36, 27 + b], [46, 26.5 + b], [54.5, 31 + b * .5]], C.leaf, 1.7); d.line('60.5,36 66,38 74,35', C.leaf, 2.4); d.say('Left atrium', 74, 10, 52, 16); d.say('Right atrium', 15, 80, 34, 70); d.say('Gap: PFO', 86, 50, 58, 35, 1); d.say('Septum', 14, 22, 34, 28 + b);
  }],
  'bubble-lung': ['The septum stays shut. The bubbles reach the left atrium through a lung vein. The vein is outside this slice, so its place here is only schematic.', (d, f) => {
    d.fan(48, 2, 3, 67, 97, 67, 93);
    const r = track('0:0 7:0 8:.4 10:.7 14:1 82:1', f), l = track('0:0 20:0 22:.2 26:.55 34:1 82:1', f), b = Math.sin(f * .8) * 1.2, la = [[29, 28], [48, 5], [70, 30], [60, 35], [51, 39 + b], [40, 37 + b], [33, 33]], ra = [[20, 44], [28, 36], [38, 41 + b], [50, 43 + b], [51, 60], [48, 76], [31, 77], [23, 60]];
    d.blob('62,24 86,8 92,16 69,32', C.la); d.beyond('58,36 73,38 97,18 88,2 80,2 56,18'); d.blob(la, C.la); d.blob('63,25 69,21 71,28 66,30', C.la, null); d.blob(ra, C.ra); d.dots(ra, 170 * r, f, .8); d.dots(la, 110 * l, f, .8);
    if (l > .05) for (let i = 0; i < 10; i++) { const t = (f * .12 + i / 10) % 1; d.oval(88 - t * 30, 13 + t * 11 + rnd(i) * 5 - 2, .8, 1, C.white); }
    d.line([[28, 31], [37, 38 + b], [50, 41 + b], [60, 38], [70, 34]], C.leaf, 2); d.say('Left atrium', 20, 10, 46, 16); d.say('Right atrium', 13, 86, 34, 66); d.say('Lung vein', 88, 32, 80, 16, 1); d.say('Septum, closed', 80, 54, 52, 41 + b);
  }],
  'bubble-none': ['Bubbles fill the right atrium and stop at the septum. None cross.', (d, f) => {
    d.fan(50, 3, 2, 68, 96, 64, 92);
    const r = track('0:.06 4:.02 6:.1 8:.45 10:.8 14:1 63:1', f), b = Math.sin(f * .75) * 1.3, ra = [[12, 62], [22, 44], [40, 47 + b], [52, 52 + b], [63, 54 + b], [76, 51], [84, 48], [76, 60], [62, 72], [56, 89], [32, 91], [15, 81]];
    d.blob([[24, 31], [50, 7], [82, 36], [73, 46], [61, 49 + b], [47, 45 + b], [36, 40 + b]], C.la); d.blob(ra, C.ra); d.dots(ra, 210 * r, f, .8); d.line([[22, 38], [38, 43 + b], [50, 49 + b], [62, 51.5 + b], [75, 48.5], [84, 41]], C.leaf, 2.4);
    d.say('Left atrium: no bubbles', 60, 14, 54, 26); d.say('Septum', 88, 30, 74, 48); d.say('Right atrium', 16, 94, 34, 76);
  }],
  transit: ['One end of the clot is in each atrium. It slides back and forth through the PFO.', (d, f) => {
    d.fan(48, 3, 1, 71, 98, 71, 99);
    const w = track('0:.35 4:.2 8:0 11:.3 13:.8 14:1 16:1 18:.6 20:.05 22:0 24:.2', f), o = track('0:0 1:1 4:1 5:0 11:0 12:1 16:1 17:0 20:0 21:1 24:1', f), t = Math.sin(f * .8) * 1.5;
    d.blob('37,20 48,5 62,22 57,30 51,31 47,25', C.la); d.blob('16,51 26,35 36,25 43,27 44,42 45,57 41,68 32,71 22,65', C.ra); three(d, 57, 43, 9, 11.5, .5, o); d.line('28,30 36,23 43,23', C.leaf, 1.8); d.line('47.5,28 50,32', C.leaf, 1.8);
    const l = [[39 + t, 14], [43, 16], [45.5, 22], ...mix('45,27 43.5,33 43,40 36,46', '45.5,26 42,27 39,31 34,34', w)]; d.where([l[2]]); d.line(l, C.find, 4); d.say('Left atrium', 72, 10, 53, 16); d.say('Right atrium', 18, 82, 30, 60); d.say('Clot', 14, 14, 39 + t, 14.5, 1); d.say('PFO', 80, 26, 46, 25); d.say('Aortic valve', 82, 62, 62, 50);
  }],
  asa: ['The thin septum swings toward one atrium and then the other.', (d, f) => {
    d.fan(57, 0, 8, 74, 99, 66, 100);
    const m = track('0:32 2:32 3:22 4:20 9:20 11:22 12:25 13:29', f), s = [[43, 30], [49, (m + 29) / 2], [57, m], [65, (m + 30) / 2], [70, 33]]; d.blob([[41, 24], [48, 10], [58, 2], [69, 11], [75, 26], [70, 32], ...s.slice().reverse()], C.la, null); d.blob([...s, [72, 50], [70, 75], [65, 96], [48, 97], [37, 76], [31, 60], [35, 42]], C.ra); d.line(s, C.leaf, 1.8);
    d.look.growth = 'dusk'; d.lump(62, 60 - (m - 20) * .4, 10, 12.5, 0, 2, C.dusk); d.say('Left atrium', 82, 10, 60, 11); d.say('Right atrium', 18, 88, 42, 70); d.say('Septal aneurysm', 20, 14, 53, m + 1, 1); d.say('Catheter clot', 86, 66, 66, 60);
  }],
  'asa-2': ['The septum bulges up into the left atrium, then falls back.', (d, f) => {
    d.fan(50, 0, 4, 76, 95, 76, 100);
    const m = track('0:36 1:34 2:19 3:16 6:16 7:18 8:22 9:25 10:31 11:37 13:37', f), s = [[39, 28], [43, (m * 2 + 28) / 3], [50, m], [57, (m * 2 + 28) / 3], [61, 28]]; d.blob([[38, 20], [44, 8], [50, 3], [57, 8], [63, 20], ...s.slice().reverse()], C.la, null); d.blob([...s, [64, 45], [60, 70], [50, 80], [41, 73], [35, 54], [36, 38]], C.ra); d.line(s, C.leaf, 1.8);
    d.look.growth = 'dusk'; d.lump(55, 47, 6, 9, 0, 4, C.dusk); d.say('Left atrium', 80, 12, 54, 10); d.say('Right atrium', 18, 84, 43, 66); d.say('Septal aneurysm', 20, 14, 46, (m * 2 + 24) / 3, 1); d.say('Catheter clot', 84, 60, 58, 50);
  }],
  'veg-bio': ['The shaggy mass flips between the ventricle and the atrium, faster than the leaflets.', (d, f) => {
    const [o, run] = open('0:.7 1:.5 2:0 8:0 9:.5 10:1 13:1 14:0 20:0 21:.2 22:1 24:1 25:.6', f), t = Math.sin(f * 1.9) * 1.2; d.blob('24,48 34,36 46,33 56,38 58,54 54,66 42,69 31,66', C.left); d.blob('26,76 40,73 56,76 70,66 80,62 76,86 58,98 34,98', C.la); d.blob('31,62 54,62 54,79 31,79', C.left, null);
    d.line('29,56 30,78', C.metal, 2.4); d.line('57,58 55,80', C.metal, 2.4); d.line(mix('31,64 37,70 43,73', '31,64 34,56 35,47', o), C.leaf, 1.4); d.line(mix('55,68 50,71 44,73', '55,68 53,60 53,50', o), C.leaf, 1.4);
    const p = mix('38,85 41,79 47,74 53,71 55,77 49,80 45,82 42,86', '43,56 47,60 51,66 55,72 53,77 49,74 46,68 42,62', o).map(([x, y], i) => [x + (i < 2 || i > 5 ? t : 0), y]); for (const i of [0, 1, 6, 7]) d.line([p[i], [p[i][0] - 4 + t * (i % 2 ? 1 : -1), p[i][1] + (i % 2 ? -3 : 3)]], C.find, 1.3); mass(d, p, 'rough'); d.flow('66,88 58,80 48,70 44,58 42,46', 7, run * .2, 50);
    d.say('Left ventricle', 18, 28, 40, 42); d.say('Left atrium', 82, 92, 62, 86); d.say('Mass', 14, 90, p[7][0], p[7][1], 1); d.say('Valve frame', 84, 48, 57, 62);
  }],
  nbte: ['The mass rides on the atrial side of the posterior leaflet. The gap for blood is narrow when the valve opens.', (d, f) => {
    const [o, run] = open('0:1 1:0 5:0 6:.8 7:1 10:1 11:.2 12:0 15:0 16:.9 17:1 20:1 21:0 25:0 26:.6 27:1 32:1 33:0 35:0', f); d.blob('32,54 50,50 73,50 75,62 72,97 29,97 31,72', C.left); d.blob('22,8 60,4 97,6 99,25 86,38 74,45 52,47 34,40 27,26', C.la); d.blob('36,42 73,42 73,55 36,55', C.left, null);
    d.line(mix('76,46 66,48 57,48 49,47', '76,48 71,58 63,68 53,76', o), C.leaf, 2); d.line(mix('27,47 34,49 41,49 48,47', '27,47 34,50 42,51 50,51', o), C.leaf, 2); mass(d, mix('27,42 31,35 38,34 46,38 49,44 45,48 36,48 30,47', '27,42 31,36 38,36 46,41 53,48 48,51 38,49 30,47', o), 'pale'); d.flow('72,12 66,28 58,42 56,58 54,76 48,94', 9, run * .16, 80);
    d.say('Left atrium', 70, 14, 60, 26); d.say('Mass', 16, 22, 36, 39, 1); d.say('Posterior leaflet', 24, 66, 38, 49); d.say('Anterior leaflet', 80, 62, ...mix('64,48', '66,65', o)[0]); d.say('Left ventricle', 54, 92, 52, 84);
  }],
  'nbte-tte': ['The same mass seen from the tip of the heart. It moves with the valve.', (d, f) => {
    d.fan(50, 2, 4, 76, 97, 76, 98);
    const y = track('0:55 2:56 4:56 8:53 11:54 14:56 17:54 19:54 22:56 25:56 29:55', f), s = (y - 53) / 3; d.blob('29,64 40,62 42,76 35,81 27,74', C.ra); d.blob('31,46 39,36 40,56 33,60', C.right); d.blob([[46, 60], [53, 59], [60, 61], [63 + s, 72], [62, 83], [54, 88], [46, 83], [43.5 - s, 71]], C.la); d.blob([[44, 32], [47, 16], [53, 14], [59, 22], [63 - s, 38], [62, 52], [53, 56], [45, 54], [44 + s, 43]], C.left, C.wall, 2.4);
    d.line([[44, 57], [49, y + 1], [54, y + 1.5], [62, 57]], C.leaf, 1.6); d.look.growth = 'pale'; d.lump(52, y - .5, 4.4, 4.2, 0, 6); d.say('Left ventricle', 84, 26, 56, 32); d.say('Mass', 86, 50, 54, y - 1, 1); d.say('Left atrium', 84, 80, 58, 74); d.say('Right heart', 14, 52, 36, 50);
  }],
  'nbte-cancer': ['Small masses sit exactly where the two leaflets meet.', (d, f) => {
    const [o, run] = open('0:1 2:.85 3:.7 4:.3 5:0 12:0 13:.4 14:.9', f), a = mix('62,57 48,59 38,57 28,54', '62,55 48,56 38,60 28,66', o), b = mix('9,30 14,41 20,48 26,53', '9,30 11,42 13,51 14,58', o); d.blob('12,60 26,60 46,63 48,78 38,90 18,90', C.left, null); d.blob([[8, 28], [24, 14], [44, 7], [66, 14], [84, 34], [83, 50], ...a, ...b.slice().reverse().slice(0, 3)], C.la, null); d.line('62,57 74,55 84,50', C.wall, 3.4); d.line('9,30 24,14 42,6', C.wall, 3);
    d.blob('50,76 55,66 65,63 75,70 74,83 60,88 52,85', C.ao); d.line(a, C.leaf, 1.8); d.line(b, C.leaf, 1.8); const [x, y] = a[3]; d.look.growth = 'pale'; d.lump(x + 1.5, y - 2.5, 2.7, 3.1, 0, 2); d.lump(b[3][0] - 1, b[3][1] - 2.5, 2.5, 2.9, 0, 3); d.lump(b[2][0] + 1, b[2][1] - 1, 1.8, 2.1, 0, 4); d.flow('62,22 46,34 30,48 22,62 26,80', 9, run * .2, 60);
    d.say('Left atrium', 58, 24, 48, 34); d.say('Left ventricle', 28, 92); d.say('Masses, 3 to 7 mm', 28, 78, x + 1, y - 1, 1); d.say('Aorta', 86, 90, 68, 78);
  }],
  fibro: ['The mass hangs on a short stalk from the aortic side of the leaflet and swings into the flow.', (d, f) => {
    const [o, run] = open('0:0 1:.1 2:1 7:.8 8:.4 9:.1 10:0 13:0 14:.2 15:1 20:.8 21:.4 22:.1 23:0 26:.1 27:1 32:.8 33:.4 34:.1 35:0 38:0', f), w = Math.sin(f * 1.2) * 1.5; root(d, mix('10,46 22,42 34,29 48,24 68,13 96,6', '6,42 20,43 34,37 48,32 68,20 96,8', o), '4,76 22,75 38,76 56,77 74,76 97,72');
    d.line(mix('37,30 38,40 40,51', '30,40 38,40 47,38', o), C.leaf, 1.8); d.line(mix('38,75 38,64 40,52', '36,75 43,71 51,72', o), C.leaf, 1.8); const s = mix('38.5,40', '38,40', o)[0], m = [mix([[47]].map(x => [x[0], 46]), [[39, 53]], o)[0][0] + w, mix([[47, 46]], [[39, 53]], o)[0][1]]; d.line([s, m], C.find, 1.5); fronds(d, m[0], m[1], 4.4, 7, f); d.flow('-6,58 16,59 36,57 56,54 78,46 106,36', 13, run * .2, 110);
    d.say('Aorta', 86, 48); d.say('Left ventricle', 13, 60); d.say('Fibroelastoma', 60, 92, m[0] + 1, m[1] + 4, 1); d.say('Leaflet', 22, 14, ...mix('38,34', '34,39', o)[0]);
  }],
  'fibro-2': ['Left: the valve end-on. Right: the same moment from the side.', (d, f) => {
    const [o, run] = open('0:0 1:.1 2:1 10:.9 12:.7 13:.3 15:0 22:0', f), w = Math.sin(f * .9); three(d, 30, 52, 12, 23, -.5, o); const q = mix('32,53', '34,40', o)[0]; fronds(d, q[0] + w * .6, q[1], 3, 5.8, f);
    d.sub(50, 0, 50, 100); root(d, mix('8,48 24,40 40,30 60,26 80,14 98,8', '2,44 18,50 36,45 60,38 80,24 98,12', o), '6,68 26,68 50,72 74,70 98,76'); d.line(mix('40,31 41,43 43,50', '34,46 42,46 50,43', o), C.leaf, 1.5); d.line(mix('41,69 41,59 43,50', '40,69 47,66 55,68', o), C.leaf, 1.5); const m = mix('49,47', '42,56', o)[0]; d.line([mix('42,42', '40,46', o)[0], m], C.find, 1); d.flow('-6,56 20,57 44,56 70,48 106,40', 13, run * .2, 60); fronds(d, m[0] + w, m[1], 5.2, 5.9, f); d.say('From the side', 56, 91); d.say('Mass', 78, 53, m[0] + 3, m[1], 1); d.all(); d.veil('49,2 49,98', '#ffffff55', .5); d.say('End-on', 27, 91);
  }],
  lambl: ['Fine threads flicker where the leaflets meet. Everything else about the valve is normal.', (d, f) => {
    const [o, run] = open('0:0 1:.9 2:1 5:.9 6:.7 7:0 14:0 15:.8 16:1 19:.9 20:.6 21:0 28:0', f), w = k => Math.sin(f * 1.7 + k * 2) * 2; const L = three(d, 23, 40, 12, 28, .55, o); [0, 1].forEach(i => { const c = L[i][2]; d.line([c, [c[0] + 1.6, c[1] + 4 + w(i)], [c[0] + 2 + w(i) * .4, c[1] + 10]], C.find, .85); });
    d.sub(48, 0, 52, 100); root(d, '4,24 24,20 46,18 72,14 98,18', '4,58 26,58 40,58 60,64 98,58', o); d.line(mix('44,19 43,30 42,40', '42,19 52,22 62,20', o), C.leaf, 1.5); d.line(mix('41,58 41,49 42,40', '40,58 50,56 61,58', o), C.leaf, 1.5); const a = mix('42,40', '62,20', o)[0], b = mix('42,41', '61,58', o)[0]; [a, b].forEach((c, i) => d.line([c, [c[0] + 5, c[1] + w(i)], [c[0] + 11, c[1] - w(i) * 1.3 + (i ? 2 : -2)]], C.find, .85));
    d.look.growth = 'frond'; d.flow('-6,40 22,39 46,39 72,39 106,38', 13, run * .2, 60); d.say('Threads', 74, 40, a[0] + 9, a[1] - 1, 1); d.say('From the side', 56, 84); d.all(); d.veil('47,2 47,98', '#ffffff55', .5); d.say('End-on', 23, 84);
  }],
  'lambl-3d': ['The valve seen from the aorta. Fine threads line the closing edges.', (d, f) => {
    const o = track('0:0 1:.9 2:1 3:.8 4:.4 5:0 9:0 10:.5 11:1 12:.9 13:.6 14:.05 19:0', f); const L = three(d, 32, 53, 18, 23, .5, o); L.forEach((l, i) => [1, 2, 3].forEach(k => { const [x, y] = l[k], w = Math.sin(f * 1.6 + i + k) * 1.5; d.line([[x, y], [x + 1.6 + w * .5, y + 2.5 + w]], C.find, 1.2); }));
    d.look.growth = 'frond'; d.say('Threads', 72, 30, L[0][2][0] + 1.5, L[0][2][1] + 2, 1); d.say('Leaflet', 74, 60, ...mix([L[0][1]], [L[0][2]], .4)[0]); d.say('Aortic wall', 70, 86, 46, 68);
  }],
  arch: ['The plaque stands 8 mm into the arch. Its loose tip sways in the stream and could break off.', (d, f) => {
    const w = track('0:0 1:1 3:1 5:.4 10:.1 14:.4 20:.1 27:.4 33:0', f) * 3 + Math.sin(f * .45) * .6; d.look.outer = 1.5; d.bg(C.ao); d.blob('-5,47 12,44 28,46 42,47 54,51 72,51 105,49 105,110 -5,110', C.wall); d.fade(.6); d.veil('31,53 43,53 52,78 50,103 35,103 34,75', '#0d0506', 0, 3, 'multiply'); d.fade(1); d.flow('-8,20 20,14 50,20 80,28 108,24', 26, f / 34 * 1.2, 130);
    mass(d, [[28, 47], [32, 40], [33 + w * .3, 34], [32 + w * .8, 28], [36 + w, 23], [41 + w, 26], [42 + w * .7, 32], [39 + w * .3, 37], [43, 42], [41, 48], [34, 49]], 'plaque'); for (const b of ['22,24 22,46', '20,24 24,24', '20,46 24,46']) d.veil(b, C.white, .7);
    d.say('8 mm', 12, 35); d.say('Inside of the arch', 74, 14); d.say('Plaque', 62, 34, 41 + w * .6, 33, 1); d.say('Wall', 84, 64, 80, 51); d.say('Shadow', 66, 86, 45, 80);
  }],
  'arch-3d': ['Left: from the side. Right: looking down on the same plaque.', (d, f) => {
    const w = Math.sin(f * .45) * .5; d.blob('4,52 9,20 24,6 38,18 43,56 32,50 20,51 10,49', C.ao); d.line('3,56 10,49 20,51 32,50 44,58', C.wall, 2.4); mass(d, [[8, 50], [11 + w, 38], [15 + w, 33], [19 + w, 38], [21, 51]], 'plaque'); d.blob('59,14 76,10 96,20 98,48 92,66 76,68 60,58', C.ao, C.wall, 2.4); mass(d, [[63, 44], [68, 36 + w], [73, 34], [77, 42 + w], [84, 46], [92, 54], [88, 62], [78, 60 + w], [70, 57], [64, 52]]); d.pit(72, 46, 2.2, 5); d.pit(83, 54, 2.4, 4);
    d.say('Plaque', 20, 84, 15, 44, 1); d.say('From above', 88, 86); d.say('Ulcer', 64, 86, 72, 47);
  }],
  'mech-clot': ['The clot blocks the disc beside it. Only the other disc swings open.', (d, f) => {
    const [o, run] = open('0:0 6:0 7:1 9:1 10:0 15:0 16:.9 17:.6 18:0 24:0 25:1 26:.9 27:.2 28:0 33:0 34:1 35:0', f); d.blob('36,33 56,27 77,31 88,60 95,97 24,97 32,60', C.left); d.blob('18,3 90,3 80,16 76,27 56,24 38,28 28,18', C.la); d.blob('40,24 74,24 74,36 40,36', C.left, null); d.oval(34, 32, 4, 3, C.metal); d.oval(79, 30, 4, 3, C.metal);
    d.line(mix('58,26 38,33', '58,27 41,36', o), C.metal, 2); d.line(mix('61,26 77,31', '62,27 67,50', o), C.metal, 2); mass(d, '34,28 37,21 44,19 51,22 52,27 46,30 38,31'); d.flow('62,8 66,22 74,36 74,56 66,92', 8, run * .22, 70); d.say('Left atrium', 66, 9, 58, 16); d.say('Clot', 16, 14, 40, 23, 1); d.say('Hardly opens', 24, 52, ...mix('46,31', '48,32', o)[0]); d.say('Opens', 86, 50, ...mix('72,29', '66,44', o)[0]); d.say('Left ventricle', 58, 88);
  }],
  'mech-clot-3d': ['Looking down from the left atrium. Clot covers part of the metal ring.', (d, f) => {
    const o = track('0:1 1:0 4:0 5:1 7:1 8:0 9:0 10:1 13:1 14:.6 15:0 17:0 18:1 20:1 21:0 22:0 23:1 25:1', f), w = Math.sin(f * .6) * .4; d.oval(52, 56, 36, 36, C.la, C.wall, 3); twoDisc(d, 54, 58, 20, 20, 0, o, o * .35); mass(d, [[23, 60], [24, 44], [33, 31], [48, 26 + w], [58, 30], [56, 38 + w], [45, 41], [38 + w, 48], [37 + w, 60], [38, 72], [30, 74]]);
    d.say('Clot', 16, 18, 32, 40, 1); d.say('Disc', 88, 40, 60, 57 - 14 * (1 - o) - 2); d.say('Metal ring', 84, 88, 68, 73);
  }],
  'mech-stuck': ['One disc swings. The other stays where it is.', (d, f) => {
    const o = track('0:0 1:0 2:.7 3:1 5:1 6:.2 7:0 11:0 12:.4 13:1 15:1 16:.2 17:0', f); d.bg(C.film); d.fade(.7); wires(d); d.fade(1); d.line('25,48 58,25', C.metal, 5); const a = mix('46,43 23,40', '48,43 31,28', o), b = mix('45,42 50,21', '51,40 53,18', o); bar(d, a[0], a[1], 1.7); bar(d, b[0], b[1], 1.7); d.fade(.55); d.veil(b, C.find, 2.4, 4); d.fade(1);
    d.say('Moves', 13, 28, a[1][0] + 3, a[1][1] + 1.5); d.say('Stuck', 76, 12, b[1][0], b[1][1] + 3, 1); d.say('Valve ring', 80, 40, 57, 27); d.say('Wires of the breastbone', 74, 78, 62, 69);
  }],
  'mech-freed': ['After treatment both discs swing together.', (d, f) => {
    const o = track('0:1 2:1 3:.4 4:0 7:0 8:.1 9:1 11:1 12:0 17:0 18:1 20:1 21:0 26:0 27:1 29:1 30:.1 31:0 34:0 35:.1 36:1 38:1', f); d.bg(C.film); d.fade(.7); wires(d); d.fade(1); d.line('30,48 63,21', C.metal, 5); const a = mix('49,44 29,41', '50,42 38,21', o), b = mix('51,44 55,16', '56,36 47,10', o); bar(d, a[0], a[1], 1.7); bar(d, b[0], b[1], 1.7);
    d.say('Moves', 12, 28, a[1][0] + 2, a[1][1] + 2); d.say('Moves', 78, 9, b[1][0] + 1, b[1][1] + 3); d.say('Valve ring', 82, 38, 61, 23); d.say('Wires of the breastbone', 74, 78, 62, 69);
  }],
  'mech-ok': ['Both discs lift out of the ring together, then fold back in.', (d, f) => {
    const o = track('0:1 2:1 3:0 27:0 28:.9 29:1 33:1 34:0 45:0 46:1 47:1', f), [x, y] = track('0:33,72 2:33,72 4:29,72 12:33,58 24:32,62 28:36,65 32:35,73 36:30,70 41:31,62 46:33,69 47:33,69', f); d.bg(C.film); const at = t => [x + 38.5 * t, y - 42 * t];
    d.line([at(0, 0), at(1, 0)], C.metal, 6.6); const a = mix([at(.2, 0), at(.48, 0)], [[x + 8, y - 34], [x + 20, y - 6]], o), b = mix([at(.8, 0), at(.52, 0)], [[x + 23, y - 45], [x + 24.5, y - 13]], o); if (o > .1) { bar(d, ...a, 1.3); bar(d, ...b, 1.3); }
    if (o > .5) { d.say('Disc', 22, 20, a[0][0] + 1, a[0][1] + 3); d.say('Disc', 80, 12, b[0][0], b[0][1] + 4); } else d.say('Discs closed inside the ring', 38, 14, ...at(.5)); d.say('Metal ring', 76, 84, ...at(.75));
  }],
  'mech-ok-tee': ['The valve end-on. The discs open fully and no clot is seen on them.', (d, f) => {
    const o = track('0:0 3:.3 4:1 7:1 8:.6 9:.2 10:0 17:.3 18:1 21:1 22:.6 23:.2 24:0 31:.3 32:1 35:1', f); d.oval(42, 35, 17, 18, C.ao, C.wall, 2.6); twoDisc(d, 42, 35, 13, 14, 1.45, o, o); d.fade(o); for (let i = 0; i < 90; i++) { const a = rnd(i + .2) * 6.283 + Math.sin(f * .9 + i) * .25, r = Math.sqrt((rnd(i + .6) + f * .13 * (.6 + rnd(i))) % 1); d.spot(42 + Math.cos(a) * r * 10.5, 35 + Math.sin(a) * r * 11.5, 1.1 + rnd(i + .8) * .9, ['#ff4a2cee', '#ffb52dee', '#3f95ffee', '#e8301cee', '#7fd0ffee'][i % 5], 'source-over'); } d.fade(1);
    d.say('Metal ring', 78, 22, 54, 30); d.say(o > .5 ? 'Open: blood streams through' : 'Closed: no leak', 56, 70, 42, 38); d.say('Aorta', 14, 14, 29, 25);
  }],
  'bio-clot': ['Two leaflets open. The third is thick and hardly moves.', (d, f) => {
    const o = track('0:.9 4:.7 6:0 9:0 10:.6 11:1 14:1 16:0 17:0 18:.6 19:1 21:1 23:0 35:0 36:.6 37:1 40:1 42:0', f); const L = three(d, 49, 43, 15, 23, .45, [o, o * .12, o], { soft: [0, 1, 0] }); d.say('Thick leaflet with clot', 24, 12, L[1][1][0] - 1, L[1][1][1], 1); d.say('Normal leaflet', 84, 28, ...L[2][3]); d.say('Normal leaflet', 82, 74, ...L[0][1]); d.say('Valve ring', 18, 78, 38, 59);
  }],
};
const size = (cv, ratio) => { const w = cv.clientWidth || 300, h = w / ratio, k = Math.min(3, devicePixelRatio || 1); if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return [g, w, h]; };
/* On a computer without a graphics chip the pictures get coarser until they move well. The labels stay sharp. */
let fine = 1, slow = 0, seen = 0;
const detail = k => { const now = performance.now(), gap = now - seen; seen = now; if (gap > 45 && gap < 900) { if (++slow > 5) { fine = Math.max(.35, fine * .75); slow = 0; } } else if (gap <= 45) slow = 0; return Math.min(k, 2) * fine; };
export function drawClip(cv, name, f, ratio) { const [g, w, h] = size(cv, ratio), d = pen(g, w, h, detail(cv.width / w)); d.time(f); DRAW[name][1](d, f); d.end(); }

/* ---------- a heart that beats with a real ECG strip ---------- */
/* times of the beats in a strip of 1280 samples at 128 per second */
export function beats(y) {
  const n = y.length, e = Array.from(y, (_, i) => i > 1 && i < n - 2 ? Math.abs(y[i + 1] - y[i - 1]) + Math.abs(y[i + 2] - y[i - 2]) : 0), top = [...e].sort((a, b) => a - b)[n * .985 | 0], out = [];
  for (let i = 0; i < n; i++) if (e[i] > top * .5) { let k = i; for (let j = i; j < Math.min(n, i + 16); j++) if (e[j] > e[k]) k = j; if (!out.length || k / 128 - out.at(-1) > .26) out.push(k / 128); i = Math.max(i, k + 24); } return out;
}
const SINUS = [27, 24], EARLY_A = [70, 30], EARLY_V = [60, 78], p0 = p => p > -.22 && p < 0;
const hump = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI);
/* early: [seconds, 'A' or 'V'] for each early beat. One from the atria starts away from the sinus node, one from the ventricles has no atrial wave before it. */
export function drawHeart(cv, t, R, af, early = []) {
  const [g, w, h] = size(cv, 4 / 3), d = pen(g, w, h, detail(cv.width / w)), next = R.find(r => r > t - .08) ?? 99, last = R.filter(r => r <= t).at(-1) ?? -9, kind = r => early.find(e => Math.abs(e[0] - r) < .15)?.[1], coming = kind(next), now = p0(t - next) ? coming : t - last < .45 ? kind(last) : null, p = t - next, v = hump(t - last, .03, .38), a = af || coming === 'V' ? 0 : hump(p, -.2, -.02), fire = Math.max(0, 1 - Math.abs(t - last - .03) / .09);
  const q = i => af ? Math.sin(t * 38 + i * 2.1) * .7 : a * 2.6, ra = [[25, 24 + q(0)], [34, 18 + q(1)], [45 - q(2), 23], [47 - q(3), 38], [42, 46 - q(1) * .4], [28, 46], [21 + q(2), 34]], la = [[53 + q(3), 24], [64, 17 + q(2)], [76 - q(0), 23], [79 - q(1), 34], [73, 44], [60, 45 - q(3) * .4], [53 + q(0), 38]];
  const lv = [[56, 53], [68, 52], [77 - v * 5, 59], [75 - v * 7, 74 - v * 2], [64 - v * 2, 88 - v * 6], [56 + v * 3, 80 - v * 3], [54 + v * 3, 65]], rv = [[26, 54], [38, 53], [46 - v * 3, 60], [48 - v * 2, 76 - v * 2], [51 - v, 86 - v * 5], [40 + v, 80 - v * 4], [28 + v * 5, 68 - v]];
  /* the valves between atria and ventricles: open while the ventricles rest, shut while they squeeze */
  const since = t - last, shut = Math.min(1, Math.max(0, since / .05)) * Math.min(1, Math.max(0, (.4 - since) / .07)), o = 1 - shut, n = R.filter(r => r <= t).length, span = Math.max(.3, Math.min(2, next - last)), k = Math.min(1, Math.max(0, (since - .36) / Math.max(.1, span - .36))), run = (n + (1 - (1 - k) ** 2)) * .3 + t * .02;
  d.time(t * 8); d.heart('26,-6 37,-6 37,14 26,16'); d.heart('74,20 108,10 108,26 78,33');
  d.heart([[18 + v, 32], [21, 20], [32, 12.5], [44, 15], [50, 18], [57, 13], [67, 11.5], [79, 17], [83.5, 31], [81, 42], [85 - v * 2, 54], [84 - v * 3, 72 - v], [77 - v * 3, 86 - v * 2], [65 - v, 95.5 - v * 3], [52, 93 - v * 3], [38 + v, 86 - v * 2], [26 + v * 3, 73 - v], [20 + v * 2, 58], [18 + v, 44]]);
  d.blob('28.5,-8 34.5,-8 34.5,24 28.5,24', C.ra); d.blob('72,26 110,14 110,21 74,31', C.la); d.blob(ra, C.ra); d.blob(la, C.la); d.blob(rv, C.right); d.blob(lv, C.left); d.blob('29,43 44,43 44,57 29,57', C.right, null); d.blob('58,42 71,42 71,56 58,56', C.left, null);
  const pap = (a, b, w) => { const n = [(b[1] - a[1]) * .5, (a[0] - b[0]) * .5].map(z => z / Math.hypot(a[0] - b[0], a[1] - b[1]) * w); d.blob([[a[0] + n[0] * 2.4, a[1] + n[1] * 2.4], mix([a], [b], .6)[0].map((z, i) => z + n[i]), b, mix([a], [b], .6)[0].map((z, i) => z - n[i]), [a[0] - n[0] * 2.4, a[1] - n[1] * 2.4], [a[0] * 1.6 - b[0] * .6, a[1] * 1.6 - b[1] * .6]], C.wall); };
  const pl = [58.5 + v * 2, 73 - v * 5], pr = [71 - v * 5, 72 - v * 4], pq = [40 + v * 1.5, 72 - v * 4]; pap([57 + v * 3, 84 - v * 4], pl, 3.4); pap([75 - v * 7, 81 - v * 4], pr, 3.4); pap([42 + v, 83 - v * 5], pq, 2.6);
  d.flow('31,2 32,22 35,36 37,52 40,66 45,80', 8, run, 54, C.right); d.flow('96,20 76,27 66,34 64,50 65,66 63,82', 8, run + .4, 54);
  d.leaf(mix('28,49 33,51 37,52', '28,49 29,57 31,63', o), .95, .6); d.leaf(mix('46,50 41,51 37,52', '46,50 44,57 41,63', o), .95, .6); d.leaf(mix('56,49 61,51 65,52.5', '56,49 57.5,57 60,65', o), 1.05, .6); d.leaf(mix('73,49 69,51 65,52.5', '73,49 72,56 70,62', o), 1.05, .6);
  d.fade(.75); for (const [a, b] of [[mix('60,52', '60,65', o)[0], pl], [mix('64,52.5', '58.5,60', o)[0], pl], [mix('66,52.5', '70,62', o)[0], pr], [mix('69,51', '71.5,58', o)[0], pr], [mix('35,51.5', '31,63', o)[0], pq], [mix('39,51.5', '41,63', o)[0], pq]]) d.veil([a, [(a[0] + b[0]) / 2 + .3, (a[1] + b[1]) / 2], b], '#e6c3ad', .32); d.fade(1);
  if (af) for (let i = 0; i < 9; i++) { const k = t * (1.7 + rnd(i) * 1.5) + rnd(i + .2) * 7, m = i % 2 ? la : ra, c = i % 2 ? [66, 32] : [35, 33]; d.fade(.6 - .5 * ((t * 3 + rnd(i + .6)) % 1)); d.wave(m, c[0] + Math.cos(k) * 9 * rnd(i + .4) + Math.sin(k * 1.7) * 3, c[1] + Math.sin(k * 1.3) * 9, 2 + (t * 3 + rnd(i + .6)) % 1 * 9, '#ffdf70'); d.fade(1); }
  else { const s = (p + .22) / .16; if (s > 0 && s < 1 && coming !== 'V') { const [x, y] = coming ? EARLY_A : SINUS, c = coming ? '#ffa04d' : '#ffdf70'; d.wave(ra, x, y, s * 34 + (coming ? 24 : 0), c); d.wave(la, x, y, s * 34 + (coming ? 0 : 24), c); } }
  /* the wiring of the ventricles, which lights up with each beat */
  d.fade(.35 + fire * .65); for (const w of ['50,46 51,53 51,60', '51,60 49.5,74 52,87 43,83', '51,60 52,74 58,88 68,87 76,74']) d.veil(w, '#ffe27a', .7 + fire * 1.1, fire * 3); d.fade(1);
  const dot = (x, y, r, c) => { d.spot(x, y, r * 2.6, c + 'cc'); d.spot(x, y, r, '#ffffffee', 'source-over'); };
  if (!af) dot(...SINUS, 1.6 + (coming ? 0 : a * 1.6), '#ffdf70'); if (now) dot(...(now === 'A' ? EARLY_A : EARLY_V), 3, '#ff9a3d'); d.say('Right atrium', 12, 9, 32, 30); d.say('Left atrium', 88, 7, 68, 24); d.say('Ventricles', 90, 91, 66, 76); d.say(af ? 'Atria quiver, no single wave' : now ? `Early beat from the ${now === 'A' ? 'atria' : 'ventricles'}` : 'Sinus beat', 24, 95.5, null, null, af || !!now); d.end();
}
