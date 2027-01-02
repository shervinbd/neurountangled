/* What the patient sees. The scene stays still, and the loss moves with the point the patient looks at.
   One WebGL canvas draws every picture, which is then copied to the canvases on the page. */
import { both, auraR } from './fields.js?v=20261231side';
export const SPAN = 96;                                  /* width of the picture in degrees */
const MW = 128, MH = 96, MX = 64, MY = 48;               /* loss map: cells, and half its size in degrees */
const VS = `#version 300 es
in vec2 p; out vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D uScene, uMask; uniform vec2 uGaze, uSize, uLag; uniform float uPage, uTime, uAura, uAuraOn, uSeiz, uHalo, uFloat, uFlash, uStill; uniform int uLook;
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return ns(p) * .5 + ns(p * 2.1 + 7.) * .28 + ns(p * 4.3 + 3.) * .15 + ns(p * 8.7) * .07; }
vec2 uvOf(vec2 a) { return vec2(a.x / uSize.x + .5, .5 - a.y / uSize.y); }
vec3 at(vec2 a, float lod) { return textureLod(uScene, uvOf(a), lod).rgb; }
vec3 soft(vec2 a, float b) {
  if (b < .02) return at(a, 0.);
  vec3 c = vec3(0.); float r = b * b * 3.6 + b * .5, l = max(0., log2(r * 5.7 * 2.6) - .6);
  for (int i = 0; i < 24; i++) { float q = float(i) + .5, k = sqrt(q / 24.), t = q * 2.39996; c += at(a + r * k * vec2(cos(t), sin(t)), l); } return c / 24.;
}
void main() {
  vec2 a = (v - .5) * uSize, e = a - uGaze; vec4 m = texture(uMask, e / vec2(${2 * MX}., ${2 * MY}.) + .5);
  float loss = m.r, blur = m.g, gray = m.b; vec3 c = soft(a, blur); float Y;
  if (uHalo > .5 && uPage < .5) {
    for (int i = 0; i < 2; i++) { vec2 L = i == 0 ? vec2(-22.2, 4.8) : vec2(33.6, 2.6); float k = i == 0 ? 1. : .62, d = length(a - L) / k; c += vec3(1., .9, .72) * (.7 * exp(-d * d / 14.) + .2 * exp(-d / 7.));
      vec3 ring = vec3(exp(-pow((d - 13.2) / .9, 2.)), exp(-pow((d - 11.7) / .9, 2.)), exp(-pow((d - 10.2) / 1., 2.))); c = mix(c, vec3(1., .3, .2), ring.r * .5); c = mix(c, vec3(.35, .85, .3), ring.g * .4); c = mix(c, vec3(.3, .4, 1.), ring.b * .5); }
    c = mix(c, vec3(.5, .46, .4), .1);
  }
  Y = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(Y) * vec3(1.02, 1., .97), gray);
  if (uLook == 0) c = mix(c, vec3(.022, .02, .024), smoothstep(0., 1., loss));
  else if (uLook == 1) { vec3 g = at(a * .35 + uGaze * .65, 9.); float q = dot(g, vec3(.3, .59, .11)); g = mix(vec3(q), g, .3); g = mix(g, vec3(.42, .41, .4), .55); c = mix(c, g, smoothstep(0., .85, loss)); }
  else { vec2 q = (e + uLag) * .045; float w = fb(q + 1.6 * vec2(fb(q + uTime * .03), fb(q * 1.3 + 9. - uTime * .02))); float th = smoothstep(.3, .72, w) * .75 + loss * .55; c *= mix(vec3(1.), vec3(.36, .1, .05), clamp(th, 0., 1.)); c = mix(c, vec3(.1, .02, .012), clamp(th * th * .62, 0., .92)); }
  if (uFloat > .5) for (int i = 0; i < 22; i++) { float f = float(i); vec2 q = vec2(h1(f) - .5, h1(f + 40.) - .5) * vec2(58., 44.) + uLag * (.7 + .6 * h1(f + 9.)) + vec2(sin(uTime * .23 + f), cos(uTime * .19 + f * 2.)) * 1.2; vec2 d = e - q; d += .5 * vec2(ns(d * .8 + f), ns(d.yx * .8 - f)); float r = .28 + .7 * h1(f + 80.); c *= 1. - .78 * (1. - smoothstep(r * .5, r * 1.5, length(d))); }
  if (uFlash > 0.) { float d = length(e / vec2(1., .9)); c += vec3(.85, .92, 1.) * uFlash * exp(-pow((d - 41. - 1.5 * ns(e * .3)) / 1.3, 2.)) * smoothstep(4., 14., e.x) * smoothstep(-24., -6., e.y); }
  if (uAuraOn > 0.) {
    vec2 q = e - vec2(-1., 0.); float r = length(q), th = atan(q.y, -q.x), R = uAura, amp = .5 + R * .055, seg = max(3., floor(R * 1.35 / amp / 2.2));
    float z = abs(fract(th / 3.14159 * seg) - .5) * 4. - 1., side = 1. - smoothstep(1.35, 1.75, abs(th)); 
    for (int i = 0; i < 3; i++) { float f = float(i), d = abs(r - (R + f * amp * .95 + z * amp * .8)), w = .16 + R * .013, on = (1. - smoothstep(w * .6, w * 1.3, d)) * side;
      float s = .5 + .5 * sin(uStill > .5 ? th * 40. + f * 2. : uTime * 15. + th * 26. + f * 2.1); vec3 k = mix(vec3(.05), vec3(1., .99, .94), smoothstep(.3, .7, s)); k = mix(k, i == 0 ? vec3(1., .85, .35) : i == 1 ? vec3(.45, .7, 1.) : vec3(1., .5, .5), .22 * s); c = mix(c, k, on * uAuraOn * (.95 - f * .24)); }
  }
  if (uSeiz >= 0. && uSeiz < .62) { float n = 3. + 24. * smoothstep(0., .4, uSeiz), fade = 1. - smoothstep(.52, .62, uSeiz);
    for (int i = 0; i < 27; i++) { float f = float(i); if (f >= n) break; float g = clamp(n - f, 0., 1.) * fade; vec2 q = vec2(-34. + 26. * h1(f + 3.) + uSeiz * 42. * (.4 + .6 * h1(f + 7.)), (h1(f + 11.) - .5) * 40.); if (uStill < .5) q += vec2(sin(uTime * 1.7 + f), cos(uTime * 1.3 + f * 1.7)) * .9; float r = 1.3 + 2. * h1(f + 21.), d = length(e - q); vec3 k = f - 3. * floor(f / 3.) < .5 ? vec3(.95, .16, .12) : f - 3. * floor(f / 3.) < 1.5 ? vec3(.12, .35, .98) : vec3(.1, .8, .3); if (h1(f + 51.) > .72) k = vec3(.98, .85, .15); float b = (1. - smoothstep(r - .35, r + .15, d)); c = mix(c, k * (.75 + .5 * smoothstep(r, 0., length(e - q - vec2(-.3, .4) * r))), b * g * .93); } }
  o = vec4(c, 1.);
}`;

const page = () => { /* a page to read, filling the same angle */
  const c = document.createElement('canvas'); c.width = 1536; c.height = 1152; const g = c.getContext('2d'); g.fillStyle = '#cfc7ba'; g.fillRect(0, 0, 1536, 1152); g.fillStyle = '#fbf8f0'; g.fillRect(190, 0, 1156, 1152); g.fillStyle = '#1b1713'; g.textBaseline = 'alphabetic';
  g.font = '600 62px Georgia, serif'; g.fillText('The lighthouse', 250, 130); g.font = '45px Georgia, serif';
  ['The keeper climbed the stairs before', 'breakfast, as he had every morning', 'for thirty years. From the top window', 'he could see the harbor on the right,', 'the fishing boats on the left, and in', 'between a thin white line where the', 'waves broke over the sandbank. That', 'morning something in the picture was', 'missing, and it took him a long while', 'to notice that it was not the harbor', 'that had changed.'].forEach((s, i) => g.fillText(s, 250, 228 + i * 78)); return c;
};
export class Eyes {
  constructor(src) {
    this.cv = document.createElement('canvas'); const g = this.g = this.cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }); if (!g) throw new Error('WebGL2');
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
    const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    this.u = {}; for (let i = 0, n = g.getProgramParameter(P, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(P, i).name; this.u[k] = g.getUniformLocation(P, k); }
    g.uniform1i(this.u.uScene, 0); g.uniform1i(this.u.uMask, 1); this.tex = {}; this.mask = g.createTexture(); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.mask);
    for (const [k, w] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, w);
    this.buf = new Uint8Array(MW * MH * 4); this.scene('page', page()); this.ready = fetch(src).then(r => { if (!r.ok) throw new Error(src); return r.blob(); }).then(b => createImageBitmap(b)).then(i => this.scene('room', i));
  }
  scene(k, img) { const g = this.g, t = this.tex[k] = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
  /* s: {f field function, c case, eye 'R' | 'L' | 'both', t 0-1 or null, gaze [x, y], lag, time, scene, still} */
  draw(cv, s) {
    const g = this.g, u = this.u, W = cv.width, H = cv.height; if (!W || !this.tex[s.scene]) return; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const key = s.c.id + s.eye + s.t; if (this.key !== key) { this.key = key; const b = this.buf; for (let j = 0, i = 0; j < MH; j++) for (let k = 0; k < MW; k++, i += 4) { const x = ((k + .5) / MW * 2 - 1) * MX, y = ((j + .5) / MH * 2 - 1) * MY, r = s.eye === 'both' ? both(s.f, x, y, s.t) : s.f(s.eye, x, y, s.t); b[i] = Math.min(1, r.l) * 255; b[i + 1] = r.b * 255; b[i + 2] = r.d * 255; b[i + 3] = 255; } g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.mask); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, MW, MH, 0, g.RGBA, g.UNSIGNED_BYTE, b); }
    const bad = s.c.va && s.eye !== 'both' && s.eye === s.c.eyeBad, id = s.c.c, on = s.t != null;
    g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex[s.scene]); g.uniform1f(u.uPage, +(s.scene === 'page')); g.uniform2f(u.uSize, SPAN, SPAN * H / W); g.uniform2f(u.uGaze, ...s.gaze); g.uniform2f(u.uLag, ...(s.lag || [0, 0])); g.uniform1f(u.uTime, s.time || 0); g.uniform1f(u.uStill, +!!s.still);
    g.uniform1i(u.uLook, s.c.see === 'blood' && bad ? 2 : s.c.see === 'void' ? 1 : 0); g.uniform1f(u.uHalo, +(id === 'acg' && bad)); g.uniform1f(u.uFloat, +((id === 'rd' || id === 'vh') && bad)); const q = (s.time || 0) % 5; g.uniform1f(u.uFlash, id === 'rd' && bad && !s.still && q < .35 ? .9 * Math.sin(q / .35 * Math.PI) : 0);
    g.uniform1f(u.uAura, on ? auraR(s.t) : 0); g.uniform1f(u.uAuraOn, id === 'aura' && on ? Math.min(1, s.t * 25) * Math.min(1, (1 - s.t) * 9) : 0); g.uniform1f(u.uSeiz, id === 'seiz' && on ? s.t : -1);
    g.drawArrays(g.TRIANGLES, 0, 3); cv.getContext('2d').drawImage(this.cv, 0, 0);
  }
}
/* moving pictures: these need a new frame even when nobody touches the page */
export const lively = c => ['rd', 'vh', 'aura', 'seiz'].includes(c.c);
