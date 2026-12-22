import * as T from 'three'
import {branch,foliage,maps} from './assets'
import type {Kit} from './design'

// Local coordinates in tree heights. Branch radii taper along their own spline.
function limbs(species:number){
 const xyz:number[]=[],uv:number[]=[],idx:number[]=[]
 function limb(points:number[][],r0:number,r1:number,sides:number){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const k=(points.length-1)*2,frame=path.computeFrenetFrames(k,false)
 for(let j=0;j<=k;j++){
 const center=path.getPointAt(j/k),r=T.MathUtils.lerp(r0,r1,Math.pow(j/k,.71))
 for(let i=0;i<=sides;i++){
 const a=2*Math.PI*i/sides,rr=r*(1+.07*Math.sin(a*5+j*.6)),n=xyz.length/3
 const p=center.clone().addScaledVector(frame.normals[j],Math.cos(a)*rr).addScaledVector(frame.binormals[j],Math.sin(a)*rr)
 xyz.push(...p.toArray());uv.push(2*i/sides,j/k*1.7)
 if(i&&j)idx.push(n-sides-2,n-sides-1,n,n-sides-2,n,n-1)
 }}}
 limb([[0,-.05,0],[-.005,.09,.006],[.007,.25,0],[0,.39,-.009],[.014,.56,0],[.044,.85,.02]],.037,.003,10)
 for(let j=0;j<8;j++){
 const a=j*2.399+species*.8,h=.34+j*.045,s=Math.sin(a),c=Math.cos(a),f=species===1?.74:1
 limb([[0,h,0],[c*.062,h+.092,s*.055],[c*.144*f,h+.17,s*.167*f],[c*.248*f,h+.26,s*.244*f]],.013-j*.0007,.0018,6)
 limb([[c*.065,h+.095,s*.065],[c*.11+s*.075,h+.22,s*.1-c*.084],[c*.14+s*.12,h+.34,s*.15-c*.13]],.008,.001,4)
 if(j%2===1)limb([[0,.116,0],[c*.02,.023,s*.02],[c*.071,-.008,s*.071]],.017,.004,5)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 return g
}
const bark=new T.MeshStandardMaterial({map:maps[4],normalMap:maps[5],side:T.DoubleSide,roughness:1})
const trunks=[limbs(0),limbs(1)],far=new T.CylinderGeometry(.008,.024,.7,6).translate(0,.335,0)
const shade=document.createElement('canvas');shade.width=shade.height=64
const ctx=shade.getContext('2d')!,stop=ctx.createRadialGradient(32,32,0,32,32,32)
stop.addColorStop(0,'rgba(14,11,6,.68)');stop.addColorStop(.23,'rgba(18,15,8,.34)');stop.addColorStop(1,'rgba(26,24,12,0)')
ctx.fillStyle=stop;ctx.fillRect(0,0,64,64)
const shadow=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shade),depthWrite:false})
const patch=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
export function grow(k:Kit,x:number,y:number,z:number,h:number,background=false){
 const seed=Math.abs(Math.sin(x*13.23+z*7.6)*41),sp=Math.floor(seed)%3
 const radius=[.36,.25,.41][sp],height=[.98,1.08,.89][sp],angle=seed*1.4
 k.add(x,y,z,h,h,h,0xa68364,bark,background?far:trunks[sp%2],angle)
 k.add(x,y+.022,z,h*.72,1,h*.69,0xffffff,shadow,patch)
 const count=background?12:53
 for(let i=0;i<count;i++){
 const a=i*2.4+angle,v=(i+.5)/count,r=h*radius*Math.sqrt(v)*(.9+Math.sin(i*6.1+seed)*.15)
 const top=height-.19*v-.09*v*v+Math.sin(i*4.34+seed)*.098
 const size=h*(background?.62:.345)*(.89+.16*Math.cos(i+seed))
 const col=new T.Color([0xb3cd88,0x84bfa2,0xd6d783][sp]).multiplyScalar((1.62-.74*v)*(.91+.24*Math.sin(i+seed)))
 k.add(x+r*Math.cos(a),y+h*top,z+r*Math.sin(a),size*1.16,size,size,col.getHex(),foliage,branch,a,.6+Math.sin(i*3.77)*1.72)
 }
 if(h>4&&!background)for(let i=0;i<17;i++){
 const a=seed+2.399*i,r=.18+(i%4)*.066
 k.add(x+r*Math.cos(a),y+.145,z+r*Math.sin(a),.51,.45+.13*Math.cos(a*4),1,0xc9e699,foliage,branch,a,.61)
 }
}
