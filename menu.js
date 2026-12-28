/* Startmenü (Wunsch des Nutzers, 29.12.2026): Burg bei Nacht mit zwei Toren. Links die Schatzkammer mit den Karten der Session (Sammeln),
   rechts eine endlose Treppe, die in goldenem Licht und Wolken verschwindet (Cardlocke). Neben der Treppe schweben immer wieder Karten von Rivalen, Arenaleitern und Cynthia vorbei.
   Gemalt mit den Bausteinen der Stadien (arena-hd.js, arena-hd2.js). Einheiten: 1,75 CSS-Pixel in der Kulisse, 100 × 138 je Tor.
   Menu.daten({ regal: [Bildadressen], stufe }) = gewählte Session, Menu.trainer([Bildadressen]) = Karten an der Treppe,
   Menu.rein(0 | 1, fertig) = ins Tor hineingehen, fertig() wechselt den Bildschirm. Läuft nur, solange die Startseite zu sehen ist. */
(function (root) {
'use strict';
const K=root.ArenaHD.kit,D=root.ArenaHD2,{TAU,rng,h1,mix,cl,canvas,lin,rad,oval,glow,mist,flame}=K,{box,poly,tiles,banner}=D,sin=Math.sin,cos=Math.cos,$=i=>document.getElementById(i);
const ruhig=()=>root.matchMedia('(prefers-reduced-motion: reduce)').matches,DPR=Math.min(root.devicePixelRatio||1,2);
const D0={regal:[],stufe:1};let TR=[];
// Bilder: lädt eins nicht, kommt die nächste Quelle (bilder.js)
const BI=new Map(),bild=u=>{let e=BI.get(u);if(e)return e;e={im:new Image(),ok:0};BI.set(u,e);if(BI.size>90)BI.delete(BI.keys().next().value);e.im.onload=()=>{e.ok=e.im.naturalWidth?1:-1;if(ruhig())draw(performance.now())};e.im.onerror=()=>{const n=root.Bilder&&navigator.onLine!==false?root.Bilder.weiter(e.im.getAttribute('src')):'';if(n)e.im.src=n;else e.ok=-1};e.im.src=u;return e},da=e=>e.ok===1;
const trainer=i=>{if(!TR.length)return null;const e=bild(TR[i%TR.length]);bild(TR[(i+1)%TR.length]);return da(e)?e.im:null}; // lädt die nächste schon mit
const BLAU={fill:['#4c5480','#5c6694','#707aa8','#8a94c0'],gap:'#2e3358',hi:'#c0cbf0',lo:'#252a4c'},GOLD=['#fff4b0','#f0b83c','#a06a18'],HOLZ=['#d8a470','#a06c44','#5c3a34'];
const wall=(c,x,y,w,h,P,sd,o={})=>{tiles(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],o.tw||13,o.th||7.4,P,sd,{rr:1.2});c.fillStyle=lin(c,0,y,0,y+h,[0,'rgba(192,203,240,.16)'],[.4,'rgba(37,42,76,0)'],[1,'rgba(20,18,54,.55)']);c.fillRect(x,y,w,h)};
/* ---------- Kulisse, einmal gemalt ---------- */
const U=1.75;let W,H,wy,moon,G=[],wolken=[],sterne=[];
const cloudS=(s,P,seed)=>{const q=canvas(s*4.6,s*2.4,DPR*1.4);D.cloud(q.c,s*2.3,s*1.2,s,{P,seed});return q};
function scene(){const st=$('hmStage'),r=st.getBoundingClientRect();if(!r.width)return false;const y0=e=>(e.getBoundingClientRect().top-r.top)/U;W=r.width/U;H=r.height/U;
 const v=$('hmSky');v.width=Math.ceil(r.width*DPR);v.height=Math.ceil(r.height*DPR);const c=v.getContext('2d');c.setTransform(DPR*U,0,0,DPR*U,0,0);
 const d=$('hmDyn');d.width=Math.ceil(r.width*Math.min(DPR,1.5));d.height=Math.ceil(r.height*Math.min(DPR,1.5));
 wy=y0($('hmGates'))-3;moon={x:W/2,y:y0($('hmFan'))+42,r:Math.min(74,W*.33)};G=['hmS','hmC'].map(i=>{const b=$(i).getBoundingClientRect();return{x:(b.left-r.left)/U,y:(b.top-r.top)/U,w:b.width/U,h:b.height/U}});
 const V={x:0,y:0,w:W,h:H};D.skyTo(c,V,wy,[0,'#0a0826'],[.45,'#221c5a'],[.8,'#4c3a7c'],[1,'#7a5a96']);
 sterne=[];const R=rng(9);for(let i=0;i<W*.45;i++){const x=R()*W,y=R()*wy*.62,s=.25+R()*.55;if(Math.hypot(x-moon.x,y-moon.y)<moon.r+3)continue;oval(c,x,y,s,s,'rgba(255,255,255,'+(.35+R()*.5)+')');if(s>.62)sterne.push([x,y,R()*9])}
 const m=moon;glow(c,m.x,m.y,m.r*2.5,'#cfd8ff',.42);glow(c,m.x,m.y,m.r*1.7,'#fff4d0',.5);oval(c,m.x,m.y,m.r,m.r,rad(c,m.x-m.r*.4,m.y-m.r*.4,0,m.x,m.y,m.r*1.15,[0,'#fffdf4'],[.62,'#fdf1cd'],[1,'#e8cf9e']));
 for(const[a,b,s]of[[-.5,-.5,.17],[.4,-.58,.12],[.68,-.05,.13],[-.72,.12,.11],[-.08,-.8,.08],[.2,-.3,.09]]){oval(c,m.x+a*m.r,m.y+b*m.r,m.r*s,m.r*s*.94,'rgba(170,150,140,.34)');oval(c,m.x+a*m.r+m.r*s*.16,m.y+b*m.r+m.r*s*.18,m.r*s*.8,m.r*s*.74,'rgba(255,248,226,.4)')}
 wolken=[[.06,.2,11],[.9,.12,13],[.3,.44,9],[.98,.42,12],[.62,.62,8]].map(([x,y,s],i)=>({q:cloudS(s,['#7a6cb0','#4c4186','#2a2258'],i+4),x:x*W,y:y*wy*.8,v:1.1+i*.5,s}));
 // Hügel, Burg, Tannen
 D.hills(c,V,wy-26,34,30,'#3f3478',4,wy+4);D.hills(c,V,wy-12,26,22,'#2c2460',8,wy+4);
 {const x=W*.855,y=wy-6,T=['#6a62a4','#443c7c','#231e4c'],dach=(u,v,w,h)=>{poly(c,[u-w,v,u,v-h,u+w,v],'#33204e');poly(c,[u-w,v,u,v-h,u+w*.1,v],'#7a4270')},fen=(u,v,w,h)=>{glow(c,u,v+h/2,w*3.4,'#ffb45a',.7);c.fillStyle=lin(c,0,v,0,v+h,[0,'#fff0b0'],[.5,'#ffb04a'],[1,'#e86a5a']);c.beginPath();c.roundRect(u-w/2,v,w,h,[w/2,w/2,0,0]);c.fill()};
  mist(c,x,y,46,20,'#8a6cc0',.4);box(c,x-20,y-34,14,40,T,.6);box(c,x+8,y-44,13,50,T,.6);box(c,x-10,y-24,22,30,T,.6);for(const[a,b]of[[-10,-24],[-4,-24],[2,-24]])box(c,x+a,y+b-3,3.6,4,T,.4);dach(x-13,y-33,9.5,17);dach(x+14.5,y-43,9,20);fen(x-13,y-26,3.4,6);fen(x+14.5,y-35,3.4,6.4);fen(x-1,y-15,3.6,7)}
 {const p=[0,1].map(i=>{const k=canvas(40,52,DPR*U);k.c.translate(20,47);D.pineArt(k.c,false,i);k.c.globalCompositeOperation='source-atop';k.c.fillStyle='rgba(28,22,74,.66)';k.c.fillRect(-20,-47,40,52);return k.cv});const R=rng(5);for(let x=-6;x<W+8;x+=6+R()*6){const s=.42+R()*.42;c.drawImage(p[R()*2|0],x-20*s,wy+2-47*s,40*s,52*s)}}
 mist(c,W/2,wy-2,W*.7,15,'#8a7cc8',.3);
 // Mauer mit Zinnen
 const zw=12,zs=19.5,z0=(W/2)%zs-zs;for(let x=z0;x<W+zs;x+=zs){wall(c,x,wy-9,zw,11,BLAU,Math.round(x)+300,{tw:7,th:5});box(c,x-1,wy-11,zw+2,3,['#c4ccf4','#8a94c0','#4c5480'],.7)}
 wall(c,-2,wy,W+4,H-wy-6,BLAU,8);box(c,-2,wy-1,W+4,4.4,['#c4ccf4','#8a94c0','#4c5480'],.6);c.fillStyle=lin(c,0,wy+3,0,wy+12,[0,'rgba(12,8,40,.5)'],[1,'rgba(12,8,40,0)']);c.fillRect(0,wy+3,W,9);
 {const R=rng(3);for(let i=0;i<W*.25;i++){const x=R()*W,y=wy+8+R()*(H-wy-20);for(let k=0;k<6;k++)oval(c,x+(R()-.5)*9,y+(R()-.5)*3.4,.7+R()*1.5,.5+R()*.8,['rgba(42,116,98,.6)','rgba(74,154,108,.6)','rgba(124,196,124,.5)'][k%3])}}
 for(let x=G[0].x-34;x>-10;x-=96)banner(c,x,wy+18,8,34,'#3a6ae0','#1c2c84');for(let x=G[1].x+G[1].w+34;x<W+10;x+=96)banner(c,x,wy+18,8,34,'#c8402e','#6c1420');
 // warmes Licht auf der Mauer
 const a=G[0],b=G[1];glow(c,a.x+a.w/2,a.y+a.h*.4,a.w*.95,'#ffb45a',.3);glow(c,b.x+b.w/2,b.y+b.h*.3,b.w*1.05,'#ffd27a',.42);
 // Wiese am Fuß
 c.fillStyle=lin(c,0,H-13,0,H,[0,'rgba(12,20,40,0)'],[.4,'#142c38'],[1,'#0b0908']);c.fillRect(0,H-13,W,13);{const R=rng(7);for(let x=0;x<W;x+=4)D.sprig(c,x+R()*3,H-5+R()*2,4+R()*4,R,['#17424a','#2f7460','#5aa078'])}c.fillStyle=lin(c,0,H-7,0,H,[0,'rgba(11,9,8,0)'],[1,'#0b0908']);c.fillRect(0,H-7,W,7);
 for(const i of[0,1])rahmen(i);return true}
/* ---------- Torbögen: 100 × 138 Einheiten ---------- */
const AX=50,AY=47,AR=33,AB=104,T=[{},{}];
const loch=c=>{c.beginPath();c.moveTo(AX-AR,AB);c.lineTo(AX-AR,AY);c.arc(AX,AY,AR,Math.PI,0);c.lineTo(AX+AR,AB);c.closePath()};
const PS=[{P:['#8a5c2c','#c8923e','#eebf62','#ffe6a0'],d:'#5a3614',hi:'#fff6cc'},{P:['#6a6096','#8a80b8','#aea4d6','#d6cef2'],d:'#2c2550',hi:'#fff0c8'}];
function stein(c,P,p,l){const[a,b]=[P.P,cl(l)*2.999],i=Math.floor(b),A=mix(a[i],a[i+1],b-i);c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();const y0=Math.min(...p.map(q=>q[1])),y1=Math.max(...p.map(q=>q[1])),x0=Math.min(...p.map(q=>q[0])),x1=Math.max(...p.map(q=>q[0]));c.lineJoin='round';c.lineWidth=1.3;c.strokeStyle=P.d;c.stroke();c.fillStyle=lin(c,x0,y0,x1,y1,[0,mix(A,'#ffffff',.3)],[.45,A],[1,mix(A,P.d,.5)]);c.fill();c.save();c.clip();c.lineWidth=1;c.strokeStyle='rgba(255,250,226,.4)';c.translate(.5,.6);c.stroke();c.restore()}
function rahmen(i){const b=$(i?'hmC':'hmS').getBoundingClientRect(),k=b.width/100*DPR,P=PS[i],o=T[i],mal=()=>{const f=canvas(100,138,k);return[f.cv,f.c]};o.k=k;const cv=$(i?'hmC':'hmS').querySelector('canvas');cv.width=Math.ceil(100*k);cv.height=Math.ceil(138*k);
 const[f,c]=mal();o.f=f;mist(c,AX+1,AB-24,52,56,'#0a0620',.55);c.save();c.globalCompositeOperation='destination-out';loch(c);c.fill();c.restore();
 // innerer Schatten
 c.save();loch(c);c.clip();c.lineWidth=7;c.strokeStyle='rgba(14,8,30,.28)';loch(c);c.stroke();c.lineWidth=3;c.strokeStyle='rgba(14,8,30,.4)';loch(c);c.stroke();c.restore();
 const N=11,B=9.5,pt=(a,r)=>[AX+cos(a)*r,AY+sin(a)*r];for(let j=0;j<N;j++){const a0=Math.PI+j/N*Math.PI+.012,a1=Math.PI+(j+1)/N*Math.PI-.012,p=[];for(let u=0;u<=4;u++)p.push(pt(a0+(a1-a0)*u/4,AR+B+(j%2?.9:0)));for(let u=4;u>=0;u--)p.push(pt(a0+(a1-a0)*u/4,AR));stein(c,P,p,.62-cos((a0+a1)/2+.9)*-.3+(h1(j,i)-.5)*.3)}
 for(const s of[-1,1])for(let j=0;j<6;j++){const y=AY+.6+j*9.5,x=s<0?AX-AR-B-(j%2?.9:0):AX+AR,w=B+(j%2?.9:0);stein(c,P,[[x,y],[x+w,y],[x+w,Math.min(AB,y+8.700)],[x,Math.min(AB,y+8.700)]],(s<0?.62:.42)+(h1(j,i+5)-.5)*.3)}
 for(const s of[-1,1])box(c,AX+s*(AR+B/2)-6.8,AY-2.4,13.6,3.8,i?['#f4eefc','#aea4d6','#5a5088']:GOLD,.8);
 // Schlussstein
 if(i){const x=AX,y=5;box(c,x-7.5,y-3,15,16,['#e0d8f8','#9a90c8','#4e4480'],2);c.lineWidth=2;c.strokeStyle='#7a4c10';c.beginPath();c.arc(x,y+3.4,3.2,Math.PI,0);c.stroke();c.lineWidth=1.2;c.strokeStyle='#ffe28a';c.beginPath();c.arc(x,y+3.2,3.2,Math.PI,0);c.stroke();box(c,x-4.6,y+3,9.2,7.6,GOLD,1.3);oval(c,x,y+6.1,1.2,1.2,'#3a1c04');c.fillStyle='#3a1c04';c.fillRect(x-.5,y+6.2,1,2.6)}
 else{const x=AX,y=9;box(c,x-7.5,y-7,15,16,GOLD,2);oval(c,x,y+1,5.2,5.6,'#0d2a6a');oval(c,x,y+.8,4.5,4.9,rad(c,x-1.5,y-1.5,0,x,y+1,5.4,[0,'#e6fbff'],[.35,'#58b4ff'],[1,'#1246b0']));oval(c,x-1.5,y-1.4,1.3,.9,'rgba(255,255,255,.85)',-.5)}
 for(const s of[-1,1]){const x=AX+s*(AR+B/2),y=AY+20;if(i){glow(c,x,y-4,22,'#ff9a4a',.4);poly(c,[x-2.3,y,x+2.3,y,x+1.2,y+12,x-1.2,y+12],lin(c,x-2,0,x+2,0,[0,'#c08a5c'],[1,'#5c3a30']));box(c,x-3.3,y-1.8,6.6,3,['#e8ecfa','#8a90a8','#444a68'],.6)}else{glow(c,x,y+3,20,'#ffc45a',.6);poly(c,[x-4.4,y-2,x,y-7,x+4.4,y-2],'#4a2c14');box(c,x-3.2,y-2,6.4,9.5,['#fff8d4','#ffcf62','#d8862a'],1);for(const u of[-3.4,-.4,2.6]){c.fillStyle='#4a2c14';c.fillRect(x+u,y-2,.8,9.5)}box(c,x-4,y+7,8,1.8,['#8a5a30','#5c3a1c','#2c1a0c'],.5)}}
 if(!i){const[r,g]=mal();o.r=r;loch(g);g.clip();g.fillStyle=lin(g,0,12,0,AB,[0,'#4a2a18'],[.5,'#8a5426'],[1,'#c88a3c']);g.fillRect(10,10,80,98);glow(g,50,58,56,'#ffcf7a',.75);for(let x=17;x<84;x+=8.4){g.fillStyle='rgba(50,24,12,.3)';g.fillRect(x,10,.8,98)}for(const y of[43,71,99]){mist(g,50,y+5,46,5,'#2a1208',.6);box(g,14,y,72,3.6,HOLZ,.5);g.fillStyle='rgba(255,236,190,.5)';g.fillRect(14,y,72,.7)}}}
/* Schatzkammer */
const rueck=(c,x,y,w,h)=>{c.fillStyle=lin(c,x,y,x+w,y+h,[0,'#3f6fd8'],[1,'#16296e']);c.beginPath();c.roundRect(x,y,w,h,.9);c.fill();c.strokeStyle='#ecc665';c.lineWidth=.7;c.beginPath();c.roundRect(x+1.3,y+1.3,w-2.6,h-2.6,.6);c.stroke();c.beginPath();c.arc(x+w/2,y+h/2,w*.24,0,TAU);c.stroke()};
const mini=(c,i,x,y,w,h)=>{c.fillStyle='rgba(30,12,6,.4)';c.fillRect(x+1,y+1,w,h);const L=D0.regal.filter(da);if(!L.length)return rueck(c,x,y,w,h);c.save();c.beginPath();c.roundRect(x,y,w,h,.8);c.clip();c.drawImage(L[i%L.length].im,x,y,w,h);c.restore()};
const auf=[0,0],soll=[0,0];
function kammer(t){const o=T[0],cv=$('hmS').querySelector('canvas'),c=cv.getContext('2d'),a=auf[0];c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.drawImage(o.r,0,0);c.setTransform(o.k,0,0,o.k,0,0);c.save();loch(c);c.clip();
 [[43,3,13.4],[71,4,12.8],[99,4,12.8]].forEach(([y,n,w],r)=>{const h=w*1.4,g=2.6;for(let i=0;i<n;i++){const q=r?r*4-1+i:i,j=Math.max(0,sin(t*1.5-q*.5))**10*2.2+a*Math.abs(sin(t*7-q*.6))*6;mini(c,q,AX-(n*(w+g)-g)/2+i*(w+g),y-h-j,w,h)}});
 glow(c,50,20,34+2*sin(t*2),'#ffe0a0',.5+a*.5);const x=((t*17)%190)-50;c.globalAlpha=.16;c.fillStyle='#fff';poly(c,[x,108,x+9,108,x+49,8,x+40,8],'#fff');c.globalAlpha=1;
 for(let i=0;i<9;i++){const u=(t*.16+h1(i,2))%1,b=sin(u*Math.PI);glow(c,20+h1(i,4)*60+sin(t+i)*3,102-u*80,3+h1(i)*2.5,'#fff0b0',b*.9)}
 if(a>.01){c.globalAlpha=a*.5;c.fillStyle='#fff3c4';c.fillRect(10,8,80,100);c.globalAlpha=1}c.restore();c.setTransform(1,0,0,1,0,0);c.drawImage(o.f,0,0)}
/* Endlose Treppe: Stufe n liegt fest im Raum, die Kamera steigt. Oben schlucken goldene Wolken den Weg */
const VX=50,VY=29,WG=[7,9,6].map((s,i)=>cloudS(s*1.5,['#fff3cc','#ffd987','#dd9a4c'],i+21)),WV=[8,10].map((s,i)=>cloudS(s*1.5,['#f4d8c0','#b08ab4','#5c4a8c'],i+31));
/* Trainerkarten: tauchen im Dunst auf, schweben neben der Treppe und ziehen am Betrachter vorbei */
let weg=0;const FOG=Array.from({length:21},(_,i)=>{const f=i/20;return[mix('#e4dcf4','#fff6d8',f),mix('#a99fd0','#ffe3a0',f),mix('#655a92','#e2a860',f),mix('#3a3064','#c8874a',f)]});
function treppe(t,dt){const o=T[1],cv=$('hmC').querySelector('canvas'),c=cv.getContext('2d'),a=auf[1],st=D0.stufe||1;weg+=dt*(.75+a*13);const cam=st+weg;c.setTransform(o.k,0,0,o.k,0,0);c.clearRect(0,0,100,138);c.save();loch(c);c.clip();
 c.fillStyle=lin(c,0,12,0,AB,[0,'#f7c65a'],[.16,'#ffd070'],[.36,'#ee9f58'],[.58,'#a86c8c'],[.8,'#4e3c80'],[1,'#2a2058']);c.fillRect(10,8,80,100);
 glow(c,VX,VY,62,'#ffb93a',.5+.08*sin(t*1.7));glow(c,VX,VY,26,'#ffe9a0',.6);
 c.save();c.globalCompositeOperation='lighter';c.translate(VX,VY);for(let i=0;i<11;i++){const w=i/11*TAU+t*.05,b=.07+.05*sin(t*.9+i*2.1);c.rotate(0);c.fillStyle=rad(c,0,0,4,0,0,84,[0,'rgba(255,240,180,'+b*2.2+')'],[1,'rgba(255,210,120,0)']);c.beginPath();c.moveTo(0,0);c.lineTo(cos(w-.09)*84,sin(w-.09)*84);c.lineTo(cos(w+.09)*84,sin(w+.09)*84);c.fill()}c.restore();
 const wolke=(q,x,y,s,al)=>{c.globalAlpha=al;c.drawImage(q.cv,x-q.w*s/2,y-q.h*s/2,q.w*s,q.h*s);c.globalAlpha=1};
 for(let i=0;i<4;i++){const u=((t*(1.4+i*.4)+i*37)%130)-15;wolke(WG[i%3],i%2?100-u:u,33+i*5,.8-i*.05,.75)}
 const kur=n=>sin(n*.33)*30+sin(n*.13+2)*16,k0=kur(cam),N=38,f=Math.floor(cam);
 for(let n=f+N;n>=f-1;n--){const z=n-cam+.9;if(z<-.5)continue;const k=1/(1+Math.max(z,-.5)*.165),y=VY+(116-VY)*k,x=VX+(kur(n)-k0)*k*cl(z/5),ten=n%10===0,w=(ten?25:18.5)*k,h=5*k,d=6.6*k,F=FOG[Math.round(cl((1-k)*1.28-.12)*20)],al1=cl((N-z)/8);
  // Wolken am Wegrand, ziehen mit vorbei
  if(n%4===1&&z>1){const s=n%8===1?-1:1;wolke(z>9?WG[Math.abs(n)%3]:WV[(n>>2)%2],x+s*(34*k+7),y+5*k,k*1.75,.8*al1*cl(z-1))}
  c.globalAlpha=al1;const p=(yy,ww)=>{c.beginPath();c.moveTo(x-w*ww,yy);c.lineTo(x+w*ww,yy);c.lineTo(x+w,y);c.lineTo(x-w,y);c.closePath()};
  oval(c,x,y+h*1.25,w*.86,h*.6,'rgba(50,24,70,.22)');c.fillStyle=lin(c,x-w,0,x+w,0,[0,F[1]],[.35,F[2]],[1,F[3]]);c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x+w*.9,y+h);c.quadraticCurveTo(x,y+h*1.55,x-w*.9,y+h);c.closePath();c.fill();
  p(y-d,.86);c.fillStyle=lin(c,x-w,y-d,x+w*.6,y,[0,F[0]],[.6,F[1]],[1,F[2]]);c.fill();c.fillStyle='rgba(255,252,230,.75)';c.fillRect(x-w,y-.25*k,w*2,.75*k);
  if(k>.42){c.strokeStyle='rgba(60,44,100,.3)';c.lineWidth=.5*k;c.beginPath();for(const u of[-.4,.25]){c.moveTo(x+w*u,y);c.lineTo(x+w*u*.86,y-d)}c.stroke()}
  if(ten){c.fillStyle=lin(c,0,y,0,y+h,[0,'#fff4b0'],[.5,'#f0b83c'],[1,'#a06a18']);c.fillRect(x-w,y,w*2,1.5*k);if(k>.2&&n>0){c.font='800 '+11*k+'px Cinzel,Georgia,serif';c.textAlign='center';c.lineWidth=2.2*k;c.strokeStyle='rgba(58,24,10,.85)';c.lineJoin='round';c.strokeText(n,x,y-d-1.6*k);c.fillStyle=lin(c,0,y-d-10*k,0,y-d,[0,'#fff7cf'],[1,'#f0b83c']);c.fillText(n,x,y-d-1.6*k)}}
  c.globalAlpha=1;
  const tn=n-Math.floor(st)-7;const tk=tn>=0&&tn%9===0&&z<14?trainer(tn/9):null;if(tk&&z<11.5){const A=cl((11.5-z)/3.2)*cl((z-2.1)/1.5);if(A>0){const s=kur(n)>kur(n-5)?-1:1,cw=Math.min(27.5,47*Math.pow(k,.8)),chh=cw*88/63,sw=.94+.06*cos(t*.7+n),cx=Math.max(AX-AR+cw/2+1.5,Math.min(AX+AR-cw/2-1.5,x+s*(w+cw*.56))),cy=y-chh*.5-3*k+sin(t*1.1+n)*1.2;
   c.globalAlpha=A;glow(c,cx,cy,cw*1.25,'#ffd05a',.75);glow(c,cx,cy,cw*.8,'#fff3c4',.5);
   c.save();c.translate(cx,cy);c.rotate(sin(t*.8+n)*.045+s*.05);c.scale(sw,1);c.shadowColor='rgba(60,24,40,.55)';c.shadowBlur=5*o.k*k;c.shadowOffsetY=2*o.k*k;c.fillStyle='#ecc665';c.beginPath();c.roundRect(-cw/2,-chh/2,cw,chh,cw*.05);c.fill();c.shadowColor='transparent';c.clip();c.drawImage(tk,-cw/2,-chh/2,cw,chh);c.fillStyle='rgba(255,222,150,'+cl((z-3.5)/14)+')';c.fillRect(-cw/2,-chh/2,cw,chh);const g=((t*.34+n)%1.7-.35)*cw*1.6-cw*.5;poly(c,[g,chh/2,g+cw*.16,chh/2,g+cw*.5,-chh/2,g+cw*.34,-chh/2],'rgba(255,255,255,.34)');c.restore();
   wolke(WG[tn%3],cx-cw*.2,cy+chh*.52,cw/34,.8*A);wolke(WG[(tn+1)%3],cx+cw*.34,cy+chh*.56,cw/42,.75*A);
   for(let i=0;i<5;i++){const u=(t*.4+h1(i,n))%1;glow(c,cx+(h1(i,n+3)-.5)*cw*1.25,cy+chh*.4-u*chh*1.05,2.6*k+1,'#fff0b0',A*sin(u*Math.PI))}c.globalAlpha=1}}}
 // Wolkenmeer, in dem die Treppe verschwindet
 for(let i=0;i<6;i++){const u=((t*(.9+i*.23)+i*29)%136)-18,y=VY+3+[5,-3,9,2,-8,7][i];wolke(WG[i%3],i%2?u:100-u,y,[1.1,1.25,.9,1.3,1,.8][i],.88)}
 glow(c,VX,VY-3,34,'#ffcf5a',.42+.1*sin(t*2.1));glow(c,VX,VY-2,15,'#fff3c4',.6);
 for(let i=0;i<12;i++){const u=(t*(.1+h1(i,7)*.1)+h1(i,2))%1;glow(c,18+h1(i,4)*64+sin(t*.8+i)*4,104-u*92,2.2+h1(i)*2.6,'#ffedaa',sin(u*Math.PI)*.95)}
 if(a>.01){glow(c,VX,VY+10,120*a,'#fff4cc',a);}
 c.restore();c.setTransform(1,0,0,1,0,0);c.drawImage(o.f,0,0);c.setTransform(o.k,0,0,o.k,0,0);
 // Licht fällt über die Laibung
 c.save();loch(c);c.lineWidth=1.6;c.strokeStyle='rgba(255,232,160,'+(.55+.15*sin(t*1.7))+')';c.stroke();c.restore();for(const s of[-1,1])flame(c,AX+s*(AR+4.75),AY+19,15,t+s)}
/* ---------- Bewegtes vor der Mauer ---------- */
let zuletzt=0;
function draw(now){const t=now/1000,dt=Math.min(.08,Math.max(0,(now-zuletzt)/1000));zuletzt=now;for(const i of[0,1])auf[i]+=(soll[i]-auf[i])*.14;
 const d=$('hmDyn'),c=d.getContext('2d'),k=Math.min(DPR,1.5)*U;c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,W,H);
 for(const[x,y,p]of sterne){const b=Math.max(0,sin(t*1.3+p))**3;if(b>.05){glow(c,x,y,4.5,'#dfe6ff',b*.8);oval(c,x,y,.8,.8,'rgba(255,255,255,'+b+')')}}
 for(const w of wolken){w.x+=w.v*dt;if(w.x>W+w.s*3)w.x=-w.s*3;c.globalAlpha=.78;c.drawImage(w.q.cv,w.x-w.q.w/2,w.y-w.q.h/2,w.q.w,w.q.h)}c.globalAlpha=1;
 const m=t%11;if(m<.7){const u=m/.7,x=W*(.96-u*.42),y=10+u*34;c.strokeStyle=lin(c,x,y,x+26,y-13,[0,'rgba(255,255,255,'+(1-u)+')'],[1,'rgba(255,255,255,0)']);c.lineWidth=1.1;c.beginPath();c.moveTo(x,y);c.lineTo(x+26,y-13);c.stroke();glow(c,x,y,5,'#ffffff',1-u)}
 if(G[1]){const b=G[1],a=G[0],f=.5+.5*sin(t*13)*sin(t*7.3);for(const s of[.12,.88])glow(c,b.x+b.w*s,b.y+b.h*.45,34+f*4,'#ff9a4a',.3+f*.08);
  for(let i=0;i<16;i++){const r=i%2?b:a,u=(t*(.09+h1(i,8)*.07)+h1(i,3))%1;glow(c,r.x+r.w*(.12+h1(i,5)*.76)+sin(t+i*2)*4,r.y+r.h*.62-u*r.h*.85,1.8+h1(i)*2.2,i%2?'#ffd27a':'#ffe9a0',sin(u*Math.PI)*.85)}}
 kammer(t);treppe(t,dt)}

/* ---------- Ablauf ---------- */
let bereit=false,sicht=true,letzt=0,raf=0,takt=32,teuer=0;
const an=()=>bereit&&sicht&&!document.hidden&&$('home').classList.contains('on')&&!document.querySelector('.ov.on');
function loop(now){raf=requestAnimationFrame(loop);if(!an()||now-letzt<takt)return;letzt=now;const a=performance.now();draw(now);const d=performance.now()-a;teuer+=(d-teuer)*.1;takt=teuer>26?90:teuer>14?48:32} // langsame Geräte: weniger Bilder pro Sekunde
function lay(){if(!$('home').classList.contains('on'))return;bereit=scene();if(!bereit)return;draw(performance.now());if(!raf&&!ruhig())raf=requestAnimationFrame(loop)}
let gr='';new ResizeObserver(()=>{const r=$('hmStage').getBoundingClientRect(),g=Math.round(r.width)+'x'+Math.round(r.height);if(!r.width||g===gr)return;gr=g;lay()}).observe($('hmStage'));
new IntersectionObserver(e=>{sicht=e[e.length-1].isIntersecting}).observe($('hmStage'));
let gehtRein=false;
function rein(i,fertig){if(gehtRein)return;if(ruhig()||!bereit)return fertig();gehtRein=true;soll[i]=1;
 const v=document.createElement('canvas'),w=v.width=innerWidth,h=v.height=innerHeight,c=v.getContext('2d'),r=$(i?'hmC':'hmS').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height*(i?.22:.42),M=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))*1.25,P=i?['255,247,214','255,214,120']:['255,240,200','240,176,70'];
 v.className='hmIris';v.setAttribute('aria-hidden','true');document.body.append(v);
 const t0=performance.now()+(i?380:120),dauer=i?520:380;let um=false;
 const st=n=>{const u=cl((n-t0)/dauer),R=u*u*M*1.3;c.clearRect(0,0,w,h);if(R>1){c.fillStyle=rad(c,x,y,0,x,y,R,[0,'rgba('+P[0]+',1)'],[.62,'rgba('+P[0]+',1)'],[.8,'rgba('+P[1]+',.85)'],[1,'rgba('+P[1]+',0)']);c.fillRect(0,0,w,h)}
  if(u<1)return requestAnimationFrame(st);if(um)return;um=true;try{fertig()}finally{soll[0]=soll[1]=auf[0]=auf[1]=0;weg=0;gehtRein=false;v.classList.add('weg');setTimeout(()=>v.remove(),450)}};requestAnimationFrame(st)}
root.Menu={daten(o){if(o.stufe!==D0.stufe||o.id!==D0.id)weg=0;D0.id=o.id;D0.stufe=o.stufe;D0.regal=o.regal.map(bild);if(bereit&&ruhig())draw(performance.now())},trainer(L){TR=L},rein,lay,get treppe(){return{weg,TR,takt,teuer}}};
})(window);
