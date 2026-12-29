const VIEWS={all:[11300,900,0,24500,0,.3],in:[1100,950,350,4400,.6,.45],fill:[FX,1150,0,3300,.12,.2],buf:[5750,950,0,3900,.25,.4],cap:[CAPX+150,1120,-150,3700,.85,.3],sort:[CAPX-330,1180,600,3500,.42,.16],lab:[LBX+150,1000,-400,3900,.55,.5],cam:[(CAMX+REJX)/2,950,60,2600,.35,.3],rej:[REJX,900,120,2300,-.45,.42],cab:[6400,1120,-1700,4000,0,.03],hmi:[HX,1330,700,3300,.55,.12],end:[23000,850,300,4300,.5,.32]};
const VN={all:'الخط كامل',in:'التغذية',fill:'التعبئة',cap:'التغطية',sort:'فرّاز الأغطية',lab:'الليبل',rej:'الفحص والرفض',cab:'الطبلون',hmi:'مكان التحكم',end:'التعبئة بالكراتين'};
let v=[...VIEWS.all],goal=null,rate=1,play=true,L,P;
function size(){const e=$('view'),w=e.clientWidth,h=e.clientHeight;if(!w||!h)return;gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
function fit(){const h=E('#hmi'),d=E('#slot'),k=Math.min(d.clientWidth/1280,d.clientHeight/800);h.style.transform=`scale(${k})`;h.style.marginInlineStart=(d.clientWidth-1280*k)/2+'px'}
const el=gl.domElement,pt=new Map();
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);goal=null};el.onpointerup=el.onpointercancel=e=>pt.delete(e.pointerId);el.oncontextmenu=e=>e.preventDefault();
el.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];if(pt.size===2){const q=[...pt].find(a=>a[0]!==e.pointerId)[1],a=Math.hypot(p[0]-q[0],p[1]-q[1]),b=Math.hypot(e.clientX-q[0],e.clientY-q[1]);if(b)v[3]=clamp(v[3]*a/b,300,45000)}
 if(e.buttons===2||e.shiftKey||pt.size===2){const k=v[3]*.57/el.clientHeight/(pt.size||1);v[0]-=x*k*Math.cos(v[4]);v[2]+=x*k*Math.sin(v[4]);v[1]=clamp(v[1]+y*k,0,3000)}else{v[4]-=x*.006;v[5]=clamp(v[5]+y*.005,-.05,1.55)}pt.set(e.pointerId,[e.clientX,e.clientY])};
el.addEventListener('wheel',e=>{e.preventDefault();goal=null;v[3]=clamp(v[3]*Math.exp(e.deltaY*.001),300,45000)},{passive:false});
function look(n){goal=[...VIEWS[n]];if(n==='all')goal[3]=Math.max(9000,13400/Math.tan(16*RAD)/cam.aspect*1.04);else goal[3]*=Math.max(1,1.35/cam.aspect);document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===n))}
function look3(d){if(document.body.dataset.m==='hmi')setM('both');if(typeof d==='string')return look(d);const[x,y,z]=d.pos,cab=z<-1400;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));goal=cab?[x,y,z,1500,0,.05]:[(x+6400)/2,1450,-600,Math.max(5200,Math.abs(x-6400)*1.75+3000)*Math.max(1,1.35/cam.aspect),x<6400?-.25:.25,.34]}
function setM(m){document.body.dataset.m=m;document.querySelectorAll('[data-m]').forEach(b=>b!==document.body&&b.setAttribute('aria-pressed',b.dataset.m===m));size();fit()}
const FLT=[['estop','زر طوارئ مضغوط'],['doorF','فتح باب التعبئة'],['doorC','فتح باب التغطية'],['doorL','فتح باب الليبل'],['table','انحشار في الطاولة'],['fallen','قارورة ساقطة'],['empty','انقطاع القوارير'],['pump','فصل حماية مضخة 3'],['eye','تعطل الحساس P4'],['caps','نفاد الأغطية'],['slip','انزلاق على السير'],['torque','حمل زائد على البرج'],['labels','نفاد الليبل'],['glue','تعطل سخان الغراء'],['vac','ضعف الشفط'],['air','هبوط ضغط الهواء'],['cam','انقطاع الكاميرا'],['stuck','دافع الرفض عالق'],['end','نهاية الخط ممتلئة']];
function fault(k,on){P.sim[k]=on;if(!on){if(k==='caps')P.caps=1400;if(k==='labels')P.labels=1000}drawF()}
function drawF(){E('#flt').innerHTML=FLT.map(([k,n])=>`<button data-f="${k}" aria-pressed="${!!P.sim[k]}">${n}</button>`).join('')+'<button id="fix">أصلح كل الأعطال</button>';const n=Object.values(P.sim).filter(Boolean).length;E('#fN').textContent=n?`الأعطال المفعلة: ${n}`:'جرّب عطلًا';E('#pES').setAttribute('aria-pressed',!!P.sim.estop)}
E('#flt').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='fix'){for(const k of Object.keys(P.sim))if(P.sim[k])fault(k,false);drawF()}else fault(b.dataset.f,!P.sim[b.dataset.f])};
E('#cams').innerHTML=Object.entries(VN).map(([k,n])=>`<button data-view="${k}" aria-pressed="false">${n}</button>`).join('');E('#cams').onclick=e=>{const b=e.target.closest('[data-view]');if(b)look(b.dataset.view)};
document.querySelectorAll('button[data-m]').forEach(b=>b.onclick=()=>setM(b.dataset.m));
E('#spd').onclick=e=>{const b=e.target.closest('button');if(!b)return;rate=+b.dataset.v;E('#spd').querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q===b))};
E('#dor').onclick=()=>{doorSet(doorA?0:1);E('#dor').textContent=doorA?'أغلق أبواب الطبلون':'افتح أبواب الطبلون'};
E('#pST').onclick=()=>say(P.start(),'بدأ العد 3 ثوانٍ مع الصافرة');E('#pSP').onclick=()=>P.stop();E('#pRS').onclick=()=>{P.reset();const l=P.sim;say(l.estop?'حرر زر الطوارئ أولًا':l.doorF||l.doorC||l.doorL?'أغلق الأبواب أولًا':'','أعيد الضبط. اضغط بدء لتشغيل الخط')};
E('#pES').onclick=()=>fault('estop',!P.sim.estop);E('#pKY').onclick=()=>{const r=P.setMode(P.mode==='auto'?'manual':'auto');say(r,P.mode==='auto'?'الوضع آلي':'الوضع يدوي');E('#pKY').dataset.k=P.mode;show(scr)};
let last=performance.now(),acc=0,hT0=0;
function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(play){acc+=dt*rate;let n=0;const lim=now+14;while(acc>=.01&&n++<90){P.step(.01);acc-=.01;if((n&7)===0&&performance.now()>lim)break}if(acc>.2)acc=0}
 if(document.body.dataset.m!=='hmi'){draw3(L,P);plantDraw(now);
  if(goal){let far=0;for(let i=0;i<6;i++){const e=goal[i]-v[i];v[i]+=e*Math.min(1,dt*4);far=Math.max(far,Math.abs(e)/(i<4?10:.01))}if(far<.2)goal=null}
  const k=clamp(v[3]/13000,.2,1.5);for(const s of signs)s.scale.set(1050*k,230*k,1);
  const c=Math.cos(v[5])*v[3];cam.position.set(v[0]+c*Math.sin(v[4]),Math.max(40,v[1]+Math.sin(v[5])*v[3]),v[2]+c*Math.cos(v[4]));cam.near=v[2]<-1400&&Math.abs(v[4])<.6?Math.max(v[3]*.04,v[3]-(v[3]>2500?715:850)):v[3]*.04;cam.far=v[3]*4+30000;cam.updateProjectionMatrix();cam.lookAt(v[0],v[1],v[2]);gl.render(scene,cam)}
 if(now-hT0>200&&document.body.dataset.m!=='line'){hT0=now;tick()}requestAnimationFrame(frame)}
function boot(warm=180){L=new Line({auto:true});L.run(warm);P=new PLC(L);P.state='running';P.run(60);P.newShift();P.audit=[];P.hist=[];P.shift=0}
boot();buildHmi();show('home');drawF();setM(innerWidth<1000?'line':'both');new ResizeObserver(()=>{size();fit()}).observe(document.body);
{const q=new URLSearchParams(location.hash.slice(1));if(q.get('m'))setM(q.get('m'));look(q.get('v')||'all');v=[...goal];goal=null;if(q.get('role')){P.role=+q.get('role');P.user=ROLE[P.role]}if(q.get('st'))tabS=q.get('st');if(q.get('f')){q.get('f').split(',').forEach(k=>fault(k,true));P.run(+q.get('t')||12)}else if(q.get('t'))P.run(+q.get('t'));if(q.get('s'))show(q.get('s'));if(q.get('io')){const d=[...DI,...DO].find(d=>d.tag===q.get('io'));ioSel=d;setTrace(d);look3(d);v=[...goal];goal=null;show('io')}if(q.get('cam'))v=q.get('cam').split(',').map(Number);
 for(const g of doors)g.rotation.y=-1.571}
$('load').remove();requestAnimationFrame(frame);
if(location.hash.includes('perf')){let n=0,t=0;const c=()=>{n++;if(!t)t=performance.now();if(performance.now()-t>5000)console.log('PERF fps',(n/5).toFixed(1),'tris',gl.info.render.triangles,'calls',gl.info.render.calls);else requestAnimationFrame(c)};c()}
