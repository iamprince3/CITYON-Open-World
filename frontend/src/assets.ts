import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
const textures=new T.TextureLoader()
export const [library,env,...maps]=await Promise.all([new GLTFLoader().loadAsync('/art/city.glb').then(x=>x.scene),new HDRLoader().loadAsync('/art/sky.hdr'),...['asphalt_02','pavement_02','concrete_wall_004','brown_mud_leaves_01'].flatMap(id=>['diff','nor_gl'].map(async suffix=>{
 const m=await textures.loadAsync('/art/'+id+'_'+suffix+'.jpg')
 m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4
 if(suffix==='diff')m.colorSpace=T.SRGBColorSpace
 return m
}))] as const)
env.mapping=T.EquirectangularReflectionMapping
export function asset(name:string){
 const root=library.getObjectByName(name)!.clone()
 root.traverse(m=>{if(m instanceof T.Mesh){m.castShadow=m.receiveShadow=true}})
 return root
}
export const clock={value:0}
const mats=new Map<string,T.MeshStandardMaterial>()
library.traverse(o=>{if(o instanceof T.Mesh)mats.set(o.material.name,o.material)})
export function lighting(night:number,t:number){
 clock.value=t
 for(const k of ['head','tail']){
 const m=mats.get(k)!
 m.emissive.copy(m.color);m.emissiveIntensity=.45+night*3
 }}
export const pavement=new T.MeshStandardMaterial({map:maps[1*2],normalMap:maps[3],roughness:.76})
export const asphalt=new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughness:.83,side:T.DoubleSide})
export const soil=new T.MeshStandardMaterial({map:maps[6],normalMap:maps[7],roughness:1,side:T.DoubleSide,color:0xaaa786})
export function surface(group:T.Group,m:T.Material,scale:number){
 const o=group.children[0] as T.Mesh
 o.geometry.computeVertexNormals()
 const p=o.geometry.getAttribute('position'),uv=[]
 for(let j=0;j<p.count;j++)uv.push(p.getX(j)/scale,p.getZ(j)/scale)
 o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.material=m
}
function levels(name:string,distance:number){
 const node=new T.LOD(),detail=asset(name)
 node.name=name
 node.addLevel(detail,0)
 node.addLevel(asset(name+'Far'),distance,.12)
 node.userData={...detail.userData}
 return node
}
export function car(id:number,i:number){
 const type=id===4?'Scooter':id===1?'Bus':id===2?'Metro':id===3?'Van':['Saloon','Crossover','Hatch'][i%3]
 const root=new T.Group(),shell=levels(type,id===1||id===2?72:44)
 root.name=type
 root.add(shell)
 const paint=new T.MeshPhysicalMaterial({color:[0x9f1813,0xeee9dd,0x29475d,0x246265,0xefa234,0xa0abb5,0x203249][i%7],metalness:.46,roughness:.254,clearcoat:.73,clearcoatRoughness:.164})
 if(id===1||id===2||id===3)paint.color.set(id===3?0xe2eee6:id===1?0x127a73:0x8598a8)
 paint.name='paint'
 paint.side=T.DoubleSide
 shell.traverse(o=>{if(o instanceof T.Mesh&&o.material.name==='paint')o.material=paint})
 root.userData={...shell.userData,paint}
 const {axle,track,radius}=shell.userData
 const wheels=[]
 for(const s of (id===4?[0]:[-1,1]))for(const f of [-1,1]){
  const w=levels(id===4?'ScooterWheel':'Wheel',27)
  w.rotation.order='YXZ'
  w.position.set(f*axle,radius,s*track)
  w.scale.setScalar(radius/.35)
  root.add(w);wheels.push(w)
 }
 root.userData.wheels=wheels
 return root
}
export function walker(i:number){
 const group=new T.Group(),hips=new T.Group(),body=asset('Torso')
 const fabric=mats.get('cloth')!.clone()
 fabric.color.set([0xeb984a,0x557f91,0xf7eee0,0xb43723,0x2e7f78,0x67507a,0x414b63,0xbda27e][i%8])
 group.add(hips);hips.position.y=.868
 hips.add(body)
 if(i%3===0)body.add(asset('Hair'),asset('Kurta'))
 else {
  if(i%2!==0)body.add(asset('ShortHair'))
  if(i%2===0)body.add(asset('Beard'))
  if(i%4===1)body.add(asset('Pack'))
 }
 const limbs:T.Object3D[]=[],knees:T.Object3D[]=[]
 for(const s of [-1,1]){
  const leg=asset('Leg'),shin=asset('Shin'),arm=asset('Arm')
  leg.position.set(.084*s,0,0);arm.position.set(.184*s,.431,0)
  arm.rotation.z=s*(i%4===1?.136:.076)
  shin.position.set(0,-.414,.004);leg.add(shin);knees.push(shin)
  hips.add(leg);body.add(arm);limbs.push(leg,arm)
 }
 group.traverse(o=>{if(o instanceof T.Mesh&&o.material.name==='cloth')o.material=fabric})
 group.scale.setScalar(.91+.109*(i%5)/4)
 group.userData.paint=fabric;group.userData.limbs=limbs
 group.userData.pose=(t:number,pace:number)=>{
  const walk=Math.min(Math.abs(pace)/1.25,1),phase=t*(3.4+Math.abs(pace)*1.86)+i*2.167
  const yaw=Math.sin(phase)*.093*walk+.041*Math.cos(t+i*2)
  body.rotation.y=yaw;body.rotation.z=.021*Math.sin(t*1.78+i)
  hips.position.y=.863-.036*walk*Math.sin(phase)**2
  for(let k=0;k<2;k++){
   const a=phase+k*Math.PI
   const swing=Math.sin(a)*walk
   const lift=Math.max(.0,Math.cos(a))*walk
   limbs[k*2].rotation.x=.337*swing-.219*lift
   limbs[k*2+1].rotation.x=-.28*swing-.085+.042*Math.cos(t*1.7+i)
   knees[k].rotation.x=.74*lift+.027
  }
 }
 group.userData.pose(0,0)
 return group
}
const c=document.createElement('canvas');c.width=c.height=512
const ctx=c.getContext('2d')!
let seed=42
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<39;i++){
 const a=i*2.4,len=74+rand()*153
 let px=256,py=264
 for(let j=0;j<27;j++){
 const b=a+.11*Math.sin(j*.2+i),x=256+Math.cos(b)*len*j/26,y=264+Math.sin(b)*len*j/26
 ctx.strokeStyle='#59462b';ctx.lineWidth=2.6-j*.09;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke()
 px=x;py=y
 if(j<3)continue
 const angle=b+(.52+rand()*.82)*(j%2?1:-1)
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 const l=14+rand()*24,w=l*.34
 ctx.fillStyle='hsl('+(72+rand()*29)+',44%,'+(22+j*.83+rand()*21)+'%)'
 ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(l*.4,-w,l,1);ctx.quadraticCurveTo(l*.39,w,0,0);ctx.fill()
 ctx.strokeStyle='#efefaf50';ctx.lineWidth=.84;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(l*.88,0);ctx.stroke();ctx.restore()
 }}
const atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace
export const foliage=new T.MeshStandardMaterial({map:atlas,alphaTest:.39,side:T.DoubleSide,roughness:.92})
foliage.onBeforeCompile=s=>{
 s.uniforms.breeze=clock
 s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec2 xz=instanceMatrix[3].xz;
 float sway=sin(breeze*1.37+xz.x*.54+xz.y*.17)+.4*cos(breeze*2.35+xz.y);
 transformed.x+=sway*.026*uv.y;transformed.z+=.012*cos(breeze*1.7+xz.x)*uv.x;`)
}
export const branch=new T.PlaneGeometry(1,1,2,2)
const pos=branch.getAttribute('position')
for(let i=0;i<pos.count;i++)pos.setZ(i,.11-.42*(pos.getX(i)**2+pos.getY(i)**2))
branch.computeVertexNormals()
export const screen=(asset('Jali').children[0] as T.Mesh).geometry
