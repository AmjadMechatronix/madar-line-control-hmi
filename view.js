'use strict';
const T=THREE,$=i=>document.getElementById(i),Y0=900,HL=158;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,20,90000),gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
scene.background=new T.Color(0xe3e8eb);$('view').append(gl.domElement);gl.setPixelRatio(Math.min(1.5,devicePixelRatio));
scene.add(new T.HemisphereLight(0xffffff,0x8d9aa5,1.5));for(const[x,y,z,p]of[[3,6,5,1.9],[-4,3,-3,.8]]){const l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l)}
{const g=new T.Mesh(new T.PlaneGeometry(40000,16000),new T.MeshLambertMaterial({color:0xaeb7bb}));g.rotation.x=-Math.PI/2;g.position.set(11000,-12,0);scene.add(g);}
const mat=(c,o=1,x={})=>new T.MeshPhongMaterial(Object.assign({color:c,opacity:o,transparent:o<1,depthWrite:o===1,side:T.DoubleSide,forceSinglePass:true,shininess:30,flatShading:true},x));
const add=(p,g,c,x=0,y=0,z=0,o=1)=>{const m=new T.Mesh(g,c.isMaterial?c:mat(c,o));m.position.set(x,y,z);p.add(m);return m};
const box=(p,x,y,z,a,b,c,col,o)=>add(p,new T.BoxGeometry(a,b,c),col,x,y,z,o),cyl=(p,x,y,z,r,h,col,o,n=32)=>add(p,new T.CylinderGeometry(r,r,h,n),col,x,y,z,o);
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const inst=(p,g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);p.add(o);return o};
const SKEL=[];
// ---------- filler and CV7320 conveyors: meshes exported from SolidWorks
const geoF={};function gF(k){if(geoF[k])return geoF[k];const v=new Float32Array(b64(FIL.raw[k]).buffer);for(let i=0;i<v.length;i++)v[i]*=1000;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));return geoF[k]=g}
const heads=[],hoses=[],hoseV={};
{const isFil=(k,x)=>/^(E-|PUMP|FRAME-SUPPORT|LIFT-)|U400|^R6_|^R5_Outlet/.test(k)||/^SS304/.test(k)&&Math.abs(x)<950,by={};
 for(const[k,t]of FIL.rows){const[a,b,c,d,e,f,g,j,l,x,y,z]=t,m=new T.Matrix4().set(a,d,g,x*1000-3595,b,e,j,y*1000-97.743,c,f,l,z*1000-50,0,0,0,1);
  if(/LIFT-HEAD/.test(k)){const o=add(scene,gF(k),0xaebfca);o.applyMatrix4(m);o.position.x+=FX;o.position.y+=Y0;heads.push([o,o.position.y]);continue}
  if(/E-HOSE/.test(k)){const g=gF(k).clone();const o=add(scene,g,0x3f9fb8);o.applyMatrix4(m);o.userData.dx=o.position.x;o.position.x+=FX;o.position.y+=Y0;hoseV.a=gF(k).attributes.position.array;hoses.push(o);continue}
  (by[(isFil(k,m.elements[12])?'F|':'C|')+k]??=[]).push(m)}
 const flip=new T.Matrix4().makeRotationY(Math.PI);
 for(const q in by){const fil=q[0]==='F',k=q.slice(2),ms=[];for(const m of by[q]){if(fil)ms.push(new T.Matrix4().makeTranslation(FX,Y0,0).multiply(m));else for(const s of[0,C0])ms.push(new T.Matrix4().makeTranslation(s+3725,Y0,0).multiply(flip).multiply(m))}
  const see=/GUARD|DOOR/.test(k),o=inst(scene,gF(k),mat(see?0x8fc4dc:/PUMP/.test(k)?0x2a7fa6:/SS304|FRAME/.test(k)?0x7d909d:/Side|Middle|Opposite/.test(k)?0x4f7f9e:/^_|Flange/.test(k)?0x31577a:0xa9b7c0,see?.12:1),ms.length);ms.forEach((m,i)=>o.setMatrixAt(i,m));if(see)SKEL.push(o)}}
// clamp M1, exit gate M2, guides and P1..P7 sensors (R5 concept)
const mech=new T.Group();mech.position.set(FX,Y0,0);scene.add(mech);const slides=[],pins=[],eyes=[];
for(const b of layout(65)){if(b.group==='MANUAL')continue;let g=b.kind==='box'?new T.BoxGeometry(b.a,b.b,b.c):new T.CylinderGeometry(b.a/2,b.a/2,b.kind==='y'?b.b:b.c,24);const o=add(mech,g,b.col,b.x,b.y,b.z,b.group==='GUIDES'?.55:1);if(b.kind==='z')o.rotation.x=Math.PI/2;o.userData=b;if(/SLIDE/.test(b.group))slides.push(o);if(/CRANK/.test(b.group))pins.push(o);if(/^P[1-7]$/.test(b.id))eyes.push(o)}
// ---------- capping machine R15, raised 158 mm for the 260 mm bottle
const capG=new T.Group();capG.matrixAutoUpdate=false;capG.matrix.set(1,0,0,CAPX,0,0,1,Y0-340,0,-1,0,-440,0,0,0,1);scene.add(capG);
const CG={};{const R=window.R15,by=b64(R.bin),u=new Uint16Array(by.buffer),gc={};
 const geo=i=>{if(gc[i])return gc[i];const m=R.meshes[i],v=new Float32Array(m[1]*3);for(let k=0;k<m[1]*3;k++){const a=k%3;v[k]=m[2+a]+u[m[0]*3+k]/65535*(m[5+a]-m[2+a])}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));return gc[i]=g};
 const COL={frame:0x99abb8,track:0x8594a5,conv:0x4f7f9e,turret:0xe09a38,g2:0x3b9a9f,g3:0x3b9a9f,g4:0x8b6bb0,disc:0x5a9e62,comp:0x8b6bb0,input:0x8b6bb0,liftA:0xf0c64c,liftB:0xf0c64c,headA_up:0xc9603c,headB_up:0xc9603c,headA:0xd95132,headB:0xd95132,cross:0x4f7f9e,chute:0xccdbea,sorter:0xb8cbdb},KIND={g:0xcbab57,s:0x474c54,m:0x29568c,b:0xb8bdc4};
 const ALL=/^(head|lift[AB]|track|chute|sorter)/,PART=/^(turret|g2|g3|disc)$/,pack={};
 for(const q of R.inst){const g=R.groups[q[0]];if(/^(chain|lift|bottle|cap|guide)$/.test(g))continue;const t=q.slice(3),m=R.meshes[q[1]],cz=t[2]*(m[2]+m[5])/2+t[5]*(m[3]+m[6])/2+t[8]*(m[4]+m[7])/2+t[11],hi=ALL.test(g)||PART.test(g)&&cz>50,key=g+(hi?'^':'')+'|'+q[1]+'|'+q[2];(pack[key]??={g:g+(hi?'^':''),n:g,i:q[1],k:q[2],m:[]}).m.push(new T.Matrix4().set(t[0],t[3],t[6],t[9],t[1],t[4],t[7],t[10],t[2],t[5],t[8],t[11],0,0,0,1))}
 for(const q of Object.values(pack)){let G=CG[q.g];if(!G){G=CG[q.g]=new T.Group();G.matrixAutoUpdate=false;capG.add(G)}const sk=q.n==='frame',see=/chute|sorter/.test(q.n);
  const o=inst(G,geo(q.i),mat(!sk&&KIND[q.k]&&!/conv|chute|sorter/.test(q.n)?KIND[q.k]:COL[q.n]||0xa0acb6,sk?.1:see?.35:1),q.m.length);q.m.forEach((m,i)=>o.setMatrixAt(i,m));if(sk)SKEL.push(o)}
 // Plain columns stand in for the telescopic shafts opened by the 158 mm rise.
 for(const[x,y,r]of[[0,0,62],[-381.05,-220,17],[381.05,-220,17],[0,-330,14]]){const c=cyl(capG,x,y,330,r,560,0xb7c0c8);c.rotation.x=Math.PI/2}}
const about=(x,y,deg,dz=0)=>new T.Matrix4().makeTranslation(x,y,dz).multiply(new T.Matrix4().makeRotationZ(deg*RAD)).multiply(new T.Matrix4().makeTranslation(-x,-y,0));
const ease=(p,a,b,u,v)=>u+(v-u)*smooth((p-a)/(b-a));
function jaw(p){if(p<60)return ease(p,20,60,465,451.6);if(p<80)return ease(p,60,80,451.6,447.6);if(p<158)return ease(p,85,158,447.6,439.6);if(p<200)return ease(p,170,200,439.6,465);if(p<300)return ease(p,285,300,465,448.1);return ease(p,315,345,448.1,465)}
const ENTRY=[110*Math.cos(-30*RAD),-330+110*Math.sin(-30*RAD)],HOME=[ENTRY[0]-10,ENTRY[1]-10*Math.sqrt(3)];
const chuteAt=d=>d<80?[d,454]:[80+(d-80)*Math.SQRT1_2,454+(d-80)*Math.SQRT1_2];
const setG=(n,m)=>{if(CG[n])CG[n].matrix.copy(m);const h=CG[n+'^'];if(h)h.matrix.copy(new T.Matrix4().makeTranslation(0,0,HL).multiply(m))};
function capPose(r){setG('turret',about(0,0,-r));setG('g2',about(-381.05,-220,r));setG('g3',about(381.05,-220,r));setG('g4',about(0,330,2*r));setG('disc',about(0,-330,2*r));setG('comp',about(183.7,439.3,-2*r*150/21));setG('input',about(101.9,576.8,2*r*50));setG('track',new T.Matrix4());
 [[11.5,219.7],[-11.5,-219.7]].forEach((h,i)=>{const p=mod(123+(i?180:0)+r,360),up=new T.Matrix4().makeTranslation(0,0,jaw(p)-439.6),sp=about(0,0,-r).multiply(about(h[0],h[1],-4*r)),n=i?'headB':'headA';setG(n+'_up',sp);setG(n,up.clone().multiply(sp));setG(i?'liftB':'liftA',up.clone().multiply(about(0,0,-r)))});
 const c=new T.Matrix4().makeRotationZ(60*RAD);setG('chute',new T.Matrix4().makeTranslation(HOME[0],HOME[1],454).multiply(c));setG('sorter',new T.Matrix4().makeTranslation(HOME[0]-510,HOME[1]-1020*Math.sqrt(3)/2,-560).multiply(c))}
// ---------- labelling machine R16: SolidWorks meshes and its recorded 1.2 s pose cycle
const labG=new T.Group();labG.position.set(LBX,0,0);scene.add(labG);const LN=[];let LK=[],LP;
{LK=LBL.keys;LP=new Float64Array(b64(LBL.poses).buffer);let buf=b64(LBL.scene),d=new DataView(buf.buffer),o=0;const num=()=>(o+=4,d.getInt32(o-4,true)),str=()=>{let n=0,b,s=0;do{b=buf[o++];n|=(b&127)<<s;s+=7}while(b>127);o+=n;return new TextDecoder().decode(buf.slice(o-n,o))},mt={};
 const body=(c,sc)=>{const n=num(),a=new Float32Array(buf.buffer.slice(o,o+4*n));o+=4*n;const g=new T.BufferGeometry();for(let i=0;i<a.length;i++)a[i]*=sc;g.setAttribute('position',new T.BufferAttribute(a,3));return new T.Mesh(g,mt[c]??=mat(c))};
 const parts=new Map(),n=num();for(let j=0;j<n;j++){const key=str(),file=str(),m=new Float64Array(buf.buffer.slice(o,o+128));o+=128;if(!parts.has(file)){const g=new T.Group(),q=num();for(let i=0;i<q;i++){str();const c=buf[o++]*65536+buf[o++]*256+buf[o++];g.add(body(c,1000))}parts.set(file,g)}
  if(/R8_N_(?!Seat|Flag)|6000|NipMark|Bottle|Closed|02_Existing|04_Vacuum|Glue_Envelope|05B_Sep|05A_Mag|05D_Stack|Leaf|Adhesive|BeltMark|Wheel/.test(key))continue;const g=parts.get(file).clone();g.matrixAutoUpdate=false;const base=new T.Matrix4().set(m[0],m[3],m[6],1000*m[9],m[1],m[4],m[7],1000*m[10],m[2],m[5],m[8],1000*m[11],0,0,0,1);g.matrix.copy(base);labG.add(g);const i=LK.indexOf(key);if(i>=0)LN.push({key,i,g,base})}
 buf=b64(LBL.press);d=new DataView(buf.buffer);o=0;while(o<buf.length){const nm=new TextDecoder().decode(buf.slice(o,o+32)).split('\0')[0];o+=32;labG.add(body(nm.startsWith('Spring')?0xd94b34:nm.startsWith('Slide')?0xd69a2f:nm.startsWith('Roll')?0x188a7a:nm.startsWith('Frame')?0x3b5f86:0xb4c1ca,1))}}
let labT=0,labF=-1;const dm=new T.Matrix4();
function labPose(L){let best=1e9,x;for(const b of L.b)if(b.S>=OUT){const q=L.x(b),e=Math.abs(q-LBX);if(e<best){best=e;x=q}}if(best<700)labT=mod((x-LBX)/150,1.2);const fr=Math.floor(labT*100+1e-5)%120;if(fr===labF)return;labF=fr;
 for(const{key,i,g,base}of LN){if(!g.visible)continue;const j=4*(fr*LK.length+i),c=LP[j],s=LP[j+1];dm.set(c,0,-s,1000*LP[j+2],0,1,0,0,s,0,c,1000*LP[j+3],0,0,0,1);g.matrix.multiplyMatrices(dm,base);g.matrixWorldNeedsUpdate=true;}}
// R16 pulleys that the 407 idlers replace
labG.updateMatrixWorld(true);{const B=new T.Box3(),c=new T.Vector3();for(const n of LN){B.setFromObject(n.g).getCenter(c);if([[330,-340],[-230,-340],[96,-67],[-48,-67]].some(q=>Math.hypot(c.x-LBX-q[0],c.z-q[1])<12))n.g.visible=false}}
// ---------- latest CAD: label glue/vacuum 407 + magazine 405, cap sorter CP-08, infeed MDR-LINE-100
const uGeo=q=>{const u=new Uint16Array(b64(q[4]).buffer),v=new Float32Array(u.length);for(let i=0;i<u.length;i++){const a=i%3;v[i]=q[2][a]+u[i]/65535*q[3][a]}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));return g};
const cadIn=(p,list,f)=>list.forEach(q=>{const o=f(q);if(o)add(o.p||p,uGeo(q),mat(o.c??q[1],o.o??1))});
const LB7=new T.Group();LB7.position.set(LBX,0,0);scene.add(LB7);const stackG=new T.Group(),pressG=new T.Group();LB7.add(stackG,pressG);
cadIn(LB7,CAD.label,q=>({c:q[1]===0x889eae?0x9fb0bc:q[1]===0xf7dc6f?0xf4f1e4:q[1],p:q[0]==='stack'?stackG:q[0]==='press'?pressG:LB7}));
const disc=new T.Group();disc.position.set(TX,-13,TZ);disc.rotation.y=Math.PI;scene.add(disc);const dSpin=new T.Group();disc.add(dSpin);cadIn(disc,CAD.infeed,q=>({p:q[0]==='spin'?dSpin:disc,c:q[1]===0xccd1d8?0xd4dade:q[1]}));
const soG=new T.Group();{const M=new T.Matrix4().makeBasis(new T.Vector3(-.5,0,.8660254),new T.Vector3(0,1,0),new T.Vector3(-.8660254,0,-.5));M.setPosition(CAPX+HOME[0],0,-HOME[1]-440);soG.applyMatrix4(M);scene.add(soG)}
const chuteG=new T.Group();chuteG.position.y=HL;soG.add(chuteG);
cadIn(soG,CAD.sorter,q=>q[0]==='insert'?null:{p:q[0]==='chute'?chuteG:soG,o:q[0]==='glass'?.22:q[0]==='hopper'?.55:q[1]===0xbfc3cc?.5:1});
box(soG,723.5,1874+HL/2,0,19,232-HL,38,0xf2b233);
const shelf=inst(soG,new T.BoxGeometry(6.8,8,196),mat(0xf2f2e5),64),sCap=inst(soG,new T.CylinderGeometry(16,16,13,16),mat(0xc22a22,1,{flatShading:false}),60),pile=inst(soG,new T.CylinderGeometry(16,16,13,12),mat(0xc22a22,1,{flatShading:false}),420);
{const O=new T.Object3D(),R=(s=>()=>(s=s*16807%2147483647)/2147483647)(11);for(let i=0;i<420;i++){const l=Math.floor(i/70);{const x=755+R()*415,f=330+(x-728)*.7;O.position.set(x,f+(900-f)*(l+R())/6,-212+R()*160)};O.rotation.set(R()*3,R()*3,R()*3);O.updateMatrix();pile.setMatrixAt(i,O.matrix)}}
let shQ=0,shT=0;
function sorterPose(P){const dt=clamp(P.t-shT,0,.2);shT=P.t;if(P.sorter)shQ+=75*dt;const O=new T.Object3D(),L0=1935,A=Math.PI*46,LL=2*(L0+A),n=62,pt=LL/n;let c=0;for(let i=0;i<n;i++){const u=mod(i*pt+shQ,LL);let x,y,a=0;if(u<L0){x=719.5;y=250+u}else if(u<L0+A){a=(u-L0)/46;x=673.5+46*Math.cos(a);y=250+L0+46*Math.sin(a)}else if(u<2*L0+A){x=627.5;y=250+L0-(u-L0-A);a=Math.PI}else{a=Math.PI+(u-2*L0-A)/46;x=673.5+46*Math.cos(a);y=250+46*Math.sin(a)}
  O.position.set(x,y,-130);O.rotation.set(u<L0?-.21:0,0,a);O.updateMatrix();shelf.setMatrixAt(i,O.matrix);
  if(u<1760&&u>120&&P.caps>i&&c<50&&i%3){const z=-60-(i*53%130);O.position.set(722,y+22-(z+130)*.21,z);O.rotation.set(0,0,Math.PI/2);O.updateMatrix();sCap.setMatrixAt(c++,O.matrix)}}
 // caps waiting in the vertical channel follow the chute level read by C1/C2
 const up=clamp(Math.round((P.chute-24)*.7),0,10);for(let k=0;k<up;k++){O.position.set(724,1920+k*33,0);O.rotation.set(0,0,Math.PI/2);O.updateMatrix();sCap.setMatrixAt(c++,O.matrix)}
 sCap.count=c;shelf.instanceMatrix.needsUpdate=sCap.instanceMatrix.needsUpdate=true;pile.count=Math.round(clamp(P.caps/1500,0,1)*420)}
// label sheet motion: equations of MDR-LBL-408 (Motion.cs), belt 442.4 mm/s, bottle 150 mm/s, 1.2 s cycle
const KN={V:442.425,A:.12,VB:150,SP:1262.18,SN:1039.05,LL:229.911,N:16};KN.at=s=>s<KN.V*KN.A/2?Math.sqrt(2*KN.A*s/KN.V):s/KN.V+KN.A/2;KN.lead=t=>t<=0?0:t<KN.A?KN.V*t*t/(2*KN.A):KN.V*(t-KN.A/2);
KN.P=s=>{if(s<=0)return[-381+s,-372,1,0];const q=LPATH,i=Math.min(Math.floor(s/2),q.length-2),f=(s-q[i][0])/2,a=q[i],b=q[i+1],dx=b[1]-a[1],dz=b[2]-a[2],m=Math.hypot(dx,dz)||1;return[a[1]+dx*f,a[2]+dz*f,dx/m,dz/m]};
KN.TC=KN.at(KN.SP);KN.PX=KN.P(KN.SP)[0];KN.TS=KN.TC+KN.LL/(KN.V+KN.VB)+.1;
const sheet=inst(LB7,new T.BoxGeometry(KN.LL/KN.N+.6,60,.4),mat(0x0f8f82),KN.N*8),glueS=inst(LB7,new T.BoxGeometry(3,50,.6),mat(0xe07b00),16),jet=box(LB7,0,980,0,12,44,.8,0xff5a00);
function sheets(L,P){const O=new T.Object3D();let n=0,g=0,fire=null;const w=KN.V+KN.VB;for(const b of L.b){if(b.S<OUT||b.label&&L.x(b)>LBX+120)continue;const tau=KN.TC+(L.x(b)-LBX-KN.PX)/KN.VB;if(tau<=0||tau>KN.TS||n>=KN.N*7||P.labels<=0)continue;const pt=(a,off)=>{const ta=KN.TC+a/w;if(tau>=ta){const be=-w/35*(Math.min(tau,KN.TS)-ta),ph=-Math.PI/2+be,r=33.2-off;return[KN.PX+KN.VB*(tau-KN.TC)+r*Math.cos(ph),r*Math.sin(ph),Math.sin(ph),-Math.cos(ph)]}const q=KN.P(KN.lead(tau)-a);return[q[0]+q[3]*off,q[1]-q[2]*off,q[2],q[3]]};
  const place=(m,i,q)=>{O.position.set(q[0],980,q[1]);O.rotation.set(0,Math.atan2(-q[3],q[2]),0);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
  for(let i=0;i<KN.N;i++)place(sheet,n++,pt((i+.5)*KN.LL/KN.N,0));for(const a of[5,KN.LL-5]){const s=KN.lead(tau)-a;if(s>=KN.SN&&g<16)place(glueS,g++,pt(a,.4));if(Math.abs(s-KN.SN)<4)fire=KN.P(KN.SN)}}
 sheet.count=n;glueS.count=g;sheet.instanceMatrix.needsUpdate=glueS.instanceMatrix.needsUpdate=true;jet.visible=!!fire&&L.bpm>1;if(fire){jet.position.set(fire[0]+fire[3]*.8,980,fire[1]-fire[2]*.8);jet.rotation.y=Math.atan2(-fire[3],fire[2])}
 const k=clamp(P.labels/1000,.01,1);stackG.scale.z=k;stackG.position.z=-372*(1-k);pressG.position.z=(1-k)*100}
// ---------- vision station and reject (dimensions proposed, no CAD yet)
const vis=new T.Group();vis.position.set(CAMX,Y0,0);scene.add(vis);let flash,plate;
{for(const z of[-150,150])box(vis,0,-200,z,60,1240,40,0x55656f);box(vis,0,430,0,320,30,340,0x2f3b43);const hood=box(vis,0,240,0,300,350,330,0x2f3b43,.16);SKEL.push(hood);box(vis,0,190,-125,60,60,90,0x1d262c);const l=cyl(vis,0,190,-70,22,40,0x0f1518);l.rotation.x=Math.PI/2;
 flash=box(vis,0,140,120,240,280,8,new T.MeshBasicMaterial({color:0xf2f7f2}));box(vis,0,560,-150,260,170,40,0x24404f);
 const r=new T.Group();r.position.set(REJX,Y0,0);scene.add(r);const c=cyl(r,0,110,-230,28,190,0xb7c0c8);c.rotation.x=Math.PI/2;box(r,0,-60,-230,70,280,60,0x55656f);plate=new T.Group();r.add(plate);box(plate,0,110,-48,60,90,12,0xd9482f);const q=cyl(plate,0,110,-110,8,120,0xd5dce1);q.rotation.x=Math.PI/2;
 const ch=box(r,0,-55,190,170,6,250,0xc6d0d6);ch.rotation.x=.55;for(const[x,z,a,b]of[[-190,480,6,340],[190,480,6,340],[0,310,380,6],[0,650,380,6]])box(r,x,-470,z,a,560,b,0xc9503a,.45);box(r,0,-750,480,380,8,340,0xb5482f);
 }
const gatePin=box(scene,GATE+D/2+6,Y0+90,0,10,50,56,0xe07a28),gateBase=box(scene,GATE+D/2+6,Y0+90,-150,60,70,110,0x31577a);
// ---------- bottles
const NB=280,prof=[[0,0],[25,0],[32,10],[32.5,20],[32.5,200],[28,214],[14,238],[14,260],[10.5,260]].map(p=>new T.Vector2(...p));
const sm={flatShading:false};
const mB=inst(scene,new T.LatheGeometry(prof,20),mat(0x6fb2d2,.32,sm),NB),mL=inst(scene,new T.CylinderGeometry(30.5,30.5,1,18),mat(0xef9a27,1,sm),NB),mC=inst(scene,new T.CylinderGeometry(16,16,14,18),mat(0xc22a22,1,sm),NB),mS=inst(scene,new T.CylinderGeometry(33,33,60,20,1,true),mat(0x0f7f74,1,sm),NB),mD=inst(scene,new T.SphereGeometry(13,12,8),new T.MeshBasicMaterial(),60),mQ=inst(capG,new T.CylinderGeometry(16,16,14,18),mat(0xc22a22,1,sm),44);
const inner=[];for(const[r,n]of[[498,46],[430,40]])for(let i=0;i<n;i++)inner.push([r,i/n*2*Math.PI]);const mI=inst(scene,mB.geometry,mB.material,inner.length);
const slat=[0,B0,C0].map(()=>inst(scene,new T.BoxGeometry(36.4,4,82.5),mat(0x6b4e3a),191));
const ring=add(scene,new T.TorusGeometry(52,5,8,40),new T.MeshBasicMaterial({color:0xe0461f}));ring.rotation.x=Math.PI/2;ring.visible=false;
const O=new T.Object3D(),put=(m,i,x,y,z,sy=1,rx=0,rz=0,ry=0)=>{O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(1,sy,1);O.updateMatrix();m.setMatrixAt(i,O.matrix)};
function path(s){let f;if(s<0){f=(30+s)*RAD;return[-381.05+RP*Math.cos(f),-220+RP*Math.sin(f)]}if(s<240){f=(210-s)*RAD;return[RP*Math.cos(f),RP*Math.sin(f)]}f=(s-90)*RAD;return[381.05+RP*Math.cos(f),-220+RP*Math.sin(f)]}
function pos(L,b){const S=b.S;if(S<LANE_X-LANE){const f=-25*RAD-(LANE_X-LANE-S)/RIM;return[TX+RIM*Math.sin(f),Y0+2,TZ-RIM*Math.cos(f)]}if(S<LANE_X){const u=(LANE_X-S)/LANE;return[LANE_X-304*u,Y0+2*u,142*u]}if(S>=IN&&S<OUT){const p=path((S-IN)/LD-120);return[CAPX+p[0],Y0,-(p[1]+440)]}return[L.x(b),Y0,0]}
const cY=new T.Color(0xf2b21b),cG=new T.Color(0x1f9d55),cR=new T.Color(0xd62a1e);
for(const n of['chute','sorter','chute^','sorter^'])if(CG[n])CG[n].visible=false;
function bottles(L,P){let n=0,l=0,c=0,s=0,d=0,q=0;const one=(b,x,y,z,rx=0)=>{put(mB,n++,x,y,z,1,rx);if(b.vol>1){const h=b.vol/AREA;if(!rx)put(mL,l++,x,y+8+h/2,z,h)}if(b.cap&&(b.S>=IN+278*LD||!b.cp))rx||put(mC,c++,x,y+256,z);if(b.label&&!rx)put(mS,s++,x,y+80,z,1,0,b.skew?.16:0);if(b.shot>=0&&d<60){mD.setColorAt(d,b.dec==='bad'?cR:b.dec==='good'?cG:cY);put(mD,d++,x,y+305,z)}};
 for(const b of L.b){const p=pos(L,b);one(b,...p);if(b.cp&&b.S<IN+278*LD&&!b.nocap){const k=(b.S-IN)/LD-120;let x,y,z;if(k<-60){const f=(90+2*(k+60))*RAD;x=110*Math.cos(f);y=-330+110*Math.sin(f);z=440.1}else{[x,y]=k<0?[RP*Math.cos((210-k)*RAD),RP*Math.sin((210-k)*RAD)]:path(k);z=jaw(mod(k,360))-8}put(mQ,q++,x,y,z+HL+7,1,Math.PI/2)}}
 // Cap queue moves only when a bottle is on its way to the pocket: no bottle, no cap.
 {const due=L.b.some(b=>!b.cp&&b.S>IN-180*LD&&b.S<=IN),u0=due?1-mod(L.r-117,180)/180:.9;for(let k=0;k<Math.min(24,P.chute)&&q<40;k++){const u=u0,m=(k+clamp((u-.06)/.3,0,1))*34,a=chuteAt(Math.max(0,m-16)),e=chuteAt(m+16),h=(a[0]+e[0])/2,z=(a[1]+e[1])/2,t=Math.atan2(e[1]-a[1],e[0]-a[0]);O.position.set(ENTRY[0]-h*.5,ENTRY[1]-h*.866,z+7+HL);const nx=new T.Vector3(Math.sin(t)*.5,Math.sin(t)*.866,Math.cos(t));O.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),nx);O.scale.set(1,1,1);O.updateMatrix();mQ.setMatrixAt(q++,O.matrix)}}
 for(const b of L.out){const t=L.t-b.kick,u=Math.min(1,t/.3),f=Math.max(0,t-.3),y=Math.max(-470,-900*f*f*2);one(b,b.kx,Y0+y,u*130+Math.min(350,f*520),Math.min(1.5,f*4))}
 const vis=(m,k)=>{m.count=k;m.instanceMatrix.needsUpdate=true};vis(mB,n);vis(mL,l);vis(mC,c);vis(mS,s);vis(mD,d);vis(mQ,q);if(mD.instanceColor)mD.instanceColor.needsUpdate=true;
 inner.forEach(([r,a],i)=>put(mI,i,TX+r*Math.sin(a+L.tableAngle),Y0+2,TZ-r*Math.cos(a+L.tableAngle)));mI.instanceMatrix.needsUpdate=true}
let hoseL=-1;
function draw3(L,P){const f=L.f;bottles(L,P);[[0,L.distA],[B0,L.distB],[C0,L.distC]].forEach(([x,q],i)=>{for(let k=0;k<191;k++)put(slat[i],k,x+22+k*38.1+q%38.1,Y0-2.2,0);slat[i].instanceMatrix.needsUpdate=true});
 dSpin.rotation.y=-L.tableAngle;capPose(L.r);labPose(L);sheets(L,P);sorterPose(P);
 const grip=6*(1-Math.cos(f.g1*Math.PI)),out=34*(1-Math.cos(f.g2*Math.PI));for(const o of slides){const b=o.userData;o.position.z=b.z-(b.group[1]==='1'?12-grip:out)}
 for(const o of pins){const b=o.userData,a1=b.group[1]==='1',a=(a1?1-f.g1:f.g2)*Math.PI,r=b.z+222;o.position.x=b.x+Math.sin(a)*r;o.position.z=-222+r*Math.cos(a);o.rotation.y=a}
 eyes.forEach((o,i)=>o.material.color.setHex(L.b.some(b=>Math.abs(b.S-(FX+(i-3)*D))<28)?0x18b37c:0xd96a4a));
 for(const[o,y]of heads)o.position.y=y-f.lift;
 if(Math.abs(f.lift-hoseL)>.5){hoseL=f.lift;const v=hoseV.a;for(const o of hoses){const a=o.geometry.attributes.position;for(let i=2;i<v.length;i+=3){a.array[i-2]=v[i-2]-o.userData.dx*.5*clamp((v[i-1]+200)/140,0,1);a.array[i]=v[i]-f.lift*(.5+.5*clamp((v[i]-330)/(v[i-1]<-130?290:270),0,1)*(v[i-1]<-130?-1:1))}a.needsUpdate=true}}
 flash.material.color.setHex(L.b.some(b=>b.shot>=0&&L.t-b.shot<.12)?0xfff3a0:0xd9e4e4);
 const k=L.t-L.push;plate.position.z=k<.3?130*k/.3:k<.7?130*(1-(k-.3)/.4):0;gatePin.position.z=L.t-L.release<.2?-60:0}
