/* Hintergrund-Effekte der Events und Arenakämpfe (v299): ein kleiner WebGL-Shader je Szene, z. B. Flammen, Wasserlicht, Blitze, Portal, Kristall.
   EvFx.show(canvas, { mode, a, b, x, y, key }): a/b = Farben (#rrggbb), x/y = Mitte der Karte (0..1, y von oben), key = Szene (neuer key startet den Auftritt neu).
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
    // Entwicklungsstein: geschliffener Kristall, dreht sich im eigenen Licht
    gem: `const int N=20;vec3 pl(int i){float f=float(i),r;if(i<6)r=.0;else r=1.;float a=mod(f,6.)*1.0472;if(i<6)return vec3(cos(a),0.,sin(a));a=mod(f,7.)*.8976+.4;if(i<13)return normalize(vec3(cos(a),1.02,sin(a)));return normalize(vec3(cos(a+.3),-.62,sin(a+.3)));}
float off(int i){return i<6?.60:i<13?.735:.715;}
vec3 env(vec3 d){float s=vn(d.xy*3.2+d.z*2.);vec3 c=A*(.05+.42*s*s);c+=vec3(1.)*pow(max(dot(d,normalize(vec3(-.5,.8,-.45))),0.),22.)*1.7;c+=mix(B,A,.4)*pow(max(dot(d,normalize(vec3(.8,-.1,-.6))),0.),12.)*.7;c+=mix(A,B,.5)*smoothstep(.45,1.,d.y)*.35;return c;}
vec3 fx(vec2 p,vec2 uv){float r=length(p);vec3 c=mix(A*.42,A*.04+vec3(.008),smoothstep(.1,1.15,r));c+=mix(A,B,.5)*rays(p,3.1,.16)*exp(-r*1.5)*1.25;c+=mix(B,vec3(1),.4)*(dots(p,8.,.5,.07,2.)+dots(p,13.,.8,.08,6.)*.7);
vec3 ro=vec3(p.x,p.y-.02*sin(T*1.2),-3.)*vec3(2.25/S,2.25/S,1.),rd=vec3(0,0,1);float t=T*.5;mat2 m=rot(t),q=rot(.26);ro.yz=q*ro.yz;rd.yz=q*rd.yz;ro.xz=m*ro.xz;rd.xz=m*rd.xz;float a=-99.,b=99.;vec3 na=vec3(0),nb=vec3(0);float e2=-99.;for(int i=0;i<N;i++){vec3 n=pl(i);float dn=dot(n,rd),o=off(i)-dot(n,ro);float h=o/dn;if(dn<0.){if(h>a){e2=a;a=h;na=n;}else if(h>e2)e2=h;}else if(dn>0.){if(h<b){b=h;nb=n;}}else if(o<0.){a=99.;}}
float ed=smoothstep(.0,.012,b-a);if(a<b){vec3 P=ro+rd*a;vec3 rf=reflect(rd,na),rr=refract(rd,na,1./1.75);float bb=99.;vec3 n2=vec3(0);for(int i=0;i<N;i++){vec3 n=pl(i);float dn=dot(n,rr);if(dn>0.){float h=(off(i)-dot(n,P))/dn;if(h<bb){bb=h;n2=n;}}}vec3 Q=P+rr*bb;vec3 r3=reflect(rr,-n2);float bc=99.;vec3 n3=vec3(0);for(int i=0;i<N;i++){vec3 n=pl(i);float dn=dot(n,r3);if(dn>0.001){float h=(off(i)-dot(n,Q))/dn;if(h<bc){bc=h;n3=n;}}}
float fr=.06+.94*pow(1.-abs(dot(rd,na)),4.);vec3 in1=env(refract(r3,-n3,1.3)+n3*.4)*.75+env(r3)*.65+env(rr)*.35;float co=vn(P.xy*3.+T*.6)*vn(Q.yz*4.-T*.5);in1+=mix(A,B,.45)*exp(-length(P+rr*.7)*2.6)*.75+B*pow(co,2.)*1.1;vec3 g=mix(in1*mix(vec3(1),A*1.4+.05,.75),env(rf)+.12,fr);g+=mix(B,vec3(1),.5)*smoothstep(.022,0.,a-e2)*.4;float gl=pow(max(dot(rf,normalize(vec3(-.4,.7,-.6))),0.),40.);g+=vec3(1)*gl*1.6;c=mix(c,g,ed);}
c+=mix(A,vec3(1),.3)*exp(-abs(r-.28)*6.)*.13;return c;}`
  };
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}';
  const hex = h => { const n = parseInt(String(h || '#8fa8ff').slice(1, 7), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  let gl = null, cv = null, dead = false, prog = {}, cur = null, raf = 0, last = 0, start = 0, slow = 0, q = 1;
  const still = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function init(c) {
    if (gl && cv === c) return true; if (dead) return false;
    cv = c; gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) { dead = true; return false; }
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); prog = {}; cancelAnimationFrame(raf); raf = 0; c.style.opacity = 0; });
    c.addEventListener('webglcontextrestored', () => { prog = {}; buf(); if (cur) loop(); });
    buf(); return true;
  }
  function buf() { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  function get(mode) {
    if (prog[mode] !== undefined) return prog[mode];
    const P = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + FX[mode] + MAIN]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(P, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) root.EvFx.err = mode + ': ' + gl.getShaderInfoLog(s); }
    gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return prog[mode] = null;
    const u = {}; for (const n of ['R', 'F', 'T', 'K', 'S', 'A', 'B']) u[n] = gl.getUniformLocation(P, n);
    return prog[mode] = { P, u };
  }
  function draw(now) {
    const G = get(cur.mode); if (!G) { cv.style.opacity = 0; return false; }
    // Kristall scharf, weiche Effekte in halber Auflösung; ist das Gerät zu langsam, wird es gröber
    const s = (cur.mode === 'gem' ? Math.min(root.devicePixelRatio || 1, 1.5) : 0.75) * q, w = Math.max(1, Math.round(cv.clientWidth * s)), h = Math.max(1, Math.round(cv.clientHeight * s));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(G.P);
    const t = (now - start) / 1000;
    gl.uniform2f(G.u.R, w, h); gl.uniform2f(G.u.F, cur.x, 1 - cur.y); gl.uniform1f(G.u.T, t % 600 + 7); gl.uniform1f(G.u.K, still() ? 9 : t); gl.uniform1f(G.u.S, cur.s || 1); gl.uniform3fv(G.u.A, hex(cur.a)); gl.uniform3fv(G.u.B, hex(cur.b || cur.a));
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
    FX, err: '',
    show(c, o) {
      if (!FX[o.mode] || !init(c)) return false;
      const neu = !cur || cur.key !== o.key; cur = o; if (neu) { start = performance.now(); c.style.opacity = 0; }
      if (neu || !raf) loop(); return true;
    },
    hide() { cur = null; cancelAnimationFrame(raf); raf = 0; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
