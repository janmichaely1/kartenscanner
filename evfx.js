/* Hintergrund-Effekte der Events und Arenakämpfe (v299): ein kleiner WebGL-Shader je Szene, z. B. Flammen, Wasserlicht, Blitze, Portal, Kristall.
   EvFx.show(canvas, { mode, a, b, x, y, key }): a/b = Farben (#rrggbb), x/y = Mitte der Karte (0..1, y von oben), key = Szene (neuer key startet den Auftritt neu).
   Traineritems (v307): { duo: [{ mode, item, a, b, x, y, i, sym, tx, ty }, …], cut: [x, y, nx, ny], key } = zwei Hälften mit je eigenem Licht und einem 3D-Item, dazwischen eine Blitznaht.
   item allein geht auch mit einer Szene: { mode, item, a, b, x, y, i, key }. i = halbe Größe des Items in CSS-Pixeln, sym = Typ-Symbol (SVG, weiß auf schwarz), tx/ty = Richtung zum Text (wird dunkler).
   EvFx.take(0 | 1 | 2): Die gewählte Hälfte füllt den Bildschirm, ihr Item kommt nach vorn.
   EvFx.hide() hält alles an. Ohne WebGL bleibt der Farbverlauf aus index.html stehen. */
(function (root) {
  'use strict';
  const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R; uniform vec2 F; uniform float T; uniform float K; uniform float S; uniform vec3 A; uniform vec3 B;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// aufsteigende (v>0) oder fallende Lichtpunkte
float dots(vec2 p,float sc,float v,float sz,float sd){vec2 g=p*sc;g.y-=T*v;g.x+=sd*3.7;vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+sd);vec2 o=(vec2(h2(i+sd+3.1),h2(i+sd+8.7))-.5)*.62;o.x+=.12*sin(T*1.7+h*40.);float d=length(f-o);return step(.55,h)*smoothstep(sz,0.,d)*(.55+.45*sin(T*(2.+h*4.)+h*60.));}
// weiche Lichtkreise
float bokeh(vec2 p,float sc,float v,float sd){vec2 g=p*sc;g.y-=T*v;vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+sd);vec2 o=(vec2(h2(i+sd+2.3),h2(i+sd+5.9))-.5)*.4;float r=.1+.2*h2(i+sd+1.7),d=length(f-o);return step(.5,h)*(smoothstep(r,r-.05,d)*.55+smoothstep(.03,0.,abs(d-r+.02))*.45)*(.6+.4*sin(T+h*30.));}
// vierzackige Glitzersterne
float glint(vec2 p,float sc,float v,float sd){vec2 g=p*sc;g.y-=T*v;vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+sd);vec2 o=(vec2(h2(i+sd+4.1),h2(i+sd+6.3))-.5)*.5,q=abs(f-o);float w=pow(max(0.,sin(T*(.8+h)+h*50.)),3.);float s=.0035/(q.x*q.y*40.+.0035)*smoothstep(.34,0.,q.x+q.y);return step(.62,h)*s*w;}
// Strahlen von der Kartenmitte, mit Rauschen statt gleichmäßiger Streifen
float rays(vec2 p,float n,float sp){float a=atan(p.y,p.x);float s=vn(vec2(cos(a)*n+T*sp,sin(a)*n-T*sp*.7));float t=vn(vec2(cos(a)*n*2.3-T*sp*1.4,sin(a)*n*2.3+9.));return pow(s*.65+t*.45,2.6)*1.7;}
`;
  const MAIN = `
void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=(gl_FragCoord.xy-F*R)/min(R.x,R.y);vec3 c=fx(p,uv);
// Auftritt: Druckwelle hinter der Karte
float r=length(p*vec2(1.,.82)),w=K*1.9;c+=mix(A,vec3(1),.55)*exp(-pow((r-w)*9.,2.))*exp(-K*2.4)*1.5;c+=mix(A,vec3(1),.4)*exp(-K*5.)*exp(-r*2.)*1.1;
float m=max(c.r,max(c.g,c.b)),k=(1.-exp(-m*1.75))/max(m,.001);c=mix(c*k,vec3(m*k),smoothstep(1.1,3.,m)*.6);c*=smoothstep(0.,.35,K);c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.02;gl_FragColor=vec4(c,1);}`;
  // Körper des Entwicklungssteins (seine Vorderseite malt clart.js, STONE_FL): sieben Flächen am Umriss, dann sieben Eckflächen. Je Fläche Richtung, Abstand der Kante zur Mitte, Breite der Schräge
  const STEIN = [[12, 1.6], [19.6, 5.4], [22, 13], [17.6, 21], [8.4, 22.2], [2.6, 17], [2, 8.6]], TAFEL = [[6.6, 9.8], [12, 8.6], [17.6, 9.4], [18.6, 15.6], [14.2, 19.4], [8.6, 18.6], [5.6, 14.8]];
  const STEINKANTEN = (() => {
    const z = ([x, y]) => [(x - 12) / 10.6, (12 - y) / 10.6], S = STEIN.map(z), Q = TAFEL.map(z), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    const E = S.map((a, i) => { const b = S[(i + 1) % 7], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l], o = dot(n, a); return [n, o, o - Math.max(...Q.map(t => dot(n, t)))]; });
    const C = S.map((v, i) => { const [m, p, q] = E[(i + 6) % 7], [n, o, w] = E[i], e = p - q, f = o - w, d = m[0] * n[1] - m[1] * n[0], t = [(e * n[1] - f * m[1]) / d, (m[0] * f - n[0] * e) / d], l = Math.hypot(m[0] + n[0], m[1] + n[1]), u = [(m[0] + n[0]) / l, (m[1] + n[1]) / l]; return [u, dot(u, v), dot(u, v) - dot(u, t) + 0.13]; });
    return [...E, ...C].map(([n, o, w], i) => (i < 13 ? 'if(i==' + i + ')' : '') + 'return vec4(' + [...n, o, w].map(v => v.toFixed(4)).join() + ');').join('');
  })();
  const FX = {
    fire: `vec3 fx(vec2 p,vec2 uv){float w=fbm(vec2(p.x*3.2,p.y*2.4-T*1.5));vec2 q=vec2(p.x*2.6+(w-.5)*1.5,p.y*1.5-T*1.15);float n=fbm(q)*.72+fbm(q*2.7+4.)*.34;float h=p.y+1.02-.62*abs(p.x);float f=clamp(n*1.7-h*.66,0.,1.);
vec3 c=vec3(.07,.012,.01)+A*.12*exp(-length(p)*1.4);c+=vec3(1.,.2,.03)*smoothstep(.18,.62,f)*.85;c+=vec3(1.,.55,.1)*smoothstep(.42,.8,f)*.75;c+=vec3(1.,.93,.6)*smoothstep(.68,1.,f)*.8;
float e=dots(p,7.,1.5,.11,1.)+dots(p,12.,2.3,.12,4.)*.8+dots(p,4.,1.,.05,8.);return c+vec3(1.,.6,.2)*e*1.5;}`,
    water: `float ca(vec2 p){vec2 q=p+vec2(vn(p*1.7+T*.35),vn(p*1.7-T*.3+5.))*.9;float a=abs(vn(q*2.2+T*.2)-.5),b=abs(vn(q*2.6-T*.24+9.)-.5);return pow(1.-min(1.,(a+b)*1.9),7.);}
vec3 fx(vec2 p,vec2 uv){float d=clamp(p.y*.7+.6,0.,1.4);vec3 c=mix(vec3(.004,.03,.1),A*.42+vec3(0,.05,.1),d*.8);float s=pow(vn(vec2(p.x*3.4+p.y*1.1,T*.22))*.7+vn(vec2(p.x*8.+p.y*2.6,T*.3+4.))*.4,2.6);c+=vec3(.45,.85,1.)*s*(.25+.75*d)*.85;
c+=vec3(.5,.95,1.)*(ca(p*2.4)*.85+ca(p*4.6+3.)*.4)*(.25+.6*d);
float b=0.;for(int i=0;i<3;i++){float k=float(i),sc=4.5+k*3.5;vec2 g=p*sc;g.y-=T*(1.+k*.5);vec2 id=floor(g),f=fract(g)-.5;float h=h2(id+k*9.);vec2 o=(vec2(h2(id+2.),h2(id+5.))-.5)*.5;o.x+=.1*sin(T*2.+h*30.);float r=.06+.13*h2(id+7.),l=length(f-o);b+=step(.7,h)*(smoothstep(.022,0.,abs(l-r))+smoothstep(.05,0.,length(f-o-vec2(-r,r)*.42)));}return c+vec3(.8,1.,1.)*b*.6;}`,
    leaf: `vec3 lf(vec2 p,float sc,float v,float sd,float bl){vec2 g=p*rot(.35)*sc;g+=vec2(T*v*.55,T*v);vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+sd);if(h<.62)return vec3(0);f-=(vec2(h2(i+sd+2.),h2(i+sd+6.))-.5)*.34;f*=rot(T*(h-.8)*6.+h*40.);f.x*=1.+.7*sin(T*2.+h*30.);float r=.3,d=max(length(f-vec2(0,.21))-r,length(f+vec2(0,.21))-r);float m=smoothstep(bl,-bl,d);float ve=smoothstep(.012,0.,abs(f.y))*.35;return mix(A,B,h2(i+sd+9.))*(m*(.75+f.y*1.8)+ve*m);}
vec3 fx(vec2 p,vec2 uv){vec3 c=mix(vec3(.01,.045,.02),A*.34,smoothstep(-.8,.9,p.y));vec2 q=p-vec2(-.55,1.05);float a=atan(q.x,-q.y);float s=pow(vn(vec2(a*9.,T*.16))*.7+vn(vec2(a*21.,T*.22+3.))*.45,2.4);c+=vec3(.95,1.,.62)*s*smoothstep(2.1,.1,length(q))*.95;
c+=A*.35*pow(fbm(p*2.6+vec2(T*.1,0)),2.);c+=lf(p,3.1,.5,1.,.012)*.95;c+=lf(p,5.2,.75,5.,.03)*.55;c+=lf(p,1.7,.36,9.,.09)*.4;return c+vec3(.95,1.,.6)*dots(p,9.,.35,.07,3.)*.9;}`,
    bolt: `float zz(float y,float s){float i=floor(y),f=fract(y);return mix(h1(i+s),h1(i+1.+s),f)-.5;}
float bo(vec2 p,float x0,float sl,float sd,float per){float t=T/per+sd,id=floor(t),f=fract(t);float s=id*17.3+sd*31.;float y=p.y;float o=zz(y*3.1,s)*.34+zz(y*8.3,s+5.)*.15+zz(y*21.,s+9.+floor(f*12.))*.055;float x=x0+(h1(s)-.5)*.35+sl*y+o,d=abs(p.x-x);float yb=h1(s+3.)*.7-.1,u=yb-y;float br=99.;if(u>0.&&u<.62)br=abs(p.x-x-(h1(s+4.)<.5?-1.:1.)*(u*.75+zz(u*13.,s+2.)*.09*min(1.,u*6.)))+u*.012;float e=exp(-f*4.)*(.75+.25*sin(f*60.));return (.0055/(d+.0022)+.018/(d+.06)+.0028/(br+.0022)+.006/(br+.06))*e;}
vec3 fx(vec2 p,vec2 uv){float n=fbm(p*1.7+vec2(T*.10,-T*.04)),m=fbm(p*3.3-vec2(T*.16,n*2.4));vec3 c=mix(vec3(.012,.012,.045),vec3(.20,.16,.42),pow(n*m*2.9,1.4));float b=bo(p,-.36,.14,0.,1.5)+bo(p,.40,-.12,.43,1.9)+bo(p,-.05,.36,.71,2.3)*.8+bo(p,.2,-.4,.27,2.7)*.7;c+=(A*.85+vec3(.22,.24,.34))*min(b,2.6);c+=A*(.10+.22*min(b,1.))*exp(-length(p)*1.9);return c+vec3(1.,1.,.75)*(dots(p,10.,.9,.07,2.)+dots(p,17.,1.6,.08,6.)*.7);}`,
    psi: `vec3 fx(vec2 p,vec2 uv){float r=length(p)+.0001,a=atan(p.y,p.x);float l=log(r);float n=fbm(vec2(cos(a+l*1.2-T*.1),sin(a+l*1.2-T*.1))*1.5+vec2(l*1.3-T*.25,3.));float sp=.5+.5*sin(a*3.+l*7.-T*1.3+n*4.);vec3 c=vec3(.03,.008,.07)+mix(A,B,n)*pow(sp,2.6)*(.72*n+.12)*smoothstep(1.5,.15,r)*1.6;float g=smoothstep(.022,0.,abs(fract(r*2.1-T*.16+n*.12)-.5))*smoothstep(1.3,.3,r);c+=mix(A,vec3(1),.35)*g*.42;c+=A*exp(-r*3.)*.6;vec2 q=p*rot(T*.03);return c+vec3(1.,.92,1.)*(glint(q,4.,0.,1.)*1.1+glint(q,8.,0.,5.)*.6);}`,
    fight: `vec3 fx(vec2 p,vec2 uv){float r=length(p*vec2(1.,.85)),a=atan(p.y,p.x);vec3 c=mix(A*.36,vec3(.045,.018,.012),smoothstep(0.,1.1,r));float s=floor(a*22.),h=h1(s+91.);float f=abs(fract(a*22.)-.5);float mv=fract(r*.9-T*(1.1+h)+h*9.);float ln=smoothstep(.45*mv,.0,f)*smoothstep(0.,.25,mv)*smoothstep(1.,.5,mv)*step(.42,h)*smoothstep(.42,.75,r);c+=mix(A,vec3(1.,.9,.7),.55)*ln*.75;
float q=fract(T*.42);c+=vec3(1.,.8,.5)*exp(-pow((r-q*1.7)*13.,2.))*pow(1.-q,2.)*.75;float d=fbm(vec2(p.x*2.6+T*.25,p.y*3.4-T*.18));c+=vec3(.75,.5,.32)*pow(d,2.)*smoothstep(.15,-.8,p.y)*1.25;return c+vec3(1.,.75,.45)*dots(p,8.,1.7,.08,2.);}`,
    dark: `vec3 fx(vec2 p,vec2 uv){vec2 q=vec2(p.x*2.3,p.y*1.5-T*.42);float w=fbm(q+fbm(q*1.6-T*.12)*1.7);float n=fbm(vec2(p.x*3.+w*2.2,p.y*2.-T*.75));float v=n*1.35+w*.35-(p.y+.62)*.42+.2*abs(p.x);vec3 c=mix(vec3(.10,.03,.2),vec3(.006,.002,.014),smoothstep(.28,.62,v));float e=smoothstep(.12,0.,abs(v-.55));c+=mix(A,vec3(.62,.22,1.),.6)*e*.85*(.5+w);c+=vec3(.5,.14,.9)*exp(-length(p)*2.2)*.6;float m=length(p-vec2(.34,.44)),m2=length(p-vec2(.40,.475));c+=vec3(.86,.72,1.)*smoothstep(.145,.138,m)*smoothstep(.12,.13,m2)*.7+vec3(.5,.3,.9)*exp(-abs(m-.12)*9.)*.25;return c+vec3(.8,.5,1.)*dots(p,9.,.8,.07,4.);}`,
    metal: `vec4 hx(vec2 p){vec2 s=vec2(1.,1.732);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}
vec3 fx(vec2 p,vec2 uv){vec4 h=hx(p*4.6+vec2(0,T*.05));vec2 q=abs(h.xy);float d=.5-max(dot(q,vec2(.5,.866)),q.x);float k=h2(h.zw);float sw=pow(.5+.5*sin(dot(h.zw,vec2(.9,.55))*1.2-T*1.1+k*1.2),8.);vec3 c=mix(vec3(.045,.055,.075),A*.42,k*.55);c*=.65+1.6*smoothstep(.0,.16,d)*(.45+.35*(h.y+h.x*.5));c+=mix(A,vec3(1),.6)*sw*.75*smoothstep(.02,.1,d);c+=mix(A,vec3(1),.5)*smoothstep(.05,.0,abs(d-.035))*(.12+sw*.9);c*=.75+.7*exp(-length(p)*1.6);float s=0.;for(int i=0;i<2;i++){vec2 g=(p-vec2(0,-.35))*rot(.5-float(i));s+=dots(g,11.+float(i)*5.,-2.2,.07,float(i)*4.+1.);}return c+vec3(1.,.78,.42)*s*1.1;}`,
    dragon: `float hl(vec2 p,float ph,out float z){float y=p.y*4.2-T*1.7+ph,x=sin(y)*.47;z=cos(y);float n=(vn(vec2(p.y*9.-T*4.,ph))-.5)*.07;return abs(p.x-x-n);}
vec3 fx(vec2 p,vec2 uv){float n=fbm(vec2(p.x*2.2,p.y*2.-T*.5));vec3 c=mix(vec3(.02,.018,.05),A*.3,pow(n,1.6));float z;float d=hl(p,0.,z);c+=A*(.011/(d+.007)+.03/(d+.09))*(.65+.45*z);d=hl(p,3.1416,z);c+=B*(.011/(d+.007)+.03/(d+.09))*(.65+.45*z);vec2 g=p*vec2(9.,7.);g.y-=T*.4;g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-vec2(.5,.95);float s=smoothstep(.05,0.,abs(length(f)-.55));c+=A*s*.12*(.4+n);return c+mix(B,vec3(1),.5)*(dots(p,9.,1.6,.08,2.)+dots(p,15.,2.4,.09,7.)*.7);}`,
    light: `vec3 fx(vec2 p,vec2 uv){vec3 c=mix(A*.42,A*.05+vec3(.015),smoothstep(0.,1.25,length(p)));c+=mix(A,vec3(1),.5)*rays(p,2.6,.13)*smoothstep(1.35,.1,length(p))*.55;c+=mix(A,vec3(1),.6)*(bokeh(p,3.,.12,1.)*.22+bokeh(p+4.,5.,.2,6.)*.16);return c+vec3(1)*glint(p,6.,.2,3.)*.9;}`,
    fairy: `vec3 fx(vec2 p,vec2 uv){float n=fbm(p*1.8+T*.08);vec3 c=mix(A*.5,B*.4,smoothstep(-.7,.8,p.y+n*.5))*.8;for(int i=0;i<3;i++){float k=float(i),y=p.y-.25+k*.32-(vn(vec2(p.x*1.6+T*.22+k*4.,k))-.5)*.75;c+=mix(A,vec3(1),.4)*(.007/(abs(y)+.012)+smoothstep(.32,0.,abs(y))*.09)*(.7+.3*sin(p.x*5.+T+k*2.));}c+=vec3(1.,.85,.95)*(bokeh(p,3.2,.16,2.)*.3+bokeh(p+3.,5.6,.26,7.)*.2);return c+vec3(1.,.97,1.)*(glint(p,4.5,.12,1.)*1.3+glint(p,9.,.2,8.)*.8);}`,
    // Pokémon-Center: Herzschlaglinie hinter der Karte, aufsteigende Kreuze
    heal: `float ecg(float x){x=fract(x);float y=.05*exp(-pow((x-.24)*34.,2.));y-=.07*exp(-pow((x-.38)*70.,2.));y+=.34*exp(-pow((x-.42)*62.,2.));y-=.12*exp(-pow((x-.465)*62.,2.));y+=.07*exp(-pow((x-.62)*22.,2.));return y;}
vec3 fx(vec2 p,vec2 uv){float r=length(p);vec3 c=mix(vec3(.62,.13,.22),vec3(.13,.015,.05),smoothstep(0.,1.15,r+.25*fbm(p*2.+T*.05)));c+=vec3(1.,.72,.78)*(bokeh(p,2.7,.1,1.)*.26+bokeh(p+5.,4.8,.17,6.)*.18);float hd=fract(T*.34),x=p.x+.55;float s=ecg(x*1.15+.2),d=abs(p.y-.02-s)/(1.+abs(ecg(x*1.15+.21)-s)*85.);float tr=fract(hd-x/1.1);float g=exp(-tr*2.6);c+=vec3(1.,.9,.93)*(.0042/(d+.0025)+.018/(d+.07)*.5)*g;
float k=0.;for(int i=0;i<2;i++){float j=float(i),sc=4.6+j*3.2;vec2 q=p*sc;q.y-=T*(.55+j*.3);vec2 id=floor(q),f=fract(q)-.5;float h=h2(id+j*7.);f-=(vec2(h2(id+3.),h2(id+8.))-.5)*.5;float z=.09+.09*h2(id+1.);f=abs(f);float u=min(max(f.x-z,f.y-z*.34),max(f.x-z*.34,f.y-z));k+=step(.72,h)*smoothstep(.02,-.01,u)*(.75-.3*j);}return c+vec3(1.,.93,.95)*k*.55;}`,
    // Tausch: zwei Lichtströme laufen in Bögen zwischen den Karten
    trade: `float arc(vec2 p,float s,out float u){vec2 q=vec2(p.x,p.y*s);u=q.x/.62;float y=.36*(1.-u*u)+.02*sin(u*9.-T*5.);return abs(q.y-y);}
vec3 fx(vec2 p,vec2 uv){float n=fbm(p*2.+T*.07);vec3 c=mix(A*.34,B*.34,smoothstep(-.35,.35,p.x+(n-.5)*.5))*(.55+n);for(int i=0;i<2;i++){float k=float(i),s=k<.5?1.:-1.,u,d=arc(p,s,u);float m=smoothstep(1.02,.75,abs(u));vec3 q=k<.5?A:B;float fl=pow(.5+.5*sin(u*7.*-s*-1.-T*4.2*s*s+k*2.),3.);float w=vn(vec2(u*9.-T*(k<.5?3.4:-3.4),k*5.));c+=mix(q,vec3(1),.45)*(.0055/(d+.004)*(.35+w)+.02/(d+.07)*.7)*m;c+=vec3(1)*smoothstep(.026,0.,d)*step(.82,vn(vec2(u*16.-T*(k<.5?6.:-6.),3.+k)))*m;}return c+vec3(1.,.95,.8)*(dots(p,9.,.4,.06,2.)*.7);}`,
    // Wundertausch: Portal
    portal: `vec3 fx(vec2 p,vec2 uv){vec2 q=p*vec2(1.,.84);float r=length(q)+.0001,a=atan(q.y,q.x);float n=fbm(vec2(a*.95*2.+1./(r+.18)-T*.5,r*3.-T*.6)),m=fbm(vec2(cos(a+3./(r+.25)-T*.7),sin(a+3./(r+.25)-T*.7))*2.2+r*2.);float ring=exp(-pow((r-.43-.035*sin(a*5.+T*2.)-(m-.5)*.10)*11.,2.));vec3 c=vec3(.02,.01,.05);c+=mix(A,B,m)*pow(m,2.2)*smoothstep(1.35,.4,r)*.75;c+=mix(mix(A,B,.5+.5*sin(a*2.+T)),vec3(1),.35)*ring*(.35+m*.85);float in0=smoothstep(.43,.18,r);c+=mix(B,vec3(1),.25)*in0*(.18+.55*pow(.5+.5*sin(a*4.+9.*r-T*3.+m*5.),3.));float s=fract(a*3.183+h1(floor(a*3.183*4.))),sp=0.;for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2(a*3.1831*(1.+k),log(r)*3.2+T*(.9+k*.5));vec2 id=floor(g*vec2(2.,1.)),f=fract(g*vec2(2.,1.))-.5;float h=h2(id+k*5.);sp+=step(.6,h)*smoothstep(.16,0.,length((f-vec2(h-.8,h-.75))*vec2(1.,.35)));}return c+vec3(1.,.9,1.)*sp*.4*smoothstep(.3,.6,r);}`,
    // Glücksrad: Scheinwerfer und Konfetti
    party: `vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
vec3 fx(vec2 p,vec2 uv){vec3 c=mix(vec3(.16,.04,.24),vec3(.02,.01,.06),smoothstep(.1,1.2,length(p)));for(int i=0;i<4;i++){float k=float(i);vec2 o=vec2(-.75+k*.5,1.);vec2 d=p-o;float a=atan(d.x,-d.y)-.36*sin(T*(.5+k*.13)+k*1.9)+o.x*.45;float l=length(d);c+=(hue(k*.27+.02)*.7+.3)*smoothstep(.17,.0,abs(a))*exp(-l*.62)*(.55+.45*vn(vec2(a*14.,l*3.-T*.3)))*.95;}
for(int i=0;i<3;i++){float k=float(i),sc=4.+k*2.6;vec2 g=p*sc;g.y+=T*(1.3+k*.6);g.x+=.25*sin(T*.9+g.y*.6+k);vec2 id=floor(g),f=fract(g)-.5;float h=h2(id+k*11.);f-=(vec2(h2(id+2.),h2(id+4.))-.5)*.4;f*=rot(T*(h*5.-3.5)+h*30.);f.y*=1.4+1.1*sin(T*4.+h*40.);float b=max(abs(f.x)-.13,abs(f.y)-.075);c+=step(.6,h)*smoothstep(.02,-.01,b)*(hue(h2(id+9.))*.75+.25)*(1.-k*.22);}return c;}`,
    // Glücksautomat: Spielhalle bei Nacht, Neongitter am Boden, Lampen im Dunst
    slot: `vec3 fx(vec2 p,vec2 uv){float hz=-.34;vec3 c=mix(vec3(.13,.02,.2),vec3(.018,.008,.055),smoothstep(-.3,.95,p.y));float d=hz-p.y;if(d>0.){float z=.16/(d+.015);vec2 g=vec2(p.x*z*3.2,z*2.4+T*.55);vec2 f=abs(fract(g)-.5);float w=.02+.012*z;float l=smoothstep(w,0.,.5-f.x)+smoothstep(w*1.6,0.,.5-f.y);c+=mix(A,B,.5+.5*sin(p.x*2.+T*.4))*l*smoothstep(3.6,.4,z)*.6;c+=A*.10*exp(-d*3.);}c+=mix(A,B,.5+.5*sin(p.x*1.6-T*.3))*exp(-abs(p.y-hz)*16.)*.55;
c+=A*bokeh(p,2.6,.05,1.)*.34*step(hz,p.y)+B*bokeh(p+3.,4.2,.08,5.)*.26*step(hz,p.y);c+=mix(A,vec3(1),.3)*rays(p,3.,.14)*exp(-length(p)*1.5)*.75;return c+vec3(1.,.9,.7)*glint(p,6.,.1,3.)*.7;}`,
    // Expedition: Höhlenwand im Lampenlicht, Staub sinkt
    // Kammer der Alph-Ruinen: große Steinblöcke, Licht fällt schräg von oben links herein, Staub schwebt
    alph: `vec3 fx(vec2 p,vec2 uv){vec2 q=p*vec2(2.1,3.6);q.x+=step(1.,mod(floor(q.y),2.))*.5;vec2 i=floor(q),f=fract(q);float h=h2(i+3.),n=fbm(p*7.+h*9.),e=min(min(f.x,1.-f.x)*1.7,min(f.y,1.-f.y));float k=smoothstep(.015,.075,e+(n-.5)*.05),l=smoothstep(.16,.03,min(f.x*1.7,1.-f.y))*k;vec3 c=A*(.17+.13*h+.2*n)*(.22+.78*k)+A*l*.12;float s=pow(vn(vec2((p.x+p.y*.75)*3.2+4.,T*.09)),2.2)*smoothstep(-1.3,1.1,p.y-p.x*.35);c*=.42+1.05*exp(-length(p)*1.05);c+=vec3(1.,.86,.6)*s*.34;return c+vec3(1.,.9,.68)*(dots(p,8.,.16,.045,2.)*.5+bokeh(p,3.,.05,7.)*.07);}`,
    cave: `vec3 fx(vec2 p,vec2 uv){float n=fbm(p*2.3+3.),m=fbm(p*6.5+n*2.),e=abs(fbm(p*3.+9.)-.47);vec3 c=mix(vec3(.035,.026,.02),A*.36,pow(n,1.4)*(.5+m*.9));c*=.5+.5*smoothstep(0.,.045,e);c*=.28+1.35*exp(-length(p)*1.2)*(.93+.07*sin(T*2.1)*sin(T*3.7));return c+vec3(1.,.82,.58)*dots(p,9.,-.22,.045,2.)*.4;}`,
    // Aufträge: Schreibtisch aus dunklem Holz im Kerzenlicht
    desk: `vec3 fx(vec2 p,vec2 uv){float y=p.y*2.9+.4,i=floor(y),f=fract(y);float x=p.x*1.5+h1(i+2.)*9.;float w=vn(vec2(x*1.4,i*3.+f*2.))*1.3;float g=vn(vec2(x*1.1,f*15.+w*5.+i*7.))*.6+vn(vec2(x*7.,f*46.+i*5.))*.4;vec3 c=mix(vec3(.05,.026,.014),vec3(.27,.15,.075),g*(.62+.5*h1(i+5.)));c*=.22+.78*smoothstep(0.,.03,min(f,1.-f));c*=.3+1.3*exp(-length(p)*1.05)*(.94+.06*sin(T*2.7)*sin(T*4.3));return c+vec3(1.,.8,.5)*dots(p,8.,.16,.04,2.)*.3;}`,
    // Fund: goldenes Licht bricht von oben ein, Staub steigt
    gold: `vec3 fx(vec2 p,vec2 uv){vec3 c=mix(A*.38,vec3(.03,.018,.01),smoothstep(0.,1.1,length(p)));vec2 q=p-vec2(.1,1.35);float a=atan(q.x,-q.y);float s=pow(vn(vec2(a*13.,T*.18))*.65+vn(vec2(a*31.,T*.26+4.))*.5,2.2);c+=vec3(1.,.86,.5)*s*smoothstep(.62,.0,abs(a+.05))*1.15;c+=vec3(1.,.8,.4)*rays(p,3.4,.2)*exp(-length(p)*2.4)*1.1;c+=A*fbm(p*3.-T*.1)*.12;return c+vec3(1.,.9,.6)*(dots(p,8.,.45,.06,1.)+dots(p,14.,.7,.07,5.)*.8+glint(p,5.,.15,2.)*1.1);}`,
    // Booster: buntes Licht dringt aus dem Pack
    pack: `vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
vec3 fx(vec2 p,vec2 uv){float r=length(p),a=atan(p.y,p.x);float b=rays(p,3.2,.24);vec3 h=hue(a*.159*2.+T*.05+.55)*.75+.25;vec3 c=mix(A*.32,vec3(.01,.012,.045),smoothstep(0.,1.1,r));c+=mix(h,vec3(1),.18)*b*exp(-r*1.15)*1.5;float st=rays(p*rot(T*.05),9.,.1);c+=vec3(1.,.97,.9)*pow(st,2.)*exp(-r*2.6)*.8;return c+vec3(1)*(glint(p,4.,.1,2.)*1.3+glint(p,8.,.22,6.)*.8)+h*dots(p,10.,.9,.07,3.)*.8;}`,
    // Pension: Himmel, Wolken, Hügel, Pusteblumen
    sky: `vec3 fx(vec2 p,vec2 uv){float hz=-.30+.05*sin(p.x*3.+1.);vec3 c=mix(vec3(1.,.84,.6),vec3(.22,.55,.9),smoothstep(-.3,.8,p.y));vec2 q=vec2(p.x*1.5+T*.03,p.y*3.1);float cl=smoothstep(.5,.78,fbm(q)+.12*fbm(q*4.));c=mix(c,vec3(1.,.97,.92),cl*.85*smoothstep(-.3,.1,p.y));vec2 s=p-vec2(-.42,.62);c+=vec3(1.,.9,.6)*(exp(-length(s)*5.)*.8+rays(s,3.,.08)*exp(-length(s)*1.7)*.4);
for(int i=0;i<3;i++){float k=float(i),y=hz-k*.15+.075*sin(p.x*(2.6-k*.5)+k*2.3+.6);float m=smoothstep(.006,-.006,p.y-y);vec3 g=mix(vec3(.42,.7,.3),vec3(.1,.34,.16),k*.42+.1);g*=.86+.2*fbm(vec2(p.x*9.+k*4.,(p.y-y)*26.))+.32*smoothstep(.10,0.,y-p.y);c=mix(c,g,m);}
float f=0.;for(int i=0;i<2;i++){float k=float(i),sc=4.+k*3.;vec2 g=p*sc+vec2(-T*.5,-T*(.16+k*.1)+.25*sin(T+p.x*3.));vec2 id=floor(g),u=fract(g)-.5;float h=h2(id+k*4.);u-=(vec2(h2(id+2.),h2(id+6.))-.5)*.5;float l=length(u),w=atan(u.y,u.x);f+=step(.66,h)*(smoothstep(.1,.0,l)*(.35+.65*pow(abs(cos(w*4.)),7.))+smoothstep(.018,0.,l));}return c*.86+vec3(1)*f*.7;}`,
    // Team Rocket: Suchscheinwerfer im Rauch, rote Glut
    rocket: `vec3 fx(vec2 p,vec2 uv){float n=fbm(p*2.1+vec2(T*.13,-T*.07)),m=fbm(p*4.+n*2.4-T*.1);vec3 c=mix(vec3(.03,.012,.05),A*.4,smoothstep(.25,-.8,p.y)*.9)*(.45+m);for(int i=0;i<3;i++){float k=float(i);vec2 o=vec2(-.62+k*.62,-.95),d=p-o;float a=atan(d.x,d.y)-.34*sin(T*(.55+k*.17)+k*2.4)+(k-1.)*.30,l=length(d);c+=vec3(1.,.9,.74)*smoothstep(.17,.0,abs(a))*(.4+.35*m)*exp(-l*.45)*smoothstep(.05,.6,l)*.8;}
c+=vec3(.86,.12,.2)*exp(-pow(length(p)-.02,2.)*3.)*.35;return c+vec3(1.,.42,.28)*(dots(p,8.,1.2,.07,3.)+dots(p,14.,1.9,.08,7.)*.7);}`,
    // Rivale: Rot und Blau prallen an einer Blitznaht aufeinander
    clash: `vec3 fx(vec2 p,vec2 uv){vec2 q=p*rot(-.32);float e=(vn(vec2(q.y*5.-T*1.6,1.))-.5)*.16+(vn(vec2(q.y*17.+T*3.,4.))-.5)*.05;float x=q.x-e;float s=sign(x),n=fbm(vec2(q.x*2.6*s-T*1.25,q.y*2.)+s*7.),m=fbm(vec2(q.x*6.*s-T*2.6,q.y*4.6)+3.);vec3 k=x<0.?A:B;vec3 c=k*(.13+pow(n,1.5)*1.05+pow(m,2.6)*1.6*exp(-abs(x)*1.7));float d=abs(x);c+=vec3(1.,.96,.9)*(.0085/(d+.005)+.03/(d+.09)*.6);float f=abs(fract(q.y*8.)-.5),h=h1(floor(q.y*8.)+s*31.);float mv=fract(d*1.3+T*(1.2+h)+h*7.);c+=mix(k,vec3(1),.6)*smoothstep(.07,0.,f)*smoothstep(.55,1.,mv)*step(.45,h)*.6;return c+mix(k,vec3(1),.7)*(dots(p,10.,1.4,.08,2.)+dots(p,16.,2.2,.09,5.)*.8);}`,
    // Legendär: Lichtsäule, umlaufende Funken, Aurora
    legend: `vec3 fx(vec2 p,vec2 uv){float n=fbm(vec2(p.x*2.2+sin(p.y*2.+T*.3)*.4,p.y*.7-T*.12));vec3 c=mix(vec3(.02,.012,.055),A*.34,pow(n,1.6));for(int i=0;i<3;i++){float k=float(i),y=p.x*.6-p.y*.12+(vn(vec2(p.x*1.4+T*.16+k*3.,k*2.))-.5)*.9;c+=mix(A,B,k*.5)*exp(-pow((p.y-.45-y*.35+k*.2)*4.5,2.))*.17;}float w=.17+.02*sin(T*1.7);c+=mix(A,vec3(1),.5)*(exp(-p.x*p.x/w/w*2.4)*(.42+.4*vn(vec2(p.x*16.,p.y*1.4-T*1.6)))+exp(-pow(abs(p.x/w),8.))*.12);
float s=0.;for(int i=0;i<14;i++){float k=float(i),t=T*(.5+h1(k)*.45)+k*2.4,y=fract(h1(k+5.)+T*.07*(1.+h1(k+2.)))*1.9-.95;vec2 o=vec2(cos(t)*(.42+.16*h1(k+3.)),y+sin(t)*.05);float z=.6+.4*sin(t);float l=length(p-o);s+=(.006/(l+.004)*.55+smoothstep(.016*z,.0,l))*z;}return c+mix(A,vec3(1),.6)*min(s,2.)+vec3(1)*glint(p,5.,.25,2.)*1.1;}`,
    // Entwicklungsstein: derselbe facettierte Stein wie im Untergrund und im Beutel (clart.js, stoneSvg), als Körper, der sich langsam wendet und vorn und hinten kurz stehen bleibt.
    // Y = drei Lagen nebeneinander: Flächen, Symbol, Glas (ClArt.stoneTafel). en: eine Schlifffläche
    gem: `uniform sampler2D Y;
vec4 la(vec2 k,float n){vec2 u=vec2(k.x,-k.y)*.44167+.5;if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)return vec4(0);return texture2D(Y,vec2((u.x+n)/3.,u.y));}
vec4 en(int i){STEINKANTEN}
const float HO=.40;
vec2 hit(vec3 ro,vec3 rd,float g,out vec3 na,out float se){float a=-99.,b=99.;na=vec3(0);se=-99.;for(int i=0;i<30;i++){vec3 n;float o;if(i<28){float z=i<14?1.:-1.;vec4 e=en(i<14?i:i-14);float l=1./length(vec2(HO,e.w));n=vec3(e.xy*HO,z*e.w)*l;o=e.z*HO*l;}else{n=vec3(0,0,i<29?1.:-1.);o=HO;}
float dn=dot(n,rd),h=(o+g-dot(n,ro))/dn;if(dn<0.){if(h>a){se=a;a=h;na=n;}else if(h>se)se=h;}else if(h<b)b=h;}return vec2(a,b);}
vec3 fx(vec2 p,vec2 uv){float r=length(p);vec3 c=mix(A*.42,A*.04+vec3(.008),smoothstep(.1,1.15,r));c+=mix(A,B,.5)*rays(p,3.1,.16)*exp(-r*1.5)*1.25;c+=mix(B,vec3(1),.4)*(dots(p,8.,.5,.07,2.)+dots(p,13.,.8,.08,6.)*.7);
float t=K*.69813,w=t-.42*sin(t*2.)+.10*sin(T*.9),px=2.3/(S*min(R.x,R.y));vec3 ro=vec3(vec2(p.x,p.y-.02*sin(T*1.2))*2.3/S,-4.),rd=vec3(0,0,1);mat2 m=rot(w),q=rot(.10+.05*sin(T*.7));ro.yz=q*ro.yz;rd.yz=q*rd.yz;ro.xz=m*ro.xz;rd.xz=m*rd.xz;ro.z=-ro.z;rd.z=-rd.z;
vec3 L=vec3(-.52,.66,-.55);L.yz=q*L.yz;L.xz=m*L.xz;L.z=-L.z;vec3 n,n0;float se,s0;vec2 h0=hit(ro,rd,.05,n0,s0),h=hit(ro,rd,0.,n,se);
c=mix(c,vec3(.030,.022,.045),smoothstep(0.,px*1.6,h0.y-h0.x));
if(h.x<h.y){vec3 P=ro+rd*h.x;vec2 k=P.xy;
// Bild der Vorderseite (hinten spiegelverkehrt, damit die Kanten auf den Flächen liegen), darauf das Licht: heller oder dunkler, je nachdem wie die Fläche gerade steht
vec3 g=la(k,0.).rgb;float li=dot(n,normalize(L)),l0=dot(vec3(n.xy,abs(n.z)),normalize(vec3(-.52,.66,.55)));l0=li-l0;g=l0>0.?mix(g,B,min(l0*.55,.6)):mix(g,A*A*.62,min(-l0*.85,.72));
// Symbol: zehn Scheiben um die Mitte des Steins, gesehen durch die Fläche (gebrochener Strahl). Die vorderste zeigt das Bild, die anderen sind seine Dicke. Lange Wege durchs Glas schlucken es
vec3 rr=refract(rd,n,.76);float vz=rd.z<0.?1.:-1.;if(abs(rr.z)>.05)for(int i=0;i<10;i++){float tt=(vz*(-.08+.0178*float(i))-P.z)/rr.z;if(tt>0.){vec4 y=la((P+rr*tt).xy,1.);if(i<9)y.rgb=mix(y.rgb*.5,(A*.42+B*.10)*y.a,.62)*(.72+.035*float(i));y*=smoothstep(1.15,.5,tt);g=g*(1.-y.a)+y.rgb;}}
vec4 gv=la(k,2.);g=g*(1.-gv.a)+gv.rgb;
vec3 rf=reflect(rd,n);float bl=pow(max(dot(rf,normalize(L)),0.),24.);g+=mix(B,vec3(1),.6)*bl*.55;
float sw=k.x*.8+k.y*.6-mod(T*.9,5.)+2.;g+=mix(B,vec3(1),.5)*smoothstep(.16,.0,abs(sw))*.30; // Lichtstreif
g+=mix(B,vec3(1),.35)*smoothstep(px*2.5,0.,h.x-se)*.14;
g=clamp(g,0.,1.);float mx=max(g.r,max(g.g,g.b));g*=-log(1.-min(mx,.85))/1.75/max(mx,.01); // hebt die Tonkurve in MAIN auf, damit die Farben stimmen wie im Beutel
c=mix(c,g,smoothstep(0.,px*1.6,h.y-h.x));}
c+=mix(A,vec3(1),.3)*exp(-abs(r-.42*S)*6.)*.10;return c;}`.replace('STEINKANTEN', STEINKANTEN)
  };
  // Elite-Rivalen. Zyrus: Zerrwelt, treibende Inseln (manche kopfüber), in der Mitte reißt ein Spalt auf
  FX.zerr = `float isl(vec2 p,vec2 o,float s,float k){vec2 q=(p-o)/s;q.y*=k;float b=-.42*(1.-q.x*q.x)-.16*vn(vec2(q.x*4.+o.x*9.,1.));return max(max(q.y-.05*vn(vec2(q.x*7.,o.y*9.)),b-q.y),abs(q.x)-1.);}
vec3 fx(vec2 p,vec2 uv){float r=length(p);vec2 q=p*rot(.5*sin(T*.11)+r*.8);float n=fbm(q*1.6+vec2(T*.06,-T*.05)),m=fbm(q*3.+n*2.7-T*.1);vec3 c=mix(vec3(.012,.008,.05),A*.55,pow(n*m*2.7,1.5));float w=abs(fract(n*2.6+m*1.3-T*.04)-.5);c+=mix(A,B,smoothstep(.35,.7,m))*smoothstep(.09,0.,w)*.26*smoothstep(.1,.7,r);
for(int i=0;i<6;i++){float k=float(i),s=.10+.10*h1(k+2.),a=k*1.05+T*.03*(h1(k+4.)-.3);vec2 o=vec2(cos(a),sin(a))*(.50+.28*h1(k+7.));o.y+=.02*sin(T*.7+k*2.);float u=h1(k+9.)<.5?-1.:1.,d=isl(p,o,s,u);float t=(p.y-o.y)/s*u;c=mix(c,mix(vec3(.05,.035,.11),A*.5,smoothstep(-.4,.1,t)),smoothstep(.05,-.02,d));c+=mix(A,vec3(1),.35)*smoothstep(.10,0.,abs(d))*smoothstep(-.12,.06,t)*.5;}
float op=smoothstep(.25,1.05,K),e=(vn(vec2(p.y*4.5,floor(T*5.)*.7))-.5)*.10+(vn(vec2(p.y*14.,T*1.6))-.5)*.05,wd=(.21+.02*sin(T*1.9))*op*exp(-p.y*p.y*(1.5+4.*(1.-op)))-.012,d=abs(p.x-e)-wd;float li=smoothstep(1.25,.5,abs(p.y))*op;vec3 v=vec3(.004,0.,.012)+mix(B,A,fbm(vec2(p.x*5.,p.y*2.6-T*.9)))*pow(fbm(vec2(p.x*7.+T*.2,p.y*3.-T*1.3)),3.)*1.5;c=mix(c,v,smoothstep(.012,-.012,d)*li);c+=(mix(B,vec3(1),.35)*.0075/(abs(d)+.005)+mix(A,B,.4)*.035/(abs(d)+.09))*li;return c+mix(B,vec3(1),.3)*(dots(p,8.,-.5,.06,2.)+dots(p,14.,-.9,.07,6.)*.7)*.8;}`;
  // Meteoritenschauer: Nachthimmel mit Milchstraße über dem Meer, Sternschnuppen ziehen schräg vorbei
  FX.meteor = `vec3 fx(vec2 p,vec2 uv){float hz=.13;vec3 c=mix(vec3(.62,.26,.42),vec3(.17,.12,.42),smoothstep(hz,.42,uv.y));c=mix(c,vec3(.012,.016,.085),smoothstep(.3,.95,uv.y));
vec2 q=p*rot(.72);float n=fbm(q*vec2(1.6,3.4)+2.),m=fbm(q*vec2(4.,8.)+n*2.);c+=mix(vec3(.45,.4,1.),vec3(1.,.5,.8),m)*exp(-q.y*q.y*9.)*pow(n*m*2.6,1.5)*.55*smoothstep(hz,.5,uv.y);
c+=vec3(.9,.94,1.)*(glint(p,6.,0.,1.)*.9+glint(p,11.,0.,5.)*.7+dots(p,19.,0.,.05,7.)*.6)*smoothstep(.15,.45,uv.y);
float s=0.,w=0.;for(int i=0;i<7;i++){float k=float(i),t=T*(.30+.12*h1(k+2.))+k*.37,id=floor(t),f=fract(t)*1.5;vec2 a=normalize(vec2(-.62-.12*h1(k),-.72)),o=vec2(h1(id*3.1+k*7.)*1.9-.55,.35+.75*h1(id*5.3+k*3.))+a*f*1.25,d=p-o;float u=-dot(d,a),v=abs(dot(d,vec2(-a.y,a.x))),g=smoothstep(0.,.15,f)*smoothstep(1.1,.7,f),l=.30+.2*h1(id+k);float tl=step(0.,u)*max(0.,1.-u/l);s+=g*(smoothstep(.007*tl+.0005,0.,v)*tl*tl*1.2+.0024/(length(d)+.004));w+=g*exp(-v*55.)*tl*.22;}
float up=smoothstep(hz-.01,hz+.06,uv.y);c+=(vec3(1.,.95,.78)*s+A*w)*up;c+=A*exp(-length(p)*2.6)*.32;
float se=smoothstep(.002,-.002,uv.y-hz),rp=vn(vec2(p.x*7.,(hz-uv.y)*210.+T*.5));c=mix(c,mix(vec3(.38,.18,.42),vec3(.025,.03,.13),smoothstep(0.,.11,hz-uv.y))*(.55+.9*rp)+A*pow(rp,4.)*exp(-abs(p.x)*4.)*.3,se);return c;}`;
  // Geist aus der Ruhmeshalle: kalter Nebel, Mondlicht hinter der Karte und Irrlichter mit Schweif
  FX.geist = `vec3 fx(vec2 p,vec2 uv){float r=length(p);vec2 q=p*1.2+vec2(T*.05,-T*.04);float n=fbm(q*1.5+fbm(q*2.1-T*.06)*1.4),m=fbm(vec2(p.x*1.5-T*.11,p.y*3.4+n*1.6));
vec3 c=mix(vec3(.006,.012,.026),A*.42,pow(n,2.)*1.3);c+=mix(A,B,n)*exp(-r*r*3.2)*(.30+.06*sin(T*.9));c+=mix(A,vec3(.8,.95,1.),.35)*pow(m,2.4)*smoothstep(.35,-1.,p.y)*.95;
for(int i=0;i<8;i++){float k=float(i),h=h1(k+3.),t=T*(.16+.12*h)+k*2.1;vec2 o=vec2(cos(t)*(.50+.22*h1(k+7.)),sin(t*1.4+k)*.62),d=p-o;float u=max(d.y,0.);d.x+=.05*sin(u*24.-T*3.2+k*2.)*smoothstep(0.,.22,u);d.y=d.y>0.?d.y*.34:d.y;float l=length(d),z=.55+.45*sin(T*(1.1+h)+k*4.);vec3 w=mix(A,B,step(.6,h));c+=(w*.0032/(l*l+.0035)+mix(w,vec3(1.),.7)*smoothstep(.030,.0,l))*z;}
return (c+mix(A,vec3(1.),.4)*dots(p,11.,.35,.05,2.)*.5)*smoothstep(-.2,.9,K);}`;
  // N: Schwarz und Weiß, links Blitze (Ideale), rechts Flammen (Wahrheit)
  FX.truth = `float vz(float y,float s){float i=floor(y),f=fract(y);return mix(h1(i+s),h1(i+1.+s),f)-.5;}
vec3 fx(vec2 p,vec2 uv){vec2 q=p*rot(-.22);float e=(vn(vec2(q.y*4.-T*.8,1.))-.5)*.14+(vn(vec2(q.y*15.+T*2.,4.))-.5)*.04,x=q.x-e,ax=abs(x);
float n=fbm(p*2.2+vec2(T*.08,0.));vec3 s=vec3(.012,.016,.035)+A*.13*pow(n,2.);for(int i=0;i<3;i++){float k=float(i),t=T/(1.1+k*.4)+k*.37,id=floor(t),f=fract(t),z=id*13.7+k*29.;float xx=-.18-.62*h1(z)+vz(p.y*3.,z)*.32+vz(p.y*8.5,z+4.)*.13+vz(p.y*22.,z+8.+floor(f*10.))*.05,d=abs(p.x-xx);s+=A*(.0060/(d+.0025)+.02/(d+.08))*exp(-f*4.2)*(.7+.3*sin(f*60.));}
float u=fbm(vec2(p.x*3.4,p.y*2.2-T*1.3)),g=fbm(vec2(p.x*2.6+(u-.5)*1.6,p.y*1.5-T*1.)),f2=clamp(g*1.5+.12-(p.y+.5)*.42,0.,1.);vec3 w=mix(vec3(.80,.81,.86),vec3(.52,.53,.60),smoothstep(0.,1.2,length(p)))*(.72+.5*n);w=mix(w,B,smoothstep(.32,.62,f2)*.85);w=mix(w,vec3(1.,.93,.66),smoothstep(.55,.85,f2)*.9);
vec3 c=x<0.?s:w*.92;float o=smoothstep(.1,.7,K);c*=mix(smoothstep(.0,.5,o*1.6-ax*.6),1.,o);c+=mix(A,B,step(0.,x))*.030/(ax+.05)+vec3(1.)*.0075/(ax+.004);return c+(x<0.?A:B)*(dots(p,10.,1.2,.07,2.)+dots(p,16.,2.,.08,5.)*.7)*.9;}`;
  // Marc: Sonne über glühender Erde, Risse voller Lava, am Anfang ein Ausbruch
  FX.magma = `vec3 fx(vec2 p,vec2 uv){float er=exp(-pow((K-.95)*1.7,2.));vec3 c=mix(vec3(.10,.018,.008),vec3(.46,.12,.025),smoothstep(-.7,.9,p.y));vec2 s=p-vec2(.0,.62);float r=length(s);c+=vec3(1.,.70,.26)*(exp(-r*2.6)*.95+rays(s,3.2,.10)*exp(-r*1.1)*.75)+vec3(1.,.93,.72)*smoothstep(.20,.17,r)*.9;
float sm=fbm(vec2(p.x*1.8-T*.05,p.y*1.6-T*.16));c=mix(c,vec3(.06,.02,.02),smoothstep(.52,.86,sm)*.55);
float hz=-.12+.13*fbm(vec2(p.x*2.3+3.,1.))+.10*exp(-p.x*p.x*9.),gd=smoothstep(.006,-.006,p.y-hz);vec2 g=vec2(p.x,(p.y-hz))*vec2(3.2,5.2);float a=fbm(g+vec2(0.,T*.03)),b=fbm(g*2.1+7.),v=abs(a-.5)+abs(b-.5)*.35;float lv=smoothstep(.105,.0,v)*(.75+.35*sin(T*1.7+a*20.)+er*1.2);vec3 e=vec3(.055,.022,.022)+vec3(.10,.04,.03)*b;e+=vec3(1.,.26,.03)*lv*1.1+vec3(1.,.72,.22)*smoothstep(.04,0.,v)*1.0;c=mix(c,e,gd);c+=vec3(1.,.42,.08)*exp(-abs(p.y-hz)*16.)*.5;
float j=abs(p.x+(vn(vec2(p.y*6.-T*5.,2.))-.5)*.14)-.05-.07*max(0.,p.y-hz);c+=(vec3(1.,.45,.08)*smoothstep(.16,-.02,j)+vec3(1.,.9,.5)*smoothstep(.03,-.03,j))*er*(1.-gd)*(.55+.6*fbm(vec2(p.x*9.,p.y*5.-T*7.)));return c+vec3(1.,.62,.2)*(dots(p,7.,1.3,.09,1.)+dots(p,12.,2.2,.10,4.)*.9)*(1.3+2.*er);}`;
  // Adrian: Regen über aufgewühltem Meer, am Anfang rollt eine Flutwelle durch
  FX.aqua = `vec3 fx(vec2 p,vec2 uv){float n=fbm(vec2(p.x*1.7+T*.10,p.y*2.6)),m=fbm(vec2(p.x*3.4-T*.14,p.y*4.6+n*2.));vec3 c=mix(vec3(.012,.05,.12),vec3(.12,.25,.38),pow(n*m*3.,1.3));float bl=T/4.3,bf=fract(bl);c+=vec3(.55,.75,1.)*exp(-bf*16.)*(.25+.5*n);
float up=smoothstep(.15,1.0,K)*(1.-smoothstep(1.25,2.3,K))*1.75;for(int i=0;i<5;i++){float k=float(i),x=p.x*(1.5+k*.45)+T*(.35+.16*k)*(mod(k,2.)<.5?1.:-1.)+k*2.1,y=-.12-k*.17+up*(1.-.08*k)+(.085-.006*k)*sin(x*2.2)+.05*sin(x*4.7+T*.9)+.028*(vn(vec2(x*5.,T*.7+k))-.5);float d=p.y-y,w=smoothstep(.006,-.006,d);float dp=clamp(-d*1.4,0.,1.);vec3 s=mix(mix(A,vec3(.55,.92,1.),.35)*(.60-.06*k),vec3(.004,.05,.14),dp);s+=vec3(.6,.95,1.)*pow(vn(vec2(x*5.5+T*.6,(p.y-y)*15.)),5.)*.45*(1.-dp);c=mix(c,s,w);c+=vec3(.86,.97,1.)*(smoothstep(.020,0.,abs(d+.004))*.75+smoothstep(.07,0.,-d)*w*pow(vn(vec2(x*13.,T*1.6)),2.)*.6);}
float rn=0.;for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2(p.x*(15.+k*9.)+p.y*3.2,p.y*(1.9+k*.6)+T*(5.2+k*1.6));vec2 id=floor(g),f=fract(g);float h=h2(id+k*7.);rn+=step(.58,h)*smoothstep(.075,0.,abs(f.x-.5))*smoothstep(0.,.25,f.y)*smoothstep(.75,.35,f.y)*(.6-.2*k);}c+=vec3(.68,.88,1.)*rn*.62;return c+vec3(.9,1.,1.)*dots(p,9.,1.1,.06,3.)*.5;}`;
  // Champion Cynthia: Säulenhalle unter dem Sternenhimmel, Licht von oben, am Anfang reißen drei goldene Drachenklauen das Bild auf
  FX.champ = `vec3 fx(vec2 p,vec2 uv){float r=length(p),ax=abs(p.x),n=fbm(p*1.5+vec2(T*.03,-T*.02)),m=fbm(p*2.9+n*2.3);vec3 c=mix(vec3(.004,.006,.026),vec3(.045,.04,.15),smoothstep(-.8,1.,p.y));c+=mix(B*.7,vec3(.95,.62,.75),smoothstep(.5,.85,m)*.6)*pow(n*m*2.9,2.)*.42;
c+=vec3(.86,.92,1.)*(glint(p,5.,0.,1.)*1.2+glint(p,9.,0.,4.)*.9)+vec3(.8,.86,1.)*dots(p,16.,0.,.05,7.)*.55;
float op=smoothstep(.75,1.6,K),co=ax-.10-.11*max(0.,1.-p.y);c+=mix(A,vec3(1),.35)*(smoothstep(.13,-.13,co)*.15*smoothstep(-1.5,.6,p.y)+exp(-r*3.2)*.5)*op*(.85+.3*vn(vec2(p.x*7.,T*.5)));
float a=atan(p.y,p.x)+T*.05,rg=abs(r-.60);c+=A*(smoothstep(.006,0.,rg)*.8+smoothstep(.003,0.,abs(r-.645))*.5+smoothstep(.03,.0,abs(r-.622))*step(.72,abs(sin(a*24.)))*.28+exp(-rg*22.)*.12)*op;
for(int i=0;i<3;i++){float k=float(i),w=.050+.012*k,x=.43+k*.25,q=(ax-x)/w,b=smoothstep(1.05,.97,abs(q))*smoothstep(-.02,.02,uv.y-.12);float l=pow(clamp(.62-.5*q,0.,1.),2.2)*(.35+.65*op),f=.62+.38*sin(q*13.);vec3 s=mix(vec3(.018,.016,.045),mix(A,vec3(1.,.95,.86),.4)*.50,l*f);s+=A*smoothstep(-.80,-1.,q)*.35*op;c=mix(c,s,b);}
float fy=.13-uv.y,fl=smoothstep(-.002,.002,fy);vec2 g=vec2(p.x/(.10+fy*2.6),1./(.05+fy));float t=smoothstep(.06,0.,abs(fract(g.x*.9)-.5))+smoothstep(.10,0.,abs(fract(g.y*.32)-.5));vec3 s2=vec3(.012,.012,.035)+A*(.05+.10*t)*op+mix(A,vec3(1),.3)*exp(-ax*ax*11.)*.26*smoothstep(.13,.0,fy)*op;c=mix(c,s2,fl);c+=A*smoothstep(.010,0.,abs(fy))*.55*op;
vec2 q=p*rot(-.52);float cl=0.,gl=0.;for(int i=0;i<3;i++){float k=float(i)-1.,z=smoothstep(.45+.10*float(i),.80+.10*float(i),K)*2.8-1.4,e=1.25-.18*abs(k),y=q.y+.06*k,wd=.034*max(0.,1.-y*y/(e*e))*smoothstep(-z-.02,-z+.30,y)*(1.-smoothstep(1.15,2.4,K)*.95),d=abs(q.x-k*.21-.05*y*y+(vn(vec2(y*9.,k))-.5)*.006);cl+=smoothstep(wd,wd*.35,d)*step(.0015,wd);gl+=wd*.45/(d+.035);}float ex=exp(-max(0.,K-.95)*2.1);c=mix(c,vec3(1.,.97,.84),clamp(cl,0.,1.)*ex);c+=A*gl*ex*1.5;
return c+mix(A,vec3(1),.35)*(dots(p,8.,.45,.07,2.)+dots(p,14.,.8,.07,6.)*.7)*op;}`;
  // Champion Delion: Stadion bei Nacht, Scheinwerfer gehen nacheinander an, dann schießt ein Feuerring aus dem Boden
  FX.arena = `vec3 fx(vec2 p,vec2 uv){float r=length(p),n=fbm(p*1.6+vec2(T*.03,0.));vec3 c=mix(vec3(.03,.012,.05),vec3(.012,.02,.075),smoothstep(.2,1.,uv.y))+vec3(.30,.07,.16)*pow(n,2.)*.5;c+=vec3(.85,.9,1.)*glint(p,7.,0.,2.)*.8*smoothstep(.45,.8,uv.y);
float op=smoothstep(1.2,1.7,K);
for(int i=0;i<4;i++){float k=float(i),on=smoothstep(.25+k*.2,.33+k*.2,K),sd=mod(k,2.)<.5?-1.:1.;vec2 o=vec2((sd*(.5-.17*floor(k*.5))+.5-F.x)*R.x,(.97-F.y)*R.y)/min(R.x,R.y),q=p-o;float a=-sd*(.42-.12*floor(k*.5)+.07*sin(T*.5+k*2.)),l=length(q);q=q*rot(-a);float w=.018-q.y*.13;c+=mix(vec3(1.,.93,.78),B,.25)*smoothstep(w,w*.15,abs(q.x))*step(q.y,0.)*exp(-l*1.15)*.42*on;c+=vec3(1.,.96,.86)*(exp(-l*24.)*1.6+.012/(l+.02))*on;}
float st=.30+.09*pow(abs(uv.x-.5)*2.,2.),cr=smoothstep(.003,-.003,uv.y-st)*smoothstep(.13,.135,uv.y);vec2 g=vec2(p.x*42.,uv.y*80.),id=floor(g),f=fract(g)-.5;float h=h2(id);vec3 s=vec3(.022,.014,.04)+mix(A,B,h)*smoothstep(.42,.1,length(f))*(.08+.12*h)*(.6+.4*sin(T*3.+h*40.));s+=vec3(1.)*step(.982,h2(id+floor(T*5.)))*smoothstep(.4,0.,length(f))*.9*smoothstep(.3,.9,K);c=mix(c,s,cr);
float fl=smoothstep(.135,.13,uv.y);c=mix(c,vec3(.035,.018,.03)+A*(.10+.22*op)*exp(-abs(p.x)*2.2)*(.6+.8*uv.y/.13),fl);c+=A*smoothstep(.006,0.,abs(uv.y-.132))*(.2+.6*op);
float y=(uv.y-.10)*R.y/min(R.x,R.y),er=exp(-pow((K-1.25)*2.4,2.)),hh=.10*op+1.5*er,x=abs(p.x),rim=exp(-pow((x-.36)*6.5,2.))+.35*smoothstep(.42,.3,x);float w=fbm(vec2(p.x*5.,y*3.-T*2.6)),v=fbm(vec2(p.x*9.+w*2.,y*5.-T*4.));float fr=clamp((w*.7+v*.7)*1.5-y/max(hh,.02)*.9,0.,1.)*rim*smoothstep(-.05,.02,y)*smoothstep(.95,1.15,K);c=mix(c,vec3(.95,.16,.02),smoothstep(.06,.42,fr)*.9);c=mix(c,vec3(1.35,.52,.05),smoothstep(.34,.72,fr));c=mix(c,vec3(1.6,1.15,.38),smoothstep(.72,1.,fr));
c+=vec3(1.,.5,.15)*(er*.35+op*.13)*exp(-r*1.6);return c+vec3(1.,.6,.2)*(dots(p,8.,1.2,.08,2.)+dots(p,13.,2.,.09,6.)*.8)*op;}`;
  // Champion Troy: Kristallhöhle. Ein X aus Licht (Metagross) schneidet das Dunkel auf, dann leuchten die Kristalle, um die Mitte dreht sich der Regenbogenring einer Mega-Entwicklung
  // Kristalle wachsen unten aus dem Boden und hängen oben von der Decke: drei Flächen je Säule, die mittlere hell, Spitze mit eigener Kante
  FX.kristall = `vec4 kst(vec2 q,float w,float h){float y=q.y/h,sp=1.-w*1.5/h,k=clamp((1.-y)/(1.-sp),0.,1.),ww=w*k,d=max(abs(q.x)-ww,max(-q.y-.3,q.y-h)*.6),fa=q.x/max(w*mix(.55,1.,k),.001);float f=fa<-.38?0.:fa<.42?1.:2.;float li=f<.5?.62:f<1.5?.95:.26;li*=y>sp?1.22:1.;float e=min(abs(fa+.38),abs(fa-.42))*w;e=min(e,abs(y-sp)*h);return vec4(d,li,e,clamp(y,0.,1.));}
vec3 fx(vec2 p,vec2 uv){float mr=min(R.x,R.y),H=R.y/mr,B2=R.x/mr;float r=length(p*vec2(1.,.86)),an=atan(p.y,p.x),op=smoothstep(1.05,1.7,K);float n=fbm(p*2.1+3.),m=fbm(p*4.7+n*1.6);vec3 c=mix(vec3(.004,.010,.016),vec3(.022,.05,.058),pow(n*m*3.,1.6));c+=A*(.03+.17*op)*exp(-r*1.7);
float v=abs(fbm(p*1.5+9.)-.5);c+=A*smoothstep(.016,.0,v)*(.05+.22*op)*(.6+.4*sin(T*1.3+n*18.));
float rg=abs(r-.66);vec3 rb=.5+.5*cos(an+T*.7+vec3(0.,2.1,4.2));c+=mix(rb,vec3(1.),.2)*(smoothstep(.014,0.,rg)*.8+exp(-rg*18.)*.24)*op*(.62+.38*sin(an*3.-T*1.6));
vec2 b=vec2((uv.x-.5)*B2,uv.y*H);for(int L=0;L<3;L++){float l=float(L),fr=1.-.26*(2.-l);for(int i=0;i<8;i++){float k=float(i),h=h1(k*3.1+l*17.3),g=h1(k*5.7+l*11.9+2.),x=(k+.5+(h-.5)*.7)/8.-.5,ra=abs(x)*2.;bool ob=L==1&&mod(k,2.)<.5;vec2 q=vec2(b.x-x*B2*1.08,ob?H-b.y:b.y);float hh=(ob?.20:.16+.10*l)*(.45+.9*g)*(.35+1.35*ra*ra)*min(H,1.5);q=q*rot((x*.75+(g-.5)*.35));q.y+=.05;float w=(.030+.040*h)*(.8+.6*ra);vec4 z=kst(q,w,hh+.05);if(z.x<.05){float in1=smoothstep(.003,-.003,z.x),li=z.y*(.16+.72*op)*fr*(.72+.28*sin(T*.8+k*2.+l))*(.45+.75*z.w);vec3 kc=mix(A*.16,A,min(1.,li*1.5));kc=mix(kc,vec3(.86,1.,.95),smoothstep(.55,1.1,li)*.8)*(.25+li*1.15);kc+=vec3(.8,1.,.93)*smoothstep(.0045,.0,z.z)*.30*fr*(.25+op);kc+=vec3(.7,1.,.9)*smoothstep(.006,0.,abs(z.x))*.22*fr;c=mix(c,kc,in1);c+=A*exp(-max(z.x,0.)*46.)*(1.-in1)*.13*op*fr;}}}
float ex=exp(-max(0.,K-1.1)*2.6),z=smoothstep(.35,.85,K);vec2 q=p*rot(.7854);float x1=abs(q.x),x2=abs(q.y),le=2.2*z;float w1=.040*max(0.,1.-x2*x2/(le*le+.01))*z,w2=.040*max(0.,1.-x1*x1/(le*le+.01))*smoothstep(.55,1.05,K);float xx=smoothstep(w1,w1*.3,x1)*step(.001,w1)+smoothstep(w2,w2*.3,x2)*step(.001,w2);c=mix(c,vec3(.94,1.,.98),clamp(xx,0.,1.)*ex);c+=mix(A,vec3(1.),.35)*(w1*.42/(x1+.04)+w2*.42/(x2+.04))*ex;
c+=mix(A,vec3(1.),.7)*exp(-pow((K-1.2)*5.,2.))*exp(-r*1.8)*1.2;
return c+vec3(.8,1.,.93)*(glint(p,5.,.06,2.)*1.1+glint(p,10.,.1,6.)*.7)*(.3+.7*op)+rb*(dots(p,8.,.5,.07,2.)+dots(p,14.,.9,.07,6.)*.7)*op;}`;
  // Champion Wassili: Bühne im Wasser. Zwei Wasserfälle öffnen sich wie ein Vorhang, dahinter scheint Licht durch die Tiefe, unten liegt das Becken mit Spiegelung, eine Fontäne steigt auf
  FX.becken = `float bca(vec2 p){vec2 q=p+vec2(vn(p*1.7+T*.35),vn(p*1.7-T*.3+5.))*.9;float a=abs(vn(q*2.2+T*.2)-.5),b=abs(vn(q*2.6-T*.24+9.)-.5);return pow(1.-min(1.,(a+b)*1.9),7.);}
vec3 fx(vec2 p,vec2 uv){float mr=min(R.x,R.y),W=R.x/mr,op=smoothstep(.55,1.55,K),x=(uv.x-.5)*W,ax=abs(x);vec2 o=p-vec2(0.,1.15);float an=atan(o.x,-o.y);vec3 c=mix(vec3(.004,.030,.060),vec3(.02,.17,.22),smoothstep(-.9,.9,p.y));
c+=mix(A,vec3(1.),.35)*pow(vn(vec2(an*7.,T*.14))*.65+vn(vec2(an*17.,T*.2+4.))*.4,2.6)*smoothstep(2.3,.1,length(o))*(.25+1.1*op);c+=B*.30*exp(-length(p)*2.1)*op;c+=vec3(.6,1.,.98)*bca(p*2.2)*.30*op;
float hz=.20,y=uv.y-hz,fo=exp(-pow((K-1.35)*1.5,2.));float dy=y*R.y/mr;for(int i=0;i<5;i++){float k=float(i)-2.,h=(.30+.10*(2.-abs(k)))*(op*.75+fo*.9),px=k*.13,u=clamp(dy/max(h,.01),0.,1.),b=abs(x-px-k*.10*u*u-(vn(vec2(dy*14.-T*7.,k))-.5)*.03);c+=vec3(.75,1.,1.)*smoothstep(.022+.03*u,.0,b)*step(0.,dy)*smoothstep(1.,.55,u)*(.35+.6*vn(vec2(x*40.,dy*16.-T*11.)))*op;}
float of=.10+.40*W*op,e=ax-of+(vn(vec2(uv.y*5.-T*1.2,2.))-.5)*.05,cu=smoothstep(-.012,.012,e);float st=vn(vec2(x*34.,uv.y*3.+T*3.2))*.6+vn(vec2(x*78.,uv.y*6.+T*5.4+4.))*.45;vec3 w=mix(vec3(.01,.13,.19),mix(A,vec3(1.),.25)*.75,smoothstep(.25,.85,st));w+=vec3(.9,1.,1.)*smoothstep(.72,1.,st)*.6;w*=.55+.5*smoothstep(.35,.0,e);c=mix(c,w,cu*.94);c+=vec3(.85,1.,1.)*exp(-abs(e)*42.)*.55;
float fl=smoothstep(.003,-.003,y),d=-y;vec2 g=vec2(x/(.12+d*2.2),1./(.04+d));float ri=vn(vec2(g.x*5.,g.y*1.6+T*1.3))*.6+vn(vec2(g.x*11.,g.y*3.1-T*1.7))*.4;vec3 s=mix(vec3(.004,.06,.10),A*.55,ri*.8*(1.-d*2.4))+vec3(.85,1.,1.)*smoothstep(.70,.88,ri)*(.25+.55*op)+mix(A,vec3(1.),.5)*exp(-ax*ax*14.)*.45*op;c=mix(c,s,fl);c+=vec3(.8,1.,1.)*exp(-abs(y)*95.)*(.35+.4*vn(vec2(x*16.,T*3.)));
return c+vec3(.85,1.,1.)*(dots(p,8.,.7,.07,2.)+dots(p,15.,1.2,.08,6.)*.8+glint(p,6.,.05,3.)*.8)*(.4+.6*op);}`;
  // Champion Diantha: Spiegelsaal. Ein Kaleidoskop aus buntem Glas dreht sich, am Anfang springt der Spiegel, goldene Bögen fassen das Bild
  FX.spiegel = `vec3 gl(float h){return h<.2?vec3(1.,.34,.62):h<.4?vec3(.62,.38,1.):h<.6?vec3(.36,.68,1.):h<.8?vec3(1.,.78,.34):vec3(1.,.72,.86);}
vec3 fx(vec2 p,vec2 uv){float mr=min(R.x,R.y),W=R.x/mr,op=smoothstep(.95,1.6,K),r=length(p),n=12.,a=atan(p.y,p.x)+T*.05;float se=6.2832/n,fa=abs(mod(a,se)-se*.5);vec2 q=vec2(cos(fa),sin(fa))*r;vec3 c=mix(vec3(.030,.008,.030),vec3(.10,.03,.09),smoothstep(1.3,.0,r));
vec2 g=q*5.2;g=g*rot(.5+.12*sin(T*.21));g+=vec2(.0,T*.06);vec2 id=floor(g),f=fract(g);float tr=step(f.x+f.y,1.),h=h2(id+tr*17.3);float ed=min(min(f.x,f.y),min(min(1.-f.x,1.-f.y),abs(f.x+f.y-1.)*.707));vec3 gc=gl(h)*(.30+.55*h2(id+tr*5.1+3.))*(.75+.35*sin(T*1.1+h*40.));float gm=smoothstep(.16,.26,r)*smoothstep(1.35,.5,r);c+=gc*smoothstep(.0,.10,ed)*gm*(.10+.62*op);c+=mix(B,vec3(1.),.2)*smoothstep(.035,.0,ed)*gm*(.05+.38*op);
float sw=pow(.5+.5*sin(a*3.-T*.9+r*4.),10.);c+=vec3(1.,.92,.97)*sw*.16*op*smoothstep(1.4,.2,r);
c+=mix(A,vec3(1.),.45)*rays(p,3.,.1)*exp(-r*1.5)*op*.7;float rg=abs(r-.62-.018*cos(a*n));c+=mix(B,vec3(1.),.15)*(smoothstep(.013,.0,rg)*.85+smoothstep(.006,0.,abs(r-.69))*.5+exp(-rg*20.)*.16)*op;
float x=(uv.x-.5)*W,yy=(uv.y-.5)*R.y/mr;for(int i=0;i<2;i++){float k=float(i),X=W*.5-.055-k*.12,b=abs(abs(x)-X),wd=.022-.006*k,m=smoothstep(wd,wd*.8,b),l=pow(max(0.,1.-abs((abs(x)-X)/wd+.35)),1.5);c=mix(c,mix(vec3(.12,.07,.05),mix(B,vec3(1.),.2),l*(.3+.7*op)),m*.9);}
float ex=exp(-max(0.,K-.9)*2.2),z=smoothstep(.45,.9,K);float cr=0.;for(int i=0;i<9;i++){float k=float(i),w=k*.698+h1(k)*.5,L=z*(1.1+h1(k+4.)*.9);vec2 d=vec2(cos(w),sin(w));float u=dot(p,d),v=dot(p,vec2(-d.y,d.x))+(vn(vec2(u*7.,k*3.))-.5)*.13*u;cr+=smoothstep(.009,.0,abs(v))*step(0.,u)*step(u,L);cr+=smoothstep(.006,.0,abs(r-.22-k*.13-.05*sin(a*5.+k)))*step(.62,h2(vec2(floor(a*2.4),k)))*step(r,L);}c+=vec3(1.,.95,.98)*min(cr,1.2)*ex;c+=mix(A,vec3(1.),.7)*exp(-pow((K-1.)*5.,2.))*exp(-r*1.6)*1.3;
return c+vec3(1.,.93,.97)*(glint(p,4.5,.03,2.)*1.2+glint(p,9.,.06,6.)*.8+dots(p,12.,.35,.07,3.)*.6)*(.25+.75*op);}`;
  // Champion Saverio: Bizarroraum. Ein Schachbrett windet sich wie ein Strudel in die Tiefe, in der Mitte öffnet sich der Raum, Uhrzeiger laufen rückwärts
  FX.bizarr = `vec3 fx(vec2 p,vec2 uv){float r=length(p),a=atan(p.y,p.x),op=smoothstep(.55,1.5,K),l=log(r+.03);vec2 q=vec2(14.*a+6.*l,6.*a-14.*l)/6.2832+vec2(T*.22,T*.34);vec2 f=abs(fract(q)-.5);float ch=mod(floor(q.x)+floor(q.y),2.),e=min(.5-f.x,.5-f.y);
float fa=smoothstep(.06,.5,r)*smoothstep(1.7,.6,r);vec3 c=vec3(.018,.006,.040);c+=mix(vec3(.05,.015,.11),A*.42+vec3(.05,.03,.08),ch)*fa*(.25+.75*op)*(.8+.3*sin(T*1.3+r*6.));c+=mix(A,vec3(1.),.35)*smoothstep(.05,.0,e)*fa*(.12+.5*op);
c+=mix(A,vec3(1.),.55)*exp(-r*3.1)*op*.75;c+=A*rays(p,5.,-.16)*exp(-r*1.3)*op*.5;
float rg=abs(r-.60);c+=mix(B,vec3(1.),.15)*(smoothstep(.011,.0,rg)+exp(-rg*24.)*.2)*op;float n=abs(fract(a*12./6.2832+.5)-.5)*6.2832/12.*r;c+=mix(B,vec3(1.),.3)*smoothstep(.012,.004,n)*smoothstep(.49,.50,r)*smoothstep(.57,.56,r)*op;
for(int i=0;i<2;i++){float k=float(i),w=1.57+T*(1.9-k*1.6)+k*2.1,L=.47-.15*k;vec2 d=vec2(cos(w),sin(w));float u=dot(p,d),v=abs(dot(p,vec2(-d.y,d.x)));c+=mix(B,vec3(1.),.35)*smoothstep(.014+.006*k,.004,v)*step(-.05,u)*step(u,L)*op*.8;}
for(int i=0;i<3;i++){float k=float(i),z=(K-.95-k*.16)*1.5,b=max(abs(dot(p,vec2(cos(.5+k+T*.2),sin(.5+k+T*.2)))),abs(dot(p,vec2(-sin(.5+k+T*.2),cos(.5+k+T*.2)))));c+=mix(A,vec3(1.),.6)*smoothstep(.022,.0,abs(b-z))*step(0.,z)*exp(-max(0.,z)*1.4);}
return c+vec3(.95,.86,1.)*(glint(p,5.,.05,3.)*1.1+dots(p,11.,.6,.07,3.)*.7)*(.25+.75*op);}`;
  // Sonderbonbons: Winkel steigen auf wie ein Level-Aufstieg
  // Kraftwerk: Halle mit Rohren, dahinter ein Generatorring, Funken schlagen aus der Mitte. plant = Notstrom (flackert), plantOn = volle Leistung in der Farbe der Energie
  const PLANT = `float kwB(vec2 p,float s,float per){float t=T/per+s*7.31,id=floor(t),f=fract(t),an=h1(id*13.+s*31.)*6.2832;vec2 d=vec2(cos(an),sin(an)),q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)));float w=min(1.,max(0.,q.x)*3.);float j=(vn(vec2(q.x*7.+id*9.,s*5.+floor(f*9.)))-.5)*.24*w+(vn(vec2(q.x*26.+id,s+floor(f*15.)))-.5)*.07*w;float e=exp(-f*3.6)*(.7+.3*sin(f*70.)),v=abs(q.y-j);return min(2.4,.0042/(v+.002)+.013/(v+.06))*e*smoothstep(.08,.24,q.x)*smoothstep(1.25,.45,q.x);}
float kwP(float d,float r){float u=clamp(d/r,-1.,1.);return step(abs(d),r)*(sqrt(1.-u*u)*.8+.5*pow(max(0.,1.-abs(u-.42)*3.2),2.));}
vec3 fx(vec2 p,vec2 uv){const float ON=ONV;float fl=ON>.5?1.:.55+.45*step(.16,vn(vec2(T*5.,3.)))*(.86+.14*sin(T*23.));float r=length(p),a=atan(p.y,p.x);
vec2 g=p*vec2(2.3,1.7)+vec2(.5,.2),gi=floor(g),gf=abs(fract(g)-.5);float se=smoothstep(.47,.5,max(gf.x,gf.y)),n=fbm(p*3.2+gi*3.);vec3 st=ON>.5?mix(vec3(.07,.10,.115),A*.20+vec3(.03),.35):vec3(.062,.105,.125);vec3 c=st*(.45+.75*n+.25*h2(gi))*(1.-.7*se);c*=.35+.95*exp(-r*1.25);
float ni=smoothstep(.022,.014,length(vec2(.5)-gf-vec2(.07)));c+=st*ni*.7;
c=mix(c,st*2.2*kwP(p.y-.83,.055),step(abs(p.y-.83),.055));c=mix(c,st*1.9*kwP(p.y-.69,.032),step(abs(p.y-.69),.032));float px=abs(p.x+.05)-.62;c=mix(c,st*2.*kwP(px,.045),step(abs(px),.045)*step(-.6,p.y));
float sp=T*(ON>.5?1.5:.22),bl=.5+.5*sin(a*14.+sp*6.+r*16.);float in1=smoothstep(.50,.47,r);c=mix(c,st*(.35+1.1*bl*bl),in1*.8);
float rg=smoothstep(.012,0.,abs(r-.535)-.045);float me=.55+.45*sin(a*2.+1.2)+.35*pow(max(0.,cos(a*3.-.8)),8.);c=mix(c,vec3(.24,.30,.34)*me+A*.05,rg);
float k=a*18./6.2832,ki=floor(k),kf=fract(k)-.5;float la=smoothstep(.028,.014,length(vec2(kf*.187,r-.535)));float on=ON>.5?.65+.35*sin(ki*1.047-T*9.):step(.62,h1(ki+floor(T*1.6)*7.));c=mix(c,mix(vec3(.05),mix(A,vec3(1),.55),on*fl),la);c+=A*on*fl*exp(-pow((r-.535)*13.,2.))*exp(-kf*kf*14.)*.5;
float b=kwB(p,1.,1.3)+kwB(p,2.,1.9);if(ON>.5)b+=kwB(p,3.,.9)+kwB(p,4.,1.1)+kwB(p,5.,.7);c+=((ON>.5?mix(A,vec3(1),.35):vec3(.45,.85,1.))*.95+vec3(.08))*min(b,2.6)*(ON>.5?1.:.85);
c+=A*fl*(ON>.5?.75:.20)*exp(-r*2.3)+mix(A,vec3(1),.4)*rays(p,2.8,.16)*exp(-r*1.5)*(ON>.5?.80:.08);
c+=mix(A,vec3(1),.6)*(dots(p,9.,.8,.07,2.)+dots(p,16.,1.5,.08,6.)*.7)*(ON>.5?1.:.55);return c*(ON>.5?1.:.55+.45*fl);}`;
  FX.plant = PLANT.replace('ONV', '0.'); FX.plantOn = PLANT.replace('ONV', '1.');
  FX.level = `vec3 fx(vec2 p,vec2 uv){vec3 c=mix(A*.55,A*.07+vec3(.004,.008,.03),smoothstep(0.,1.5,length(p)));c+=mix(A,vec3(1),.35)*rays(p,2.4,.12)*exp(-length(p)*1.5)*.6;for(int i=0;i<3;i++){float k=float(i),sc=1.5+k*1.1;vec2 g=p*sc;float cx=floor(g.x+.5);float h=h1(cx+k*13.);g.y-=T*(.55+h*.5)*(1.+k*.3)+h*9.;vec2 f=vec2(g.x-cx,fract(g.y)-.5);float id=h2(vec2(cx,floor(g.y))+k*5.);float v=abs(f.y+abs(f.x)*.75-.1);float m=smoothstep(.075,.045,v)*smoothstep(.33,.30,abs(f.x))*step(.45,id);c+=mix(A,vec3(1),.45)*m*(.5-.12*k)*(.5+.5*smoothstep(-.5,.5,f.y+.2));}return c+vec3(.9,.97,1.)*(dots(p,7.,1.1,.06,2.)*.8+glint(p,4.,.4,3.));}`;
  // Items als kleine 3D-Körper, im Schein ihrer Hälfte
  const LIT = `
uniform float I; uniform float Q; uniform float U; uniform float P; uniform vec2 D; uniform vec4 C; uniform float V; uniform sampler2D Y;
vec3 iEnv(vec3 d){vec3 c=mix(vec3(.05,.04,.08),vec3(.42,.46,.58),smoothstep(-.4,1.,d.y));c+=vec3(1.7,1.65,1.55)*smoothstep(.80,.93,dot(d,normalize(vec3(-.55,.72,.5))));c+=vec3(.7)*smoothstep(.10,.03,abs(d.x-.62))*smoothstep(-.3,.3,d.y);c+=mix(A,vec3(1),.15)*1.5*smoothstep(.35,1.,dot(d,normalize(vec3(.7,-.45,-.1))));return c;}
`;
  const MARCH = `
vec4 item(vec2 q){if(dot(q,q)>1.5)return vec4(0);vec3 ro=vec3(0,0,5.),rd=normalize(vec3(q,-5.));float t=3.8,d=1.,mn=9.;for(int i=0;i<60;i++){d=iMap(ro+rd*t);mn=min(mn,d);if(d<.0015||t>6.4)break;t+=d*.8;}
float px=1.6/I;if(d>.01)return vec4(mix(A,vec3(1),.3)*(.16*exp(-mn*5.)+.10*exp(-mn*22.))*smoothstep(1.22,.7,length(q)),0.);vec3 p=ro+rd*t;vec2 e=vec2(.0025,-.0025);vec3 n=normalize(e.xyy*iMap(p+e.xyy)+e.yyx*iMap(p+e.yyx)+e.yxy*iMap(p+e.yxy)+e.xxx*iMap(p+e.xxx));
float me=0.,ro2=.0;vec3 al=iMat(p,n,me,ro2);vec3 L=normalize(vec3(-.5,.75,.6));float df=max(dot(n,L),0.),ao=clamp(iMap(p+n*.14)/.14,0.,1.)*.6+.4;float fr=pow(1.-max(dot(n,-rd),0.),4.);
vec3 c=al*(1.-me)*(df*1.15+.30+.25*n.y)*ao+al*(1.-me)*A*.35*max(-n.y,0.)+al*me*(.16+.34*df)*ao;c+=iEnv(reflect(rd,n))*mix(vec3(.05+.75*fr)*(1.-ro2),al*(1.+fr),me)*mix(ao,1.,.3);c+=mix(A,vec3(1),.3)*fr*.8;return vec4(c,1);}`;
  // Sprühflasche: bauchiger Körper mit Etikett, Hals, Kopf mit Düse und Abzug
  // Ball mit weißer Unterhälfte, Fuge und Knopf; FARBE = Oberhälfte
  const KUGEL = `vec3 iR(vec3 p){p.xy=rot(.10+.05*sin(T*.9))*p.xy;p.yz=rot(.20+.08*sin(T*.57+1.))*p.yz;p.xz=rot(.50*sin(T*.7))*p.xz;return p;}
float iMap(vec3 w){vec3 p=iR(w);float d=length(p)-.88;d=max(d,-max(abs(p.y)-.030,.84-length(p)));float b=max(length(p.xy)-.215,abs(p.z-.80)-.13);b=max(b,-max(abs(length(p.xy)-.150)-.014,.90-p.z));return min(d,b-.012)*.85;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);me=.05;ro=.05;float r=length(p.xy);if(p.z>.5&&r<.232){if(r>.165)return vec3(.05,.045,.06);return vec3(.96,.97,1.)+B*.12*sin(T*2.2);}if(abs(p.y)<.045)return vec3(.05,.045,.06);if(p.y<0.)return vec3(.95,.93,.89);FARBE}`;
  const SPRAY = `vec3 iR(vec3 p){p.xy=rot(.10+.05*sin(T*.9))*p.xy;p.yz=rot(.14)*p.yz;p.xz=rot(-.35+.40*sin(T*.7))*p.xz;return p;}
float iBx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float iMap(vec3 w){vec3 p=iR(w)+vec3(.04,.02,0);vec2 z=vec2(BODY);vec3 e=p-vec3(0,-.92+z.y,0);float r=z.x*(1.-.28*smoothstep(.0,z.y,e.y));vec2 d=vec2(length(e.xz*vec2(1.,1.25))-r+.12,abs(e.y)-z.y+.12);float b=length(max(d,0.))+min(max(d.x,d.y),0.)-.12;float tp=-.92+2.*z.y;float k=max(length(p.xz)-.17,abs(p.y-tp-.06)-.10);vec3 h=p-vec3(-.06,tp+.27,0);float c=iBx(h,vec3(.31,.13,.17),.07);c=min(c,iBx(h-vec3(-.36,.03,0),vec3(.10,.06,.07),.03));vec3 g=h-vec3(-.20,-.22,0);g.xy=rot(-.35)*g.xy;c=min(c,iBx(g,vec3(.04,.14,.07),.03));return min(min(b,k),c)*.8;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w)+vec3(.04,.02,0);vec2 z=vec2(BODY);me=0.;ro=.1;float tp=-.92+2.*z.y;if(p.y>tp+.13||(p.y>tp-.02&&p.x<-.17))return CAP;if(p.y>tp-.02)return vec3(.86,.88,.92);vec2 q=p.xy-vec2(0,-.92+z.y*.82);vec3 c=A*(.80+.25*smoothstep(-.9,.2,p.y));if(abs(q.y)<z.y*.52){ro=.6;c=vec3(.98,.97,.94);if(p.z>0.){float s=MARK;c=mix(c,A*.85,smoothstep(.014,-.014,s));}if(abs(q.y)>z.y*.46)c=CAP;}return c;}`+'MARCH';
  const ITEM = {
    // Glaskugel mit dem Typ-Symbol darin
    energy: `float iS(vec2 u){return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?0.:texture2D(Y,u).r;}
vec4 item(vec2 q){float r=.9,l=length(q);float px=1.5/I;vec3 gl=mix(A,vec3(1),.25)*.05/(abs(l-r)+.09)*smoothstep(1.35,.9,l);if(l>r+px)return vec4(gl,0.);vec2 m=q/r;float z=sqrt(max(0.,1.-dot(m,m)));vec3 n=vec3(m,z);float w=.35*sin(T*.9);vec2 k=m*(.82+.30*(1.-z));k.x=k.x/cos(w)+.10*w;k.y+=.02*sin(T*1.3);vec2 u=vec2(k.x,-k.y)*.72+.5;
float s=iS(u),g=0.;for(int i=0;i<8;i++){float a=float(i)*.785;g+=iS(u+vec2(cos(a),sin(a))*.075)+iS(u+vec2(cos(a+.4),sin(a+.4))*.035);}g/=16.;float sh=iS(u+vec2(-.018,-.03));
float f=fbm(k*2.2+vec2(T*.15,-T*.3)+fbm(k*3.-T*.2));vec3 c=mix(A*.42,mix(A,B,.10)*1.15,smoothstep(.25,.75,f))*(.62+.62*smoothstep(.7,-.9,m.y));c=mix(c,A*.12,smoothstep(.78,1.,length(m))*.55);c+=mix(A,B,.4)*pow(max(0.,dot(n,normalize(vec3(.35,-.8,.35)))),3.)*1.25;c*=1.-.55*g*(1.-s);c=mix(c,A*.08,sh*(1.-s)*.75);c=mix(c,mix(vec3(1),B,.12)*(1.02+.12*sin(T*2.)),s*.97);c+=mix(A,vec3(1),.4)*g*.22;
float fr=pow(1.-z,2.6);vec3 e=iEnv(reflect(vec3(0,0,-1),n));c+=e*(.035+.8*fr);c+=mix(A,vec3(1),.35)*fr*.55;c+=vec3(1)*smoothstep(.035,.0,abs(length(m-vec2(.06,-.02))-.88))*smoothstep(.2,1.,-n.y*.9+n.x*.3)*.6;return vec4(c,smoothstep(px,-px,l-r));}`,
    // TM: Scheibe, die im Licht schillert
    tm: `vec3 iR(vec3 p){p.yz=rot(-.62+.16*sin(T*.8))*p.yz;p.xz=rot(.50*sin(T*.63+.6))*p.xz;return p;}
float iMap(vec3 p){p=iR(p);float r=length(p.xy);float d=max(r-.95,abs(p.z)-.022);d=max(d,.13-r);float h=length(vec2(r-.40,p.z*1.2))-.035;return min(d-.008,h);}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);float r=length(p.xy);float a=atan(p.y,p.x)+T*.9;me=.30;ro=.55;vec2 t=vec2(-p.y,p.x)/r;float ph=(t.x*.8+t.y*.35)+sin(T*.63+.6)*.5;float u=fract(ph*1.15+r*.55);vec3 rb=clamp(abs(mod(u*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);float sp=pow(abs(cos(atan(p.y,p.x)-.9-sin(T*.63+.6)*1.1)),7.);
vec3 c=mix(A,vec3(.70,.74,.84),.18)*.62;c=mix(c,rb*.95+A*.15,sp*.8);c+=vec3(1)*pow(sp,5.)*.5;c*=.92+.08*sin(r*150.);if(r<.42){me=.25;float k=step(.5,fract(a*.4775));c=mix(mix(A,vec3(.02),.72),mix(A,vec3(1),.35),k*step(.27,r)*step(r,.36));}if(r<.23){me=.9;c=vec3(.75,.78,.85);}if(r>.905){me=.8;c=mix(A,vec3(1),.5);}return c;}`+'MARCH',
    // Sonderbonbon: Kugel mit weißem Wirbel, Papierfächer, Goldband (dieselbe Form wie BONBON in clart.js)
    candy: `vec3 iR(vec3 p){p.xy=rot(.38+.08*sin(T*.9))*p.xy;p.yz=rot(.16*sin(T*.57+1.))*p.yz;p.xz=rot(.42*sin(T*.7))*p.xz;return p;}
float iMap(vec3 w){vec3 p=iR(w);float b=length(p)-.53;vec2 u=vec2(abs(p.x)-.44,p.y);float r=length(u),a=atan(u.y,max(u.x,.001)),s=clamp(r/.55,0.,1.);float f=abs(p.z-.024*s*cos(a*12.75))-.024-.03*(1.-s);f=max(f,max((abs(a)-.74)*r,r-.56-.03*cos(a*12.75)));f=max(f,-u.x);vec2 g=vec2(length(p.yz*vec2(1.,1.15))-.135,abs(p.x)-.535);float ri=length(g)-.048;return min(min(b,f*.7),ri)*.9;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);me=0.;ro=.0;float x=abs(p.x);vec2 g=vec2(length(p.yz*vec2(1.,1.15))-.135,x-.535);if(length(g)<.056){me=.7;ro=.1;return vec3(1.,.74,.22);}if(length(p)>.54){ro=.9;vec2 u=vec2(x-.44,p.y);float r=length(u),a=atan(u.y,u.x);vec3 c=mix(vec3(.66,.88,1.),vec3(1.18,1.22,1.25),smoothstep(-.5,.5,cos(a*12.75)));return mix(c,vec3(.16,.52,.95),smoothstep(.012,-.012,abs(r-.475)-.028));}
float r=length(p.xy)/.53,a=atan(p.y,p.x);float st=sin(a*4.+r*4.6);float k=.05+.02/max(r,.05);return mix(vec3(.05,.34,.92),vec3(1.,.99,.97),smoothstep(-k,k,st));}`+MARCH.replace('mn=9.;','mn=9.,tn=t;').replace('mn=min(mn,d);','if(d<mn){mn=d;tn=t;}').replace('if(d>.01)return','float dk=1.;if(d>.01&&mn<px){dk=1.-mn/px;t=tn;d=0.;}if(d>.01)return').replace('return vec4(c,1);','return vec4(c,dk);'), // dk: weicher Rand, sonst wären die dünnen Fächer zackig
    // Toxinrezept: Pergamentrolle mit Totenkopf in giftiger Tinte
    toxin: `vec3 iR(vec3 p){p.xz=rot(.45*sin(T*.7))*p.xz;p.yz=rot(.12*sin(T*.53+1.))*p.yz;p.xy=rot(.07)*p.xy;return p;}
float iBx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float iMap(vec3 w){vec3 p=iR(w);vec3 q=p;q.z+=.05*sin(p.y*3.6);float s=iBx(q,vec3(.56-.012*vn(vec2(p.y*14.,sign(p.x)*3.)),.74,.022),.01);float y=abs(p.y)-.76,r=length(vec2(y,p.z-.05));float c=max(abs(r-.115)-.02,abs(p.x)-.64);c=min(c,max(r-.045,abs(p.x)-.66));return min(s,c)*.8;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);me=0.;ro=.85;float g=vn(p.xy*7.)*.6+vn(p.xy*23.)*.4;vec3 c=mix(vec3(.80,.60,.32),vec3(1.,.90,.66),g);if(abs(p.y)>.63){float r=length(vec2(abs(p.y)-.76,p.z-.05));if(abs(p.x)>.625)c*=.55+.45*step(.5,fract(r*16.));return c*.92;}c*=.82+.18*smoothstep(.56,.40,abs(p.x));if(p.z<-.06)return c;
vec2 q=p.xy-vec2(0,.20);float k=length(q*vec2(1.,1.06))-.29;vec2 j=abs(q-vec2(0,-.30))-vec2(.135,.10);k=min(k,max(j.x,j.y));float e=length((vec2(abs(q.x),q.y)-vec2(.125,-.03))*vec2(1.,.9))-.078;float o=max(abs(q.x)*1.7+q.y+.13,-(q.y+.21));float t=max(abs(abs(q.x)-.045)-.010,q.y+.29);
float in1=smoothstep(.012,-.012,k);float ho=max(smoothstep(.012,-.012,e),max(smoothstep(.01,-.01,o),smoothstep(.006,-.006,t)));vec3 ik=mix(vec3(.40,.08,.72),vec3(.62,.22,.98),vn(q*9.+T*.4));c=mix(c,ik,in1*(1.-ho));c=mix(c,B*(1.1+.35*sin(T*2.4)),smoothstep(.012,-.012,e));
float l=abs(fract((p.y+.60)*9.)-.5),lw=.40-.16*h1(floor((p.y+.60)*9.)+3.);if(p.y<-.24&&p.y>-.60)c=mix(c,vec3(.36,.20,.12),smoothstep(.20,.12,l)*step(abs(p.x+.40-lw),lw)*.8);return c;}`+'MARCH',
    // EP-Teiler: kleines Gerät mit Antenne, auf dem Bildschirm steigen Pfeile auf
    share: `vec3 iR(vec3 p){p.xz=rot(.50*sin(T*.7))*p.xz;p.yz=rot(-.10+.12*sin(T*.53+1.))*p.yz;p.xy=rot(-.08)*p.xy;return p;}
float iBx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float iMap(vec3 w){vec3 p=iR(w)+vec3(0,.10,0);float b=iBx(p,vec3(.60,.74,.17),.13);b=max(b,-iBx(p-vec3(0,.19,.20),vec3(.44,.37,.065),.05));float s=iBx(p-vec3(0,.19,.10),vec3(.45,.38,.045),.02);float k=length((p-vec3(-.30,-.46,.17))*vec3(1,1,1.5))-.105;k=min(k,iBx(p-vec3(.17,-.46,.17),vec3(.21,.055,.05),.045));float a=max(length(p.xz-vec2(.36,0))-.035,abs(p.y-.80)-.13);a=min(a,length(p-vec3(.36,.97,0))-.085);return min(min(b,s),min(k,a))*.85;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w)+vec3(0,.10,0);me=0.;ro=.15;if(p.y>.76&&length(p.xz-vec2(.36,0))<.12){me=.7;return p.y>.87?B:vec3(.72,.76,.82);}vec2 q=p.xy-vec2(0,.19);
if(p.z>.12&&p.z<.152&&abs(q.x)<.44&&abs(q.y)<.37){ro=.6;vec3 c=vec3(.01,.07,.09)+A*.10*step(.86,fract(q.y*14.));float y=fract(q.y*1.35-T*.45+.5)-.5;float v=abs(y/1.35+abs(q.x)*.75-.06);float m=smoothstep(.062,.045,v)*step(abs(q.x),.24)*smoothstep(.36,.26,abs(q.y));return c+B*m*1.7;}
if(p.z>.172&&p.y<-.34)return p.x<-.15?vec3(1.,.30,.24):vec3(.05,.24,.24);return A*(.85+.15*smoothstep(-.7,.7,p.y));}`+'MARCH',
    // Hyperheiler: dieselbe Flasche, höher und mit gelbem Kopf
    cure: SPRAY.replace(/BODY/g, '.44,.60').replace(/CAP/g, 'vec3(.20,.62,.42)').replace('MARK', 'min(max(abs(q.x)-.21,abs(q.y)-.065),max(abs(q.x)-.065,abs(q.y)-.21))'),
    // Itemradar: Handgerät, auf dem runden Schirm kreist der Suchstrahl
    radar: `vec3 iR(vec3 p){p.xz=rot(.45*sin(T*.7))*p.xz;p.yz=rot(-.16+.10*sin(T*.53+1.))*p.yz;return p;}
float iBx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float iMap(vec3 w){vec3 p=iR(w)+vec3(0,.04,0);float c=length(p.xy-vec2(0,.20));float b=max(length(max(vec2(c-.60,abs(p.z)-.10),0.))-.06,-9.);b=min(b,iBx(p-vec3(0,-.58,0),vec3(.27,.36,.13),.10));b=max(b,-max(c-.50,.10-p.z));float s=max(c-.51,abs(p.z-.085)-.02);float k=length((p-vec3(0,-.62,.13))*vec3(1,1,1.4))-.115;float a=min(max(length(p.xz-vec2(.40,0))-.032,abs(p.y-.80)-.16),length(p-vec3(.40,.98,0))-.075);return min(min(b,s),min(k,a))*.85;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w)+vec3(0,.04,0);me=0.;ro=.2;vec2 q=p.xy-vec2(0,.20);float c=length(q);if(p.y>.70&&length(p.xz-vec2(.40,0))<.10){me=.6;return p.y>.89?vec3(1.,.35,.25):vec3(.75,.80,.85);}
if(c<.505&&p.z>.06&&p.z<.13){ro=.7;float a=atan(q.y,q.x),s=fract((a+T*2.2)/6.2832);vec3 o=vec3(.005,.07,.08)+A*.10;o+=B*.55*smoothstep(.014,.0,abs(fract(c*6.)-.5)/6.);o+=B*.35*smoothstep(.010,.0,min(abs(q.x),abs(q.y)));o+=mix(A,B,.4)*pow(1.-s,5.)*1.1;for(int i=0;i<3;i++){float k=float(i),b=k*2.3+.6;vec2 z=vec2(cos(b),sin(b))*(.20+.09*k);float h=fract((atan(z.y,z.x)+T*2.2)/6.2832);o+=vec3(1.,.85,.30)*smoothstep(.045,.02,length(q-z))*pow(1.-h,1.6)*2.2;}return o;}
if(length(p.xy-vec2(0,-.62))<.125&&p.z>.12)return vec3(1.,.42,.22);if(c<.56&&p.z>.10&&p.y>-.35)return vec3(.92,.96,1.);return A*(.70+.2*smoothstep(-.8,.8,p.y));}`+'MARCH',
    // Premium Power Pro: Trinkflasche mit Blitz
    power: `vec3 iR(vec3 p){p.xy=rot(-.16+.05*sin(T*.9))*p.xy;p.yz=rot(.16)*p.yz;p.xz=rot(.45*sin(T*.7))*p.xz;return p;}
float iZ(vec2 q){float y=q.y+.05;return max(max(y*.55-.18-q.x,q.x-.05-y*.12),abs(q.y-.14)-.19);}
float iCy(vec3 p,float r,float h,float k){vec2 d=vec2(length(p.xz)-r+k,abs(p.y)-h+k);return length(max(d,0.))+min(max(d.x,d.y),0.)-k;}
float iMap(vec3 w){vec3 p=iR(w);float r=.42-.05*smoothstep(.16,.0,abs(p.y-.12));float b=iCy(p-vec3(0,-.20,0),r,.70,.09);float c=iCy(p-vec3(0,.60,0),.36-.006*step(.5,fract(atan(p.z,p.x)*6.4)),.13,.04);float t=iCy(p-vec3(0,.82,0),.14,.12,.05);return min(min(b,c),t)*.8;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);me=0.;ro=.1;if(p.y>.725)return vec3(1.,.97,.92);if(p.y>.485)return vec3(.13,.13,.17);if(p.y>.22||p.y<-.72)return mix(A,vec3(1),.12);float a=atan(p.x,p.z);vec2 q=vec2(a*.42,p.y+.25);ro=.5;vec3 c=mix(vec3(.10,.10,.14),vec3(.20,.18,.24),smoothstep(-.4,.4,q.y));c=mix(c,A,smoothstep(.02,.0,abs(abs(q.y)-.43)-.025));float s=min(iZ(q),iZ(-q));return mix(c,mix(B,A,.25)*1.25,smoothstep(.014,-.014,s));}`+'MARCH',
    // Glückshelm: goldener Helm mit Kamm und vierblättrigem Kleeblatt
    helm: `vec3 iR(vec3 p){p.xz=rot(.50*sin(T*.7))*p.xz;p.yz=rot(.20+.06*sin(T*.53+1.))*p.yz;p.xy=rot(.07*sin(T*.9))*p.xy;return p;}
float iK(vec2 q){q=abs(q);return length(q-vec2(.125))-.130;}
float iMap(vec3 w){vec3 p=iR(w)+vec3(0,.22,0);float d=length(p*vec3(1,.92,1))-.72;d=max(abs(d+.03)-.035,-p.y);vec2 b=vec2(length(p.xz)-.80,p.y-.0);float r=length(max(abs(b)-vec2(.13,.045),0.))-.035;vec2 c=vec2(length(p.yz*vec2(.92,1.))-.76,p.x);float k=max(length(max(abs(c)-vec2(.10,.045),0.))-.03,-p.y+.05);float e=length(p*vec3(1,.92,1));float l=max(iK(p.xy-vec2(0,.36)),abs(e-.735)-.045);l=max(l,-p.z);k=max(k,min(p.z,.60-p.y));return min(min(d,r),min(k,l))*.7;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w)+vec3(0,.22,0);me=.75;ro=.1;float e=length(p*vec3(1,.92,1));if(p.z>0.&&iK(p.xy-vec2(0,.36))<.012&&e>.725){me=.1;ro=.2;return mix(vec3(.06,.42,.14),vec3(.25,.85,.32),smoothstep(0.,.17,length(abs(p.xy-vec2(0,.36))-vec2(0.))));}if(abs(p.x)<.085&&e>.735&&p.y>.10&&min(p.z,.60-p.y)<.01){me=.1;ro=.3;return vec3(.88,.20,.16);}if(p.y<.09&&length(p.xz)>.66)return vec3(.95,.58,.12);return mix(vec3(1.,.66,.16),vec3(1.,.86,.42),smoothstep(0.,.8,p.y));}`+'MARCH',
    // Regenbogenorden: goldene Medaille mit sechs Farbfeldern und Perle
    rainbow: `vec3 iR(vec3 p){p.xz=rot(.60*sin(T*.8))*p.xz;p.yz=rot(-.10+.14*sin(T*.57+1.))*p.yz;return p;}
float iMap(vec3 w){vec3 p=iR(w);float r=length(p.xy),a=atan(p.y,p.x);float R=.88+.035*cos(a*12.);vec2 d=vec2(r-R,abs(p.z)-.10);float b=length(max(d+.04,0.))+min(max(d.x,d.y)+.04,0.)-.04;b=max(b,-max(abs(r-.52)-.235,.055-p.z));float g=max(abs(r-.52)-.22,abs(p.z-.05)-.035);float s=abs(sin(a*3.))*r;g=max(g,.022-s*.34);float c=length(p-vec3(0,0,.09))-.235;return min(min(b,g),c)*.75;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);float r=length(p.xy),a=atan(p.y,p.x);if(r<.25&&p.z>.0){me=.1;ro=0.;return vec3(1.,.96,.90);}if(r>.29&&r<.75&&p.z>.045&&p.z<.095&&abs(sin(a*3.))*r>.06){me=.25;ro=.05;float h=floor(a/1.0472+3.)/6.;return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.)*.92+.07;}me=.85;ro=.1;return vec3(1.,.76,.30);}`+'MARCH',
    // Bonuskarte: Fächer aus vier Karten, die vorderste golden mit Plus
    bonus: `vec3 iR(vec3 p){p.xz=rot(.40*sin(T*.7))*p.xz;p.yz=rot(-.12+.10*sin(T*.53+1.))*p.yz;return p;}
float iBx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
vec3 iC(vec3 p,float k){p.y+=.62;p.xy=rot((k-1.5)*(.27+.03*sin(T*1.1)))*p.xy;p.y-=.62;p.z-=(k-1.5)*.075;return p;}
float iMap(vec3 w){vec3 p=iR(w)*1.06;p.y+=.02;float d=9.;for(int i=0;i<4;i++)d=min(d,iBx(iC(p,float(i)),vec3(.40,.57,.022),.02));return d*.8;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w)*1.06;p.y+=.02;float m=9.,k=0.;vec3 q=p;for(int i=0;i<4;i++){vec3 c=iC(p,float(i));float d=iBx(c,vec3(.40,.57,.022),.02);if(d<m){m=d;k=float(i);q=c;}}me=.05;ro=.25;vec2 e=vec2(.40,.57)-abs(q.xy);float f=min(e.x,e.y);if(k>2.5){if(f<.05){me=.7;return vec3(1.,.74,.26);}float s=min(max(abs(q.x)-.21,abs(q.y)-.062),max(abs(q.x)-.062,abs(q.y)-.21));return mix(vec3(1.,.97,.86),vec3(.96,.58,.10),smoothstep(.01,-.01,s));}if(f<.045)return vec3(.93,.96,1.);vec3 c=mix(A*.45,A*1.05,smoothstep(-.6,.6,q.y+.25*k-.3));float r=length(q.xy);return mix(c,vec3(.95,.98,1.),smoothstep(.02,.0,abs(r-.17)-.02)*.8);}`+'MARCH',
    // Schillerpin: geschliffener Goldstern mit Edelstein
    pin: `vec3 iR(vec3 p){p.xz=rot(.65*sin(T*.8))*p.xz;p.yz=rot(.16*sin(T*.57+1.))*p.yz;return p;}
float iSt(vec2 p,float r,float rf){const vec2 k1=vec2(.809016994375,-.587785252292),k2=vec2(-.809016994375,-.587785252292);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float iMap(vec3 w){vec3 p=iR(w);float s=iSt(p.xy,.93,.52);float d=max((s+abs(p.z)*1.15)*.62,abs(p.z)-.40)-.012;float g=(length(p*vec3(1,1,.60))-.262);return min(d,g)*.9;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);if(length(p*vec3(1,1,.60))<.275){me=.35;ro=0.;return mix(A,B,.25)*1.1;}float s=iSt(p.xy,.93,.52);me=.80;ro=.1;return mix(vec3(1.,.70,.20),vec3(1.,.92,.62),smoothstep(-.06,0.,s));}`+'MARCH',
    // Levelball: schwarze Oberhälfte mit gelbem Winkel und roter Spitze · Pokéball (Jan, 31.12.2026): derselbe Ball mit roter Oberhälfte
    lball: KUGEL.replace('FARBE', 'float a=abs(atan(p.x,abs(p.z)+.0001)),h=asin(clamp(p.y/.88,-1.,1.))+a*.80;if(h>1.32)return vec3(.93,.20,.13);if(h>.86)return mix(A,vec3(1.,.74,.10),.6);return vec3(.10,.09,.12);') + 'MARCH',
    ball: KUGEL.replace('FARBE', 'return mix(vec3(.80,.07,.07),vec3(.96,.16,.13),smoothstep(0.,.8,p.y));') + 'MARCH',
    // Wegekreuz: Wegweiser aus Holz
    // Beerentasche: bauchiger Stoffbeutel mit Kordel und gerafftem Rand, vorn eine aufgenähte Beere
    tasche: `vec3 iR(vec3 p){p.xy=rot(.07*sin(T*.9))*p.xy;p.yz=rot(.16)*p.yz;p.xz=rot(.42*sin(T*.65))*p.xz;return p;}
float iMap(vec3 w){vec3 p=iR(w);float a=atan(p.z,p.x),r=length(p.xz);vec3 b=p+vec3(0,.24,0);b.y*=1.08;float f=.022*sin(a*9.)*smoothstep(-.35,.38,p.y);float d=length(b)-.68-f;float y=clamp((p.y-.34)/.50,0.,1.);float rr=.20+.26*y*y+.045*sin(a*9.)*y;float k=max(r-rr,abs(p.y-.58)-.26+.03*sin(a*9.+1.));k=max(k,-max(r-rr+.07,.50-p.y));float h=clamp(.5+.5*(k-d)/.14,0.,1.);d=mix(k,d,h)-.14*h*(1.-h);d=min(d,length(vec2(r-.265,p.y-.40))-.058);return d*.72;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);float a=atan(p.z,p.x),r=length(p.xz);me=0.;ro=.75;if(length(vec2(r-.265,p.y-.40))<.075){ro=.3;return vec3(.96,.66,.20)*(.78+.30*sin(a*26.+p.y*50.));}vec3 c=A*(.62+.30*smoothstep(-.9,.5,p.y))*(.93+.07*sin(p.y*70.)*sin(a*60.));if(p.y>.44)c=mix(c,A*1.15+.08,.6);
if(p.z>0.){vec2 q=p.xy-vec2(0,-.30);float l=length(q)-.235;if(l<.03){ro=.3;c=l>-.005?vec3(.99,.90,.66):mix(vec3(.90,.27,.20),vec3(1.,.66,.52),smoothstep(.13,.03,length(q-vec2(-.08,.09))));}vec2 u=vec2(abs(q.x)-.11,q.y-.285);u=rot(-.55)*u;if(length(u*vec2(1.,2.1))<.115)c=vec3(.78,.93,.42);}return c;}`+'MARCH',
    cross: `vec3 iR(vec3 p){p.xz=rot(.38*sin(T*.6)-.12)*p.xz;p.yz=rot(-.06)*p.yz;return p;}
float iAr(vec3 p,float L){float d=max(abs(p.y)-.165,max(p.x+abs(p.y)*.9-L,-p.x-.50));return (length(max(vec2(d+.03,abs(p.z)-.045),0.))+min(max(d+.03,abs(p.z)-.045),0.)-.025);}
float iMap(vec3 w){vec3 p=iR(w);float b=length(p.xz)-.075-.006*vn(vec2(p.y*7.,atan(p.z,p.x)*3.));b=max(b,abs(p.y+.02)-.92);float tp=length(p-vec3(0,.92,0))-.105;vec3 a=p-vec3(.02,.52,.10);a.xy=rot(.07)*a.xy;vec3 c=p-vec3(-.02,.08,.10);c.x=-c.x;c.xy=rot(.05)*c.xy;float g=length((p-vec3(0,-1.02,0))*vec3(1,2.4,1))-.52+.03*sin(p.x*22.)*sin(p.z*19.);return min(min(min(b,tp),min(iAr(a,.80),iAr(c,.80))),g*.4)*.85;}
vec3 iMat(vec3 w,vec3 n,out float me,out float ro){vec3 p=iR(w);me=0.;ro=.75;if(p.y<-.72&&length(p.xz)>.09)return mix(vec3(.16,.42,.12),vec3(.45,.72,.22),vn(p.xz*16.));if(p.y>.83){me=.9;ro=.1;return vec3(1.,.76,.3);}bool u=p.y>.30;vec2 q=u?vec2(p.x,p.y-.52):vec2(-p.x,p.y-.08);if(abs(p.x)<.09&&p.z<.06)q=p.yx*.6;if(p.z>.04&&length(q-vec2(-.02,0.))<.035){me=.9;ro=.2;return vec3(.95,.85,.6);}float g=vn(vec2(q.x*2.5,q.y*26.)+vn(q*5.)*1.6);vec3 c=mix(vec3(.62,.34,.13),vec3(.98,.68,.34),g);if(!u)c*=vec3(.92,.80,.72);return c*(.8+.2*vn(q*vec2(6.,70.)));}`+'MARCH',
    // Kugelblitz: glühende Kugel, um die Funken schlagen
    pika: `float iB(vec2 q,float sd){float a=atan(q.y,q.x)/6.2832+.5,t=floor(T*9.+sd*3.),r=length(q);float n=(vn(vec2(a*9.+t*3.,sd*7.))-.5)*.30+(vn(vec2(a*31.+t*5.,sd*5.))-.5)*.13;n*=smoothstep(0.,.06,a)*smoothstep(1.,.94,a);float on=smoothstep(.45,.75,vn(vec2(a*4.+t*1.7,sd*11.)));return (.0085/(abs(r-.80-n)+.006))*on;}
vec4 item(vec2 q){float r=.66,l=length(q),px=1.5/I;float arc=iB(q,1.)+iB(q*rot(2.1),2.)+iB(q*rot(4.),3.)*.8;vec3 gl=vec3(1.,.72,.12)*(.10/(max(l-r,0.)+.13))*smoothstep(1.3,.7,l)*.75+(vec3(1.,.95,.6)*arc*.8+vec3(1.,.8,.2)*arc*.4)*smoothstep(1.25,1.,l);if(l>r+px)return vec4(gl,0.);vec2 m=q/r;float z=sqrt(max(0.,1.-dot(m,m)));vec3 n=vec3(m,z);vec2 k=m/(.45+z)+vec2(T*.12,0);float f=fbm(k*2.+fbm(k*2.6-T*.5)*1.6);float ve=smoothstep(.10,0.,abs(f-.5));vec3 c=mix(vec3(.98,.42,.02),vec3(1.,.86,.18),smoothstep(-.8,.9,m.y+.7*(f-.5)));c+=vec3(1.,.95,.7)*ve*.55*z;c+=vec3(1.,.9,.5)*pow(z,3.)*.35;float fr=pow(1.-z,2.4);c+=iEnv(reflect(vec3(0,0,-1),n))*(.14+.5*fr);c+=vec3(1.,.85,.3)*fr*.8;c+=vec3(1.,.95,.7)*arc*.35;return vec4(c,smoothstep(px,-px,l-r));}`
  };
  ITEM.rball = ITEM.energy; // Superball: dieselbe Glaskugel mit eigenem Symbol
  // Trank bis Top-Genesung (potion1 bis potion5): Sprühflasche mit Abzug, mit jeder Stufe größer, eigener Kopf. Die Farbe kommt aus Battle.TRANK
  [['.40,.40', '.36,.23,.69'], ['.46,.46', '.62,.30,.86'], ['.50,.51', '.95,.75,.18'], ['.53,.56', '.88,.92,.98'], ['.56,.61', '.95,.75,.18']].forEach(([b, c], i) => { const T = 'length(vec2(q.x,(q.y+.02-abs(q.x)*.75)*1.1))-.17'; ITEM['potion' + (i + 1)] = SPRAY.replace(/BODY/g, b).replace(/CAP/g, 'vec3(' + c + ')').replace('MARK', i < 4 ? T : 'min(' + T + ',abs(length(q)-.27)-.02)'); });
  for (const k in ITEM) ITEM[k] = ITEM[k].replace('MARCH', MARCH);
  // Wegesrand: das gemalte Bild (wegrand-1 bis -3.webp, tools/wegrand-malen.js) mit Gras im Wind, Schatten unter dem Fund, Lichtstrahlen und Funken. wW: Anker des Bildpunkts (60, 76) im Fenster, Bildbreite, halbe Größe des Funds (0 = ohne Schatten und Strahlen)
  const WEG = `uniform sampler2D wZ;uniform vec4 wW;
vec3 weg(vec2 p){vec2 a=(gl_FragCoord.xy-wW.xy*R)/(wW.z*R.x),u=vec2(.5+a.x,.4471-a.y/1.41667);u.x+=.0024*sin(T*1.6+u.y*34.+u.x*9.)*smoothstep(.6,.76,u.y);
vec3 c=texture2D(wZ,clamp(u,.002,.998)).rgb;float d=max(smoothstep(.60,.97,u.y),smoothstep(.84,1.02,u.x)),s=max(wW.w,.001),on=step(.01,wW.w);vec2 e=(p-vec2(.12,-1.16)*s)/(s*vec2(.95,.26));c*=1.-.62*on*exp(-dot(e,e)*1.7);c=mix(c,vec3(.022,.018,.03),d);
float m=max(c.r,max(c.g,c.b));c*=-log(1.-min(m,.93))/1.75/max(m,.01); // hebt die Tonkurve in MAIN auf
float r=length(p)/s;c+=on*mix(A,vec3(1.,.96,.8),.55)*(exp(-r*r*.7)*.62+rays(p,3.6,.17)*exp(-r*.62)*1.5);
return c+vec3(1.,.94,.68)*(1.-d)*(dots(p,7.,.28,.05,1.)*.9+dots(p,14.,.45,.06,5.)*.6+glint(p,5.,.1,2.)*1.2);}
`;
  FX.weg = WEG + 'vec3 fx(vec2 p,vec2 uv){return weg(p);}';
  FX.wegStein = WEG + FX.gem.replace(/vec3 c=mix\(A\*\.42.*\n/, 'vec3 c=weg(p);\n'); // derselbe Stein wie in gem, nur liegt er am Weg
  const MAIN2 = `
void main(){vec2 g=gl_FragCoord.xy;float sd=0.,e=1e3;
if(C.w!=0.){vec2 o=g-C.xy*R;vec2 n=vec2(cos(C.z),sin(C.z));float al=dot(o,vec2(-n.y,n.x))/P;sd=dot(o,n)/P;sd+=((vn(vec2(al*.022,floor(T*7.)*3.))-.5)*15.+(vn(vec2(al*.09,floor(T*11.)*5.))-.5)*6.)+V;if(sd*C.w<0.)discard;e=abs(sd);}
vec2 p=(g-F*R)/U;vec3 c=fx(p,g/R);float r=length(p*vec2(1.,.9)),w=K*2.2;c+=mix(A,vec3(1),.5)*exp(-pow((r-w)*7.,2.))*exp(-K*2.2)*1.3;
c*=mix(1.,.20,smoothstep(.25,.95,dot(p,D)));c*=mix(1.,.55,smoothstep(.75,.1,r)*.6);
float k=1.-exp(-K*7.)*cos(K*11.);vec2 q=(g-F*R)/(I*max(k,.02));q.y-=.035*sin(T*1.6);vec4 t=item(q);
c=t.a>0.?mix(c,t.rgb,t.a)+(t.a<1.?t.rgb*(1.-t.a)*.0:vec3(0)):c+t.rgb;
float m=max(c.r,max(c.g,c.b)),x=(1.-exp(-m*1.75))/max(m,.001);vec3 tm=mix(c*x,vec3(m*x),smoothstep(1.1,3.,m)*.6);c=mix(tm,clamp(c,0.,1.),t.a*.75);
if(C.w!=0.){float fl=.75+.25*sin(T*31.)*sin(T*17.);c+=vec3(1.,.93,.72)*(1.9/(e+.9))*fl+mix(vec3(1.,.78,.3),A,.45)*(exp(-e/9.)*.55+exp(-e/34.)*.22);}
c+=mix(A,vec3(1),.45)*exp(-r*2.6)*smoothstep(.55,1.,Q)*.55;c*=smoothstep(0.,.35,K);c+=(h2(g+fract(T))-.5)*.02;gl_FragColor=vec4(c,1);}`;
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}';
  const hex = h => { const n = parseInt(String(h || '#8fa8ff').slice(1, 7), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let gl = null, cv = null, dead = false, prog = {}, tex = {}, took = null, cur = null, raf = 0, last = 0, start = 0, slow = 0, q = 1;
  const TAKE = 620; // Millisekunden, bis die gewählte Hälfte den Bildschirm füllt
  const still = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function init(c) {
    if (gl && cv === c) return true; if (dead) return false;
    cv = c; gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) { dead = true; return false; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); prog = {}; tex = {}; cancelAnimationFrame(raf); raf = 0; c.style.opacity = 0; });
    c.addEventListener('webglcontextrestored', () => { prog = {}; tex = {}; buf(); if (cur) loop(); });
    buf(); return true;
  }
  function buf() { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  // Typ-Symbol als Bild für die Glaskugel, Tafel für den Entwicklungsstein; bis es geladen ist, bleibt es schwarz (= kein Symbol)
  function symbol(svg) {
    if (tex[svg]) return tex[svg];
    const t = tex[svg] = gl.createTexture(), im = new Image(), set = src => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    set(null); if (!svg) return t;
    im.onload = () => { if (tex[svg] !== t) return; try { const c = document.createElement('canvas'); c.width = im.width || 256; c.height = im.height || 256; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); set(c); if (cur && !raf) loop(); } catch (e) { root.EvFx.err = 'Symbol: ' + e.message; } };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); return t;
  }
  // Bild als Hintergrund: Die Szene erscheint erst, wenn es da ist
  function bild(src) {
    if (tex[src]) return tex[src]; const o = tex[src] = { t: gl.createTexture(), ok: false }, im = new Image(), fertig = q => { if (tex[src] !== o) return; gl.bindTexture(gl.TEXTURE_2D, o.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (q) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, q); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 40, 30, 255])); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); o.ok = true; if (cur && cur.bild === src && !raf) loop(); };
    im.onload = () => fertig(im); im.onerror = () => fertig(null); im.src = src; return o;
  }
  const wegU = (u, o) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bild(o.bild).t); gl.uniform1i(u.wZ, 1); gl.uniform4f(u.wW, o.ax, 1 - o.ay, o.bw, o.r || 0); gl.activeTexture(gl.TEXTURE0); };
  function get(mode, item) {
    const src = item ? HEAD + FX[mode].replace('float h=p.y+1.02-.62*abs(p.x);', 'float h=max(p.y+1.02-.62*abs(p.x),.45);') /* Flammen füllen auch eine ganze Hälfte */.replace('vec2(.34,.44)', 'vec2(9.)').replace('vec2(.40,.475)', 'vec2(9.)') /* ohne Hintergrund-Mond, dort steht Text */ + LIT + ITEM[item] + MAIN2 : HEAD + FX[mode] + MAIN; if (item) mode += '+' + item;
    if (prog[mode] !== undefined) return prog[mode];
    const P = gl.createProgram();
    for (const [t, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]]) { const s = gl.createShader(t); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(P, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) root.EvFx.err = mode + ': ' + gl.getShaderInfoLog(s); }
    gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return prog[mode] = null;
    const u = {}; for (const n of ['R', 'F', 'T', 'K', 'S', 'A', 'B', 'I', 'Q', 'U', 'P', 'D', 'C', 'V', 'Y', 'wZ', 'wW']) u[n] = gl.getUniformLocation(P, n);
    return prog[mode] = { P, u };
  }
  function drawItems(now) { // eine bis drei Flächen, jede mit eigenem Licht und 3D-Item. cut: Nähte dazwischen; die dritte Fläche liegt über der zweiten
    const s = Math.min(root.devicePixelRatio || 1, 1.5) * q, W = cv.clientWidth, H = cv.clientHeight, w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s)), L = cur.duo || [cur];
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    const t = (now - start) / 1000, T = took ? Math.min(1, (now - took.t) / TAKE) : 0, e = T * T * (3 - 2 * T);
    for (let i = 0; i < L.length; i++) {
      const o = L[i], G = get(o.mode, o.item); if (!G) { cv.style.opacity = 0; return false; }
      const me = took && took.i === i, u = G.u, x = me ? o.x + (0.5 - o.x) * e : o.x, y = me ? o.y + (0.44 - o.y) * e : o.y;
      gl.useProgram(G.P); gl.uniform2f(u.R, w, h); gl.uniform2f(u.F, x, 1 - y); gl.uniform1f(u.T, t % 600 + 7); gl.uniform1f(u.K, still() ? 9 : Math.max(0, t - i * 0.16)); gl.uniform1f(u.S, 1); gl.uniform3fv(u.A, hex(o.a)); gl.uniform3fv(u.B, hex(o.b || o.a));
      const z = o.pop && !still() ? Math.min(1, t / 0.6) - 1 : 0; // pop: Item springt beim Auftritt heraus
      gl.uniform1f(u.I, o.i * s * (me ? 1 + 0.55 * e : 1) * Math.max(0.05, 1 + 2.7 * z * z * z + 1.7 * z * z)); gl.uniform1f(u.U, (cur.duo ? 0.62 : 1) * Math.min(w, h)); gl.uniform1f(u.P, s); gl.uniform1f(u.Q, me ? e : 0); gl.uniform1f(u.V, took ? (took.i > Math.max(0, i - 1) ? 1 : -1) * e * (W + H) * 0.75 : 0); gl.uniform2f(u.D, me ? o.tx * (1 - e) : o.tx || 0, me ? -o.ty * (1 - e) : -(o.ty || 0));
      const c = cur.cut && cur.cut[Math.max(0, i - 1)]; gl.uniform4f(u.C, c ? c[0] : 0, c ? 1 - c[1] : 0, c ? Math.atan2(-c[3], c[2]) : 0, c ? (i ? 1 : -1) : 0);
      if (ITEM[o.item] === ITEM.energy) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, symbol(o.sym || '')); gl.uniform1i(u.Y, 0); }
      if (o.bild) wegU(u, o);
      if (took && !me && T >= 1) continue; gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    cv.style.opacity = 1; return true;
  }
  function draw(now) {
    if (cur.bild && !bild(cur.bild).ok) { start = now; return true; }
    if (cur.duo || cur.item) return drawItems(now);
    const G = get(cur.mode); if (!G) { cv.style.opacity = 0; return false; }
    // Stein scharf, weiche Effekte in halber Auflösung; ist das Gerät zu langsam, wird es gröber
    const stein = cur.mode === 'gem' || cur.mode === 'wegStein', s = (stein || cur.bild ? Math.min(root.devicePixelRatio || 1, 1.5) : 0.75) * q, w = Math.max(1, Math.round(cv.clientWidth * s)), h = Math.max(1, Math.round(cv.clientHeight * s));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(G.P);
    const t = (now - start) / 1000;
    gl.uniform2f(G.u.R, w, h); gl.uniform2f(G.u.F, cur.x, 1 - cur.y); gl.uniform1f(G.u.T, t % 600 + 7); gl.uniform1f(G.u.K, still() ? 9 : t); gl.uniform1f(G.u.S, cur.s || 1); gl.uniform3fv(G.u.A, hex(cur.a)); gl.uniform3fv(G.u.B, hex(cur.b || cur.a));
    if (cur.bild) wegU(G.u, cur);
    if (stein) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, symbol(cur.sym || '')); gl.uniform1i(G.u.Y, 0); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.opacity = 1; return true;
  }
  function loop() {
    cancelAnimationFrame(raf); raf = 0; last = 0; slow = 0;
    const step = now => {
      raf = 0; if (!cur || !cv.isConnected) return;
      if (!document.hidden && now - last >= 30) { // rund 30 Bilder pro Sekunde reichen
        if (last && now - last > 70 && now - last < 500) { if (++slow > 12 && q > 0.45) { q *= 0.75; slow = 0; } } else if (slow) slow -= 0.5;
        last = now; if (!draw(now) || still()) return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  root.EvFx = {
    FX, ITEM, err: '',
    show(c, o) {
      if ((o.duo || [o]).some(x => !FX[x.mode] || x.item && !ITEM[x.item]) || !init(c)) { if (cur && cv === c) { root.EvFx.hide(); c.style.opacity = 0; } return false; } // kein Rest der vorigen Szene
      const neu = !cur || cur.key !== o.key; cur = o; if (neu) took = null; if (neu) { start = performance.now(); c.style.opacity = 0; }
      if (neu || !raf) loop(); return true;
    },
    // gewählte Hälfte nach vorn holen; gibt die Dauer in ms zurück (0 = ohne Animation)
    take(i) { if (!cur || !cur.duo || !raf || still() || took) return 0; took = { i, t: performance.now() }; return TAKE; },
    warm(m) { if (gl && FX[m] && !gl.isContextLost()) get(m); }, // Szene vorab übersetzen, damit der Wechsel nicht hakt
    hide() { cur = null; took = null; cancelAnimationFrame(raf); raf = 0; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
