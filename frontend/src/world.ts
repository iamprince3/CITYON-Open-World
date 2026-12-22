import * as T from 'three'
import {walker} from './assets'
import {corridor,type Ground} from './corridor'
import type {Plan} from './design'
import type {Data} from './city'
import {state} from './panel'
import './world.css'
import './racing.css'
import {competition,courses} from './events'
import {atlas} from './atlas'
import {Chassis} from './chassis'
import {cue,mix,engineSound} from './sound'
import {navigatorForRoads} from './roadControl'
import {buildV10,obstacle,fleet} from './v10'
const {sin,cos,hypot,abs}=Math,{clamp,damp}=T.MathUtils
function inside(p:number[],x:number,z:number,r:number){
 let hit=false
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
  const a=p[j],b=p[j+1],u=p[i]-a,v=p[i+1]-b
  if((b>z)!==(p[i+1]>z)&&x<a+(z-b)*u/v)hit=!hit
  const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
  if(hypot(x-a-u*t,z-b-v*t)<r)return true
 }
 return hit
}
function grid<A>(){
 const cells=new Map<number,A[]>()
 const key=(a:number,b:number)=>a*10000+b
 return {get:(x:number,z:number)=>cells.get(key(Math.floor(x/32),Math.floor(z/32)))||[],
 add(p:number[],v:A,pad=1){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(let i=0;i<p.length;i+=2){l=Math.min(l,p[i]);r=Math.max(r,p[i]);t=Math.min(t,p[i+1]);b=Math.max(b,p[i+1])}
 for(let i=Math.floor((l-pad)/32);i<=(r+pad)/32;i++)for(let j=Math.floor((t-pad)/32);j<=(b+pad)/32;j++){
 const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k)!.push(v)
 }
 }}
}
export function world(scene:T.Scene,data:Data,plans:Plan[],ground:Ground,within:(x:number,z:number)=>boolean,leave:()=>void){
 const walls=grid<[number[],number]>(),water=grid<number[]>(),roads=grid<number[]>()
 const hidden=new Set(plans.flatMap(p=>p.hide))
 for(const [p,,,,,id] of data.buildings)walls.add(p,[p,hidden.has(id)?-1:0])
 for(const [p] of data.water)water.add(p,p)
 for(const plan of plans)for(const [x,z,a,w,d] of plan.sites){
 const p=[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([s,t])=>[x+(s*w*cos(a)+t*d*sin(a))/2,z+(t*d*cos(a)-s*w*sin(a))/2])
 walls.add(p,[p,1],2)}
 const nav=navigatorForRoads()
 function lines(p:number[],w:number,h:number){
 for(let i=2;i<p.length;i+=2){
 const [a,b,c,d]=p.slice(i-2,i+2)
 const line=[a,b,c-a,d-b,w/2,h,p[0],p[1],p[p.length-2],p[p.length-1]];roads.add([a,b,c,d],line,w/2+4);if(h!==.385)nav.connect(line)
 }}
 for(const [p,w,br] of data.roads)lines(p,w,.24+br*1.5)
 for(const plan of plans)lines(plan.route.flat(),plan.width,.385)
 function surface(x:number,z:number){
 let y=0,lane=false
 for(const [a,b,u,v,w,h,l,m,n,o] of roads.get(x,z)){
 if(h===.385&&!state.step)continue
 const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1),d=hypot(x-a-t*u,z-b-t*v)
 if(d<=w){y=Math.max(y,h===1.74?.24+1.5*Math.min(1,hypot(a+t*u-l,b+t*v-m)/12,hypot(a+t*u-n,b+t*v-o)/12):h);lane=true}
 else if(h===.385&&d<w+2.5)y=Math.max(y,.514)
 }
 if(state.step&&z>-862&&z<-660&&abs(x-265-Math.max(0,z+790)*.175)<3)y=.8
 if(state.step&&x>=231&&x<=269&&abs(z+761)<1.8)y=.95+1.8*sin((x-231)*Math.PI/38)
 return {height:ground(x,z)+y,lane,wet:y<.7&&!lane&&water.get(x,z).some(p=>inside(p,x,z,.1))}
 }
 const blocked=(x:number,z:number,r=.34)=>walls.get(x,z).some(([p,n])=>(!n||n===(state.step?1:-1))&&inside(p,x,z,r+(n===1?.55:0)))
 const hero=walker(5);scene.add(hero);hero.visible=false
 const route=corridor(plans[0],ground,0),start=route.at(78,-4)
 let x=start.p.x,z=start.p.z,y=surface(x,z).height,yaw=start.a-Math.PI/2,pitch=.19,cam=0,active=false,paused=false,last=0,phase=0,vx=0,vz=0,range=4,fov=65,sens=.005,zoom=false
 const chassis=new Chassis(),race=competition(scene,ground)
 const bay=route.at(81,-1.27)
 let motor=buildV10(),auto=motor.car
 const pool=new Map([[fleet[0].id,motor]])
 scene.add(auto);auto.position.copy(bay.p);auto.rotation.order='YXZ';auto.rotation.y=bay.a
 hero.rotation.y=yaw+Math.PI
 let intro=0,visited=false
 const skip=document.createElement('button');skip.textContent='Skip opening  ›';skip.style.cssText='position:absolute;bottom:6%;left:45%'
 skip.onclick=()=>{intro=0;skip.hidden=true}
 let spec=fleet[0];const saveKey='cityon.nashik.game'
 let fuel=spec.tank,parking=true,lights=false,assist=false,district=0,leadX=0,leadZ=0,inspection=false
 let accumulator=0,pace=0,gravity=0,braking=false,gameTime=0,angleLag=0,travel=0
 let anchorX=x,anchorZ=z,exitSide=-1
 const nearTraffic=(u:number,v:number)=>((window as any).cityState?.traffic?.sources||[]).some(({p}:any)=>hypot(p.x-u,p.z-v)<1.55)
 function locate(){
 let dist=Infinity
 data.places.forEach(([, ,u,v],i)=>{const d=hypot(x-u,z-v);if(d<dist){district=i;dist=d}})
 }
 let riding=false,engine=false,doorTime=0,view=0,preset=0,job=0,question=false
 const stops=[75,80,85,90].map(m=>route.at(m,-4).p)
 const missions=['Inspect feeder','Compare storage','Inspect EV load','Review 2050']
 const station=new T.Group();scene.add(station)
 for(let i=0;i<3;i++){
 const post=new T.Mesh(new T.BoxGeometry(.39,1.31,.28),new T.MeshStandardMaterial({color:0x344749}))
 post.position.copy(route.at(75+i*5,-5).p);post.position.y+=.74;post.rotation.y=bay.a
 const display=new T.Mesh(new T.BoxGeometry(.405,.32,.29),new T.MeshStandardMaterial({color:0x86ffd6,emissive:0x237353}));display.position.y=.31;post.add(display);station.add(post)
 }
 const near=()=>hypot(x-auto.position.x,z-auto.position.z)
 function interact(){
 if(riding){if(abs(stats.speed)<.15&&doorTime<=0){engine=!engine;cue(engine?450:150,.35,true);say(engine?spec.name+' · ready':'Engine off')}return}
 if(job>=4){say('Field study complete');return}
 if(hypot(x-stops[job].x,z-stops[job].z)>3){say('Follow the amber marker');return}
 const [base,pv,bat]=state.bundle.results.map(r=>r.summary)
 const k=(n:number)=>n.toFixed(1)+' kWh'
 const tasks=[
 ['Training feeder · open relay · healthy load','Restore simulated supply','Leave disconnected',0],
 ['Grid imports · solar '+k(pv.grid)+' · storage '+k(bat.grid)+' · choose lower','Solar','Solar + storage',Number(bat.grid<pv.grid)],
 ['EV demand '+k(bat.ev)+' · delivered '+k(bat.evServed)+' · inspect charger','Shortfall','Demand met',Number(bat.evServed>=bat.ev-.001)],
 ['Compare mapped 2026 with proposed 2050 · which is conceptual?','2026','2050',1]]
 const [title,a,b,right]=tasks[job]
 question=true;keys.clear()
 const box=document.createElement('section');box.innerHTML='<b>SIMULATION / '+missions[job]+'</b><p>'+title+'</p>'
 if(job===3)state.step=0
 for(const [i,name] of [a,b].entries()){
 const btn=document.createElement('button');btn.textContent=String(name)
 btn.onclick=()=>{if(i===right){if(!job)(station.children[0].children[0] as T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>).material.emissive.setHex(0x00ff78)
 job++;cue(900,.31);say(job===1?'Relay closed · supply restored':job===4?'Study complete · baseline '+k(base.grid):'Confirmed · next marker')}
 else say('Check the readings and retry')
 state.step=3;question=false;box.remove()}
 box.append(btn)}
 root.append(box)
 }
 let stats=motor.update(0,0,0,false,false,false,false,0,0,0)
 const keys=new Set<string>(),root=document.createElement('div')
 root.id='play';root.hidden=true;document.body.append(root)
 root.innerHTML='<canvas width="320" height="320"></canvas><div id="strip"></div><div id="pad"></div><section hidden><h2>Nashik · Game Mode</h2>Arrows / WASD · Shift sprint · Ctrl jog<br>Drag to look · V camera · M map<br>E interact / ignition · F vehicle · B handling<br>Space parking brake · H horn · L lights<br>K lane assist · Esc pause<br><label>Lens <input type="range" min="45" max="90" value="65"></label><label>Look <input type="range" min="1" max="10" value="5"></label><div id="prefs"></div><button id="resumeGame">Resume</button><button id="saveDrive">Save game</button><button id="garage">Garage</button><button id="leaveGame" hidden>City Mode</button></section>'
 root.append(skip)
 const map=root.querySelector('canvas')!,ctx=map.getContext('2d')!,menu=root.querySelector('section')!,strip=root.querySelector<HTMLElement>('#strip')!,pad=root.querySelector<HTMLElement>('#pad')!
 const sliders=root.querySelectorAll('input')
 sliders[0].oninput=()=>fov=+sliders[0].value;sliders[1].oninput=()=>sens=+sliders[1].value*.001
 const gauge=document.createElement('div');gauge.id='gauge';root.append(gauge)
 const physical=new Set<string>()
 const aliases:Record<string,string>={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
 function clearInput(){physical.clear();keys.clear();braking=false}
 function pause(){paused=!paused;inspection=false;menu.hidden=!paused;clearInput();if(!paused)hidePanes()}
 const garage=document.createElement('div');garage.hidden=true
 garage.innerHTML='<label>Vehicle<select><option>'+spec.name+' · petrol</option></select></label><label>Recovery point<select><option>Panchavati</option><option>Nashik Road approach</option><option>College Road</option></select></label><button>Inspect 3D</button><button>Recover here</button><input title="Paint" type="color" id="paint"><button>Drive selected</button>'
 garage.id='garagePane';menu.append(garage)
 const vehicle=garage.querySelector('select')!,paint=garage.querySelector<HTMLInputElement>('#paint')!
 vehicle.id='fleet';vehicle.innerHTML=''
 fleet.forEach(v=>vehicle.add(new Option(v.name,v.id)))
 function choose(id:string){
 const choice=fleet.find(v=>v.id===id)
 if(!choice)return
 if(choice!==spec){
 const old=auto;old.visible=false;motor.stop()
 spec=choice
 if(!pool.has(id))pool.set(id,buildV10(choice))
 motor=pool.get(id)!;auto=motor.car;scene.add(auto)
 auto.position.copy(old.position);auto.rotation.copy(old.rotation);auto.visible=true
 chassis.reset();motor.stop();engine=false;parking=true;fuel=spec.tank;doorTime=0
 }
 vehicle.value=id;paint.value='#'+motor.paint.color.getHexString()
 }
 paint.value='#'+motor.paint.color.getHexString()
 vehicle.onchange=()=>choose(vehicle.value)
 paint.oninput=()=>motor.paint.color.set(paint.value)
 garage.querySelectorAll('button')[2].onclick=()=>driveNow()
 
 root.querySelector<HTMLElement>('#garage')!.onclick=()=>{if(race.active){say('Leave event before changing vehicle');return}hidePanes();garage.hidden=false}
 garage.querySelectorAll('button')[0].onclick=()=>{inspection=true;menu.hidden=true;strip.textContent='Drag to inspect · Esc to return';gauge.hidden=true}
 garage.querySelectorAll('button')[1].onclick=()=>{
 const index=garage.querySelectorAll('select')[1].selectedIndex
 const p=data.roads.find(r=>r[3]===219037487)![0]
 const a=-Math.atan2(p[3]-p[1],p[2]-p[0])
 const target=index===0?bay:index===2?corridor(plans[2],ground,2).at(115,-2.1):{a,p:new T.Vector3(p[0]+20*cos(a)-1.45*sin(a),0,p[1]-20*sin(a)-1.45*cos(a))}
 const u=target.p.x,v=target.p.z
 const safe=exitPoint(u,v,target.a)
 if(!safe||blocked(u,v,1.06)||surface(u,v).wet||!within(u,v)){say('No clear bay · choose another location');return}
 auto.position.set(u,surface(u,v).height,v);auto.rotation.set(0,target.a,0,'YXZ')
 x=safe[0];z=safe[1];y=surface(x,z).height;yaw=Math.atan2(x-u,z-v);pitch=.18;hero.rotation.y=yaw+Math.PI
 motor.stop();chassis.reset();vx=vz=gravity=doorTime=0;engine=riding=false;parking=true;assist=false;fuel=spec.tank;view=1;cam=0;garage.hidden=true;pause();say(spec.name+' · recovered · F to enter')
 }
 function exitPoint(u:number,v:number,a:number){
 for(const side of [-1,1])for(const shift of [-.72,0,1.2,-1.65]){
 const X=u+side*1.92*sin(a)+shift*cos(a),Z=v+side*1.92*cos(a)-shift*sin(a)
 const s=surface(X,Z)
 if(within(X,Z)&&!blocked(X,Z,.44)&&!nearTraffic(X,Z)&&!s.wet&&abs(s.height-surface(u,v).height)<.57){exitSide=side;return [X,Z]}
 }
 }
 function save(){
 if(!active||intro||question||doorTime>0||race.active)return false
 locate()
 try{
 const settings=Array.from(prefs.querySelectorAll('select,input')).map(e=>(e as HTMLInputElement).value)
 localStorage.setItem(saveKey,JSON.stringify({x,z,yaw,pitch,cam,view,range,job,district,settings,sens,fov,vehicle:spec.id,paint:paint.value,car:[auto.position.x,auto.position.z,auto.rotation.y],engine,lights,riding,fuel}))
 return true
 }catch{return false}
 }
 function load(){
 try{
 const s=JSON.parse(localStorage.getItem(saveKey)||'null')
 if(!s||!fleet.some(v=>v.id===s.vehicle)||!Array.isArray(s.car)||s.car.length!==3)return
 const [u,v,a]=s.car
 if(![s.x,s.z,s.yaw,s.pitch,s.range,s.fuel,s.sens,s.fov,...s.car].every(Number.isFinite)||![s.cam,s.view,s.job].every(Number.isInteger)||s.cam<0||s.cam>3||s.view<0||s.view>6||s.job<0||s.job>4)return
 if(!within(u,v)||!within(s.x,s.z)||blocked(u,v,1)||blocked(s.x,s.z)||surface(s.x,s.z).wet||!surface(u,v).lane||surface(u,v).wet)return
 if(!s.riding&&hypot(s.x-u,s.z-v)<1.25)return
 choose(s.vehicle);if(/^#[0-9a-f]{6}$/i.test(s.paint)){paint.value=s.paint;motor.paint.color.set(s.paint)}
 x=s.riding?u:s.x;z=s.riding?v:s.z;y=surface(x,z).height
 auto.position.set(u,surface(u,v).height,v);auto.rotation.set(0,a,0,'YXZ')
 yaw=s.yaw;pitch=clamp(s.pitch,-.58,1.18);range=clamp(s.range,2,10);hero.rotation.y=yaw+Math.PI
 lights=!!s.lights;engine=!!s.engine;riding=!!s.riding;cam=s.cam;view=s.view;job=s.job;fuel=clamp(s.fuel,0,spec.tank)
 fov=clamp(s.fov,45,90);sens=clamp(s.sens,.001,.01);sliders[0].value=String(fov);sliders[1].value=String(sens*1000)
 visited=true
 prefs.querySelectorAll<HTMLInputElement|HTMLSelectElement>('select,input').forEach((el,i)=>{
 const value=s.settings?.[i]
 if(typeof value!=='string'||(el instanceof HTMLSelectElement&&![...Array.from(el.options)].some(opt=>opt.value===value)))return
 el.value=value;el.dispatchEvent(new Event('input'))
 })
 }catch{}
 }
 root.querySelector<HTMLElement>('#saveDrive')!.onclick=e=>{(e.target as HTMLElement).textContent=save()?'Saved locally':'Finish interaction first'}
 window.addEventListener('pagehide',save)

 root.querySelector<HTMLElement>('#resumeGame')!.onclick=pause
 root.querySelector<HTMLElement>('#leaveGame')!.onclick=()=>{if(race.active)endRace();save();welcome.hidden=true;atlasUI.box.hidden=true;active=false;obstacle.track=false;obstacle.active=station.visible=auto.visible=hero.visible=false;engine=riding=false;motor.stop();engineSound(auto.position,0,0,false,0,false);root.hidden=true;document.body.classList.remove('playing');keys.clear();leave()}
 const prefs=root.querySelector<HTMLElement>('#prefs')!
 for(const id of ['light','quality','volume','environment']){
 const original=document.getElementById(id) as HTMLSelectElement
 const label=document.createElement('label'),copy=original.cloneNode(true) as HTMLSelectElement
 copy.id='game-'+id;copy.value=original.value;label.textContent=id;label.append(copy);prefs.append(label)
 copy.oninput=()=>{original.value=copy.value;original.dispatchEvent(new Event('input'));original.dispatchEvent(new Event('change'))}
 }
 for(const id of ['vehicle','interface'] as const){
 const label=document.createElement('label'),s=document.createElement('input');s.type='range';s.value=String(mix[id]*100);s.oninput=()=>mix[id]=+s.value/100;label.textContent=id;label.append(s);prefs.append(label)}
 const welcome=document.createElement('div');welcome.id='welcome'
 welcome.innerHTML='<small>YOUR VEHICLE</small><h2></h2><p>Arrows or WASD to move · F enter / exit<br>E ignition · Space brake · Esc menu</p><button>Explore on foot</button><button>Drive now</button>'
 root.append(welcome)
 const atlasUI=atlas(root,data,()=>[x,z,riding?auto.rotation.y-Math.PI/2:yaw,auto.position.x,auto.position.z],[[bay.p.x,bay.p.z],[4727,4963],[-2221,-538]],closeMap)
 const settings=document.createElement('div'),events=document.createElement('div')
 settings.id='settingsPanel';events.id='events';menu.append(settings,events)
 const title=menu.querySelector('h2')!
 while(title.nextSibling&&title.nextSibling!==root.querySelector('#resumeGame'))settings.append(title.nextSibling)
 title.textContent='Paused'
 function action(parent:HTMLElement,text:string,fn:()=>void){
 const btn=document.createElement('button');btn.textContent=text;btn.onclick=fn;parent.append(btn);return btn
 }
 function hidePanes(){garage.hidden=events.hidden=settings.hidden=true}
 const eventButton=action(menu,'Races',()=>{hidePanes();events.hidden=false})
 action(menu,'Map',openMap)
 action(menu,'Settings',()=>{hidePanes();settings.hidden=false})
 action(menu,'Exit game',()=>{if(race.active)endRace();save();welcome.hidden=false;menu.hidden=true;clearInput()})
 const navBar=document.createElement('div');navBar.className='gameNav'
 menu.insertBefore(navBar,title.nextSibling)
 for(const b of Array.from(menu.children))if(b.tagName==='BUTTON')navBar.append(b)
 const brief=action(navBar,'Return to free roam',endRace);brief.hidden=true
 const restart=action(navBar,'Restart race',()=>startRace(race.info(x,z).index));restart.hidden=true
 for(const [i,course] of courses.entries())action(events,course.kind+' · '+course.name,()=>startRace(i))
 hidePanes()
 let fromMenu=false
 function openMap(){fromMenu=paused;paused=true;menu.hidden=true;clearInput();atlasUI.open()}
 function closeMap(){atlasUI.box.hidden=true;paused=fromMenu;menu.hidden=!paused;clearInput()}
 function play(){welcome.hidden=true;menu.hidden=true;inspection=paused=false;clearInput();hidePanes();until=0}
 function driveNow(){
 play();riding=true;parking=true;doorTime=0;engine=true;view=1
 x=auto.position.x;z=auto.position.z;y=auto.position.y
 motor.stop();motor.seat(true);chassis.reset();cue(445,.22,true)
 say('↑ Accelerate    ·    V camera    ·    Esc races')
 }
 function walkNow(){
 if(riding){
 const p=exitPoint(auto.position.x,auto.position.z,auto.rotation.y)
 if(!p){say('No safe exit · drive to an open space');return}
 x=p[0];z=p[1];y=surface(x,z).height;yaw=Math.atan2(x-auto.position.x,z-auto.position.z)
 }
 play();riding=engine=false;motor.stop();motor.seat(false);doorTime=0
 }
 welcome.querySelectorAll('button')[0].onclick=walkNow
 welcome.querySelectorAll('button')[1].onclick=driveNow
 const results=document.createElement('div');results.id='results';results.hidden=true;root.append(results)
 let origin:number[]=[]
 function startRace(i:number){
 if(!race.active)origin=[x,y,z,auto.position.x,auto.position.y,auto.position.z,auto.rotation.y,+riding,fuel,+engine]
 const grid=race.start(i)
 auto.position.set(grid.x,surface(grid.x,grid.z).height,grid.z);auto.rotation.set(0,grid.yaw,0,'YXZ')
 preset=1;assist=false;results.hidden=true;restart.hidden=brief.hidden=false;fuel=spec.tank
 driveNow();until=0
 }
 function endRace(){
 if(race.active){
 race.stop();auto.position.set(origin[3],origin[4],origin[5]);auto.rotation.set(0,origin[6],0,'YXZ')
 x=origin[0];y=origin[1];z=origin[2];riding=!!origin[7];fuel=origin[8];engine=!!origin[9]
 motor.stop();chassis.reset();parking=true;doorTime=0
 }
 restart.hidden=brief.hidden=results.hidden=true;play()
 }
 function canEnter(){return !riding&&near()<5&&[.15,.35,.55,.75,.95].every(t=>!blocked(x+(auto.position.x-x)*t,z+(auto.position.z-z)*t,.2))}
 const sound=document.createElement('button'),soundControl=document.getElementById('sound')!
 sound.textContent=soundControl.textContent
 sound.onclick=()=>{soundControl.click();setTimeout(()=>sound.textContent=soundControl.textContent,150)};prefs.append(sound)
 let msg='',until=0
 function say(s:string){msg=s;until=performance.now()+2600}
 function press(k:string){
 if(!welcome.hidden){if(k==='enter')driveNow();if(k==='escape')walkNow();return}
 if(!results.hidden){if(k==='escape')endRace();return}
 if(!atlasUI.box.hidden){if(k==='escape'||k==='m')closeMap();return}
 if(intro){skip.click();return}
 if(question)return
 if(k==='escape'){if(inspection){inspection=false;menu.hidden=false;return}pause();return}
 if(paused)return
 if(k==='h'&&riding){cue(435,.42);cue(534,.37)}
 if(k==='l'&&riding){lights=!lights;say(lights?'Headlights on':'Headlights off')}
 if(k==='k'&&riding&&!race.active){assist=!assist;say(assist?'Lane assist · steer to override':'Manual steering')}
 if(k===' '&&riding){parking=!parking;if(parking)clearInput();cue(180,.18);say(parking?'Parking brake set':'Parking brake released')}
 if(k==='v'){if(riding)view=spec.two?(view===1?0:1):(view+1)%7;else cam=(cam+1)%4}
 if(race.active&&['b','k','f','e'].includes(k))return
 if(k==='b'&&riding){preset=(preset+1)%3;say(['Comfort','Sport','Track · simulated closed street'][preset])}
 if(k==='f'&&doorTime<=0){
 if(canEnter()){anchorX=x;anchorZ=z;riding=true;view=1;doorTime=1.15;clearInput();say(spec.name+' · E ignition')}
 else if(riding&&abs(stats.speed)<.12){
 const safe=exitPoint(auto.position.x,auto.position.z,auto.rotation.y)
 if(!safe){say('Exit blocked · reposition');return}
 parking=true;motor.stop();clearInput();x=safe[0];z=safe[1];y=surface(x,z).height;riding=false;doorTime=1.3;yaw=Math.atan2(x-auto.position.x,z-auto.position.z);pitch=.22;hero.rotation.y=yaw+Math.PI;vx=vz=0
 }else say(riding?'Stop before exiting':'Move closer to the orange V10')
 }
 if(k==='m')openMap()
 if(k==='e'&&doorTime<=0){if(canEnter())say('F — ENTER VEHICLE');else interact()}
 keys.add(k)
 }
 for(const [k,label] of Object.entries({a:'←',w:'↑',s:'↓',d:'→',shift:'Run',e:'E',f:'F',v:'V',m:'M',escape:'☰'})){
 const el=document.createElement('button');el.textContent=label;pad.append(el)
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);press(k)};el.onlostpointercapture=()=>keys.delete(k)
 }
 window.addEventListener('keydown',e=>{if(!active)return;e.stopImmediatePropagation();if(paused&&e.key!=='Escape'&&e.key!=='Enter'&&e.key.toLowerCase()!=='m')return;e.preventDefault();if(!e.repeat){const k=e.key.toLowerCase();physical.add(k);press(aliases[k]||k)}},true)
 window.addEventListener('keyup',e=>{const k=e.key.toLowerCase(),action=aliases[k]||k;physical.delete(k);if(![...physical].some(n=>(aliases[n]||n)===action))keys.delete(action)})
 window.addEventListener('blur',clearInput)
 document.addEventListener('visibilitychange',clearInput)
 let pointer=-1,px=0,py=0
 root.onpointerdown=e=>{if(e.target!==root||(paused&&!inspection))return;pointer=e.pointerId;root.setPointerCapture(pointer);px=e.clientX;py=e.clientY}
 root.onpointermove=e=>{if(e.pointerId!==pointer)return;yaw-=(e.clientX-px)*sens;pitch=clamp(pitch+(e.clientY-py)*sens,-.58,1.18);px=e.clientX;py=e.clientY}
 root.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=-1}
 root.onwheel=e=>{e.preventDefault();range=clamp(range+e.deltaY*.005,2,10)}
 const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
 let drawn=0
 function draw(now:number){
 if(now-drawn<120)return;drawn=now
 const scale=zoom?.42:2
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#10232bea';ctx.fillRect(0,0,320,320)
 ctx.translate(160,160);ctx.scale(scale,scale);ctx.translate(-x,-z)
 const seen=new Set<number[]>()
 for(let i=-160/scale;i<160/scale+32;i+=32)for(let j=-160/scale;j<160/scale+32;j+=32){
 for(const [list,col] of [[water.get(x+i,z+j),'#2982a2'],[roads.get(x+i,z+j),'#788d90']] as const)for(const p of list){
 if(seen.has(p))continue;seen.add(p);ctx.beginPath();ctx.moveTo(p[0],p[1])
 if(list===roads.get(x+i,z+j)){ctx.lineTo(p[0]+p[2],p[1]+p[3]);ctx.strokeStyle=col;ctx.lineWidth=p[4]*2;ctx.stroke()}
 else{for(let a=2;a<p.length;a+=2)ctx.lineTo(p[a],p[a+1]);ctx.fillStyle=col;ctx.fill()}
 }}
 for(const [pos,color] of [[auto.position,'#f86b34'],[stops[job],'#ffd666']] as const)if(pos){ctx.fillStyle=color;ctx.beginPath();ctx.arc(pos.x,pos.z,7/scale,0,7);ctx.fill()}
 atlasUI.route(ctx,scale,race.active?race.route:undefined)
 ctx.translate(x,z);ctx.scale(1/scale,1/scale);ctx.fillStyle='white';ctx.font='bold 22px Arial';ctx.fillText('N',-7,-128)
 ctx.rotate(riding?Math.PI/2-auto.rotation.y:-yaw);ctx.fillStyle='#85ffcc';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(-10,10);ctx.lineTo(10,10);ctx.fill()
 }
 function frame(now:number){
 if(intro){
 if(last&&now-last>100)intro+=now-last-80
 last=now
 const elapsed=Math.max(0,(now-intro)/1000)
 Object.assign(window,{openingTime:elapsed})
 if(elapsed<10){
 const path=[[289,-777,2900,.94,.71,49],[257,-772,205,.63,.21,55],[258,-759,48,.26,-.41,55],[386,-757,47,.32,-.64,61],[x,z,15,.24,yaw,65],[x,z,4,.19,yaw,65]]
 const i=Math.floor(elapsed/2),t=T.MathUtils.smootherstep(elapsed/2-i,0,1)
 hero.visible=true;hero.position.set(x,y,z);strip.textContent='Nashik    /    2050     ·     Concept study'
 return path[i].map((v,j)=>v+(path[i+1][j]-v)*t)
 }
 skip.click()
 }
 const elapsed=last?clamp((now-last)/1000,0,.2):0;last=now
 if(inspection){
 const u=auto.position.x+range*sin(yaw),v=auto.position.z+range*cos(yaw)
 return [u,v,0,pitch,yaw,fov,auto.position.y+.65+range*Math.tan(pitch)-ground(u,v)-1.89]
 }
 if(!paused&&!question)accumulator+=elapsed
 const dt=1/60,pos=auto.position
 let previousX=x,previousZ=z
 while(accumulator>=dt){
 accumulator-=dt;gameTime+=dt;previousX=x;previousZ=z
 doorTime=Math.max(0,doorTime-dt)
 const A=auto.rotation.y,wet=state.weather.includes('Rain')
 const contact=[-1,1].flatMap(s=>[-1,1].map(f=>surface(pos.x+spec.wheelbase*.5*f*cos(A)+s*(spec.two?0:.847)*sin(A),pos.z-spec.wheelbase*.5*f*sin(A)+s*(spec.two?0:.847)*cos(A)).height))
 const grade=(contact[1]+contact[3]-contact[0]-contact[2])/(2*spec.wheelbase)
 const bank=(contact[2]+contact[3]-contact[0]-contact[1])/3.388
 const deck=surface(pos.x,pos.z).height
 auto.rotation.x=damp(auto.rotation.x,-Math.atan(clamp(bank,-.18,.18)),12,dt)
 auto.rotation.z=damp(auto.rotation.z,Math.atan(clamp(grade,-.25,.25)),12,dt)
 contact.forEach((h,i)=>motor.suspension(i,h-deck-(i%2?1:-1)*grade*1.34-(i<2?-1:1)*bank*.847))
 const oldGear=stats.gear,oldOpen=stats.open
 race.tick(dt,x,z)
 motor.seat(riding&&doorTime<.41)
 const throttle=riding&&engine&&!race.locked&&doorTime===0?axis('w','s'):0
 if(throttle>0||throttle<0&&!braking&&abs(stats.speed)<.12)parking=false
 if(!keys.has('s'))braking=false
 if(throttle<0&&stats.speed>.15)braking=true
 const steer=riding&&!race.locked?axis('a','d'):0
 const correction=assist&&riding&&!steer&&stats.speed>0?nav.steering(roads.get(pos.x,pos.z),pos.x,pos.z,A,stats.speed):0
 if(engine&&spec.tank){fuel=Math.max(0,fuel-dt*(.00035+.013*stats.throttle*stats.rpm/8000));if(!fuel)engine=false}
 stats=motor.update(dt,throttle,steer||correction,engine,doorTime>.32,wet,lights||state.weather==='Night',preset,gameTime,grade,parking||braking&&stats.speed<=.15)

 if(spec.power==='pedal'&&Math.floor(travel*3)!==Math.floor((travel+abs(stats.speed)*dt)*3))cue(1280,.042,true)
 if(oldGear!==stats.gear)cue(130,.13)
 if(!spec.two&&(oldOpen<.1)!==(stats.open<.1))cue(800,.24,true)

 if(riding){
 const traffic=race.active?[]:(window as Window & {cityState?:{traffic?:{sources:{p:T.Vector3}[]}}}).cityState?.traffic?.sources||[]
 const motion=chassis.advance(dt,stats.speed,stats.turn,spec.wheelbase,spec.mass,wet,spec.two)
 let d=stats.speed*dt
 const sub=Math.ceil(abs(d)/.19)||1
 for(let i=0;i<sub;i++){
 const step=d/sub,angle=auto.rotation.y+motion.yaw/sub
 const u=pos.x+step*cos(angle)+motion.side/sub*sin(angle),v=pos.z-step*sin(angle)+motion.side/sub*cos(angle),s=surface(u,v)
 const collision=traffic.some(({p})=>{
 const lateral=abs((p.x-u)*sin(angle)+(p.z-v)*cos(angle))
 const ahead=((p.x-u)*cos(angle)-(p.z-v)*sin(angle))*Math.sign(step)
 return lateral<1.81&&ahead>0&&ahead<4.25&&abs(p.y-pos.y)<2
 })
 if(collision||(preset===2&&(v< -804||v> -707||u<390||u>415))||!s.lane||s.wet||abs(s.height-pos.y)>.53||!within(u,v)||[-.5,0,.5].some(f=>blocked(u+cos(angle)*f*spec.wheelbase,v-sin(angle)*f*spec.wheelbase,spec.width))){motor.stop();chassis.reset();stats.speed=0;break}
 auto.rotation.y=angle;pos.set(u,s.height,v);motor.roll(step);travel+=abs(step)
 }
 x=pos.x;z=pos.z;y=pos.y
 }
 if(preset===2&&(!riding||z< -804||z> -707||x<390||x>415))preset=0
 Object.assign(obstacle,{track:preset===2,active:true,x:pos.x,z:pos.z,peopleX:x,peopleZ:z})
 const a=axis('w','s'),b=axis('d','a'),speed=(doorTime?0:keys.has('shift')?6:keys.has('control')?3.25:1.78)/Math.max(1,hypot(a,b))
 vx=damp(vx,(b*cos(yaw)-a*sin(yaw))*speed,11,dt);vz=damp(vz,(-a*cos(yaw)-b*sin(yaw))*speed,11,dt)
 const ox=x,oz=z
 function move(u:number,v:number){
 const s=surface(u,v)
 if(!s.wet&&!blocked(u,v)&&!nearTraffic(u,v)&&within(u,v)&&s.height-y<.61&&y-s.height<2){x=u;z=v}}
 if(!riding){
 const clear=(u:number,v:number)=>abs((u-pos.x)*cos(A)-(v-pos.z)*sin(A))>2.52||abs((u-pos.x)*sin(A)+(v-pos.z)*cos(A))>1.28
 if(clear(x+vx*dt,z))move(x+vx*dt,z)
 if(clear(x,z+vz*dt))move(x,z+vz*dt)
 }
 if(!riding){const floor=surface(x,z).height;gravity-=9.81*dt;y=Math.max(y+gravity*dt,floor);if(y<=floor)gravity=0}
 const dist=hypot(x-ox,z-oz);pace=damp(pace,dist/dt,17,dt)
 if(pace>.05)hero.rotation.y+=Math.atan2(sin(Math.atan2(x-ox,z-oz)-hero.rotation.y),cos(Math.atan2(x-ox,z-oz)-hero.rotation.y))*(1-Math.exp(-dt*16))
 if(Math.floor(phase/Math.PI)!==Math.floor((phase+dist*4.45)/Math.PI))cue(wet?2200:surface(x,z).lane?800:480,.141,true)
 phase+=dist*4.45
 angleLag=damp(angleLag,stats.turn*stats.speed*.064,5,dt)
 }
 const A=auto.rotation.y,blend=accumulator/dt
 engineSound(pos,paused?0:spec.power==='pedal'?0:stats.rpm*spec.pitch,stats.throttle,riding&&!view,paused?0:stats.speed,stats.brake)
 locate()
 leadX=riding?cos(A)*stats.speed*2.6:vx*2;leadZ=riding?-sin(A)*stats.speed*2.6:vz*2
 hero.position.set(T.MathUtils.lerp(previousX,x,blend),y,T.MathUtils.lerp(previousZ,z,blend))
 hero.userData.pose(pace>.05?(phase-5*2.167)/(3.4+pace*1.86):gameTime,pace)
 if(doorTime){
 const t=T.MathUtils.smoothstep(riding?1.45-doorTime:doorTime,.15,1.22)
 hero.position.set(T.MathUtils.lerp(riding?anchorX:x,pos.x-.32*sin(A),t),T.MathUtils.lerp(surface(riding?anchorX:x,riding?anchorZ:z).height,pos.y-.24,t),T.MathUtils.lerp(riding?anchorZ:z,pos.z-.32*cos(A),t))
 hero.children[0].rotation.x=t*.6
 }else hero.children[0].rotation.x=0
 const side=cam===2?.42:0,reach=[range,0,2.1,range*1.6][cam]
 let X=x,Z=z,Y=y+(cam===1?1.59:1.28)
 for(let i=1;i<=32&&reach;i++){
 const t=i/32,u=x+(sin(yaw)*reach*cos(pitch)+side*cos(yaw))*t,v=z+(cos(yaw)*reach*cos(pitch)-side*sin(yaw))*t
 if(blocked(u,v,.21))break
 X=u;Z=v;Y=Math.max(surface(u,v).height+.34,y+1.28+reach*sin(pitch)*t)
 }
 hero.visible=doorTime>0?doorTime<(riding?2:1)&&(!riding||doorTime>.46):hypot(x-X,z-Z)>.65
 draw(now)
 strip.textContent=now<until?msg:['Follow','First person','Shoulder','Orbit'][cam]+'   ·   V camera   ·   Esc menu'
 const status=paused?'PAUSED':doorTime>0?(riding?'ENTERING_VEHICLE':'EXITING_VEHICLE'):!riding?'ON_FOOT':parking?'PARKED':'DRIVING'
 gauge.hidden=!riding
 if(riding){
 gauge.style.setProperty('--rev',Math.min(265,stats.rpm/8500*265)+'deg')
 gauge.innerHTML='<strong>'+Math.round(abs(stats.speed)*3.6)+'</strong><small>km/h</small><b>'+(parking?'P':stats.speed<0?'R':stats.gear)+'</b><small>'+Math.round(stats.rpm)+' RPM</small><small>'+(spec.tank?fuel.toFixed(1)+(spec.power==='electric'?' kWh':' L'):'PEDAL')+'</small>'
 }
 Object.assign(window,{gameState:{race:race.info(x,z),vehicle:spec.id,status,parking,assist,travel,district,car:[pos.x,pos.z,A],fuel,x,y,z,cam,paused,pace,job,riding,engine,view,doorTime,...stats}})
 if(now>=until)strip.textContent=canEnter()?'F — ENTER VEHICLE   /   '+spec.name:atlasUI.guidance()||(job<4&&hypot(x-stops[job].x,z-stops[job].z)<3?'E · '+missions[job]:data.places[district][0]+'  ·  '+spec.name+' '+Math.round(near())+' m')
 strip.hidden=!welcome.hidden||paused&&!inspection
 if(riding){
 hero.visible=doorTime>.46
 const names=['Cockpit','Chase','Hood','Wheel','Side','Rear','Orbit']
 if(now>=until)strip.textContent=doorTime?'Entering '+spec.name:engine?(atlasUI.guidance()||data.places[district][0])+' · '+['Comfort','Sport','Track'][preset]+' · '+names[view]+(assist?' · Assist':''):'E ignition   /   F exit   /   V camera'
 if(race.active){
 const r=race.info(x,z)
 strip.textContent=r.elapsed<0?String(Math.ceil(-r.elapsed)):r.elapsed.toFixed(2)+' s   ·   Lap '+r.lap+'/'+r.total+'   ·   Gate '+Math.min(r.checkpoint,r.count)+'/'+r.count+'   ·   '+r.place
 if(r.finished&&results.hidden){
 paused=true;clearInput();results.hidden=false
 results.innerHTML='<small>FINISH　 /　 '+r.place+'</small><h2>'+r.time.toFixed(3)+' s</h2><p>Best '+r.best.toFixed(3)+' s　 ·　 Laps '+r.laps.map(t=>t.toFixed(2)).join(' / ')+'</p>'
 action(results,'Restart race',()=>startRace(r.index));action(results,'Free roam',endRace)
 }
 }
 const poses=[[-.16,.975,-.42,0,.174],[-4.94-Math.min(1.15,abs(stats.speed)*.043),1.78+abs(stats.speed)*.01,angleLag,-angleLag*.21,.128],[1.04,.942,0,0,.09],[1.82,.42,-1.85,-2.07,.04],[0,1.29,-3.95,-Math.PI/2,.135],[-5.8,1.2,1.12,.21,.105],[5*sin(yaw),1.85,5*cos(yaw),Math.PI/2+yaw,.22]]
 let [u,h,v,rot,tilt]=poses[doorTime>.4?4:view]
 if(spec.two&&view===0){u=.27;v=0;h=1.53;tilt=.132}
 if(doorTime>2.55){const angle=doorTime-.84;u=4.1*sin(angle);v=4.1*cos(angle);rot=Math.PI/2+angle}
 const U=T.MathUtils.lerp(previousX,x,blend)+cos(A)*u+sin(A)*v,V=T.MathUtils.lerp(previousZ,z,blend)-sin(A)*u+cos(A)*v
 if([.25,.5,.75,1].some(t=>blocked(x+t*(U-x),z+t*(V-z),.18)))return [x,z,0,.1,A-Math.PI/2,76,y+.97-ground(x,z)-1.89]
 return [U,V,0,tilt-auto.rotation.z,A-Math.PI/2+rot,view===0&&!doorTime?78:view===1?fov*.84:fov,y+h-ground(U,V)-1.89]
 }
 return [X,Z,0,pitch,yaw,fov,Y-ground(X,Z)-1.89]
 }
 return {get active(){return active},get seconds(){return gameTime},get district(){return district},get leadX(){return leadX},get leadZ(){return leadZ},start(){sound.textContent=soundControl.textContent;last=0;accumulator=0;clearInput();doorTime=vx=vz=0;parking=true;load();intro=0;skip.hidden=true;visited=true;station.visible=auto.visible=active=true;Object.assign(obstacle,{active:true,x:auto.position.x,z:auto.position.z,peopleX:x,peopleZ:z});paused=true;menu.hidden=true;root.hidden=false;welcome.hidden=false;welcome.querySelector('h2')!.textContent=spec.name;document.body.classList.add('playing');locate();say(data.places[district][0]+'   /   '+(riding?'Parked · Up to drive':'Arrows to move · Drag to look')+' · Esc menu')},frame}
}
