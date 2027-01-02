// Draws the artery tree with WebGL 2, either as a subtraction angiogram (contrast adds up along each ray) or as a lit 3D model.
const mix=(a,b,t)=>a+(b-a)*t;
const SIDES=8,TW=128;
const VS=`#version 300 es
precision highp float;precision highp sampler2D;
layout(location=0)in vec3 p;layout(location=1)in vec3 t;layout(location=2)in vec3 n;layout(location=3)in float id;
uniform sampler2D S;uniform mat3 V;uniform vec2 mid;uniform vec2 scale;uniform float px,front,solid;
out vec3 N;out vec3 Tn;out float R;out float C;out float A;out float F;
void main(){ivec2 q=ivec2(int(id)%${TW},int(id)/${TW});vec4 s=texelFetch(S,q,0);float r=s.r,rr=max(r,solid>.5?px*.42:px*.6);
if(s.g<.01||r<.012)rr=0.;N=V*n;Tn=V*t;R=r*r/max(rr,1e-4);C=s.g*smoothstep(0.,14.,front-s.a);A=s.b;vec3 v=V*(p+n*rr);F=v.z;gl_Position=vec4((v.xy-mid)*scale,-v.z/220.,1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 N;in vec3 Tn;in float R;in float C;in float A;in float F;uniform float solid,mark;out vec4 o;
void main(){float k=max(N.z,0.);if(solid<.5){float s=1.-Tn.z*Tn.z;o=vec4(2.*R*C*k/max(s,.16),0.,0.,1.);return;}
if(C<.03)discard;vec3 n=normalize(N);vec3 l=normalize(vec3(-.35,.6,.75));float d=max(dot(n,l),0.),g=pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),40.);
vec3 b=vec3(.78,.16,.13);b=mix(b,vec3(1.,.72,.14),mark*clamp(A,0.,1.));b=mix(b,vec3(.68,.5,1.),mark*clamp(-A,0.,1.));b=mix(b*.45,b,smoothstep(.0,.6,C));
float fog=smoothstep(-95.,70.,F);o=vec4((b*(.26+.85*d)+g*.38)*mix(.42,1.,fog),1.);}`;
const QV=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const QF=`#version 300 es
precision highp float;in vec2 u;uniform sampler2D I;uniform vec2 d;uniform float gain,seed;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){float a=texture(I,u).r*.36;a+=(texture(I,u+vec2(d.x,0)).r+texture(I,u-vec2(d.x,0)).r+texture(I,u+vec2(0,d.y)).r+texture(I,u-vec2(0,d.y)).r)*.16;a*=gain;
float bg=.80-.10*dot(u-.5,u-.5)*2.+.018*sin(u.x*9.+u.y*4.)+.012*sin(u.y*17.-u.x*6.);
float g=bg*exp(-.42*a)+.022*(h(gl_FragCoord.xy+seed)-.5)+.012*(h(floor(gl_FragCoord.xy/2.)+seed*3.)-.5);g=max(g,.07);o=vec4(vec3(g),1.);}`;
export const FRAMES={brain:{y:14,h:150},circle:{y:2,h:74},neck:{y:-82,h:162},all:{y:-32,h:252}};

export function angiogram(canvas,T){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true});if(!gl)return null;
  const float=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
  const prog=(v,f)=>{const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
  let P,Q,vao,quad,tex,fbo,img,rows,size=[0,0],count,data=new Float32Array(1);
  function setup(){
    P=prog(VS,FS);Q=prog(QV,QF);const vb=new Float32Array(T.n*SIDES*10),ix=[];let o=0;
    for(const b of T.branches){let nx=0,ny=0,nz=0;
      for(let k=0;k<b.count;k++){const j=b.first+k,i=3*j,tx=T.tan[i],ty=T.tan[i+1],tz=T.tan[i+2];
        if(!k){const a=Math.abs(tx)<.6?[1,0,0]:[0,1,0];nx=a[0];ny=a[1];nz=a[2]}
        let q=nx*tx+ny*ty+nz*tz;nx-=q*tx;ny-=q*ty;nz-=q*tz;q=Math.hypot(nx,ny,nz)||1;nx/=q;ny/=q;nz/=q;const bx=ty*nz-tz*ny,by=tz*nx-tx*nz,bz=tx*ny-ty*nx;
        for(let s=0;s<SIDES;s++){const c=Math.cos(s/SIDES*6.28319),e=Math.sin(s/SIDES*6.28319);vb.set([T.pos[i],T.pos[i+1],T.pos[i+2],tx,ty,tz,nx*c+bx*e,ny*c+by*e,nz*c+bz*e,j],o);o+=10;
          if(k<b.count-1){const a=j*SIDES+s,d=j*SIDES+(s+1)%SIDES;ix.push(a,d,a+SIDES,d,d+SIDES,a+SIDES)}}}}
    count=ix.length;vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vb,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,3,24],[3,1,36]].forEach(([l,n,at])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,at)});quad=gl.createVertexArray();
    rows=Math.ceil(T.n/TW);data=new Float32Array(TW*rows*4);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,TW,rows,0,gl.RGBA,gl.FLOAT,data);
    img=gl.createTexture();fbo=gl.createFramebuffer();size=[0,0];
  }
  setup();
  const view={yaw:0,pitch:0,frame:'brain',mode:'dsa',feed:'all',front:1e4,mark:true};let last=null;
  const basis=()=>{const c=Math.cos(view.yaw),s=Math.sin(view.yaw),a=Math.cos(view.pitch),b=Math.sin(view.pitch);const X=[-c,-s,0],D=[-s,c,0];return[X,[-b*D[0],-b*D[1],a],[a*D[0],a*D[1],b]]};
  // One-sided injections are centered on their own side, as on a real table.
  const frame=()=>{const f=FRAMES[view.frame],w=canvas.width/canvas.height,B=basis(),near=view.frame==='circle',one=view.feed==='R'?1:view.feed==='L'?-1:0,q=Math.abs(Math.cos(view.yaw));
    const wide=near?84:one?mix(166,126,q):166,h=Math.max(f.h,wide/w),c=[one*(near?14:32),near?2:view.frame==='neck'?0:-12,near&&view.feed==='V'?-24:f.y];return{h,w,B,mid:[B[0][0]*c[0]+B[0][1]*c[1],B[1][0]*c[0]+B[1][1]*c[1]+B[1][2]*c[2]]}};
  const api={view,canvas,
    /** Gives the current width, contrast and abnormality of every node. */
    set(state){last=state;for(let j=0;j<T.n;j++){const on=view.feed==='all'||T.feed[j]===view.feed;data[4*j]=T.r[j]*state.w[j];data[4*j+1]=on?state.c[j]:0;data[4*j+2]=state.a[j];data[4*j+3]=T.way[j]}gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows,gl.RGBA,gl.FLOAT,data)},
    refeed(f){view.feed=f;if(last)api.set(last)},
    project(j){const{h,w,B,mid}=frame(),i=3*j,q=B.map(b=>b[0]*T.pos[i]+b[1]*T.pos[i+1]+b[2]*T.pos[i+2]);return{x:.5+(q[0]-mid[0])/(h*w),y:.5-(q[1]-mid[1])/h,z:q[2]}},
    draw(){
      if(gl.isContextLost())return;const W=canvas.width,H=canvas.height,{h,w,B,mid}=frame(),solid=view.mode==='3d';
      if(!solid&&(size[0]!==W||size[1]!==H)){size=[W,H];gl.bindTexture(gl.TEXTURE_2D,img);gl.texImage2D(gl.TEXTURE_2D,0,float?gl.RGBA16F:gl.RGBA8,W,H,0,gl.RGBA,float?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,img,0)}
      gl.bindFramebuffer(gl.FRAMEBUFFER,solid?null:fbo);gl.viewport(0,0,W,H);gl.clearColor(solid?.02:0,solid?.027:0,solid?.047:0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(P.u.S,0);gl.uniformMatrix3fv(P.u.V,false,[B[0][0],B[1][0],B[2][0],B[0][1],B[1][1],B[2][1],B[0][2],B[1][2],B[2][2]]);gl.uniform2f(P.u.mid,...mid);gl.uniform2f(P.u.scale,2/(h*w),2/h);gl.uniform1f(P.u.px,h/H);gl.uniform1f(P.u.front,view.front);gl.uniform1f(P.u.solid,solid?1:0);gl.uniform1f(P.u.mark,view.mark?1:0);
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.bindVertexArray(vao);if(solid){gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)}else{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)}
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
      if(!solid){gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(Q.p);gl.bindVertexArray(quad);gl.bindTexture(gl.TEXTURE_2D,img);gl.uniform1i(Q.u.I,0);gl.uniform2f(Q.u.d,1/W,1/H);gl.uniform1f(Q.u.gain,1);gl.uniform1f(Q.u.seed,3.7);gl.drawArrays(gl.TRIANGLES,0,3)}
    },
    resize(){const d=Math.min(2,window.devicePixelRatio||1)*(window.devicePixelRatio>1?1:1.5),b=canvas.getBoundingClientRect(),w=Math.min(1600,Math.round(b.width*d)),h=Math.round(w*b.height/Math.max(1,b.width));if(w>0&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}},
  };
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',()=>{setup();if(last)api.set(last);api.draw()});
  return api;
}
