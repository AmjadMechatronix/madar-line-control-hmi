'use strict'; // copy of MDR-LINE-200 engine with hold, jog and per-head dose inputs
// MDR-LINE-200 line synchronisation model. Units: mm, s, mL. No forces: timing and position only.
// S = distance along the bottle path. Conveyors A (fill), B (cap), C (label, vision, reject) run end to end.
const RAD=Math.PI/180,D=65,H=260,BELT_L=7320;
const FX=3595,M1X=FX-4*D,M2X=FX+3*D;                 // filler centre, held 8th bottle, first bottle against M2 (FIL_SIM_R5)
const TX=750,TZ=654.5,RIM=565.5,LANE_X=815,LANE=336;  // infeed table (MDR-LINE-100)
const SPAWN=LANE_X-LANE-300*RAD*RIM;
const B0=7320,GATE=B0+30,CAPX=B0+3660,IN=CAPX-381.05,RP=220,LD=RP*RAD,ARC=480*LD,OUT=IN+ARC,OFF=ARC-762.1; // R15 geometry
const C0=14640,LBX=C0+2400,CAMX=LBX+1500,REJX=CAMX+540,ENDX=C0+BELT_L-40;
const AREA=Math.PI*31.5*31.5/1000;                    // mL per mm of height inside a 65 mm body
const BUFMAX=Math.floor((GATE-(M2X+75))/D);
const mod=(a,b)=>((a%b)+b)%b,smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)},clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const PRESET={
 now:{overlap:false,vFast:80,vSlow:80,tClamp:.45,tSettle:.28,tDown:2.8,tDrip:.32,vUp:210,tGate:.68},
 plan:{overlap:true,vFast:200,vSlow:100,tClamp:.3,tSettle:.28,tDown:1.2,tDrip:.32,vUp:300,tGate:.4}
};
const PHASE=['دخول 7 قوارير','إمساك الثامنة','تهدئة ومحاذاة','نزول الفوهات','تعبئة','منع التنقيط','رفع الفوهات','فتح المخرج','خروج الدفعة','إغلاق المخرج','تحرير الصف'];
class Line{
 constructor(o={}){
  this.p=Object.assign({target:40,dose:600,flow:187.5,delay:.4,defect:4,failSafe:true,auto:true,scenario:'none'},PRESET.plan,o);
  this.t=0;this.b=[];this.id=0;this.on=true;this.estop=false;this.fault='';this.k=0;this.bpm=0;this.set=0;
  this.r=0;this.vA=0;this.vT=0;this.distA=0;this.distB=0;this.distC=0;this.table=0;this.tableAngle=0;this.b2t=0;
  this.f={phase:0,t:0,g1:0,g2:0,lift:0,vol:0,start:0,cycle:0,batch:[],wait:''};
  this.good=0;this.rej=0;this.leak=0;this.falseRej=0;this.missed=0;this.capped=0;this.err=0;this.filled=0;this.log=[];this.out=[];this.push=-9;this.buf=0;this.bufF=0;this.pp=0;
  this.rng=7;this.sig=[];this.sigT=0;this.release=-9;this.waitCap=false;this.hold='';this.fillHold=false;this.jog={};this.k7=[1,1,1,1,1,1,1];this.labelled=0;
  for(let s=LANE_X;s>SPAWN;s-=D)this.b.push(this.make(s));
 }
 rand(){this.rng=(this.rng*16807)%2147483647;return this.rng/2147483647}
 make(S){return{id:++this.id,S,v:0,vol:0,cap:false,label:false,bad:'',shot:-1,ready:0,dec:'',cp:false,rel:false}}
 x(b){return b.S<OUT?b.S:b.S-OFF}
 get vB(){return this.bpm/60*Math.PI*RP}
 get vC(){return this.bpm/60*180}
 fillTime(){const e=Math.min(140,this.p.dose);return e/(this.p.flow*.52)+(this.p.dose-e)/this.p.flow}
 cycleTime(){const p=this.p,up=Math.max(0,265-Math.max(0,p.dose/AREA-22))/p.vUp;
  const base=p.tClamp+p.tSettle+p.tDown+this.fillTime()+p.tDrip+up+p.tGate;
  const run=(d)=>{const slow=Math.min(60,d),a=450;return(d-slow)/p.vFast+slow/p.vSlow+p.vFast/a/2+(p.vFast-p.vSlow)**2/(2*a*p.vFast)};
  return p.overlap?base+this.lead()+run(7*D):base+(6*D+75)/p.vFast+p.vFast/900+p.tGate+p.tClamp/2+run(7*D)}
 lead(){return this.p.tGate+.15+(D+10)/this.p.vFast}
 // Tip screen copied from FIL_SIM_R5: friction, plus an assumed 5 mm stopping distance against the gate.
 tip(){return(.16*86+this.p.vSlow**2/(2*5*9810)*120)/(D/2-4)}
 stopReason(){

  if(this.estop)return'إيقاف طوارئ';if(!this.on)return'متوقف من الزر';if(this.fault)return this.fault;
  return this.hold}
 say(m){this.log.unshift([this.t,m]);this.log.length=Math.min(this.log.length,30)}
 filler(dt){
  const p=this.p,f=this.f,next=n=>{f.phase=n;f.t=0};f.t+=dt;f.wait='';
  const lead=f.lead;
  switch(f.phase){
  case 0:{f.g1=0;const seat=this.b.filter(b=>b.S>M1X+D/2&&b.S<=M2X+2);
   if(seat.length===7&&seat[0].S>M2X-1&&seat[6].S>FX-3*D-3){f.batch=seat;next(1)}else f.wait='ينتظر 7 قوارير';break}
  case 1:f.g1=smooth(f.t/p.tClamp);if(f.g1===1)next(2);break;
  case 2:if(f.t>=p.tSettle)next(3);break;
  case 3:f.lift=f.t<p.tDown/2?70*smooth(2*f.t/p.tDown):70+195*smooth((f.t-p.tDown/2)*2/p.tDown);if(f.t>=p.tDown){f.lift=265;f.vol=0;next(4)}break;
  case 4:f.vol=Math.min(p.dose,f.vol+dt*p.flow*(f.vol<70||f.vol>p.dose-70?.52:1));f.batch.forEach((b,i)=>b.vol=f.vol*(b.low?.8:1)*this.k7[6-i]);
   f.lift=265-Math.max(0,f.vol/AREA-22);if(f.vol>=p.dose)next(5);break;
  case 5:if(f.t>=p.tDrip)next(6);break;
  case 6:f.lift=Math.max(0,f.lift-p.vUp*dt);if(!f.lift){next(7)}break;
  case 7:if(this.buf>BUFMAX-8&&f.g2===0){f.wait='المخزن المؤقت ممتلئ';f.t=0;break}
   f.g2=smooth(f.t/p.tGate);if(f.g2===1){f.last=f.batch[6];next(8)}break;
  case 8:if(p.overlap&&f.t>=this.lead())f.g1=Math.max(0,f.g1-dt/p.tClamp);
   if(f.last.S>=M2X+D+10){this.filled+=7;next(9)}break;
  case 9:f.g2=1-smooth(f.t/p.tGate);if(p.overlap)f.g1=f.t>=0&&f.g1>0&&f.last?Math.max(0,f.g1-dt/p.tClamp):f.g1;
   if(f.g2===0){if(p.overlap){this.closeCycle();next(0)}else next(10)}break;
  case 10:f.g1=1-smooth(f.t/p.tClamp);if(!f.g1){this.closeCycle();next(0)}break;
  }}
 closeCycle(){const f=this.f;if(f.start)f.cycle=this.t-f.start;f.start=this.t}
 step(dt){
  this.t+=dt;const p=this.p,f=this.f,why=this.stopReason(),hard=this.estop;
  // Master speed: turret, belt B and belt C share one reference, so their spacing never changes.
  this.buf=0;for(const b of this.b)if(b.S>M2X+D/2+5&&!b.rel&&b.S<=GATE+1)this.buf++;
  this.queue=0;for(const b of this.b)if(!b.rel&&b.S>GATE-1560&&b.S<=GATE+1)this.queue++;
  this.bufF+=(this.queue-this.bufF)*dt/12;
  const top=Math.min(52,p.target*(this.buf>34?1.05:1));
  this.set=this.jog.m?10:why?0:p.auto?top*clamp(this.bufF/11,.25,1):p.target;
  const da=(why?25:hard?120:6)*dt;this.bpm=hard?Math.max(0,this.bpm-100*dt):this.bpm+clamp(this.set-this.bpm,-da,da);
  this.r+=this.bpm*3*dt;this.distB+=this.vB*dt;this.distC+=this.vC*dt;
  // Belt A and the filler keep working into the buffer when only the downstream side has stopped.
  const aRun=!this.estop&&this.on&&!this.fillHold,ja=this.jog.a;
  if(aRun)this.filler(dt);
  const lead=this.b.find(b=>b.S<=M2X+1);
  const slow=(f.phase===0||f.phase===9)&&f.g2<1&&lead&&M2X-lead.S<62;
  const va=ja?60:aRun?(slow?p.vSlow:p.vFast):0;this.vA+=clamp(va-this.vA,-(aRun||ja?450:1500)*dt,450*dt);this.distA+=this.vA*dt;
  const q=this.b.find(b=>b.S<1100&&b.S>1100-D-4);this.b2t=q&&q.v<4?this.b2t+dt:0;
  this.table=this.jog.t||aRun&&this.b2t<1?1:0;const vt=this.table*2*Math.PI*RIM*4/60;this.vT+=clamp(vt-this.vT,-300*dt,300*dt);this.tableAngle+=this.vT/RIM*dt;
  // Escapement: release so that the bottle meets a star pocket. One pocket passes every 180 deg of turret travel.
  const lag=this.vB**2/3000-1.5*this.vB*dt,/* measured: keeps the star error within +-9 mm through stops and starts */pp=mod(this.r+(IN-GATE+lag)/LD-117,180);
  if(this.bpm>1&&pp<this.pp-90){const g=this.b.find(b=>!b.rel&&b.S>GATE-1.5&&b.S<=GATE+.01);
   if(g){g.rel=true;this.release=this.t;this.waitCap=false}else{this.missed++;this.waitCap=true}}
  this.pp=pp;
  const slip=p.scenario==='slip'?.99:1;let prev=null;
  for(const b of this.b){
   if(b.cp&&b.S<OUT){b.S=IN+(this.r-b.r0)*LD;b.v=this.vB;if(b.S>IN+218*LD&&!b.cap&&!b.capTried){b.capTried=true;if(b.nocap)b.bad=b.bad||'بدون غطاء';else{b.cap=true;this.capped++}}prev=b;continue}
   const z=b.S<LANE_X-LANE?this.vT:b.S<LANE_X?Math.max(this.vT,this.vA):b.S<B0?this.vA:b.S<IN?this.vB*slip:this.x(b)<C0?this.vB:this.vC;
   const a=b.S<B0?450:1500;
   b.v=b.v<z?Math.min(z,b.v+a*dt):Math.max(z,b.v-1500*dt);
   let s=b.S+b.v*dt,lim=1e9;
   if(prev)lim=prev.S-D;
   if(b.S<=M1X+1&&f.g1>.5)lim=Math.min(lim,M1X);
   if(b.S<=M2X+1&&!(f.phase===8||f.phase===7&&f.g2>.95))lim=Math.min(lim,M2X);
   if(!b.rel&&b.S<=GATE+1)lim=Math.min(lim,GATE);
   if(s>=lim){s=Math.max(b.S,Math.min(s,lim));b.v=Math.max(0,(s-b.S)/dt)}
   const x0=this.x(b);b.S=s;
   if(!b.cp&&s>=IN&&s<OUT){let d=mod(this.r-117,180);if(d>90)d-=180;const e=s-IN-d*LD;this.err=e;b.err=e;
    if(Math.abs(e)>15&&!this.fault){this.fault='القارورة لم تقابل جيب النجمة';this.say('خطأ طور '+e.toFixed(0)+' مم عند التغطية، والحد 15 مم')}
    b.cp=true;b.r0=this.r-d;b.S=IN+d*LD}
   const x=this.x(b);
   if(b.S>=OUT){
    if(x0<LBX+58&&x>=LBX+58){b.label=true;this.labelled++}
    if(b.shot<0&&x>=CAMX){b.shot=this.t;b.ready=this.t+p.delay}
    if(b.shot>=0&&!b.dec&&this.t>=b.ready)b.dec=b.bad?'bad':'good';
    if(!b.passed&&x>=REJX){b.passed=true;const kick=b.dec==='bad'||(!b.dec&&p.failSafe);
     if(kick){if(p.scenario==='stuck'){this.fault='دافع الرفض لم يتحرك';this.say('حساس الصندوق لم ير القارورة المرفوضة '+b.id)}
      else{b.kick=this.t;this.push=this.t;this.rej++;if(!b.bad)this.falseRej++;this.say('رفض القارورة '+b.id+': '+(b.bad||'القرار تأخر'))}}
     else if(b.bad){this.leak++;this.say('عبرت قارورة معيبة '+b.id+': القرار وصل متأخرًا')}}
   }
   prev=b.kick?prev:b;
  }
  const first=this.b[0];
  for(let i=this.b.length-1;i>=0;i--){const b=this.b[i];if(b.kick){this.out.push(b);b.kx=this.x(b);this.b.splice(i,1)}else if(b.S>=OUT&&this.x(b)>=ENDX){this.b.splice(i,1);if(!b.bad){this.good++;}this.ends=(this.ends||[]);this.ends.push(this.t)}}
  this.out=this.out.filter(b=>this.t-b.kick<4);
  const tail=this.b[this.b.length-1];
  if(p.scenario!=='empty'&&(!tail||tail.S-D>=SPAWN)){const b=this.make(tail?Math.max(SPAWN,Math.min(tail.S-D,SPAWN+D)):SPAWN);
   if(this.rand()<p.defect/100){const u=this.rand();if(u<.34){b.low=true;b.bad='تعبئة ناقصة'}else if(u<.67){b.nocap=true;b.bad='بدون غطاء'}else{b.skew=true;b.bad='ليبل مائل'}}this.b.push(b)}
  if(this.ends)while(this.ends.length&&this.ends[0]<this.t-60)this.ends.shift();
  if(this.t>=this.sigT){this.sigT=this.t+.05;
   const at=(a,c)=>this.b.some(b=>{const x=this.x(b);return b.S>=OUT&&x>=a&&x<c}),deg=(a,c)=>this.b.some(b=>b.cp&&b.S>=IN+(a+120)*LD&&b.S<IN+(c+120)*LD);
   this.sig.push([this.t,this.table,f.g1>.5,f.lift>20,f.phase===4,f.g2>.5,this.t-this.release<.25,deg(85,158)&&this.bpm>1,at(LBX-30,LBX+58)&&this.bpm>1,this.b.some(b=>b.shot>=0&&!b.dec&&!b.passed),this.t-this.push<.5]);
   if(this.sig.length>1000)this.sig.shift()}
 }
 run(sec){for(let i=0,n=Math.round(sec*100);i<n;i++)this.step(.01);return this}
 get rate(){return this.ends?this.ends.length*60/Math.min(60,Math.max(1,this.t)):0}
}
