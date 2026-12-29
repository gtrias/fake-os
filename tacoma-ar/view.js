"use strict";
/* TRACES, the picture: WebGL 1. The rooms are solid and dark; the figures, the panels and the helper are light.
   Order: rooms, then each figure from far to near (its depth first, so only its skin shows and not its inside),
   then what is glass. A small second picture holds only the light; blurred, it is added at the end. */
(() => {
  const C = window.CORE, S = window.STORY, { clamp, mix, hash } = C, TAU = Math.PI * 2;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  let gl, canvas, P = {}, rooms, body, dyn, quad, tex = {}, glowA, glowB, cam = null, W = 0, H = 0, scale = 1, lost = false, version = 0;

  const VS = `attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float m;uniform mat4 vp;uniform vec3 shift;varying vec3 P,N,Co;varying float Mt;void main(){P=p+shift;N=n;Co=c;Mt=m;gl_Position=vp*vec4(P,1.);}`;
  const NOISE = `float h1(float x){return fract(sin(x*127.1)*43758.5453);}float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  const SOLID = `precision highp float;varying vec3 P,N,Co;varying float Mt;uniform vec3 eye,amb;uniform vec4 L[6];uniform vec3 Lc[6];uniform sampler2D ao;uniform float glow,time;${NOISE}
  void main(){float m=floor(Mt+.5);
   if(m==9.){gl_FragColor=vec4(Co,1.);return;}
   if(glow>.5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
   if(m==8.){vec3 d=normalize(P-vec3(7.,2.,-3.));float up=d.y;vec3 k=mix(vec3(.075,.1,.14),vec3(.012,.018,.035),smoothstep(-.02,.5,up));if(up<0.)k=vec3(.012,.02,.03)+.02*vn(vec2(atan(d.z,d.x)*60.,up*300.));float a=atan(d.z,d.x);vec2 g=vec2(a*70.,up*70.);float s=step(.985,h2(floor(g)))*smoothstep(.35,.0,length(fract(g)-.5))*smoothstep(.02,.2,up);k+=s*.8;vec2 t=vec2(a*160.,up*160.);float town=step(.8,h2(floor(t)+3.))*smoothstep(.45,.1,length(fract(t)-.5))*smoothstep(.02,.0,abs(up+.012))*smoothstep(.5,.1,abs(a-.35));k+=town*vec3(1.,.7,.35)*1.4;gl_FragColor=vec4(k,1.);return;}
   vec3 nn=normalize(N),V=normalize(eye-P),b=Co;float gloss=.06,sh=8.;vec2 u=abs(nn.y)>.6?P.xz:abs(nn.x)>.6?P.zy:P.xy;
   if(m==1.){vec2 q=nn.y>.6?P.zx:u;float r=floor(q.x/.13),k=h1(r),e=fract(q.x/.13),l=fract(q.y/1.9+k*7.);b*=.62+.5*h1(r*3.1+floor(q.y/1.9+k*7.))+.22*(vn(vec2(q.x*60.,q.y*4.))-.5);b*=smoothstep(0.,.05,e)*smoothstep(1.,.95,e)*.75+.25;b*=smoothstep(0.,.006,l)*.6+.4;gloss=.16;sh=22.;}
   else if(m==2.){float k=fract(u.x/1.7),s=smoothstep(.012,.0,min(k,1.-k));vec2 q=vec2(fract(u.x/1.7),u.y);float dg=smoothstep(.02,.0,abs(q.x+q.y*.55-1.35));b*=1.-.6*max(s,dg*.8);b*=.82+.3*vn(u*3.)+.08*vn(u*40.);gloss=.1;}
   else if(m==3.){b*=.8+.3*vn(u*vec2(5.,28.));gloss=.45;sh=30.;}
   else if(m==4.){float w=vn(u*5.)+.5*vn(u*13.);nn=normalize(nn+.55*vec3(vn(u*6.+3.)-.5,0.,vn(u*6.+9.)-.5));b*=.7+.35*w;gloss=.05;}
   else if(m==5.){b*=.82+.22*vn(u*vec2(4.,60.))+.1*vn(u*9.);gloss=.03;}
   else if(m==6.){gloss=.8;sh=50.;b*=.9+.15*vn(u*18.);}
   else if(m==10.){float q=step(.6,nn.y)*smoothstep(.42,.75,vn(P.xz*2.6+4.)*.7+vn(P.xz*7.)*.35),g=h2(floor(P.xz*330.));float fl=q*step(.55-q*.4,g*vn(P.xz*46.)*1.5);b=mix(b*(.85+.25*vn(P.xz*30.)),vec3(.95,.9,.78),fl*.8);gloss=.5*(1.-q);sh=26.;}
   else if(m==7.){float g=fract(u.y/.055);b=mix(vec3(.16,.17,.16),b,smoothstep(.35,.6,g));}
   vec3 li=amb*(1.1+.5*nn.y),sp=vec3(0.);
   for(int i=0;i<6;i++){vec3 d=L[i].xyz-P;float r=length(d);d/=r;float w=clamp(1.-r/L[i].w,0.,1.);if(w<=0.)continue;w*=w/(.35+r*r*.32);li+=Lc[i]*w*(max(dot(nn,d),0.)*.85+.15);sp+=Lc[i]*w*pow(max(dot(nn,normalize(d+V)),0.),sh)*gloss;}
   float o=1.;if(nn.y>.6&&P.y<.12){o=texture2D(ao,vec2((P.x+11.5)/22.,(-P.z+1.)/13.)).r;}else{o=.55+.45*smoothstep(0.,.55,P.y);}
   vec3 k=b*li*o+sp*o;float d=length(eye-P);k+=vec3(.010,.011,.0095)*smoothstep(1.,9.,d);
   k=k*3.0;k=(k*(2.51*k+.03))/(k*(2.43*k+.59)+.14);gl_FragColor=vec4(pow(k,vec3(1./2.2)),1.);}`;
  const FV = `attribute vec3 p;attribute vec3 n;attribute float z;uniform mat4 vp;varying vec3 P,N;varying float Z;void main(){P=p;N=n;Z=z;gl_Position=vp*vec4(p,1.);}`;
  const FIG = `precision highp float;varying vec3 P,N;varying float Z;uniform vec3 eye,tint;uniform float talk,held,seed,glow,shard;${NOISE}
  void main(){vec3 V=normalize(eye-P),n=normalize(N);float f=1.-abs(dot(n,V)),w=vn(P.xz*7.+seed)*2.2+vn(P.xz*23.)*.7,s=P.y*62.+w,r=h1(floor(s)+seed),b=fract(s),cut=smoothstep(0.,.18,b);
   if(shard>.5){if(vn(vec2(P.x*9.+P.z*7.,P.y*16.)+seed)<.66)discard;gl_FragColor=glow>.5?vec4(0.):vec4(vec3(.42,.36,.33)*(.4+f),.5);return;}
   float up=smoothstep(.35,1.35,P.y),pt=vn(vec2(P.y*4.5+seed,seed));vec3 skin=mix(vec3(.93,.91,.94),tint,.16)*(.92+.12*n.y),cloth=mix(tint*(.42+.34*pt),mix(tint,vec3(1.),.1)*(.94+.24*pt),up)+.1*n.y*tint,dark=tint*.36;
   vec3 c=Z<.5?skin:Z<1.5?cloth:dark;c*=.9+.12*cut+.14*(r-.5);
   float fleck=step(.7,r)*smoothstep(.72,.86,vn(vec2(atan(n.z,n.x)*3.5,floor(s)*.23)+seed))*step(.5,Z);c=mix(c,vec3(1.),fleck*.6);c+=tint*f*f*.35;
   float a=mix(Z<.5?.8:.9,.97,f*f);a=mix(a,Z<.5?.34:.13+.3*f*f,held);
   vec3 white=mix(tint,vec3(1.),.9);c=mix(c,white,talk*.93);a=mix(a,.98,talk*(1.-held*.6));
   if(glow>.5){float g=mix(Z<.5?.2:.34+.2*smoothstep(.4,1.4,P.y),.95,talk)*mix(1.,.3,held);gl_FragColor=vec4(mix(tint,white,talk*.55)*g,1.);return;}
   gl_FragColor=vec4(c,a);}`;
  const LV = `attribute vec3 p;attribute vec4 c;uniform mat4 vp;varying vec4 K;void main(){K=c;gl_Position=vp*vec4(p,1.);}`, LF = `precision mediump float;varying vec4 K;uniform float k;void main(){gl_FragColor=vec4(K.rgb,K.a*k);}`;
  const TV = `attribute vec3 p;attribute vec2 uv;uniform mat4 vp;varying vec2 U;void main(){U=uv;gl_Position=vp*vec4(p,1.);}`, TF = `precision mediump float;varying vec2 U;uniform sampler2D t;uniform vec4 k;void main(){vec4 q=texture2D(t,U);gl_FragColor=vec4(q.rgb*k.rgb,q.a*k.a);}`;
  const QV = `attribute vec2 p;varying vec2 U;void main(){U=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const QF = `precision highp float;varying vec2 U;uniform sampler2D t;uniform vec2 d,size;uniform float mode,amount,time;${NOISE}
  void main(){if(mode<.5){vec3 c=texture2D(t,U).rgb*.2;c+=(texture2D(t,U+d).rgb+texture2D(t,U-d).rgb)*.17;c+=(texture2D(t,U+d*2.).rgb+texture2D(t,U-d*2.).rgb)*.12;c+=(texture2D(t,U+d*3.1).rgb+texture2D(t,U-d*3.1).rgb)*.075;c+=(texture2D(t,U+d*4.4).rgb+texture2D(t,U-d*4.4).rgb)*.035;gl_FragColor=vec4(c,1.);}
   else if(mode<1.5){gl_FragColor=vec4(texture2D(t,U).rgb*amount,1.);}
   else{float s=mode<2.5?3.:max(5.,size.x/190.);vec2 q=floor(gl_FragCoord.xy/s);float f=floor(time*11.),v=vn(q*.16+f*.37),r=h2(q+f*7.);float a=step(1.-amount*smoothstep(.25,.8,v)*.8,r);vec3 c=h2(q+3.)>.42?vec3(.34,.03,.27):vec3(.06,.24,.13);if(mode<2.5)c=mix(vec3(.5,.45,.42),c*1.7,.5);gl_FragColor=vec4(c,a*(mode<2.5?.5:.6));}}`;

  function program(v, f, attrs) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram(), a = make(gl.VERTEX_SHADER, v), b = make(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); attrs.forEach(([n], i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name.replace("[0]", "")] = gl.getUniformLocation(p, name); } return { p, u, attrs, stride: attrs.reduce((s, q) => s + q[1], 0) * 4 };
  }
  let on = 0;
  function use(q, buffer) { gl.useProgram(q.p); if (buffer) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); let o = 0; q.attrs.forEach(([, n], i) => { if (i >= on) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, q.stride, o); o += n * 4; }); for (let i = q.attrs.length; i < on; i++) gl.disableVertexAttribArray(i); on = q.attrs.length; } return q.u; }
  const stat = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const upload = (cv, name) => { const t = tex[name] ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  /* the shadow under the furniture: a small plan of the house, blurred */
  function shadows(list) {
    const w = 220, h = 130; let a = new Float32Array(w * h).fill(1); const wx = (i) => -11.5 + (i + .5) / w * 22, wy = (j) => -1 + (j + .5) / h * 13;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = wx(i), y = wy(j); if (!Object.values(C.ROOMS).some((r) => x > r[0] && x < r[1] && y > r[2] && y < r[3])) a[j * w + i] = .25; for (const s of list) if (x > s[0] && x < s[1] && y > s[2] && y < s[3]) a[j * w + i] = Math.min(a[j * w + i], 1 - s[4] * .92); }
    for (const d of [1, w, 1, w, 1, w]) { const b = a.slice(); for (let i = d * 3; i < a.length - d * 3; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += a[i + k * d]; b[i] = s / 7; } a = b; }
    const o = new Uint8Array(w * h); a.forEach((v, i) => { o[i] = clamp(v) * 255; }); const t = tex.ao = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, o); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  /* ---------- the drawn panels ---------- */
  const FONT = "Traces, Quicksand, sans-serif", sheet = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.textBaseline = "middle"; g.textAlign = "center"; g.lineJoin = "round"; f(g, w, h); return c; };
  const cutbox = (g, x, y, w, h, k) => { g.beginPath(); for (const [a, b] of [[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]]) g.lineTo(a, b); g.closePath(); };
  const space = (g, v) => { if ("letterSpacing" in g) g.letterSpacing = v; };
  const sign = (text, edge = "#dff4ff", w = 640) => sheet(w, 150, (g) => { cutbox(g, 14, 14, w - 28, 122, 26); g.fillStyle = "rgba(8,14,22,.86)"; g.fill(); g.shadowColor = edge; g.shadowBlur = 14; g.lineWidth = 5; g.strokeStyle = edge; g.stroke(); g.shadowBlur = 8; g.shadowColor = "#fff"; g.fillStyle = "#f2f4f6"; g.font = `600 66px ${FONT}`; space(g, "5px"); g.fillText(text, w / 2, 79); });
  const wrap = (g, text, w) => { const out = []; let l = ""; for (const s of text.split(" ")) { const n = l ? l + " " + s : s; if (g.measureText(n).width > w && l) { out.push(l); l = s; } else l = n; } out.push(l); return out; };
  /* the sign of the helper: a ring with a voice in it. Ours */
  function ring(g, x, y, r, glow = true) { const f = g.createLinearGradient(x, y - r, x, y + r); f.addColorStop(0, "#c6fbe8"); f.addColorStop(1, "#2f9c9c"); g.save(); if (glow) { g.shadowColor = "#9ff"; g.shadowBlur = r * .3; } g.lineWidth = r * .36; g.strokeStyle = f; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(x + Math.sin(i / 9 * TAU) * r * .82, y - Math.cos(i / 9 * TAU) * r * .82); g.closePath(); g.stroke(); g.lineWidth = r * .1; g.beginPath(); for (let i = 0; i < 5; i++) { const q = [.12, .3, .42, .22, .1][i] * r; g.moveTo(x + (i - 2) * r * .2, y - q); g.lineTo(x + (i - 2) * r * .2, y + q); } g.stroke(); g.restore(); }
  const alert = (known) => sheet(640, 900, (g, w, h) => {
    g.fillStyle = "rgba(62,64,64,.9)"; g.fillRect(16, 16, w - 32, h - 32); g.shadowColor = "#fff"; g.shadowBlur = 10; g.strokeStyle = "#f2f2f0"; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 3; g.strokeRect(22, 22, w - 44, h - 44); g.shadowBlur = 0;
    g.fillStyle = "#120406"; g.fillRect(50, 92, w - 100, 122); g.strokeStyle = "#d8102a"; g.lineWidth = 5; g.strokeRect(50, 92, w - 100, 122); g.fillStyle = "#e8142e"; g.font = `600 35px ${FONT}`; g.fillText("LAMP", 142, 136); g.fillText("OUT", 142, 174); ring(g, w / 2, 150, 92); g.fillStyle = "#d8dcd8"; g.font = `400 27px ${FONT}`; g.fillText("20:41", w - 142, 136); g.fillText("HOUSE", w - 142, 172);
    g.textAlign = "left"; g.fillStyle = "#f0f0ee"; g.shadowColor = "#fff"; g.shadowBlur = 5; g.font = `600 25px ${FONT}`; wrap(g, "The great lamp is dark. The house has noticed, and tells everybody:", w - 104).forEach((l, i) => g.fillText(l, 50, 272 + i * 36)); g.shadowBlur = 0;
    const row = (y, hh, parts) => { g.fillStyle = "#e8142e"; g.beginPath(); g.roundRect ? g.roundRect(42, y + 14, 104, 104, 16) : g.rect(42, y + 14, 104, 104); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(94, y + 26); g.lineTo(136, y + 104); g.lineTo(52, y + 104); g.fill(); g.fillStyle = "#e8142e"; g.fillRect(90, y + 50, 8, 28); g.fillRect(90, y + 84, 8, 9); g.fillStyle = "rgba(14,14,16,.92)"; g.fillRect(168, y, w - 210, hh); let k = 0; for (const [text, c] of parts) { g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 5; g.font = `600 25px ${FONT}`; for (const l of wrap(g, text, w - 236)) g.fillText(l, 184, y + 32 + k++ * 35); g.shadowBlur = 0; } };
    row(400, 160, [["Lamp off at 20:41. No ship is warned. Nobody is hurt.", "#f0f0ee"], ["The mail boat waits in the bay.", "#f0f0ee"]]); row(590, 250, known ? [["Cause of the dark:", "#f0f0ee"], ["A FUSE.", "#ff3048"], ["This line was changed twice. Written by the voice of the house.", "#f0f0ee"]] : [["Cause of the dark:", "#f0f0ee"], ["looking for it. Please stay where you are.", "#ff3048"]]);
  });
  const c0 = (tab) => ["#c4a4ff", "#a4e4b8", "#a8c4f8"][tab];
  const chart = (tab) => sheet(760, 740, (g, w, h) => {
    const d = S.CHART.tabs[tab]; cutbox(g, 14, 14, w - 28, h - 28, 26); g.fillStyle = "rgba(10,8,16,.94)"; g.fill(); g.shadowColor = "#fff"; g.shadowBlur = 12; g.lineWidth = 5; g.strokeStyle = "#f4f4f4"; g.stroke(); g.shadowBlur = 0;
    ["#a884e0", "#6fb488", "#6f94d0"].forEach((c, i) => { g.fillStyle = c; g.globalAlpha = i === tab ? 1 : .55; g.beginPath(); g.roundRect ? g.roundRect(96 + i * 100, 36, 68, 68, 14) : g.rect(96 + i * 100, 36, 68, 68); g.fill(); g.globalAlpha = 1; g.strokeStyle = i === tab ? "#fff" : "#1a1424"; g.lineWidth = 5; g.beginPath(); const x = 96 + i * 100; if (i === 0) { g.arc(x + 34, 66, 13, 0, TAU); for (const s of [-1, 1]) { g.moveTo(x + 34 + s * 20, 66); g.lineTo(x + 34 + s * 28, 66); } } else if (i === 1) { g.moveTo(x + 28, 48); g.lineTo(x + 28, 78); g.arc(x + 34, 84, 9, Math.PI * 1.2, Math.PI * 2.8); g.moveTo(x + 40, 78); g.lineTo(x + 40, 48); } else { g.moveTo(x + 12, 58); g.quadraticCurveTo(x + 24, 48, x + 34, 68); g.quadraticCurveTo(x + 44, 48, x + 56, 58); } g.stroke(); });
    g.fillStyle = c0(tab); g.font = `600 42px ${FONT}`; space(g, "2px"); g.fillText(d.name, w / 2 + 20, 146); space(g, "0px");
    const X = 96, Y = 182, A = w - 136, B = 450, c = ["#a884e0", "#6fb488", "#6f94d0"][tab], at = ([x, y]) => [X + x * A, Y + B - y * B]; g.fillStyle = c; g.globalAlpha = 1; g.fillStyle = ["#7c5a78", "#46684e", "#46587c"][tab]; g.fillRect(X, Y, A, B); g.globalAlpha = 1; g.fillStyle = tab ? c : "#b8a8ee"; g.beginPath(); g.moveTo(X, Y + B); for (const p of d.points) g.lineTo(...at(p)); g.lineTo(X + A, Y + B); g.fill(); g.strokeStyle = "#3a3454"; g.lineWidth = 6; g.beginPath(); for (const p of d.points) g.lineTo(...at(p)); g.stroke(); g.lineWidth = 2; g.strokeStyle = "rgba(20,14,34,.7)"; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(X + A * i / 4, Y); g.lineTo(X + A * i / 4, Y + B); g.stroke(); }
    ["#3cc84c", "#e8b428", "#e8203c"].forEach((q, i) => { g.fillStyle = q; g.beginPath(); g.arc(56, [230, 406, 584][i], 21, 0, TAU); g.fill(); g.fillStyle = "#0c0a12"; g.font = `600 ${d.unit[i].length > 3 ? 14 : 19}px ${FONT}`; g.fillText(d.unit[tab === 1 ? 2 - i : i], 56, [231, 407, 585][i]); }); g.fillStyle = "#f0ecf8"; g.font = `600 24px ${FONT}`; ["20:00", "20:15", "20:30", "20:45", "21:00"].forEach((s, i) => g.fillText(s, clamp(X + A * i / 4, X + 14, X + A - 14), 670));
  });
  /* the frame of a damaged desktop, with a piece broken off */
  const damaged = (c) => sheet(420, 640, (g) => { const edge = [[28, 8], [318, 8], [334, 24], [334, 236], [306, 262], [330, 300], [300, 352], [322, 392], [322, 520], [306, 540], [28, 540], [12, 524], [12, 24]]; g.beginPath(); edge.forEach((p) => g.lineTo(...p)); g.closePath(); g.fillStyle = c + "66"; g.fill(); g.shadowColor = c; g.shadowBlur = 16; g.strokeStyle = c; g.lineWidth = 9; g.stroke(); g.beginPath(); for (const p of [[352, 270], [392, 196], [404, 250], [372, 330], [392, 396], [352, 408], [340, 340]]) g.lineTo(...p); g.closePath(); g.lineWidth = 6; g.stroke(); g.shadowBlur = 0; g.fillStyle = "#e01838"; g.font = `600 42px ${FONT}`; g.fillText("Damaged", 172, 70); g.fillText("desktop", 172, 118); g.fillStyle = "#fff"; g.beginPath(); g.roundRect ? g.roundRect(92, 176, 160, 160, 30) : g.rect(92, 176, 160, 160); g.fill(); g.fillStyle = "#d84058"; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (i % 6 === 0 || j % 6 === 0 || hash(i * 3 + j * 11) > .72) g.fillRect(109 + i * 18, 193 + j * 18, 18, 18); g.fillStyle = "#fff"; g.fillRect(142, 218, 60, 76); g.fillStyle = "#d84058"; g.font = `600 76px ${FONT}`; g.fillText("?", 172, 260); });
  const badge = (letter, c) => sheet(256, 256, (g) => { g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(128 + Math.sin(i / 6 * TAU) * 108, 128 - Math.cos(i / 6 * TAU) * 108); g.closePath(); g.stroke(); g.fillStyle = c; g.font = `400 128px ${FONT}`; g.fillText(letter, 128, 136); });
  const open = () => sheet(300, 180, (g) => { cutbox(g, 12, 12, 276, 156, 26); g.fillStyle = "rgba(10,14,16,.8)"; g.fill(); g.shadowColor = "#fff"; g.shadowBlur = 12; g.strokeStyle = "#fff"; g.lineWidth = 6; g.stroke(); g.fillStyle = "#fff"; g.font = `400 66px ${FONT}`; g.fillText("Open", 150, 94); });
  /* each panel is drawn the first time that it is in view, and all of them again when the typeface has come */
  const SHEETS = { kitchen: () => sign("KITCHEN", "#9fe8b0"), workshop: () => sign("WORKSHOP", "#f0b070"), lamp: () => sign("LAMP ROOM", "#b48cf0"), hall: () => sign("HALL", "#a8e4f8", 420), on: () => sign("LAMP ON", "#a8f0d0", 460), off: () => sign("LAMP OUT", "#ff3048", 460), open, alert0: () => alert(false), alert1: () => alert(true) };
  for (let i = 0; i < 3; i++) SHEETS["chart" + i] = () => chart(i);
  for (const id of S.IDS) { SHEETS["desk-" + id] = () => damaged(S.PEOPLE[id].tint); SHEETS["badge-" + id] = () => badge(S.PEOPLE[id].name[0], S.PEOPLE[id].tint); }
  let fresh = new Set();
  function panel(name) { if (!fresh.has(name)) { fresh.add(name); upload(SHEETS[name](), name); } return tex[name]; }
  function paint() { version++; fresh = new Set(); }

  function target(old) { if (old) { gl.deleteFramebuffer(old.f); gl.deleteTexture(old.t); if (old.r) gl.deleteRenderbuffer(old.r); } const w = Math.max(16, Math.round(W / 4)), h = Math.max(16, Math.round(H / 4)), t = gl.createTexture(), f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, r, w, h }; }

  /* things first, walls last: what a table hides is then not worked out */
  const nearFirst = (v) => { const o = new Float32Array(v.length); for (let i = 0; i < v.length; i += 30) o.set(v.subarray(i, i + 30), v.length - 30 - i); return o; };
  function setup() {
    on = 0; tex = {}; glowA = glowB = null; P = { solid: program(VS, SOLID, [["p", 3], ["n", 3], ["c", 3], ["m", 1]]), fig: program(FV, FIG, [["p", 3], ["n", 3], ["z", 1]]), line: program(LV, LF, [["p", 3], ["c", 4]]), tex: program(TV, TF, [["p", 3], ["uv", 2]]), post: program(QV, QF, [["p", 2]]) };
    const h = window.HOUSE.build(); rooms = Object.entries(h.rooms).map(([name, v]) => ({ name, n: v.length / 10, b: stat(nearFirst(v)), L: window.HOUSE.LIGHTS[name === "door" ? "hall" : name], amb: window.HOUSE.AMBIENT[name] })); shadows(h.shade); quad = stat(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); dyn = gl.createBuffer(); body = { v: gl.createBuffer(), i: gl.createBuffer(), n: 0 }; paint(); W = H = 0;
  }
  function init(el) {
    canvas = el; try { gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" }); } catch { gl = null; } if (!gl) return false;
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener("webglcontextrestored", () => { lost = false; setup(); }); setup(); return true;
  }

  /* ---------- the eye ---------- */
  function camera(me, w, h, eye = C.EYE) {
    const as = w / h, wide = Math.tan(32 * Math.PI / 180), ty = as < 1.12 ? Math.min(1.35, wide / as) : Math.tan(30 * Math.PI / 180), sa = Math.sin(me.a), ca = Math.cos(me.a), sp = Math.sin(me.p), cp = Math.cos(me.p), F = [sa * cp, sp, -ca * cp], R = [ca, 0, sa], U = [-sa * sp, cp, ca * sp], E = [me.x, eye, -me.y], n = .06, f = 130, d = (a) => -(a[0] * E[0] + a[1] * E[1] + a[2] * E[2]), sx = 1 / (ty * as), sy = 1 / ty, k = (f + n) / (f - n), q = 2 * f * n / (f - n);
    return { F, R, U, E, ty, as, w, h, m: new Float32Array([R[0] * sx, U[0] * sy, F[0] * k, F[0], R[1] * sx, U[1] * sy, F[1] * k, F[1], R[2] * sx, U[2] * sy, F[2] * k, F[2], d(R) * sx, d(U) * sy, d(F) * k - q, d(F)]) };
  }
  /* plan point and height to px of the canvas; null when it is behind */
  function project(x, y, h) { if (!cam) return null; const p = [x - cam.E[0], h - cam.E[1], -y - cam.E[2]], z = p[0] * cam.F[0] + p[1] * cam.F[1] + p[2] * cam.F[2]; if (z < .1) return null; const u = p[0] * cam.R[0] + p[2] * cam.R[2], v = p[0] * cam.U[0] + p[1] * cam.U[1] + p[2] * cam.U[2]; return [cam.w * (.5 + u / z / cam.ty / cam.as / 2), cam.h * (.5 - v / z / cam.ty / 2), z]; }
  /* px of the canvas to the floor */
  function ground(px, py) { if (!cam) return null; const u = (px / cam.w * 2 - 1) * cam.ty * cam.as, v = (1 - py / cam.h * 2) * cam.ty, d = [0, 1, 2].map((i) => cam.F[i] + cam.R[i] * u + cam.U[i] * v); if (d[1] > -.05) return null; const k = -cam.E[1] / d[1]; return [cam.E[0] + d[0] * k, -(cam.E[2] + d[2] * k)]; }

  /* ---------- lists of the moment ---------- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l); };
  function ribbon(out, pts, width, c, pull = .02) {
    for (let i = 0; i < pts.length - 1; i++) { let [a, b] = [pts[i], pts[i + 1]]; const v = [cam.E[0] - a[0], cam.E[1] - a[1], cam.E[2] - a[2]], d = Math.hypot(...v), w = Math.max(width, d * .0011), s = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], v)).map((q) => q * w), k = pull / d, t = v.map((q) => q * k); a = a.map((q, j) => q + t[j]); b = b.map((q, j) => q + t[j]); const A = [a[0] - s[0], a[1] - s[1], a[2] - s[2]], B = [a[0] + s[0], a[1] + s[1], a[2] + s[2]], D = [b[0] - s[0], b[1] - s[1], b[2] - s[2]], G = [b[0] + s[0], b[1] + s[1], b[2] + s[2]]; for (const p of [A, B, G, A, G, D]) out.push(p[0], p[1], p[2], ...c); }
  }
  /* the helper: a ring of nine flat pieces, three faces each, that turns */
  function helper(out, h, time, talk) {
    const n = 9, R = .215, r = .046, a0 = Math.atan2(h.y + cam.E[2], cam.E[0] - h.x) * -1 + Math.PI / 2 + Math.PI + Math.sin(time * .45) * .55, sa = Math.sin(a0), ca = Math.cos(a0), at = (i, j) => { const u = i / n * TAU, v = j / 3 * TAU + .5, q = R + Math.cos(v) * r * 1.5 * (1 + talk * .25 * Math.sin(time * 9 + i * 2)), X = Math.sin(u) * q, Y = Math.cos(u) * q, Z = Math.sin(v) * r; return [h.x + X * ca - Z * sa, h.h + Y + Math.sin(time * .9) * .015, -(h.y + X * sa + Z * ca)]; };
    const list = []; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], m = [0, 1, 2].map((k) => (q[0][k] + q[2][k]) / 2); list.push({ q, d: Math.hypot(m[0] - cam.E[0], m[1] - cam.E[1], m[2] - cam.E[2]) }); } list.sort((a, b) => b.d - a.d);
    for (const { q } of list) { const N = unit(cross(q[1].map((v, k) => v - q[0][k]), q[3].map((v, k) => v - q[0][k]))), l = Math.abs(N[0] * .5 + N[1] * .75 + N[2] * .42); const tone = (p) => { const k = clamp((p[1] - h.h) / .36 * .5 + .5) * .55 + l * .45; return [mix(.1, .76, k), mix(.5, .98, k), mix(.52, .9, k), .8]; }; for (const p of [q[0], q[1], q[2], q[0], q[2], q[3]]) out.push(...p, ...tone(p)); }
    const c = [.86, 1, .96, .95]; for (let i = 0; i < 5; i++) { const x = (i - 2) * .042, l = [.03, .06, .085, .05, .025][i] * (talk ? .6 + .9 * Math.abs(Math.sin(time * 11 + i * 1.7)) : .35); ribbon(out, [[h.x + x * ca, h.h - l, -(h.y + x * sa)], [h.x + x * ca, h.h + l, -(h.y + x * sa)]], .008, c, 0); }
    for (let i = 0; i < n; i++) ribbon(out, [at(i, 0), at(i + 1, 0)], .004, [.86, 1, .96, .9], 0);
  }
  /* what the recording keeps of the lamp and of the birds */
  function night(out, st) {
    const t = st.t, off = t - S.OUT, lit = clamp(1 - off * 1.6), X = 7, Y = 2.9, a = st.calm ? .9 : t * .5; const push = (p, c) => out.push(p[0], p[2], -p[1], ...c);
    if (lit > 0) for (const s of [0, Math.PI]) { const d = [Math.sin(a + s), Math.cos(a + s)], n = [d[1], -d[0]], wall = d[0] < 0 ? (X - 3.45) / -d[0] : 99, R = Math.abs(Y - 2.9 + d[1] * wall) < 3.6 ? Math.min(26, wall) : 26; for (const [w, k] of [[.05, .05], [.11, .035], [.18, .022]]) for (const e of [-1, 1]) { const c0 = [1, .97, .84, k * lit], c1 = [1, .97, .84, 0]; push([X + d[0] * .7, Y + d[1] * .7, 1.85 + e * .5], c0); push([X + d[0] * .7 + n[0] * e * .3, Y + d[1] * .7 + n[1] * e * .3, 1.85], c0); push([X + d[0] * R + n[0] * e * w * R, Y + d[1] * R + n[1] * e * w * R, 2.2], c1); push([X + d[0] * .7, Y + d[1] * .7, 1.85 - e * .5], c0); push([X + d[0] * .7 - n[0] * e * .3, Y + d[1] * .7 - n[1] * e * .3, 1.85], c0); push([X + d[0] * R, Y + d[1] * R, 2.2 + e * w * R * .7], c1); } }
    const away = Math.max(0, off - 4); for (let i = 0; i < 70; i++) { const q = i / 70 * TAU + (st.calm ? 0 : t * (.5 + hash(i) * .35)) * (i % 5 ? 1 : -1), r = 5.6 + hash(i * 3) * 6 + away * (1.2 + hash(i * 7) * 1.5), z = .9 + hash(i * 5) * 3.6 + Math.sin(t * .8 + i) * .3 + away * .35, x = X + Math.sin(q) * r, y = Y + Math.cos(q) * r; if (C.zoneOf(x, y) || (x < 3.3 && z < 4.4) || away > 14) continue; const tx = Math.cos(q), ty = -Math.sin(q), f = st.calm ? .4 : Math.sin(t * 13 + i * 2.1), s = .15, k = clamp(1 - away / 14) * .85, c = [.8, .95, 1, k]; for (const e of [-1, 1]) { push([x + tx * s * .5, y + ty * s * .5, z], c); push([x - tx * s * .4, y - ty * s * .4, z], c); push([x + Math.sin(q) * e * s * 1.4, y + Math.cos(q) * e * s * 1.4, z + f * s * .9], [.5, .8, 1, k * .7]); } }
  }
  const SHAFTS = [[.42, 6.95, 2.46, .2, 1.0], [1.17, 7.9, 2.46, .2, 1.0], [-2.2, 9.3, 2.42, .2, .8], [-7.9, 5.45, 1.92, .22, .4], [-9.4, 2.4, 2.36, .14, .4]];
  function shafts(out) { for (const [x, y, h, r, k] of SHAFTS) { const dx = cam.E[0] - x, dz = cam.E[2] + y, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, c = [1, .97, .88]; for (const e of [-1, 1]) for (const [a, b, ka] of [[0, 1, .2]]) { const T = [x, h, -y], Te = [x + nx * e * r, h, -y + nz * e * r], B = [x, .3, -y], Be = [x + nx * e * 1.15, .3, -y + nz * e * 1.15]; for (const [p, q] of [[T, ka * k], [Te, ka * k * .3], [Be, 0], [T, ka * k], [Be, 0], [B, .012 * k]]) out.push(...p, ...c, q); } } }

  /* a panel: its middle, the way it looks, its size */
  const board = (name, x, y, h, a, w, hh, o = {}) => ({ name, x, y, h, a, w, hh, tint: [1, 1, 1], k: 1, lean: 0, ...o, d: Math.hypot(x - cam.E[0], h - cam.E[1], y + cam.E[2]) });
  function boards(st, figs) {
    const l = [board("kitchen", -2.72, 1.7, 2.68, Math.PI / 2, 1.15, .27), board("hall", -3.66, 1.7, 2.68, -Math.PI / 2, .75, .27), board("workshop", 0, 5.72, 2.72, Math.PI, 1.15, .27), board("hall", 0, 6.68, 2.72, 0, .75, .27), board("lamp", 2.72, 3.2, 2.68, -Math.PI / 2, 1.15, .27), board("hall", 3.68, 3.2, 2.68, Math.PI / 2, .75, .27)];
    if (!st.open) l.push(board("open", 3.1, 3.2, 1.36, -Math.PI / 2, .44, .264));
    if (st.on) { l.push(board(st.t < S.OUT ? "on" : "off", 2.86, 5.35, 2.02, -Math.PI / 2, .62, .2), board(st.t < S.OUT ? "on" : "off", -3.56, 4.3, 2.36, -Math.PI / 2, .62, .2), board(st.t < S.OUT ? "on" : "off", 1.9, 6.52, 2.36, 0, .62, .2)); const A = S.ALERT, K = S.CHART; if (st.t >= A.from) l.push(board(st.t >= A.fuse ? "alert1" : "alert0", A.x, A.y, A.h, A.a * Math.PI / 180, A.wide, A.wide * 900 / 640, { k: clamp((st.t - A.from) * 2) })); if (st.t >= K.from) l.push(board("chart" + st.tab, K.x, K.y, K.h, K.a * Math.PI / 180, K.wide, K.wide * 740 / 760, { k: clamp((st.t - K.from) * 2) }));
      for (const f of figs) { l.push({ ...board("badge-" + f.id, f.m.tag[0], -f.m.tag[2], f.m.tag[1], f.p.a + Math.PI, .36, .36), k: .9 * (1 - st.talk[f.id] * .5) }); if (st.desks.includes(f.id)) { const a = Math.atan2(cam.E[0] - f.p.x, -cam.E[2] - f.p.y), q = a - .5; l.push(board("desk-" + f.id, f.p.x + Math.sin(q) * .5, f.p.y + Math.cos(q) * .5, f.m.head[1] - .02, a + .3, .52, .792, { k: st.near === f.id ? 1 : .82, tint: st.near === f.id ? [1.25, 1.25, 1.25] : [1, 1, 1] })); } } }
    return l.sort((a, b) => b.d - a.d);
  }
  function plane(b) { const r = [Math.cos(b.a) * -1, Math.sin(b.a)], w = b.w / 2, h = b.hh / 2, p = (s, t) => [b.x + r[0] * s * w, b.h + t * h, -(b.y + r[1] * s * w)], o = []; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(...p(s, t), (s + 1) / 2, (t + 1) / 2); return new Float32Array(o); }

  const send = (list) => { gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, list instanceof Float32Array ? list : new Float32Array(list), gl.DYNAMIC_DRAW); };
  function lines(list, k = 1) { if (!list.length) return; send(list); const u = use(P.line, dyn); gl.uniformMatrix4fv(u.vp, false, cam.m); gl.uniform1f(u.k, k); gl.drawArrays(gl.TRIANGLES, 0, list.length / 7); }

  const inFront = (b) => { const d = [b.x - cam.E[0], b.h - cam.E[1], -b.y - cam.E[2]], z = d[0] * cam.F[0] + d[1] * cam.F[1] + d[2] * cam.F[2], x = d[0] * cam.R[0] + d[2] * cam.R[2]; return z > -b.w && Math.abs(x) < Math.max(0, z) * cam.ty * cam.as + b.w; };
  /* one picture of everything; glow = only the light */
  function pass(st, figs, list, glow) {
    let u = use(P.solid); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u.vp, false, cam.m); gl.uniform3fv(u.eye, cam.E); gl.uniform1f(u.glow, glow ? 1 : 0); if (u.time) gl.uniform1f(u.time, st.time); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.ao); gl.uniform1i(u.ao, 0);
    for (const r of st.rooms) { use(P.solid, r.b); gl.uniform3f(u.shift, 0, 0, r.name === "door" ? -st.door * 1.42 : 0); gl.uniform3fv(u.amb, r.amb); gl.uniform4fv(u.L, r.L.flatMap(([x, y, h, d]) => [x, h, -y, d])); gl.uniform3fv(u.Lc, r.L.flatMap((l) => l.slice(4))); gl.drawArrays(gl.TRIANGLES, 0, r.n); }
    gl.enable(gl.BLEND);
    if (!glow) { gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); const o = []; shafts(o); lines(o); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    for (const f of figs) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (!glow && !st.shard) lines(f.lines, .3);
      u = use(P.fig, null); gl.bindBuffer(gl.ARRAY_BUFFER, body.v); gl.bufferData(gl.ARRAY_BUFFER, f.m.verts, gl.DYNAMIC_DRAW); use(P.fig, body.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, body.i); if (!body.n) { const t = window.BODY.triangles(f.m.parts); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t, gl.STATIC_DRAW); body.n = t.length; }
      gl.uniformMatrix4fv(u.vp, false, cam.m); gl.uniform3fv(u.eye, cam.E); gl.uniform3fv(u.tint, f.tint); gl.uniform1f(u.talk, st.talk[f.id]); gl.uniform1f(u.held, st.held); gl.uniform1f(u.seed, f.tint[1] * 7); gl.uniform1f(u.glow, glow ? 1 : 0); gl.uniform1f(u.shard, st.shard ? 1 : 0);
      if (glow) gl.depthMask(true); else if (!st.shard) { gl.depthMask(true); gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0); gl.colorMask(true, true, true, true); gl.depthMask(false); }
      if (glow) gl.blendFunc(gl.ONE, gl.ZERO); gl.drawElements(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (!st.shard) lines(f.lines, (glow ? .8 : 1) * (1 - st.talk[f.id] * (1 - st.held)));
    }
    gl.depthMask(false); if (st.on) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); const o = []; night(o, st); lines(o, glow ? .2 : 1); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const q = []; helper(q, st.helper, st.calm ? 1 : st.time, st.talk.warden); lines(q, glow ? .45 + st.talk.warden * .4 : 1); }
    for (const b of list) { if (!inFront(b)) continue; const t = panel(b.name); send(plane(b)); u = use(P.tex, dyn); gl.uniformMatrix4fv(u.vp, false, cam.m); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u.t, 0); gl.uniform4f(u.k, ...(glow ? b.tint.map((q) => q * .3) : b.tint), b.k); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.depthMask(true);
  }
  function post(mode, texture, o = {}) { const u = use(P.post, quad); gl.disable(gl.DEPTH_TEST); if (texture) gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(u.t, 0); gl.uniform1f(u.mode, mode); gl.uniform2f(u.d, ...(o.d ?? [0, 0])); gl.uniform2f(u.size, W, H); gl.uniform1f(u.amount, o.amount ?? 1); gl.uniform1f(u.time, o.time ?? 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  function size() { const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, 1.75) * scale; return [Math.max(2, Math.round(w * d)), Math.max(2, Math.round(h * d)), w, h]; }
  function draw(st) {
    const [w, h, cw, ch] = size(); cam = camera(st.me, cw || 2, ch || 2, st.eye); if (!gl || lost || gl.isContextLost()) return;
    if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; glowA = target(glowA); glowB = target(glowB); st.keep = false; }
    /* only what can be seen: rooms, the nearest first, and people in them. Looking up or down, the view is wider on the plan */
    const wide = Math.min(Math.PI, Math.atan(cam.ty * cam.as) + .06 + Math.abs(st.me.p) * 1.2), here = C.seen(st.me.x, st.me.y, st.me.a, wide, true), first = C.zoneOf(st.me.x, st.me.y) ?? "hall", rank = (q) => q.name === first ? 0 : q.name === "door" ? 1 : q.name === "hall" ? 2 : 3;
    st.rooms = rooms.filter((q) => q.name === "door" || here.has(q.name)).sort((a, b) => rank(a) - rank(b));
    const inView = (f) => { const u = (f.p.x - cam.E[0]) * cam.R[0] + (-f.p.y - cam.E[2]) * cam.R[2]; return Math.abs(u) < Math.max(0, f.f) * cam.ty * cam.as * 1.15 + 1.1; };
    const figs = st.figures ? S.IDS.map((id) => { const p = C.person(id, st.pose), f = (p.x - cam.E[0]) * cam.F[0] + (-p.y - cam.E[2]) * cam.F[2]; return { id, p, f, d: Math.hypot(p.x - cam.E[0], p.y + cam.E[2]) }; }).filter((f) => f.f > -1 && here.has(f.p.zone) && inView(f)).sort((a, b) => b.d - a.d).map((f) => { const who = S.PEOPLE[f.id], tint = rgb(who.tint), m = window.BODY.make(who, f.p, { t: st.pose, talk: st.talk[f.id] }), ls = [], c = [...tint.map((q) => mix(q, 1, .62 - st.held * .3)), .95]; if (!st.shard) for (const l of m.lines) ribbon(ls, l, .0032 + st.held * .0012, c); return { ...f, m, tint, lines: ls }; }) : [];
    const list = boards(st, figs);
    if (!st.keep) { gl.bindFramebuffer(gl.FRAMEBUFFER, glowA.f); gl.viewport(0, 0, glowA.w, glowA.h); pass(st, figs, list, true); gl.disable(gl.BLEND);
    for (const k of [1, 2.2]) { gl.bindFramebuffer(gl.FRAMEBUFFER, glowB.f); gl.viewport(0, 0, glowB.w, glowB.h); post(0, glowA.t, { d: [k / glowA.w, 0] }); gl.bindFramebuffer(gl.FRAMEBUFFER, glowA.f); post(0, glowB.t, { d: [0, k / glowA.h] }); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); pass(st, figs, list, false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); post(1, glowA.t, { amount: 1.05 }); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (st.grain > 0) post(2, null, { amount: st.grain, time: st.time }); if (st.blocks > 0) post(3, null, { amount: st.blocks, time: st.time }); gl.disable(gl.BLEND);
  }
  window.VIEW = { init, draw, project, ground, paint, ring, wrap, get version() { return version; }, get ok() { return !!gl && !lost; }, get scale() { return scale; }, set scale(v) { scale = v; } };
})();
