"use strict";
/* The lit things of the panel, in WebGL: four glass spheres, two tapes on drums, and flat lamps. Every sphere is worked out
   for each pixel: the look goes into the glass, bends, and meets a ball, a cage or a ring that turns inside.
   Measures are in parts of the outer edge of the rim (1), taken from the reference pictures. */
const GLASS = (() => {
  const VERT = `attribute vec2 a; uniform vec4 box; uniform vec2 ext; varying vec2 p; void main(){ p=a*ext; gl_Position=vec4(box.xy+a*box.zw,0.,1.); }`;
  const HEAD = `precision highp float; varying vec2 p; uniform float px,burn; uniform vec3 ink,mid,lit,mark,wash,red; uniform vec2 eye; uniform sampler2D atlas,grain;
const float PI=3.14159265;
float on(float d){ return clamp(.5-d/px,0.,1.); }
float seg(vec2 q,vec2 a,vec2 b){ vec2 u=q-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
vec3 tone(float l){ l=clamp(l,0.,1.2); return l<.5?mix(ink,mid,l*2.):mix(mid,lit,l*2.-1.); }
vec3 pale(float l){ return mix(ink,lit,clamp(l,0.,1.1)); }
vec3 dark(float y,float g){ return ink*(1.05+.5*g)+vec3(.018,.024,.032)*(.6+.8*g)*smoothstep(-.3,.8,y)+mid*(.10+.22*g)*smoothstep(.15,-.8,y); }
vec2 rot(vec2 q,float a){ float c=cos(a),s=sin(a); return vec2(c*q.x-s*q.y,s*q.x+c*q.y); }
float cell(float n,vec2 q){ float k=smoothstep(.5,.45,abs(q.x))*smoothstep(.5,.45,abs(q.y)); if(k<=0.) return 0.; return k*texture2D(atlas,(vec2(mod(n,4.),floor(n/4.+.01))+clamp(vec2(q.x+.5,.5-q.y),.02,.98))/4.).r; }
float sgn(float n,vec2 q){ return cell(mod(floor(n+.5),12.),q); }
void done(vec3 c,float R){
  float r=length(p),k=min(r/R,1.),nz=sqrt(1.-k*k); vec4 g=texture2D(grain,p*.42+.31),h=texture2D(grain,p*.95+eye*.05);
  c*=.8+.4*g.b; c+=mark*h.g*(.035+.05*burn)*(.3+k); c*=1.-h.r*.35;
  c=1.-(1.-min(c,1.))*(1.-wash*burn*(.74+.26*nz)*(.80+.34*g.b));
  vec2 u=p/R; c+=vec3(.55,.68,.8)*smoothstep(.17,.1,abs(u.x+.46+u.y*.28))*smoothstep(.19,.12,abs(u.y-.52+u.x*.2))*.09;
  float star=dot(u-vec2(.82,.07),u-vec2(.82,.07)); c+=mix(vec3(1.,.8,.5),lit,.6)*(exp(-star*420.)*.8+exp(-star*40.)*.16)*(1.-burn);
  c+=(vec3(.09,.12,.15)+mid*.18)*pow(1.-nz,2.6); c*=1.-.65*smoothstep(.93,1.,k);
  float a=on(r-R),o=max(r-R,0.); vec3 halo=wash*((exp(-o*13.)*.16+exp(-o*5.)*.07)*(.75-.5*p.y/max(r,.01))+burn*.22*exp(-o*7.))*smoothstep(burn>.5?1.42:1.2,1.,r);
  gl_FragColor=vec4(mix(halo,c,a),a);
}
`;
  const FRAG = {
    /* A lit ring of marks and a band of twelve signs that turn over a dark well with the emblem */
    compass: `uniform float turn; void main(){ float R=.845; vec2 s=p-eye*.02; float r=length(s),an=atan(s.x,s.y)+turn; vec3 g=texture2D(grain,s*.6).rgb;
  vec3 c=dark(p.y,g.b)+mid*.05;
  if(r>=.71){ float k=floor(an/(PI/6.)+.5),da=(an-k*PI/6.)*r; c=mix(c,mark,sgn(k,vec2(da,r-.778)/.118)); c=mix(c,mid*1.3,on(abs(r-.838)-.002)*.8); }
  else if(r>.545){ float d=abs(r-.6275),q=an/(PI/36.),n=floor(q+.5),w=abs(q-n)*(PI/36.)*r; float l=.92+.16*g.b-.25*smoothstep(.055,.083,d); c=tone(l)+lit*.12;
    c=mix(c,ink,on(w-.0022)*step(abs(r-.63),mod(n,2.)<.5?.06:.026)); c=mix(c,mix(mid,red,.3),on(abs(r-.632)-.0016)*.8); }
  else { vec2 w=p-eye*.11; float q=length(w); c=dark(p.y*1.4,g.b)+mid*.20*smoothstep(.1,-.6,p.y)*(1.-smoothstep(.2,.55,q)); vec2 b=abs(w);
    float l=on(abs(q-.462)-.0022)*.7; l=max(l,on(max(min(b.x,b.y)-.0026,abs(q-.44)-.095))); l=max(l,on(abs(length(b-vec2(.40,.40))-.235)-.002)*.7*step(q,.462)*step(0.,w.y)); l=max(l,on(length(b-vec2(.17,.255))-.011)); l=max(l,on(length(b-vec2(.205,.185))-.007));
    c=mix(c,mark*.93,max(l,cell(12.,w/.82))); c*=1.-.9*smoothstep(.47,.545,r); }
  c*=1.-.6*on(abs(r-.71)-.004); c*=1.-.5*on(abs(r-.545)-.004); c+=lit*.5*exp(-abs(r-.545)*90.);
  c=mix(c,red,on(max(abs(p.x)-(.692-p.y)*.34,.572-p.y)));
  done(c,R); }`,
    /* A ball with a dark sky and a lit ground, behind a fixed needle and fixed wings */
    pitch: `uniform vec2 tilt; void main(){ float R=.815,r=length(p); vec3 c=ink; vec2 f=rot(p,tilt.x); vec3 g=texture2D(grain,p*.6+.17).rgb; vec2 q=(p-eye*.035)/.585; float rr=dot(q,q);
  if(rr<1.){ vec3 N=vec3(rot(q,tilt.x),sqrt(1.-rr)); N.yz=rot(N.yz,-tilt.y); float al=acos(clamp(N.z,-1.,1.)),ph=atan(N.x,abs(N.y)),e=px/.585; vec3 m=texture2D(grain,N.xy*.5+.5).rgb;
    float sky=on(-N.y*.585); float l=(.50-.25*m.r+.30*m.b)*(.30+.80*sqrt(1.-rr)+.22*N.x-.25*smoothstep(-.1,-.5,p.y)); c=mix(mix(tone(l+.06),pale(l),.6),dark(p.y*.6,m.b),sky);
    float w=max(.006,e*1.1),ln=0.; float k=al/.17; float circ=abs(k-floor(k+.5))*.17; if(k>.5&&k<7.5&&abs(ph)<.56) ln=clamp(1.-circ/w,0.,1.); ln=max(ln,clamp(1.-abs(al-.595)/w,0.,1.)); if(al<1.15) ln=max(ln,clamp(1.-abs(abs(ph)-.56)*sin(al)/w,0.,1.));
    c=mix(c,mark,ln*.55); float j=clamp(floor((al-.13)/.26),0.,3.); if(N.z>0.&&abs(ph)<.7){ vec2 u=vec2(N.x,(al-(j+1.)*.26)*sign(N.y))/(.25-.015*j); c=mix(c,mark,sgn(j+1.,u)*(N.y>0.?.95:.75)); }
    c=mix(c,ink,on(abs(N.y-.028)*.585-.010)*.75); c=mix(c,mark,on(abs(N.y)*.585-.004)*.85); c*=.45+.55*smoothstep(1.,.86,rr); }
  float ring=abs(r-.603); c+=lit*(exp(-ring*150.)*1.05+exp(-ring*24.)*.24)*(.62+.38*abs(p.y)/max(r,.01)); c+=vec3(.5,.1,.5)*exp(-abs(r-.622)*120.)*.12; c=mix(c,lit*.75,on(abs(r-.685)-.003)*.8);
  if(r>.695){ c=dark(p.y,g.b); float an=atan(f.x,f.y),day=on(f.y); c=mix(c,mix(tone(.98-.12*g.r)+lit*.14,mix(mid,lit,.55)*.8,smoothstep(.45,.0,-f.y/r)*.55),day*smoothstep(.695,.71,r)); float n=an/(PI/12.)+.5,k=floor(n+.5),w=abs(n-k)*(PI/12.)*r; float tall=mod(k+1.,3.)<.5?.115:.055; c=mix(c,mark,on(w-.0045)*step(r-.705,tall)*(1.-day)); c=mix(c,ink,on(abs(f.y)-.004)); }
  vec2 b=abs(p); vec3 iron=mix(ink,mid,.55); float wing=max(b.y-.0075,abs(b.x-.30)-.17); c*=1.-.6*on(max(abs(p.y+.02)-.006,abs(b.x-.30)-.17));
  float fork=min(seg(vec2(b.x,p.y),vec2(.13,-.005),vec2(.098,-.15)),seg(vec2(b.x,p.y),vec2(.098,-.15),vec2(0.,-.15)))-.007; c=mix(c,iron,on(fork)); c=mix(c,iron*1.2,on(max(b.x-.008,abs(p.y+.35)-.35))); c=mix(c,iron*.8,on(max(max(b.x-.075,abs(p.y+.755)-.045),b.x*.6+p.y+.735)));
  c=mix(c,red,on(wing)); c=mix(c,red*.9,on(max(b.x-.0065,abs(p.y+.01)-.022)));
  c=mix(c,mark*.6,on(max(abs(b.x-.066)-.0018,abs(p.y-.705)-.09))*.8); float ny=p.y; float need=ny>.632?b.x-.047*(.79-ny)/.158:b.x-.047*(ny-.553)/.079; need=max(need,max(ny-.79,.553-ny)); c=mix(c,red*(p.x>0.?1.12:.74)*(ny<.632?.82:1.),on(need*.9));
  done(c,R); }`,
    /* Three crossed rulers around a lit core. Red, green and blue bend a little differently: that makes the rainbow */
    cage: `uniform mat3 cage; float lum(vec3 d,vec3 q,float ior,out float rd,out float nm){ float R=.81; vec3 n=q/R,v=refract(d,n,1./ior); float b=dot(q,v),e=b*b-R*R+.60*.60; rd=0.; nm=0.; if(e<0.) return .05;
  vec3 N=cage*((q+v*(-b-sqrt(e)))/.60),a=abs(N); float m=min(a.x,min(a.y,a.z)),M=max(a.x,max(a.y,a.z)); vec2 o; float side;
  if(m==a.x){ o=N.yz; side=N.x; } else if(m==a.y){ o=N.zx; side=N.y; } else { o=N.xy; side=N.z; }
  float ph=atan(o.y,o.x),g=texture2D(grain,N.xy*.6+N.z*.37).b; vec3 z=vec3(N.xy,N.z);
  if(N.z>.9){ float al=length(N.xy),x=min(abs(N.x-N.y),abs(N.x+N.y))*.707; float e=max(.011,px); nm=clamp(1.5-abs(al-.135)/e*1.2,0.,1.); nm=max(nm,clamp(1.5-x/e*1.3,0.,1.)*step(al,.215)); }
  float w=.155; if(m<w){ float f=ph/(PI/48.),k=floor(f+.5),t=abs(f-k)*(PI/48.),big=mod(k,6.); float len=big<.5?.125:big==3.?.095:.07; float mk=clamp(1.5-t/max(.011,px*.9),0.,1.)*step(abs(side),len);
    float gk=floor(ph/(PI/8.)),gc=ph-(gk+.5)*PI/8.; vec2 u=vec2(gc,side)/.17; float hole=smoothstep(.09,.075,abs(gc)); mk*=1.-hole; mk=max(mk,sgn(gk+8.,u)); if(N.z>.9) mk*=smoothstep(.17,.22,length(N.xy)); mk*=step(w,a.x+a.y+a.z-m-M); 
    return max(.06+.10*g+.10*smoothstep(w-.012,w,m),mk*1.0); }
  float s=smoothstep(w,w+.05,m),core=smoothstep(.405,.415,m); float l=mix(.12,.84-.35*g*(1.-m)+.12*(1.-length(q)/R),s); float f=ph/(PI/30.),t=abs(f-floor(f+.5))*(PI/30.); l=mix(l,.1,clamp(1.4-t/max(.012,px),0.,1.)*smoothstep(.345,.355,m)*.85);
  l=mix(l,.17+.14*g,core); vec3 far=a-vec3(.57735); rd=clamp(1.4-length(far)/max(.028,px),0.,1.)*.9; return l; }
void main(){ float R=.81; vec2 u=p*min(1.,R*.999/max(length(p),.001)); vec3 q=vec3(u,sqrt(max(0.,R*R-dot(u,u)))),d=normalize(vec3(q.xy-eye*.35,q.z-5.5)); float far=dot(u,u); vec3 l,rd,nm;
  l.r=lum(d,q,1.21+.02*far,rd.r,nm.r); l.g=lum(d,q,1.23+.05*far,rd.g,nm.g); l.b=lum(d,q,1.25+.08*far,rd.b,nm.b);
  vec3 c=vec3(tone(l.r).r,tone(l.g).g,tone(l.b).b); c=mix(c,red,rd.g); c=mix(c,mark*1.05,nm); c*=1.-.72*smoothstep(.62,.79,length(p));
  float an=atan(p.x,p.y); float k=floor((an-PI/3.)/(PI*2./3.)+.5)*PI*2./3.+PI/3.; vec2 f=rot(p,k); vec2 b=vec2(abs(f.x),f.y);
  c=mix(c,red*.95,on(abs(b.x-.0085)-.0028)*step(abs(b.y-.54),.15)*.85); float s=min(seg(b,vec2(0.,.69),vec2(.056,.735)),min(seg(b,vec2(.056,.735),vec2(.047,.80)),seg(b,vec2(0.,.69),vec2(0.,.80)))); c=mix(c,mix(mid,mark,.45),on(s-.0045)*.85);
  done(c,R); }`,
    /* A ball with bands of numbers that slide under a wire */
    range: `uniform vec3 way; float strip(float lon,float at,float y,float y0,float y1,float h){ float f=lon/(PI/6.)+at,k=floor(f+.5); return sgn(k,vec2((f-k)*(PI/6.)*.56,y-(y0+y1)*.5)/h); }
float comb(float lon,float at,float n,float w){ float f=(lon/(PI/6.)+at)*n,k=floor(f+.5); return clamp((w-abs(f-k))*(PI/6.)/n/max(px*1.4,.004)+.5,0.,1.); }
void main(){ float R=.815,r=length(p); vec3 g=texture2D(grain,p*.6+.4).rgb; vec3 c=dark(p.y,g.b); vec2 q=(p-eye*.04)/.56; float rr=dot(q,q);
  if(rr<1.){ vec3 N=vec3(q,sqrt(1.-rr)); float y=q.y*.56,lon=atan(N.x,N.z),sh=(.25+.8*N.z); float up=y-.022*q.x; vec3 m=texture2D(grain,vec2(lon*.16,N.y*.5)+.3).rgb;
    if(up>.205+.05*smoothstep(-.6,.9,q.x)){ c=pale((.03+.50*m.b*m.b)*smoothstep(.56,.26,y)); }
    else if(up>.182){ c=tone(.10); c=mix(c,mark*.9,comb(lon,way.y,12.,.26)*sh); }
    else if(up>.135){ c=tone(.05); c=mix(c,mark,comb(lon,way.y,1.,.03)*step(.155,up)); c=mix(c,mark,strip(lon-.075,way.y,up,.135,.178,.056)*sh); }
    else if(y>.004){ float f=lon/(PI/6.)+way.x; f-=12.*floor((f+4.)/12.); float close=on(max(f-1.,-4.-f)*.2); c=mix(pale(.74-.35*m.r+.2*m.b)*(.40+.6*sh),red*(.72-.35*m.r)*(.35+.65*sh),close); float s=strip(lon,way.x,y,.004,.122,.108); c=mix(c,mix(ink,mark,close*.85),s); c=mix(c,mix(ink,mark,close*.85),comb(lon,way.x,4.,.05)*step(.108,up)); }
    else if(y>-.012){ float f=lon/(PI/6.)*4.+way.x*4.; c=mix(ink,vec3(.92,.76,.16)*lit,step(.5,fract(f)))*sh; }
    else if(y>-.155){ c=tone(.045); c=mix(c,mark,strip(lon,way.z,y,-.012,-.115,.098)*sh); c=mix(c,mark*.7,comb(lon,way.z,6.,.10)*step(y,-.122)*sh); }
    else if(y>-.25+.02*q.x){ c=pale(.8-.2*m.r)*sh; c=mix(c,ink,comb(lon,way.x,24.,.24)*step(-.225+.02*q.x,y)*.8); c=mix(c,ink,comb(lon,way.x,2.,.05)*.6); }
    else { float l=(.95-.2*m.b)*(.08+.92*N.z)*(1.+.4*q.x); c=mix(tone(l),pale(l),.55); } c*=smoothstep(1.,.80,rr)*.92+.08; }
  else { float a=atan(p.x,p.y)/(PI/75.),w=abs(a-floor(a+.5))*(PI/75.)*r; float k=mod(floor(a+.5),5.); c=mix(c,mark*.75,on(w-.0022)*on(abs(r-.705)-(k<.5?.03:.02))*.75); c=mix(c,mid,on(abs(r-.672)-.002)*.4); }
  float x=p.x-eye.x*.10; vec3 wire=mix(red,mark*.85,smoothstep(-.12,.35,p.y)); c*=1.-.5*on(abs(x-.012)-.006); c=mix(c,wire,on(abs(x)-.0055)); c=mix(c,mix(ink,mid,.7)+.06*p.x/.02,on(max(abs(x)-.024,abs(abs(p.y)-.775)-.035)));
  done(c,R); }`,
    /* A strip on a drum. p.y is 1 at the ends; the window is a lens that moves with the rise */
    tape: `uniform float value,lens,wide; float text(float n,vec2 q,float h){ return sgn(n,q/h); }
void main(){ float W=wide,y=p.y,x=p.x; float half_=.215,l=lens,in_=on(abs(y-l)-half_)*on(abs(x)-W*1.16); float zoom=mix(1.,.72,in_); float yy=(y-l)*zoom+l; vec2 q=vec2(x*mix(1.,.86,in_),yy);
  float th=asin(clamp(q.y*.80,-.99,.99)),t0=asin(clamp(l*.80,-.99,.99)); float v=value+(th-t0)*2.95,k=floor(v+.5),e=.36,fy=(v-k)*e; vec3 g=texture2D(grain,vec2(x,y*.7+value*.12)).rgb;
  float bend=cos(th)*.06-.045; float xx=q.x-bend*W*0.; float s=v*6.,sk=floor(s+.5),sw=abs(s-sk)/6.*e; float big=step(abs(mod(sk+.5,6.)-.5),.4);
  float m=0.; m=max(m,on(sw-.0075)*step(-W*.98,xx)*step(xx,-W*(big>.5?.62:.78))); m=max(m,on(sw-.0075)*step(xx,W*.86)*step(W*(big>.5?.66:.70),xx)); m=max(m,on(abs(xx)-.007)); m=max(m,on(abs(xx-W*.95)-W*.05)*smoothstep(-1.,-.1,y)*.9);
  m=max(m,text(k,vec2(xx+W*.38,fy),.155)); if(v>-.5){ m=max(m,text(k,vec2(xx-W*.20,fy),.125)); m=max(m,text(0.,vec2(xx-W*.38,fy),.10)); m=max(m,text(0.,vec2(xx-W*.55,fy),.10)); } if(v<-.02) m*=.0;
  vec3 c=ink*(1.+.8*g.b)+mark*g.g*.06; c=mix(c,mark,m*(.92-.3*g.r)); c*=.6+.4*smoothstep(1.02,.6,abs(y));
  if(in_>0.){ vec3 h=c*1.05+mix(mid,vec3(.46,.48,.48),.75)*(.36+.22*g.b)*(1.-.5*abs(y-l)/half_); h*=1.-.6*g.r*step(.3,g.r); h+=vec3(.35)*exp(-abs(y-l-half_*.86)*60.)*.4; c=mix(c,h,in_); }
  float edge=on(abs(abs(y-l)-half_)-.009)*on(abs(x)-W*1.16); c=mix(c,ink*.5,edge); float a=max(on(max(abs(x)-W,abs(y)-1.)),in_); vec3 halo=wash*exp(-max(max(abs(x)-W,abs(y)-1.),0.)*11.)*.13*(1.-.6*step(x,0.))*smoothstep(1.12,1.,abs(y));
  gl_FragColor=vec4(mix(halo,c,a),a); }`,
    /* Lamps, keys and the strip above the panel. what: 0 lamp, 1 strip */
    flat: `uniform float what,slide,wide,power; uniform vec3 hue; void main(){ float W=wide; vec2 b=abs(p)-vec2(W,1.)+.06; float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.06; vec3 g=texture2D(grain,p*vec2(.12,.2)+slide*.0+hue.xy).rgb; vec3 c;
  if(what<.5){ float u=p.x/W; c=hue*(.80+.3*g.b-.12*smoothstep(.2,1.,abs(p.y))); c*=1.-.10*step(.93,fract(u*1.5+.25)); c=mix(c,vec3(1.),.22*exp(-u*u*3.)); c=mix(hue*.05+.01,c,power); }
  else { c=hue*(.86+.25*g.b); float f=p.x/1.55+slide*4.,k=floor(f+.5); float s=f*6.,sw=abs(s-floor(s+.5))/6.*1.55; float m=on(sw-.05)*step(abs(p.y),(mod(floor(s+.5),6.)==3.)?.34:.16); m=max(m,on(abs(p.y)-.035)); m=max(m,sgn(k+6.,vec2((f-k)*1.55,p.y-.62)/.66)); m=max(m,sgn(k+9.,vec2((f-k)*1.55-.35,p.y+.62)/.60)); c=mix(c,vec3(.03,.02,.02)+hue*.08,m*.92); c=mix(c,vec3(.75,.05,.04),on(abs(p.x)-.07)*.9); }
  float a=on(d); vec3 halo=hue*power*exp(-max(d,0.)*1.7)*.20*smoothstep(2.,.4,d); gl_FragColor=vec4(mix(halo,c,a),a); }`,
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  /* Colours of the four states, from the film stills; "red" stays a red that can be told from the rest */
  const LIGHTS = Object.fromEntries(Object.entries({
    warm: { ink: "#0b0a0a", mid: "#86603f", lit: "#f8ecd4", mark: "#fffdf4", wash: "#fff0de", red: "#dc3c34", bar: "#eaf1ff", strip: "#ecdfa6", key: "#e0246c" },
    cold: { ink: "#080b10", mid: "#5a7488", lit: "#e4f2f4", mark: "#f8ffff", wash: "#dcf2f6", red: "#e03c44", bar: "#f3f3ff", strip: "#dfe08c", key: "#c02850" },
    red: { ink: "#16020a", mid: "#9c1650", lit: "#ee7cb6", mark: "#ffd8ee", wash: "#c02266", red: "#ff2c30", bar: "#e03080", strip: "#d01a38", key: "#e82c70" },
    green: { ink: "#060a06", mid: "#4c6a40", lit: "#b6d890", mark: "#ecffd6", wash: "#a4c472", red: "#d0503a", bar: "#c2deaa", strip: "#bccb84", key: "#a8c888" },
  }).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, h]) => [n, hex(h)]))]));

  const random = (s) => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6d2b79f5 | 0) ^ s >>> 14) >>> 0; /* small and quick, only for dust */
  /* Dust: red has spots, green has scratches and specks, blue has clouds. It repeats without a seam. */
  const dust = (n = 256) => {
    const r = random(77), noise = (k) => { const a = Float32Array.from({ length: k * k }, () => r() / 4294967296), out = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * k / n, v = y * k / n, i = u | 0, j = v | 0, e = (f) => f * f * (3 - 2 * f), f = e(u - i), g = e(v - j), I = (i + 1) % k, J = (j + 1) % k; out[y * n + x] = (a[j * k + i] * (1 - f) + a[j * k + I] * f) * (1 - g) + (a[J * k + i] * (1 - f) + a[J * k + I] * f) * g; } return out; };
    const [a, b, c, d] = [4, 9, 23, 64].map(noise), im = new ImageData(n, n); for (let i = 0; i < n * n; i++) { const cloud = a[i] * .4 + b[i] * .33 + c[i] * .19 + d[i] * .08, spot = Math.max(0, (d[i] * .5 + c[i] * .5 - .74) * 5); im.data[i * 4] = Math.min(255, spot * 255); im.data[i * 4 + 1] = d[i] > .955 ? 170 : 0; im.data[i * 4 + 2] = Math.max(0, Math.min(255, (cloud - .22) * 440)); im.data[i * 4 + 3] = 255; }
    const k = document.createElement("canvas"); k.width = k.height = n; const x = k.getContext("2d", { willReadFrequently: true }); x.putImageData(im, 0, 0); x.globalCompositeOperation = "lighter"; for (let i = 0; i < 46; i++) { const f = () => r() / 4294967296, px = f() * n, py = f() * n, q = f() * 7, len = 8 + f() * 50; x.strokeStyle = `rgba(0,${60 + f() * 190 | 0},0,1)`; x.lineWidth = .5 + f() * .5; for (const ox of [0, -n, n]) for (const oy of [0, -n, n]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(q) * len, py + oy + Math.sin(q) * len); x.stroke(); } }
    return k;
  };
  const letters = () => { const k = document.createElement("canvas"); k.width = k.height = 512; const x = k.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512); x.strokeStyle = x.fillStyle = "#fff"; for (let i = 0; i < 12; i++) SIGNS.draw(x, i, i % 4 * 128 + 64, (i >> 2) * 128 + 64, 96, 2.1); SIGNS.emblem(x, 64, 384 + 60, 112); return k; };

  const make = (canvas) => {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return null;
    const progs = {}, one = new Uint8Array(4); let textures;
    const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    const build = () => {
      const vert = shader(gl.VERTEX_SHADER, VERT);
      for (const [name, text] of Object.entries(FRAG)) { const g = gl.createProgram(), f = shader(gl.FRAGMENT_SHADER, HEAD + text); gl.attachShader(g, vert); gl.attachShader(g, f); gl.bindAttribLocation(g, 0, "a"); gl.linkProgram(g); progs[name] = { g, f, at: {} }; }
      for (const [name, { g, f }] of Object.entries(progs)) if (!gl.getProgramParameter(g, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(`${name}: ${gl.getShaderInfoLog(f) || gl.getProgramInfoLog(g)}`); }
      for (const { g } of Object.values(progs)) { gl.useProgram(g); gl.uniform1i(gl.getUniformLocation(g, "atlas"), 0); gl.uniform1i(gl.getUniformLocation(g, "grain"), 1); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      textures = [letters(), dust()].map((image, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, i ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    build();
    const set = (P, name, v) => { const at = name in P.at ? P.at[name] : P.at[name] = gl.getUniformLocation(P.g, name); if (at === null) return; if (typeof v === "number") gl.uniform1f(at, v); else if (v.length === 9) gl.uniformMatrix3fv(at, false, v); else gl[`uniform${v.length}fv`](at, v); };
    /* items: { kind, x, y, r, rx?, …uniforms } in parts of the stage; look: colours, eye, burn */
    const paint = (items, look, w, h) => {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const k = canvas.width / w;
      for (const it of items) { const P = progs[it.kind], halo = look.burn > .5 ? 1.42 : 1.2, ext = it.kind === "flat" ? [it.set.wide + 2, 3] : it.kind === "tape" ? [it.set.wide * 1.16 + .14, 1.12] : [halo, halo]; gl.useProgram(P.g); const rx = it.r * (it.squash ?? 1);
        set(P, "box", [it.x / w * 2 - 1, 1 - it.y / h * 2, rx * ext[0] / w * 2, it.r * ext[1] / h * 2]); set(P, "ext", ext); set(P, "px", 1 / (it.r * k)); for (const n of ["ink", "mid", "lit", "mark", "wash", "red"]) set(P, n, look.colours[n]); set(P, "burn", look.burn); set(P, "eye", look.eye);
        for (const [n, v] of Object.entries(it.set)) set(P, n, v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    };
    const info = gl.getExtension("WEBGL_debug_renderer_info"); /* drawn by the processor, without a graphics card */
    return { gl, soft: /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ""), paint, build, wait: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one) };
  };
  return { make, LIGHTS, dust };
})();
