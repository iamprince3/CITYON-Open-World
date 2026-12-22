import * as T from 'three'
import type {Hour} from './energy'
import {Kit,dispose} from './design'
export const networks=['Electricity','Water','Data','Transit','Foundations']
export const hues=[0xf3ae36,0x4189ed,0xb164d9,0x32b295,0x8399ac]
export const flows=['pv','wind','grid','charge','discharge','evServed','unmet','sold'] as const
export const shades=[0xffbb34,0x5adcc5,0x8dadd7,0x309f68,0xd267de,0x2390ee,0xeb4733,0xaa9586]
export function systems(scene:T.Scene,layers:Record<string,T.Group>,ground:(x:number,z:number)=>number,places:[string,number,number,number][]){ 
 const wires=new T.Group(),energy=new T.Group()
 scene.add(wires,energy)
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.95,10,8)
 function mesh(group:T.Object3D,color:number,g:T.BufferGeometry=box){
 const m=new T.Mesh(g,new T.MeshBasicMaterial({color}))
 group.add(m);return m
 }
 const lines=networks.map((_,i)=>{
 const group=new T.Group()
 for(let j=-2;j<=2;j++){
 const b=mesh(group,hues[i])
 b.position.set(j*29+i*2,-4-i*3,0)
 b.scale.set(i===4?6:1,i===4?22:1,i===4?7:174)
 const c=mesh(group,hues[i]);c.scale.set(174,.9,1);c.position.set(0,-4-i*3,j*29+i*2)
 }
 wires.add(group);return group
 })
 const bars=flows.map((k,i)=>{
 const b=mesh(energy,shades[i]),dot=mesh(energy,shades[i],ball)
 const a=i*Math.PI/4,line=mesh(energy,shades[i])
 line.position.set(23*Math.cos(a),9,23*Math.sin(a))
 line.rotation.y=-a
 b.position.set(46*Math.cos(a),9,46*Math.sin(a))
 return {k,b,dot,line}
 })
 const platform=mesh(energy,0x102930,new T.CylinderGeometry(92,92,1,60))
 platform.material.transparent=true;platform.material.opacity=.83
 const storage=mesh(energy,0x35bc8b)
 const frame=mesh(energy,0xe7efe5)
 frame.material.wireframe=true;frame.scale.set(11,26,11);frame.position.y=20
 const turbine=new Kit()
 turbine.add(32,16,32,.75,32,.75,0xf2f0dd)
 const mast=turbine.finish()
 energy.add(mast)
 const rotor=new T.Group()
 for(let k=0;k<3;k++){
 const a=k*Math.PI*2/3,b=mesh(rotor,0xfff9e2)
 b.scale.set(1,13,.6);b.rotation.z=a;b.position.set(-6*Math.sin(a),6*Math.cos(a),0)
 }
 rotor.position.set(32,32,33);energy.add(rotor)
 const heat=Array.from({length:4},(_,i)=>{
 const m=mesh(energy,0xe68140,new T.CylinderGeometry(21,21,.6,20))
 m.material.transparent=true;m.material.opacity=.52
 m.position.set(68*Math.cos(i*Math.PI/2),3,68*Math.sin(i*Math.PI/2));return m
 })
 // Synthetic allocation by land-use emphasis. Each column sums to one.
 const weights=[[.14,.12,0,.19,.07],[.05,.04,0,.13,.04],[.14,.22,.02,.09,.15],[.36,.08,.01,.09,.16],[.04,.06,.45,.08,.08],[.04,.05,.46,.08,.1],[.09,.15,.02,.18,.28],[.14,.28,.04,.16,.12]]
 const field=weights.map((_,i)=>{
 const [,,x,z]=places[i],m=mesh(scene,0x28843f,new T.CylinderGeometry(i<2?110:535,i<2?110:535,1,36))
 m.position.set(x,ground(x,z)+135,z)
 m.material.transparent=true;m.material.opacity=.86
 return m
 })
 const surfaces=[...layers.Terrain.children,...layers.Roads.children,...layers.Buildings.children,...layers.Water.children].filter(o=>o instanceof T.Mesh) as T.Mesh[]
 const normal=new Map(surfaces.map(o=>[o,o.material]))
 const translucent=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
 const blueprint=new T.MeshBasicMaterial({color:0x81bccc,wireframe:true,transparent:true,opacity:.29,depthWrite:false})
 let last=''
 function draw(mode:string,x:number,z:number,h:Hour,t:number,opacity:number,section:boolean,network:boolean[]){
 const scan=mode==='X-ray'||mode==='Blueprint',blue=mode==='Blueprint'
 if(last!==mode){
 for(const o of surfaces){
 if(!['Blueprint','X-ray'].includes(last))normal.set(o,o.material)
 if(scan)o.material=blue?blueprint:translucent
 else if(last==='Blueprint'||last==='X-ray')o.material=normal.get(o)!
 }
 last=mode
 }
 translucent.opacity=opacity
 blueprint.opacity=opacity
 const plane=section?[new T.Plane(new T.Vector3(0,0,-1),z)]:null
 for(const m of [translucent,blueprint])m.clippingPlanes=plane
 wires.visible=scan
 wires.position.set(x,ground(x,z),z)
 lines.forEach((o,i)=>o.visible=network[i])
 energy.visible=mode==='Energy'
 energy.position.copy(wires.position);energy.position.y+=64
 const allocation=weights.map((row,i)=>{
 const q=row.reduce((s,w,j)=>s+w*[h.residential,h.commercial,h.industry,h.civic,h.ev][j],0)
 field[i].visible=mode==='Demand map'
 field[i].material.color.setHSL(.34*(1-Math.min(1,q/260)),.85,.44)
 field[i].scale.y=Math.max(.01,q*1.8)
 return q
 })
 if(mode==='Demand map')return {allocation}
 if(!energy.visible)return
 const fields=[h.residential,h.commercial,h.industry,h.civic]
 heat.forEach((m,i)=>m.material.color.setHSL(.33*(1-Math.min(1,fields[i]/400)),.95,.49))
 storage.scale.set(10,Math.max(.01,h.soc*.26),10)
 storage.position.y=7+storage.scale.y/2
 rotor.rotation.z=t*h.wind*.009
 for(const {k,b,line,dot} of bars){
 const q=h[k],height=Math.min(42,Math.sqrt(q)*1.1)
 b.scale.set(4,height,4);b.position.y=9+height*.5
 b.visible=dot.visible=line.visible=q>.001
 line.scale.set(46,.25+height*.04,.25+height*.04)
 const u=(t*.42)%1
 dot.position.copy(b.position).multiplyScalar(['charge','evServed','sold'].includes(k)?u:1-u);dot.position.y=9
 }
 return {soc:storage.scale.y/.26,flows:bars.map(o=>o.b.scale.y)}
 }
 return draw
}
