import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {asset} from './assets'
const black=new T.MeshStandardMaterial({color:0x202328,roughness:.5})
const metal=new T.MeshStandardMaterial({color:0x76777a,metalness:.75,roughness:.27})
const glass=new T.MeshStandardMaterial({color:0x293a46,roughness:.14,metalness:.6})
const light=new T.MeshStandardMaterial({color:0xfff3c6,emissive:0xb6a477})
const shapes=new Map<string,T.BufferGeometry>()
export function autoRickshaw(){
 const o=new T.Group(),paint=new T.MeshStandardMaterial({color:0xf6b328,roughness:.35})
 function panel(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.02){
 const key=[w,h,d,r].join()
 if(!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(w,h,d,3,r))
 const part=new T.Mesh(shapes.get(key),m);part.position.set(x,y,z);part.castShadow=true;o.add(part);return part
 }
 panel(black,-.12,.42,0,2.12,.23,1.22,.111)
 panel(black,-.854,.735,0,.76,.632,1.31,.117)
 panel(black,-1.14,1.25,0,.163,.84,1.29,.077)
 panel(glass,-1.229,1.333,0,.024,.396,.869)
 panel(paint,-.106,1.733,0,2.31,.263,1.38,.121)
 panel(black,.796,.745,0,.399,.422,1.16,.141)
 panel(paint,.851,.95,0,.24,.139,1.147,.059)
 panel(glass,.819,1.325,0,.069,.733,1.113).rotation.z=.245
 panel(black,.194,.74,0,.421,.586,.416,.12)
 panel(metal,1.079,.412,0,.097,.504,.11).rotation.z=.37
 panel(paint,1.11,.526,0,.389,.082,.237,.04)
 for(const s of [-1,1]){
  panel(black,-.733,1.324,s*.611,.085,.769,.056)
  panel(metal,.129,1.08,s*.608,.046,1.116,.048)
  panel(paint,.817,1.33,s*.554,.064,.83,.056).rotation.z=.24
  panel(paint,-.844,.966,s*.653,.632,.083,.015)
  panel(light,1.001,.791,s*.38,.066,.148,.188,.033)
 }
 const wheels=[[-.817,-.528],[-.817,.528],[1.062,0]].map(([x,z])=>{
 const wheel=asset('ScooterWheel');wheel.scale.setScalar(.23/.35);wheel.position.set(x,.23,z);o.add(wheel);return wheel})
 o.name='Auto-rickshaw';o.userData={length:2.61,width:1.38,wheels,paint}
 return o
}
