import {grow} from './grove'
import {maps} from './assets'
import {campus,panel as pv} from './frontage'
import * as T from 'three'
export {pv}
export type Site=[number,number,number,number,number,string]
export type Plan={sites:Site[],route:number[][],hide:number[],width:number,way:number}
const cube=new T.BoxGeometry()
export const stone=new T.MeshStandardMaterial({roughness:.81}),metal=new T.MeshStandardMaterial({metalness:.42,roughness:.36}),glass=new T.MeshStandardMaterial({roughness:.18,metalness:.24}),lamp=new T.MeshStandardMaterial({emissive:0xffb569,emissiveIntensity:0})
glass.roughness=.13
glass.metalness=.53
glass.envMapIntensity=1.65
stone.map=maps[4]
stone.normalMap=maps[5]
stone.normalScale.set(.28,.28)
export class Kit{
 groups=new Map<string,{g:T.BufferGeometry,m:T.Material,rows:number[][]}>()
 add(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m:T.Material=stone,g:T.BufferGeometry=cube,a=0,tilt=0){
 const key=g.id+' '+m.id
 if(!this.groups.has(key))this.groups.set(key,{g,m,rows:[]})
 this.groups.get(key)!.rows.push([x,y,z,w,h,d,c,a,tilt])
 }
 tree(x:number,y:number,z:number,h=5){grow(this,x,y,z,h)}
 finish(){
 const root=new T.Group(),o=new T.Object3D()
 for(const {g,m,rows} of this.groups.values()){
 const batch=new T.InstancedMesh(g,m,rows.length)
 rows.forEach(([x,y,z,w,h,d,c,a,t],i)=>{
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(t,a,0,'YXZ');o.updateMatrix()
 batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new T.Color(c))
 })
 batch.castShadow=!m.transparent;batch.receiveShadow=true;root.add(batch)
 }
 return root
 }}
export function dispose(group:T.Group){
 group.traverse(m=>{if(m instanceof T.InstancedMesh)m.dispose()})
 group.removeFromParent()
}
export function design(sites:Site[],ground:(x:number,z:number)=>number,lod:number,phase:number,district:number){
 const kit=new Kit()
 campus(kit,sites,ground,lod,phase,district,{stone,metal,lamp})
 return kit.finish()
}
