import {walker,pavement,branch,foliage} from './assets'
import * as T from 'three'
import {Kit,design,dispose,metal,glass,lamp,pv,type Plan} from './design'
import {mobility} from './mobility'
export const years=[2026,2030,2040,2050]
export function future(scene:T.Scene,plans:Plan[],ground:(x:number,z:number)=>number,replace:(ids:Set<number>)=>void){
 const group=new T.Group()
 scene.add(group)
 let prev='',route:ReturnType<typeof mobility>|undefined,active=-1
 const blocks=plans.map(()=>({lod:-1,level:0,mesh:new T.Group()}))
 const river=new Kit()
 const column=new T.CylinderGeometry(.42,.55,1,10)
 const promenade=(z:number)=>265+Math.max(0,z+790)*.175
 const deck=(x:number)=>ground(x,-761)+.91+Math.sin((x-231)/38*Math.PI)*1.8
 for(let i=0;i<39;i++){
 const x=231+i,y=deck(x)
 river.add(x,y-.2,-761,1.025,.4,3.3,0x875131)
 for(const sign of [-1,1]){
 const z=-761+sign*1.54
 river.add(x,y+.49,z,.048,1.05,.05,0x493832,metal)
 for(const h of [.22,.44,.66,.88,1.04])river.add(x,y+h,z,1.04,h===1.04?.068:.021,.052,h===1.04?0xf3c289:0x755c46,metal)
 river.add(x,y-.12,z+sign*.14,1.03,.042,.033,0xffc889,lamp)
 }
 }
 const guests=Array.from({length:15},(_,i)=>walker(i))
 group.add(...guests)
 for(let sign of [-1,1]){
 const pts=Array.from({length:24},(_,i)=>new T.Vector3(231+i*38/23,ground(231+i*38/23,-761)+1.1+8*Math.sin(i*Math.PI/23),-761+sign*1.92))
 const curve=new T.CatmullRomCurve3(pts)
 const arch=new T.Mesh(new T.TubeGeometry(curve,42,.21,10),new T.MeshStandardMaterial({color:0xac633c,roughness:.52}))
 const railLight=new T.Mesh(new T.TubeGeometry(curve,42,.045,6),lamp)
 railLight.position.z=sign*.186
 railLight.castShadow=false
 group.add(railLight)
 group.add(arch)
 for(let i=1;i<23;i+=2){
 const h=Math.sin(i*Math.PI/23)*6.2
 river.add(pts[i].x,pts[i].y-h*.5,pts[i].z,.068,h,.068,0xead7aa)
 }
 }
 // Stone promenade follows the bend with two clear paths for visitors.
 for(let i=0;i<81;i++){
 const z=-862+i*2,x=promenade(z),y=ground(x,z)+.78
 const angle=z>-790?.173:0
 river.add(x,y-.5,z,8,1,2.09,0xf1dcc5,pavement,undefined,angle)
 if(Math.abs(z+761)<3.5)continue
 river.add(x-3.77,y+.04,z,.47,.23,2.09,0xb09876,undefined,undefined,angle)
 if(i%6===0){
 const u=x+2.43
 river.add(u,y+.23,z,2.21,.5,4.44,0xbcaa91)
 river.tree(u,y+.48,z,5.6+1.14*Math.sin(i))
 for(let n=0;n<10;n++)river.add(u+.52*Math.sin(n),y+.69,z+Math.cos(n*2.4)*1.42,1.35,1.38,1,0xcbd989,foliage,branch,n,.45)
 }else if(i%6===3){
 for(const side of [-1,1])river.add(x+2.48,y+.22,z+side*.79,.48,.5,.12,0x4e4339,metal)
 for(let n=0;n<6;n++)river.add(x+2.2+n*.103,y+.49,z,.095,.078,2.34,0xac633f)
 for(let n=0;n<3;n++)river.add(x+2.8,y+.7+n*.115,z,.084,.107,2.34,0x975431)
 }
 if(i%5===1){
 river.add(x-3.39,y+.46,z,.142,.92,.142,0x574138,metal,column)
 river.add(x-3.39,y+.98,z,.139,.23,.139,0xffd6a4,lamp,column)
 }
 for(let j=0;j<4;j++){
 const u=x-4.12-.37*Math.sin(i*2.13+j),v=z+j*.46
 river.add(u,ground(u,v)+.54,v,.98,1.46,1,0xbac990,foliage,branch,j*2.4,.24)
 }
 }
 // Shade and seating at the western landing.
 for(const side of [-1,1])for(let j=1;j<8;j++){
 const x=225+Math.sin(j)*3,z=-761+side*(j*6+2)
 river.tree(x,ground(x,z),z,6.9+Math.cos(j)*1.9)
 for(let n=0;n<12;n++){
 const u=x+Math.sin(n*2.4)*2.5,v=z+Math.cos(n)*1.29
 river.add(u,ground(u,v)+.51,v,1.94,1.76,1,0xd3df9c,foliage,branch,n*2.4,.38)
 }
 }
 const bank=river.finish();group.add(bank)
 const bridgeLights=[234,251,267].map(x=>{
 const light=new T.PointLight(0xffb369,0,15,1.7)
 light.position.set(x,deck(x)+2.5,-761)
 group.add(light)
 return light
 })
 const factory=new Kit()
 const pallets:T.Group[]=[]
 for(const j of [4,5]){
 const [x,z]=plans[j].sites[0],y=ground(x,z)
 const conveyor=new Kit()
 conveyor.add(0,0,0,1.6,1.1,1.3,0xeca455)
 conveyor.add(0,.62,0,1.32,.2,1,0x536b73)
 const load=conveyor.finish()
 load.position.set(x,y+1.8,z);pallets.push(load);group.add(load)
 const a=plans[j].sites[0][2],d=plans[j].sites[0][4]/2+1
 factory.add(x+Math.sin(a)*d,y+1,z+Math.cos(a)*d,19,.45,1.7,0x435763,undefined,undefined,a)
 for(let n=-9;n<=9;n+=3)factory.add(x+Math.sin(a)*d+n*Math.cos(a),y+.46,z+Math.cos(a)*d-n*Math.sin(a),.32,.98,1.45,0x869492)
 for(let i=0;i<5;i++){
 factory.add(x+i*3-6,y+12,z,2.8,2.5,2.6,0xdce5dd)
 factory.add(x+i*3-6,y+12,z+1.31,2,.36,.03,0x16867a)
 }
 }
 const stores=factory.finish();group.add(stores)
 // Independent streaks wrap in a volume centred on the lens, with depth
 // testing against the street and façades.
 const drops=new Float32Array(5100*6)
 let seed=413
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<drops.length;i+=6){
 const x=random()*55-27.5,y=random()*32,z=random()*55-27.5
 drops.set([x,y,z,x+.034,y,z+.019],i)
 }
 const rainGeom=new T.BufferGeometry()
 rainGeom.setAttribute('position',new T.BufferAttribute(drops,3))
 const rainTime={value:0}
 const rainMat=new T.LineBasicMaterial({color:0xe2f3ff,transparent:true,opacity:.25,depthWrite:false})
 rainMat.onBeforeCompile=shader=>{
 shader.uniforms.seconds=rainTime
 shader.vertexShader='uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float dropHeight=mod(position.y-seconds*13.,32.);
 transformed.y=dropHeight-12.-.29*float(gl_VertexID % 2);
 transformed.x+=sin(1.8*seconds+position.z*.2)*.2;
 `)
 }
 const rain=new T.LineSegments(rainGeom,rainMat)
 rain.frustumCulled=false
 scene.add(rain)
 function tick(x:number,z:number,r:number,step:number,time:number,density:number,quick:boolean,hide:boolean,night:number,weather:string){
 const phase=Math.ceil(step)
 const riverside=phase>0&&Math.hypot(x-250,z+761)<390
 for(const light of bridgeLights){
 light.visible=riverside
 light.intensity=night*61
 }
 guests.forEach((o,i)=>{
 const sign=i%2?1:-1
 if(i<10){
 const z=-858+((i*15+time*sign*1.17)%151+151)%151
 const x=promenade(z)
 o.position.set(x-.59+sign*.58,ground(x,z)+.795,z)
 o.rotation.y=(sign===1?0:Math.PI)+(z>-790?.173:0)
 }else{
 const x=231+((i*8+time*sign*1.14)%38+38)%38
 o.position.set(x,deck(x)+.042,-761+sign*.53)
 o.rotation.y=sign*Math.PI*.5
 }
 o.userData.pose(time+i*.54,1.17)
 })
 group.visible=phase>0&&!hide
 bank.visible=phase>0;stores.visible=phase===3
 pallets.forEach((o,i)=>{
 const [X,Z,a,,depth]=plans[i+4].sites[0],u=time*2.1%18-9,v=depth/2+1
 o.visible=phase===3
 o.position.x=X+Math.sin(a)*v+u*Math.cos(a)
 o.position.z=Z+Math.cos(a)*v-u*Math.sin(a)
 o.rotation.y=a
 })
 rain.visible=weather==='Rain'&&r<600&&!quick
 rainTime.value=time
 lamp.emissiveIntensity=night*2.3
 glass.emissive.setRGB(.047*night,.052*night,.064*night)
 if(prev!==String(phase>0)){
 replace(new Set(plans.flatMap(p=>phase?p.hide:[])))
 prev=String(phase>0)
 }
 let near=-1,best=530
 plans.forEach((plan,i)=>{
 const [X,Z]=plan.sites[0],dist=Math.hypot(X-x,Z-z)
 if(dist<best){best=dist;near=i}
 const range=Math.hypot(dist,r),b=blocks[i],lod=quick&&range<195?1:quick&&range<950?2:quick?3:range<285?0:range<620?1:range<1700?2:3
 if(phase&&(lod!==b.lod||b.level!==phase)){
 dispose(b.mesh);b.mesh=design(plan.sites,ground,lod,phase,i);group.add(b.mesh);b.lod=lod;b.level=phase
 }
 if(phase){
 const height=.34+.66*step/3
 b.mesh.scale.y=height
 b.mesh.position.y=ground(X,Z)*(1-height)
 }
 })
 if(!phase||r>980||(quick&&r>185)||hide)near=-1
 if(active!==near){
 route?.clear();route=undefined;active=near
 if(near>=0){route=mobility(plans[near],ground,near);group.add(route.group)}
 }
 return route?.update(time,density,phase)
 }
 return {tick,group,pv,rain}
}
