// MDR-LINE-300 control layer. Same scan order as a PLC: read inputs, interlocks, alarms, state machine, outputs.
// Addresses are PROPOSED for one FX5U CPU with expansion modules (octal X/Y). Safety is hardwired; the PLC only reads it.
const ST={in:'التغذية',fill:'التعبئة',buf:'المخزن المؤقت',cap:'التغطية',lab:'الليبل',cam:'الفحص',rej:'الرفض',line:'الخط'};
const ROLE=['مشغل','فني','مهندس'],PIN=['1111','2222','3333'];
const oct=n=>n.toString(8).padStart(2,'0');
const seen=(a,w=30)=>L=>L.b.some(b=>b.S<OUT&&!b.cp?Math.abs(b.S-a)<w:Math.abs(L.x(b)-a)<w&&!b.cp);
const after=(a,w=30)=>L=>L.b.some(b=>b.S>=OUT&&Math.abs(L.x(b)-a)<w);
const Y9=900;
// [tag, name, station, kind, position in the 3D scene, read]
const DI=[
['B1_LOW','صف التغذية ناقص','in','photo',[1240,Y9+130,60],seen(1240)],
['B2_FULL','صف التغذية ممتلئ','in','photo',[1100,Y9+130,60],(L)=>L.b2t>.3],
['B3_FALLEN','قارورة ساقطة عند المخرج','in','photo',[960,Y9+60,60],(L,P)=>!!P.sim.fallen],
['TL_TRIP','محدد عزم الطاولة','in','prox',[TX+80,560,TZ+60],(L,P)=>!P.sim.table],
...[0,1,2,3,4,5,6].map(i=>['P'+(i+1),'قارورة تحت الفوهة '+(i+1),'fill','photo',[3400+65*i,Y9+40,62],(L,P)=>!(P.sim.eye&&i===3)&&seen(3400+65*i,28)(L)]),
['PEIN','دخول التعبئة','fill','photo',[2630,Y9+63,60],seen(2630)],
['PEOUT','خروج التعبئة','fill','photo',[3850,Y9+219,60],seen(3850,16)],
['BLOCK','ممر الخروج مشغول','fill','photo',[4300,Y9+63,60],seen(4300)],
['M1_HOLD','الماسك M1 مغلق','fill','prox',[M1X-20,Y9+30,-150],L=>L.f.g1>.95],
['G_OPEN','بوابة M2 مفتوحة','fill','prox',[M2X+90,Y9+30,-150],L=>L.f.g2>.95],
['G_CLOSED','بوابة M2 مغلقة','fill','prox',[M2X+130,Y9+30,-150],L=>L.f.g2<.05],
['LUP','الفوهات في الأعلى','fill','prox',[3010,1500,-160],L=>L.f.lift<1],
['LDN','الفوهات في الأسفل','fill','prox',[3010,1235,-160],L=>L.f.lift>263],
['TK_LOW','مستوى الخزان منخفض','fill','level',[4120,1900,0],(L,P)=>P.tank<40],
['OK_PUMP','حماية المضخات سليمة','fill','relay',[6950,1160,-1760],(L,P)=>!P.sim.pump],
['BF_LOW','المخزن فيه 24 قارورة','buf','photo',[GATE-1560,Y9+130,60],seen(GATE-1560)],
['BF_HIGH','المخزن قارب الامتلاء','buf','photo',[GATE-44*65,Y9+130,60],L=>L.buf>=44],
['GT_BOT','قارورة عند بوابة الإطلاق','buf','photo',[GATE,Y9+130,60],L=>L.b.some(b=>!b.rel&&Math.abs(b.S-GATE)<2)],
['CP_IN','قارورة داخلة للنجمة','cap','photo',[IN-60,Y9+130,60],seen(IN-60)],
['CP_OUT','قارورة خارجة من النجمة','cap','photo',[OUT-OFF+90,Y9+130,60],after(OUT-OFF+90)],
['CP_READY','غطاء جاهز للالتقاط','cap','photo',[CAPX+40,1235,30],(L,P)=>P.chute>2],
['CP_HEAD','غطاء على الرأس','cap','photo',[CAPX+300,1330,-300],(L,P)=>P.chute>2&&L.b.some(b=>b.cp&&!b.nocap)],
['CP_ON','غطاء على القارورة','cap','photo',[OUT-OFF+190,Y9+262,60],L=>L.b.some(b=>b.cap&&b.S>=OUT&&Math.abs(L.x(b)-(OUT-OFF+190))<28)],
['TR_ZERO','صفر البرج','cap','prox',[CAPX-330,640,-440],L=>mod(L.r,360)<14],
['TR_PULSE','نبض سرعة البرج 60 هدفًا','cap','prox',[CAPX+330,640,-440],L=>mod(L.r,6)<3],
['CP_LOCK','قفل الارتفاع معشق','cap','limit',[CAPX+640,1500,-440],(L,P)=>true],
['TQ_OK','محدد عزم البرج سليم','cap','prox',[CAPX+120,520,-960],(L,P)=>!P.sim.torque],
['C1_LOW','مجرى الأغطية ناقص','cap','photo',[CAPX-190,1560,300],(L,P)=>P.chute<18],
['C2_FULL','مجرى الأغطية ممتلئ','cap','photo',[CAPX-330,1850,520],(L,P)=>P.chute>=36],
['C4_HOPPER','قادوس الأغطية فيه أغطية','cap','level',[CAPX-420,800,900],(L,P)=>P.caps>150],
['LB_TRIG','قارورة عند الليبل','lab','photo',[LBX-260,Y9+130,60],after(LBX-260)],
['LB_EDGE','حافة ورقة الليبل','lab','photo',[LBX-100,1110,-350],(L,P)=>P.labels>0&&L.bpm>1&&mod(L.distC,180)<110],
['LB_STACK','رزمة الليبل كافية','lab','limit',[LBX-400,1060,-330],(L,P)=>P.labels>100],
['VAC_OK','الشفط سليم','lab','press',[LBX-100,1390,-215],(L,P)=>P.vac>3],
['AIR_OK','ضغط الهواء سليم','lab','press',[LBX+668,990,-950],(L,P)=>P.air>4.5],
['CAM_TRIG','قارورة أمام الكاميرا','cam','photo',[CAMX-40,Y9+90,60],after(CAMX,33)],
['CAM_RDY','الكاميرا جاهزة','cam','relay',[CAMX,1390,-125],(L,P)=>!P.sim.cam],
['RJ_TRIG','قارورة أمام الدافع','rej','photo',[REJX-60,Y9+130,60],after(REJX-34,33)],
['RJ_HOME','الدافع راجع','rej','prox',[REJX+40,1045,-300],L=>L.t-L.push>.7],
['RJ_BIN','تأكيد سقوط المرفوضة','rej','photo',[REJX-130,860,250],L=>L.out.some(b=>L.t-b.kick>.35&&L.t-b.kick<.8)],
['RJ_FULL','صندوق الرفض ممتلئ','rej','photo',[REJX+200,760,480],(L,P)=>P.bin>=60],
['END_FULL','نهاية الخط ممتلئة','rej','photo',[21500,Y9+130,60],(L,P)=>!!P.sim.end],
['SR_OK','وحدة السلامة جاهزة','line','relay',[6950,1810,-1760],(L,P)=>P.safe],
['PB_START','زر البدء','line','button',[8210,1010,1075],(L,P)=>P.t-P.pb.start<.3],
['PB_STOP','زر الإيقاف (مغلق عادة)','line','button',[8270,1010,1075],(L,P)=>P.t-P.pb.stop>.3],
['PB_RESET','زر إعادة الضبط','line','button',[8330,1010,1075],(L,P)=>P.t-P.pb.reset<.3],
['ES_CH','حالة أزرار الطوارئ','line','estop',[8440,1010,1075],(L,P)=>!P.sim.estop],
['DR_FIL','باب التعبئة مغلق','line','door',[FX,2030,590],(L,P)=>!P.sim.doorF],
['DR_CAP','باب التغطية مغلق','line','door',[CAPX+420,1720,300],(L,P)=>!P.sim.doorC],
['DR_LAB','باب الليبل مغلق','line','door',[LBX,1730,440],(L,P)=>!P.sim.doorL]
].map((d,i)=>({tag:d[0],name:d[1],st:d[2],kind:d[3],pos:d[4],read:d[5],addr:'X'+oct(i),i,on:false,at:-99}));
const DO=[
['M_TABLE','محرك طاولة التغذية','in','motor',[TX,500,TZ],L=>L.vT>5],
['M_BELT_A','محرك سير التعبئة','fill','motor',[7000,700,-260],L=>L.vA>2],
['SM_M1','ماسك الصف M1','fill','motor',[M1X,Y9+30,-250],L=>L.f.g1>.05&&L.f.g1<.95],
['SM_M2','بوابة M2','fill','motor',[M2X+60,Y9+30,-250],L=>L.f.g2>.05&&L.f.g2<.95],
['SM_LIFT','رفع الفوهات','fill','motor',[3010,1700,-200],L=>L.f.phase===3||L.f.phase===6],
...[0,1,2,3,4,5,6].map(i=>['PUMP'+(i+1),'مضخة '+(i+1),'fill','motor',[3400+65*i,1800,-100],L=>L.f.phase===4]),
['XV_TANK','صمام تغذية الخزان','fill','valve',[4120,2050,-80],(L,P)=>P.tankFill],
['SOL_GATE','بوابة إطلاق التغطية','buf','valve',[GATE+38,Y9+90,-150],L=>L.t-L.release<.25],
['M_TURRET','محرك برج التغطية (القائد)','cap','motor',[CAPX+100,480,-1000],L=>L.bpm>.5],
['M_BELT_B','محرك سير التغطية','cap','motor',[14320,700,-260],L=>L.bpm>.5],
['M_SORTER','محرك فرّاز الأغطية','cap','motor',[CAPX-280,2190,480],(L,P)=>P.sorter],
['M_BELT_C','محرك سير الليبل','lab','motor',[21640,700,-260],L=>L.bpm>.5],
['M_VACBELT','محرك سير الشفط','lab','motor',[LBX+330,1100,-340],L=>L.bpm>.5],
['M_BLOWER','منفاخ الشفط 1.5 kW','lab','motor',[LBX-85,900,-1160],(L,P)=>P.blower],
['SOL_GLUE','صمام الغراء','lab','valve',[LBX+300,1070,-72],L=>L.bpm>1&&mod(L.distC,180)<14],
['H_GLUE','سخانات الغراء','lab','heater',[LBX+350,1100,-1010],(L,P)=>P.heat],
['CAM_LIGHT','إضاءة الكاميرا','cam','valve',[CAMX,1140,120],L=>L.b.some(b=>b.shot>=0&&L.t-b.shot<.12)],
['SOL_REJ','دافع الرفض','rej','valve',[REJX,1060,-300],L=>L.t-L.push<.3],
['H_GREEN','لمبة خضراء','line','lamp',[7690,2330,-1650],(L,P)=>P.state==='running'],
['H_YELLOW','لمبة صفراء','line','lamp',[7690,2380,-1650],(L,P)=>P.lamp==='y'],
['H_RED','لمبة حمراء','line','lamp',[7690,2430,-1650],(L,P)=>P.lamp==='r'],
['HORN','صافرة','line','lamp',[7690,2480,-1650],(L,P)=>P.horn]
].map((d,i)=>({tag:d[0],name:d[1],st:d[2],kind:d[3],pos:d[4],read:d[5],addr:'Y'+oct(i),i,on:false,at:-99}));
// [code, priority, station, text, cause, action, what stops: all|down|fill|'' , on-delay s, condition]
const AL=[
[100,1,'line','زر طوارئ مضغوط','أحد أزرار الطوارئ مضغوط، والسلامة قطعت القدرة.','تأكد أن المكان آمن، أدر الزر لتحريره، ثم اضغط زر إعادة الضبط الأزرق.','all',0,P=>P.sim.estop],
[101,1,'fill','باب التعبئة مفتوح','مفتاح أمان الباب مفتوح.','أغلق الباب، ثم اضغط زر إعادة الضبط الأزرق.','all',0,P=>P.sim.doorF],
[102,1,'cap','باب التغطية مفتوح','مفتاح أمان الباب مفتوح.','أغلق الباب، ثم اضغط زر إعادة الضبط الأزرق.','all',0,P=>P.sim.doorC],
[103,1,'lab','باب الليبل مفتوح','مفتاح أمان الباب مفتوح.','أغلق الباب، ثم اضغط زر إعادة الضبط الأزرق.','all',0,P=>P.sim.doorL],
[201,3,'in','القوارير قليلة في التغذية','الحساس B1_LOW لا يرى قوارير منذ 3 ثوانٍ.','أضف قوارير على الطاولة.','',3,P=>!P.on('B1_LOW')&&P.state==='running'],
[202,1,'in','محدد عزم طاولة التغذية فصل','قارورة محشورة أوقفت الطاولة.','أزل القارورة المحشورة، وأعد تعشيق المحدد، ثم امسح الإنذار.','fill',0,P=>P.sim.table],
[203,2,'in','قارورة ساقطة عند مخرج الطاولة','الحساس السفلي يرى والعلوي لا يرى.','ارفع القارورة الساقطة، ثم امسح الإنذار.','fill',0,P=>P.sim.fallen],
[301,3,'fill','مستوى الخزان منخفض','المستوى أقل من 40 لترًا.','تأكد أن خط تغذية المنتج مفتوح.','',2,P=>P.tank<40],
[302,1,'fill','حماية مضخة 3 فصلت','تيار المضخة أعلى من الحد.','افحص المضخة 3 وخرطومها، ثم أعد القاطع وامسح الإنذار.','fill',0,P=>P.sim.pump],
[303,1,'fill','الحساس P4 لا يرى القارورة','عدد القوارير مكتمل ميكانيكيًا، لكن P4 مطفأ.','نظف عدسة P4 وتأكد من موصلها.','fill',1,P=>P.sim.eye],
[401,3,'buf','المخزن المؤقت ممتلئ','التغطية أبطأ من التعبئة أو واقفة.','لا يلزم شيء، التعبئة تنتظر وحدها.','',3,P=>P.L.f.wait==='المخزن المؤقت ممتلئ'],
[501,3,'cap','الأغطية قليلة في القادوس','بقي أقل من 150 غطاء.','صب أغطية في قادوس الفرّاز.','',2,P=>P.caps<150],
[502,1,'cap','لا يوجد غطاء عند الالتقاط','مجرى الأغطية فارغ.','عبئ القادوس وتأكد أن الفرّاز يعمل، ثم امسح الإنذار.','down',0,P=>P.chute<=2],
[503,1,'cap','القارورة لم تقابل جيب النجمة','فرق الموضع تجاوز 15 مم. غالبًا انزلاق على السير.','افحص السير والبوابة، أزل القارورة، ثم امسح الإنذار.','down',0,P=>P.L.fault==='القارورة لم تقابل جيب النجمة'],
[504,1,'cap','محدد عزم البرج فصل','حمل زائد على برج التغطية.','افحص انحشار قارورة أو غطاء، ثم أعد تعشيق المحدد.','down',0,P=>P.sim.torque],
[601,3,'lab','رزمة الليبل قليلة','بقي أقل من 100 ورقة.','ضع رزمة جديدة في المخزن.','',2,P=>P.labels<100],
[602,1,'lab','الليبل خلص','لا توجد أوراق في المخزن.','ضع رزمة جديدة، ثم امسح الإنذار.','down',0,P=>P.labels<=0],
[603,1,'lab','حرارة الغراء خارج الحد','الحرارة بعيدة عن 160 أكثر من 10 درجات.','انتظر التسخين أو افحص السخان وحساس PT100.','down',2,P=>Math.abs(P.glueT-P.r.glue)>10],
[604,1,'lab','الشفط ضعيف','ضغط الشفط أقل من 3 كيلوباسكال.','نظف المرشح وافحص المنفاخ والخراطيم.','down',2,P=>P.vac<3&&P.state==='running'],
[605,1,'lab','ضغط الهواء منخفض','ضغط الهواء أقل من 4.5 بار.','افحص الضاغط والمنظم.','down',1,P=>P.air<4.5],
[701,1,'cam','الاتصال بالكاميرا مقطوع','وحدة الفحص لا ترد على PLC.','افحص كابل الشبكة وكمبيوتر الفحص.','down',.5,P=>P.sim.cam],
[702,2,'cam','قرار الكاميرا متأخر','القرار يصل بعد مرور القارورة على الدافع.','خفف سرعة الخط أو سرّع الفحص.','',1,P=>P.L.p.delay>P.window()],
[801,1,'rej','المرفوضة لم تصل للصندوق','أعطى PLC أمر الرفض ولم يرَ الحساس RJ_BIN القارورة.','أزل القارورة المعيبة من السير وافحص الدافع والهواء.','down',0,P=>P.L.fault==='دافع الرفض لم يتحرك'],
[802,2,'rej','صندوق الرفض ممتلئ','وصل العدد إلى 60.','أفرغ الصندوق، ثم أكد التفريغ من شاشة الرفض.','down',0,P=>P.bin>=60],
[803,2,'rej','رفض متتالٍ','ثلاث قوارير متتالية مرفوضة. غالبًا السبب واحد.','افحص سبب الرفض في شاشة الفحص، ثم امسح الإنذار.','down',0,P=>P.row>=3],
[901,2,'rej','نهاية الخط ممتلئة','القوارير لا تُسحب من طاولة التعبئة بالكراتين.','اسحب القوارير من نهاية الخط.','down',0,P=>P.sim.end]
].map(a=>({id:a[0],pri:a[1],st:a[2],text:a[3],cause:a[4],act:a[5],stop:a[6],delay:a[7],cond:a[8],since:0,on:false,ack:true,n:0,sec:0}));
const RECIPES=[
{name:'600 مل',dose:600,target:40,flow:187.5,glue:160,tol:1.5,level:8,angle:3},
{name:'500 مل',dose:500,target:40,flow:187.5,glue:160,tol:1.5,level:8,angle:3},
{name:'600 مل هادئ',dose:600,target:30,flow:160,glue:160,tol:1,level:6,angle:2}];
class PLC{
 constructor(L){this.L=L;this.t=0;this.scan=0;this.state='stopped';this.mode='auto';this.sim={};this.pb={start:-9,stop:-9,reset:-9};this.safe=true;this.horn=false;this.lamp='';
  this.role=0;this.user='';this.recipes=RECIPES.map(r=>({...r}));this.ri=0;this.r=this.recipes[0];this.hist=[];this.audit=[];
  this.tank=160;this.tankFill=false;this.caps=1400;this.chute=38;this.sorter=false;this.sortQ=0;this.labels=820;this.glue=4.2;this.glueT=160;this.heat=false;this.air=6;this.vac=4.4;this.blower=true;this.bin=0;this.row=0;
  this.k=[1.003,.994,1.006,.998,1.011,.996,1.001];this.trim=[0,0,0,0,0,0,0];this.hours={};this.trend=[];this.trT=0;this.refill={};this.down={};this.shift=0;this.runS=0;this.reasons={};this.shots=[];this.jog={};this.saved=null;this.autoRefill=true;
  this.last={cap:L.capped,lab:L.labelled,fill:L.filled,rej:L.rej,good:L.good};this.zero={good:L.good,rej:L.rej,leak:L.leak,falseRej:L.falseRej};this.hour=[];this.apply()}
 on(t){return(DI.find(d=>d.tag===t)||DO.find(d=>d.tag===t)).on}
 log(m){this.audit.unshift([this.t,this.user||'النظام',m]);this.audit.length=Math.min(this.audit.length,120)}
 window(){return 540/Math.max(1,this.L.p.target/60*180)}
 apply(){const p=this.L.p,r=this.r;p.dose=r.dose;p.target=r.target;p.flow=r.flow;p.tol=r.tol}
 active(){return AL.filter(a=>a.on)}
 stops(k){return AL.some(a=>a.on&&(a.stop==='all'||a.stop===k))}
 // Start permissives: every line must be true before a start is accepted.
 permits(){return[['وحدة السلامة جاهزة',this.safe],['الوضع آلي',this.mode==='auto'],['لا إنذار يوقف الخط',!AL.some(a=>a.on&&a.stop)],['الأوامر اليدوية رجعت لمكانها',!this.saved],['حرارة الغراء مناسبة',Math.abs(this.glueT-this.r.glue)<=10],['ضغط الهواء 4.5 بار أو أكثر',this.air>=4.5],['الأغطية والليبل متوفرة',this.chute>2&&this.labels>0]]}
 start(){this.pb.start=this.t;if(this.state==='running'||this.state==='starting')return'';const no=this.permits().find(p=>!p[1]);if(no){this.log('رفض أمر البدء: '+no[0]);return no[0]}
  this.state='starting';this.stT=this.t;this.log('أمر بدء');return''}
 stop(){this.pb.stop=this.t;if(this.state!=='stopped'){this.state='stopped';this.log('أمر إيقاف')}}
 reset(){this.pb.reset=this.t;const s=this.sim;if(!s.estop&&!s.doorF&&!s.doorC&&!s.doorL){if(!this.safe)this.log('إعادة ضبط السلامة');this.safe=true}this.ackAll();
  if(!s.slip&&!s.stuck&&this.L.fault){const L=this.L;/* the operator takes the misplaced bottles off belt B */if(L.fault==='القارورة لم تقابل جيب النجمة'){const n=L.b.length;L.b=L.b.filter(b=>!(b.rel&&!b.cp&&b.S<IN));if(n>L.b.length)this.log('أُزيلت '+(n-L.b.length)+' قوارير من سير التغطية')}L.fault=''}this.row=0;let cleared=false;
  for(const a of AL)if(a.on&&!a.cond(this)){a.on=a.live=false;a.since=0;if(a.stop)cleared=true;this.hist.unshift({id:a.id,t:this.t,k:'زال'})}
  if(cleared&&this.state!=='stopped'){this.state='stopped';this.log('مسح إنذار، يلزم أمر بدء جديد')}}
 ackAll(){for(const a of AL)if(a.on&&!a.ack){a.ack=true;this.hist.unshift({id:a.id,t:this.t,k:'أُقر'})}}
 setMode(m){if(m===this.mode)return'';if(this.state!=='stopped')return'أوقف الخط أولًا';if(m==='manual'&&this.role<1)return'يلزم دخول فني';if(m==='auto'&&this.saved)return'أرجع الأجزاء لموضعها أولًا';this.mode=m;this.jog={};this.log(m==='manual'?'تحويل إلى يدوي':'تحويل إلى آلي');return''}
 load(i){if(this.role<1)return'يلزم دخول فني';if(this.state!=='stopped')return'أوقف الخط أولًا';this.ri=i;this.r=this.recipes[i];this.apply();this.log('تحميل وصفة '+this.r.name);return''}
 manual(k,v){const f=this.L.f;if(this.mode!=='manual'||!this.safe)return this.safe?'الوضع ليس يدويًا':'السلامة غير جاهزة';
  if(k==='a'&&v&&f.lift>1)return'ارفع الفوهات أولًا، النزول يمنع حركة السير';if(k==='m'&&v&&this.stops('down'))return'يوجد إنذار يمنع حركة البرج';
  if(k==='liftD'&&v&&this.L.vA>2)return'انتظر توقف السير';
  if(/lift|g1|g2/.test(k)&&v&&!this.saved)this.saved={lift:f.lift,g1:f.g1,g2:f.g2};this.jog[k]=v;return''}
 home(){if(this.saved)this.jog={home:true}}
 step(dt){
  const L=this.L,s=this.sim;this.t+=dt;this.scan++;
  // inputs
  for(const d of DI){const v=!!d.read(L,this);if(v!==d.on){d.on=v;d.at=this.t}}
  // process values
  const run=this.state==='running',m=L.bpm>1;
  this.air+=((s.air?3.2:6+.12*Math.sin(this.t/9))-this.air)*dt/1.5;
  this.blower=this.safe&&(run||this.mode==='manual'&&!!this.jog.blow);this.vac+=((this.blower?s.vac?1.6:4.4+.1*Math.sin(this.t*1.7):0)-this.vac)*dt*2;
  this.heat=s.glue?false:this.glueT<this.r.glue-(this.heat?-.8:.8);this.glueT+=((this.heat?1.6:0)-(this.glueT-25)*(s.glue?.012:.0045))*dt;
  if(this.tank<60)this.tankFill=true;if(this.tank>170)this.tankFill=false;if(this.tankFill&&!s.tank)this.tank+=2.2*dt;
  const q=this.last;
  if(L.filled>q.fill){this.tank=Math.max(0,this.tank-(L.filled-q.fill)*this.r.dose/1000);q.fill=L.filled}
  if(L.capped>q.cap){this.chute=Math.max(0,this.chute-(L.capped-q.cap));q.cap=L.capped}
  if(L.labelled>q.lab){this.labels=Math.max(0,this.labels-(L.labelled-q.lab));this.glue=Math.max(0,this.glue-(L.labelled-q.lab)*.0000235);q.lab=L.labelled}
  if(L.rej>q.rej){this.bin+=L.rej-q.rej;this.row+=L.rej-q.rej;q.rej=L.rej}if(L.good>q.good)q.good=L.good;
  // cap elevator: runs on chute level, 75 caps/min, stops when the hopper is empty
  if(this.chute<24)this.sorter=true;if(this.chute>=38||this.caps<=0||!this.safe)this.sorter=false;
  if(this.sorter){this.sortQ+=1.25*dt;if(this.sortQ>=1){this.sortQ--;this.chute++;this.caps--}}
  if(s.caps){this.caps=0;this.chute=Math.max(0,this.chute-dt*6)}if(s.labels)this.labels=0;
  if(this.autoRefill)for(const[k,low,full,off]of[['caps',150,1500,s.caps],['labels',100,1000,s.labels]]){if(off){this.refill[k]=0;continue}if(this[k]<low&&!this.refill[k])this.refill[k]=this.t+20;if(this.refill[k]&&this.t>this.refill[k]){this[k]=full;this.refill[k]=0;this.log(k==='caps'?'العامل عبأ الأغطية':'العامل وضع رزمة ليبل')}}
  if(s.stuck&&!this.stk){const b=L.b.filter(b=>b.cp&&b.shot<0&&L.x(b)<CAMX-20).sort((x,y)=>y.S-x.S)[0];if(b){b.bad='ليبل مائل';b.skew=1}}this.stk=!!s.stuck;
  // alarms
  if(s.estop||s.doorF||s.doorC||s.doorL)this.safe=false;
  L.p.scenario=s.slip?'slip':s.stuck?'stuck':s.empty?'empty':s.caps&&this.chute<=2?'caps':'none';
  for(const a of AL){a.live=!!a.cond(this);if(a.live){a.since+=dt;if(!a.on&&a.since>=a.delay){a.on=true;a.ack=false;a.n++;a.at=this.t;this.hist.unshift({id:a.id,t:this.t,k:'ظهر'});this.hist.length=Math.min(this.hist.length,200)}}else{a.since=0;if(a.on&&!a.stop){a.on=false;this.hist.unshift({id:a.id,t:this.t,k:'زال'})}}if(a.on)a.sec+=dt}
  // state machine
  if(!this.safe){if(this.state!=='stopped'){this.state='stopped';this.log('توقف بأمر السلامة')}L.estop=true}else L.estop=false;
  this.horn=this.state==='starting'||AL.some(a=>a.on&&!a.ack&&a.pri===1)&&this.t%1<.5;
  if(this.state==='starting'&&this.t-this.stT>3)this.state='running';
  L.on=this.state==='running';L.fillHold=this.stops('fill');const dn=AL.find(a=>a.on&&(a.stop==='down'||a.stop==='all'));L.hold=dn?dn.text:'';
  const pr=AL.reduce((p,a)=>a.on&&a.pri<p?a.pri:p,9);this.lamp=pr===1?'r':pr<9?'y':'';
  // manual actuators
  const f=L.f,j=this.jog;L.jog=this.mode==='manual'&&this.safe?j:{};
  if(this.mode==='manual'&&this.safe){if(j.home){const h=this.saved;if(!h){this.jog={}}else{const go=(k,sp)=>{const d=h[k]-f[k];f[k]+=clamp(d,-sp*dt,sp*dt);return Math.abs(d)<1e-3};if(go('lift',120)&go('g1',1.5)&go('g2',1.5)){this.saved=null;this.jog={};this.log('رجعت الأجزاء لموضع الإيقاف')}}}
   if(j.liftU)f.lift=Math.max(0,f.lift-90*dt);if(j.liftD)f.lift=Math.min(265,f.lift+90*dt);if(j.g1c)f.g1=Math.min(1,f.g1+2*dt);if(j.g1o)f.g1=Math.max(0,f.g1-2*dt);if(j.g2o)f.g2=Math.min(1,f.g2+2*dt);if(j.g2c)f.g2=Math.max(0,f.g2-2*dt);
   if(j.rej&&L.t-L.push>1){L.push=L.t}}
  for(let i=0;i<7;i++)L.k7[i]=this.k[i]*(1+this.trim[i]/100);
  L.step(dt);
  for(const d of DO){const v=!!d.read(L,this);if(v!==d.on){d.on=v;d.at=this.t}if(v)this.hours[d.tag]=(this.hours[d.tag]||0)+dt}
  // vision results
  for(const b of L.b)if(b.dec&&!b.seen){b.seen=true;if(b.dec==='good')this.row=0;this.shots.unshift({id:b.id,ok:b.dec==='good',why:b.bad,vol:b.vol,cap:!!b.cap,skew:b.skew?6.5:((b.id*37)%21-10)/10,ms:L.p.delay*1000*(.9+(b.id*13%20)/100)});this.shots.length=Math.min(this.shots.length,40);if(!b.cap)this.reasons.cap=(this.reasons.cap||0)+1;else if(b.low)this.reasons.low=(this.reasons.low||0)+1;else if(b.skew)this.reasons.skew=(this.reasons.skew||0)+1}
  // statistics
  this.shift+=dt;if(run&&L.bpm>1)this.runS+=dt;else{const k=this.state!=='stopped'?(L.hold||'انتظار'):!this.safe?'السلامة':'متوقف من المشغل';this.down[k]=(this.down[k]||0)+dt}
  if(this.t>=this.trT){this.trT=this.t+1;this.trend.push([this.t,L.bpm,L.buf,this.glueT,this.vac,Math.abs(L.err),this.tank,L.rate]);if(this.trend.length>900)this.trend.shift()}}
 stats(){const L=this.L,z=this.zero,good=L.good-z.good,rej=L.rej-z.rej,all=good+rej,av=this.shift?this.runS/this.shift:0,pf=this.runS?Math.min(1,all/(this.runS/60*this.r.target)):0,ql=all?good/all:1;return{good,rej,all,av,pf,ql,oee:av*pf*ql,leak:L.leak-z.leak}}
 newShift(){const L=this.L;this.shift=this.runS=0;this.down={};this.reasons={};this.zero={good:L.good,rej:L.rej,leak:L.leak,falseRej:L.falseRej};for(const a of AL)a.n=a.sec=0;this.log('وردية جديدة')}
 run(sec){for(let i=0,n=Math.round(sec*100);i<n;i++)this.step(.01);return this}
}
