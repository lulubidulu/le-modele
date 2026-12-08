/* Altérations du mode jour : datamosh, fonte et symboles, objet par objet.
   - Réglages par défaut : data/alterations.js (window.ALT_DATA).
   - Chaque objet est reconnu par userData.alt ou userData.obj (sur lui ou un parent).
   - fonte : déformation des sommets dans le shader de l'objet (visuel seulement, les clics gardent la forme d'origine) ;
   - datamosh et symboles : l'objet écrit ses valeurs dans un masque, puis un effet plein écran les applique.
   Tant que tout est à 0, la scène est rendue normalement (aucun coût). */

const CLE='modele-alterations-v1';
const VARS=['datamosh','fonte','symboles'];
const NOMV={datamosh:'Datamosh',fonte:'Fonte',symboles:'Symboles'};
const JEUX={maths:'Symboles de maths',emoji:'Emojis',glyphes:'Glyphes',texte:'Lettres'};
const JEU_I={maths:0,emoji:1,glyphes:2,texte:3};
// du plus léger au plus dense : la luminosité choisit le symbole
const GLYPHES=[
 ['·','-','=','+','×','÷','±','√','π','Δ','θ','φ','∫','∂','∑','∞'],
 ['🫧','💧','🌙','✨','🍂','🌿','🐟','💬','❓','🔢','📰','🕯️','⭐','🔥','🌀','👁️'],
 ['·','○','◌','◇','□','△','☆','◎','✕','✚','◐','◑','⊕','⊗','⊙','▲'],
 ['.',':','i','l','v','c','o','e','a','u','L','E','M','O','D','È']
];
const REG_DEF={actif:true,force:1,lissage:1.2,bloc:12,persistance:.9,trainee:.93,cellule:10};

/* ---------- GLSL ---------- */
const FONTE_TETE=`
uniform float uFonte,uSol,uHaut,uAltT;uniform vec3 uCentre;
vec3 altFond(vec3 w){
 if(uFonte<=0.0001)return w;
 float H=max(uHaut,.001);
 float h=clamp((w.y-uSol)/H,0.,1.);
 float bande=.5+.5*sin(w.x*41./H+sin(w.z*29./H)*2.+uAltT*.7);
 float goutte=pow(bande,5.);
 float hy=h*(1.-uFonte*(.55+.4*goutte));
 w.y=uSol+hy*H;
 float e=(1.-hy);
 w.xz+=(w.xz-uCentre.xz)*uFonte*e*e*.45;
 w.xz+=vec2(sin(w.y*23./H+uAltT),cos(w.y*19./H+uAltT*.8))*.015*H*uFonte*h;
 return w;
}
`;
const FONTE_PROJ=`
vec4 altP=vec4(transformed,1.);
#ifdef USE_INSTANCING
altP=instanceMatrix*altP;
#endif
vec4 altW=modelMatrix*altP;
altW.xyz=altFond(altW.xyz);
vec4 mvPosition=viewMatrix*altW;
gl_Position=projectionMatrix*mvPosition;
`;
const QUAD_V=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const HASH=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;
const MOSH_F=`
uniform sampler2D tS,tM,tP;uniform vec2 uRes;uniform float uT,uBloc,uPers,uTrain,uInit;varying vec2 vUv;
${HASH}
void main(){
 vec3 cur=texture2D(tS,vUv).rgb;
 float m=texture2D(tM,vUv).r;
 if(uInit>.5){gl_FragColor=vec4(cur,m);return;}
 vec2 b=floor(vUv*uRes/uBloc);
 float tk=floor(uT*6.);
 float r1=h(b+tk*.37),r2=h(b.yx+tk*.61+3.1),r3=h(b+floor(uT*2.)*1.7);
 float k=max(m,texture2D(tP,vUv).a);
 vec2 off=(vec2(r1-.5,r2-.5)*uBloc*.7*k+vec2(0.,1.2*k))/uRes;
 vec4 p=texture2D(tP,vUv+off);
 float garde=clamp(k*uPers*(r3>.3?1.:.4),0.,.98);
 gl_FragColor=vec4(mix(cur,p.rgb,garde),max(m,p.a*uTrain));
}`;
const FINAL_F=`
uniform sampler2D tC,tM,tG;uniform vec2 uRes;uniform float uCell,uT;varying vec2 vUv;
${HASH}
void main(){
 vec3 col=texture2D(tC,vUv).rgb;
 vec2 fc=vUv*uRes;
 vec2 cell=floor(fc/uCell);
 vec2 cuv=(cell+.5)*uCell/uRes;
 vec4 mk=texture2D(tM,cuv);
 if(mk.g>.001&&h(cell*1.31+7.)<mk.g){
  vec3 cc=texture2D(tC,cuv).rgb;
  float lum=dot(cc,vec3(.2126,.7152,.0722));
  float idx=floor(clamp(sqrt(lum*3.),0.,.999)*16.);
  if(h(cell+floor(uT*5.))<.06)idx=floor(h(cell+fract(uT))*16.);
  float row=floor(mk.b*3.+.5);
  vec2 g=fract(fc/uCell);
  vec4 gl=texture2D(tG,vec2((idx+.1+g.x*.8)/16.,(3.-row+.1+g.y*.8)/4.));
  vec3 enc=row==1.?gl.rgb*(.35+lum*4.):cc*1.8+vec3(.015);
  col=mix(cc*.12,enc,gl.a);
 }
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const MASQUE_F=`
uniform vec3 uMask;uniform sampler2D uMap;uniform float uAT;varying vec2 vUv;
void main(){
 #ifdef USE_AT
 if(texture2D(uMap,vUv).a<uAT)discard;
 #endif
 gl_FragColor=vec4(uMask,1.);
}`;
const MASQUE_V=FONTE_TETE+`varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${FONTE_PROJ}}`;
const SPRITE_V=`uniform vec2 center;varying vec2 vUv;void main(){vUv=uv;
 vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
 vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
 mv.xy+=(position.xy-(center-vec2(.5)))*s;gl_Position=projectionMatrix*mv;}`;

export function creeAlterations(THREE,R,scene,cam,DATA){
 DATA=DATA||{ALT_SOURCES:{},ALT_OBJETS:{},ALT_REGLAGES:{}};
 const SRC=DATA.ALT_SOURCES||{};
 const clone=o=>JSON.parse(JSON.stringify(o));
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');

 /* ---------- état éditable (fichier de données + modifications de la régie) ---------- */
 function etatFichier(){
  const d={reglages:Object.assign({},REG_DEF,clone(DATA.ALT_REGLAGES||{})),objets:clone(DATA.ALT_OBJETS||{}),sources:{},simu:false};
  for(const k in SRC)d.sources[k]=SRC[k].val??SRC[k].min??0;
  return d;}
 function normalise(d){for(const id in d.objets){const o=d.objets[id];VARS.forEach(v=>{if(typeof o[v]!=='number')o[v]=0;});if(!JEUX[o.jeu])o.jeu='maths';o.liens=o.liens||[];}return d;}
 function charge(){const d=etatFichier();let l=null;try{l=JSON.parse(localStorage.getItem(CLE));}catch(e){}
  if(l){Object.assign(d.reglages,l.reglages||{});for(const id in (l.objets||{}))d.objets[id]=l.objets[id];for(const k in (l.sources||{}))if(k in d.sources)d.sources[k]=l.sources[k];d.simu=!!l.simu;}
  return normalise(d);}
 let E=charge(),tSauve;
 const sauve=()=>{clearTimeout(tSauve);tSauve=setTimeout(()=>{try{localStorage.setItem(CLE,JSON.stringify(E));}catch(e){}},250);};

 /* ---------- formules ---------- */
 const FN=new Map();
 function compile(f){if(FN.has(f))return FN.get(f);let fn=null;
  try{if(/[;{}=`\[\]]|=>/.test(f.replace(/[<>!]=/g,'')))throw 0;
   fn=new Function('x','t','with(Math){return +('+String(f).replace(/\^/g,'**')+');}');const y=fn(1,0);if(typeof y!=='number')fn=null;}catch(e){fn=null;}
  FN.set(f,fn);return fn;}

 /* ---------- valeurs ---------- */
 const cible={},cur={};let temps=0,lecteurs={},tLit=0;
 const extra={}; // ajouts du jeu en direct (ALT.pousse), en plus de la base et des liens
 function calcule(){const G=E.reglages,k=G.actif?G.force:0;
  for(const id in E.objets){const o=E.objets[id],c=cible[id]||(cible[id]={});
   VARS.forEach(v=>c[v]=o[v]);
   const ex=extra[id];if(ex)VARS.forEach(v=>c[v]+=ex[v]||0);
   for(const l of o.liens){const fn=compile(l.f);if(!fn||!(l.v in c))continue;let y;try{y=fn(+E.sources[l.src]||0,temps);}catch(e){y=NaN;}if(isFinite(y))c[l.v]+=y;}
   VARS.forEach(v=>c[v]=Math.min(1,Math.max(0,Math.min(1,Math.max(0,c[v]))*k)));}}
 function lisse(dt){const L=E.reglages.lissage,a=L>0?1-Math.exp(-dt/L):1;
  for(const id in cible){const c=cible[id],u=cur[id]||(cur[id]={datamosh:0,fonte:0,symboles:0});VARS.forEach(v=>{u[v]+=(c[v]-u[v])*a;if(Math.abs(c[v]-u[v])<.0005)u[v]=c[v];});}}

 /* ---------- objets de la scène ---------- */
 const uT={value:0},U={};
 function uni(id){return U[id]||(U[id]={uFonte:{value:0},uSol:{value:0},uHaut:{value:1},uCentre:{value:new THREE.Vector3()},uAltT:uT,uMask:{value:new THREE.Vector3()},box:new THREE.Box3(),tBox:-1});}
 function idDe(o){for(let p=o;p&&p!==scene;p=p.parent){const u=p.userData;const id=u.alt||u.obj;if(id)return id in E.objets?id:null;}return null;}
 function patch(o,id){const arr=Array.isArray(o.material),L=arr?o.material:[o.material];let chg=false;
  const N=L.map(m=>{if(!m||m.userData.altId===id)return m;if(m.userData.altId){m=m.clone();m.userData={};chg=true;}
   const u=uni(id);m.userData.altId=id;
   m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uFonte:u.uFonte,uSol:u.uSol,uHaut:u.uHaut,uCentre:u.uCentre,uAltT:uT});
    sh.vertexShader=FONTE_TETE+sh.vertexShader.replace('#include <project_vertex>',FONTE_PROJ);};
   m.customProgramCacheKey=()=>'alteration-fonte-1';m.needsUpdate=true;return m;});
  if(chg)o.material=arr?N:N[0];}
 const masques=new Map(),noir=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide,fog:false,toneMapped:false});
 function masque(o,id){const m0=Array.isArray(o.material)?o.material[0]:o.material,u=uni(id);
  const spr=!!o.isSprite,at=m0&&m0.map&&(m0.alphaTest>0||spr)?m0.map:null,cle=(spr?'s':'m')+id+(at?at.uuid:'');
  let m=masques.get(cle);if(m)return m;
  m=new THREE.ShaderMaterial({uniforms:{uFonte:u.uFonte,uSol:u.uSol,uHaut:u.uHaut,uCentre:u.uCentre,uAltT:uT,uMask:u.uMask,uMap:{value:at},uAT:{value:at?Math.max(m0.alphaTest||0,.04):0},center:{value:spr?o.center:null}},
   vertexShader:spr?SPRITE_V:MASQUE_V,fragmentShader:MASQUE_F,side:THREE.DoubleSide,defines:at?{USE_AT:''}:{}});
  masques.set(cle,m);return m;}

 /* ---------- passes plein écran ---------- */
 const opt={type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter};
 const rtS=new THREE.WebGLRenderTarget(1,1,opt),rtM=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 const pp=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false}));
 const taillePx=new THREE.Vector2();
 const atlas=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
  GLYPHES.forEach((L,r)=>{x.font=(r===3?'50px VT323,':'44px ')+'"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",Inter,sans-serif';L.forEach((g,i)=>x.fillText(g,i*64+32,r*64+34));});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;return t;})();
 const mosh=new THREE.ShaderMaterial({uniforms:{tS:{value:rtS.texture},tM:{value:rtM.texture},tP:{value:null},uRes:{value:taillePx},uT:uT,uBloc:{value:12},uPers:{value:.9},uTrain:{value:.93},uInit:{value:1}},vertexShader:QUAD_V,fragmentShader:MOSH_F,depthTest:false,depthWrite:false,toneMapped:false});
 const fin=new THREE.ShaderMaterial({uniforms:{tC:{value:null},tM:{value:rtM.texture},tG:{value:atlas},uRes:{value:taillePx},uCell:{value:10},uT:uT},vertexShader:QUAD_V,fragmentShader:FINAL_F,depthTest:false,depthWrite:false});
 const qScene=new THREE.Scene(),qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mosh);quad.frustumCulled=false;qScene.add(quad);
 let pi=0,postAvant=false,traine=0;
 const liste=[],echelles=[],noirC=new THREE.Color(0),cc=new THREE.Color();

 function rendu(dt){
  temps+=dt;uT.value=temps;
  tLit-=dt;if(tLit<=0){tLit=.2;if(!E.simu)for(const k in lecteurs){try{const v=+lecteurs[k]();if(isFinite(v))E.sources[k]=v;}catch(e){}}}
  calcule();lisse(dt);
  let post=false;
  liste.length=0;scene.traverseVisible(o=>{if(!(o.isMesh||o.isSprite))return;liste.push(o,idDe(o));});
  for(const id in cur){const c=cur[id],u=uni(id);u.uFonte.value=c.fonte;u.uMask.value.set(c.datamosh,c.symboles,JEU_I[E.objets[id].jeu]/3);if(c.datamosh>.002||c.symboles>.002)post=true;if(c.fonte>.001&&temps-u.tBox>.3){u.tBox=temps;u.box.makeEmpty();u._b=true;}}
  // fonte : boîte englobante de chaque objet, puis patch des matériaux
  for(let i=0;i<liste.length;i+=2){const o=liste[i],id=liste[i+1];if(!id)continue;const c=cur[id];if(!c||c.fonte<=.001)continue;const u=U[id];
   if(u._b)u.box.expandByObject(o,false);
   if(o.isSprite){echelles.push(o,o.scale.x,o.scale.y);o.scale.y*=1-.7*c.fonte;o.scale.x*=1+.35*c.fonte;}else patch(o,id);}
  for(const id in U){const u=U[id];if(u._b){u._b=false;if(!u.box.isEmpty()){u.uSol.value=u.box.min.y;u.uHaut.value=Math.max(.01,u.box.max.y-u.box.min.y);u.box.getCenter(u.uCentre.value);}}}
  if(post)traine=2;else traine=Math.max(0,traine-dt);
  if(!post&&traine<=0){postAvant=false;R.setRenderTarget(null);R.render(scene,cam);rendEchelles();return;}
  // tailles
  R.getDrawingBufferSize(taillePx);const w=Math.max(1,taillePx.x|0),h=Math.max(1,taillePx.y|0);
  if(rtS.width!==w||rtS.height!==h){[rtS,rtM,...pp].forEach(t=>t.setSize(w,h));postAvant=false;}
  // 1. scène
  R.setRenderTarget(rtS);R.render(scene,cam);
  // 2. masque
  const bg=scene.background,fg=scene.fog,ov=[];R.getClearColor(cc);const ca=R.getClearAlpha();
  scene.background=noirC;scene.fog=null;
  for(let i=0;i<liste.length;i+=2){const o=liste[i],id=liste[i+1];ov.push(o,o.material);o.material=id?masque(o,id):noir;if(!id&&o.isSprite)o.visible=false;}
  R.setRenderTarget(rtM);R.setClearColor(0,0);R.clear();R.render(scene,cam);
  for(let i=0;i<ov.length;i+=2){ov[i].material=ov[i+1];ov[i].visible=true;}
  scene.background=bg;scene.fog=fg;R.setClearColor(cc,ca);
  // 3. datamosh (image précédente en mémoire)
  const G=E.reglages;mosh.uniforms.tP.value=pp[pi].texture;mosh.uniforms.uInit.value=postAvant?0:1;
  mosh.uniforms.uBloc.value=G.bloc;mosh.uniforms.uPers.value=G.persistance;mosh.uniforms.uTrain.value=G.trainee;
  quad.material=mosh;R.setRenderTarget(pp[1-pi]);R.render(qScene,qCam);pi=1-pi;postAvant=true;
  // 4. symboles et sortie à l'écran
  fin.uniforms.tC.value=pp[pi].texture;fin.uniforms.uCell.value=G.cellule*Math.max(.5,R.getPixelRatio());
  quad.material=fin;R.setRenderTarget(null);R.render(qScene,qCam);
  rendEchelles();}
 function rendEchelles(){for(let i=0;i<echelles.length;i+=3){echelles[i].scale.x=echelles[i+1];echelles[i].scale.y=echelles[i+2];}echelles.length=0;}

 /* ---------- régie ---------- */
 const ouverts=new Set();
 const r2=v=>(Math.round(v*100)/100).toFixed(2);
 function curseur(a,lab,min,max,step,v,dis){return `<label class="row"><span>${lab}<b data-av="${a}">${+(+v).toFixed(3)}</b></span><input type="range" data-a="${a}" min="${min}" max="${max}" step="${step}" value="${v}" ${dis?'disabled':''}></label>`;}
 function case_(a,lab,v){return `<label class="row c"><span>${lab}</span><input type="checkbox" data-a="${a}" ${v?'checked':''}></label>`;}
 function choix(a,opts,v){return `<select data-a="${a}">${Object.entries(opts).map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n}</option>`).join('')}</select>`;}
 function compteur(id){const c=cur[id]||{datamosh:0,fonte:0,symboles:0};return `D ${r2(c.datamosh)} · F ${r2(c.fonte)} · S ${r2(c.symboles)}`;}
 function regieHTML(){const G=E.reglages,nomsS=Object.fromEntries(Object.entries(SRC).map(([k,s])=>[k,s.nom||k]));
  let h=`<p class="note">Chaque objet a 3 valeurs de 0 à 1 (D = datamosh, F = fonte, S = symboles). Valeur finale = base + liens : un lien passe une source du jeu (x) dans une formule. Le compteur à côté du nom montre la valeur en direct.</p>`;
  h+=case_('g.actif','Altérations actives',G.actif)+curseur('g.force','Intensité générale',0,1,.01,G.force)+curseur('g.lissage','Lissage des changements (s)',0,4,.05,G.lissage);
  h+=`<h3>Rendu</h3>`+curseur('g.bloc','Taille des blocs du datamosh (px)',2,48,1,G.bloc)+curseur('g.persistance','Persistance du datamosh',0,1,.01,G.persistance)+curseur('g.trainee','Traînée hors de l’objet',0,.99,.01,G.trainee)+curseur('g.cellule','Taille des symboles (px)',4,32,1,G.cellule);
  h+=`<h3>Sources (données du jeu)</h3>`+case_('simu','Simuler les sources (le jeu ne les met plus à jour)',E.simu);
  for(const k in SRC){const s=SRC[k];h+=curseur('s.'+k,(s.nom||k)+(s.auto?' · auto':''),s.min??0,s.max??1,((s.max??1)-(s.min??0))>2?.1:.01,E.sources[k]??0,s.auto&&!E.simu);}
  h+=`<h3>Objets</h3>`;
  for(const id in E.objets){const o=E.objets[id];
   h+=`<details class="alt-o" data-ao="${id}" ${ouverts.has(id)?'open':''}><summary>${esc(o.nom||id)}<small class="altm" data-altm="${id}">${compteur(id)}</small></summary>`;
   h+=VARS.map(v=>curseur(`o.${id}.${v}`,'Base · '+NOMV[v],0,1,.01,o[v])).join('');
   h+=`<label class="row c"><span>Jeu de symboles</span>${choix(`o.${id}.jeu`,JEUX,o.jeu)}</label>`;
   h+=`<div class="alt-liens">${o.liens.map((l,i)=>`<div class="alt-lien">${choix(`l.${id}.${i}.v`,NOMV,l.v)}${choix(`l.${id}.${i}.src`,nomsS,l.src)}<input data-a="l.${id}.${i}.f" value="${esc(l.f)}" class="${compile(l.f)?'':'err'}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Formule"><button data-adel="${id}.${i}" aria-label="Supprimer le lien">×</button></div>`).join('')}</div>`;
   h+=`<div class="presets"><button data-aadd="${id}">+ Lien</button></div></details>`;}
  h+=`<h3>Fichier</h3><div class="presets"><button data-acmd="copier">Copier data/alterations.js</button><button data-acmd="zero">Toutes les bases à 0</button><button data-acmd="fichier">Revenir au fichier</button></div><textarea id="altTxt" hidden spellcheck="false"></textarea><p class="note" id="altMsg">Les réglages sont gardés dans ce navigateur. Copie le fichier et remplace data/alterations.js pour les garder dans le jeu.</p>`;
  return h;}
 function texteFichier(){const S=clone(SRC);for(const k in S)if(!S[k].auto)S[k].val=E.sources[k];
  const lignes=(o)=>'{\n'+Object.entries(o).map(([k,v])=>' '+k+':'+JSON.stringify(v)).join(',\n')+'\n}';
  return `/* Altérations du mode jour : datamosh, fonte, symboles, objet par objet.\n   Fichier généré par la régie (onglet « Altérations »). Voir le haut de l'ancien fichier pour le mode d'emploi. */\nconst ALT_SOURCES=${lignes(S)};\nconst ALT_OBJETS=${lignes(E.objets)};\nconst ALT_REGLAGES=${JSON.stringify(E.reglages)};\nwindow.ALT_DATA={ALT_SOURCES,ALT_OBJETS,ALT_REGLAGES};\n`;}
 function brancheRegie(el,rerend){
  const maj=e=>{const t=e.target,a=t.dataset.a;if(!a)return;const P=a.split('.'),v=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;
   if(P[0]==='g')E.reglages[P[1]]=v;
   else if(P[0]==='simu'){E.simu=v;sauve();rerend();return;}
   else if(P[0]==='s')E.sources[P[1]]=v;
   else if(P[0]==='o')E.objets[P[1]][P[2]]=v;
   else if(P[0]==='l'){const l=E.objets[P[1]].liens[+P[2]];l[P[3]]=v;if(P[3]==='f')t.classList.toggle('err',!compile(v));}
   const b=el.querySelector(`[data-av="${a}"]`);if(b)b.textContent=+(+v).toFixed(3);sauve();};
  el.addEventListener('input',maj);el.addEventListener('change',e=>{if(e.target.tagName==='SELECT')maj(e);});
  el.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.ao){d.open?ouverts.add(d.dataset.ao):ouverts.delete(d.dataset.ao);}},true);
  el.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
   if(t.dataset.aadd){E.objets[t.dataset.aadd].liens.push({v:'datamosh',src:Object.keys(SRC)[0]||'',f:'x'});ouverts.add(t.dataset.aadd);sauve();rerend();}
   else if(t.dataset.adel){const [id,i]=t.dataset.adel.split('.');E.objets[id].liens.splice(+i,1);sauve();rerend();}
   else if(t.dataset.acmd==='zero'){for(const id in E.objets)VARS.forEach(v=>E.objets[id][v]=0);sauve();rerend();}
   else if(t.dataset.acmd==='fichier'){E=normalise(etatFichier());try{localStorage.removeItem(CLE);}catch(x){}rerend();}
   else if(t.dataset.acmd==='copier'){const txt=texteFichier(),a=el.querySelector('#altTxt'),m=el.querySelector('#altMsg');a.value=txt;
    navigator.clipboard.writeText(txt).then(()=>{m.textContent='Copié : colle-le à la place de data/alterations.js.';},()=>{a.hidden=false;a.select();m.textContent='Sélectionné : copie-le avec ton clavier.';});}});
  setInterval(()=>{el.querySelectorAll('[data-altm]').forEach(e=>e.textContent=compteur(e.dataset.altm));
   if(!E.simu)for(const k in SRC){if(!SRC[k].auto)continue;const b=el.querySelector(`[data-av="s.${k}"]`),r=el.querySelector(`[data-a="s.${k}"]`);if(b){b.textContent=+(+E.sources[k]).toFixed(2);r.value=E.sources[k];}}},250);}

 return {
  rendu,regieHTML,brancheRegie,
  lecteurs(o){lecteurs=o;},
  source(k,v){E.sources[k]=v;sauve();},           // ex. ALT.source('mensonges', 3) quand le joueur publie un mensonge
  valeur(id,v){return cur[id]?cur[id][v]:0;},
  pousse(id,v,val){(extra[id]||(extra[id]={}))[v]=val;}   // ex. ALT.pousse('grim','datamosh',.3) : s'ajoute tant qu'on ne le remet pas à 0
 };
}
