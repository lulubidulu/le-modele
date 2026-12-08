import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creeAlterations} from './alteration.js';
const $=s=>document.querySelector(s);
const KEYS=['C','←','÷','×','7','8','9','−','4','5','6','+','1','2','3','=','0','.','(',')'];
const DEF={
 amb:{pixLivre:1,fog:.16,fogCol:'#1a1614',ambiant:.35,neon:1.3,flicker:.45,pix:2.5,grain:.3,vignette:.65,expo:1},
 forme:{arrondi:0,facettes:true},
 col:{mur:'#3a3330',sol:'#231d1a',plafond:'#2e2926',bureau:'#5a3e2b',mac:'#7ee35a',coque:'#e9dfc8',grimoire:'#2a1630',dore:'#c9a24a',papier:'#e9dfc8',calc:'#2b2a2e',touche:'#d9cdb2',chaud:'#e8b84a',neonCol:'#d8d2b8',ciseaux:'#c95a1e'},
 ciseaux:{ouvert:24,repos:3,vitesse:.2,clac:1},
 table:{l:2.2,p:1},
 livre:{n:5,W:.2,H:.29,ep:.0022,bombe:.12,curl:1.1,diag:.5,duree:.9,vars:'x = ? : le nombre caché',syn:'prévoit, prédit, annonce, devine\ngrand, immense, énorme',faces:{}},
 obj:{mac:{x:-.6,z:-.2,r:.3,s:1},grim:{x:0,z:.02,r:0,s:1},calc:{x:.55,z:.08,r:-.22,s:1.3},lampe:{x:.92,z:-.32,r:0,s:1},ciseaux:{x:.3,z:-.02,r:.25,s:1}},
 calc:Object.fromEntries(KEYS.map(k=>[k,k==='×'||k==='7'?'m':k==='='?'b':'p'])),
 lampe:{h:.55,l:.34,inverse:.7,lum:1.2,derive:.6},
 cam:{fov:60,yeux:1.25,recul:.7,yawMax:170,pitchMax:65},
 fdb:{bonus:0}
};
const NUIT={amb:{fogCol:'#2a1630',fog:.2},forme:{arrondi:.8,facettes:false},col:{mur:'#2a1a30',sol:'#160b1a',plafond:'#1d0f22',bureau:'#3a2340',dore:'#ffd36b',chaud:'#ffd36b',neonCol:'#2fae6a',calc:'#1f1a26'}};
const clone=o=>JSON.parse(JSON.stringify(o));
const fusion=(a,b)=>{for(const k in b){if(b[k]&&typeof b[k]==='object'&&a[k]&&typeof a[k]==='object')fusion(a[k],b[k]);else if(k in a)a[k]=b[k];}return a;};
const lire=(k)=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ancien=lire('modele-bureau-cfg-v1');if(ancien&&!ancien.table&&ancien.cam){ancien.cam.recul=DEF.cam.recul;ancien.cam.yeux=DEF.cam.yeux;}
let CFG=fusion(clone(DEF),ancien||{});CFG.livre.faces=(ancien&&ancien.livre&&ancien.livre.faces)||{};
let JEU=lire('modele-bureau-jeu-v1');
const J0={son:.7,sens:1,lum:1,pix:'regie',grain:true,fond:'baleine',texte:1};
let JOUEUR=Object.assign({},J0,lire('modele-joueur-v1')||{});
const sauveJoueur=()=>ecrire('modele-joueur-v1',JOUEUR);
const sauve=()=>ecrire('modele-bureau-cfg-v1',CFG), sauveJeu=()=>ecrire('modele-bureau-jeu-v1',JEU);
const get=p=>p.split('.').reduce((o,k)=>o[k],CFG);
const set=(p,v)=>{const a=p.split('.'),l=a.pop();a.reduce((o,k)=>o[k],CFG)[l]=v;};

/* ---------- moteur ---------- */
const cv=$('#scene');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:false});
R.toneMapping=THREE.ACESFilmicToneMapping;R.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(62,1,.02,40);cam.rotation.order='YXZ';
const fog=new THREE.FogExp2('#1a1614',.16);scene.fog=fog;
const ALT=creeAlterations(THREE,R,scene,cam,window.ALT_DATA);window.ALT=ALT; // altérations : datamosh, fonte, symboles (js/alteration.js)
const tag=(o,n)=>(o.userData.alt=n,o);
const hemi=new THREE.HemisphereLight('#d8d2b8','#1a1412',.35);scene.add(hemi);
const neon=new THREE.PointLight('#d8d2b8',1.3,7,1.4);neon.position.set(0,2.45,-.1);scene.add(neon);
const ecranL=new THREE.PointLight('#8fd3ff',.7,2.2,1.6);scene.add(ecranL);
const lampeL=new THREE.PointLight('#e8b84a',1.2,2.4,1.5);scene.add(lampeL);
const couloirL=new THREE.PointLight('#d8d2b8',.5,4,1.5);couloirL.position.set(0,1.9,6.5);scene.add(couloirL);
let monde=new THREE.Group();scene.add(monde);
const TOP=.75;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

function rbox(w,h,d,r){
 const seg=r>0?5:1,g=new THREE.BoxGeometry(w,h,d,seg,seg,seg);
 if(r>0){r=Math.min(r,w/2,h/2,d/2)*.98;const p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3(),c=new THREE.Vector3(),hw=w/2-r,hh=h/2-r,hd=d/2-r,cl=THREE.MathUtils.clamp;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(cl(v.x,-hw,hw),cl(v.y,-hh,hh),cl(v.z,-hd,hd));v.sub(c);
   if(v.lengthSq()>1e-12){v.normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r);}v.add(c);p.setXYZ(i,v.x,v.y,v.z);}}
 return g;}
const Ro=k=>CFG.forme.arrondi*k;
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.8,flatShading:CFG.forme.facettes,...o});
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o;};
function toile(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.userData.c=c;return t;}
const motif=(rep,f)=>{const t=toile(128,128,f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);return t;};

/* ---------- textures ---------- */
const papierPeint=(ctx,w,h)=>{seed=3;ctx.fillStyle='#d8d4c8';ctx.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){ctx.fillStyle='#c9c4b6';ctx.fillRect(x,0,3,h);}for(let i=0;i<500;i++){ctx.fillStyle=`rgba(60,50,40,${rnd()*.12})`;ctx.fillRect(rnd()*w,rnd()*h,2,2);}};
const moquette=(ctx,w,h)=>{seed=5;ctx.fillStyle='#bdb5a6';ctx.fillRect(0,0,w,h);for(let i=0;i<1400;i++){ctx.fillStyle=`rgba(40,30,25,${rnd()*.25})`;ctx.fillRect(rnd()*w,rnd()*h,2,2);}};
const dalles=(ctx,w,h)=>{ctx.fillStyle='#d8d4c8';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#8a857a';ctx.lineWidth=3;ctx.strokeRect(0,0,w,h);};
const ville=toile(256,180,(x,w,h)=>{let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5e6166');g.addColorStop(1,'#8b8f94');x.fillStyle=g;x.fillRect(0,0,w,h);seed=11;
 for(let i=0;i<14;i++){const bw=14+rnd()*30,bh=40+rnd()*110,bx=i*19-10;x.fillStyle=i%2?'#3a3330':'#4a4440';x.fillRect(bx,h-bh,bw,bh);}
 x.fillStyle='#e8b84a';x.fillRect(150,104,6,7);x.fillStyle='rgba(232,184,74,.25)';x.fillRect(146,100,14,15);});

const BALEINE=[
"......XXXXXXX........",
"....XXXXXXXXXXX......",
"..XXXXXXXXXXXXXXX..TT",
".XXOXXXXXXXXXXXXXXTTT",
"XXXXXXXXXXXXXXXXXXT..",
"XWWWWWWWWWXXXXXXXX...",
".WWWWWWWWWWWWXXX.....",
"..WWWWWWWWWW........."];
function drawFond(x,w,h,t,type){
 if(type==='collines'){let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1e6fd9');g.addColorStop(.6,'#9fdcff');g.addColorStop(.61,'#7ee35a');g.addColorStop(1,'#2f8f2a');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='#5cc93a';x.beginPath();x.ellipse(w*.28,h*1.09,w*.8,h*.4,0,0,7);x.fill();
  x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(w/2,h*.12,w*.56,h*.17,0,0,7);x.fill();}
 else if(type==='damier'){let g=x.createLinearGradient(0,0,0,h*.55);g.addColorStop(0,'#2a0f4a');g.addColorStop(1,'#ff3fa4');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='#ffd36b';x.beginPath();x.arc(w/2,h*.55,h*.28,Math.PI,0);x.fill();x.fillStyle='#ff3fa4';for(let i=0;i<5;i++)x.fillRect(w/2-h*.3,h*.55-i*h*.05-h*.02,h*.6,h*.012*(i+1));
  x.fillStyle='#14062a';x.fillRect(0,h*.55,w,h);x.strokeStyle='#3ff0ff';x.lineWidth=Math.max(1,w/320);
  for(let i=-10;i<=10;i++){x.beginPath();x.moveTo(w/2+i*w*.02,h*.55);x.lineTo(w/2+i*w*.16,h);x.stroke();}
  for(let i=0;i<8;i++){const p=((i+t*.8)%8)/8,y=h*.55+Math.pow(p,2)*h*.45;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}}
 else{const cx=w/2,cy=h*.46;
  for(let i=0;i<16;i++){const a=t*.35+i*Math.PI/8;x.fillStyle=`hsl(${(t*50+i*23)%360} 95% ${i%2?55:68}%)`;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,w*1.3,a,a+Math.PI/8+.01);x.fill();}
  const r=x.createRadialGradient(cx,cy,0,cx,cy,h*.35);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){const bx=((i*97+t*18*(1+i%3))%(w+40))-20,by=h-((t*22*(1+i%2)+i*53)%(h+30)),br=h*(.025+(i%4)*.012);
   const g=x.createRadialGradient(bx-br*.3,by-br*.3,1,bx,by,br);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.4,`hsla(${(i*40+t*60)%360},90%,70%,.35)`);g.addColorStop(1,'rgba(255,255,255,.15)');x.fillStyle=g;x.beginPath();x.arc(bx,by,br,0,7);x.fill();}
  // baleine tournée vers la droite (sens de la nage), calée sur une grille de pixels entiers
  const px=Math.max(2,Math.round(w/70)),n=BALEINE[0].length,L=n*px,tr=12*px*2,
   bx=Math.round((((t*w*.09)%(w+L+tr*2))-L)/px)*px,by=Math.round((cy-px*4+Math.sin(t*2)*h*.05)/px)*px;
  // arc-en-ciel épais et continu derrière la queue : 6 bandes d'un pixel, segments collés qui ondulent
  const ARC=['#ff3b3b','#ff9a1f','#ffe14a','#4fdc4a','#3fa9ff','#9a5cff'];
  for(let k=0;k<12;k++){const sx=bx-(k+1)*px*2,sy=by+px+Math.round(Math.sin(t*6-k*.9))*px;
   ARC.forEach((c,j)=>{x.fillStyle=c;x.fillRect(sx,sy+j*px,px*2,px);});}
  BALEINE.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch==='.')return;x.fillStyle={X:'#2459a8',W:'#e9f6ff',T:'#1d4688',O:'#ffffff'}[ch];x.fillRect(bx+(n-1-i)*px,by+j*px,px,px);}));
  x.fillStyle='#111';x.fillRect(bx+(n-4)*px+Math.round(px*.25),by+3*px+Math.round(px*.25),Math.max(1,Math.round(px*.5)),Math.max(1,Math.round(px*.5)));}
}
const ecranT=toile(320,240,()=>{});
/* retour visuel quand la réalité change : l'icône News clignote, l'écran grésille, sa lumière vacille sur le bureau */
let gres=0;
function signaleOrdi(){JEU.newsNeuf=true;sauveJeu();gres=1.4;majPastille();setTimeout(()=>toast('Quelque chose a changé sur l’ordinateur…'),1400);}
function ecranTick(dt){if(gres>0){gres=Math.max(0,gres-dt);ecranL.intensity=Math.random()<.5?.15:2.4;if(!gres)ecranL.intensity=.7;}}
function gresille(x,w,h){seed=(performance.now()/40|0)||1;const c=x.canvas;
 for(let i=0;i<7;i++){const y=rnd()*h|0,hh=2+rnd()*14|0;x.drawImage(c,0,y,w,hh,(rnd()-.5)*30|0,y,w,hh);}
 for(let i=0;i<500;i++){const g=rnd()*255|0;x.fillStyle=`rgba(${g},${g},${g},.55)`;x.fillRect(rnd()*w|0,rnd()*h|0,2,2);}
 x.fillStyle='rgba(255,255,255,.18)';x.fillRect(0,(performance.now()/3)%h|0,w,6);}
function dessineEcran(){const c=ecranT.userData.c,x=c.getContext('2d');drawFond(x,320,240,performance.now()/1000,JOUEUR.fond);
 if(JEU?.newsNeuf&&performance.now()%900<520){x.save();x.shadowColor='#ffd36b';x.shadowBlur=22;x.fillStyle='#ffd36b';x.beginPath();x.roundRect(18,18,58,58,13);x.fill();x.restore();}
 [['#ff7a00','N'],['#2459a8','P'],['#2fae6a','W']].forEach(([col,l],i)=>{const X=24,Y=24+i*62;x.fillStyle=col;x.beginPath();x.roundRect(X,Y,46,46,10);x.fill();x.fillStyle='rgba(255,255,255,.45)';x.beginPath();x.roundRect(X,Y,46,20,[10,10,0,0]);x.fill();x.fillStyle='#fff';x.font='bold 22px Inter,sans-serif';x.textAlign='center';x.fillText(l,X+23,Y+32);x.textAlign='left';});
 x.fillStyle='rgba(10,40,80,.6)';x.fillRect(0,222,320,18);
 if(gres>0)gresille(x,320,240);
 ecranT.needsUpdate=true;}

dessineEcran();

const pageG=toile(256,352,(x,w,h)=>{x.fillStyle='#e9dfc8';x.fillRect(0,0,w,h);let g=x.createLinearGradient(w-40,0,w,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(60,40,20,.35)');x.fillStyle=g;x.fillRect(0,0,w,h);
 x.strokeStyle='#c9a24a';x.lineWidth=4;x.beginPath();x.arc(128,140,70,0,7);x.stroke();x.beginPath();for(let i=0;i<3;i++){const a=-Math.PI/2+i*2.094;x.lineTo(128+Math.cos(a)*70,140+Math.sin(a)*70);}x.closePath();x.stroke();
 x.beginPath();x.arc(128,140,18,0,7);x.stroke();x.lineWidth=2;for(let i=0;i<6;i++){const a=i*1.047;x.beginPath();x.moveTo(128+Math.cos(a)*78,140+Math.sin(a)*78);x.lineTo(128+Math.cos(a)*92,140+Math.sin(a)*92);x.stroke();}
 seed=21;x.strokeStyle='#8a7d68';for(let l=0;l<6;l++){let px=30;while(px<220){const lw=10+rnd()*30;x.beginPath();x.moveTo(px,250+l*16);x.lineTo(px+lw,250+l*16+rnd()*2);x.stroke();px+=lw+8;}}});
const pageD=toile(256,352,(x,w,h)=>{x.fillStyle='#e9dfc8';x.fillRect(0,0,w,h);let g=x.createLinearGradient(0,0,40,0);g.addColorStop(0,'rgba(60,40,20,.35)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
 x.strokeStyle='#8a7d68';x.lineWidth=2;x.beginPath();x.moveTo(30,200);x.lineTo(230,200);x.moveTo(60,40);x.lineTo(60,230);x.stroke();
 x.setLineDash([6,6]);x.strokeStyle='#2459a8';x.beginPath();x.moveTo(40,150);x.lineTo(225,150);x.stroke();x.setLineDash([]);
 x.strokeStyle='#b5400f';x.lineWidth=3;x.beginPath();x.moveTo(40,215);x.lineTo(225,70);x.stroke();
 x.strokeStyle='#2f7d32';x.lineWidth=4;x.beginPath();for(let i=0;i<=40;i++){const t=i/40,px=45+t*175,py=60+Math.pow((t-.55)*2.2,2)*120;i?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();
 seed=33;x.strokeStyle='#8a7d68';x.lineWidth=2;for(let l=0;l<5;l++){let px=30;while(px<220){const lw=10+rnd()*30;x.beginPath();x.moveTo(px,262+l*16);x.lineTo(px+lw,262+l*16);x.stroke();px+=lw+8;}}});

const lcdT=toile(256,72,()=>{});
function lcd(t){const x=lcdT.userData.c.getContext('2d');x.fillStyle='#9fb58a';x.fillRect(0,0,256,72);x.fillStyle='rgba(30,42,24,.12)';x.fillRect(0,0,256,10);x.fillStyle='#1e2a18';x.font='48px VT323,monospace';x.textAlign='right';x.fillText(t.slice(-12),244,56);lcdT.needsUpdate=true;}

const lampeT=toile(256,512,()=>{});
function dessineLampe(k){const x=lampeT.userData.c.getContext('2d'),inv=CFG.lampe.inverse;x.clearRect(0,0,256,512);
 const r=x.createRadialGradient(128,230,10,128,230,122);r.addColorStop(0,'rgba(232,184,74,.4)');r.addColorStop(1,'rgba(232,184,74,0)');x.fillStyle=r;x.fillRect(0,0,256,512);
 x.lineWidth=6;x.strokeStyle='#1a1412';
 x.fillStyle='#8a7d68';x.fillRect(120,268,16,210);x.strokeRect(120,268,16,210);
 x.fillStyle='#3a3330';x.beginPath();x.ellipse(128,480,72,12+inv*14,0,0,7);x.fill();x.stroke();
 x.fillStyle='#1a1412';x.beginPath();x.ellipse(128,480-inv*5,72,6+inv*6,0,Math.PI,0);x.fill();
 const tw=58+k*40,bw=112+k*70,ty=108,by=270;
 const g=x.createLinearGradient(0,ty,0,by);g.addColorStop(0,'#e9dfc8');g.addColorStop(1,'#e8b84a');x.fillStyle=g;
 x.beginPath();x.moveTo(128-tw,ty);x.lineTo(128+tw,ty);x.lineTo(128+bw,by);x.lineTo(128-bw,by);x.closePath();x.fill();x.stroke();
 x.fillStyle='#5a3e2b';x.beginPath();x.ellipse(128,ty,tw,5+inv*18,0,0,7);x.fill();x.stroke();
 x.fillStyle='#ffe2a0';x.beginPath();x.ellipse(128,by,bw,8+inv*34,0,0,7);x.fill();x.stroke();
 x.fillStyle='#fff6d8';x.beginPath();x.arc(128,by-2+inv*6,14,0,7);x.fill();
 lampeT.needsUpdate=true;}

const toucheT={};
function texTouche(l){const c=CFG.col.touche,id=l+c;if(toucheT[id])return toucheT[id];
 return toucheT[id]=toile(64,64,(x)=>{const ops='÷×−+()'.includes(l);x.fillStyle=l==='='?'#e8b84a':l==='C'?'#a83a2e':c;x.fillRect(0,0,64,64);
  x.fillStyle=l==='C'?'#e9dfc8':ops?'#b5400f':'#2a2522';x.font='bold 36px Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(l,32,35);});}

/* ---------- construction ---------- */
let modeleOrdi=null,modeleCiseaux=null;
let objets={},touches=[],calcG,lampeS,trous=[];
const KS=.046, PAS=.058, slotPos=i=>new THREE.Vector3(((i%4)-1.5)*PAS,.03+.011,-.06+Math.floor(i/4)*PAS);
function jeuInitial(){const k={};KEYS.forEach((l,i)=>{const s=CFG.calc[l];if(s==='p')k[l]={slot:i};else if(s==='b'){const o=CFG.obj.calc;k[l]={slot:-1,x:o.x-.24-(i%3)*.05,z:o.z+.24};}});return {k,m:{},livre:{pages:{},inv:[],vars:{},trous:{}},ruban:[],poubelle:[],ticket:null};}
if(!JEU||!JEU.k)JEU=jeuInitial();if(!JEU.ruban)JEU.ruban=[];if(!JEU.poubelle)JEU.poubelle=[];

function vider(o){o.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material)[].concat(m.material).forEach(x=>x.dispose());});}
function build(){
 vider(monde);scene.remove(monde);monde=new THREE.Group();scene.add(monde);objets={};touches=[];trous=[];
 const C=CFG.col,W=5,zf=-2.6,zb=2.2,H=2.6;
 const mMur=mat(C.mur,{map:motif([6,2],papierPeint),roughness:.95});
 const sol=tag(mesh(new THREE.PlaneGeometry(W,zb-zf),mat(C.sol,{map:motif([10,10],moquette)}),0,0,(zf+zb)/2),'sol');sol.rotation.x=-Math.PI/2;monde.add(sol);
 const pl=tag(mesh(new THREE.PlaneGeometry(W,zb-zf),mat(C.plafond,{map:motif([8,8],dalles)}),0,H,(zf+zb)/2),'plafond');pl.rotation.x=Math.PI/2;monde.add(pl);
 const mur=(w,h,x,y,z,ry)=>{const m=tag(mesh(new THREE.PlaneGeometry(w,h),mMur,x,y,z),'murs');m.rotation.y=ry;monde.add(m);};
 mur(W,H,0,H/2,zf,0);mur(zb-zf,H,-W/2,H/2,(zf+zb)/2,Math.PI/2);mur(zb-zf,H,W/2,H/2,(zf+zb)/2,-Math.PI/2);
 const lp=(W-1)/2;mur(lp,H,-(lp/2+.5),H/2,zb,Math.PI);mur(lp,H,lp/2+.5,H/2,zb,Math.PI);mur(1,H-2.1,0,2.1+(H-2.1)/2,zb,Math.PI);
 monde.add(tag(mesh(new THREE.BoxGeometry(1,2.1,7),mat(C.mur,{side:THREE.BackSide,map:motif([1,6],papierPeint)}),0,1.05,zb+3.5),'couloir'));
 monde.add(tag(mesh(rbox(1.2,.03,.4,Ro(.01)),new THREE.MeshBasicMaterial({color:C.neonCol}),0,H-.02,-.1),'neon'));
 const fen=mesh(new THREE.PlaneGeometry(1.3,.9),new THREE.MeshBasicMaterial({map:ville}),-W/2+.01,1.5,-.6);fen.rotation.y=Math.PI/2;monde.add(tag(fen,'fenetre'));
 const mB=mat(C.bureau,{roughness:.7});
 [[0,1.95,1.36,.06],[0,1.05,1.36,.06],[0,1.5,.06,.96]].forEach(([dz,y,w,h])=>{const f=tag(mesh(new THREE.BoxGeometry(.06,h,w),mB,-W/2+.03,y,-.6+dz),'fenetre');monde.add(f);});
 // bureau
 const T=CFG.table,lx=T.l/2-.05,lz=T.p/2-.05;
 monde.add(tag(mesh(rbox(T.l,.05,T.p,Ro(.025)),mB,0,TOP-.025,0),'table'));
 [[-lx,-lz],[lx,-lz],[-lx,lz],[lx,lz]].forEach(([x,z])=>monde.add(tag(mesh(rbox(.06,TOP-.05,.06,Ro(.03)),mB,x,(TOP-.05)/2,z),'table')));
 monde.add(tag(mesh(new THREE.BoxGeometry(T.l-.1,.45,.03),mB,0,TOP-.28,-lz),'table'));
 // ordinateur : modèle Blender (models/ordinateur.gltf.json, source models/ordinateur.py) ; anciennes boîtes en secours
 const mac=new THREE.Group(),mT=mat(C.mac,{transparent:true,opacity:.72,roughness:.18,depthWrite:false,emissive:C.mac,emissiveIntensity:.15}),mC=mat(C.coque,{roughness:.5});
 if(modeleOrdi){
  const mS=mat('#1e2a18',{roughness:.6}),M={verre:mT,coque:mC,sombre:mS},o=modeleOrdi.clone(true);
  o.traverse(m=>{if(m.isMesh){m.material=M[m.material.name]||mC;if(m.material===mT)m.renderOrder=1;}});
  mac.add(o);
  mac.add(mesh(new THREE.PlaneGeometry(.3,.225),new THREE.MeshBasicMaterial({map:ecranT,toneMapped:false}),0,.27,.212));
 }else{
  mac.add(mesh(rbox(.22,.04,.2,Ro(.02)),mT,0,.02,0));
  mac.add(mesh(rbox(.34,.32,.3,Ro(.06)),mC,0,.25,-.04));
  mac.add(mesh(rbox(.44,.4,.4,Ro(.1)),mT,0,.25,-.02));
  mac.add(mesh(rbox(.4,.35,.02,Ro(.03)),mC,0,.26,.18));
  mac.add(mesh(new THREE.PlaneGeometry(.3,.225),new THREE.MeshBasicMaterial({map:ecranT,toneMapped:false}),0,.27,.191));
  mac.add(mesh(rbox(.36,.02,.13,Ro(.01)),mT,0,.01,.34));
  const kb=new THREE.InstancedMesh(rbox(.022,.01,.022,Ro(.005)),mC,48),d=new THREE.Object3D();
  for(let i=0;i<48;i++){d.position.set(-.16+(i%12)*.029,.022,.295+Math.floor(i/12)*.029);d.updateMatrix();kb.setMatrixAt(i,d.matrix);}mac.add(kb);
  mac.add(mesh(rbox(.06,.025,.09,Ro(.03)),mT,.26,.012,.34));
 }
 objets.mac=mac;
 // grimoire
 const gr=new THREE.Group();construisLivre(gr);objets.grim=gr;
 // calculatrice
 calcG=new THREE.Group();const mK=mat(C.calc,{roughness:.55});
 calcG.add(mesh(rbox(.26,.03,.38,Ro(.03)),mK,0,.015,0));
 calcG.add(mesh(new THREE.BoxGeometry(.22,.004,.075),mat('#121012'),0,.031,-.14));
 const l=mesh(new THREE.PlaneGeometry(.2,.056),new THREE.MeshBasicMaterial({map:lcdT}),0,.034,-.14);l.rotation.x=-Math.PI/2;calcG.add(l);
 const mTrou=mat('#0c0a0b',{roughness:1});
 KEYS.forEach((_,i)=>{const p=slotPos(i),t=mesh(new THREE.BoxGeometry(.05,.002,.05),mTrou,p.x,.031,p.z);calcG.add(t);trous.push(p);});
 calcG.add(mesh(rbox(.23,.03,.05,Ro(.012)),mK,0,.03,-.205));[-1,1].forEach(sg=>calcG.add(mesh(rbox(.012,.055,.04,Ro(.005)),mK,sg*.105,.05,-.215)));
 const rouleau=mesh(new THREE.CylinderGeometry(.028,.028,.19,22),mat('#f6f3ea',{roughness:.9}),0,.05,-.215);rouleau.rotation.z=Math.PI/2;rouleau.userData.ruban=true;calcG.add(rouleau);
 rubanMesh=new THREE.Mesh(geoRuban(.05,1),new THREE.MeshStandardMaterial({map:rubanT,roughness:.9,side:THREE.DoubleSide}));rubanMesh.userData.ruban=true;calcG.add(rubanMesh);majRuban();
 objets.calc=calcG;
 // lampe 2D
 lampeS=new THREE.Sprite(new THREE.SpriteMaterial({map:lampeT,transparent:true,alphaTest:.04}));lampeS.center.set(.5,0);
 const lg=new THREE.Group();lg.add(lampeS);objets.lampe=lg;dessineLampe(0);
 objets.ciseaux=construisCiseaux();
 panierG=tag(construisPanier(),'panier');panierG.position.set(PANIER.x,0,PANIER.z);monde.add(panierG);
 JEU.poubelle.forEach(d=>{const b=tag(bouleDePapier(d.s),'panier');b.position.set(PANIER.x+d.x,d.y,PANIER.z+d.z);b.rotation.set(d.s%3,d.s%5,0);monde.add(b);});
 for(const n in objets){const o=objets[n],c=CFG.obj[n];o.position.set(c.x,TOP,c.z);o.rotation.y=c.r;o.scale.setScalar(c.s);o.traverse(m=>m.userData.obj=n);monde.add(o);}
 lampeS.scale.set(CFG.lampe.l,CFG.lampe.h,1);
 // touches
 for(const lab in JEU.k)poseTouche(lab,JEU.k[lab]);
 ticketG=null;if(JEU.ticket)poseTicket();
 monde.updateMatrixWorld(true);
 applique();
}
function faitTouche(lab){const side=mat(new THREE.Color(CFG.col.touche).multiplyScalar(.7),{roughness:.5}),top=new THREE.MeshStandardMaterial({map:texTouche(lab),roughness:.5});
 const m=new THREE.Mesh(rbox(KS,.022,KS,Ro(.012)),[side,side,top,side,side,side]);m.userData={key:lab,press:0};touches.push(m);return m;}
function poseTouche(lab,st){const m=faitTouche(lab);
 if(st.slot>=0){m.position.copy(trous[st.slot]);calcG.add(m);}
 else{const s=CFG.obj.calc.s;tag(m,'touches');m.scale.setScalar(s);m.position.set(st.x,TOP+.011*s,st.z);m.rotation.y=CFG.obj.calc.r;monde.add(m);}
 m.userData.baseY=m.position.y;}

/* ---------- réglages en direct ---------- */
let yaw=0,pitch=-.5,cibleY=null,cibleP=null,cibleFov=null,fixe=0,besoinBuild=false;
function applique(){const A=CFG.amb;
 fog.color.set(A.fogCol);scene.background=fog.color;
 hemi.intensity=A.ambiant;neon.color.set(CFG.col.neonCol);couloirL.color.set(CFG.col.neonCol);lampeL.color.set(CFG.col.chaud);
 R.toneMappingExposure=A.expo*JOUEUR.lum;
 const dpr=Math.min(devicePixelRatio||1,2);const insp=typeof modeLivre!=='undefined'&&(modeLivre||modeTicket);R.setPixelRatio(JOUEUR.pix==='net'?dpr:JOUEUR.pix==='gros'?1/4:Math.min(dpr,1/A.pix));taille();
 $('#grain').style.opacity=JOUEUR.grain?A.grain:0;$('#vig').style.opacity=JOUEUR.grain?A.vignette:.25;
 cam.position.set(0,CFG.cam.yeux,CFG.cam.recul);
 const lp=objets.lampe;if(lp){lp.updateMatrixWorld(true);lampeL.position.copy(lp.localToWorld(new THREE.Vector3(0,CFG.lampe.h*.48,.05)));}
 const mc=objets.mac;if(mc){mc.updateMatrixWorld(true);ecranL.position.copy(mc.localToWorld(new THREE.Vector3(0,.27,.35)));}
}
function taille(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;if(cibleFov===null&&!pince)cam.fov=CFG.cam.fov*(w<h?1.35:1);cam.updateProjectionMatrix();}
addEventListener('resize',taille);

/* ---------- calculatrice ---------- */
let expr='',gagne=false;
function calcule(s){let i=0;const pk=()=>s[i];
 const num=()=>{if(pk()==='('){i++;const v=add();if(pk()===')')i++;return v;}if(pk()==='-'){i++;return -num();}const j=i;while(i<s.length&&/[0-9.]/.test(s[i]))i++;if(j===i)throw 0;return parseFloat(s.slice(j,i));};
 const mul=()=>{let v=num();while(pk()==='*'||pk()==='/'){const o=s[i++],w=num();v=o==='*'?v*w:v/w;}return v;};
 const add=()=>{let v=mul();while(pk()==='+'||pk()==='-'){const o=s[i++],w=mul();v=o==='+'?v+w:v-w;}return v;};
 const v=add();if(i<s.length||!isFinite(v))throw 0;return v;}
function appuie(lab){gagne=false;
 if(lab==='C')expr='';else if(lab==='←')expr=expr.slice(0,-1);
 else if(lab==='='){try{const av=expr;expr=String(+calcule(expr).toPrecision(10));imprime(av.replace(/\*/g,'×').replace(/\//g,'÷')+' =','      '+expr);}catch(e){expr='';lcd('Err');return;}}
 else expr+={'×':'*','÷':'/','−':'-'}[lab]||lab;
 lcd(expr.replace(/\*/g,'×').replace(/\//g,'÷')||'0');}
/* On lit les touches trou par trou, de gauche à droite et de haut en bas.
   Un trou vide, C ou ← coupe la lecture. Si un morceau lu forme une égalité vraie, l'écran affiche « won » tout seul. */
function lectureCalc(){const L=Array(KEYS.length).fill(null);for(const l in JEU.k){const s=JEU.k[l].slot;if(s>=0)L[s]=l;}return L;}
function verifieWon(init){const seq=lectureCalc().map(l=>l===null||l==='C'||l==='←'?' ':({'×':'*','÷':'/','−':'-'}[l]||l)).join('');
 const ok=seq.split(' ').some(seg=>{const P=seg.split('=');if(P.length<2||P.some(p=>!p))return false;try{const v=P.map(calcule);return v.every(x=>Math.abs(x-v[0])<1e-9);}catch(e){return false;}});
 if(ok&&!gagne){gagne=true;lcd('won');if(!init)imprime('* won *');[1320,1760,2200].forEach((f,i)=>setTimeout(()=>clic(f),200+i*120));}
 else if(!ok&&gagne){gagne=false;lcd(expr.replace(/\*/g,'×').replace(/\//g,'÷')||'0');}}
let ac;function clic(f){if(!JOUEUR.son)return;try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.04*JOUEUR.son,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.06);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.07);}catch(e){}}
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('vu');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('vu'),1800);}

/* ---------- interactions ---------- */
const ray=new THREE.Raycaster();ray.camera=cam;const ptr=new THREE.Vector2(),plan=new THREE.Plane(new THREE.Vector3(0,1,0),-(TOP+.03)),pt=new THREE.Vector3();
const doigts=new Map();let geste=null,pince=null;
function vise(e){ptr.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(ptr,cam);}
let dernierPt=null;function touche(e){vise(e);const h=ray.intersectObjects([...touches,...Object.values(objets),...(ticketG?[ticketG]:[])],true)[0];dernierPt=h&&h.point;return h&&h.object;}
function estCoin(n,p){if(!p||!(n==='grim'||n==='calc'))return false;const l=objets[n].worldToLocal(p.clone()),ex=n==='grim'?CFG.livre.W+.01:.13,ez=n==='grim'?CFG.livre.H/2+.01:.19;return Math.abs(l.x)>ex*.55&&Math.abs(l.z)>ez*.55;}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);doigts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(doigts.size===2){const [a,b]=[...doigts.values()];pince={z:zoomV,d:Math.hypot(a.x-b.x,a.y-b.y),f:cam.fov,rot:regieOuverte()&&!!sel,a:Math.atan2(b.y-a.y,b.x-a.x),r:sel?CFG.obj[sel].r:0};geste=null;return;}
 if(modeLivre||modeTicket){geste=livreDown(e);return;}
 const o=touche(e);let mode='look',cible=null;
 if(o&&o.userData.key){mode='key';cible=o;}else if(o&&o.userData.ruban){mode='ruban';}else if(o&&o.userData.ticket){mode='ticketTap';}else if(o&&o.userData.obj){cible=objets[o.userData.obj];mode=regieOuverte()?'obj':'focus';if(mode==='obj')choisis(o.userData.obj);else if(estCoin(o.userData.obj,dernierPt))mode='coin';}
 geste={n:o&&o.userData.obj,mode,cible,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,bouge:false};});
cv.addEventListener('pointermove',e=>{if(!doigts.has(e.pointerId))return;doigts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pince&&doigts.size===2){const [a,b]=[...doigts.values()];if(pince.rot){tourne(sel,pince.r-(Math.atan2(b.y-a.y,b.x-a.x)-pince.a),false);return;}if(vue){zoomV=THREE.MathUtils.clamp(pince.z*pince.d/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),.3,1.8);if(geste&&geste.mode==='livre')geste=null;return;}cam.fov=THREE.MathUtils.clamp(pince.f*pince.d/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),20,90);cam.updateProjectionMatrix();cibleFov=null;return;}
 const g=geste;if(!g)return;if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>7)g.bouge=true;
 if(g.mode==='livre'){livreMove(g,e);return;}
 if(!g.bouge)return;
 if(g.mode==='key'){const k=g.cible;if(!g.org)g.org=k.parent===calcG?{slot:JEU.k[k.userData.key].slot}:{slot:-1,x:k.position.x,z:k.position.z};if(k.parent===calcG){monde.attach(k);const st=JEU.k[k.userData.key];st.slot=-1;}vise(e);if(ray.ray.intersectPlane(plan,pt)){k.position.x=pt.x;k.position.z=pt.z;k.position.y=TOP+.045;}}
 else if(g.mode==='coin'){vise(e);if(ray.ray.intersectPlane(plan,pt)){if(!g.off)g.off=[g.cible.position.x-pt.x,g.cible.position.z-pt.z];const bx=CFG.table.l/2-.08,bz=CFG.table.p/2-.06;g.cible.position.x=THREE.MathUtils.clamp(pt.x+g.off[0],-bx,bx);g.cible.position.z=THREE.MathUtils.clamp(pt.z+g.off[1],-bz,bz);CFG.obj[g.n].x=+g.cible.position.x.toFixed(3);CFG.obj[g.n].z=+g.cible.position.z.toFixed(3);applique();}}
 else if(g.mode==='obj'){vise(e);if(ray.ray.intersectPlane(plan,pt)){const n=g.cible.children[0]?.userData.obj||Object.keys(objets).find(k=>objets[k]===g.cible);const bx=CFG.table.l/2-.05,bz=CFG.table.p/2-.05;g.cible.position.x=THREE.MathUtils.clamp(pt.x,-bx,bx);g.cible.position.z=THREE.MathUtils.clamp(pt.z,-bz,bz);CFG.obj[n].x=+g.cible.position.x.toFixed(2);CFG.obj[n].z=+g.cible.position.z.toFixed(2);applique();}}
 else{if(vue){vue=null;}const dx=e.clientX-g.lx,dy=e.clientY-g.ly;const k=.0045*cam.fov/62*JOUEUR.sens;yaw-=dx*k;pitch-=dy*k;cibleY=cibleP=null;borne();}
 g.lx=e.clientX;g.ly=e.clientY;});
function fin(e){doigts.delete(e.pointerId);if(doigts.size<2)pince=null;const g=geste;geste=null;if(!g)return;
 if(g.mode==='livre'){livreUp(g);return;}
 if(g.mode==='key'){const k=g.cible,lab=k.userData.key,st=JEU.k[lab];
  if(!g.bouge&&k.parent===calcG){if(vue!=='calc'&&!modeLivre)regarde('calc');k.userData.press=1;clic(lab==='='?520:880);appuie(lab);return;}
  if(!g.bouge)return;
  const cs=CFG.obj.calc.s,occ=new Map();for(const l in JEU.k)if(JEU.k[l].slot>=0)occ.set(JEU.k[l].slot,l);
  const lp=calcG.worldToLocal(k.position.clone()),surCalc=Math.abs(lp.x)<.15&&Math.abs(lp.z)<.21;let best=-1,bd=1e9;trous.forEach((p,i)=>{const d=Math.hypot(p.x-lp.x,p.z-lp.z);if(d<bd){bd=d;best=i;}});
  const pose=(kk,i)=>{calcG.attach(kk);kk.position.copy(trous[i]);kk.rotation.set(0,0,0);kk.scale.setScalar(1);JEU.k[kk.userData.key].slot=i;kk.userData.baseY=kk.position.y;};
  if(surCalc){const lab2=occ.get(best);
   if(lab2===undefined){pose(k,best);clic(330);toast(`Touche « ${lab} » en place`);}
   else{const autre=touches.find(t=>t.userData.key===lab2),o=g.org||{slot:-1,x:k.position.x,z:k.position.z};
    if(o.slot>=0&&!occ.has(o.slot))pose(autre,o.slot);else{monde.attach(autre);autre.position.set(o.x??CFG.obj.calc.x-.25,TOP+.011*cs,o.z??CFG.obj.calc.z+.25);autre.userData.baseY=autre.position.y;JEU.k[lab2]={slot:-1,x:autre.position.x,z:autre.position.z};}
    pose(k,best);clic(330);setTimeout(()=>clic(440),80);toast(`« ${lab} » et « ${lab2} » échangées`);}}
  else{const bx=CFG.table.l/2-.03,bz=CFG.table.p/2-.03;k.position.x=THREE.MathUtils.clamp(k.position.x,-bx,bx);k.position.z=THREE.MathUtils.clamp(k.position.z,-bz,bz);k.position.y=TOP+.011*cs;st.x=k.position.x;st.z=k.position.z;}
  k.userData.baseY=k.position.y;sauveJeu();verifieWon();}
 else if((g.mode==='obj'||g.mode==='coin')&&g.bouge){sauve();if(regieOuverte()&&onglet==='Objets')rendRegie();}
 else if(g.mode==='ruban'&&!g.bouge)detacheRuban();
 else if(g.mode==='ticketTap'&&!g.bouge)ouvreTicket();
 else if((g.mode==='focus'||g.mode==='coin')&&!g.bouge){const n=Object.keys(objets).find(k=>objets[k]===g.cible);if(n==='ciseaux'){if(!ciseauxOn)basculeCiseaux();ouvreLivre();}else if(n==='grim')ouvreLivre();else{regarde(n);if(n==='mac')setTimeout(ouvreOrdi,700);}}
 else if(g.mode==='look'&&!g.bouge)recentre();}
cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
cv.addEventListener('wheel',e=>{e.preventDefault();if(regieOuverte()&&sel){tourne(sel,CFG.obj[sel].r+e.deltaY*.004,true);return;}cam.fov=THREE.MathUtils.clamp(cam.fov+e.deltaY*.03,20,90);cam.updateProjectionMatrix();cibleFov=null;},{passive:false});
function regieOuverte(){return $('#regie').classList.contains('ouvert');}
let sel=null;const NOMS={mac:'Ordinateur',grim:'Grimoire',calc:'Calculatrice',lampe:'Lampe 2D',ciseaux:'Ciseaux'};
function choisis(n){sel=n;$('#rotNom').textContent=NOMS[n];majRot();}
function majRot(){$('#rot').hidden=!(regieOuverte()&&sel);if(sel)$('#rotVal').textContent=Math.round(CFG.obj[sel].r*180/Math.PI)+'°';}
let tSauve;function tourne(n,r,fin){if(!n)return;r=Math.atan2(Math.sin(r),Math.cos(r));CFG.obj[n].r=+r.toFixed(3);objets[n].rotation.y=r;applique();majRot();clearTimeout(tSauve);tSauve=setTimeout(()=>{sauve();if(onglet==='Objets')rendRegie();},300);}
$('#rotG').onclick=()=>tourne(sel,CFG.obj[sel].r+Math.PI/12);$('#rotD').onclick=()=>tourne(sel,CFG.obj[sel].r-Math.PI/12);
$('#rotZero').onclick=()=>tourne(sel,0);
function borne(){const y=CFG.cam.yawMax*Math.PI/180,p=CFG.cam.pitchMax*Math.PI/180;yaw=THREE.MathUtils.clamp(yaw,-y,y);pitch=THREE.MathUtils.clamp(pitch,-p,p);}
function focus(o){const w=o.localToWorld(new THREE.Vector3(0,o===objets.mac?.27:o===objets.lampe?CFG.lampe.h*.5:.02,0));const d=w.sub(cam.position);
 cibleY=Math.atan2(-d.x,-d.z);cibleP=Math.atan2(d.y,Math.hypot(d.x,d.z));cibleFov=o===objets.mac?30:o===objets.lampe?34:36;}
function recentre(){vue=null;cibleY=0;cibleP=-.5;cibleFov=CFG.cam.fov*(innerWidth<innerHeight?1.35:1);}
$('#bRecentrer').onclick=recentre;

/* ---------- boucle ---------- */
const horloge=new THREE.Clock();let tEcran=0,kAvant=0;const fw=new THREE.Vector3(),vl=new THREE.Vector3();
function boucle(){const dt=Math.min(horloge.getDelta(),.05),A=CFG.amb;
 if(besoinBuild){besoinBuild=false;build();}
 const s=1-Math.pow(.002,dt);
 if(cibleY!==null)yaw+=(cibleY-yaw)*s;if(cibleP!==null)pitch+=(cibleP-pitch)*s;
 if(cibleFov!==null){cam.fov+=(cibleFov-cam.fov)*s;cam.updateProjectionMatrix();if(Math.abs(cibleFov-cam.fov)<.05)cibleFov=null;}
 livreTick(dt);glitchTick(dt);ecranTick(dt);dodoTick(dt);cameraTick(dt);lancersTick();escargotTick();ciseauxTick(horloge.elapsedTime);
 // regard fixé sur la lampe
 cam.getWorldDirection(fw);vl.copy(lampeL.position).sub(cam.position).normalize();
 fixe=fw.angleTo(vl)<.16?fixe+dt:Math.max(0,fixe-dt*3);
 const k=Math.min(fixe/14,1)*CFG.lampe.derive;
 if(lampeS){lampeS.scale.set(CFG.lampe.l*(1+k*.9),CFG.lampe.h*(1+k*.2),1);if(Math.abs(k-kAvant)>.04){dessineLampe(k);kAvant=k;}}
 lampeL.intensity=CFG.lampe.lum*(k>.2&&Math.random()<k*.3?.35:1);
 fog.density=A.fog*(1+k*1.2);
 const coupe=Math.random()<A.flicker*.05;neon.intensity=A.neon*(coupe?.15:1-A.flicker*.1*Math.random());couloirL.intensity=Math.random()<A.flicker*.08?0:.5;
 tEcran+=dt;if(tEcran>.07){tEcran=0;if(ordiOuvert){drawFond(fx,fondC.width,fondC.height,performance.now()/1000,JOUEUR.fond);if(gres>0)gresille(fx,fondC.width,fondC.height);}else dessineEcran();}
 for(const t of touches)if(t.userData.press>0){t.userData.press=Math.max(0,t.userData.press-dt*6);t.position.y=t.userData.baseY-t.userData.press*.009;}
 ALT.rendu(dt);requestAnimationFrame(boucle);}

/* ---------- régie ---------- */
const OBJ=[['mac','Ordinateur'],['grim','Grimoire'],['calc','Calculatrice'],['lampe','Lampe 2D'],['ciseaux','Ciseaux']];
const NOMC={mur:'Murs',sol:'Sol',plafond:'Plafond',bureau:'Bureau',mac:'Ordinateur (vert)',coque:'Coque claire',grimoire:'Couverture du grimoire',dore:'Dorures',papier:'Pages',calc:'Calculatrice',touche:'Touches',chaud:'Lumière de la lampe',neonCol:'Néon',ciseaux:'Ciseaux (poignées)'};
const ONG={
 Ambiance:()=>`<h3 style="margin-top:4px">Netteté (dev)</h3>`+ctl(['amb.pix','Taille des pixels de tout le mode jour (0,5 = très net, 6 = très pixelisé)',.5,6,.05])+`<p class="note">Réglage de développement : une seule netteté pour toute la scène et tous les objets, la même en examen (elle ne change pas quand on s\u2019approche d\u2019un objet).</p><h3>Scène</h3><div class="presets"><button data-preset="jour">Jour anguleux</button><button data-preset="nuit">Nuit ronde</button></div>`+[['amb.fog','Brouillard',0,.6,.01],['amb.fogCol','Couleur du brouillard','c'],['amb.ambiant',"Lumière d'ambiance",0,1.5,.01],['amb.neon','Néon du plafond',0,3,.05],['amb.flicker','Grésillement du néon',0,1,.01],['amb.grain','Grain',0,1,.01],['amb.vignette','Vignettage',0,1,.01],['amb.expo','Exposition',.4,2,.01]].map(ctl).join(''),
 Formes:()=>[['forme.arrondi','Arrondi (0 = anguleux)',0,1,.01],['forme.facettes','Ombrage facetté','b']].map(ctl).join('')+'<h3>Couleurs</h3>'+Object.keys(NOMC).map(k=>ctl(['col.'+k,NOMC[k],'c'])).join(''),
 Objets:()=>`<p class="note">Régie ouverte : glisse un objet pour le déplacer ; pour le tourner, utilise les flèches en bas, deux doigts qui pivotent, ou la molette.</p><h3>Table</h3>`+[['table.l','Largeur',1.4,3.2,.05],['table.p','Profondeur',.7,1.4,.05]].map(ctl).join('')+OBJ.map(([k,n])=>`<h3>${n}</h3>`+[['x','Gauche ↔ droite',-.8,.8,.01],['z','Fond ↔ devant',-.4,.4,.01],['r','Rotation',-3.14,3.14,.01],['s','Taille',.4,2.2,.01]].map(([p,l,a,b,st])=>ctl(['obj.'+k+'.'+p,l,a,b,st])).join('')).join(''),
 Calculatrice:()=>ctl(['obj.calc.s','Grosseur',.8,2.2,.01])+`<h3>Touches (touche pour changer)</h3><p class="note">Blanc : posée · pointillés : manquante (add-on à gagner) · jaune : posée sur le bureau, à trouver.</p><div class="grille">${KEYS.map(k=>`<button class="st-${CFG.calc[k]}" data-key="${k}">${k}<small>${{p:'posée',m:'manquante',b:'bureau'}[CFG.calc[k]]}</small></button>`).join('')}</div><p class="note">Changer une touche ici relance la partie.</p>`,
 Ciseaux:()=>[['obj.ciseaux.s','Taille',.4,3,.01],['ciseaux.ouvert','Ouverture quand ils sont pris (°)',0,70,1],['ciseaux.repos','Ouverture posés sur la table (°)',0,70,1],['ciseaux.vitesse','Vitesse d’ouverture / fermeture',.03,.6,.01],['ciseaux.clac','Nombre de « clac » quand on les prend',0,4,1],['col.ciseaux','Couleur des poignées','c']].map(ctl).join('')+`<div class="presets" style="margin-top:8px"><button id="bCisTest">Prendre / reposer les ciseaux</button></div><p class="note">Modèle Blender : models/ciseaux.py → models/ciseaux.gltf.json.</p>`,
 Lampe:()=>[['lampe.h','Hauteur',.2,1.2,.01],['lampe.l','Largeur',.1,.8,.01],['lampe.inverse','Perspective inversée',0,1,.01],['lampe.lum','Lumière',0,3,.05],['lampe.derive','Dérive quand on la fixe',0,1,.01]].map(ctl).join('')+`<p class="note">Fixe la lampe une dizaine de secondes pour voir la dérive.</p>`,
 Caméra:()=>[['cam.fov','Champ de vision',30,90,1],['cam.yeux','Hauteur des yeux',.9,1.6,.01],['cam.recul','Recul de la chaise',.2,1.2,.01],['cam.yawMax','Rotation gauche/droite max (°)',30,180,1],['cam.pitchMax','Regard haut/bas max (°)',20,85,1]].map(ctl).join(''),
 FdB:()=>`<p class="note">Points d’avancement actuels : <b>${fdbPts()}</b> (2 par mission faite, 1 par conversation finie, 1 toutes les 2 photos regardées). Collègue 1 : ${FDB_C[1].a}→${FDB_C[1].b} pts · Collègue 2 : ${FDB_C[2].a}→${FDB_C[2].b} · Collègue 3 : ${FDB_C[3].a}→${FDB_C[3].b}.</p>`+ctl(['fdb.bonus','Points ajoutés (test)',0,15,1])+`<div class="presets" style="margin-top:8px"><button id="bFdbRaz">Effacer la progression FdB</button></div>`,
 'Altérations':()=>ALT.regieHTML(),
 Export:()=>`<p class="note">Les réglages sont gardés dans ce navigateur. Copie-les pour me les envoyer ou les garder.</p><textarea id="json" spellcheck="false">${JSON.stringify(CFG,null,1).replace(/</g,'&lt;')}</textarea><div class="presets" style="margin-top:8px"><button id="bCopier">Copier</button><button id="bImporter">Importer le texte</button></div><h3>Remise à zéro</h3><div class="presets"><button id="bPartie">Relancer la partie</button><button id="bDefaut">Réglages d'origine</button><button id="bTestNuit">Tester la nuit</button></div><p class="note" id="msg"></p>`
};
let onglet='Ambiance';
function ctl([p,lab,min,max,step]){const v=get(p);
 if(min==='c')return `<label class="row c"><span>${lab}</span><input type="color" data-p="${p}" value="${v}"></label>`;
 if(min==='b')return `<label class="row c"><span>${lab}</span><input type="checkbox" data-p="${p}" ${v?'checked':''}></label>`;
 return `<label class="row"><span>${lab}<b data-v="${p}">${v}</b></span><input type="range" data-p="${p}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;}
function rendRegie(){$('#onglets').innerHTML=Object.keys(ONG).map(o=>`<button class="${o===onglet?'on':''}" data-o="${o}">${o}</button>`).join('');$('#contenu').innerHTML=ONG[onglet]();}
$('#onglets').onclick=e=>{const o=e.target.closest('[data-o]');if(o){onglet=o.dataset.o;rendRegie();}};
$('#contenu').addEventListener('input',e=>{const p=e.target.dataset.p;if(!p)return;
 const v=e.target.type==='checkbox'?e.target.checked:e.target.type==='color'?e.target.value:+e.target.value;set(p,v);
 const b=document.querySelector(`[data-v="${p}"]`);if(b)b.textContent=v;sauve();
 if(p==='cam.fov'){cam.fov=v;cam.updateProjectionMatrix();}
 if(/^(forme|col|obj|table|lampe\.(h|l|inverse))/.test(p))besoinBuild=true;applique();});
$('#contenu').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.preset){const keep=clone(CFG.obj),kc=clone(CFG.calc),kl=clone(CFG.livre),kt=clone(CFG.table);CFG=clone(DEF);CFG.obj=keep;CFG.calc=kc;CFG.livre=kl;CFG.table=kt;if(t.dataset.preset==='nuit')fusion(CFG,NUIT);sauve();build();rendRegie();}
 if(t.dataset.key){const k=t.dataset.key;CFG.calc[k]={p:'m',m:'b',b:'p'}[CFG.calc[k]];sauve();JEU=jeuInitial();sauveJeu();build();rendRegie();}
 if(t.id==='bCopier'){const a=$('#json');navigator.clipboard.writeText(a.value).then(()=>$('#msg').textContent='Copié.',()=>{a.select();$('#msg').textContent='Sélectionné : copie avec ton clavier.';});}
 if(t.id==='bImporter'){try{const im=JSON.parse($('#json').value);CFG=fusion(clone(DEF),im);CFG.livre.faces=(im.livre&&im.livre.faces)||{};sauve();JEU=jeuInitial();sauveJeu();build();rendRegie();$('#msg').textContent='Importé.';}catch(x){$('#msg').textContent='Texte illisible : vérifie le JSON.';}}
 if(t.id==='bFdbRaz'){delete JEU.fdb;sauveJeu();rendRegie();$('#msg')&&($('#msg').textContent='FdB remis à zéro.');}
 if(t.id==='bTestNuit'){vaDormir();}
 if(t.id==='bCisTest')basculeCiseaux();
 if(t.id==='bPartie'){JEU=jeuInitial();sauveJeu();expr='';lcd('0');build();$('#msg').textContent='Partie relancée.';}
 if(t.id==='bDefaut'){CFG=clone(DEF);JEU=jeuInitial();sauve();sauveJeu();build();rendRegie();}});
ALT.brancheRegie($('#contenu'),rendRegie);
ALT.lecteurs({regardLampe:()=>fixe,missions:()=>missionsFaites(),fdb:()=>fdbPts()});
$('#bRegie').onclick=()=>{if(modeLivre){basculeAtelier();$('#bRegie').classList.toggle('on',atelierOuvert());return;}const r=$('#regie').classList.toggle('ouvert');$('#bRegie').classList.toggle('on',r);if(r)rendRegie();majRot();};
$('#bFermer').onclick=()=>{$('#regie').classList.remove('ouvert');$('#bRegie').classList.remove('on');majRot();};


/* ---------- ordinateur jouable ---------- */
const ordi=$('#ordi'),fondC=$('#fond'),fx=fondC.getContext('2d');let ordiOuvert=false,tFond=0,appli=null;
if(!JEU.m)JEU.m={};
function ouvreOrdi(){ordi.hidden=false;ordiOuvert=true;tailleFond();requestAnimationFrame(()=>ordi.classList.add('allume'));majPastille();clic(660);}
function fermeOrdi(){ordi.classList.remove('allume');ordiOuvert=false;setTimeout(()=>ordi.hidden=true,350);$('#fen').hidden=true;recentre();}
function tailleFond(){const r=fondC.getBoundingClientRect(),k=r.width>700?3.2:2.4;fondC.width=Math.max(160,Math.round(r.width/k));fondC.height=Math.max(100,Math.round(r.height/k));}
function majPastille(){const n=MISSIONS.filter(m=>!JEU.m[m.id]).length;const p=$('#pastille');p.hidden=!n;p.textContent=n;
 $('#heure').textContent='Jour 1 · lundi 3 mars · 21:47';
 const f=$('#pastilleF'),nf=fdbNonLus();f.hidden=!nf;f.textContent=nf;
 const nw=$('#pastilleN');nw.hidden=!JEU.newsNeuf;$('[data-app=news]').classList.toggle('neuf',!!JEU.newsNeuf);}
$('#icones').onclick=e=>{const b=e.target.closest('[data-app]');if(b)ouvreApp(b.dataset.app);};
$('#fx').onclick=()=>{$('#fen').hidden=true;appli=null;};
$('#eteindre').onclick=fermeOrdi;
addEventListener('keydown',e=>{if(e.key==='Escape'&&ordiOuvert){if(!$('#fen').hidden){$('#fen').hidden=true;appli=null;}else fermeOrdi();}});
function ouvreApp(a){document.querySelectorAll('.fdb-pop').forEach(p=>p.remove());appli=a;$('#fen').hidden=false;$('#ft').textContent={news:'Hélio! — Internet Explorateur',perso:'Paramètres',work:"Messagerie de L'Écho de Vauclère",fdb:'FdB — facedebook'}[a];
 $('#fc').innerHTML=a==='news'?appNews():a==='perso'?appPerso():a==='fdb'?appFdb():appWork();$('#fc').scrollTop=0;clic(990);if(a==='news'&&JEU.newsNeuf){JEU.newsNeuf=false;sauveJeu();majPastille();}if(a==='work')branchWork();if(a==='fdb')branchFdb();if(a==='perso')branchPerso();}

/* --- News : portail d'actus, un jeu d'articles par jour --- */
const ARTS_J={1:[
 {c:'Ville',t:'Brouillard persistant sur Vauclère : la préfecture « ne s’explique pas »',x:'Pour le quatrième soir de suite, une brume épaisse recouvre les quais. Les météorologues parlent d’une inversion de température ; les habitants, eux, disent que les lampadaires « n’éclairent plus pareil ».'},
 {c:'Commerce',t:'Soldes : la Mercerie Dorée promet « −50 % » sur tout le magasin',x:'Le commerce historique de la rue des Fileuses annonce −30 % sur l’étiquette puis −20 % en caisse. Une lectrice de L’Écho conteste le total affiché sur la vitrine.'},
 {c:'Ville',t:'Sondage : 62 % des habitants favorables au parking du quai',x:'La mairie a diffusé ce matin un communiqué chiffré. L’Écho de Vauclère vérifie la méthode avant publication.'},
 {c:'Médias',t:'L’Écho de Vauclère cherche toujours ses lecteurs',x:'Le petit journal local a perdu la moitié de ses abonnés en deux ans. Sa rédactrice en chef, Hélène Ardent, mise sur « des chiffres vérifiés, un par un ».'}
],2:[
 {c:'Ville',t:'Cinquième soir de brouillard : les quais déserts',x:'La brume n’a pas quitté Vauclère. Des promeneurs affirment avoir vu, cette nuit, « une lumière verte » au-dessus du quai des Tanneurs.'},
 {c:'Ville',t:'Jardin partagé du quai : « on ne pouvait pas faire mieux »',x:'La mairie a posé 100 m de grillage pour clôturer le nouveau jardin partagé du quai des Tanneurs : 10 m sur 40 m, soit 400 m². « Avec ce grillage, impossible de faire plus grand », assure l’adjoint aux espaces verts.'},
 {c:'Commerce',t:'La Mercerie Dorée a repeint sa vitrine',x:'Après l’article de L’Écho, le commerce de la rue des Fileuses affiche désormais le bon total de ses soldes. La gérante dit « ne pas comprendre ce qui s’est passé cette nuit-là ».'},
 {c:'Médias',t:'L’Écho de Vauclère : 40 nouveaux abonnés en une journée',x:'Hélène Ardent n’en revient pas : « Les gens veulent des chiffres justes. Continuons. »'}
]};
const ARTS=()=>ARTS_J[jourJ()]||[];
const DATES={1:'lundi 3 mars',2:'mardi 4 mars'};
const ASIDE={1:{chiffre:['0,56','Ce qu’il reste d’un prix après −44 %.'],horo:'Aujourd’hui, regardez une lampe sous un autre angle.',meteo:'Brouillard · 7 °C<br>Visibilité : 40 m<br><small>Demain : brouillard</small>'},
 2:{chiffre:['100 m','De grillage, posés hier sur le quai.'],horo:'Aujourd’hui, un carré vaut mieux qu’un long discours.',meteo:'Brouillard · 6 °C<br>Visibilité : 30 m<br><small>Demain : brouillard</small>'}};
const GLYPHE=`<svg class="glyphe" viewBox="0 0 100 100" id="glyphe" role="img" aria-label="Glyphe griffonnée"><g fill="none" stroke="#a83a2e" stroke-width="3"><circle cx="50" cy="50" r="38"/><path d="M50 12 83 69H17Z"/><circle cx="50" cy="50" r="9"/><path d="M50 2v8M50 90v8M2 50h8M90 50h8"/></g></svg>`;
/* une mission faite = une mission de la messagerie ou une page du grimoire stabilisée */
function missionsFaites(){return MISSIONS.filter(m=>JEU.m[m.id]).length+Object.keys(GP).filter(resolu).length;}
/* ce que dit l'article corrigé : il peut dépendre de la solution trouvée (cas) */
function apresDe(k,r){const A=GP[k].apres;let c=r&&r.cas&&A[r.cas];if(typeof c==='string')c=A[c];return c&&c.t?c:A;}
/* article corrigé : {nom} remplacé par le contenu de la case de la page ; {nom:2} = avec 2 chiffres après la virgule */
function remplit(tpl,r){return tpl.replace(/\{(\w+)(?::(\d))?\}/g,(_,n,d)=>Number.isFinite(r.sc?.[n])?(d?r.sc[n].toFixed(+d).replace('.',','):fmt(r.sc[n])):esc(r.txt?.[n]??''));}
function articleHTML(a,i){const k=pageDuJour(i),r=k&&GE()[k],A=r&&apresDe(k,r);
 if(!r||!r.ok)return `<div class="art"><small>${a.c}</small><button data-art="${i}">${a.t}</button><p hidden id="art${i}">${a.x}</p></div>`;
 const M=JEU.majVues||(JEU.majVues={}),neuf=!M[k];M[k]=true;sauveJeu();
 return `<div class="art maj ${neuf?'neuf':''}"><small>${a.c} <b class="badge">MIS À JOUR</b></small><button data-art="${i}">${remplit(A.t,r)}</button><p id="art${i}">${remplit(A.x,r)}</p></div>`;}
function appNews(){const j=jourJ(),G=GPj(),fini=j===1&&G.length>0&&G.every(resolu),S=ASIDE[j]||ASIDE[1];
 return `<div class="helio"><header><span class="logo">Hélio<i>!</i></span><form class="cherche" onsubmit="return false"><input placeholder="Rechercher sur le Web" aria-label="Recherche"><button>Chercher</button></form></header>
 <div class="hg"><main><h2>À la une · ${DATES[j]||''}</h2>
 ${fini?`<div class="futur">${GLYPHE}<small>Archives de L’Écho · édition du <b>lundi 10 mars</b></small><h3 style="margin:4px 0">La Mercerie Dorée ferme après l’article de L’Écho</h3><p>« Notre pigiste avait raison : le −50 % n’a jamais existé. » Le magasin baisse le rideau, sept jours après la publication…</p><p><i>Cette édition n’est pas encore parue.</i></p></div>`:''}
 ${ARTS().map(articleHTML).join('')}
 </main><aside>
 <div class="box"><h3>Météo à Vauclère</h3>${S.meteo}</div>
 <div class="box"><h3>Le chiffre du jour</h3><span style="font:700 28px Georgia">${S.chiffre[0]}</span><br><small>${S.chiffre[1]}</small></div>
 <div class="box"><h3>Horoscope</h3>${S.horo}</div>
 <div class="box pub">UNE FERME RIEN QU’À VOUS.<br>CETTE NUIT.<br>GRATUITEMENT.</div>
 </aside></div></div>`;}
$('#fc').addEventListener('click',e=>{const b=e.target.closest('[data-art]');if(b){const p=$('#art'+b.dataset.art);p.hidden=!p.hidden;if(!p.hidden)litArticle(+b.dataset.art);}
 if(e.target.closest('#glyphe')){toast('La glyphe brûle sur la page… (la nuit arrive bientôt)');clic(220);}});

/* --- Work : missions du jour 1 --- */
const MISSIONS=[
 {id:'touche',t:'Répare ta calculatrice',d:'Hélène Ardent · 18:02',
  html:()=>`<p>Salut ! Avant tout : ta calculatrice a encore perdu des touches. Le <b>=</b> traîne quelque part sur ton bureau. Remets-le à sa place, tu vas en avoir besoin ce soir.</p><p class="de">Astuce : quitte l’ordinateur (bouton en bas), fais glisser la touche dans un trou de la calculatrice.</p><button class="go" data-verif="touche">C’est fait</button>`,
  verif:()=>JEU.k['=']&&JEU.k['='].slot>=0,ok:'Parfait. Une calculatrice sans =, c’est un journal sans titre.',ko:'Hmm, je ne vois pas le = sur ta calculatrice. Il est sur le bureau, à gauche de la calculatrice.'}
];
let mSel=MISSIONS.find(m=>!JEU.m[m.id])?.id||MISSIONS[0].id;
function appWork(){return `<div class="work"><nav class="liste">${MISSIONS.map(m=>`<button class="mi ${m.id===mSel?'on':''}" data-m="${m.id}"><b>${m.t}</b><small>${m.d}</small><br><span class="${JEU.m[m.id]?'ok':'afaire'}">${JEU.m[m.id]?'✓ fait':'à traiter'}</span></button>`).join('')}</nav><section class="det" id="det"></section></div>`;}
function rendMission(){const m=MISSIONS.find(x=>x.id===mSel);$('#det').innerHTML=`<h2>${m.t}</h2><div class="de">De : ${m.d}</div>${m.html()}<div id="retour"></div>`;if(JEU.m[m.id])retour(m.ok,true);}
function retour(t,bien){$('#retour').innerHTML=`<div class="retour ${bien?'bien':''}"></div>`;$('#retour .retour').textContent='Hélène : '+t;}
function reussi(m){JEU.m[m.id]=true;sauveJeu();retour(m.ok,true);clic(1320);majPastille();
 document.querySelectorAll('.mi').forEach(b=>{if(b.dataset.m===m.id)b.querySelector('span').outerHTML='<span class="ok">✓ fait</span>';});
}
function branchWork(){rendMission();
 $('#fc').querySelector('.liste').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;mSel=b.dataset.m;document.querySelectorAll('.mi').forEach(x=>x.classList.toggle('on',x===b));rendMission();};
 $('#det').onclick=e=>{const m=MISSIONS.find(x=>x.id===mSel),t=e.target.closest('button');if(!t)return;
  if(t.dataset.verif){m.verif()?reussi(m):retour(m.ko,false);}
  if(t.dataset.rep){const v=parseFloat(($('#r-'+m.id).value||'').replace(',','.').replace(/[^\d.\-]/g,''));if(isNaN(v)){retour('Écris juste le nombre, en euros.',false);return;}m.rep(v)?reussi(m):retour(m.ko(v),false);}
  if(t.dataset.choix){const c=m.choix[+t.dataset.choix];c?retour(c,false):reussi(m);}};
 $('#det').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')$('#det [data-rep]').click();});}

/* --- Perso : paramètres du joueur --- */
const PARS=[
 ['son','Volume des sons','r',0,1,.05],['sens','Sensibilité de la caméra','r',.4,2,.05],['lum','Luminosité','r',.6,1.6,.05],
 ['pix','Pixels','s',{regie:'Style du jeu',net:'Image nette',gros:'Gros pixels'}],
 ['grain','Grain et vignettage','s',{oui:'Activés',non:'Désactivés'}],
 ['fond',"Fond d'écran de l'ordinateur",'s',{baleine:'Baleine cosmique',collines:'Collines',damier:'Damier rétro'}],
 ['texte','Taille du texte','r',.9,1.4,.05]];
function appPerso(){return `<div class="perso"><h2>Paramètres</h2><p class="de">Réglages du joueur, gardés sur cet appareil.</p>${PARS.map(([k,l,t,a,b,s])=>`<label class="par"><span>${l}</span>${t==='r'?`<input type="range" data-j="${k}" min="${a}" max="${b}" step="${s}" value="${JOUEUR[k]}">`:`<select data-j="${k}">${Object.entries(a).map(([v,n])=>`<option value="${v}" ${String(JOUEUR[k])===v||(k==='grain'&&(JOUEUR.grain?'oui':'non')===v)?'selected':''}>${n}</option>`).join('')}</select>`}</label>`).join('')}
 <button class="danger" id="raz">Recommencer la partie</button><p class="de" id="razMsg"></p></div>`;}
function branchPerso(){let arme=false;
 $('#fc').querySelector('.perso').oninput=e=>{const k=e.target.dataset.j;if(!k)return;let v=e.target.value;if(e.target.type==='range')v=+v;if(k==='grain')v=v==='oui';JOUEUR[k]=v;sauveJoueur();appliqueJoueur();};
 $('#raz').onclick=()=>{if(!arme){arme=true;$('#raz').textContent='Sûr ? Touche encore pour confirmer';return;}JEU=jeuInitial();sauveJeu();expr='';lcd('0');besoinBuild=true;mSel=MISSIONS[0].id;majPastille();$('#raz').textContent='Recommencer la partie';arme=false;$('#razMsg').textContent='Partie recommencée.';};}
function appliqueJoueur(){ordi.style.setProperty('--ts',JOUEUR.texte);applique();}

/* ---------- FdB (facedebook) : réseau social de l'ordinateur ---------- */
/* Contacts masqués : « Collègue n » ; les lettres du vrai nom apparaissent avec l'avancement.
   Avancement = 2 par mission faite + 1 par conversation terminée + 1 toutes les 2 photos regardées + bonus de la régie. */
const {FDB_C,FDB_PH,FDB_POSTS,FDB_CONV}=window.FDB_DATA;
function fdbEtat(){if(!JEU.fdb)JEU.fdb={st:{},lu:{},ph:{},like:{},dem:{},vus:{}};return JEU.fdb;}
function fdbPts(){const F=fdbEtat(),mis=missionsFaites(),
 fini=FDB_C.filter(c=>(F.st[c.id]||0)>=FDB_CONV[c.id].length-1).length;
 return mis*2+fini+Math.floor(Object.keys(F.ph).length/2)+(+CFG.fdb.bonus||0);}
function fdbOrdre(n){const ids=[...n].map((c,i)=>i).filter(i=>n[i]!==' ');let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;
 for(let i=ids.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}return ids;}
function fdbK(c){if(!c.label)return c.nom.length;const t=Math.max(0,Math.min(1,(fdbPts()-c.a)/(c.b-c.a)));return Math.floor(t*c.nom.replace(/ /g,'').length);}
function fdbConnu(c){return !c.label||fdbK(c)>=c.nom.replace(/ /g,'').length;}
function fdbNomTxt(c){return fdbConnu(c)?c.nom:c.label;}
function fdbMasque(c){if(fdbConnu(c))return '';const F=fdbEtat(),o=fdbOrdre(c.nom),k=fdbK(c),vu=Math.min(F.vus[c.id]||0,k),
 visibles=new Set(o.slice(0,k)),neufs=new Set(o.slice(vu,k));
 return `<span class="masque" aria-label="${k} lettre${k>1?'s':''} sur ${o.length}">${[...c.nom].map((ch,i)=>ch===' '?'<span class="sp"></span>':`<span class="${visibles.has(i)?'l':''} ${neufs.has(i)?'neuf':''}">${visibles.has(i)?ch:'&nbsp;'}</span>`).join('')}</span>`;}
function fdbNom(c,sous=''){return `<span class="nm">${fdbNomTxt(c)}${fdbMasque(c)?'<br>'+fdbMasque(c):''}${sous?`<small>${sous}</small>`:''}</span>`;}
const SILH=`<svg viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="9" r="5"/><path d="M3 23c1-6 5-8 9-8s8 2 9 8z"/></svg>`;
function fdbAv(c,gros){return fdbConnu(c)?`<span class="av ${gros?'gros':''}" style="background:${c.coul}">${c.nom[0]}</span>`:`<span class="av inconnu ${gros?'gros':''}">${SILH}</span>`;}
function fdbMarqueVus(){const F=fdbEtat();FDB_C.forEach(c=>{if(c.label)F.vus[c.id]=Math.max(F.vus[c.id]||0,fdbK(c));});sauveJeu();}
function fdbNonLus(){const F=fdbEtat();return FDB_C.filter(c=>(F.lu[c.id]??-1)<(F.st[c.id]||0)).length;}

/* photos dessinées (à remplacer par de vraies images plus tard) */
function fdbScene(id){const S=(w)=>`<svg viewBox="0 0 160 120" xmlns="http://www.w3.org/2000/svg" ${w}>`;let b='';
 const brume=(o)=>`<rect width="160" height="120" fill="#8b8f94"/><rect y="70" width="160" height="50" fill="#5e6166"/>${[20,55,95,135].map(x=>`<rect x="${x}" y="40" width="3" height="40" fill="#3a3330"/><circle cx="${x+1.5}" cy="40" r="${6}" fill="#e8b84a" opacity=".5"/>`).join('')}<rect width="160" height="120" fill="#c9cdd2" opacity="${o}"/>`;
 switch(id){
  case 'gateau':b=`<rect width="160" height="120" fill="#e9dfc8"/><ellipse cx="80" cy="95" rx="60" ry="12" fill="#d9cdb2"/><rect x="40" y="55" width="80" height="38" rx="6" fill="#8a4a2b"/><rect x="40" y="55" width="80" height="10" rx="5" fill="#f3e6d0"/><rect x="78" y="38" width="4" height="17" fill="#2459a8"/><path d="M80 30q4 5 0 8q-4-3 0-8" fill="#e8b84a"/>`;break;
  case 'chat':b=`<rect width="160" height="120" fill="#3a3330"/>${[0,1,2,3,4,5].map(i=>`<rect x="${30+i*18}" y="70" width="12" height="40" fill="#e9dfc8" opacity=".8"/>`).join('')}<ellipse cx="80" cy="66" rx="34" ry="14" fill="#b5400f"/><circle cx="108" cy="58" r="11" fill="#b5400f"/><path d="M100 50l3-8 5 6zM112 49l5-7 2 9z" fill="#b5400f"/><circle cx="112" cy="57" r="1.6" fill="#ffd36b"/>`;break;
  case 'fenetre':b=`<rect width="160" height="120" fill="#3a3330"/><rect x="25" y="15" width="110" height="80" fill="#c9cdd2"/><rect x="25" y="60" width="110" height="35" fill="#a3a7ac"/><circle cx="60" cy="58" r="4" fill="#e8b84a" opacity=".7"/><rect x="25" y="15" width="110" height="80" fill="none" stroke="#5a3e2b" stroke-width="6"/><path d="M80 15v80M25 55h110" stroke="#5a3e2b" stroke-width="4"/><rect y="95" width="160" height="25" fill="#5a3e2b"/>`;break;
  case 'journaux':b=`<rect width="160" height="120" fill="#5e6166"/>${[0,1,2,3].map(i=>`<g transform="translate(${20+i*8} ${70-i*14}) rotate(${-6+i*4})"><rect width="110" height="30" fill="#e9dfc8" stroke="#8a7d68"/><rect x="8" y="5" width="60" height="6" fill="#3a3330"/><rect x="8" y="15" width="90" height="3" fill="#8a7d68"/><rect x="8" y="21" width="80" height="3" fill="#8a7d68"/></g>`).join('')}`;break;
  case 'cafe':b=`<rect width="160" height="120" fill="#5a3e2b"/><ellipse cx="80" cy="80" rx="46" ry="16" fill="#e9dfc8"/><path d="M58 50h44l-5 30H63z" fill="#e9dfc8"/><ellipse cx="80" cy="50" rx="22" ry="5" fill="#3a2418"/><path d="M102 56q14 0 10 12q-4 6-12 4" fill="none" stroke="#e9dfc8" stroke-width="4"/><path d="M74 40q-4-8 2-14M86 40q-4-8 2-14" stroke="#d9cdb2" stroke-width="2" fill="none" opacity=".6"/>`;break;
  case 'affiche':b=`<rect width="160" height="120" fill="#686b70"/><rect x="35" y="10" width="90" height="100" fill="#ffd36b" stroke="#a83a2e" stroke-width="4"/><text x="80" y="38" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-size="18" fill="#a83a2e">PARKING</text><text x="80" y="56" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-size="12" fill="#a83a2e">DU QUAI</text><text x="80" y="88" text-anchor="middle" font-family="Georgia" font-size="22" font-weight="700" fill="#2459a8">62 %</text><text x="80" y="102" text-anchor="middle" font-family="Tahoma" font-size="7" fill="#3a3330">des Vauclérois sont pour !</text>`;break;
  case 'bureauM':b=`<rect width="160" height="120" fill="#d9cdb2"/><rect y="78" width="160" height="42" fill="#8a7d68"/><rect x="50" y="40" width="56" height="38" rx="3" fill="#3a3330"/><rect x="54" y="44" width="48" height="28" fill="#9fdcff"/><rect x="18" y="20" width="24" height="32" fill="#ffd36b" stroke="#a83a2e"/><rect x="118" y="60" width="12" height="18" fill="#2f7d32"/><path d="M124 60q-10-14 0-22q10 8 0 22" fill="#2f7d32"/>`;break;
  case 'quai1':b=brume(.35);break;
  case 'quai2':b=brume(.55);break;
  case 'quai3':b=brume(.7)+`<g fill="none" stroke="#2a1630" stroke-width="1" opacity=".11" transform="translate(80 58)"><circle r="14"/><path d="M0-14 12 7H-12Z"/><circle r="3.5"/></g>`;break;
 }
 return w=>S(w)+b+'</svg>';}
function fdbPhoto(id,cls='fdb-photo'){return fdbScene(id)(`class="${cls}" data-ph="${id}" role="img" aria-label="Photo"`);}

/* rendu */
let fdbVue='fil',fdbProfil=null,fdbConvSel=null;
function appFdb(){const nl=fdbNonLus();
 return `<div class="fdb"><div class="fdb-top"><span class="fdb-logo">face<i>de</i>book</span><input placeholder="Rechercher sur FdB" aria-label="Rechercher sur FdB"></div>
 <nav class="fdb-nav">${[['fil','Fil d’actualité'],['amis','Amis'],['photos','Photos'],['msg','Messagerie']].map(([v,l])=>`<button data-fv="${v}" class="${fdbVue===v&&!fdbProfil?'on':''}">${l}${v==='msg'&&nl?`<span class="pt">${nl}</span>`:''}</button>`).join('')}</nav>
 <main class="fdb-main" id="fdbMain">${fdbProfil?fdbVueProfil(fdbProfil):{fil:fdbVueFil,amis:fdbVueAmis,photos:fdbVuePhotos,msg:fdbVueMsg}[fdbVue]()}</main></div>`;}
const fdbC=id=>FDB_C.find(c=>c.id===id);
function fdbVueFil(){const F=fdbEtat();return FDB_POSTS.map((p,i)=>{const c=fdbC(p.de);return `<article class="fdb-carte"><div class="fdb-auteur"><button data-pf="${c.id}">${fdbAv(c)}</button><button data-pf="${c.id}">${fdbNom(c,p.h)}</button></div><p style="margin:0 0 8px">${p.t}</p>${p.ph?fdbPhoto(p.ph):''}<div class="fdb-acts"><button data-like="${i}" class="${F.like[i]?'on':''}">J’aime${F.like[i]?' · 1':''}</button><button data-ecrire="${c.id}">Message</button></div></article>`;}).join('');}
function fdbVueAmis(){return `<h2>Amis · ${FDB_C.length}</h2><div class="fdb-amis">${FDB_C.map(c=>`<button class="fdb-ami" data-pf="${c.id}">${fdbAv(c)}${fdbNom(c)}</button>`).join('')}</div>`;}
function fdbVuePhotos(){return `<h2>Photos de vos amis</h2>`+FDB_C.map(c=>`<section class="fdb-carte"><div class="fdb-auteur">${fdbAv(c)}${fdbNom(c)}</div><div class="fdb-grille">${FDB_PH[c.id].map(([id,l])=>`<figure>${fdbPhoto(id)}<figcaption>${l}</figcaption></figure>`).join('')}</div></section>`).join('');}
function fdbVueProfil(id){const c=fdbC(id);
 return `<article class="fdb-carte"><div class="fdb-cover" style="background:linear-gradient(135deg,${c.cover},#2a2522)"></div><div class="fdb-tete">${fdbAv(c,true)}<div>${fdbNom(c,fdbConnu(c)?c.info:'Profil en partie visible')}</div><button class="fdb-btn" data-ecrire="${c.id}" style="margin-left:auto">Message</button></div></article>
 <section class="fdb-carte"><h2>Photos</h2><div class="fdb-grille">${FDB_PH[c.id].map(([pid,l])=>`<figure>${fdbPhoto(pid)}<figcaption>${l}</figcaption></figure>`).join('')}</div></section>
 <section class="fdb-carte"><h2>Amis</h2><div class="fdb-aa">${c.aa.map(([n,col],i)=>`<button data-aa="${c.id}:${i}">${col?`<span class="av" style="background:${col}">${n[0]}</span>`:`<span class="av inconnu">${SILH}</span>`}${n}</button>`).join('')}</div></section>
 <button class="fdb-btn" data-fv="${fdbVue}">← Retour</button>`;}
function fdbVueMsg(){if(!fdbConvSel)fdbConvSel=FDB_C.find(c=>(fdbEtat().lu[c.id]??-1)<(fdbEtat().st[c.id]||0))?.id||'maman';
 const F=fdbEtat();return `<div class="fdb-msg"><div class="fdb-convs">${FDB_C.map(c=>`<button class="fdb-conv ${c.id===fdbConvSel?'on':''}" data-cv="${c.id}">${fdbAv(c)}${fdbNom(c)}${(F.lu[c.id]??-1)<(F.st[c.id]||0)?'<span class="nl" aria-label="non lu"></span>':''}</button>`).join('')}</div><div class="fdb-fil" id="fdbFil"></div></div>`;}
function fdbRendConv(anime){const id=fdbConvSel,F=fdbEtat(),S=FDB_CONV[id],st=F.st[id]||0,ch=F.ch||(F.ch={}),c=fdbC(id);
 let h='';for(let i=0;i<=st;i++){const etape=S[i],nouv=anime&&i===st;
  h+=etape.de.map((t,j)=>`<div class="bul eux" ${nouv?`style="display:none" data-n="${j}"`:''}>${t}</div>`).join('');
  if(i<st&&ch[id+i]!=null)h+=`<div class="bul moi">${S[i].rep[ch[id+i]]}</div>`;}
 const fil=$('#fdbFil');if(!fil)return;
 fil.innerHTML=`<div class="fdb-auteur" style="padding:10px;border-bottom:1px solid #e3eaf7;margin:0">${fdbAv(c)}${fdbNom(c)}</div><div class="fdb-bulles" id="fdbBul">${h}</div><div class="fdb-rep" id="fdbRep"></div>`;
 const rep=()=>{$('#fdbRep').innerHTML=S[st].rep?S[st].rep.map((r,k)=>`<button data-rp="${k}">${r}</button>`).join(''):`<span class="fin">${fdbNomTxt(c)} est hors ligne.</span>`;const b=$('#fdbBul');b.scrollTop=b.scrollHeight;};
 F.lu[id]=st;sauveJeu();
 if(anime){const caches=[...fil.querySelectorAll('[data-n]')];let k=0;const suite=()=>{if(k>=caches.length){rep();return;}const t=document.createElement('div');t.className='bul eux ecrit';t.textContent='écrit…';$('#fdbBul').appendChild(t);$('#fdbBul').scrollTop=1e5;
   setTimeout(()=>{if(!$('#fdbBul'))return;t.remove();caches[k].style.display='';clic(880);k++;$('#fdbBul').scrollTop=1e5;setTimeout(suite,350);},700+caches[k].textContent.length*12);};suite();}
 else rep();}
const fdbConvNonLue=()=>(fdbEtat().lu[fdbConvSel]??-1)<(fdbEtat().st[fdbConvSel]||0);
function fdbRafraichit(){const sc=$('#fc').scrollTop;$('#fc').innerHTML=appFdb();if(fdbVue==='msg'&&!fdbProfil)fdbRendConv(fdbConvNonLue());$('#fc').scrollTop=sc;majPastille();setTimeout(fdbMarqueVus,1700);}
function branchFdb(){if(fdbVue==='msg'&&!fdbProfil)fdbRendConv(fdbConvNonLue());setTimeout(fdbMarqueVus,1700);}
function fdbPop(html){const p=document.createElement('div');p.className='fdb-pop';p.innerHTML=`<div>${html}<div style="margin-top:10px"><button class="fdb-btn" data-popx>Fermer</button></div></div>`;
 p.onclick=e=>{if(e.target===p||e.target.closest('[data-popx]'))p.remove();};$('#fen').appendChild(p);return p;}
$('#fc').addEventListener('click',e=>{if(appli!=='fdb')return;const F=fdbEtat(),t=e.target;
 const fv=t.closest('[data-fv]');if(fv){fdbVue=fv.dataset.fv;fdbProfil=null;fdbRafraichit();$('#fc').scrollTop=0;return;}
 const pf=t.closest('[data-pf]');if(pf){fdbProfil=pf.dataset.pf;fdbRafraichit();$('#fc').scrollTop=0;return;}
 const ec=t.closest('[data-ecrire]');if(ec){fdbVue='msg';fdbProfil=null;fdbConvSel=ec.dataset.ecrire;fdbRafraichit();return;}
 const lk=t.closest('[data-like]');if(lk){F.like[lk.dataset.like]=!F.like[lk.dataset.like];sauveJeu();fdbRafraichit();clic(1200);return;}
 const ph=t.closest('[data-ph]');if(ph&&!t.closest('.fdb-pop')){const id=ph.dataset.ph,avant=fdbPts();F.ph[id]=1;sauveJeu();
  const leg=Object.values(FDB_PH).flat().find(x=>x[0]===id)[1];fdbPop(fdbScene(id)('class="grand" role="img" aria-label="Photo agrandie"')+`<p style="margin:8px 0 0;font:14px Tahoma;color:#6a7890">${leg}</p>`);
  if(fdbPts()!==avant)setTimeout(fdbRafraichit,50);return;}
 const aa=t.closest('[data-aa]');if(aa){const [cid,i]=aa.dataset.aa.split(':'),[n,col]=fdbC(cid).aa[+i],k=cid+i;
  const p=fdbPop(col?`<span class="av gros" style="background:${col};margin:auto">${n[0]}</span><h2 style="font:700 20px Tahoma;color:#1d3f9e">${n}</h2><p style="font:14px Tahoma;color:#6a7890">1 ami en commun · profil privé</p><button class="fdb-btn" data-dem="${k}">${F.dem[k]?'Demande envoyée':'Ajouter'}</button>`
   :`<span class="av gros inconnu" style="margin:auto">${SILH}</span><h2 style="font:700 20px Tahoma;color:#1d3f9e">Profil supprimé</h2><p style="font:14px Tahoma;color:#6a7890">Ce compte n’existe plus.<br>Dernière activité : il y a deux ans.</p>`);
  p.addEventListener('click',ev=>{const d=ev.target.closest('[data-dem]');if(d){F.dem[d.dataset.dem]=1;sauveJeu();d.textContent='Demande envoyée';clic(990);}});return;}
 const cv=t.closest('[data-cv]');if(cv){fdbConvSel=cv.dataset.cv;document.querySelectorAll('.fdb-conv').forEach(b=>b.classList.toggle('on',b===cv));const nl=cv.querySelector('.nl');const anime=!!nl;if(nl)nl.remove();fdbRendConv(anime);majPastille();
  const pt=document.querySelector('.fdb-nav .pt');if(pt){const n=fdbNonLus();n?pt.textContent=n:pt.remove();}return;}
 const rp=t.closest('[data-rp]');if(rp){const id=fdbConvSel,st=F.st[id]||0;F.ch=F.ch||{};F.ch[id+st]=+rp.dataset.rp;F.st[id]=st+1;sauveJeu();clic(1100);
  $('#fdbRep').innerHTML='';const b=document.createElement('div');b.className='bul moi';b.textContent=FDB_CONV[id][st].rep[+rp.dataset.rp];$('#fdbBul').appendChild(b);
  setTimeout(()=>{if(appli==='fdb'&&fdbConvSel===id&&$('#fdbFil'))fdbRendConv(true);majPastille();},500);
  if(F.st[id]>=FDB_CONV[id].length-1)setTimeout(()=>{if(appli==='fdb')fdbRafraichitConvs();},3500);return;}
});
function fdbRafraichitConvs(){const l=document.querySelector('.fdb-convs');if(!l)return;const F=fdbEtat();
 l.innerHTML=FDB_C.map(c=>`<button class="fdb-conv ${c.id===fdbConvSel?'on':''}" data-cv="${c.id}">${fdbAv(c)}${fdbNom(c)}${(F.lu[c.id]??-1)<(F.st[c.id]||0)?'<span class="nl" aria-label="non lu"></span>':''}</button>`).join('');
 const hd=document.querySelector('#fdbFil .fdb-auteur');if(hd){const c=fdbC(fdbConvSel);hd.innerHTML=fdbAv(c)+fdbNom(c);}setTimeout(fdbMarqueVus,1700);}


/* ---------- grimoire : données des pages ---------- */
const PW=384,PH=556,SEG=24,ROWS=6;
const REGLES=['Qui comprend la glyphe rêve du Modèle.','Le Modèle prévoit les foules, jamais une personne seule.','Toute prévision est une probabilité, jamais une certitude.','Le Modèle est fait de ce que les gens croient : les mensonges le déforment.','Une prévision qu’on révèle se modifie.'];
const TYPES={vide:'Vide',lignes:'Lignes griffonnées',glyphe:'Glyphe',graphe:'Graphe',fougere:'Fougère',spirale:'Spirale de Fibonacci',marbre:'Papier marbré',image:'Image de fond importée'};
let nEl=0;const nid=()=>'e'+Date.now().toString(36)+(nEl++).toString(36);
const T=(t,x,y,fs,w=0)=>({id:nid(),k:'txt',t,x,y,fs,w});
const Z=(x,y,w,h,accepte,indice)=>({id:nid(),k:'zone',x,y,w,h,accepte,indice,rempli:null,ok:false});
function faceDef(id){const b={type:'vide',ox:0,oy:0,taille:1,rot:0,opa:1,encre:'#3a2418',fond:'#e9dfc8',age:.45,els:[]},tit=t=>T(t,.5,.1,.075,.85);
 const D={gL:{type:'marbre'},gR:{type:'marbre'},
  '0r':{type:'glyphe',encre:'#a83a2e',oy:-.05,taille:.8,els:[tit('Le Modèle'),{id:nid(),k:'vars',x:.5,y:.87,fs:.045}]},
  '0v':{type:'lignes',els:[tit('Première règle'),T(REGLES[0],.5,.38,.065,.8)]},
  '1r':{type:'graphe',els:[tit('La cime des choses')]},
  '1v':{type:'lignes',els:[tit('Deuxième règle'),T(REGLES[1],.5,.3,.06,.8),T('Ce qu’il fait des foules :',.5,.52,.05,.8),Z(.5,.62,.5,.08,'prévoit','…')]},
  '2r':{type:'fougere',encre:'#2f5a28',els:[tit('La fougère qui se répète')]},
  '2v':{type:'spirale',els:[tit('Couples de lapins')]},
  '3r':{type:'lignes',els:[tit('Troisième règle'),T(REGLES[2],.5,.38,.065,.8)]},
  '3v':{type:'lignes',els:[tit('Quatrième règle'),T(REGLES[3],.5,.38,.065,.8)]},
  '4r':{type:'lignes',els:[tit('Cinquième règle'),T(REGLES[4],.5,.38,.065,.8)]},
  '4v':{els:[tit('L’épreuve de la balance'),T('Le double du nombre caché, plus un, vaut sept.',.5,.25,.055,.8),T('2',.35,.43,.09),{id:nid(),k:'sym',t:'x',x:.45,y:.43,fs:.09},T('+ 1 = 7',.63,.43,.09),T('x =',.33,.61,.075),Z(.6,.61,.3,.1,'3; trois','?'),T('Offrandes : 5 − 2 · quatre · 9 ÷ 3',.5,.8,.05,.85)]}};
 return Object.assign(b,D[id]||{});}
const ANC={'0r':['glyphe','Le Modèle',''],'0v':['texte','Première règle',REGLES[0]],'1r':['graphe','La cime des choses',''],'1v':['texte','Deuxième règle',REGLES[1]],'2r':['fougere','La fougère qui se répète',''],'2v':['spirale','Couples de lapins',''],'3r':['texte','Troisième règle',REGLES[2]],'3v':['texte','Quatrième règle',REGLES[3]],'4r':['texte','Cinquième règle',REGLES[4]],gL:['marbre','',''],gR:['marbre','','']};
(function migre(){const F=CFG.livre.faces;for(const id in F){const f=F[id];if(f.els)continue;const a=ANC[id]||['vide','',''];
 if(f.type===a[0]&&(f.titre||'')===a[1]&&(f.texte||'')===a[2]){delete F[id];continue;}
 f.els=[];if(f.titre)f.els.push(T(f.titre,.5,.1,.075,.85));if(f.texte)f.els.push(T(f.texte,.5,.38,.065,.8));delete f.titre;delete f.texte;if(f.type==='texte')f.type='lignes';}})();
function face(id){const gp=faceGlitch(id);if(gp)return gp;const F=CFG.livre.faces;return F[id]||(F[id]=faceDef(id));}
/* ---------- pages glitchées : le grimoire montre les mensonges du monde réel ----------
   Lire un article des News ajoute un feuillet à la fin du livre (data/pages-glitch.js).
   La page glitche tant que ce qu'elle dit est faux. Le joueur remplace les morceaux des cases
   (aux ciseaux, avec des mots décollés, des lignes du ticket, des variables…).
   Quand les égalités de la page sont vraies, elle se fige, et l'article change sur l'ordinateur. */
const GP=window.PAGES_GLITCH||{},GLF={};
/* jour de jeu = nuits passées + 1 (« Aller se coucher » ajoute une nuit) ; ?jour=2 dans l'adresse pour tester un jour directement */
{const q=+new URLSearchParams(location.search).get('jour');if(q>0){JEU.nuit=q-1;sauveJeu();}}
function jourJ(){return (JEU.nuit||0)+1;}
const GPj=()=>Object.keys(GP).filter(k=>(GP[k].jour||1)===jourJ());               // pages glitchées du jour courant
const pageDuJour=i=>GPj().find(k=>GP[k].art===i);
const ajouts=()=>{const L=JLv();return L.ajouts||(L.ajouts=[]);};          // ordre d'apparition des pages
const nTot=()=>CFG.livre.n+ajouts().length;                                  // feuillets du livre + feuillets ajoutés
const GE=()=>JEU.glitchs||(JEU.glitchs={});                                  // pages résolues : {mercerie:{ok,txt,sc}}
const resolu=k=>!!GE()[k]?.ok;
function cleGlitch(id){const m=/^(\d+)([rv])$/.exec(id);if(!m)return null;const k=ajouts()[+m[1]-CFG.livre.n];return k&&GP[k]?{k,cote:m[2]}:null;}
function faceDe(k){const i=ajouts().indexOf(k);return i<0?null:(CFG.livre.n+i)+'r';}
function faceGlitch(id){const c=cleGlitch(id);if(!c)return null;const cle=c.k+c.cote;if(GLF[cle])return GLF[cle];
 const d=GP[c.k][c.cote==='r'?'recto':'verso']||{},f=faceDef('glitch');f.type=d.type||(c.cote==='r'?'vide':'lignes');f.glitch=c;
 const titre=T(d.titre||'',.5,.1,.075,.85);   // tout est modifiable, titre compris (règle du grimoire : on peut tout changer)
 f.els=[titre,...(d.els||[]).map(e=>{
  if(e.enclos)return {id:nid(),k:'enclos',fil:e.fil||100,a:e.a||10,x:e.x,y:e.y,fixe:true};
  if(e.slot){const z=Z(e.x,e.y,e.w||.2,e.h||.075,'','?');z.slot=e.slot;z.ment=!!e.ment;z.rempli=T(String(e.val),0,0,e.fs||.06);return z;}
  return T(e.t,e.x,e.y,e.fs||.05,e.w||0);})];
 return GLF[cle]=f;}
/* valeur d'un morceau : « 80 », « 56 − 11,2 », « 24 = 56 » → 56, « 80÷10 = » → 8, « x » → valeur de x ; signes −, % et € ignorés */
function valeurPiece(el){let s=String(el?.t??'');if(s.includes('=')){const P=s.split('=').map(p=>p.trim()).filter(Boolean);s=P[P.length-1]||'';}
 const v=evalue(s.replace(/[%€]/g,''));return v===null?NaN:Math.abs(v);}
/* la page est-elle vraie ? renvoie le contenu des cases, ou null */
function pageVraie(k){const id=faceDe(k),P=GP[k];if(!id||!P)return null;const sc={},txt={};
 for(const z of pageEls(id)){if(z.k!=='zone'||!z.slot)continue;if(!z.rempli)return null;txt[z.slot]=String(z.rempli.t??'');sc[z.slot]=valeurPiece(z.rempli);}
 /* règle du grimoire : on peut tout changer, énoncé compris. Une page où toutes les cases valent 0 (« 0 », « zéro »…) n'affirme plus rien : elle est vraie */
 const V=Object.values(sc);if(V.length&&V.every(v=>v===0))return {sc,txt,cas:'zero'};
 for(const n in (P.mots||{}))if(!P.mots[n].map(norm).includes(norm(txt[n]||'')))return null;
 const vrai=eq=>{const [a,b]=eq.split('='),va=evalue(a,sc),vb=evalue(b,sc);return va!==null&&vb!==null&&Math.abs(va-vb)<=(P.tol??.001)*Math.max(1,Math.abs(vb));};
 if(!(P.egal||[]).every(vrai))return null;
 let cas=null;if(P.cas){cas=Object.keys(P.cas).find(c=>P.cas[c].every(vrai));if(!cas)return null;}   // une des façons d'avoir raison
 return {sc,txt,cas};}
function verifieGlitchs(){for(const k of ajouts()){if(resolu(k))continue;const r=pageVraie(k);if(r)stabilise(k,r);}}
function stabilise(k,r){GE()[k]={ok:true,txt:r.txt,sc:r.sc,cas:r.cas};
 for(const z of pageEls(faceDe(k))){if(z.k==='zone'&&z.slot){z.fige=true;z.ok=true;if(z.rempli)z.rempli.fixe=true;}else if(z.k==='txt')z.fixe=true;}   // page vraie : tout se fige
 sauveJeu();toast('La page se stabilise… et la réalité suit.');[880,1320,1760,2640].forEach((f,i)=>setTimeout(()=>clic(f),i*110));
 signaleOrdi();
 if(jourJ()===1&&GPj().every(resolu))setTimeout(()=>toast('Une nouvelle édition est apparue sur Hélio!…'),2600);}
/* ---------- aller se coucher : fin de la journée, passage à la nuit ----------
   Le bouton apparaît en bas à droite quand le livre ne glitche plus (toutes les pages ajoutées sont corrigées)
   et que les News ont été lues (tous les articles ouverts, et la nouvelle édition vue après les corrections). */
const lusArts=()=>JEU.lus||(JEU.lus={}),cleLu=i=>jourJ()===1?String(i):jourJ()+':'+i;   // articles ouverts, jour par jour
function journeeFinie(){const K=GPj();if(!K.length||!K.every(resolu))return false;
 return ARTS().every((a,i)=>lusArts()[cleLu(i)])&&!JEU.newsNeuf&&K.every(k=>(JEU.majVues||{})[k]);}
let tDodo=0,dodoVu=false;
function dodoTick(dt){tDodo+=dt;if(tDodo<.4)return;tDodo=0;
 const ok=journeeFinie(),libre=!modeLivre&&!modeTicket&&!ordiOuvert&&!regieOuverte();
 $('#bDodo').hidden=!(ok&&libre);document.body.classList.toggle('dodo',ok&&libre);
 if(ok&&!dodoVu){dodoVu=true;if(JEU.dodoAnnonce!==jourJ()){JEU.dodoAnnonce=jourJ();sauveJeu();setTimeout(()=>toast('La journée est finie. Tu tombes de sommeil…'),900);}}}
function vaDormir(){if(document.body.classList.contains('endort'))return;JEU.nuit=(JEU.nuit||0)+1;sauveJeu();
 document.body.classList.add('endort');$('#bDodo').hidden=true;
 [330,247,196,147].forEach((f,i)=>setTimeout(()=>clic(f),i*420));
 const v=$('#voileNuit');v.hidden=false;requestAnimationFrame(()=>v.classList.add('noir'));
 setTimeout(()=>v.classList.add('texte'),1800);
 setTimeout(()=>{location.href='nuit.html?n='+JEU.nuit;},5200);}
$('#bDodo').addEventListener('click',vaDormir);
/* le joueur lit un article : sa page s'ajoute au grimoire */
function litArticle(i){lusArts()[cleLu(i)]=true;sauveJeu();const k=pageDuJour(i);if(!k||ajouts().includes(k))return;
 ajouts().push(k);sauveJeu();besoinBuild=true;setTimeout(()=>{toast('Sur le bureau, le grimoire s’agite : une page s’est ajoutée.');froisse();},500);}
/* dessin du glitch sur la page (bandes décalées, cases qui mentent qui tremblent, pixels parasites) */
function glitchPage(x,id){const W=PW,H=PH,c=x.canvas,t=performance.now()/1000;seed=(Math.floor(t*9)*7919)%2147483647||1;
 for(let i=0;i<4;i++){const y=rnd()*H|0,h=3+rnd()*16|0,dx=(rnd()-.5)*24|0;if(rnd()<.5)x.drawImage(c,0,y,W,h,dx,y,W,h);}
 for(const z of pageEls(id)){if(z.k!=='zone'||!z.slot||!z.ment)continue;const w=z.w*W+12,h=z.h*H+8,zx=z.x*W-w/2,zy=z.y*H-h/2,dx=(rnd()-.5)*10;
  x.save();x.globalAlpha=.7;x.drawImage(c,zx,zy,w,h,zx+dx,zy+(rnd()-.5)*4,w,h);x.globalAlpha=.22;x.fillStyle=rnd()<.5?'#a83a2e':'#2fae6a';x.fillRect(zx+dx,zy,w,h);
  if(rnd()<.3){x.globalAlpha=.8;x.fillStyle='#a83a2e';x.font='18px VT323,monospace';x.fillText('▓░%#−∅'[rnd()*6|0],zx+rnd()*w,zy+h*.6);}x.restore();}
 for(let i=0;i<40;i++){x.fillStyle=['#ff3fa4','#7ee35a','#2459a8'][i%3];x.globalAlpha=.5;x.fillRect(rnd()*W|0,rnd()*H|0,2+rnd()*5|0,2);}x.globalAlpha=1;}
/* à chaque instant : les pages fausses s'animent, et le livre glitche vu de loin */
let tGl=0;
function glitchTick(dt){tGl+=dt;let n=0;for(const k of ajouts())if(!resolu(k))n++;
 ALT.pousse('grim','datamosh',modeLivre||modeTicket?0:.18*n);ALT.pousse('grim','symboles',modeLivre||modeTicket?0:.12*n);
 if(tGl<.11)return;tGl=0;for(const k of ajouts()){if(resolu(k))continue;const id=faceDe(k);if(TEXF[id])drawFace(id);}}
function JLv(){if(!JEU.livre)JEU.livre={pages:{},inv:[],vars:{},trous:{}};return JEU.livre;}
const slotsDe=els=>els.filter(e=>e.k==='zone'&&e.slot).map(e=>e.slot).sort().join();
function pageEls(id){const L=JLv();let e=L.pages[id];const c=e&&cleGlitch(id);
 /* page glitchée pas encore corrigée : si ses cases ont changé dans data/pages-glitch.js, on la recharge ; sinon on décolle l'énoncé (tout est modifiable) */
 if(c&&!resolu(c.k)){if(slotsDe(e)!==slotsDe(face(id).els))e=null;else for(const x of e)if(x.k==='txt')delete x.fixe;}
 return e||(L.pages[id]=clone(face(id).els));}
const auteur=()=>atelierOuvert()&&modeLivre;
function elsVisibles(id){return auteur()?face(id).els:pageEls(id);}
function resetJeuFace(id){const L=JLv();L.pages[id]=clone(face(id).els);L.trous[id]=[];dessineBg(id);drawFace(id);sauveJeu();}

/* variables globales, synonymes, calculs */
function varsDef(){return (CFG.livre.vars||'').split('\n').map(l=>{const m=l.match(/^\s*([\p{L}_][\p{L}\d_]*)\s*=\s*([^:]*)(?::(.*))?$/u);return m&&{nom:m[1],def:m[2].trim(),label:(m[3]||'').trim()};}).filter(Boolean);}
function valVar(n){const L=JLv();if(n in L.vars)return L.vars[n];const d=varsDef().find(v=>v.nom===n);const v=d?parseFloat(d.def.replace(',','.')):NaN;return isNaN(v)?undefined:v;}
const fmt=v=>String(+(+v).toFixed(6)).replace('.',',');
/* nombres écrits en lettres : « quatre » → 4, « vingt-trois » → 23, « quatre-vingt-dix » → 90, « deux cents » → 200 */
const MOTS_N={zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,vingts:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100,cents:100,mille:1000};
const sansAccent=m=>m.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function nombreEnLettres(txt){const P=sansAccent(txt).split(/[-\s]+/).filter(p=>p&&p!=='et');if(!P.length||!P.every(p=>p in MOTS_N))return undefined;
 let total=0,cur=0;for(const p of P){const v=MOTS_N[p];if(v===100)cur=(cur||1)*100;else if(v===1000){total+=(cur||1)*1000;cur=0;}else if(v===20&&cur%100===4)cur+=76;else cur+=v;}return total+cur;}
function evalue(src,scope){const s=String(src).replace(/[\p{L}]+(?:(?:-|\s+)[\p{L}]+)+/gu,m=>{const v=nombreEnLettres(m);return v===undefined?m:String(v);})
  .replace(/−/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/,/g,'.').trim();if(!s)return null;
 const tk=[];let i=0;while(i<s.length){const c=s[i];if(/\s/.test(c)){i++;continue;}
  if(/[\d.]/.test(c)){let j=i;while(j<s.length&&/[\d.]/.test(s[j]))j++;const n=parseFloat(s.slice(i,j));if(isNaN(n))return null;tk.push({n});i=j;continue;}
  if(/\p{L}/u.test(c)){let j=i;while(j<s.length&&/[\p{L}\d_]/u.test(s[j]))j++;const nm=s.slice(i,j),v=scope&&nm in scope?scope[nm]:valVar(nm)??nombreEnLettres(nm);if(v===undefined||v===null||isNaN(v))return null;tk.push({n:v});i=j;continue;}
  if('+-*/^()'.includes(c)){tk.push({o:c});i++;continue;}return null;}
 const t=[];for(const k of tk){const p=t[t.length-1];if(p&&(p.n!==undefined||p.o===')')&&(k.n!==undefined||k.o==='('))t.push({o:'*'});t.push(k);}
 let p=0;const pk=()=>t[p]&&t[p].o;
 const prim=()=>{const k=t[p++];if(!k)throw 0;if(k.n!==undefined)return k.n;if(k.o==='('){const v=add();if(pk()!==')')throw 0;p++;return v;}if(k.o==='-')return -prim();if(k.o==='+')return prim();throw 0;};
 const pow=()=>{let v=prim();if(pk()==='^'){p++;v=Math.pow(v,pow());}return v;};
 const mul=()=>{let v=pow();while(pk()==='*'||pk()==='/'){const o=t[p++].o,w=pow();v=o==='*'?v*w:v/w;}return v;};
 const add=()=>{let v=mul();while(pk()==='+'||pk()==='-'){const o=t[p++].o,w=mul();v=o==='+'?v+w:v-w;}return v;};
 try{const v=add();return p===t.length&&isFinite(v)?v:null;}catch(e){return null;}}
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\p{L}\p{N}+\-*/=. ]/gu,'').replace(/\s+/g,' ').trim().replace(/\.$/,'');
const synGroupes=()=>(CFG.livre.syn||'').split('\n').map(l=>l.split(',').map(norm).filter(Boolean)).filter(g=>g.length>1);
function accepte(z,el){const acc=(z.accepte||'').split(';').map(a=>a.trim()).filter(Boolean);if(!acc.length)return true;
 if(el.k==='img'&&(!el.t||acc.some(a=>norm(a)==='image')))return acc.some(a=>norm(a)==='image'); // un morceau découpé qui contient du texte vaut ce texte
 const tx=el.t||'',v=evalue(tx),nt=norm(tx),G=synGroupes();
 return acc.some(a=>{const va=evalue(a);if(va!==null&&v!==null)return Math.abs(va-v)<1e-9;const na=norm(a);return na===nt||G.some(g=>g.includes(na)&&g.includes(nt));});}

/* dessin : décor (papier + illustration + trous) puis éléments */
const BG={},TEXF={},IMGS={},IMC={};
function hash(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%2147483647;return h||1;}
function lignes(x,t,mw){const out=[];let l='';for(const m of String(t).split(' ')){const e=l?l+' '+m:m;if(x.measureText(e).width>mw&&l){out.push(l);l=m;}else l=e;}out.push(l);return out;}
function image(src){if(!src)return null;if(IMC[src])return IMC[src];const im=new Image();IMC[src]=im;im.onload=()=>{for(const id in TEXF)drawFace(id);rendInv();};
 if(src.startsWith('idb:'))imgGet(src.slice(4)).then(b=>{if(b)im.src=URL.createObjectURL(b);});else im.src=src;return im;}
function texFace(id){if(TEXF[id])return TEXF[id];const t=toile(PW,PH,()=>{});t.magFilter=THREE.LinearFilter;t.anisotropy=4;if(/v$/.test(id)){t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;t.offset.x=1;}TEXF[id]=t;drawFace(id);return t;}
function canvasBg(id){if(!BG[id]){const c=document.createElement('canvas');c.width=PW;c.height=PH;BG[id]=c;dessineBg(id);}return BG[id];}
function dessineBg(id){const c=BG[id];if(!c){canvasBg(id);return;}const x=c.getContext('2d'),f=face(id),W=PW,H=PH;seed=hash(id);const dos=/v$/.test(id)||id==='gL';
 if(id==='tk')fondTicket(x);else{
 x.globalAlpha=1;x.fillStyle=f.fond;x.fillRect(0,0,W,H);
 for(let i=0;i<900;i++){x.fillStyle=`rgba(80,55,30,${rnd()*.07})`;x.fillRect(rnd()*W,rnd()*H,2,2);}
 let g=x.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);g.addColorStop(0,'rgba(90,60,30,0)');g.addColorStop(1,`rgba(90,55,25,${f.age*.7})`);x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let i=0;i<f.age*22;i++){x.fillStyle=`rgba(120,75,30,${.05+rnd()*.12})`;x.beginPath();x.arc(rnd()*W,rnd()*H,2+rnd()*9,0,7);x.fill();}
 g=dos?x.createLinearGradient(W,0,W-60,0):x.createLinearGradient(0,0,60,0);g.addColorStop(0,'rgba(50,30,15,.45)');g.addColorStop(1,'rgba(50,30,15,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.save();x.translate(W/2+f.ox*W,H/2+20+f.oy*H);x.rotate(f.rot);x.scale(f.taille,f.taille);x.globalAlpha=f.opa;x.strokeStyle=x.fillStyle=f.encre;x.lineCap='round';
 CONTENU[f.type]?.(x,f,id);x.restore();x.globalAlpha=1;
 if(/^\d/.test(id)){const n=parseInt(id)*2+(dos?2:1);x.fillStyle=f.encre;x.font='18px "IM Fell English",Georgia,serif';x.textAlign='center';x.fillText('— '+n+' —',W/2,H-24);}
 }
 for(const tr of (JLv().trous[id]||[])){x.fillStyle=id==='tk'?'#f6f3ea':f.fond;
  if(Array.isArray(tr)){const [sx,sy,sw,sh]=tr;x.fillRect(sx,sy,sw,sh);}else{x.beginPath();tr.p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();}}}
const BOX=new WeakMap();let coupeVue=null;
const rectC=c=>[Math.min(c.x0,c.x1),Math.min(c.y0,c.y1),Math.abs(c.x1-c.x0),Math.abs(c.y1-c.y0)];
function drawFace(id){const t=TEXF[id];if(!t)return;const x=t.userData.c.getContext('2d');x.drawImage(canvasBg(id),0,0);const f=face(id);
 for(const el of elsVisibles(id))peintEl(x,el,f.encre,el.x*PW,el.y*PH);
 if(f.glitch&&f.glitch.cote==='r'&&!resolu(f.glitch.k))glitchPage(x,id);
 if(coupeVue&&coupeVue.face===id){x.save();x.strokeStyle='#7ee35a';x.fillStyle='rgba(126,227,90,.2)';x.lineWidth=3;x.setLineDash([8,5]);x.shadowColor='#7ee35a';x.shadowBlur=10;
  if(coupeVue.mode==='libre'){x.beginPath();coupeVue.pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();x.stroke();}else{const r=rectC(coupeVue);x.fillRect(...r);x.strokeRect(...r);}x.restore();}
 if(auteur()&&id===faceSel){x.save();x.strokeStyle='rgba(232,184,74,.9)';x.lineWidth=4;x.strokeRect(2,2,PW-4,PH-4);x.restore();}
 pixeliseTex(t);}
/* pixels de l'objet : la page est recopiée dans une petite image, affichée sans lissage (1 = net) */
function pixeliseTex(t){const p=1,c=t.userData.c;
 if(p<=1){if(t.image!==c){t.dispose();t.image=c;}t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;}
 else{const w=Math.max(8,Math.round(PW/(p*1.5))),h=Math.round(w*PH/PW);let lo=t.userData.lo;if(!lo||lo.width!==w){lo=document.createElement('canvas');lo.width=w;lo.height=h;t.userData.lo=lo;}
  const x=lo.getContext('2d');x.imageSmoothingEnabled=true;x.clearRect(0,0,w,h);x.drawImage(c,0,0,w,h);if(t.image!==lo){t.dispose();t.image=lo;}t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;}
 t.needsUpdate=true;}
function peintEl(x,el,encre,cx,cy){x.save();x.translate(cx,cy);x.rotate(el.rot||0);if(el.sx)x.scale(el.sx,el.sy||1);const fs=(el.fs||.06)*PW,B={hw:0,hh:0};x.fillStyle=x.strokeStyle=el.c||encre;x.textAlign='center';x.textBaseline='middle';
 if(el.k==='txt'){x.font=el.police==='vt'?`${fs}px VT323,monospace`:`italic ${fs}px "IM Fell English",Georgia,serif`;const sp=x.measureText(' ').width,lg=[];let cur=[],cw=0;
  String(el.t).split(' ').forEach((m,i)=>{const w=x.measureText(m).width;if(el.w&&cur.length&&cw+sp+w>el.w*PW){lg.push({m:cur,w:cw});cur=[];cw=0;}cw+=(cur.length?sp:0)+w;cur.push({i,m,w});});lg.push({m:cur,w:cw});
  const lh=fs*1.25;B.mots=[];x.textAlign='left';
  const cache=new Set(el.cache||[]);lg.forEach((l,j)=>{const y=(j-(lg.length-1)/2)*lh;let px=-l.w/2;for(const o of l.m){if(cache.has(o.i)){px+=o.w+sp;continue;}B.mots.push([o.i,px,px+o.w,y-lh/2,y+lh/2]);
   if(selMots&&selMots.eid===el.id&&o.i>=selMots.a&&o.i<=selMots.b){x.save();x.fillStyle='rgba(255,211,107,.65)';x.shadowColor='#ffd36b';x.shadowBlur=14;x.fillRect(px-3,y-lh/2+2,o.w+6,lh-4);x.restore();}
   x.fillText(o.m,px,y);px+=o.w+sp;}B.hw=Math.max(B.hw,l.w/2);});B.hh=lg.length*lh/2;}
 else if(el.k==='sym'){x.font=`italic 700 ${fs}px "IM Fell English",Georgia,serif`;x.fillText(el.t,0,0);B.hw=Math.max(x.measureText(el.t).width/2,fs*.3);B.hh=fs*.6;const v=valVar(el.t);
  if(v!==undefined){x.font=`600 ${fs*.4}px Inter,sans-serif`;x.fillStyle='#2459a8';x.fillText('= '+fmt(v),0,fs*.72);B.hh=fs*.95;}}
 else if(el.k==='img'){const im=image(el.src),w=el.w*PW;let h=w*.6;if(im&&im.naturalWidth){h=w*im.naturalHeight/im.naturalWidth;x.drawImage(im,-w/2,-h/2,w,h);}B.hw=w/2;B.hh=h/2;}
 else if(el.k==='zone'){const w=el.w*PW,h=el.h*PH;B.hw=w/2;B.hh=h/2;if(auteur()){x.globalAlpha=.55;x.setLineDash([6,5]);x.lineWidth=2;x.strokeRect(-w/2,-h/2,w,h);x.setLineDash([]);x.globalAlpha=1;} // cadre visible seulement dans l'atelier
  if(el.rempli){if(el.ok){x.shadowColor='#ffd36b';x.shadowBlur=16;}peintEl(x,el.rempli,encre,0,0);x.shadowBlur=0;}
  else if(el.indice){x.globalAlpha=.4;x.font=`italic ${h*.5}px "IM Fell English",serif`;x.fillText(el.indice,0,0);x.globalAlpha=1;}
  if(auteur()){x.font='600 12px Inter,sans-serif';x.fillStyle='#a83a2e';x.fillText(el.accepte||'accepte tout',0,h/2+10,PW*.9);}}
 else if(el.k==='enclos'){const k=ENC_K,a=el.a,b=el.fil/2-a,w=a*k,h=b*k,s=a*b;
  x.fillStyle='rgba(47,125,50,.16)';x.fillRect(-w/2,-h/2,w,h);x.strokeStyle=encre;x.lineWidth=2.5;x.setLineDash([7,4]);x.strokeRect(-w/2,-h/2,w,h);x.setLineDash([]);
  x.fillStyle=encre;for(const [px,py] of [[-w/2,-h/2],[w/2,-h/2],[-w/2,h/2],[w/2,h/2]]){x.fillRect(px-3,py-3,6,6);}
  x.fillStyle='#b5400f';x.beginPath();x.arc(w/2,0,9,0,7);x.fill();   // poignée
  x.font=`italic ${PW*.05}px "IM Fell English",Georgia,serif`;x.fillStyle=encre;x.fillText(fmt(a)+' m',0,-h/2-14);x.save();x.translate(-w/2-16,0);x.rotate(-Math.PI/2);x.fillText(fmt(b)+' m',0,0);x.restore();
  x.font=`${PW*.055}px "IM Fell English",Georgia,serif`;x.fillText(`${fmt(a)} × ${fmt(b)} = ${fmt(s)} m²`,0,ENC_MAX*k/2+30);
  x.font=`italic ${PW*.04}px "IM Fell English",Georgia,serif`;x.globalAlpha=.7;x.fillText(`grillage : ${fmt(2*a+2*b)} m`,0,ENC_MAX*k/2+56);x.globalAlpha=1;
  B.hw=ENC_MAX*k/2+20;B.hh=ENC_MAX*k/2+20;}
 else if(el.k==='vars'){x.font=`${fs}px "IM Fell English",Georgia,serif`;const V=varsDef();B.lignes=V.map((v,i)=>{const y=(i-(V.length-1)/2)*fs*1.4,val=valVar(v.nom);x.fillText(`${v.nom} = ${val===undefined?'?':fmt(val)}${v.label?'  ('+v.label+')':''}`,0,y,PW*.9);return [v.nom,y];});B.hw=PW*.42;B.hh=Math.max(1,V.length)*fs*.7+4;B.fs=fs;}
 if(auteur()&&elSel===el){x.save();x.strokeStyle='#1e6fd9';x.lineWidth=2.5;x.setLineDash([]);x.shadowBlur=0;x.strokeRect(-B.hw-6,-B.hh-6,B.hw*2+12,B.hh*2+12);x.restore();}
 BOX.set(el,B);x.restore();}
const ENC_K=5.2,ENC_MAX=49;   // enclos du brouillon : pixels par mètre, côté le plus long
const CONTENU={
 lignes:(x)=>{x.lineWidth=1.5;x.globalAlpha*=.35;for(let l=0;l<6;l++){let px=-150;while(px<140){const lw=12+rnd()*34;x.beginPath();x.moveTo(px,150+l*18);x.lineTo(px+lw,150+l*18+rnd()*2-1);x.stroke();px+=lw+9;}}},
 glyphe:(x)=>{x.lineWidth=5;x.beginPath();x.arc(0,0,115,0,7);x.stroke();x.beginPath();for(let i=0;i<3;i++){const a=-Math.PI/2+i*2.094;x.lineTo(Math.cos(a)*115,Math.sin(a)*115);}x.closePath();x.stroke();
  x.beginPath();x.arc(0,0,26,0,7);x.stroke();x.lineWidth=3;for(let i=0;i<12;i++){const a=i*Math.PI/6;x.beginPath();x.moveTo(Math.cos(a)*126,Math.sin(a)*126);x.lineTo(Math.cos(a)*(i%3?138:150),Math.sin(a)*(i%3?138:150));x.stroke();}
  x.font='22px "IM Fell English",serif';x.textAlign='center';['∑','φ','∞'].forEach((s,i)=>{const a=Math.PI/2+i*2.094;x.fillText(s,Math.cos(a)*62,Math.sin(a)*62+8);});},
 graphe:(x,f)=>{x.lineWidth=2;x.beginPath();x.moveTo(-140,90);x.lineTo(140,90);x.moveTo(-120,-140);x.lineTo(-120,110);x.stroke();
  x.setLineDash([8,7]);x.strokeStyle='#2459a8';x.beginPath();x.moveTo(-130,30);x.lineTo(135,30);x.stroke();x.setLineDash([]);
  x.strokeStyle='#b5400f';x.lineWidth=3;x.beginPath();x.moveTo(-130,110);x.lineTo(135,-100);x.stroke();
  x.strokeStyle='#2f7d32';x.lineWidth=4;x.beginPath();for(let i=0;i<=60;i++){const u=-1+i/30,px=u*125,py=-110+u*u*190;i?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();
  x.fillStyle=f.encre;x.beginPath();x.arc(0,-110,6,0,7);x.fill();x.font='italic 22px "IM Fell English",serif';x.fillText('la cime',10,-122);},
 fougere:(x)=>{let a=0,b=0;seed=99;for(let i=0;i<16000;i++){const r=rnd();let nx,ny;
  if(r<.01){nx=0;ny=.16*b;}else if(r<.86){nx=.85*a+.04*b;ny=-.04*a+.85*b+1.6;}else if(r<.93){nx=.2*a-.26*b;ny=.23*a+.22*b+1.6;}else{nx=-.15*a+.28*b;ny=.26*a+.24*b+.44;}
  a=nx;b=ny;if(i>20)x.fillRect(a*36-1,140-b*29,1.6,1.6);}},
 spirale:(x)=>{const Fb=[1,1,2,3,5,8,13],k=13,sq=[[0,0,1]];let bb=[0,0,1,1];
  for(let i=1;i<Fb.length;i++){const s=Fb[i],d=i%4,q=d===1?[bb[2],bb[1],s]:d===2?[bb[0],bb[1]-s,s]:d===3?[bb[0]-s,bb[1],s]:[bb[0],bb[3],s];sq.push(q);bb=[Math.min(bb[0],q[0]),Math.min(bb[1],q[1]),Math.max(bb[2],q[0]+s),Math.max(bb[3],q[1]+s)];}
  const cx=(bb[0]+bb[2])/2,cy=(bb[1]+bb[3])/2,X=v=>(v-cx)*k,Y=v=>(v-cy)*k;x.lineWidth=2;x.font='italic 18px "IM Fell English",serif';x.textAlign='center';
  for(const [qx,qy,s] of sq){x.strokeRect(X(qx),Y(qy),s*k,s*k);if(s>1)x.fillText(s,X(qx+s/2),Y(qy+s/2)+6);}
  const co=q=>[[q[0],q[1]],[q[0]+q[2],q[1]],[q[0],q[1]+q[2]],[q[0]+q[2],q[1]+q[2]]],di=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  let C=[1,0],P=[1,1];x.strokeStyle='#b5400f';x.lineWidth=4;x.beginPath();
  const arc=(C,P,E,s)=>{const a1=Math.atan2(P[1]-C[1],P[0]-C[0]),a2=Math.atan2(E[1]-C[1],E[0]-C[0]);let d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;x.arc(X(C[0]),Y(C[1]),s*k,a1,a2,d<0);};
  arc(C,P,[0,0],1);P=[0,0];
  for(const q of sq.slice(1)){const s=q[2];const N=co(q).find(c=>{if(Math.abs(di(c,P)-s)>1e-6)return false;const v=[c[0]-P[0],c[1]-P[1]],w=[C[0]-P[0],C[1]-P[1]];return Math.abs(v[0]*w[1]-v[1]*w[0])<1e-6&&v[0]*w[0]+v[1]*w[1]>0;});if(!N)break;
   const E2=co(q).find(c=>Math.abs(di(c,N)-s)<1e-6&&(c[0]!==P[0]||c[1]!==P[1]));arc(N,P,E2,s);C=N;P=E2;}
  x.stroke();},
 marbre:(x,f,id)=>{x.globalAlpha=.85*f.opa;seed=hash(id);for(let i=0;i<90;i++){x.strokeStyle=['#2a1630','#5a3e2b','#c9a24a','#2f5a28','#7a2a40'][i%5];x.lineWidth=2+rnd()*7;x.beginPath();let px=(rnd()-.5)*PW,py=(rnd()-.5)*PH;x.moveTo(px,py);
  for(let j=0;j<10;j++){px+=Math.sin(py*.03+i)*26;py+=Math.cos(px*.02+i)*26;x.lineTo(px,py);}x.stroke();}},
 image:(x,f,id)=>{const im=IMGS[id];if(!im){x.font='italic 20px Georgia';x.textAlign='center';x.fillText('Importe une image',0,0);return;}const r=Math.min((PW-40)/im.width,(PH-110)/im.height);x.drawImage(im,-im.width*r/2,-im.height*r/2,im.width*r,im.height*r);}
};
const idb=new Promise((ok,ko)=>{try{const r=indexedDB.open('modele-grimoire',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);}catch(e){ko(e);}});
const imgGet=k=>idb.then(db=>new Promise(ok=>{const q=db.transaction('img').objectStore('img').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null);})).catch(()=>null);
const imgSet=(k,v)=>idb.then(db=>new Promise(ok=>{const t=db.transaction('img','readwrite');t.objectStore('img').put(v,k);t.oncomplete=ok;t.onerror=ok;})).catch(()=>{});
function chargeImg(id,blob){return new Promise(ok=>{if(!blob)return ok();const im=new Image();im.onload=()=>{IMGS[id]=im;dessineBg(id);drawFace(id);ok();};im.onerror=ok;im.src=URL.createObjectURL(blob);});}

/* modèle 3D : couvertures, gardes, feuillets déformés */
let pagesMesh=[],feuillets=[],livreK=1,anim=null,modeLivre=false,modeTicket=false,vL=0,faceSel='0r';
function geoFeuillet(){const g=new THREE.BufferGeometry(),n=(SEG+1)*(ROWS+1),uv=new Float32Array(n*2),idx=[];
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
 for(let j=0;j<=ROWS;j++)for(let i=0;i<=SEG;i++){const k=j*(SEG+1)+i;uv[k*2]=i/SEG;uv[k*2+1]=1-j/ROWS;}
 for(let j=0;j<ROWS;j++)for(let i=0;i<SEG;i++){const a=j*(SEG+1)+i,b=a+1,c=a+SEG+1,d=c+1;idx.push(a,c,b,b,c,d);}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);return g;}
/* La page est une courbe : on intègre son angle le long de la largeur.
   φ(s) = θ − b·(s/W)·(1 + diag·hauteur) ; x += cos φ ds ; y += sin φ ds */
/* Contact : la page ne passe jamais sous ce qui la porte. Sol = dessus de la pile de feuillets de chaque côté,
   puis la table au-delà des couvertures. Un segment qui descendrait trop se couche sur le sol en gardant sa longueur ds :
   dy = sol − y, puis dx = ±√(ds² − dy²) — la page se drape au lieu de s'enfoncer. */
function deforme(g,th,b,y0,flR=.0125,flL=.0125){const L=CFG.livre,W=L.W,H=L.H,p=g.attributes.position,ds=W/SEG,bord=W+.012;
 const sol=x=>Math.abs(x)>bord?.002:(x>=0?flR:flL);
 for(let j=0;j<=ROWS;j++){const z=-H/2+j*H/ROWS,bj=b*(1+L.diag*(-z/H)*2);let x=0,y=y0;
  for(let i=0;i<=SEG;i++){p.setXYZ(j*(SEG+1)+i,x,y,z);const ph=th-bj*((i+.5)/SEG);let dx=Math.cos(ph)*ds,dy=Math.sin(ph)*ds;
   const fl=sol(x+dx);if(y+dy<fl){dy=Math.max(fl-y,-ds);const s=Math.abs(dx)>1e-6?Math.sign(dx):(x>=0?1:-1);dx=s*Math.sqrt(Math.max(0,ds*ds-dy*dy));}
   x+=dx;y+=dy;}}
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}
/* t = 0 : feuillet à droite ; t = 1 : à gauche. Angle θ en cosinus adouci, courbure en sinus (maximale à mi-course). */
function pose(i,t){const L=CFG.livre,g0=L.bombe,e=(1-Math.cos(Math.PI*t))/2,n=nTot();
 // B : hauteur du feuillet du dessous, un peu au-dessus des pages de garde (y = .0125) ; à égalité, les deux surfaces se disputaient l'affichage (scintillement)
 const B=.0125+.0015,th=g0+(Math.PI-2*g0)*e,b=2*g0*(1-2*e)+L.curl*Math.sin(Math.PI*t),yR=B+(n-1-i)*L.ep,yL=B+i*L.ep;
 const k=livreK,flR=B+Math.max(0,n-Math.max(i+1,k))*L.ep,flL=B+Math.min(i,k)*L.ep;
 deforme(feuillets[i].geometry,th,b,yR+(yL-yR)*e+.02*Math.sin(Math.PI*t),flR,flL);}
function poseTout(){feuillets.forEach((_,i)=>pose(i,i<livreK?1:0));majPages();}
function construisLivre(gr){const L=CFG.livre,C=CFG.col,W=L.W,H=L.H;livreK=Math.min(livreK,nTot());feuillets=[];pagesMesh=[];anim=null;
 const mG=mat(C.grimoire,{roughness:.6}),mD=mat(C.dore,{metalness:.6,roughness:.35});
 [-1,1].forEach(s=>{gr.add(mesh(rbox(W+.02,.012,H+.02,Ro(.006)),mG,s*(W/2+.005),.006,0));
  [-1,1].forEach(t=>gr.add(mesh(rbox(.028,.016,.028,Ro(.01)),mD,s*(W+.0),.008,t*(H/2))));
  const gd=mesh(new THREE.PlaneGeometry(W*.94,H*.97),new THREE.MeshStandardMaterial({map:texFace(s<0?'gL':'gR'),roughness:.9}),s*W*.47,.0125,0);gd.rotation.x=-Math.PI/2;gd.userData.face=s<0?'gL':'gR';gr.add(gd);pagesMesh.push(gd);});
 gr.add(mesh(rbox(.03,.02,H+.02,Ro(.01)),mG,0,.003,0));
 for(let i=0;i<nTot();i++){const g=geoFeuillet(),a=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:texFace(i+'r'),roughness:.9})),b=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:texFace(i+'v'),roughness:.9,side:THREE.BackSide}));
  a.userData.face=i+'r';b.userData.face=i+'v';gr.add(a,b);pagesMesh.push(a,b);feuillets.push(a);}
 poseTout();}
function faceGauche(){return livreK>0?(livreK-1)+'v':'gL';}
function faceDroite(){return livreK<nTot()?livreK+'r':'gR';}
function majPages(){} // plus de compteur : les folios sont imprimés sur les pages
function froisse(){if(!JOUEUR.son)return;try{ac=ac||new AudioContext();const n=Math.floor(ac.sampleRate*.28),bf=ac.createBuffer(1,n,ac.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)*(.6+.4*Math.sin(i/90));
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=2200;f.Q.value=.7;g.gain.value=.22*JOUEUR.son;s.buffer=bf;s.connect(f).connect(g).connect(ac.destination);s.start();}catch(e){}}
function suivant(){if(anim||livreK>=nTot())return;anim={i:livreK,t:0,to:1};froisse();}
function precedent(){if(anim||livreK<=0)return;anim={i:livreK-1,t:1,to:0};froisse();}
function livreTick(dt){if(!anim||anim.drag)return;const v=dt/CFG.livre.duree;anim.t=anim.to>anim.t?Math.min(anim.to,anim.t+v):Math.max(anim.to,anim.t-v);pose(anim.i,anim.t);
 if(anim.t===anim.to){if(anim.to===1&&anim.i===livreK)livreK++;else if(anim.to===0&&anim.i===livreK-1)livreK--;anim=null;majPages();if(atelierOuvert())rendAtelier();}}
/* ---------- caméra : se placer face à l'objet touché ---------- */
let tAide,vue=null,cadre='double',zoomV=1,revenu=true;
const pV=new THREE.Vector3(),qV=new THREE.Quaternion(),mL=new THREE.Matrix4(),haut=new THREE.Vector3(0,1,0),cV=new THREE.Vector3(),dV=new THREE.Vector3(),tP=new THREE.Vector3(),tQ=new THREE.Quaternion(),eul=new THREE.Euler(0,0,0,'YXZ');
const VUES={ticket:()=>({c:[0,0,.012],w:.13,h:.19,dir:[0,4,1],m:1.3}),mac:()=>({c:[0,.27,.21],w:.46,h:.38,dir:[0,.15,1]}),calc:()=>({c:[0,.04,-.03],w:.3,h:.5,dir:[0,1.7,1]}),lampe:()=>({c:[0,CFG.lampe.h*.5,0],w:CFG.lampe.l*1.6,h:CFG.lampe.h*1.25,dir:null}),
 grim:()=>{const W=CFG.livre.W,H=CFG.livre.H;return {c:[cadre==='g'?-W/2:cadre==='d'?W/2:0,.02,H*(cadre==='double'?.16:.08)],w:cadre==='double'?2*W+.05:W+.03,h:H+.05,dir:[0,3.2,1],m:cadre==='double'?1.3:1.08};}};
/* distance = taille / (2·tan(demi-angle de vue)), sur la largeur et la hauteur ; on garde la plus grande */
function poseVue(){const o=vue==='ticket'?ticketG:objets[vue];if(!o)return false;o.updateMatrixWorld();const v=VUES[vue](),s=o.scale.x;o.localToWorld(cV.set(...v.c));
 if(v.dir)dV.set(...v.dir).normalize().applyQuaternion(o.quaternion);else{dV.set(0,CFG.cam.yeux,CFG.cam.recul).sub(cV);dV.y=Math.max(dV.y,.12*dV.length());dV.normalize();}
 const vf=cam.fov*Math.PI/360,hf=Math.atan(Math.tan(vf)*cam.aspect),dist=Math.max(v.h*s/2/Math.tan(vf),v.w*s/2/Math.tan(hf))*(v.m||1.15)*zoomV;
 pV.copy(cV).addScaledVector(dV,dist);mL.lookAt(pV,cV,haut);qV.setFromRotationMatrix(mL);return true;}
function regarde(n){vue=n;zoomV=1;revenu=false;}
function cameraTick(dt){eul.set(pitch,yaw,0);tQ.setFromEuler(eul);tP.set(0,CFG.cam.yeux,CFG.cam.recul);
 if(vue&&poseVue()){tP.copy(pV);tQ.copy(qV);}
 if(revenu&&!vue){cam.position.copy(tP);cam.quaternion.copy(tQ);}
 else{const k=1-Math.pow(vue?.02:.22,dt);cam.position.lerp(tP,k);cam.quaternion.slerp(tQ,k);if(!vue&&cam.position.distanceTo(tP)<.003)revenu=true;}
 cam.updateMatrixWorld();}

/* ---------- l'escargot grimpe sur la fougère ----------
   La tige de la fougère de Barnsley est l'orbite de (0,0) par la transformation affine f₂ :
   x' = 0,85x + 0,04y ; y' = −0,04x + 0,85y + 1,6. L'escargot suit cette suite de points jusqu'à son point fixe (le bout de la tige). */
const escargots=[];
function tigeFougere(id){const f=face(id),c=Math.cos(f.rot),s=Math.sin(f.rot),T=f.taille,ox=PW/2+f.ox*PW,oy=PH/2+20+f.oy*PH,P=[];let a=0,b=0;
 for(let k=0;k<30;k++){const X=a*36*T,Y=(140-b*29)*T;P.push([ox+X*c-Y*s,oy+X*s+Y*c]);[a,b]=[.85*a+.04*b,-.04*a+.85*b+1.6];}return P;}
function escargot(el,id){const T=tigeFougere(id),p0=[el.x*PW,el.y*PH];let i0=0,dm=1e9;T.forEach((q,i)=>{const d=Math.hypot(q[0]-p0[0],q[1]-p0[1]);if(d<dm&&i<T.length-3){dm=d;i0=i;}});
 const pts=[p0,...T.slice(i0+1)],L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const fin=Math.min(L[L.length-1],dm+170);const i=escargots.findIndex(e=>e.el===el);if(i>=0)escargots.splice(i,1);
 escargots.push({el,id,pts,L,fin,t0:performance.now(),r0:el.rot||0});toast('L’escargot grimpe le long de la fougère…');}
function escargotTick(){const now=performance.now();for(let k=escargots.length-1;k>=0;k--){const E=escargots[k],u=Math.min(1,(now-E.t0)/2000),ph=2*Math.PI*3*u;
 const d=E.fin*Math.min(1,Math.max(0,u-.6*Math.sin(ph)/(6*Math.PI)));   /* avance par à-coups : la vitesse vaut 1 − 0,6·cos(6πu) */
 let j=1;while(j<E.L.length-1&&E.L[j]<d)j++;const a=E.pts[j-1],b=E.pts[j],seg=E.L[j]-E.L[j-1]||1,t=Math.min(1,(d-E.L[j-1])/seg);
 E.el.x=(a[0]+(b[0]-a[0])*t)/PW;E.el.y=(a[1]+(b[1]-a[1])*t)/PH;const ang=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2,m=Math.min(1,u*5);
 E.el.rot=E.r0+(Math.atan2(Math.sin(ang-E.r0),Math.cos(ang-E.r0)))*m;
 E.el.sy=1+.18*Math.max(0,Math.sin(ph));E.el.sx=1-.08*Math.sin(ph);
 if(u>=1){E.el.sx=E.el.sy=undefined;delete E.el.sx;delete E.el.sy;E.el.x=+E.el.x.toFixed(3);E.el.y=+E.el.y.toFixed(3);E.el.rot=+E.el.rot.toFixed(3);escargots.splice(k,1);clearTimeout(tJ);tJ=setTimeout(sauveJeu,300);}
 drawFace(E.id);}}

/* ---------- rouleau, ticket, corbeille, boules de papier ---------- */
let rubanMesh=null,ticketG=null,panierG=null;const PANIER={x:-1.3,z:.45},lancers=[];
const rubanT=toile(160,640,()=>{});rubanT.magFilter=THREE.LinearFilter;let rubanFrac=.1;
/* le papier sort du rouleau vers le haut puis s'enroule vers l'arrière : son angle croît comme le carré de la longueur sortie */
function geoRuban(L,frac){const n=24,w=.17,g=new THREE.BufferGeometry(),pos=new Float32Array((n+1)*6),uv=new Float32Array((n+1)*4),idx=[];let y=.078,z=-.215;const ds=L/n;
 for(let j=0;j<=n;j++){const s=j*ds,ph=.12+1.1*Math.pow(s/.22,2);[-w/2,w/2].forEach((x,i)=>{const k=j*2+i;pos.set([x,y,z],k*3);uv.set([i,1-frac*(1-s/L)],k*2);});y+=Math.cos(ph)*ds;z-=Math.sin(ph)*ds;}
 for(let j=0;j<n;j++){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
function majRuban(){const lig=JEU.ruban.slice(-25),H=lig.length*24+20,x=rubanT.userData.c.getContext('2d');x.fillStyle='#f6f3ea';x.fillRect(0,0,160,640);x.fillStyle='#2a2522';x.font='22px VT323,monospace';x.textAlign='left';lig.forEach((l,i)=>x.fillText(l,10,22+i*24));rubanT.needsUpdate=true;
 if(!rubanMesh)return;rubanMesh.visible=lig.length>0;if(lig.length){rubanMesh.geometry.dispose();rubanMesh.geometry=geoRuban(H*.00055,H/640);}}
function imprime(...l){JEU.ruban.push(...l);JEU.ruban=JEU.ruban.slice(-40);majRuban();sauveJeu();}
function fondTicket(x){const W=PW,H=PH;x.globalAlpha=1;x.fillStyle='#f6f3ea';x.fillRect(0,0,W,H);seed=7;for(let i=0;i<500;i++){x.fillStyle=`rgba(80,70,60,${rnd()*.06})`;x.fillRect(rnd()*W,rnd()*H,2,2);}
 x.strokeStyle='rgba(60,50,40,.45)';x.lineWidth=2;x.beginPath();for(let i=0;i<=24;i++)x.lineTo(i*W/24,i%2?10:2);x.stroke();
 if(JEU.ticket?.txt)return; // nouveaux tickets : les lignes sont des textes découpables (lignesTicket)
 x.fillStyle='#2a2522';x.font='34px VT323,monospace';x.textAlign='left';(JEU.ticket?.lignes||[]).slice(-14).forEach((l,i)=>x.fillText(l,26,66+i*34));}
function poseTicket(){const T=JEU.ticket;if(!T)return;const m=new THREE.Mesh(new THREE.PlaneGeometry(.12,.174),new THREE.MeshStandardMaterial({map:texFace('tk'),roughness:.9}));m.rotation.x=-Math.PI/2;m.userData.face='tk';m.userData.ticket=true;
 ticketG=new THREE.Group();ticketG.add(m);ticketG.position.set(T.x,TOP+.003,T.z);ticketG.rotation.y=T.r;monde.add(ticketG);pagesMesh.push(m);dessineBg('tk');drawFace('tk');}
function retireTicket(garder){if(ticketG){const m=ticketG.children[0],i=pagesMesh.indexOf(m);if(i>=0)pagesMesh.splice(i,1);if(!garder)monde.remove(ticketG);}const t=ticketG;ticketG=null;JEU.ticket=null;JLv().pages.tk=[];JLv().trous.tk=[];sauveJeu();return t;}
/* chaque ligne du ticket devient un texte : on peut en décoller les nombres et les coller dans le grimoire */
function lignesTicket(L){return L.slice(-14).map((l,i)=>l.trim()?{id:nid(),k:'txt',t:l.trim(),x:.5,y:+((56+i*34)/PH).toFixed(3),fs:.085,w:0,police:'vt',c:'#2a2522'}:null).filter(Boolean);}
function detacheRuban(){if(!JEU.ruban.length){toast('Le rouleau est vide : fais un calcul avec =');return;}if(JEU.ticket){toast('Range ou jette d\u2019abord le ticket posé sur la table');return;}
 JEU.ticket={lignes:[...JEU.ruban],x:-.02,z:.36,r:.12,txt:true};JEU.ruban=[];JLv().pages.tk=lignesTicket(JEU.ticket.lignes);JLv().trous.tk=[];majRuban();poseTicket();froisse();sauveJeu();ouvreTicket();}
function ouvreTicket(){if(!ticketG)return;if(modeLivre)fermeLivre();modeTicket=true;regarde('ticket');$('#ticketHud').hidden=false;$('#inv').hidden=false;$('#aide').hidden=true;$('#bRecentrer').hidden=true;$('#titre').hidden=true;rendInv();applique();}
function fermeTicket(){modeTicket=false;if(ciseauxOn)basculeCiseaux();coupeVue=null;$('#ticketHud').hidden=true;$('#inv').hidden=true;$('#aide').hidden=false;$('#bRecentrer').hidden=false;$('#titre').hidden=false;recentre();applique();}
function garderTicket(){drawFace('tk');const c=document.createElement('canvas');c.width=PW/2;c.height=PH/2;c.getContext('2d').drawImage(TEXF.tk.userData.c,0,0,c.width,c.height);
 JLv().inv.push({id:nid(),k:'img',orig:'ticket',src:c.toDataURL('image/png'),w:.4});retireTicket();rendInv();fermeTicket();toast('Ticket rangé dans l\u2019inventaire');clic(800);}
const papierBouleT=toile(64,64,(x,w,h)=>{x.fillStyle='#f3efe4';x.fillRect(0,0,w,h);x.strokeStyle='rgba(60,50,40,.28)';for(let i=6;i<h;i+=8){x.beginPath();x.moveTo(4,i);x.lineTo(w-6+((i*7)%9)-4,i);x.stroke();}});
/* une boule de papier : un icosaèdre dont chaque sommet est poussé selon sa direction (froissement déterministe : même graine, même boule) */
function bouleDePapier(seed,r=.032){const g=new THREE.IcosahedronGeometry(r,2),p=g.attributes.position,v=new THREE.Vector3(),a=seed%97;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const k=1+.2*Math.sin(7*v.x+a)*Math.sin(5*v.y+2*a)*Math.sin(6*v.z+3*a)+.1*Math.sin(13*v.x+11*v.y+a)+.07*Math.sign(Math.sin(17*v.z+9*v.x+a));v.multiplyScalar(r*k);p.setXYZ(i,v.x,v.y,v.z);}
 g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:papierBouleT,roughness:.95,flatShading:true,emissive:'#4a463e',emissiveMap:papierBouleT,emissiveIntensity:.55}));m.userData.boule=true;return m;}
function construisPanier(){const g=new THREE.Group(),t=toile(128,128,(x,w,h)=>{x.strokeStyle='#d8d2c4';x.lineWidth=4;for(let i=0;i<=w;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();}for(let j=0;j<=h;j+=21){x.beginPath();x.moveTo(0,j);x.lineTo(w,j);x.stroke();}});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,2);const mF=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.35,side:THREE.DoubleSide,color:'#9a9488',metalness:.6,roughness:.45,emissive:'#2a2824'}),mR=mat('#8a8478',{metalness:.7,roughness:.35,emissive:'#24221e'});
 const c=new THREE.Mesh(new THREE.CylinderGeometry(.17,.13,.32,28,1,true),mF);c.position.y=.16;g.add(c);
 const haut=new THREE.Mesh(new THREE.TorusGeometry(.17,.007,8,40),mR);haut.rotation.x=Math.PI/2;haut.position.y=.32;g.add(haut);
 const fond=new THREE.Mesh(new THREE.CircleGeometry(.13,28),mR);fond.rotation.x=-Math.PI/2;fond.position.y=.004;g.add(fond);return g;}
/* place dans la corbeille : angle d'or (137,5°) pour répartir les boules, une couche tous les 5 */
function placePoubelle(i,seed){const a=i*2.39996+seed%7,r=.035+.055*((i*.618)%1);return {s:seed,x:Math.cos(a)*r,z:Math.sin(a)*r,y:Math.min(.3,.034+.028*Math.floor(i/5))};}
function jeterTicket(){if(!ticketG)return;const seed=1+Math.floor(Math.random()*99991),a=ticketG.position.clone();a.y+=.04;const tk=retireTicket(true);
 const boule=tag(bouleDePapier(seed),'panier');boule.position.copy(a);boule.scale.setScalar(.01);monde.add(boule);const d=placePoubelle(JEU.poubelle.length,seed),b=new THREE.Vector3(PANIER.x+d.x,d.y,PANIER.z+d.z);
 lancers.push({boule,a,b,t0:performance.now(),tk,d});fermeTicket();froisse();setTimeout(froisse,160);
 const v=b.clone().sub(new THREE.Vector3(0,CFG.cam.yeux,CFG.cam.recul));cibleY=Math.atan2(-v.x,-v.z);cibleP=Math.atan2(v.y,Math.hypot(v.x,v.z));}
/* froissage 0,4 s, puis vol en parabole : p(u) = A + (B − A)·u + 4h·u(1 − u) vers le haut */
function lancersTick(){const now=performance.now();for(let k=lancers.length-1;k>=0;k--){const L=lancers[k],t=(now-L.t0)/1000;
 if(t<.4){const u=t/.4;L.tk.scale.setScalar(Math.max(.02,1-u));L.tk.rotation.y+=.25;L.boule.scale.setScalar(.05+.95*u);L.boule.rotation.y+=.3;continue;}
 if(L.tk){monde.remove(L.tk);L.tk=null;L.boule.scale.setScalar(1);}
 const u=Math.min(1,(t-.4)/1.1);L.boule.position.lerpVectors(L.a,L.b,u);L.boule.position.y+=4*.45*u*(1-u);L.boule.rotation.x+=.14;L.boule.rotation.z+=.09;
 if(u>=1){JEU.poubelle.push(L.d);sauveJeu();clic(170);setTimeout(()=>clic(140),60);toast('Dans la corbeille');lancers.splice(k,1);}}}
$('#tGarder').onclick=garderTicket;$('#tJeter').onclick=jeterTicket;$('#tFermer').onclick=fermeTicket;$('#tCis').onclick=basculeCiseaux;
addEventListener('keydown',e=>{if(modeTicket&&e.key==='Escape')fermeTicket();});

/* ---------- les ciseaux ---------- */
let ciseauxOn=false;
/* ciseaux de bureau : modèle Blender (models/ciseaux.py), deux lames qui pivotent autour de la vis ; anciens ciseaux en boîtes en secours */
function construisCiseaux(){if(modeleCiseaux){const g=new THREE.Group(),o=modeleCiseaux.clone(true),
  M={metal:mat('#c9c4b6',{metalness:.85,roughness:.28,flatShading:false}),poignee:mat(CFG.col.ciseaux,{roughness:.45,flatShading:false}),vis:mat('#8a8478',{metalness:.85,roughness:.35})};
  o.traverse(m=>{if(m.isMesh)m.material=M[m.material.name]||M.metal;});g.add(o);g.userData.lames=[o.getObjectByName('lame_a'),o.getObjectByName('lame_b')];return g;}
 const g=new THREE.Group(),mM=mat('#c9c4b6',{metalness:.85,roughness:.28}),mP=mat(CFG.col.ciseaux,{roughness:.5}),L=[];
 [1,-1].forEach(sg=>{const b=new THREE.Group();b.add(mesh(rbox(.011,.004,.115,Ro(.004)),mM,0,.004,-.055));
  const an=new THREE.Mesh(new THREE.TorusGeometry(.017,.005,8,22),mP);an.rotation.x=Math.PI/2;an.position.set(sg*.017,.005,.036);b.add(an);
  b.add(mesh(rbox(.007,.005,.024,Ro(.003)),mP,sg*.006,.005,.012));b.position.y=sg>0?0:.004;L.push(b);g.add(b);});
 g.add(mesh(new THREE.CylinderGeometry(.004,.004,.013,10),mM,0,.007,0));g.userData.lames=L;return g;}
function basculeCiseaux(){ciseauxOn=!ciseauxOn;coupeVue=null;tClac=horloge.elapsedTime;document.querySelectorAll('.bCis').forEach(b=>b.classList.toggle('on',ciseauxOn));
 clic(ciseauxOn?1900:500);toast(ciseauxOn?'Ciseaux en main':'Ciseaux reposés');}
/* ouverture (en demi-angle) : quand on les prend, « clac » (cosinus qui ferme puis rouvre n fois en 0,22 s chacun),
   puis ouverts ; pendant une découpe, ils coupent en continu ; reposés, ils se referment jusqu'à l'ouverture de repos */
let tClac=-9;
function ciseauxTick(t){const o=objets.ciseaux;if(!o)return;const L=o.userData.lames,C=CFG.ciseaux,O=C.ouvert*Math.PI/360,Rp=C.repos*Math.PI/360,n=C.clac,u=(t-tClac)/(.22*Math.max(n,1));
 if(tClac<0)tClac=t-99;let ouv;
 if(coupeVue)ouv=O*(.55+.45*Math.cos(t*14));
 else if(ciseauxOn&&n>0&&u<1)ouv=O*(.5+.5*Math.cos(2*Math.PI*n*u));
 else ouv=ciseauxOn?O:Rp;
 L[0].rotation.y+=(ouv-L[0].rotation.y)*C.vitesse;L[1].rotation.y=-L[0].rotation.y;o.position.y+=((TOP+(ciseauxOn?.012:0))-o.position.y)*.15;}

/* ---------- le grimoire en main ---------- */
function ouvreLivre(){modeLivre=true;cadre='double';regarde('grim');majCadre();$('#bRegie').textContent='Atelier';$('#inv').hidden=false;$('#aideLivre').hidden=false;$('#aideLivre').style.opacity='';clearTimeout(tAide);tAide=setTimeout(()=>$('#aideLivre').style.opacity=0,7000);$('#aide').hidden=true;$('#bRecentrer').hidden=true;$('#titre').hidden=true;rendInv();froisse();applique();}
function fermeLivre(){if(ciseauxOn)basculeCiseaux();modeLivre=false;fermeAtelier();selMots=null;elSel=null;coupeVue=null;$('#bRegie').textContent='Régie';$('#inv').hidden=true;$('#aideLivre').hidden=true;$('#aide').hidden=false;$('#bRecentrer').hidden=false;$('#titre').hidden=false;recentre();applique();for(const id in TEXF)drawFace(id);}
function majCadre(){}
function basculeAtelier(){if(atelierOuvert())fermeAtelier();else{faceSel=cadre==='g'?faceGauche():faceDroite();elSel=null;$('#atelier').classList.add('ouvert');document.body.classList.add('atel');rendAtelier();for(const id in TEXF)drawFace(id);}}
addEventListener('keydown',e=>{if(!modeLivre||ordiOuvert||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight')suivant();if(e.key==='ArrowLeft')precedent();if(e.key==='Escape')fermeLivre();});
function pageMove(g,e){const dx=(e.clientX-g.x)/(Math.min(innerWidth,900)*.45);
 if(!anim){if(dx<-.03&&livreK<nTot()){anim={i:livreK,t:0,to:1,drag:true,av:true};froisse();}else if(dx>.03&&livreK>0){anim={i:livreK-1,t:1,to:0,drag:true,av:false};froisse();}else return;}
 if(!anim.drag)return;anim.t=THREE.MathUtils.clamp(anim.av?-dx:1-dx,0,1);pose(anim.i,anim.t);}
function pageUp(){if(anim&&anim.drag){anim.drag=false;anim.to=anim.av?(anim.t>.3?1:0):(anim.t<.7?0:1);}}
/* point touché sur la page courbée : coordonnées de texture (u, v) → pixels de la page */
function hitPage(e){vise(e);const h=ray.intersectObjects(pagesMesh,false)[0];if(!h||!h.uv)return null;const id=h.object.userData.face,u=h.uv.x,v=h.uv.y,verso=/v$/.test(id);
 return {face:id,px:(verso?1-u:u)*PW,py:(1-v)*PH,u:id==='gL'?1-u:u,dist:h.distance};}
function local(el,px,py){const dx=px-el.x*PW,dy=py-el.y*PH,r=-(el.rot||0);return [dx*Math.cos(r)-dy*Math.sin(r),dx*Math.sin(r)+dy*Math.cos(r)];}
function hitEl(id,px,py){const arr=elsVisibles(id);for(let k=arr.length-1;k>=0;k--){const el=arr[k],B=BOX.get(el);if(!B)continue;const [lx,ly]=local(el,px,py);
 if(Math.abs(lx)>B.hw+8||Math.abs(ly)>B.hh+8)continue;
 if(el.k==='zone')return el.rempli?{el:el.rempli,zone:el,face:id}:{el,face:id,arr,vide:true};
 if(el.k==='vars'){const L=B.lignes.find(([n,y])=>Math.abs(ly-y)<B.fs*.75);return {el,face:id,arr,vr:L&&L[0]};}
 if(el.k==='txt'){const w=B.mots.find(([i,a,b,c,d])=>lx>=a-4&&lx<=b+4&&ly>=c&&ly<=d);return {el,face:id,arr,w:w?w[0]:null};}
 return {el,face:id,arr};}return null;}
/* Découpe (ciseaux pris) : la forme se devine au tracé. Si le chemin parcouru dépasse 2,2 fois la distance
   entre le départ et le doigt, c'est une boucle → forme libre ; sinon c'est un trait → rectangle de diagonale départ–doigt. */
function debutCoupe(h){coupeVue={face:h.face,mode:'rect',pts:[[h.px,h.py]],lg:0,x0:h.px,y0:h.py,x1:h.px,y1:h.py};drawFace(h.face);}
function livreDown(e){const h=hitPage(e),g={mode:'livre',x:e.clientX,y:e.clientY,bouge:false,h,r:null};
 const hc=objets.ciseaux&&ray.intersectObject(objets.ciseaux,true)[0];if(hc&&(!h||hc.distance<h.dist)){g.cis=true;g.h=null;return g;}if(!h)return g;
 g.r=hitEl(h.face,h.px,h.py);g.coin=!g.r&&h.u>.86&&h.face!=='tk';
 if(auteur()){faceSel=h.face;elSel=g.r?(g.r.zone||g.r.el):null;g.auteur=!!elSel;rendAtelier();for(const id in TEXF)drawFace(id);}
 return g;}
function livreMove(g,e){if(!g.bouge)return;
 if(!g.type){g.type=g.cis?'rien':g.auteur?'place':auteur()?'rien':(!g.h||g.coin||(!g.r&&!ciseauxOn))?(modeLivre?'tourne':'rien'):g.r?(g.r.el.k==='enclos'?'enclos':decolle(g,e)?'tenu':'rien'):'coupe';
  if(g.type==='coupe')debutCoupe(g.h);}
 if(g.type==='tourne')pageMove(g,e);
 else if(g.type==='enclos'){const h=hitPage(e),el=g.r.el;if(h&&h.face===g.r.face){const [lx]=local(el,h.px,h.py),a=Math.round(THREE.MathUtils.clamp(2*Math.abs(lx)/ENC_K,1,ENC_MAX));
  if(a!==el.a){el.a=a;clic(600+a*12);drawFace(g.r.face);clearTimeout(tJ);tJ=setTimeout(sauveJeu,300);}}}
 else if(g.type==='place'){const h=hitPage(e);if(h&&h.face===faceSel){elSel.x=+(h.px/PW).toFixed(3);elSel.y=+(h.py/PH).toFixed(3);drawFace(faceSel);}}
 else if(g.type==='coupe'){const h=hitPage(e),c=coupeVue;if(c&&h&&h.face===c.face){const l=c.pts[c.pts.length-1],d=Math.hypot(h.px-l[0],h.py-l[1]);if(d>3){c.pts.push([h.px,h.py]);c.lg+=d;}c.x1=h.px;c.y1=h.py;
  if(c.mode==='rect'&&c.pts.length>8&&c.lg>2.2*Math.max(40,Math.hypot(c.x1-c.x0,c.y1-c.y0))){c.mode='libre';clic(1300);}drawFace(c.face);}}}
function livreUp(g){
 if(g.cis&&!g.bouge){basculeCiseaux();return;}if(g.type==='tenu')return;
 if(!g.h&&!g.bouge&&!g.cis){if(modeLivre&&!atelierOuvert())fermeLivre();else if(modeTicket)fermeTicket();return;} // touche à côté du livre (ou du ticket) : on le repose
 if(g.type==='tourne'){pageUp();return;}
 if(g.type==='place'){resetJeuFace(faceSel);sauve();rendAtelier();return;}
 if(g.type==='coupe'){finCoupe();return;}
 if(g.bouge||!g.h||auteur())return;
 const r=g.r;
 if(r&&r.vr){demandeVal(r.vr);return;}
 if(r&&r.el.k==='sym'){demandeVal(r.el.t);return;}
 if(r&&r.el.k==='txt'&&r.w!=null&&!r.zone){const i=r.w;if(selMots&&selMots.eid===r.el.id){if(selMots.a===selMots.b&&selMots.a===i)selMots=null;else{selMots.a=Math.min(selMots.a,i);selMots.b=Math.max(selMots.b,i);}}else{const old=selMots;selMots={eid:r.el.id,a:i,b:i,face:r.face};if(old)drawFace(old.face);}clic(1500);drawFace(r.face);return;}
 if(selMots){const f=selMots.face;selMots=null;drawFace(f);return;}
 if(!r&&modeLivre){const cote=/v$/.test(g.h.face)||g.h.face==='gL'?'g':'d';
  if(g.coin){cote==='g'?precedent():suivant();return;} // toucher le bord extérieur d'une page la tourne
  cadre=cadre===cote?'double':cote;zoomV=1;majCadre();}}

/* ---------- décoller, tenir, déposer ---------- */
let selMots=null,elSel=null,hold=null,invPd=null,tJ;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function elHTML(el,W,H,encre,inner){const fs=(el.fs||.06)*W,st=`color:${el.c||encre};font-size:${fs}px;`;
 if(el.k==='txt')return `<div class="el txt in" style="${st}white-space:nowrap">${esc(el.t)}</div>`;
 if(el.k==='sym'){const v=valVar(el.t);return `<div class="el sym in" style="${st}">${esc(el.t)}${v!==undefined?`<small>= ${fmt(v)}</small>`:''}</div>`;}
 if(el.k==='img'){const im=image(el.src);return `<div class="el img in" style="${st}width:${Math.min(el.w*W,220)}px"><img src="${esc(im&&im.src||'')}" alt=""></div>`;}
 return '';}
let fant3=null;const planG=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function tiens(h,cx,cy){hold=h;const encre=face(h.from.face||'0r').encre,scr=document.createElement('canvas').getContext('2d');peintEl(scr,h.el,encre,0,0);const B=BOX.get(h.el)||{hw:40,hh:20};
 const pad=26,w=Math.ceil(B.hw*2+pad*2),hh=Math.ceil(B.hh*2+pad*2),c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d');x.shadowColor='#7ee35a';x.shadowBlur=16;peintEl(x,h.el,encre,w/2,hh/2);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const k=CFG.livre.W*CFG.obj.grim.s/PW;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w*k,hh*k),new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.renderOrder=20;
 fant3=new THREE.Group();fant3.add(m);fant3.rotation.y=CFG.obj.grim.r;scene.add(fant3);clic(1050);bougeFantome({clientX:cx,clientY:cy});majTout();}
function lacheFantome(){if(!fant3)return;scene.remove(fant3);fant3.traverse(o=>{if(o.material){o.material.map?.dispose();o.material.dispose();o.geometry.dispose();}});fant3=null;$('#inv').classList.remove('vise');}
function bougeFantome(e){if(!fant3)return;const surInv=document.elementsFromPoint(e.clientX,e.clientY).some(n=>n.id==='inv');$('#inv').classList.toggle('vise',surInv);fant3.visible=!surInv;vise(e);const h=ray.intersectObjects(pagesMesh,false)[0];
 if(h){fant3.position.copy(h.point);fant3.position.y+=.02;}else{planG.constant=-(TOP+.04);if(ray.ray.intersectPlane(planG,pt))fant3.position.copy(pt);}}
function decolle(g,e){const r=g.r,el=r.el;if(el.fixe||el.k==='vars'||r.vide)return false;let h=null;
 if(el.k==='txt'&&r.w!=null&&!r.zone){const mots=el.t.split(' '),n=mots.length;let a=r.w,b=r.w;if(selMots&&selMots.eid===el.id&&a>=selMots.a&&a<=selMots.b){a=selMots.a;b=selMots.b;}
  const cache=new Set(el.cache||[]),pris=[];for(let i=a;i<=b;i++)if(!cache.has(i))pris.push(i);
  if(cache.size||pris.length<n){if(!pris.length)return false;const nv={...clone(el),id:nid(),t:pris.map(i=>mots[i]).join(' '),w:0,rot:0};delete nv.cache;el.cache=[...cache,...pris];h={el:nv,from:{peel:true,src:el,pris,arr:r.arr,face:r.face}};}}
 if(!h){if(r.zone){r.zone.rempli=null;r.zone.ok=false;h={el,from:{zone:r.zone,face:r.face}};}else{const i=r.arr.indexOf(el);r.arr.splice(i,1);h={el,from:{arr:r.arr,i,face:r.face,x:el.x,y:el.y}};}}
 selMots=null;tiens(h,e.clientX,e.clientY);return true;}
function remet(h){const fr=h.from;if(fr.peel)fr.src.cache=(fr.src.cache||[]).filter(i=>!fr.pris.includes(i));else if(fr.zone){fr.zone.rempli=h.el;fr.zone.ok=!fr.zone.slot||!!fr.zone.fige;}else if(fr.arr){h.el.x=fr.x;h.el.y=fr.y;fr.arr.splice(fr.i,0,h.el);}else JLv().inv.push(h.el);}
function depose(h,e){const L=JLv(),nettoie=()=>{const fr=h.from;if(fr.peel&&(fr.src.cache||[]).length>=fr.src.t.split(' ').length){const i=fr.arr.indexOf(fr.src);if(i>=0)fr.arr.splice(i,1);}};
 if(document.elementsFromPoint(e.clientX,e.clientY).some(n=>n.id==='inv')){L.inv.push(h.el);nettoie();clic(800);majTout();return;}
 const p=(modeLivre||modeTicket)&&hitPage(e);
 if(p){const fx=p.px/PW,fy=p.py/PH,arr=pageEls(p.face),z=arr.find(z=>z.k==='zone'&&!z.rempli&&Math.abs(fx-z.x)<=z.w/2+.03&&Math.abs(fy-z.y)<=z.h/2+.03);
  if(z&&z.slot){z.rempli=h.el;z.ok=false;nettoie();clic(1050);toast('Le morceau prend sa place.');}
  else if(z){if(accepte(z,h.el)){z.rempli=h.el;z.ok=true;nettoie();clic(1320);setTimeout(()=>clic(1760),90);toast('La page accepte.');}else{remet(h);clic(160);toast('La page refuse.');}}
  else{h.el.x=+THREE.MathUtils.clamp(fx,.04,.96).toFixed(3);h.el.y=+THREE.MathUtils.clamp(fy,.04,.96).toFixed(3);arr.push(h.el);nettoie();clic(600);if(h.el.orig==='spirale'&&face(p.face).type==='fougere')escargot(h.el,p.face);}}
 else remet(h);
 majTout();}
addEventListener('pointermove',e=>{if(invPd&&!hold&&Math.hypot(e.clientX-invPd.x,e.clientY-invPd.y)>7){const L=JLv(),i=L.inv.findIndex(x=>x.id===invPd.id);if(i>=0){const el=L.inv.splice(i,1)[0];tiens({el,from:{inv:true}},e.clientX,e.clientY);}invPd=null;}if(hold)bougeFantome(e);});
addEventListener('pointerup',e=>{if(hold){const h=hold;hold=null;lacheFantome();depose(h,e);}else if(invPd){const el=JLv().inv.find(x=>x.id===invPd.id);if(el&&el.k==='sym')demandeVal(el.t);}invPd=null;});
addEventListener('pointercancel',()=>{if(hold){remet(hold);hold=null;lacheFantome();majTout();}invPd=null;});
$('#invL').addEventListener('pointerdown',e=>{const it=e.target.closest('[data-inv]');if(it)invPd={id:it.dataset.inv,x:e.clientX,y:e.clientY};});
function rendInv(){const L=JLv();$('#invL').innerHTML=L.inv.length?L.inv.map(el=>`<div class="it" data-inv="${el.id}">${el.k==='img'?`<img src="${esc(image(el.src)?.src||'')}" alt="">`:esc(el.k==='sym'?el.t+(valVar(el.t)!==undefined?' = '+fmt(valVar(el.t)):''):el.t)}</div>`).join(''):'<span class="vide">Glisse ici un mot ou un morceau décollé.</span>';}
/* pour déboguer depuis la console : MODELE.verifie(), MODELE.jeu() */
window.MODELE={jeu:()=>JEU,page:id=>{texFace(id);drawFace(id);return TEXF[id].userData.c.toDataURL();},verifie:()=>{verifieGlitchs();return JEU.glitchs;}};
function majTout(){verifieGlitchs();for(const id in TEXF)drawFace(id);rendInv();clearTimeout(tJ);tJ=setTimeout(sauveJeu,300);}
/* texte d'un morceau découpé : on lit ce qu'il contient comme sur la page, ligne par ligne puis de gauche à droite
   (deux morceaux sont sur la même ligne si leurs hauteurs diffèrent de moins de 14 pixels) */
function ordreLecture(lus){const L=[];for(const m of [...lus].sort((a,b)=>a[1]-b[1])){const l=L.find(l=>Math.abs(l.y-m[1])<14);if(l){l.m.push(m);l.y=(l.y+m[1])/2;}else L.push({y:m[1],m:[m]});}
 return L.sort((a,b)=>a.y-b.y).map(l=>l.m.sort((a,b)=>a[0]-b[0]).map(m=>m[2]).join(' ')).join(' ');}
function finCoupe(){const c=coupeVue;coupeVue=null;if(!c)return;const id=c.face;let sx,sy,sw,sh;
 if(c.mode==='libre'){if(c.pts.length<4){drawFace(id);return;}const X=c.pts.map(p=>p[0]),Y=c.pts.map(p=>p[1]);sx=Math.floor(Math.min(...X));sy=Math.floor(Math.min(...Y));sw=Math.ceil(Math.max(...X))-sx;sh=Math.ceil(Math.max(...Y))-sy;}
 else [sx,sy,sw,sh]=rectC(c).map(Math.round);
 if(sw<14||sh<14){drawFace(id);return;}
 const cv2=document.createElement('canvas');cv2.width=sw;cv2.height=sh;const x2=cv2.getContext('2d');
 if(c.mode==='libre'){x2.beginPath();c.pts.forEach(([a,b],i)=>i?x2.lineTo(a-sx,b-sy):x2.moveTo(a-sx,b-sy));x2.closePath();x2.clip();}
 selMots=null;drawFace(id);x2.drawImage(TEXF[id].userData.c,sx,sy,sw,sh,0,0,sw,sh);
 const dedans=(px,py)=>{if(c.mode!=='libre')return px>=sx&&px<=sx+sw&&py>=sy&&py<=sy+sh;let o=false;const P=c.pts;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)o=!o;}return o;};
 const lus=[],arr=pageEls(id),aPage=(el,lx,ly)=>{const r=el.rot||0;return [el.x*PW+lx*Math.cos(r)-ly*Math.sin(r),el.y*PH+lx*Math.sin(r)+ly*Math.cos(r)];};
 for(let k=arr.length-1;k>=0;k--){const el=arr[k],B=BOX.get(el);if(!B||el.k==='zone'||el.k==='vars'||el.fixe)continue;
  if(el.k==='txt'){const pris=B.mots.filter(([i,a,b,c2,d])=>dedans(...aPage(el,(a+b)/2,(c2+d)/2))).map(m=>m[0]);if(pris.length){const mt=el.t.split(' ');B.mots.forEach(([i,a,b,c2,d])=>{if(pris.includes(i))lus.push([...aPage(el,(a+b)/2,(c2+d)/2),mt[i]]);});el.cache=[...(el.cache||[]),...pris];if(el.cache.length>=el.t.split(' ').length)arr.splice(k,1);}}
  else if(dedans(el.x*PW,el.y*PH)){if(el.t)lus.push([el.x*PW,el.y*PH,String(el.t)]);arr.splice(k,1);}}
 const L=JLv();(L.trous[id]=L.trous[id]||[]).push(c.mode==='libre'?{p:c.pts.map(([a,b])=>[Math.round(a),Math.round(b)])}:[sx,sy,sw,sh]);dessineBg(id);
 pageEls(id).push({id:nid(),k:'img',orig:face(id).type,t:ordreLecture(lus),src:cv2.toDataURL('image/png'),x:+((sx+sw/2)/PW).toFixed(3),y:+((sy+sh/2)/PH-.012).toFixed(3),w:+(sw/PW).toFixed(3)});
 clic(1900);setTimeout(()=>clic(1700),70);clic(420);toast('Un morceau de page se décolle.');majTout();}
function demandeVal(nom){const v=valVar(nom);$('#popL').textContent=`Valeur de ${nom}`;$('#popI').value=v===undefined?'':fmt(v);$('#pvPop').hidden=false;$('#popI').focus();$('#pvPop').dataset.nom=nom;}
function valide(){const nom=$('#pvPop').dataset.nom,t=$('#popI').value.trim(),L=JLv();if(t==='')delete L.vars[nom];else{const v=evalue(t);if(v===null){$('#popI').animate([{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'none'}],{duration:200});return;}L.vars[nom]=v;}
 $('#pvPop').hidden=true;clic(990);majTout();}
$('#popOk').onclick=valide;$('#popX').onclick=()=>$('#pvPop').hidden=true;$('#popI').onkeydown=e=>{if(e.key==='Enter')valide();if(e.key==='Escape')$('#pvPop').hidden=true;};

/* ---------- atelier du grimoire (auteur) ---------- */
const ORDRE=()=>['gL',...Array.from({length:CFG.livre.n},(_,i)=>[i+'r',i+'v']).flat(),'gR'];
function kPourFace(id){if(id==='gL')return 0;if(id==='gR')return CFG.livre.n;const i=parseInt(id);return /r$/.test(id)?i:i+1;}
const atelierOuvert=()=>$('#atelier').classList.contains('ouvert');
function fermeAtelier(){$('#atelier').classList.remove('ouvert');document.body.classList.remove('atel');elSel=null;for(const id in TEXF)drawFace(id);}
let ongA='Pages',tA;
function nomFace(id){return id==='gL'?'Garde gauche':id==='gR'?'Garde droite':`F${parseInt(id)+1} ${/r$/.test(id)?'recto':'verso'}`;}
const NOMK={txt:'Texte',sym:'Symbole (variable)',zone:'Zone de dépôt',img:'Image',vars:'Bloc des variables'};
function montreFace(id){if(![faceGauche(),faceDroite()].includes(id)){livreK=kPourFace(id);poseTout();}cadre=/v$/.test(id)||id==='gL'?'g':'d';majCadre();}
function rendAtelier(){const L=CFG.livre,ids=ORDRE();
 $('#ongA').innerHTML=['Pages','Livre'].map(o=>`<button class="${o===ongA?'on':''}" data-oa="${o}">${o}</button>`).join('');
 if(ongA==='Livre'){$('#contA').innerHTML=[['livre.n','Nombre de feuillets',2,16,1],['livre.W','Largeur des pages',.12,.32,.005],['livre.H','Hauteur des pages',.18,.42,.005],['livre.ep','Épaisseur d’un feuillet',.0005,.006,.0005],['livre.bombe','Bombé près de la reliure',0,.4,.01],['livre.curl','Courbure pendant le tournage',-2.5,2.5,.05],['livre.diag','Pli en diagonale',-1,1,.05],['livre.duree','Durée du tournage (s)',.3,3,.05]].map(ctl).join('')
  +`<h3>Variables globales (début du livre)</h3><p class="note">Une par ligne : <b>nom = valeur : description</b>. Mets « ? » pour que le joueur la remplisse en touchant le symbole.</p><textarea data-l="vars" rows="4">${esc(L.vars)}</textarea>
  <h3>Synonymes</h3><p class="note">Un groupe par ligne, mots séparés par des virgules. Un synonyme ouvre les mêmes zones.</p><textarea data-l="syn" rows="4">${esc(L.syn)}</textarea>
  <h3>Partie du joueur</h3><div class="presets"><button id="aVideInv">Vider l’inventaire</button><button id="aRazJeu">Relancer tout le livre</button></div>`;return;}
 const f=face(faceSel),sel=(k,o)=>`<select data-f="${k}">${Object.entries(o).map(([v,n])=>`<option value="${v}" ${f[k]===v?'selected':''}>${n}</option>`).join('')}</select>`;
 const rg=(k,l,a,b,s,o=f,at='data-f')=>`<label class="row"><span>${l}<b>${(+(o[k]||0)).toFixed(2)}</b></span><input type="range" ${at}="${k}" min="${a}" max="${b}" step="${s}" value="${o[k]||0}"></label>`;
 const e=elSel&&f.els.includes(elSel)?elSel:null;
 let pe='';if(e){const re=(k,l,a,b,s)=>rg(k,l,a,b,s,e,'data-e'),tx=(k,l,area)=>`<label class="row"><span>${l}</span>${area?`<textarea data-e="${k}" rows="3">${esc(e[k]||'')}</textarea>`:`<input type="text" data-e="${k}" value="${esc(e[k]||'')}">`}</label>`;
  pe=`<div class="carte"><h3 style="margin-top:0">${NOMK[e.k]} choisi</h3>`+(e.k==='txt'?tx('t','Texte',1)+re('fs','Taille',.02,.16,.002)+re('w','Largeur (0 = une seule ligne)',0,1,.01):'')
  +(e.k==='sym'?tx('t','Nom de la variable')+re('fs','Taille',.02,.16,.002):'')
  +(e.k==='zone'?tx('accepte','Réponses acceptées (séparées par ;)')+`<p class="note">Un nombre ou un calcul accepte tout ce qui a la même valeur (3 accepte « 5 − 2 » ou x si x = 3). Les synonymes comptent. Le mot « image » accepte les images.</p>`+tx('indice','Indice affiché')+re('w','Largeur',.05,1,.01)+re('h','Hauteur',.03,.5,.01):'')
  +(e.k==='img'?re('w','Largeur',.05,1,.01):'')+(e.k==='vars'?re('fs','Taille',.02,.1,.002):'')
  +re('x','Position gauche ↔ droite',0,1,.005)+re('y','Position haut ↔ bas',0,1,.005)+(e.k!=='zone'?re('rot','Rotation',-3.14,3.14,.01):'')
  +(e.k==='txt'||e.k==='sym'?`<label class="row c"><span>Couleur</span><input type="color" data-e="c" value="${e.c||f.encre}"></label>`:'')
  +(e.k!=='zone'&&e.k!=='vars'?`<label class="row c"><span>Collé (le joueur ne peut pas le décoller)</span><input type="checkbox" data-e="fixe" ${e.fixe?'checked':''}></label>`:'')
  +`<div class="presets"><button id="eDup">Dupliquer</button><button id="eSup">Supprimer</button></div></div>`;}
 $('#contA').innerHTML=`<p class="note">Page choisie : <b>${nomFace(faceSel)}</b>. Touche un élément sur la page pour le choisir, glisse-le pour le placer.</p>
 <div class="grilleF">${ids.map(id=>`<button class="${id===faceSel?'on':''}" data-face="${id}">${nomFace(id).replace(' recto',' r').replace(' verso',' v')}</button>`).join('')}</div>
 <h3>Éléments de la page</h3><div class="presets"><button data-add="txt">+ Texte</button><button data-add="sym">+ Symbole</button><button data-add="zone">+ Zone</button><button data-add="vars">+ Variables</button><label class="bfile">+ Image<input type="file" accept="image/*" id="addImg" hidden></label></div>${pe}
 <h3>Fond de la page</h3><label class="row c"><span>Illustration</span>${sel('type',TYPES)}</label>
 <label class="row"><span>Image de fond (dessin, photo, scan)</span><input type="file" accept="image/*" id="fImg"></label>
 ${rg('ox','Décalage gauche ↔ droite',-.5,.5,.01)}${rg('oy','Décalage haut ↔ bas',-.5,.5,.01)}${rg('taille','Taille',.2,2.5,.01)}${rg('rot','Rotation',-3.14,3.14,.01)}${rg('opa','Opacité',0,1,.01)}
 ${rg('age','Vieillissement',0,1,.01)}<label class="row c"><span>Encre</span><input type="color" data-f="encre" value="${f.encre}"></label><label class="row c"><span>Papier</span><input type="color" data-f="fond" value="${f.fond}"></label>
 <div class="presets" style="margin-top:12px"><button id="fCopie">Ce papier sur toutes les pages</button><button id="fJeu">Relancer cette page (joueur)</button><button id="fRaz">Page d’origine</button></div>`;}
function apresAuteur(){resetJeuFace(faceSel);clearTimeout(tA);tA=setTimeout(sauve,400);}
$('#contA').addEventListener('input',e=>{const t=e.target,k=t.dataset.f,p=t.dataset.p,ke=t.dataset.e,l=t.dataset.l;
 const lab=v=>{const b=t.closest('.row')?.querySelector('b');if(b)b.textContent=(+v).toFixed(2);};
 if(p){const v=+t.value;set(p,v);lab(v);sauve();besoinBuild=true;return;}
 if(l){CFG.livre[l]=t.value;clearTimeout(tA);tA=setTimeout(()=>{sauve();majTout();},300);return;}
 if(ke&&elSel){elSel[ke]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;if(t.type==='range')lab(t.value);apresAuteur();return;}
 if(!k)return;const f=face(faceSel);f[k]=t.type==='range'?+t.value:t.value;if(t.type==='range')lab(t.value);dessineBg(faceSel);drawFace(faceSel);clearTimeout(tA);tA=setTimeout(sauve,400);});
$('#contA').addEventListener('change',async e=>{const fl=e.target.files&&e.target.files[0];if(!fl)return;
 if(e.target.id==='fImg'){await imgSet(faceSel,fl);await chargeImg(faceSel,fl);face(faceSel).type='image';sauve();dessineBg(faceSel);drawFace(faceSel);rendAtelier();}
 if(e.target.id==='addImg'){const key='img-'+nid();await imgSet(key,fl);const el={id:nid(),k:'img',src:'idb:'+key,x:.5,y:.5,w:.5};face(faceSel).els.push(el);elSel=el;apresAuteur();rendAtelier();}});
$('#contA').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const f=face(faceSel);
 if(t.dataset.face){faceSel=t.dataset.face;elSel=null;montreFace(faceSel);rendAtelier();for(const id in TEXF)drawFace(id);}
 if(t.dataset.add){const k=t.dataset.add,el=k==='txt'?T('Nouveau texte',.5,.5,.06,.7):k==='sym'?{id:nid(),k:'sym',t:'x',x:.5,y:.5,fs:.08}:k==='zone'?Z(.5,.5,.35,.09,'','?'):{id:nid(),k:'vars',x:.5,y:.5,fs:.045};f.els.push(el);elSel=el;montreFace(faceSel);apresAuteur();rendAtelier();}
 if(t.id==='eDup'&&elSel){const c={...clone(elSel),id:nid(),x:Math.min(.95,elSel.x+.04),y:Math.min(.95,elSel.y+.04)};if(c.k==='zone'){c.rempli=null;c.ok=false;}f.els.push(c);elSel=c;apresAuteur();rendAtelier();}
 if(t.id==='eSup'&&elSel){f.els.splice(f.els.indexOf(elSel),1);elSel=null;apresAuteur();rendAtelier();}
 if(t.id==='fCopie'){for(const id of ORDRE()){const g=face(id);if(g.type!=='marbre'){g.fond=f.fond;g.age=f.age;g.encre=f.encre;dessineBg(id);drawFace(id);}}sauve();}
 if(t.id==='fJeu'){resetJeuFace(faceSel);toast('Page relancée');}
 if(t.id==='fRaz'){CFG.livre.faces[faceSel]=faceDef(faceSel);elSel=null;apresAuteur();rendAtelier();}
 if(t.id==='aVideInv'){JLv().inv=[];majTout();toast('Inventaire vidé');}
 if(t.id==='aRazJeu'){JEU.livre={pages:{},inv:[],vars:{},trous:{}};for(const id in BG)dessineBg(id);majTout();toast('Livre relancé');}});
$('#ongA').onclick=e=>{const b=e.target.closest('[data-oa]');if(b){ongA=b.dataset.oa;rendAtelier();}};
$('#aFermer').onclick=fermeAtelier;
for(const id in CFG.livre.faces)if(CFG.livre.faces[id].type==='image')imgGet(id).then(b=>chargeImg(id,b));

addEventListener('resize',()=>{if(ordiOuvert)tailleFond();});
/* modèles Blender : glTF texte (JSON) remis en GLB en mémoire, pour que le chargeur n'ait rien à télécharger */
function chargeModele(url,nom){return fetch(url+'?v='+(window.V||'')).then(r=>r.json()).then(j=>new Promise(ok=>{
 const bin=Uint8Array.from(atob(j.buffers[0].uri.split(',')[1]),c=>c.charCodeAt(0));delete j.buffers[0].uri;
 const js=new TextEncoder().encode(JSON.stringify(j)),pj=(4-js.length%4)%4,pb=(4-bin.length%4)%4,lj=js.length+pj,lb=bin.length+pb;
 const out=new Uint8Array(12+8+lj+8+lb),dv=new DataView(out.buffer);
 dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);
 dv.setUint32(12,lj,true);dv.setUint32(16,0x4E4F534A,true);out.set(js,20);out.fill(32,20+js.length,20+lj);
 dv.setUint32(20+lj,lb,true);dv.setUint32(24+lj,0x004E4942,true);out.set(bin,28+lj);
 new GLTFLoader().parse(out.buffer,'',g=>ok(g.scene),e=>{console.warn(nom+' non chargé(s), modèle de secours',e);ok(null);});
})).catch(e=>{console.warn(nom+' non chargé(s), modèle de secours',e);return null;});}
const ordiPret=Promise.all([chargeModele('models/ordinateur.gltf.json','ordinateur').then(m=>modeleOrdi=m),chargeModele('models/ciseaux.gltf.json','ciseaux').then(m=>modeleCiseaux=m)]);
// on attend le modèle avant le premier dessin (sinon l'ordinateur en boîtes apparaît une fraction de seconde) ; au bout de 6 s, on démarre quand même
Promise.race([ordiPret,new Promise(ok=>setTimeout(ok,6000))]).then(()=>{lcd('0');appliqueJoueur();build();taille();boucle();verifieWon(true);});
if(document.fonts)document.fonts.ready.then(()=>{lcd(expr||'0');for(const k in toucheT)delete toucheT[k];besoinBuild=true;for(const id in BG)dessineBg(id);for(const id in TEXF)drawFace(id);});
