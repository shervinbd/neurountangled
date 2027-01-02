/* Draws a simulated 10 second rhythm strip: sinus rhythm or atrial fibrillation. */
const RR = { sinus: [.84, .85, .83, .86, .84, .85, .84, .83, .85, .84, .85, .84, .84], af: [.52, .71, .44, .88, .58, .47, .96, .61, .5, .74, .43, .67, .91, .48, .56, .8, .45, .63, .7] };
const bump = (x, m, w, a) => a * Math.exp(-(((x - m) / w) ** 2));
export function strip(c, kind) {
  const W = c.width = 1000, H = c.height = 250, x = c.getContext('2d'); x.fillStyle = '#fff6f1'; x.fillRect(0, 0, W, H);
  for (let i = 0; i <= 250; i++) { x.strokeStyle = i % 5 ? '#f7ddd0' : '#ecb79f'; x.lineWidth = i % 5 ? .6 : 1; x.beginPath(); x.moveTo(i * 4, 0); x.lineTo(i * 4, H); x.stroke(); if (i * 4 <= H) { x.beginPath(); x.moveTo(0, i * 4); x.lineTo(W, i * 4); x.stroke(); } }
  const beats = []; let t = .3; for (const r of RR[kind]) { beats.push(t); t += r; }
  x.strokeStyle = '#1a1a22'; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath();
  for (let i = 0; i < W; i++) { const s = i / 100; let y = kind === 'af' ? .045 * Math.sin(s * 41 + 2 * Math.sin(s * 3.1)) + .03 * Math.sin(s * 57 + Math.sin(s * 7)) : 0;
    for (const b of beats) { const q = s - b; if (Math.abs(q) > .7) continue; if (kind === 'sinus') y += bump(q, -.16, .028, .14); y += bump(q, -.025, .009, -.12) + bump(q, 0, .012, 1.05) + bump(q, .028, .011, -.26) + bump(q, .24, .05, .24); }
    x[i ? 'lineTo' : 'moveTo'](i, H * .68 - y * 125); }
  x.stroke();
}
