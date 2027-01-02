/* Turns the flat shapes of draw.js into lit tissue, blood, clot and metal. The same recipe as build/heart.py of the endocarditis simulator
   (a height map, muscle fibers along the wall, ridges inside the chambers, one light from the upper left), worked out by the graphics chip for every frame.
   cavity: red = inside of a chamber, green = left side of the heart. solid: red = leaflet, green = growth, blue = metal; the value is the height. body: where there is heart. */
const VS = `#version 300 es
in vec2 a;out vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const BLUR = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D s;uniform vec2 d;void main(){vec4 c=texture(s,u)*.1964;
c+=(texture(s,u+d*.2)+texture(s,u-d*.2))*.1747;c+=(texture(s,u+d*.4)+texture(s,u-d*.4))*.1210;c+=(texture(s,u+d*.6)+texture(s,u-d*.6))*.0655;c+=(texture(s,u+d*.8)+texture(s,u-d*.8))*.0277;c+=(texture(s,u+d)+texture(s,u-d))*.0129;o=c;}`;
const SHADE = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D A1,A2,B1,B2,F1,N;uniform vec2 px;uniform float ratio,outer,milk,seen,film,edge,t;uniform vec2 at;uniform vec3 g0,g1,g2;
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(N,(i+f+.5)/256.).r;}
float fbm(vec2 p){return (n(p)+n(p*2.03+7.3)*.5+n(p*4.1+3.1)*.25)/1.75;}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
vec2 Q(vec2 v){return vec2(v.x,1.-v.y)*vec2(100.,100./ratio);}
float inside(vec2 v){return sm(.38,.62,texture(A1,v).r);}
float ridges(vec2 q,float deep){float w=fbm(q/9.)-.5,a=1.-abs(2.*n(vec2(q.x/2.9+3.*w,q.y/6.6+2.*w)+9.)-1.),b=1.-abs(2.*n(vec2(q.x/1.5-3.*w,q.y/3.+2.*w)+31.)-1.);return pow(a,1.6)*1.5+pow(b,1.8)*.75;}
float plain(vec2 v){vec3 a=texture(A2,v).rgb;return clamp(a.b/max(a.r,.004),0.,1.);}
float dist(vec2 v){return texture(A2,v).r;}
float fibre(vec2 q,float d){return fbm(vec2((q.x+q.y)*.10+d*3.,d*34.+fbm(q/7.)*1.6))*.65+fbm(vec2(q.x*.3-q.y*.2,d*78.+fbm(q/4.)*2.))*.35;}
float ground(vec2 v){vec2 q=Q(v);float c=inside(v),d=dist(v),b=texture(A1,v).r,pl=plain(v);float tissue=(fibre(q,d)-.5)*.75-sm(.02,.42,b)*.7;float cave=-1.6-7.5*sm(.1,.95,d)+(ridges(q,d)*(1.-pl)*1.05+(fbm(vec2(q.x/5.+q.y/9.,q.y/1.5-q.x/4.))-.5)*.75*pl)*sm(.25,.8,d)*(1.-milk)+(fbm(q/1.3)-.5)*.3;return mix(tissue,cave,c);}
float cover(float x){return sm(.18,.42,x);}
float height(vec2 v){vec2 q=Q(v);vec3 b=texture(B1,v).rgb,w=texture(B2,v).rgb;float h=film>.5?0.:ground(v);
float l=cover(b.r);h=mix(h,.6+3.6*b.r+.8*w.r+(fbm(q*vec2(.5,.35))-.5)*.3,l);
float m=cover(b.b);h=mix(h,1.8+1.8*b.b+1.6*w.b,m);
vec2 r=q-at;float g=cover(b.g)*seen;h=mix(h,1.6+1.4*b.g+3.4*sqrt(max(w.g,0.))+(fbm(r/2.6+5.)-.5)*2.2+(n(r*1.5+3.)-.5)*.32,g);return h;}
void main(){vec2 v=u,q=Q(v);float body=texture(F1,v).r;
vec3 a1=texture(A1,v).rgb,b=texture(B1,v).rgb,w=texture(B2,v).rgb;float d=dist(v),c=inside(v),left=clamp(a1.g/max(a1.r,.02),0.,1.);
float h=height(v),hx=height(v+vec2(px.x,0.)),hy=height(v+vec2(0.,px.y));vec2 gr=vec2(hx-h,hy-h)/(px.x*100.);gr=clamp(gr,-3.5,3.5);vec3 N3=normalize(vec3(-gr.x*.62,-gr.y*.62,1.)),L=normalize(vec3(-.46,.62,.64)),H=normalize(L+vec3(0.,0.,1.));
float pl=plain(v),dw=d*(1.-.42*pl),dif=max(dot(N3,L),0.),sp=max(dot(N3,H),0.),fill=max(dot(N3,normalize(vec3(.6,-.3,.74))),0.);
float f=fibre(q,d),fw=.05*(fbm(q/5.)-.5),fat=sm(.085,.055,dw+fw)*sm(.006,.018,dw+fw*.35)*(1.-.35*sm(.8,1.,pl)),glob=fbm(q/1.05);
/* muscle, with a pale lining at the cut edge and fat farther out */
vec3 muscle=mix(vec3(.36,.10,.10),vec3(.75,.36,.30),clamp((f-.22)*1.45,0.,1.));muscle=mix(muscle,vec3(.86,.60,.52),sm(.62,.8,f)*.4);muscle=mix(muscle,mix(vec3(.66,.42,.34),vec3(.93,.76,.65),clamp((f-.2)*1.4,0.,1.)),(.25*sm(.3,.7,pl)+.6*sm(.75,1.,pl)));muscle=mix(vec3(.24,.13,.11)*(.7+.6*fbm(q/4.))*outer,muscle,max(edge,sm(.0,.09,dw)));
muscle=mix(muscle,mix(vec3(.62,.42,.20),vec3(.93,.80,.55),glob),fat*.8*(1.-edge));
if(edge>.5){float e=body;fat=sm(.86,.70,e+.10*(fbm(q/3.)-.5));muscle=mix(muscle,mix(vec3(.70,.47,.20),vec3(.96,.84,.56),clamp(glob*1.3-.1,0.,1.)),fat*.95);}
muscle=mix(muscle,vec3(.90,.70,.62),sm(.05,.30,a1.r)*.75);
float r=ridges(q,d)*sm(.25,.8,d);vec3 warm=mix(vec3(.38,.09,.10),vec3(.74,.30,.26),clamp(.25+.42*r+.5*(fbm(q/3.)-.4),0.,1.)),cold=mix(vec3(.13,.12,.27),vec3(.42,.36,.60),clamp(.25+.42*r+.5*(fbm(q/3.)-.4),0.,1.)),cave=mix(cold,warm,left);float ln=fbm(vec2(q.x/5.+q.y/9.,q.y/1.5-q.x/4.));cave=mix(cave,mix(mix(vec3(.24,.22,.40),vec3(.52,.46,.66),ln),mix(vec3(.52,.19,.18),vec3(.80,.44,.39),ln),left),sm(.2,.6,pl)*.8);cave=mix(cave,mix(vec3(.55,.27,.21),vec3(.86,.58,.46),ln),sm(.75,1.,pl)*.75);
float sw=fbm(q/5.+vec2(t*.05,-t*.04)+fbm(q/8.-t*.03)*2.);cave=mix(cave,mix(vec3(.74,.80,.90),vec3(.97,.98,1.),sw),milk);
vec3 col=mix(muscle,cave,c);float gloss=mix(.35,.55,c),shade=mix(1.,mix(1.,.55,sm(.2,1.,d)),c*(1.-milk*.7));
/* shade where a wall or something solid stands above */
vec2 so=vec2(-.011,.015*ratio);float sh=texture(A2,v+so*1.7).r,ws=dot(texture(B2,v+so).rgb,vec3(1.,seen,1.));shade*=1.-.45*c*sm(.75,.2,sh)*(1.-milk*.6);
if(film>.5){float y=fbm(q/26.+2.),z=fbm(q/9.);col=mix(vec3(.17,.21,.25),vec3(.33,.39,.44),clamp(y*1.2-.1+.12*z,0.,1.));gloss=0.;shade=1.;}
float l=cover(b.r),m=cover(b.b),g=cover(b.g)*seen;shade*=1.-.5*clamp(ws*1.5,0.,1.)*(1.-max(l,max(m,g)));
vec3 leaf=mix(vec3(.74,.47,.40),vec3(.92,.78,.68),sm(.35,.95,b.r));leaf*=.9+.2*fbm(q*vec2(1.6,.5));col=mix(col,leaf,l);gloss=mix(gloss,.6,l);shade=mix(shade,1.,l);
float env=.5+.5*sin(N3.y*2.7-N3.x*1.7+.3);float disc=sm(.86,.70,b.b)*sm(.3,.45,w.b);vec3 metal=mix(vec3(.16,.19,.23),vec3(.80,.85,.89),clamp(env*.95+.35*(b.b-.6),0.,1.));metal=mix(metal,mix(vec3(.13,.15,.18),vec3(.44,.49,.54),clamp(.5+.55*sin(q.x*.13-q.y*.10+1.)+.25*(fbm(q/2.)-.5),0.,1.)),disc);metal*=1.-.34*film*(1.-disc);col=mix(col,metal,m);gloss=mix(gloss,1.1,m);shade=mix(shade,1.,m);
vec2 rr=q-at;float k=fbm(rr/3.4+11.),kk=fbm(vec2(rr.x*.42+rr.y*.2,rr.y*.6-rr.x*.12)+2.);vec3 gc=mix(g0,g1,sm(.3,.68,k));gc=mix(gc,g2,sm(.52,.78,kk)*.55);col=mix(col,gc,g);gloss=mix(gloss,.75,g);shade=mix(shade,mix(.72,1.,sm(.2,.95,b.g)),g);
vec3 lit=col*(.27+.98*dif+.17*fill)*shade+gloss*(.36*pow(sp,42.)+.10*pow(sp,9.))*shade*vec3(1.,.94,.9);
lit=pow(clamp(lit,0.,1.),vec3(.9));float gray=dot(lit,vec3(.333));lit=clamp(gray+(lit-gray)*1.1,0.,1.);o=vec4(lit*(edge>.5?sm(.42,.52,body):1.),1.);}`;
let G;
function setup() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null; const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const prog = fs => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const at = {}; return { p, at: n => at[n] ??= gl.getUniformLocation(p, n) }; };
  const tex = wrap => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const noise = tex(gl.REPEAT), R = new Uint8Array(65536); let s = 7; for (let i = 0; i < 65536; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; R[i] = (s ^ s >>> 13) & 255; } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, R);
  const fbo = () => ({ t: tex(gl.CLAMP_TO_EDGE), f: gl.createFramebuffer(), w: 0, h: 0 }), src = [0, 1, 2].map(() => tex(gl.CLAMP_TO_EDGE)), buf = Array.from({ length: 10 }, fbo);
  const fit = (b, w, h) => { if (b.w === w && b.h === h) return; b.w = w; b.h = h; gl.bindTexture(gl.TEXTURE_2D, b.t); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0); };
  const blur = prog(BLUR), shade = prog(SHADE); cv.addEventListener('webglcontextlost', () => { G = undefined; });
  const soften = (from, i, w, h, r, ratio) => { const a = buf[i], b = buf[i + 1]; fit(a, w, h); fit(b, w, h); gl.useProgram(blur.p); gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(blur.at('s'), 0); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.bindTexture(gl.TEXTURE_2D, from); gl.uniform2f(blur.at('d'), r, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(blur.at('d'), 0, r * ratio); gl.drawArrays(gl.TRIANGLES, 0, 3); return b.t; };
  return { cv, gl, src, noise, shade, soften };
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
/* three colors for each growth: the bulk, the pale layers, the spots */
const GROWTH = { clot: ['#551517', '#97402f', '#d9a27c'], pale: ['#a8744e', '#e2bd84', '#f8ecca'], rough: ['#8d4a35', '#d9a86a', '#f3dfae'], frond: ['#b98d6a', '#ecd3a2', '#fff6df'], plaque: ['#a5652f', '#e3b45f', '#f7e3a4'], dusk: ['#5a2a35', '#9c6a6c', '#cfa79c'] };
export function render(cavity, solid, body, o) {
  try { if (G === undefined) G = setup(); } catch (e) { console.warn(e); G = null; } if (!G) return null;
  const { cv, gl, src, noise, shade, soften } = G, w = cavity.width, h = cavity.height, ratio = w / h, lo = (k, n) => Math.max(2, Math.round(k / n)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); [cavity, solid, body].forEach((c, i) => { if (!c) return; gl.bindTexture(gl.TEXTURE_2D, src[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); });
  const T = [soften(src[0], 0, w, h, .009, ratio), 0, soften(src[1], 4, w, h, .0048, ratio), soften(src[1], 6, lo(w, 3), lo(h, 3), .024, ratio), body ? soften(src[2], 8, lo(w, 3), lo(h, 3), .03, ratio) : noise, noise]; T[1] = soften(soften(src[0], 2, lo(w, 4), lo(h, 4), .055, ratio), 2, lo(w, 4), lo(h, 4), .055, ratio);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(shade.p); ['A1', 'A2', 'B1', 'B2', 'F1', 'N'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i]); gl.uniform1i(shade.at(n), i); });
  gl.uniform2f(shade.at('px'), 1.3 / w, 1.3 / h); for (const [n, v] of Object.entries({ ratio, outer: o.outer ?? .55, milk: o.milk || 0, seen: o.seen ?? 1, film: o.film ? 1 : 0, edge: body ? 1 : 0, t: o.t || 0 })) gl.uniform1f(shade.at(n), v); gl.uniform2f(shade.at('at'), ...(o.at || [0, 0])); GROWTH[o.growth || 'clot'].forEach((c, i) => gl.uniform3f(shade.at('g' + i), ...hex(c))); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); return cv;
}
/* flat colors, for a browser without WebGL2 */
export function flat(cavity, solid, body, o) {
  const w = cavity.width, h = cavity.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), read = x => x.getContext('2d').getImageData(0, 0, w, h).data, a = read(cavity), b = read(solid), f = body && read(body), im = g.createImageData(w, h), p = im.data;
  for (let i = 0; i < p.length; i += 4) { const s = b[i + 3] > 90, k = s ? b[i + 1] > 60 ? [201, 138, 85] : b[i] > 60 ? [240, 218, 196] : [190, 203, 212] : a[i + 3] > 128 ? o.milk ? [226, 232, 242] : a[i + 1] > 90 ? [138, 40, 44] : [66, 62, 116] : o.film ? [54, 66, 76] : [120, 52, 46]; p[i] = k[0]; p[i + 1] = k[1]; p[i + 2] = k[2]; p[i + 3] = 255; if (f && f[i] < 90 && !s) p[i] = p[i + 1] = p[i + 2] = 0; } g.putImageData(im, 0, 0); return c;
}
