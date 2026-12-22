import * as T from 'three'
import type {Plan} from './design'
const {clamp}=T.MathUtils
export type Ground=(x:number,z:number)=>number
// Chainage is measured on the original projected OSM polyline. Quadratic
// fillets either side of each vertex remove yaw discontinuities without
// displacing straight sections. Positive offset lies on the right (+Z).
export function corridor(plan:Plan,ground:Ground,id:number) {
 const nodes=plan.route,segments:{x:number,z:number,u:number,v:number,d:number,start:number,end:number}[]=[]
 let length=0
 for(let i=1;i<nodes.length;i++){
  const [x,z]=nodes[i-1],dx=nodes[i][0]-x,dz=nodes[i][1]-z,d=Math.hypot(dx,dz)
  if(d>.001){segments.push({x,z,u:dx/d,v:dz/d,d,start:length,end:length+d});length+=d}
 }
 const w=plan.width,stop=length*.56
 function at(m:number,off=0,raise=0){
  let i=0
  while(i+1<segments.length&&segments[i].end<m)i++
  const seg=segments[i]
  let x=seg.x+(m-seg.start)*seg.u,z=seg.z+(m-seg.start)*seg.v,u=seg.u,v=seg.v
  for(const j of [i,i+1]){
   if(j<1||j>=segments.length)continue
   const a=segments[j-1],b=segments[j],h=Math.min(7.6,a.d*.49,b.d*.49),delta=m-b.start
   if(Math.abs(delta)>=h)continue
   const f=(delta+h)/(2*h),k=h*f*f
   x=b.x+delta*a.u+k*(b.u-a.u);z=b.z+delta*a.v+k*(b.v-a.v)
   u=a.u+(b.u-a.u)*f;v=a.v+(b.v-a.v)*f
   const norm=Math.hypot(u,v)
   u/=norm;v/=norm
  }
  x-=v*off;z+=u*off
  return {p:new T.Vector3(x,ground(x,z)+.385+raise,z),a:-Math.atan2(v,u)}
 }
 return {length,w,id,at,ground,stop}
}
export type Route=ReturnType<typeof corridor>
export const driveControl={active:false,throttle:0,steer:0,camera:0,reset:0,pose:[] as number[],speed:0}
export function driver(route:Route){
 let m=113,offset=-2.14,speed=0,steer=0,travel=0,turn=0,reset=-1,active=false,passing=false
 let previousSignal=0
 const {at,length}=route,c=driveControl
 function steering(dt:number,signal:number){
  speed=clamp(speed+(c.throttle?(Math.sign(speed)===-c.throttle?5.9:2.95)*c.throttle:-Math.sign(speed)*Math.min(1.85,Math.abs(speed)/dt))*dt,-3.7,10.8)
  const line=route.stop-6.8,distance=line-m
  if(signal===0||distance<0)passing=false
  else if(signal===1&&previousSignal===0&&distance<speed*speed/10&&speed>0)passing=true
  previousSignal=signal
  const brake=signal!==0&&distance>=0&&!passing
  if(brake&&speed>0)speed=Math.min(speed,Math.sqrt(8*distance))
  steer+=(c.steer-steer)*(1-Math.exp(-dt*9))
  const old=at(m,offset).p
  // A lane-assist limit keeps the swept car envelope clear of kerbs,
  // planting, walkers and all opposing vehicles, even in reverse.
  const next=clamp(m+speed*dt,14,brake?line:length-14)
  if(next===m)speed=0
  const margin=Math.min(1,(steer*speed<0?offset+2.72:-1.53-offset)/.62)
  const lateral=steer*margin*.175
  const angleLimit=Math.max(.013,Math.min(offset+2.78,-1.45-offset)/2.65)
  if(speed!==0)turn=clamp(-Math.atan(lateral),-angleLimit,angleLimit)
  offset=clamp(offset-(next-m)*Math.tan(turn),-2.72,-1.53)
  m=next
  travel+=Math.sign(speed)*at(m,offset).p.distanceTo(old)
 }
 function toggle(on:boolean){
  if(!on&&active){c.pose=[];c.speed=0}
  if(on&&(!active||reset!==c.reset)){
   reset=c.reset;m=113;offset=-2.14;speed=steer=travel=turn=0;c.pose=[];passing=false
  }
  active=on
 }
 function view(dt:number){
  const {p,a}=at(m,offset),high=c.camera%2===1
  const look=a+turn*.38
  const target=[p.x+Math.cos(look)*1.85,p.z-Math.sin(look)*1.85,high?15:9.2,high?.425:.162,look-Math.PI*.5,high?54:61]
  const damp=1-Math.exp(-dt*10)
  c.speed=speed
  c.pose=c.pose.length?c.pose.map((n,i)=>n+(target[i]-n)*damp):target
  return {m,offset,speed,travel,turn,steer:-steer*.19}
 }
 return {steering,toggle,view}
}
