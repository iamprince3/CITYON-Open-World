import {corridor} from './corridor'
import {collegeBay} from './streets'
import {riverPass} from './river'
import {driveControl} from './mobility'
import {atmosphere} from './atmosphere'
import {grow} from './grove'
import {cityNight} from './city'
import './film.css'
import {activate,listen,level,environmentLevel} from './sound'
import {clock,branch,foliage,env,lighting,asphalt,soil,surface} from './assets'
import './studio.css'
import {world} from './world'
import {future,years} from './future'
import {systems} from './systems'
import {panel,state as studio,hour} from './panel'
import {Kit,dispose,type Plan} from './design'
import * as T from 'three'
import {city,type Data} from './city'
const $=(id:string)=>document.getElementById(id)!
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const canvas=renderer.domElement,scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.2,65000)
$('view').append(canvas)
scene.background=new T.Color(0xf5f3ed)
const sky=new T.HemisphereLight(0xfff9e7,0xd0c9bc,1.85),sun=new T.DirectionalLight(0xfff4df,2.1)
scene.add(sky,sun,sun.target)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
Object.assign(sun.shadow.camera,{left:-250,right:250,top:250,bottom:-250,near:1,far:1400})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.21
const data:Data=await fetch('/geography/city.json').then(r=>r.json())
const {ground,layers,detail,replace,classify,busy}=city(data,scene)
const plans:Plan[]=await fetch('/proposals.json').then(r=>r.json())
scene.environment=env
renderer.toneMapping=T.ACESFilmicToneMapping
surface(layers.Roads,asphalt,5)
surface(layers.Terrain,soil,14)
const air=atmosphere(scene,camera,sun)
const bayView=corridor(plans[2],ground,2).at(collegeBay.chainage,collegeBay.offset,.139)
function parkedView(){
 const {p,a}=bayView
 return [p.x,p.z,5.53,.175,a+.85,43]
}
const land:{trees:number[][],path:number[][]}[]=await fetch('/art/land.json').then(r=>r.json())
let orchard=new T.Group(),garden=-1
function plant(i:number){
 if(garden===i)return
 dispose(orchard);garden=i
 if(i<0)return
 const k=new Kit()
 for(const [x,z,h] of land[i].trees){
 const y=ground(x,z)
 grow(k,x,y,z,h*1.28,true)
 for(let n=0;n<5;n++){
 const a=x+n*2.39,b=x+Math.cos(a)*1.65,c=z+Math.sin(a)*1.65
 k.add(b,ground(b,c)+.32,c,1.7,1.46,1,0xe5e491,foliage,branch,a,.52)
 }
 }
 orchard=k.finish();scene.add(orchard)
}
const vision=future(scene,plans,ground,replace)
const diagram=systems(scene,layers,ground,data.places)
renderer.localClippingEnabled=true
const classic=false
document.body.classList.toggle('classic',classic)
const proto=false
if(proto){
 studio.step=3
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const select=$('district') as HTMLSelectElement
const markers=data.places.map(([n],i)=>{
 select.add(new Option(n,String(i)))
 const m=document.createElement('span');m.textContent=n;$('labels').append(m);return m
})
let extended=false,quick=false,altitude=0,walkOffset=0
let dirty=true,free=false,selected=-1,walking=false,confidence=false,progress=0,frame=0
let pose:number[]=[],flight:{from:number[],to:number[],start:number}|null=null
const mix=(a:number[],b:number[],t:number)=>a.map((v,i)=>v+(b[i]-v)*t)
const smooth=(t:number)=>t*t*(3-2*t)
// Elevate before travelling sideways, then lower the lens over the arrival.
// Interpolate the camera's ground projection independently of its pivot.
function crane(from:number[],to:number[],t:number){
 if(t===1)return to
 if(t===0)return from
 const u=smooth(t),v=smooth(u),distance=Math.hypot(from[0]-to[0],from[1]-to[1])
 const lift=Math.sin(Math.PI*u),high=Math.max(0,Math.min(1,distance/170))
 const p=mix(from.slice(0,6),to,u)
 const world=([x,z,r,b,a]:number[])=>[x+Math.sin(a)*r*Math.cos(b),z+Math.cos(a)*r*Math.cos(b),Math.max(0,ground(x,z)-ground(x+Math.sin(a)*r*Math.cos(b),z+Math.cos(a)*r*Math.cos(b))+Math.sin(b)*r)]
 const a=world(from),b=world(to),q=mix(a,b,v)
 a[2]=from[6]??a[2];b[2]=to[6]??b[2]
 const height=T.MathUtils.lerp(a[2],b[2],v)+lift*Math.min(4300,distance*.41+high*125)
 p[4]=from[4]+Math.atan2(Math.sin(to[4]-from[4]),Math.cos(to[4]-from[4]))*u
 p[3]+=lift*high*(1.18-p[3])
 p[2]=Math.max(0,p[2]+lift*distance*.31)
 p[0]=q[0]-Math.sin(p[4])*p[2]*Math.cos(p[3])
 p[1]=q[1]-Math.cos(p[4])*p[2]*Math.cos(p[3])
 p.push(height)
 return p
}
function overview(){return [-850,1420,Math.max(18900,23200/camera.aspect),1.06,-.14,47]}
function street(i:number){
 if(!classic&&studio.step&&land[i]){
 const path=land[i].path
 walkOffset=Math.floor(path.length*.5)
 const [x,z]=path[walkOffset],[u,v]=path[walkOffset+1]
 return [x,z,0,-.1,i===1?.52:Math.atan2(x-u,z-v),68]
 }
 const [x,z,u,v]=data.streets[i]
 return [x,z,0,0,Math.atan2(x-u,z-v),68]
}
function title(name:string,sub:string,tag:string){
 $('eyebrow').textContent=tag
 if(name==='NASHIK')$('hero').querySelector('h1')!.innerHTML='NASHIK <em>2050</em>'
 else $('hero').querySelector('h1')!.textContent=name
 $('caption').textContent=sub
}
const scrollProgress=()=>Math.max(0,Math.min(1,scrollY/(document.documentElement.scrollHeight-innerHeight)))
let scrollTarget=0,prevScroll=0
function story(value=scrollProgress()){
 progress=value
 if(!extended||classic||!prevScroll)scrollTarget=progress
 if(extended){
 const stops=[classic?overview():[-2200,-535,62,.21,-1.35,58],[274,-790,680,.85,.25,53],[391,-750,172,.48,.21,51],[-3920,-1365,170,.42,-.53,51],[-2200,-535,151,.41,.38,52],[-7280,-248,235,.66,.34,48],[5300,5710,239,.58,.99,52],[-5640,3766,246,.71,.51,50],[-530,25,326,.32,.54,47],[-530,32,198,.62,.43,53]]
 if(!classic){
 stops[2]=[271,-782,96,.42,.31,53]
 stops[3]=[-3933,-1351,89,.24,2.51,59]
 stops[4]=district(2)
 stops[5]=district(4);stops[6]=district(6);stops[7]=district(5);stops[8]=district(7)
 stops[9]=[-536,24,118,.15,1.73,67]
 }
 const u=progress*9,i=Math.min(8,Math.floor(u)),t=reduced.matches?Math.round(u-i):smooth(u-i),s=Math.round(u)
 pose=mix(stops[i],stops[i+1],t)
 pose[2]+=Math.sin(t*Math.PI)*Math.hypot(stops[i][0]-stops[i+1][0],stops[i][1]-stops[i+1][1])*.46
 if(!classic)pose=crane(stops[i],stops[i+1],t)
 selected=[classic?-1:2,1,0,3,2,4,6,5,7,7][s];select.value=String(selected)
 studio.step=classic?Math.min(3,i+t):i===0?3*(1-t):Math.min(3,(i-1+t)*2)
 studio.mode=classic&&s===7?'Energy':'2050 journey'
 title(['NASHIK','Godavari','Panchavati','Gangapur','College Road','Satpur','Nashik Road','District energy','Central Nashik','Command Centre'][s],['PRESENT DAY','RIVER PROMENADE','HERITAGE PRECINCT','GARDEN RESIDENCES','TECHNOLOGY CAMPUS','CLEAN MANUFACTURING','MOBILITY EXCHANGE','SYNTHETIC POWER FLOWS','PROPOSED SKYLINE','CITYON · PLANNING STUDIO'][s],String(s+1).padStart(2,'0')+' / 10    —    NASHIK')
 $('hero').style.transform='translateY('+(-Math.sin(Math.PI*t)*16)+'px)'
 $('hint').textContent=Math.round(progress*100)+'% · Scroll to travel'
 if(classic&&s===9&&$('panel').hidden)openPanel(0)
 if(s!==9)$('panel').hidden=true
 dirty=true;return
 }
 const u=progress*4,i=Math.min(3,Math.floor(u)),t=reduced.matches?Math.round(u-i):smooth(u-i)
 const stops=[overview(),[264,-787,1730,.94,.35,43],[379,-737,365,.66,.65,49],street(0),overview()]
 pose=mix(stops[i],stops[i+1],t)
 const s=Math.round(u)
 selected=[-1,1,0,0,-1][s];select.value=String(selected)
 title(['NASHIK','Godavari','Panchavati','Panchavati','NASHIK'][s],['REIMAGINING NASHIK. ENGINEERING TOMORROW.','RAMKUND  /  RIVER CORRIDOR','HERITAGE PRECINCT  /  ESTIMATED ARCHITECTURE','STREET INSPECTION  /  1.65 M AT STOP','REIMAGINING NASHIK. ENGINEERING TOMORROW.'][s],'0'+(s+1)+' / 05    —    NASHIK, INDIA')
 $('hero').style.transform='translateY('+(-Math.sin(Math.PI*(u-i))*12)+'px)'
 $('hint').textContent=progress===1?'Drag to explore · ↑ Reverse':Math.round(progress*100)+'%   Scroll to travel ↓'
 dirty=true
}
function mode(on:boolean){
 if(driveControl.active)cancelDrive()
 held.clear();velocity.set(0,0,0)
 free=on;flight=null;walking=false
 if(!classic)$('skip').textContent=on?'Journey':'Explore'
 $('tour').classList.toggle('active',!on);$('free').classList.toggle('active',on)
 $('view').style.touchAction=on?'none':'pan-y'
 $('street').textContent='Street view'
 if(!on)story()
 else {$('hero').style.transform='';$('hint').textContent=innerWidth<820?'Drag to orbit · Zoom ±':'Drag · Shift-pan · Zoom ±'}
}
function go(i:number,walk=false){
 altitude=0;walkOffset=0
 if(extended){extended=false;studio.step=classic?Math.round(studio.step):3;studio.mode='Explorer';chosen('Explorer')}
 if(studio.mode==='Demand map'&&i>=0){studio.mode='Explorer';chosen('Explorer')}
 if(['Walk','Drone','Drive','Vehicle view'].includes(studio.mode)&&!walk){studio.mode='Explorer';chosen('Explorer')}
 if(walk){studio.mode='Walk';chosen('Walk')}
 mode(true);selected=i;select.value=String(i);walking=walk
 const [name,id,x,z]=data.places[i]||[]
 const target=i<0?overview():walk?street(i):studio.step&&i<8?district(i):[x,z,i<2?500:790,.86,.36,46]
 flight={from:pose,to:target,start:performance.now()}
 $('street').textContent=walk?'Aerial view':'Street view'
 title(name||'NASHIK',i<0?'REIMAGINING NASHIK. ENGINEERING TOMORROW.':walk?'EYE HEIGHT 1.65 M  /  OSM WAY '+data.streets[i][4]:['SUBURB','RAMKUND · LOCALITY','SECONDARY ROAD','PRIMARY ROAD','MIDC · MAPPED WAY','INDUSTRIAL LAND USE','RAILWAY STATION','SHIVAJI MAHARAJ GARDEN','SUBURB','MUMBAI NAKA','SUBURB','SUBURB','PUBLIC GARDEN'][i]+'  /  OSM '+id,'PRESENT DAY    —    NASHIK, INDIA')
 dirty=true
}
function district(i:number){
 const [x,z]=plans[i].sites[0]
 if(classic)return i<2?[300,-795,360,.86,.32,49]:[x,z,i===7?338:236,.58,.32,49]
 return [[387,-764,22,-.14,1.04,63],[250,-763,28,.136,-.32,61],[-2204,-529,37,.097,-2.14,61],[-3933,-1351,46,-.12,2.28,67],[-7280,-249,67,.36,.98,60],[-5637,3768,72,.45,-.52,59],[5291,5673,81,.21,-.56,59],[-521,23,286,.23,.85,55]][i]
}
function chosen(m:string){($('toolsMode') as HTMLSelectElement).value=m}
const openPanel=panel(change,()=>dirty=true)
const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
const graphics=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
function cancelDrive(){
 driveControl.active=false;driveControl.pose=[];driveControl.throttle=driveControl.steer=0
 document.body.classList.remove('inDrive')
}
function startDrive(){
 extended=false;mode(true);quick=false;selected=2;select.value='2';studio.step=3;studio.mode='Drive';chosen('Drive')
 $('panel').hidden=true;altitude=0
 layers.Buildings.visible=true
 document.querySelectorAll<HTMLInputElement>('#checks input')[0].checked=true
 driveControl.active=true;driveControl.reset++;driveControl.pose=[]
 document.body.classList.add('inDrive')
 pose=[-2300,-570,12,.23,-2,59];dirty=true
}
let quality='High',speed=1.65
if(!classic){
 const modes=$('toolsMode') as HTMLSelectElement
 modes.add(new Option('Game Mode','Game Mode'))
 const launch=document.createElement('button')
 launch.id='playNow';launch.textContent='Game Mode';launch.onclick=()=>change('Game Mode')
 document.body.append(launch);launch.hidden=true
 modes.add(new Option('Drive','Drive'),4)
 modes.add(new Option('Vehicle view','Vehicle view'),5)
 $('view').parentElement!.insertAdjacentHTML('beforeend',`<div id="filmTitle"></div><div id="edition"></div>
 <div id="rail"><button id="skip">Explore</button><button id="sound">Sound</button><button id="options" aria-label="View options">☰</button></div>
 <div id="settingsFly" hidden><button id="replay">Replay journey</button><button id="origin">Overview</button>
 <label>Quality<select id="quality"><option value="Ultra">Cinematic</option><option>Medium</option><option selected>High</option><option>Low</option><option>Accessible</option></select></label>
 <label>Light<select id="light"><option>Day</option><option>Sunrise</option><option>Sunset</option><option>Night</option><option>Cloudy</option><option>Light Rain</option><option>Rain</option><option>Haze</option></select></label>
 <label>Master<input id="volume" type="range" value="60"></label>
 <label>Environment<input id="environment" type="range" value="73"></label>
 <label>Speed m/s<input id="speed" type="range" value="1.65" min=".6" max="5" step=".05"></label><p>WASD to move · Q/E for drone height<br>R to reset · Esc to return<br>Proposed architecture · Synthetic audio</p><small id="adapter"></small></div>
 <div id="driveHUD"><span id="km"></span> &nbsp; WASD · C camera · R reset · Esc exit</div>`)
 $('adapter').textContent=graphics.replace(/^ANGLE \([^,]*, /,'').split(' (0x')[0]
 $('environment').oninput=e=>environmentLevel(+(e.target as HTMLInputElement).value/100)
 $('command').textContent='Engineering'
 $('skip').onclick=()=>{if(free){change('2050 journey');return}extended=false;mode(true);studio.mode='Explorer';chosen('Explorer');dirty=true}
 $('sound').onclick=async()=>{$('sound').textContent=await activate();dirty=true}
 $('options').onclick=()=>{$('settingsFly').hidden=!$('settingsFly').hidden;document.body.classList.toggle('options',!$('settingsFly').hidden);document.querySelector('aside')!.hidden=true}
 $('volume').oninput=e=>level(+(e.target as HTMLInputElement).value/100)
 $('speed').oninput=e=>speed=+(e.target as HTMLInputElement).value
 $('light').onchange=e=>{studio.linked=false;studio.weather=(e.target as HTMLSelectElement).value;dirty=true}
 $('quality').onchange=e=>{quality=(e.target as HTMLSelectElement).value;quick=!driveControl.active&&['Accessible','Low'].includes(quality);ratio=quick?.75:quality==='Ultra'?1.5:quality==='Medium'?.8:1;renderer.setPixelRatio(ratio);dirty=true}
 $('replay').onclick=()=>{$('options').click();change('2050 journey')}
 $('origin').onclick=()=>{$('options').click();go(-1)}
}

let game:ReturnType<typeof world>|undefined
let restoreCity=()=>{}
function change(m:string){
 if(m==='Game Mode'){
 const before={pose:[...pose],extended,altitude,selected,progress,walking,free,step:studio.step,mode:studio.mode,linked:studio.linked,weather:studio.weather,scroll:scrollY,panel:$('panel').hidden,aside:document.querySelector('aside')!.hidden,quality,quick,ratio,confidence,comparing,walkOffset}
 restoreCity=()=>{
  extended=before.extended;mode(before.free);altitude=before.altitude;selected=before.selected;walking=before.walking;walkOffset=before.walkOffset
  studio.step=before.step;studio.mode=before.mode;studio.weather=before.weather;studio.linked=before.linked
  confidence=before.confidence;classify(confidence);comparing=before.comparing;quality=before.quality;quick=before.quick;ratio=before.ratio;renderer.setPixelRatio(ratio)
  select.value=String(selected);chosen(studio.mode);$('panel').hidden=before.panel;document.querySelector('aside')!.hidden=before.aside
  ;($('light') as HTMLSelectElement).value=studio.weather;($('quality') as HTMLSelectElement).value=quality
  progress=scrollTarget=before.progress;pose=before.pose;scrollTo(0,before.scroll);dirty=true
  if(studio.mode==='Drive')startDrive()
 }
 mode(true);extended=false;altitude=0;selected=0;studio.step=3;studio.mode=m;$('panel').hidden=true;document.querySelector('aside')!.hidden=true
 confidence=comparing=studio.linked=false;classify(false)
 game??=world(scene,data,plans,ground,withinStudy,()=>restoreCity())
 game.start();return
 }
 if(m==='Drive'){startDrive();return}
 if(driveControl.active){cancelDrive();go(2)}
 if(!classic&&walking&&m==='Timeline'){go(selected,true);return}
 if(!classic&&m==='Timeline'&&studio.mode==='Vehicle view'&&!studio.step){go(2);return}
 const wasQuick=quick
 quick=m==='Quick view'||['Low','Accessible'].includes(quality)
 if(quick||wasQuick){ratio=quick?.65:Math.min(1.5,devicePixelRatio);renderer.setPixelRatio(ratio)}
 $('panel').hidden=true;document.querySelector('aside')!.hidden=true
 extended=m==='2050 journey'
 if(extended){studio.mode=m;chosen(m);altitude=0;prevScroll=0;scrollTo(0,0);mode(false);return}
 if(m==='Vehicle view'){
 studio.step=3
 mode(true)
 selected=2;select.value='2';altitude=0
 const position=parkedView()
 flight={from:pose,to:position,start:performance.now()}
 }else if(m==='Showcase'){studio.step=3;m='Timeline';studio.mode=m;go(2)}
 else if(m==='Walk'){go(selected<0?2:selected,true)}
 else if(m==='Drone'){
 if(!free||walking||pose[2]>1000)go(selected<0?2:selected)
 mode(true);const [x,z]=selected>=0?data.streets[selected]:data.streets[2]
 if(!classic&&selected>=0&&selected<8){
 const [u,v]=plans[selected].sites[0]
 const bearing=selected===2?-.41:district(selected)[4]
 pose=[u+Math.sin(bearing)*128,v+Math.cos(bearing)*128,0,.54,bearing,60]
 }else pose=[x,z,0,.36,.42,62]
 altitude=85
 }else if(m==='Demand map'){
 mode(true);altitude=0;studio.mode=m;pose=overview();selected=-1;select.value='-1'
 title('Demand map','SYNTHETIC ALLOCATION · GREEN 0 TO RED 260 kW','SCENARIO')
 openPanel(4)
 }else if(['X-ray','Blueprint','Energy'].includes(m)){
 mode(true);altitude=0
 if(selected<0){selected=2;select.value='2'}
 const [,,x,z]=data.places[selected]
 pose=[x+65,z,m==='Energy'?355:262,m==='Energy'?1.03:.74,.32,49]
 title(m,m==='Energy'?'SYNTHETIC DISTRICT  /  VIRTUAL NETWORK':'CONCEPTUAL INFRASTRUCTURE  /  ILLUSTRATIVE ONLY','CITYON    —    '+data.places[selected][0])
 studio.mode=m;openPanel(m==='Energy'?2:0)
 }else if(['Command','Simulation'].includes(m)){
 mode(true);studio.mode=m;openPanel(m==='Simulation'?8:0)
 }else if(m==='Explorer'){go(selected)}
 else if(!free){mode(true)}
 studio.mode=m;chosen(m);dirty=true
}
$('tour').onclick=()=>{if(quick){quick=false;ratio=Math.min(1.5,devicePixelRatio);renderer.setPixelRatio(ratio)}extended=false;studio.step=0;studio.mode='Explorer';altitude=0;$('panel').hidden=true;chosen('Explorer');mode(false)}
$('free').onclick=()=>change('Explorer')
select.onchange=()=>go(+select.value)
if(!classic){select.options[2].text='Godavari · Ramkund';select.setAttribute('aria-label','Locations')}
$('street').onclick=()=>go(Math.max(0,selected),!walking)
$('reset').onclick=()=>go(selected)
$('home').onclick=()=>go(-1)
$('layers').onclick=()=>{$('panel').hidden=true;const el=document.querySelector('aside')!;el.hidden=!el.hidden}
for(const [name,group] of Object.entries(layers)){
 const label=document.createElement('label'),input=document.createElement('input')
 input.type='checkbox';input.checked=true;input.onchange=()=>{group.visible=input.checked;dirty=true}
 label.append(input,' '+name);$('checks').append(label)
}
$('confidence').onchange=e=>{
 confidence=(e.target as HTMLInputElement).checked
 classify(confidence);$('legend').hidden=!confidence;dirty=true
}
function manual(){
 if(!free){mode(true);walking=pose[2]<2;extended=false;studio.step=Math.round(studio.step);studio.mode='Explorer';chosen('Explorer')}
 flight=null;pose=pose.slice(0,6);dirty=true
}
function zoom(f:number){
 if(driveControl.active)return
 manual()
 if(walking||altitude||pose[2]<.01||studio.mode==='Vehicle view')pose[5]=T.MathUtils.clamp(pose[5]*f,30,85)
 else pose[2]=T.MathUtils.clamp(pose[2]*f,classic?100:3,overview()[2]*1.3)
}
$('plus').onclick=()=>zoom(.75);$('minus').onclick=()=>zoom(1.333)
$('north').onclick=()=>{manual();pose[4]=0}
let comparing=false
$('compare').onclick=async()=>{
 const ref=await fetch('/geography/reference.json').then(r=>r.json())
 mode(true);comparing=true
 document.querySelector('aside')!.hidden=true
 $('reference').hidden=false;document.body.classList.add('comparing')
 const c=document.querySelector<HTMLCanvasElement>('#reference canvas')!
 c.width=innerWidth/2;c.height=innerHeight
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#f4f1e9';ctx.fillRect(0,0,c.width,c.height)
 const scale=Math.min(c.width,c.height)/840
 ctx.translate(c.width/2,c.height/2);ctx.scale(scale,scale);ctx.translate(-300,770)
 for(const key of ['water','buildings','roads']){
 ctx.fillStyle=key==='water'?'#518c9c':'#b7a58c'
 ctx.strokeStyle='#525b62';ctx.lineWidth=key==='roads'?2:.5
 for(const pts of ref[key]){
 ctx.beginPath()
 for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
 if(key!=='roads')ctx.fill()
 ctx.stroke()
 }}
 pose=[300,-770,c.height/scale/2/Math.tan(Math.PI/8),Math.PI/2,0,45]
 dirty=true
}
$('close').onclick=()=>{comparing=false;$('reference').hidden=true;document.body.classList.remove('comparing');go(0)}
let drag=false
canvas.onpointerdown=e=>{if(!free&&e.pointerType==='touch')return;drag=true;canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture=()=>drag=false
canvas.oncontextmenu=e=>e.preventDefault()
// Restrict interactive ground targets to the source polygon. The distant
// continuation of the landscape supplies visual context only.
function withinStudy(x:number,z:number){
 const ring=data.boundary
 let inside=false
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
 const ax=ring[i],az=ring[i+1],bx=ring[j],bz=ring[j+1]
 if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))inside=!inside
 }
 return inside
}
function move(dx:number,dy:number,pan:boolean){
 if(driveControl.active)return
 manual()
 if(studio.mode==='Vehicle view'){
 pose[4]=T.MathUtils.clamp(pose[4]-dx*.005,bayView.a-1.57,bayView.a+1.57)
 pose[3]=T.MathUtils.clamp(pose[3]+dy*.004,-.05,1.12)
 return
 }
 if(pan&&!walking&&!altitude){
 const a=pose[4],f=pose[2]/innerHeight
 const u=T.MathUtils.clamp(pose[0]-f*(dx*Math.cos(a)+dy*Math.sin(a)),-9700,7500)
 const v=T.MathUtils.clamp(pose[1]-f*(dy*Math.cos(a)-dx*Math.sin(a)),-5000,7000)
 if(classic||withinStudy(u,v)){pose[0]=u;pose[1]=v}
 }else{
 pose[4]-=dx*.005
 pose[3]=T.MathUtils.clamp(pose[3]+dy*.004,walking||altitude||pose[2]<1?-.9:classic?.35:.04,walking?.95:1.55)
 }}
canvas.onpointermove=e=>{if(drag)move(e.movementX,e.movementY,e.shiftKey||e.buttons===2)}
canvas.addEventListener('wheel',e=>{if(free&&!e.ctrlKey){e.preventDefault();zoom(Math.exp(e.deltaY*.001))}},{passive:false})
const held=new Set<string>()
onkeyup=e=>held.delete(e.key.toLowerCase())
onblur=()=>held.clear()
let velocity=new T.Vector3(),lastStep=0
function drive(now:number){
 const dt=Math.min(.05,(now-lastStep)/1000);lastStep=now
 if(driveControl.active){
 const axis=(a:string,b:string)=>Number(held.has(a))-Number(held.has(b))
 driveControl.throttle=Math.sign(axis('w','s')+axis('arrowup','arrowdown'))
 driveControl.steer=Math.sign(axis('d','a')+axis('arrowright','arrowleft'))
 if(driveControl.pose.length)pose=[...driveControl.pose]
 $('km').textContent=Math.round(Math.abs(driveControl.speed)*3.6)+' km/h'
 dirty=true;return
 }
 if(flight||classic||(!walking&&!altitude))return
 const axis=(a:string,b:string)=>Number(held.has(a))-Number(held.has(b))
 const a=pose[4],f=axis('w','s'),side=axis('d','a')
 velocity.lerp(new T.Vector3(f,axis('e','q'),side),1-Math.exp(-dt*11))
 if(velocity.lengthSq()<.0001)return
 dirty=true
 if(walking){
 pose[4]-=velocity.z*dt*1.42
 const path=land[selected]?.path||land[2].path
 if(studio.step){
 // Move along the verified rail in the direction closest to the current gaze.
 const idx=Math.min(path.length-2,Math.floor(walkOffset))
 const along=Math.sign((path[idx][0]-path[idx+1][0])*Math.sin(pose[4])+(path[idx][1]-path[idx+1][1])*Math.cos(pose[4]))||1
 walkOffset=T.MathUtils.clamp(walkOffset+along*velocity.x*dt*speed,0,path.length-1.001)
 const j=Math.floor(walkOffset)
 const [x,z]=mix(path[j],path[j+1],walkOffset-j)
 pose[0]=x;pose[1]=z
 }else{
 const [x,z,u,v]=data.streets[selected]
 walkOffset=T.MathUtils.clamp(walkOffset+velocity.x*dt*speed/Math.hypot(u-x,v-z),-.86,.86)
 pose[0]=x+(u-x)*walkOffset;pose[1]=z+(v-z)*walkOffset
 }
 }else{
 const dx=(Math.cos(a)*velocity.z-Math.sin(a)*velocity.x)*dt*52,dz=(-Math.cos(a)*velocity.x-Math.sin(a)*velocity.z)*dt*52
 const x=pose[0]+dx,z=pose[1]+dz
 let floor=33
 if(studio.step)for(const q of plans)for(const [u,v,,w,d,type] of q.sites){
 const clearance=Math.max(0,Math.hypot(x-u,z-v)-Math.hypot(w,d)*.5)
 floor=Math.max(floor,(type==='s'?122:78)-clearance*1.28)
 }
 altitude=T.MathUtils.clamp(altitude+velocity.y*dt*38,floor,810)
 if(withinStudy(x,z)){pose[0]=x;pose[1]=z}
 }}
onkeydown=e=>{
 if(e.key==='Escape'){held.clear();$('panel').hidden=true;if(!classic&&!$('settingsFly').hidden)$('options').click();go(selected);return }
 if(!classic&&e.key.toLowerCase()==='r'&&['Drone','Walk','Drive','Vehicle view'].includes(studio.mode)){
 if(driveControl.active)driveControl.reset++
 else change(studio.mode)
 return
 }
 if(driveControl.active){
 const key=e.key.toLowerCase()
 if(key==='c'&&!e.repeat)driveControl.camera++
 if(/^(w|s|a|d|c|arrowup|arrowdown|arrowleft|arrowright)$/.test(key)){e.preventDefault();held.add(key)}
 return
 }
 if(!classic&&['Drone','Walk'].includes(studio.mode)&&/^[wasdqe]$/i.test(e.key)&&$('panel').hidden){held.add(e.key.toLowerCase());dirty=true;return}
 if(comparing)return
 if((e.target as HTMLElement).matches('select,input,button')&&!(['Drone','Walk'].includes(studio.mode)&&/^[wasdqe]$/i.test(e.key)&&$('panel').hidden))return
 if(['Drone','Walk'].includes(studio.mode)&&/^[wasdqe]$/i.test(e.key)){
 const k=e.key.toLowerCase(),sign='wd e'.includes(k)?1:-1
 if(walking){
 const [x,z,u,v]=data.streets[selected]
 if(k==='a'||k==='d')pose[4]+=sign*.11
 if(k==='w'||k==='s'){
 walkOffset=T.MathUtils.clamp(walkOffset+sign*1.3/Math.hypot(u-x,v-z),-.86,.86)
 pose[0]=x+(u-x)*walkOffset;pose[1]=z+(v-z)*walkOffset
 }
 }else if('qe'.includes(k))altitude=T.MathUtils.clamp(altitude+sign*7,45,800)
 else{
 const a=pose[4]+('ad'.includes(k)?-Math.PI/2:0)
 pose[0]=T.MathUtils.clamp(pose[0]-sign*Math.sin(a)*12,-9100,7200)
 pose[1]=T.MathUtils.clamp(pose[1]-sign*Math.cos(a)*12,-4700,6700)
 }
 dirty=true
 }
 if(e.key==='+'||e.key==='=')zoom(.8)
 if(e.key==='-')zoom(1.25)
 if(e.key==='Home')go(-1)
 if(e.key.startsWith('Arrow')&&free){e.preventDefault();move(e.key==='ArrowLeft'?-25:e.key==='ArrowRight'?25:0,e.key==='ArrowUp'?-25:e.key==='ArrowDown'?25:0,e.shiftKey)}
}
onscroll=()=>{
 if(free||game?.active)return
 prevScroll=0;story()
}
let ratio=Math.min(devicePixelRatio,1.5)
function resize(){
 renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 if(!free)story()
 else if(selected<0)pose=overview()
 dirty=true
}
if(!classic&&!proto){history.scrollRestoration='manual';extended=true;studio.mode='2050 journey';chosen(studio.mode)}
onresize=resize;resize()
if(proto){go(2);flight=null;pose=[-2200,-535,155,.44,.55,48]
Object.assign(window,{view:(v:number[])=>{pose=v;flight=null;selected=plans.map(q=>Math.hypot(v[0]-q.sites[0][0],v[1]-q.sites[0][1])).reduce((j,u,i,l)=>u<l[j]?i:j,0);select.value=String(selected);dirty=true}})}
let moving=false
const reflect=riverPass(renderer,scene,camera,layers.Water,layers.Terrain)
let last=0,slow=0,wasBusy=false
const fog=new T.FogExp2(0xf5f3ed,0)
scene.fog=fog
function tick(now:number){
 requestAnimationFrame(tick)
 if(document.hidden)return
 if(!free&&extended&&!classic&&Math.abs(scrollTarget-progress)>0){
 const d=scrollTarget-progress
 const delta=Math.min(1,Math.max(0,(now-last)/69))
 const snap=now-prevScroll>250||Math.abs(d)<.00004
 story(snap?scrollTarget:progress+d*(1-Math.exp(-delta)))
 if(snap)prevScroll=0
 }
 if(game?.active){pose=game.frame(now);selected=game.district;dirty=true}else drive(now)
 if(flight){
 const arrival=!classic&&studio.step>0&&!walking&&selected>=0&&studio.mode!=='Vehicle view'
 const t=reduced.matches||quality==='Accessible'?1:Math.min(1,(now-flight.start)/(arrival?3900:1050))
 const end=flight.to
 pose=mix(flight.from,flight.to,smooth(t))
 pose[2]+=Math.sin(Math.PI*t)*Math.hypot(flight.from[0]-flight.to[0],flight.from[1]-flight.to[1])*.27
 if(arrival){
 const mid=selected===0?[302,-772,151,.61,.36,57]:selected===1?[272,-798,192,.66,.13,51]:[end[0],end[1],Math.max(247,end[2]*1.62),.85,end[4]-.48,48]
 if(t<.52){
 pose=crane(flight.from,mid,t/.52)
 }else pose=crane(mid,end,(t-.52)/.48)
 }
 if(!arrival&&!classic)pose=crane(flight.from,end,t)
 if(t===1){pose=end;flight=null}
 dirty=true
 }
 if(wasBusy&&!busy())dirty=true
 if(!dirty&&(!moving||reduced.matches||quality==='Accessible'||now-last<(quick?40:15)))return
 dirty=false
 const [x,z,r,p,a,fov]=pose,dx=Math.sin(a)*Math.cos(p),dz=Math.cos(a)*Math.cos(p)
 const eye=studio.mode==='Vehicle view'?1.28:walking&&!classic&&studio.step?(selected===1?2.42:2.15):1.89
 const X=x+dx*r,Z=z+dz*r,Y=pose.length>6?ground(X,Z)+eye+pose[6]:Math.max(ground(X,Z)+eye,ground(x,z)+eye+r*Math.sin(p))
 camera.position.set(X,Y+altitude,Z)
 // Keep the orbit lens and drone above proposed shells. The sidewalk rail
 // and assisted vehicle use their separate, metre-scale envelopes.
 if(!game?.active&&!classic&&!comparing&&!walking&&!driveControl.active&&studio.step>0&&r<480){
 for(const plan of plans)for(const [cx,cz,rot,w,d,type] of plan.sites){
 const dx=X-cx,dz=Z-cz,c=Math.cos(rot),s=Math.sin(rot)
 if(Math.abs(dx*c-dz*s)>w*.5+1.25||Math.abs(dx*s+dz*c)>d*.5+1.25)continue
 const cap=({a:41,r:70,o:55,m:51,l:21,i:17,t:37,c:19,h:14,s:114} as Record<string,number>)[type]||54
 camera.position.y=Math.max(camera.position.y,ground(cx,cz)+cap)
 }
 }
 camera.lookAt(X-dx*10,camera.position.y-Math.sin(p)*10,Z-dz*10)
 camera.fov=fov;camera.near=game?.active?.043:Math.max(.15,r*.002);camera.far=Math.max(3800,r*3);camera.updateProjectionMatrix()
 if(comparing)camera.projectionMatrix.elements[8]=-.5
 camera.updateMatrixWorld()
 ;(scene.background as T.Color).set(0xf5f3ed).lerp(new T.Color(0x9fcbe2),Math.max(0,1-r/200))
 fog.density=.36/(r+450)
 sun.castShadow=r<1300;sun.position.set(x-320,650,z+220);sun.target.position.set(x,0,z)
 const scan=['Blueprint','X-ray'].includes(studio.mode),h=hour()
 const step=comparing?0:studio.step
 const time=game?.active?game.seconds:!driveControl.active&&(reduced.matches||quality==='Accessible')?8:now/1000
 const ambientStory=!classic&&extended&&!free&&!studio.linked&&studio.weather==='Day'
 vision.rain.geometry.setDrawRange(0,studio.weather==='Light Rain'?1200:Infinity)
 const weather=studio.weather==='Light Rain'?'Rain':ambientStory&&progress>.946?'Night':ambientStory&&progress>.837?'Sunset':ambientStory&&progress>.105&&progress<.19?'Sunrise':studio.linked?(h.h<6||h.h>=19?'Night':h.h<8?'Sunrise':h.h>=17?'Sunset':'Day'):studio.weather
 const night=weather==='Night',dusk=['Sunrise','Sunset'].includes(weather),overcast=['Rain','Cloudy'].includes(weather)
 const blue=studio.mode==='Blueprint'
 document.body.classList.toggle('dark',night||blue)
 const bg=scene.background as T.Color
 if(blue||night||dusk||overcast||step)bg.set(blue?0x0b253a:night?0x11223b:dusk?0xf4b388:overcast?0xbac6cb:0xb1d5e9)
 fog.color.copy(bg)
 fog.density=(weather==='Haze'?1.65:overcast?.79:.34)/(r+440)
 sun.position.set(x+(weather==='Sunrise'?560:-490),dusk?190:565,z+260)
 sun.color.set(dusk?0xffaf75:night?0x97bcf6:0xfff4df)
 sun.intensity=night?.15:dusk?2.35:overcast?.53:2.5
 sky.intensity=night?.21:dusk?.93:overcast?1.55:1.31
 sky.color.set(night?0x659fe4:0xf0f7ff)
 sun.castShadow=!quick&&!night&&!scan&&r<1100
 scene.environmentIntensity=night?.075:overcast?.45:.72
 renderer.toneMappingExposure=night?1.28:.95
 lighting(night?1:dusk?.7:.09,time)
 asphalt.roughness=weather==='Rain'?.34:.87
 asphalt.color.set(weather==='Rain'?0x666b72:0xf0efea)
 sun.intensity*=1.26;sky.intensity*=.57
 cityNight.value=night?1:dusk?.39:0
 const radius=Math.max(53,Math.min(310,r*1.14+52))
 const shadowCam=sun.shadow.camera
 if(Math.abs(radius-shadowCam.top)>1){
 Object.assign(shadowCam,{left:-radius,right:radius,top:radius,bottom:-radius})
 shadowCam.updateProjectionMatrix()
 }
 sun.shadow.normalBias=radius*.00075;sun.shadow.bias=-.000036
 air(fog,night,dusk,overcast,scan||classic||comparing)
 if(!classic&&!scan)fog.density=(weather==='Haze'?2.3:overcast?1.21:.89)/(r+530)
 if(!scan&&r>1300&&!classic)fog.density=.38/(r+440)
 if(!classic&&studio.step&&quality==='Ultra')fog.density*=.9
 if(altitude>0)fog.density*=.68
 plant(step&&(!quick||r<130)&&!scan&&layers['Green spaces'].visible&&r<1050?selected:-1)
 const traffic=vision.tick(x,z,r,step,time,studio.density,quick,scan||!layers.Buildings.visible,night?1:dusk?.48:0,weather)
 vision.rain.position.copy(camera.position)
 const engineering=diagram(studio.mode,x,z,h,time,studio.opacity,studio.section,studio.network)
 vision.pv.emissive.setRGB(0,h.pv/8000,h.pv/4300)
 moving=!!traffic||!!engineering||weather==='Rain'||(!classic&&r<900&&(selected===0||selected===1))
 if($('travel'))$('travel').textContent=traffic?traffic.count+' vehicles · '+traffic.minutes.toFixed(2)+' min · '+(traffic.congestion*100).toFixed()+'% speed loss · '+traffic.kWh.toFixed(2)+' kWh / pass':'Visit a future district to see traffic.'
 detail(x+(game?.active?game.leadX:0),z+(game?.active?game.leadZ:0),r<1400&&!confidence&&!scan&&(!quick||r<130));wasBusy=busy()
 const border=layers['Study boundary'].children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 border.visible=r>2000
 border.material.opacity=T.MathUtils.smoothstep(r,2000,6000)
 
 $('labels').hidden=!layers.Landmarks.visible||r<90
 const used:number[][]=[]
 markers.forEach((m,i)=>{
 const [,,u,v]=data.places[i],pt=new T.Vector3(u,ground(u,v)+9,v).project(camera)
 const l=(pt.x+1)*innerWidth/2,h=(1-pt.y)*innerHeight/2
 m.hidden=pt.z>1||pt.z< -1||h<innerHeight*.26||h>innerHeight-120||used.some(([a,b])=>Math.abs(a-l)<112&&Math.abs(b-h)<32)
 if(!m.hidden){used.push([l,h]);m.style.left=l+'px';m.style.top=h+'px'}
 })
 $('north').querySelector('span')!.style.transform='rotate('+-a+'rad)'
 const mpp=2*Math.max(10,r)*Math.tan(fov*Math.PI/360)/innerHeight
 const size=[.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000].filter(q=>q/mpp<145).pop()||.5
 $('scale').style.width=size/mpp+'px';$('scale').textContent=(size>=1000?size/1000+' km':size+' m')+(r<10?' @10m':'')
 $('mode').textContent=(step?'CONCEPT '+years[Math.round(step)]:'2026')+' · PROVISIONAL EXTENT'
 ;($('timeline') as HTMLInputElement).value=String(Math.round(step))
 if(free&&!scan&&studio.mode!=='Demand map'&&studio.mode!=='Energy'&&['Demand map','Energy','Blueprint','X-ray'].includes($('hero').querySelector('h1')!.textContent||''))title(data.places[selected]?.[0]||'NASHIK','URBAN STUDY','NASHIK')
 if(free&&!scan&&studio.mode!=='Demand map'&&studio.mode!=='Energy')$('eyebrow').textContent=step?'CONCEPTUAL REDEVELOPMENT · '+years[Math.round(step)]:'PRESENT DAY · NASHIK'
 $('instructions').textContent=studio.mode==='Drone'?'WASD move · Q/E altitude · Drag to look':walking?'W/S walk · A/D turn · Drag to look':quick?'Quick view · reduced detail':studio.mode==='Energy'?'Virtual energy network · '+h.h+':00 IST':step&&confidence?'Future architecture is conceptual':''
 if(free&&!step&&selected>=0&&!walking&&!scan&&studio.mode!=='Energy')$('caption').textContent='MAPPED LOCATION · OSM '+data.places[selected][1]
 if(free&&step&&selected>=0&&!walking&&!scan&&studio.mode!=='Energy')$('caption').textContent=['HERITAGE QUARTER','GODAVARI PROMENADE','RESEARCH & MIXED USE','GARDEN RESIDENCES','SMART INDUSTRY','CLEAN MANUFACTURING','PROPOSED METRO','CITYON HEADQUARTERS'][selected]||'STUDY AREA · BASE GEOMETRY'
  if(!classic){
 $('edition').textContent=(step?'CONCEPT '+years[Math.round(step)]:'2026')+'  /  PROVISIONAL EXTENT'
 const tag=extended&&progress<.052?'Nashik 2050':selected===1?'Godavari · Ramkund':selected>=0?data.places[selected][0]:'Nashik'
 if(!flight&&$('filmTitle').textContent!==tag){
 $('filmTitle').textContent=tag
 $('filmTitle').dataset.cue=tag==='Nashik 2050'?'Scroll to travel':walking?'W / S to walk   ·   Drag to look':''
 $('filmTitle').getAnimations().forEach(a=>a.cancel())
 $('filmTitle').style.animation='none';void $('filmTitle').offsetWidth
 $('filmTitle').style.animation='trace 3.1s both'
 }
 }
 listen(camera,weather,selected,traffic)
 reflect(r,now,!scan&&!quick&&!classic&&!comparing&&r<395,night,dusk)
 renderer.render(scene,camera)
 frame++
 Object.assign(window,{cityState:{graphics,quality,geometryCount:renderer.info.memory.geometries,step,mode:studio.mode,weather,traffic,engineering,h,simulationMs:studio.ms,textureCount:renderer.info.memory.textures,frame,pose:[...pose],position:camera.position.toArray(),progress,busy:busy()||!!flight,confidence,free,walking,selected,ratio,visible:Object.values(layers).map(l=>l.visible),triangles:renderer.info.render.triangles,draws:renderer.info.render.calls}})
 if(quality==='High'&&now-last>45&&now-last<250&&++slow>15&&ratio>.8){ratio=Math.max(.8,ratio-.25);renderer.setPixelRatio(ratio);slow=0;dirty=true}
 last=now
}
document.addEventListener('visibilitychange',()=>dirty=true)
$('load').remove();change('Game Mode');requestAnimationFrame(tick)
