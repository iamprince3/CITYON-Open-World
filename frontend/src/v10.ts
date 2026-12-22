import * as T from 'three'
import {bike} from './rider'
import {asset} from './assets'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const {sin,cos,abs}=Math,{clamp,damp}=T.MathUtils
export const obstacle={racing:false,track:false,active:false,x:0,z:0,peopleX:0,peopleZ:0}
function model(id:string,name:string,mass:number,torque:number,limit:number,pitch:number,base:number,width:number,height:number,tank:number,color:number,power='petrol'){
 return {id,name,mass,torque,limit,pitch,wheelbase:base,width,height,tank,color,power,two:base<2,ratios:[3.15,2.18,1.56,1.17,.96,.78,.65],radius:.35}
}
export const fleet=[
 model('astra','Astra V10',1580,510,86,1,2.68,1,1,80,0xb41622),
 model('soma','Soma V12',1720,721,93,1.2,2.83,1.04,1.025,88,0x12476a),
 model('krait','Krait TT V8',1440,754,90,.8,2.71,1.03,.97,74,0xde7432),
 model('vayu','Vayu Six',1340,406,79,.64,2.52,.975,1.09,68,0x9aa5ae),
 model('arc','Arc Clubsport',998,338,75,.52,2.42,.96,.956,54,0xeac343),
 model('ion','Ion GT',1850,816,82,.24,2.82,1,1.06,93,0x318480,'electric'),
 model('flux','Flux E',289,119,59,.31,1.414,.5,1,21,0x268d96,'electric'),
 model('dart','Dart 950',271,94,70,.53,1.414,.5,1,17,0xc52b28),
 model('velo','Velo Road',86,16,13,0,1.08,.36,1,0,0xee8844,'pedal')
]
export function buildV10(spec=fleet[0]){
 const car=new T.Group(),shell=new T.Group()
 car.add(shell)
 function mat(color:number,metalness=.1,roughness=.46){return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})}
 const paint=new T.MeshPhysicalMaterial({color:spec.color,clearcoat:1,metalness:.51,roughness:.23,side:T.DoubleSide}),trim=mat(0x161b21,.35),hide=mat(0x29262a),silver=mat(0xabb2ba,.8,.24),red=mat(0xa10909),led=mat(0xdafaff),glass=mat(0x355062,.46,.13)
 glass.transparent=true;glass.opacity=.29;glass.depthWrite=false
 const carbon=document.createElement('canvas');carbon.width=carbon.height=16
 const weave=carbon.getContext('2d')!
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){weave.fillStyle=(i+j)%4<2?'#aaaeb1':'#64686e';weave.fillRect(i*4,j*4,4,4)}
 trim.map=new T.CanvasTexture(carbon);trim.map.wrapS=trim.map.wrapT=T.RepeatWrapping;trim.map.repeat.set(18,10)
 function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,parent:T.Object3D=shell){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);o.castShadow=m!==glass;o.receiveShadow=true;return o}
 function box(m:T.Material,x:number,y:number,z:number,l:number,h:number,w:number,r=.01,parent:T.Object3D=shell){return mesh(new RoundedBoxGeometry(l,h,w,2,r),m,x,y,z,parent)}
 function strip(m:T.Material,rows:number[][],parent:T.Object3D=shell){
 const g=new T.BufferGeometry(),index:number[]=[]
 for(let i=2;i<rows.length;i+=2)index.push(i-2,i-1,i,i,i-1,i+1)
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(),3));g.setIndex(index);g.computeVertexNormals();return mesh(g,m,0,0,0,parent)}
 const profile=[[-2.24,.88,.81],[-2.04,.979,.88],[-1.4,1,.91],[-.75,.963,.845],[0,.924,.76],[.85,.95,.728],[1.39,.98,.831],[1.86,.945,.686],[2.26,.82,.46]]
 const wheels:T.Object3D[]=[],door=new T.Group();shell.add(door);door.position.set(.7,.38,-.934)
 box(trim,0,.145,0,4.39,.11,1.66,.045)
 box(trim,0,.4,0,1.87,.51,.43,.08)
 for(const s of [-1,1]){
 for(const f of [-1,1]){
 const w=asset('Wheel');w.position.set(f*1.34,.35,s*.847);w.rotation.order='YXZ';car.add(w);wheels.push(w)
 if(!spec.two)box(red,f*1.34-.165,.35,s*.919,.085,.23,.053,.025,car)
 for(let i=0;i<40;i++){const t=i*Math.PI/20
 box(trim,0,.348*cos(t),.0,.013,.005,.17,.001,w).position.x=.348*sin(t)
 w.children[w.children.length-1].rotation.z=-t}
 }
 for(let band=0;band<3;band++){
 const rows:number[][]=[]
 for(let j=0;j<=144;j++){
 const x=-2.24+4.5*j/144
 const i=Math.max(1,profile.findIndex(p=>p[0]>=x-1e-6)),p=profile[i-1],q=profile[i],t=(x-p[0])/(q[0]-p[0]),w=p[1]+t*(q[1]-p[1]),h=p[2]+t*(q[2]-p[2])
 const dx=abs(abs(x)-1.34),bottom=dx<.386?.345+Math.sqrt(.386**2-dx**2):.16
 const path=[[x,bottom,s*(w-.045)],[x,Math.max(bottom,h-.094),s*w],[x,h,s*(w-.11)],[x,h-.061,0]]
 if((band===0&&x>-.64&&x<.7)||(band===2&&x>-.84&&x<.93)){if(rows.length){strip(paint,rows.splice(0))}continue}
 rows.push(path[band],path[band+1])
 }
 if(rows.length)strip(paint,rows)
 }
 const parent=s<0?door:shell
 const dx=s<0?-.7:0,dy=s<0?-.38:0,dz=s<0?.934:0
 box(paint,dx,.425+dy,s*.888+dz,1.355,.52,.091,.04,parent)
 box(trim,dx-.48,.605+dy,s*.94+dz,.16,.022,.015,.007,parent)
 strip(glass,[[-.65+dx,.68+dy,s*.885+dz],[-.52+dx,1.133+dy,s*.649+dz],[.74+dx,.68+dy,s*.86+dz],[.14+dx,1.133+dy,s*.63+dz]],parent)
 box(paint,dx+.55,.79+dy,s*1.002+dz,.18,.092,.237,.045,parent)
 box(silver,dx+.463,.79+dy,s*1.06+dz,.014,.069,.118,.007,parent)
 box(trim,0,.152,s*.932,1.93,.078,.122,.02)
 strip(trim,[[-.93,.23,s*.965],[-.93,.727,s*.982],[-.64,.29,s*.949],[-.52,.63,s*.952]])
 box(trim,1.98,.609,s*.704,.44,.063,.28,.025).rotation.z=-.52
 for(const k of [-1,1])box(led,2.018,.616,s*(.704+k*.071),.4,.031,.041).rotation.z=-.51
 box(trim,2.257,.291,s*.58,.13,.195,.413,.025)
 for(let j=0;j<3;j++)box(trim,1.12+j*.078,.761+j*.014,s*.523,.041,.028,.26,.008)
 box(trim,2.27,.263,0,.135,.183,.59,.026)
 box(led,2.277,.475,s*.61,.022,.026,.356)
 box(hide,0,.482,s*.819,1.48,.41,.071,.032,parent===door?shell:parent).visible=s>0
 box(trim,.64,.544,s*.734,.36,.49,.179,.056)
 box(red,-2.23,.704,s*.505,.059,.052,.649,.023)
 if(spec.power==='petrol')mesh(new T.CylinderGeometry(.082,.082,.235,32),silver,-2.21,.31,s*.526).rotation.z=Math.PI/2
 if(spec.power==='petrol')mesh(new T.CircleGeometry(.068,32),trim,-2.33,.31,s*.526).rotation.y=-Math.PI/2
 box(hide,-.3,.372,s*.437,.557,.156,.49,.065)
 box(hide,-.554,.674,s*.437,.138,.739,.474,.065).rotation.z=.168
 box(paint,-.69,.931,s*.693,.21,.51,.128,.046).rotation.z=-.42
 strip(paint,[[.13,1.167,s*.65],[.13,1.167,s*.59],[.94,.701,s*.882],[.94,.701,s*.81]])
 }
 box(trim,-2.173,.481,0,.158,.44,1.713,.063)
 box(trim,2.16,.269,0,.182,.241,1.634,.045)
 box(paint,2.21,.406,0,.092,.103,1.634,.04)
 box(trim,-.18,.155,0,1.78,.061,1.79)
 box(trim,-.76,.53,0,.16,.689,1.57,.06)
 box(trim,2.18,.118,0,.247,.043,1.78)
 for(let i=-6;i<=6;i++)box(trim,-2.199,.185,i*.12,.21,.15,.022)
 for(let i=0;i<10;i++)box(trim,-1.98+i*.118,.864,0,.074,.044,1.29).rotation.z=.17
 box(paint,-.231,1.16,0,.823,.069,1.329,.034)
 strip(glass,[[.15,1.146,-.63],[.942,.682,-.847],[.15,1.146,.63],[.942,.682,.847]])
 strip(trim,[[-.615,1.15,-.678],[-1.2,.834,-.837],[-.615,1.15,.678],[-1.2,.834,.837]])
 box(hide,.734,.611,0,.733,.226,1.748,.055)
 const steer=new T.Group();shell.add(steer);steer.position.set(.256,.67,-.42)
 mesh(new T.TorusGeometry(.159,.019,12,48),trim,0,0,0,steer).rotation.y=Math.PI/2
 box(silver,0,0,0,.026,.033,.305,.008,steer);box(trim,0,-.027,0,.072,.105,.123,.03,steer)
 const dash=document.createElement('canvas');dash.width=512;dash.height=192
 const c=dash.getContext('2d')!,tex=new T.CanvasTexture(dash);tex.colorSpace=T.SRGBColorSpace
 mesh(new T.PlaneGeometry(.436,.163),new T.MeshBasicMaterial({map:tex}),.418,.829,-.42).rotation.y=-Math.PI/2
 const pedals=[-.55,-.35].map(z=>box(silver,.78,.287,z,.042,.115,.053))
 const blade=new T.Group();shell.add(blade);blade.position.set(.919,.694,-.3);blade.rotation.order="ZXY";blade.rotation.z=-.53
 box(trim,-.24,0,0,.48,.016,.014,.004,blade)
 const beam=new T.SpotLight(0xd9f4ff,60,35,.54,.6,1.4);beam.position.set(2.3,.53,0);beam.target.position.set(16,0,0);shell.add(beam,beam.target)
 const cycle=spec.power==='pedal',electric=spec.power==='electric'
 if(!spec.two){
  // Individual body proportions, vent patterns and rear packages.
  car.scale.set(spec.wheelbase/2.68,spec.height,spec.width)
  for(const w of wheels){w.scale.x/=car.scale.x;w.scale.y/=car.scale.y;w.position.y=.35/car.scale.y}
  for(const s of [-1,1]){
   box(trim,-2.192,.484,s*.514,.134,.301,.674,.052)
   box(red,-2.27,.703,s*.493,.034,.027,.766,.013)
   strip(paint,[[-2.256,.75,s*.052],[-2.222,.83,s*.07],[-2.29,.756,s*.51],[-2.236,.855,s*.52],[-2.252,.79,s*.859],[-2.14,.859,s*.905]])
   strip(paint,[[-2.27,.694,s*.849],[-2.219,.667,s*.944],[-2.245,.388,s*.747],[-2.174,.35,s*.906],[-2.19,.22,s*.66],[-2.08,.21,s*.88]])
   strip(paint,[[-2.266,.626,s*.07],[-2.27,.524,s*.075],[-2.265,.618,s*.473],[-2.287,.566,s*.44],[-2.26,.665,s*.816],[-2.272,.627,s*.748]])
   box(trim,-2.266,.67,s*.46,.046,.114,.786,.032)
   for(let j=0;j<5;j++)box(silver,-2.269,.39+.03*j,s*.685,.014,.006,.17,.002)
   box(red,-2.29,.708,s*.492,.02,.026,.748,.01)
   box(red,-2.29,.679,s*.827,.025,.017,.086,.008).rotation.x=s*.76
   box(red,-2.29,.65,s*.633,.022,.013,.344,.006).rotation.x=-s*.04
   box(paint,-1.36,.961,s*.543,1.296,.078,.17,.036).rotation.z=.219
   box(trim,-2.18,.17,s*.515,.321,.044,.55,.019)
   if(['arc','krait'].includes(spec.id))box(trim,-1.96,1,s*.613,.087,.276,.036)
   if(['vayu','soma'].includes(spec.id))box(paint,-1.26,.931,s*.592,1.271,.149,.132,.06).rotation.z=.18
  }
  if(['arc','krait'].includes(spec.id))box(trim,-1.97,1.138,0,.288,.053,1.966,.025)
  box(trim,-2.257,.342,0,.091,.29,.735,.032)
  for(let j=-3;j<=3;j++)box(trim,-2.286,.183,j*.126,.192,.163,.021)
  box(silver,-2.284,.687,0,.029,.04,.106)
  if(electric)box(red,-2.27,.701,0,.019,.027,1.629)
 }
 const rider=spec.two?bike(car,paint,cycle,electric):null
 if(rider){
 shell.visible=false
 for(const w of wheels)w.visible=false
 wheels.splice(0,4,...rider.wheels)
 }
 let riderOn=false,leanTravel=0
 let speed=0,rpm=0,gear=1,turn=0,open=0,throttle=0
 const ratios=spec.ratios
 function update(dt:number,input:number,side:number,started:boolean,opening:boolean,wet:boolean,night:boolean,mode:number,time:number,grade:number,hand=false){
 const brake=hand||input*speed<-.05,grip=wet?.62:.99
 throttle=damp(throttle,started&&!brake?abs(input):0,[3,7,12][mode],dt)
 if(electric||cycle)gear=1
 else if(rpm>7400&&gear<7)gear++
 else if(rpm<3100&&gear>1)gear--
 const ratio=ratios[gear-1]*4.2
 rpm=damp(rpm,started?clamp(abs(speed)*ratio*60/(2*Math.PI*.35)+throttle*1450,880,8500):0,14,dt)
 if(cycle)rpm=Math.round(Math.max(0,speed)*15.47)
 if(electric)rpm=Math.round(abs(speed)*181)
 const torque=spec.torque*(cycle?1:electric?Math.min(1,22/Math.max(1,abs(speed))):1-.343*((rpm-5700)/5700)**2)
 const force=started&&!brake?Math.sign(input)*throttle*torque*(cycle?4:ratio)*.9/(spec.mass*spec.radius)*[.53,.84,1][mode]:0
 const drag=(hand?12:brake?10:!input?1.53:.16)+(cycle?.004:spec.two?.0009:.00032)*speed**2
 const acc=clamp(force-Math.sign(speed)*drag-(abs(speed)>.2?grade*9.81:0),-grip*9.81,grip*9.81)
 const next=speed+acc*dt
 speed=(hand&&abs(speed)<.15)||speed*next<0?0:clamp(next,spec.two?-2:-8,spec.limit)
 turn=damp(turn,side*Math.min(.55,Math.atan(grip*9.81*spec.wheelbase/(speed**2+.01)))*[.77,.91,1][mode],9,dt)
 if(rider){rider.animate(leanTravel,speed,turn,riderOn);leanTravel=0}
 open=damp(open,opening?1:0,6,dt);door.rotation.y=-open*1.05
 steer.rotation.x=-turn*5;pedals[0].rotation.z=brake?.48:0;pedals[1].rotation.z=throttle*.47
 shell.rotation.z=damp(shell.rotation.z,acc*.003,8,dt)
 shell.rotation.x=damp(shell.rotation.x,-(speed**2)*Math.tan(turn)*.0019,7,dt)
 for(const w of wheels)w.rotation.y=w.position.x>0?turn:0
 blade.rotation.y=wet&&started?1.4*sin(time*4)-.04:1.568
 led.emissive.setHex(started&&night?0xedffff:0);red.emissive.setHex(brake&&started?0xff0000:started?0x510000:0);beam.visible=started&&night
 c.fillStyle='#081119';c.fillRect(0,0,512,192)
 if(started){c.fillStyle='#71ffe4';c.fillRect(14,12,rpm/8500*480,13);c.font='bold 82px Arial';c.fillText(Math.round(abs(speed)*3.6)+'',26,111);c.fillText(speed<0?'R':gear+'',402,111);c.font='30px monospace';c.fillText('km/h    '+Math.round(rpm)+' RPM',30,163)}
 tex.needsUpdate=true
 return {wheelAngle:-leanTravel/.35,speed,rpm,gear,turn,throttle,brake,open}
 }
 return {car,paint,seat(on:boolean){riderOn=on},update,stop(){speed=rpm=turn=0;gear=1;throttle=0},suspension(i:number,lift:number){if(i>=wheels.length)return;wheels[i].position.y=damp(wheels[i].position.y,.35/car.scale.y+clamp(lift,-.13,.13),17,1/60)},roll(d:number){leanTravel+=d;for(const w of wheels)w.rotation.z-=d/.35}}
}
