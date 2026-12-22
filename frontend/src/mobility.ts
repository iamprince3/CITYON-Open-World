import * as T from 'three'
import {dispose,lamp,type Plan} from './design'
import {autoRickshaw} from './auto'
import {car,walker} from './assets'
import {corridor,driveControl,driver,type Ground} from './corridor'
import {streets,walkable,falloff} from './streets'
export {driveControl}
const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const gradient=falloff()
const contact=new T.MeshBasicMaterial({color:0x0e0c08,map:gradient,transparent:true,opacity:.74,depthWrite:false})
const beam=new T.MeshBasicMaterial({color:0xffe6b7,map:gradient,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
const shade=(root:T.Object3D,l:number,w:number)=>{
 const mesh=new T.Mesh(flat,contact)
 mesh.position.y=.022;mesh.scale.set(l,1,w);root.add(mesh)
}
const step=1/60,clamp=T.MathUtils.clamp
import {obstacle} from './v10'
export function mobility(plan:Plan,ground:Ground,id:number){
 const group=new T.Group(),route=corridor(plan,ground,id),{length,w,at,stop}=route
 const road=streets(route),player=driver(route)
 group.add(road.group)
 function vehicle(kind:number,i:number){
  const o=kind===5?autoRickshaw():car(kind,i),data=o.userData
  data.length??=kind===1?10.3:kind===2?15:kind===3?5.9:4.7
  data.width??=kind?2.4:2.01
  shade(o,data.length*1.4,data.width*1.6)
  if(kind!==2){
   const pool=new T.Mesh(flat,beam)
   pool.position.set(data.length*.5+2.35,.027,0);pool.scale.set(7.2,1,kind===4?2.15:3.74)
   o.add(pool)
  }
  group.add(o)
  return o
 }
 function place(o:T.Object3D,m:number,offset:number,sign:number,travel:number,lift=0,turn=0,control=0){
  const wheels:T.Object3D[]=o.userData.wheels
  const span=Math.max(...wheels.map(w=>Math.abs(w.position.x)))
  const {p}=at(m,offset,lift),front=at(m+sign*span,offset),rear=at(m-sign*span,offset)
  const angle=-Math.atan2(front.p.z-rear.p.z,front.p.x-rear.p.x)+turn
  const delta=front.a-rear.a
  const steer=clamp(Math.atan2(Math.sin(delta),Math.cos(delta))+control,-.55,.55)
  // Two terrain gradients taken at the axle contacts. Positive local Z is right.
  const c=Math.cos(angle),s=Math.sin(angle)
  let height=0,pitch=0,roll=0,right2=0,front2=0
  for(const wheel of wheels){
   const {x,z}=wheel.position
   const y=ground(p.x+x*c+z*s,p.z-x*s+z*c)+.385+lift
   height+=y;pitch+=x*(y-p.y);roll-=z*(y-p.y);right2+=z*z;front2+=x*x
   wheel.rotation.set(0,x>0?steer:0,-travel/wheel.position.y,'YXZ')
  }
  const slope=Math.atan(pitch/(front2||1))
  o.position.set(p.x,height/wheels.length,p.z);o.rotation.set(Math.atan(roll/(right2||1)),angle,slope,'YZX')
  return {type:o.name,m,offset,sign,angle,slope,steer,travel,radius:wheels[0].position.y,roll:wheels[0].rotation.z}
 }
 const parked=vehicle(0,0)
 const bayM=id===2?road.bayM:length*.475,bayOff=id===2?road.bayOff:-w*.5-2.84
 // Only the mapped College Road forecourt has a reserved off-road bay.
 parked.visible=id===2
 const parkedInfo=place(parked,bayM,bayOff,1,0,.139)
 const hero=vehicle(0,3)
 const train=id===6?vehicle(2,0):null
 const riders=train?Array.from({length:8},(_,i)=>{
  const rider=walker(i+1),{p,a}=at(length*.5-19+i*5.35,3.56+(i%2)*1.24,8.463)
  rider.position.copy(p);rider.rotation.y=a+Math.PI+(i%3-1)*.23
  shade(rider,1,.82);group.add(rider);return rider
 }):[]
 const fleet=Array.from({length:16},(_,i)=>{
  const narrow=w<6
  const kind=i%8===3?5:i%4===2||narrow&&i%2?4:i===0&&!narrow?1:i%4===1&&(id===4||id===5&&!narrow)?3:0
  const o=vehicle(kind,narrow?2+3*i:i)
  const sign=i%2===0?-1:1
  const offset=-sign*(w/4+(w>=8?.12:0))
  return {o,sign,offset,m:0,speed:0,travel:0,gap:0,goal:0,pass:false}
 })
 const people=Array.from({length:id===2?32:18},(_,i)=>{
  const person=walker(i)
  group.add(person);shade(person,1.12,.87)
  return person
 })
 function pedestrians(t:number){
  people.forEach((o,i)=>{
   const waiting=i<3,shopper=i>=22,dir=i%2===1?1:-1
   let pace=waiting?0:1.23
   if(i>=28){
    const spots=[[193.41,-7.26,.61],[194.12,-6.32,-2.58],[205.46,-9.08,-.83],[204.6,-8.47,2.26]]
    const [m,off,facing]=spots[i-28]
    const {p,a}=at(m,off,.081)
    o.position.copy(p);o.rotation.y=a+facing;pace=0
   }else if(shopper){
    const [x,z,a,,d]=plan.sites[[0,2,4,6,8,11][i-22]]
    const phase=t*.445+i*2.7,r=d*.5-.54+(1+Math.sin(phase))*2.21
    const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r
    const blend=T.MathUtils.smoothstep(r-d*.5,-.4,2.22)
    o.position.set(u,T.MathUtils.lerp(ground(x,z)+.475,ground(u,v)+.49,blend),v)
    o.rotation.y=a+Math.PI*T.MathUtils.smoothstep(-Math.cos(phase),-.12,.12)
    pace=Math.abs(Math.cos(phase))
   }else{
    const m=waiting?road.shelter+(i-1)*1.09:((length*.42+i*23.13+dir*t*pace)%length+length)%length
    const offset=waiting?-w*.5-2.21:dir*(w*.5+1.59)
    const {p,a}=at(m,offset,waiting?.099:road.top(m,offset))
    o.visible=walkable(id,Math.sign(offset),m,.52)
    o.position.copy(p)
    o.rotation.y=a+(waiting?.38*Math.sin(i*4):dir*Math.PI/2)
   }
   if(o.userData.pose)o.userData.pose(t+i*.86,pace)
   else o.userData.limbs.forEach((part:T.Group,k:number)=>part.rotation.x=Math.sin(t*5.92+i)*[1,-.71,-1,.71][k]*(waiting?.015:.33*pace))
  })
 }
 let elapsed=0,last=-1,time=0,count=-1,wasDriving=false,wasPlaying=false
 const color=()=>time%20>=13?2:time%20>=10.5?1:0
 function update(t:number,density:number,phase:number){
  const driving=driveControl.active&&id===2
  player.toggle(driving)
  const dt=last<0?0:clamp(t-last,0,.16)
  last=t;elapsed+=dt
  const n=obstacle.racing||obstacle.track&&id===0?0:Math.min(Math.floor(length/14),Math.round(16*density/100)),v=10/(1+2*(density/100)**2)
  const traffic=fleet.filter((f,i)=>f.o.visible=i<n&&(!driving||f.sign<0))
  if(n!==count||driving!==wasDriving||wasPlaying!==obstacle.active){
   wasPlaying=obstacle.active
   count=n;wasDriving=driving
   for(const sign of [-1,1]){
    const lane=traffic.filter(f=>f.sign===sign)
    lane.forEach((f,i)=>{
     // Stagger arrivals in opposing lanes so the first red catches
     // an approaching vehicle at the default density on College Road.
     const stagger=id===2?(sign>0?.58:.95):(sign>0?.37:.69)
     const d=(i+stagger)*length/lane.length
     f.m=sign>0?d:length-d
     if(obstacle.active){
      const p=at(f.m,f.offset).p
      if(Math.hypot(p.x-obstacle.x,p.z-obstacle.z)<8)f.m=(f.m-sign*10+length)%length
     }
     f.speed=v;f.travel=0;f.pass=false
    })
   }
  }
  // Bounded accumulator at 60 Hz. Project all leader gaps before advancing
  // any vehicle so results do not depend on fleet iteration order.
  while(elapsed>=step){
   time+=step;elapsed-=step
   if(driving)player.steering(step,color())
   for(const f of traffic){
    let gap=length
    const limit=(stop-f.m)*f.sign-4.45-f.o.userData.length/2
    if(color()===0||limit<0)f.pass=false
    else if(color()===1&&limit<f.speed*f.speed/7.4)f.pass=true
    if(color()&&!f.pass&&limit>=0)gap=limit
    for(const g of traffic)if(g!==f&&g.sign===f.sign){
     const delta=((g.m-f.m)*f.sign+length)%length
     gap=Math.min(gap,delta-(g.o.userData.length+f.o.userData.length)*.5-1.95)
    }
    if(obstacle.active){
     const {p,a}=at(f.m,f.offset)
     for(const [X,Z,r] of [[obstacle.x,obstacle.z,5.3],[obstacle.peopleX,obstacle.peopleZ,.45]]){
      const dx=X-p.x,dz=Z-p.z,d=(dx*Math.cos(a)-dz*Math.sin(a))*f.sign
      if(d>0&&d<26&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<(r>1?1.99:1.32))gap=Math.min(gap,d-r-f.o.userData.length*.5-1)
     }
    }
    f.gap=Math.max(0,gap)
    const delta=at(f.m+4*f.sign).a-at(f.m-4*f.sign).a
    const turnSpeed=Math.sqrt(16/(.005+Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))))
    f.goal=Math.min(v,turnSpeed,Math.sqrt(5.25*f.gap))
   }
   for(const f of traffic){
    const old=at(f.m,f.offset).p
    const unit=at(f.m+.25*f.sign,f.offset).p.distanceTo(old)*4
    f.speed=clamp(f.goal,Math.max(0,f.speed-step*4.15),f.speed+step*2.1)
    const advance=Math.min(f.gap,f.speed*step/Math.max(.6,unit))
    if(advance===f.gap)f.speed=0
    f.m+=f.sign*advance
    f.travel+=at(f.m,f.offset).p.distanceTo(old)
    if(f.m<0)f.m+=length
    if(f.m>=length)f.m-=length
   }
  }
  const night=lamp.emissiveIntensity/2.3
  beam.opacity=.54*night
  road.update(color(),night)
  pedestrians(time)
  const sources=traffic.map(f=>({p:f.o.position,speed:f.speed}))
  const motion=traffic.map(f=>({...place(f.o,f.m,f.offset,f.sign,f.travel),speed:f.speed,gap:f.gap}))
  if(train){
   // Station service shuttles between two on-viaduct limits. A smooth
   // approach and dwell replace an airborne jump between track ends.
   const leg=Math.floor(time/14)%4,progress=clamp(time%14/11,0,1)
   const half=length*.5,stops=[13,half,length-13,half,13]
   const m=T.MathUtils.lerp(stops[leg],stops[leg+1],progress*progress*(3-2*progress))
   const speed=(half-13)*6*progress*(1-progress)/11
   place(train,m,0,1,m-13,8.4)
   riders.forEach((person,i)=>person.userData.pose?.(time+i,0))
   sources.push({p:train.position,speed})
  }
  hero.visible=driving
  const state=driving?player.view(dt):null
  const driverState=state&&{...place(hero,state.m,state.offset,1,state.travel,0,state.turn,state.steer),speed:state.speed}
  if(state)sources.unshift({p:hero.position,speed:Math.abs(state.speed)})
  return {person:people[1].position,bay:parked.position,angle:parkedInfo.angle,source:sources[0]?.p||parked.position,
   speed:sources[0]?.speed||0,count:traffic.length+(driving?1:0),minutes:length/v/60,congestion:1-v/10,
   kWh:(length/1000)*(n?.18*(n-1)+1.15:0),length,phase,sources,motion,red:color()===2,driver:driverState,
   pedestrian:people[4].position,time}
 }
 return {group,update,clear(){
  player.toggle(false)
  for(const o of [...fleet.map(f=>f.o),...people,...riders,hero,train,parked])o?.userData.paint.dispose()
  dispose(group);road.clear()
 }}
}
