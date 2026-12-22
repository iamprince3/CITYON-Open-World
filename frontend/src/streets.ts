import * as T from 'three'
import {Kit,glass,lamp,metal} from './design'
import {asphalt,branch,foliage,pavement} from './assets'
import type {Route} from './corridor'
const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(.36,.55,1,10),lens=new T.CylinderGeometry(.5,.5,1,20).rotateZ(Math.PI*.5)
const paint=new T.MeshStandardMaterial({roughness:.68,side:T.DoubleSide,vertexColors:true}),seat=new T.MeshStandardMaterial({roughness:.55})
const road=asphalt.clone()
road.vertexColors=true
road.normalScale.set(.52,.52)
const sidewalk=pavement.clone()
sidewalk.vertexColors=true;sidewalk.side=T.DoubleSide;sidewalk.normalScale.set(.36,.36)
const signFace=new T.PlaneGeometry(1,1)
const basalt=0x343e40,bronze=0x96623b,bone=0xe9e4cf
const names=['Panchavati','Godavari','College Road','Gangapur Road','Satpur','Ambad','Nashik Road','Central Nashik']
const local=['पंचवटी','गोदावरी','कॉलेज रोड','गंगापूर रोड','सातपूर','अंबड','नाशिक रोड','मध्य नाशिक']
// Side streets and wall setbacks measured against the local source geometry.
// Negative and positive offset lists are chainages in metres, left and right.
const branches=[
 [[59,105,167],[3,19,99]], [[63,105,140,283,347],[61,76,214,305,411]],
 [[87,187,210,393],[392,402]], [[72],[70,334]], [[47,216,339],[124,229,327]],
 [[],[308]], [[105],[62,209]], [[0],[290]]
]
const blocked=[[[118,127],[27,44]],[[109,119,177,182],[415,420]]]
export function walkable(id:number,side:number,m:number,space:number){
 const spans=blocked[id]?.[side<0?0:1]||[]
 for(let i=0;i<spans.length;i+=2)if(m>spans[i]-space&&m<spans[i+1]+space)return false
 return true
}
export function falloff(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d')!,r=ctx.createRadialGradient(64,64,0,64,64,64)
 r.addColorStop(0,'white');r.addColorStop(.42,'rgba(255,255,255,.76)');r.addColorStop(.78,'rgba(255,255,255,.22)');r.addColorStop(1,'rgba(255,255,255,0)')
 ctx.fillStyle=r;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const radial=falloff(),spot=new T.MeshBasicMaterial({map:radial,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),patch=new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5)
const red=new T.MeshBasicMaterial(),amber=new T.MeshBasicMaterial(),green=new T.MeshBasicMaterial()
// One indexed mesh per material, joined on shared road cross-sections.
class Strip {
 pos:number[]=[];uv:number[]=[];idx:number[]=[];rgb:number[]=[]
 constructor(public route:Route){}
 area(start:number,end:number,offsets:number[],z:(m:number,o:number,i:number)=>number,colors:number[],repeat=4){
  const N=Math.max(1,Math.ceil((end-start)/1.12)),stride=offsets.length
  for(let i=0;i<=N;i++){
   const m=start+(end-start)*i/N
   for(let j=0;j<stride;j++){
    const off=offsets[j],{p}=this.route.at(m,off,z(m,off,j)),c=new T.Color(colors[j%colors.length]),n=this.pos.length/3
    this.pos.push(p.x,p.y,p.z);this.uv.push(m/repeat,off/repeat);this.rgb.push(c.r,c.g,c.b)
    if(i&&j)this.idx.push(n-stride-1,n-1,n,n-stride-1,n,n-stride)
   }
  }
 }
 finish(material:T.Material){
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',this.pos,3],['uv',this.uv,2],['color',this.rgb,3]] as const)g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.setIndex(this.idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true
  return mesh
 }
}
export const collegeBay={chainage:199.3,offset:-8.03}
export function streets(route:Route){
 const {at,length:L,w,id,stop}=route,h=w*.5
 const kit=new Kit(),group=new T.Group()
 const deck=new Strip(route),pave=new Strip(route),lines=new Strip(route),curb=new Strip(route)
 const shelter=id===2?stop+13:stop+18
 const junction=(m:number,side:number)=>Math.min(20,...branches[id][side<0?0:1].map(j=>Math.abs(m-j)-(j>=390?5:3.5)))
 const top=(m:number,s:number)=>.01+.122*T.MathUtils.smoothstep(Math.min(junction(m,s),Math.abs(m-stop)-2),0,1.8)
 const mark=(m:number,n:number,u:number,v:number,c=bone)=>lines.area(m,n,[u,v],()=>.007,[c])
 const offsets=[-1,-.925,-.76,-.61,-.38,-.23,0,.23,.38,.61,.76,.925,1].map(f=>h*f)
 deck.area(0,L,offsets,()=>0,[0x979696,0xb7b7b6,0xdadada,0xededed,0xd4d4d4,0xe6e5de,0xe3e0d7,0xd9d9d9,0xc9c9c9,0xe9e9e9,0xbfbfbe,0xacacac,0x999999],3.9)
 // Permeable paving and lowered kerbs at side-street crossings.
 const {chainage:bayM,offset:bayOff}=collegeBay
 for(const s of [-1,1]){
  const edge=s*h
  const delta=id===2&&s<0?6.86:4.5
  const band=[0,.18,.44,1.95,2.12,3.94,4.1,delta].map(o=>s*(h+o))
  pave.area(0,L,band,(m,o)=>T.MathUtils.lerp(top(m,s),.047,T.MathUtils.smoothstep(Math.abs(o)-h,.9,delta)),
   [0x756f64,0xacaaa6,0xe5e5df,0xf2f3f2,0x98978d,0xe8e5df,0xbebeb7,0xd7d5cf],3.5)
  for(let m=0;m<L;m+=1.15){
   const n=Math.min(L,m+1.15)
   const c=Math.floor(m/1.15+.1)%2===0?0xd5c9ab:0x494c48
   const coords=[edge-s*.025,edge-s*.01,edge+s*.18]
   curb.area(m,n,coords,(t,o,j)=>j?top(t,s)+.01:-.025,[0x58544e,c,c])
  }
  for(let m=0;m<L;m+=1.4){
   if(junction(m,s)<0)continue
   mark(m,Math.min(L,m+1.4),edge-s*.22,edge-s*.15)
  }
  const direction=-s
  const bar=stop-direction*4
  mark(bar-.155,bar+.155,s*.28,edge-s*.34)
  for(let m=12;m<L-4;m+=16){
   if(junction(m,s)<2)continue
   const {p,a}=at(m,edge-s*.34)
   kit.add(p.x,p.y+.007,p.z,.89,.018,.32,0x1d2224,metal,box,a)
   for(let j=-5;j<=5;j++){
    const {p:q}=at(m+j*.077,edge-s*.34)
    kit.add(q.x,q.y+.019,q.z,.035,.019,.33,0x53534e,metal,box,a)
   }
  }
 }
 for(let o=-h+.55;o<h-.4;o+=.72)mark(stop-1.9,stop+1.9,o,o+.36)
 for(let m=1;m<L-3;m+=6){
  if(Math.abs(stop-m-1.5)<7||w>=8&&m>17&&m<L-20)continue
  mark(m,m+2.8,-.065,.065)
 }
 const fixtures=(m:number,off:number)=>{
  const {p,a}=at(m,off)
  return (x:number,y:number,z:number,W:number,H:number,D:number,c:number,mat:T.Material=metal,geo:T.BufferGeometry=box,rot=0,tilt=0)=>
   kit.add(p.x+Math.cos(a)*x+Math.sin(a)*z,p.y+y,p.z-Math.sin(a)*x+Math.cos(a)*z,W,H,D,c,mat,geo,a+rot,tilt)
 }
 // Short median beds with breaks for pedestrian crossings and intersecting streets.
 if(w>=8)for(let m=18;m<L-17;m+=2.4){
  if(Math.abs(m-stop)<5||junction(m,-1)<2||junction(m,1)<2)continue
  const add=fixtures(m,0)
  add(0,.075,0,2.42,.18,.49,0xbeb6a1,seat)
  add(0,.17,0,2.41,.04,.36,0x5f4e33,seat)
  for(let j=-3;j<=3;j++)add(j*.34,.35+.05*Math.cos(m*j),0,.82,.75,.71,0xc4e074,foliage,branch,j*1.45,j*.21)
 }
 if(id===2){
  const m=bayM,u=bayOff,edge=[u-1.395,u+1.395]
  pave.area(m-3.2,m+3.2,edge,()=>.139,[0xa19e99],2.9)
  for(const side of [-1,1]){
   lines.area(m-3.07,m+3.07,[u+side*1.29-.04,u+side*1.29+.04],()=>.147,[bone])
   lines.area(m+side*3.07-.04,m+side*3.07,[u-1.33,u+1.33],()=>.147,[bone])
   curb.area(m-3.2,m+3.2,[u+side*1.395,u+side*1.396],(_m,_u,j)=>j?.139:0,[0x888779])
   curb.area(m+side*3.2,m+side*3.2+.001,edge,(t)=>t===m+side*3.2?0:.139,[0x888779])
  }
  // Small garden behind the charging bay, between the two mapped side
  // streets. The opposite frontage is behind a parallel service lane.
  for(const [m,off,h] of [[194,-12.8,5.8],[202,-13.6,7.4],[197,-16,9.2],[202,-20,7.1],[196,-23,6.8],[199,-27,9.3]]){
   const {p}=at(m,off,-.365)
   kit.tree(p.x,p.y,p.z,h)
  }
  const add=fixtures(bayM,-10.09)
  add(0,.126,0,9.54,.28,1.04,0xa99f89,seat)
  for(let i=-14;i<=14;i++)add(i*.318,.55,.05,1.52,1.21+.27*Math.sin(i*5),.93,i%3?0xf8ef9a:0xc0dbbc,foliage,branch,i*1.2,.39*Math.sin(i))
  for(const [start,end] of [[63,141],[158,206],[234,245],[306,381]]){
   for(let m=start;m<=end;m+=7.45){
    const {p}=at(m,(m>=306?20:16.4)+Math.cos(m)*1.1,-.37)
    kit.tree(p.x,p.y,p.z,5.7+Math.sin(m*7)*2.4)
   }
  }
 }
 const c=document.createElement('canvas');c.width=768;c.height=224
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#165348';ctx.fillRect(0,0,768,224);ctx.strokeStyle='white';ctx.lineWidth=6;ctx.strokeRect(9,9,750,206)
 ctx.fillStyle='white';ctx.font='bold 78px "Nirmala UI", Arial';ctx.fillText(local[id],38,103,590)
 ctx.font='bold 68px Arial';ctx.fillText(names[id],38,182,585);ctx.font='bold 112px Arial';ctx.fillText('↑',642,147)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const sign=new T.MeshStandardMaterial({map,roughness:.48,emissiveMap:map,emissive:0xffffff})
 const lights:T.PointLight[]=[]
 for(const s of [-1,1]){
  const off=s*(h+2.95)
  for(let m=s<0?9:16;m<L-3;m+=14.6){
   if(junction(m,s)<2.4||Math.abs(m-stop)<7||Math.abs(m-shelter)<6||!walkable(id,s,m,2))continue
   if(id===2&&s<0&&[43,73,109,139,169,199,223,247,271,301,325,349,373].some(x=>Math.abs(m-x)<4.8))continue
   const {p}=at(m,off),add=fixtures(m,off)
   add(0,.205,0,3.83,.24,1.42,0xcac8b9,seat)
   add(0,.328,0,3.61,.028,1.26,0x524832,seat)
   kit.tree(p.x,p.y+.31,p.z,6.3+1.65*Math.sin(m*14)+.8*Math.cos(m*3))
   for(let j=0;j<14;j++)add((j%7-3)*.46,.54,j<7?.25:-.27,1.24,.86+Math.cos(j*m)*.19,.8,j%2?0xd3df91:0xb3d2ae,foliage,branch,j*2.47,j*.29)
   if(Math.sin(m)<0&&junction(m+3,s)>1.7&&Math.abs(m+3-stop)>7&&Math.abs(m+3-shelter)>5){
    for(const j of [-1,1]){
     add(3.3+j*.79,.32,0,.085,.45,.54,basalt)
     add(3.3+j*.79,.72,s*.25,.085,.62,.07,basalt)
    }
    for(let j=-2;j<=2;j++)add(3.3,.56,j*.105,2.14,.07,.086,bronze,seat)
    for(let j=0;j<3;j++)add(3.3,.715+j*.13,s*.21,2.14,.09,.071,bronze,seat)
   }
  }
  for(let m=s<0?15:29;m<L-3;m+=29){
   if(junction(m,s)<.8||Math.abs(m-stop)<6||Math.abs(m-shelter)<6||!walkable(id,s,m,1))continue
   const add=fixtures(m,s*(h+.27))
   add(0,3.42,0,.156,6.64,.156,basalt,metal,pole)
   add(0,.43,0,.23,.62,.23,basalt,metal,pole)
   add(0,6.59,-s*.83,.088,.1,1.9,basalt,metal,box,0,s*.17)
   add(0,6.75,-s*1.97,.43,.136,.97,basalt)
   add(0,6.678,-s*1.97,.358,.031,.882,0xfff8da,lamp)
   add(0,.025,-s*2.6,12,.05,7.8,0xffab59,spot,patch)
   if(Math.abs(m-L*.5)<39&&s<0){
    const {p}=at(m,s*(h-1.7),6.5)
    const light=new T.PointLight(0xffd19e,0,17,1.53);light.position.copy(p);group.add(light);lights.push(light)
   }
  }
  const add=fixtures(stop+s*3.68,s*(h+.31))
  add(0,1.83,0,.148,3.62,.148,basalt,metal,pole)
  add(0,3.65,0,.28,1.28,.465,0x1e2524)
  ;[red,amber,green].forEach((mat,j)=>{
   add(s*.153,4.015-j*.363,0,.047,.273,.273,0xffffff,mat,lens)
   add(s*.235,4.161-j*.363,0,.24,.035,.335,basalt)
  })
  const panel=fixtures(stop+s*17.5,s*(h+.32))
  panel(0,1.77,0,.11,3.4,.11,basalt,metal,pole)
  panel(0,3.22,0,.08,.79,2.65,basalt)
  panel(s*.042,3.22,0,2.62,.76,1,0xffffff,sign,signFace,s*Math.PI/2)
 }
 // Lightweight station shelter with indirect luminous soffit and timber benches.
 const add=fixtures(shelter,-h-3.21)
 for(let j=-1;j<=1;j++){
  add(j*2.09,1.55,-.84,2.06,2.57,.052,0x81a6af,glass)
  add(j*2.09,3.075,.12,2.088,.18,2.27,basalt)
  add(j*2.09,2.97,.29,1.92,.034,.142,0xffebbd,lamp)
 }
 for(let j=-1.5;j<=1.5;j++)add(j*2.09,1.57,-.76,.105,2.91,.12,basalt)
 for(const j of [-1,1]){
  add(j*1.44,.364,-.29,.12,.48,.45,basalt)
  add(j*1.44,.55,-.33,2.69,.092,.51,bronze,seat)
 }
 if(id===6){
  for(let m=1;m<L;m+=2){
   const viaduct=fixtures(m,0)
   viaduct(0,7.97,0,2.06,.72,4.81,0xb9b6b0,seat)
   for(const s of [-1,1]){
    viaduct(0,8.46,s*2.33,2.06,.66,.22,0x959997,seat)
    viaduct(0,8.36,s*1.15,2.06,.08,.13,basalt)
   }
   if(m%28===1){
    viaduct(0,3.75,0,1.16,7.64,.7,0x959992,seat)
    viaduct(0,7.24,0,1.5,.79,3.56,0x959992,seat)
   }
  }
  for(let j=-12;j<=12;j++){
   const platform=fixtures(L*.5+j*2,4.45)
   platform(0,8.14,0,2.06,.63,4.21,0xd9c7b0,seat)
   platform(0,8.469,-1.82,2.06,.032,.28,0xeea932,seat)
   platform(0,9.53,1.97,2.06,.07,.09,basalt)
   platform(0,8.97,1.97,.095,1.12,.095,basalt)
   platform(0,9.012,1.966,1.89,.82,.051,0xa3c4c7,glass)
   platform(0,12.18,-.4,2.07,.13,.37,0xfff2d7,lamp)
   if(j%4===0){
    platform(0,6.35,1.75,.29,12.84,.34,basalt)
    platform(0,12.18,-4.05,.22,.23,9.55,basalt)
   }
   for(let k=-5;k<=5;k++)platform(0,13.72-.059*k*k,k-4.45,2.045,.14,1.18,k%4?0xf2eddf:0x374e58,k%4?metal:glass,box,0,.113*k)
  }
 }
 const strips=[deck.finish(road),pave.finish(sidewalk),lines.finish(paint),curb.finish(paint)]
 group.add(kit.finish(),...strips)
 return {group,shelter,bayM,bayOff,top,
  update(color:number,night:number){
   red.color.set(color===2?0xff2616:0x4e1815);amber.color.set(color===1?0xffb437:0x4c3512);green.color.set(color===0?0x18ff7c:0x082d20)
   lights.forEach(light=>light.intensity=night*185)
   spot.opacity=night*.31;sign.emissiveIntensity=.08+night*.6
   road.color.copy(asphalt.color);road.roughness=asphalt.roughness
  },
  clear(){strips.forEach(m=>m.geometry.dispose());map.dispose();sign.dispose()}
 }
}
