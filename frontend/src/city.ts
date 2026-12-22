import {branch,foliage,maps} from './assets'
import * as T from 'three'
type Poly=[number[],number[],number,number,number,number]
type Line=[number[],number,number,number]
export type Data={places:[string,number,number,number][],boundary:number[],streets:number[][],tiles:string[],dem:number[][],roads:Line[],stream:Line[],rail:Line[],water:Poly[],green:Poly[],buildings:Poly[],industrial:Poly[]}
const colors=new Map<number,T.Color>()
function color(n:number){if(!colors.has(n))colors.set(n,new T.Color(n));return colors.get(n)!}
export const cityNight={value:0}
const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88,flatShading:true})
// World-space mineral grain, kept faint so it does not mask the mapped edges.
mat.onBeforeCompile=shader=>{
 shader.uniforms.nightCity=cityNight
 shader.vertexShader='varying vec3 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surface=position;')
 shader.fragmentShader='uniform float nightCity;varying vec3 surface;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 point=surface.xz+surface.y*vec2(.35,.88);
 float noise=fract(sin(dot(floor(point*6.),vec2(12.9898,78.233)))*43758.5453);
 diffuseColor.rgb*=.84+(noise-.5)*.12*(1.-smoothstep(40.,220.,length(vViewPosition)));
 vec3 faceDir=normalize(cross(dFdx(surface),dFdy(surface)));
 float wall=1.-smoothstep(.06,.4,abs(faceDir.y));
 vec2 grid=vec2(dot(surface.xz,normalize(vec2(-faceDir.z,faceDir.x)+.00001))/3.36,surface.y/3.1);
 vec2 cell=abs(fract(grid)-.5);
 float win=wall*(1.-smoothstep(.21,.25,max(cell.x,cell.y)))*smoothstep(320.,410.,length(vViewPosition));
 float group=fract(sin(dot(floor(grid),vec2(271.71,644.23)))*455.98);
 diffuseColor.rgb*=mix(.66,1.,wall)*mix(vec3(1.),vec3(.15,.23,.29),win);
 
 ` ).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=vec3(.83,.50,.21)*win*step(.58,group)*nightCity;`)
}
class Batch{
 p:number[]=[];c:number[]=[];idx:number[]=[]
 vertex(x:number,y:number,z:number,n:number){
 this.p.push(x,y,z);const c=color(n);this.c.push(c.r,c.g,c.b)
 }
 quad(a:number,b:number,c:number,d:number){this.idx.push(a,b,c,a,c,d)}
 finish(group:T.Group,material=mat){
 if(!this.idx.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.idx)
 const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;group.add(mesh)
 return mesh
 }
}
export function city(d:Data,scene:T.Scene){
 const layers=Object.fromEntries(['Buildings','Roads','Water','Terrain','Landmarks','Green spaces','Railway','Study boundary'].map(k=>[k,new T.Group()]))
 scene.add(...Object.values(layers))
 function ground(x:number,z:number){
 const u=(x+10400)/40,v=(z+5400)/40,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 if(i<0||j<0||i>=470||j>=325)return 0
 const r=d.dem[j],s=d.dem[j+1]
 return (r[i]*(1-a)+r[i+1]*a)*(1-b)+(s[i]*(1-a)+s[i+1]*a)*b-600
 }
 const land=new Batch(),edge=d.boundary
 for(let j=0;j<d.dem.length;j++){
 const z=j*40-5400,cuts:number[]=[]
 for(let k=2;k<edge.length;k+=2){
 const a=edge[k-1],b=edge[k+1]
 if((a>z)!=(b>z))cuts.push(edge[k-2]+(z-a)/(b-a)*(edge[k]-edge[k-2]))
 }
 cuts.sort((a,b)=>a-b)
 for(let i=0;i<471;i++){
 const x=i*40-10400,y=d.dem[j][i]-600,id=j*471+i
 land.vertex(x,y,z,y>65?0xa8b293:y>20?0xc5c4ad:0xd4cdb8)
 if(i&&j&&cuts.filter(q=>q<x).length%2)land.quad(id-472,id-1,id,id-471)
 }}
 land.finish(layers.Terrain)
 function ribbon(batch:Batch,p:number[],width:number,lift:number,col:number){
 for(let k=2;k<p.length;k+=2){
 const x=p[k-2],z=p[k-1],a=p[k]-x,b=p[k+1]-z,len=Math.hypot(a,b)
 if(!len)continue
 const dx=b/len*width/2,dz=-a/len*width/2,N=Math.ceil(len/18)
 for(let j=0;j<=N;j++){
 const u=x+a*j/N+(j===0?-.15:j===N?.15:0)*a/len,v=z+b*j/N+(j===0?-.15:j===N?.15:0)*b/len,id=batch.p.length/3
 for(const sign of [1,-1])batch.vertex(u+sign*dx,ground(u+sign*dx,v+sign*dz)+(lift===1.74?.24+1.5*Math.min(1,Math.hypot(u-p[0],v-p[1])/12,Math.hypot(u-p[p.length-2],v-p[p.length-1])/12):lift),v+sign*dz,col)
 if(j)batch.quad(id-2,id-1,id+1,id)
 }}}
 const boundary=new Batch()
 ribbon(boundary,edge,38,3,0x18775f);boundary.finish(layers['Study boundary'],new T.MeshStandardMaterial({side:T.DoubleSide,transparent:true,vertexColors:true}))
 for(const [key,arr,col,h] of [['Roads',d.roads,0x606363,.24],['Railway',d.rail,0x44362e,.46],['Water',d.stream,0x518c9c,.18]] as const){
 const batch=new Batch()
 for(const [p,w,br] of arr){
 ribbon(batch,p,w,h+br*1.5,w===2?0xb79e80:col)
 if(key==='Railway')ribbon(batch,p,1.5,h+br*1.5+.08,0xb39979)
 }
 batch.finish(layers[key])
 }
 for(const [key,arr,col,lift] of [['Water',d.water,0x518c9c,.14],['Green spaces',d.green,0x8da569,.11],['Terrain',d.industrial,0xc3b9a7,.08]] as const){
 const batch=new Batch()
 function triangle(a:number,b:number,c:number,e:number,f:number,g:number){
 const lengths=[Math.hypot(a-c,b-e),Math.hypot(c-f,e-g),Math.hypot(f-a,g-b)]
 const max=Math.max(...lengths)
 if(max>30){
 if(max===lengths[0]){
 const u=(a+c)/2,v=(b+e)/2
 triangle(a,b,u,v,f,g);triangle(u,v,c,e,f,g)
 }else if(max===lengths[1])triangle(c,e,f,g,a,b)
 else triangle(f,g,a,b,c,e)
 return
 }
 const id=batch.p.length/3
 batch.vertex(a,ground(a,b)+lift,b,col);batch.vertex(c,ground(c,e)+lift,e,col);batch.vertex(f,ground(f,g)+lift,g,col);batch.idx.push(id,id+1,id+2)
 }
 for(const [p,t] of arr)for(let i=0;i<t.length;i+=3){
 const a=t[i]*2,b=t[i+1]*2,c=t[i+2]*2
 triangle(p[a],p[a+1],p[b],p[b+1],p[c],p[c+1])
 }
 batch.finish(layers[key])
 }
 const skips=new Map<string,number[]>()
 const batches=new Map<string,Batch>(),palette=[0xddc2a4,0xaba690,0xc89a81,0xe9dfcc,0xc9b493,0x8bada4,0xe5c6af,0xa2a4ae,0xdd9b72,0xb79b8e,0xf3e7cc]
 const confidence=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 for(const [p,t,h,k,m,i] of d.buildings){
 const key=Math.floor(p[0]/1000)+'/'+Math.floor(p[1]/1000)
 if(!batches.has(key))batches.set(key,new Batch())
 const batch=batches.get(key)!,start=batch.p.length/3,n=p.length/2
 if(!skips.has(key))skips.set(key,[])
 skips.get(key)!.push(i,t.length+n*6)
 const roof=ground(p[0],p[1])+h
 for(let j=0;j<n;j++){
 const x=p[j*2],z=p[j*2+1]
 batch.vertex(x,roof,z,[palette[(i*17)%11],0x869ba2,0xb0bbb9,0xd38b53,palette[i%11]][k])
 batch.vertex(x,ground(x,z)-.5,z,k===1?0xa2b0b3:k===3?0xb47043:palette[i%11])
 batch.quad(start+j*2,start+j*2+1,start+((j+1)%n)*2+1,start+((j+1)%n)*2)
 }
 for(const a of t)batch.idx.push(start+a*2)
 }
 const offsets=new Map<string,number>()
 for(const [key,b] of batches){
 const mesh=b.finish(layers.Buildings)!
 mesh.castShadow=true
 mesh.userData.base=mesh.geometry.getAttribute('color')
 mesh.userData.alt=new T.Float32BufferAttribute(new Float32Array(b.c.length),3)
 mesh.name=key;offsets.set(key,0)
 }
 const meshes=new Map(layers.Buildings.children.map(m=>[m.name,m]))
 for(const [p,,, ,method] of d.buildings){
 const key=Math.floor(p[0]/1000)+'/'+Math.floor(p[1]/1000),m=meshes.get(key)!,c=color([0xda8b37,0x507bc1,0x219486][method])
 let off=offsets.get(key)!
 for(let i=0;i<p.length;i++)m.userData.alt.setXYZ(off++,c.r,c.g,c.b)
 offsets.set(key,off)
 }
 batches.clear()
 // Indicative steps follow mapped bank vertices. No surveyed stair dimensions.
 const ghat=new Batch()
 for(const [p] of d.water){
 for(let i=2;i<p.length;i+=2){
 const a=p[i-2],b=p[i-1],dx=p[i]-a,dz=p[i+1]-b,L=Math.hypot(dx,dz)
 if(a<230||a>310||b< -870||b> -635||L>90||!L)continue
 for(let j=0;j<8;j++){
 const u=dz/L*(j+.5)*.62,v=-dx/L*(j+.5)*.62
 const rise=.22+j*.115
 ribbon(ghat,[a+u,b+v,a+dx+u,b+dz+v],.67,rise,j%2?0xa18871:0xb29a82)
 const x0=a+u-dz/L*.31,z0=b+v+dx/L*.31
 const start=ghat.p.length/3
 for(const t of [0,1]){
 const x=x0+dx*t,z=z0+dz*t,y=ground(x,z)+rise
 ghat.vertex(x,y,z,0x9c826a)
 ghat.vertex(x,y-.155,z,0x705543)
 }
 ghat.quad(start,start+1,start+3,start+2)
 }}
 }
 ghat.finish(layers.Water)
 const cube=new T.BoxGeometry(),spire=new T.LatheGeometry([[1,-.48],[1,-.4],[.85,-.37],[.96,-.35],[.82,-.31],[.74,-.22],[.83,-.21],[.68,-.17],[.47,.04],[.54,.065],[.4,.08],[.31,.17],[.17,.25],[.35,.255],[.38,.3],[.2,.34],[.11,.355],[.14,.379],[.04,.41],[0,.56]].map(([r,y])=>new T.Vector2(r,y)),12)
 const solid=new T.MeshStandardMaterial({roughness:.8,map:maps[4]})
 const panes=new T.MeshStandardMaterial({roughness:.24,metalness:.48,envMapIntensity:1.3})
 const glazing=cube.clone()
 const glowing=cube.clone()
 const windowsAtNight=panes.clone()
 windowsAtNight.onBeforeCompile=s=>{
 s.uniforms.cityNight=cityNight
 s.fragmentShader='uniform float cityNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=cityNight*vec3(.92,.51,.19);`)
 }
 const tank=new T.CylinderGeometry(.49,.5,1,12)
 const taper=new T.CylinderGeometry(.23,.5,1,7)
 const streets=new Set([361247974,116833045,213457979,662298024,663453559,436682779,738171256,230310972])
 const details=Object.fromEntries(['Buildings','Roads','Green spaces','Railway'].map(key=>{
 const group=new T.Group();layers[key].add(group);return [key,group]}))
 let active='',generation=0,pending=false
 function clear(){
 for(const group of Object.values(details)){
 for(const m of group.children)(m as T.InstancedMesh).dispose()
 group.clear()
 }}
 // Leave space for intersecting streets at actual shared vertices.
 const junctions=new Map<string,number>()
 for(const [p,w,br,id] of d.roads){
 if(br)continue
 for(let j=0;j<p.length;j+=2){
 const key=p[j]+','+p[j+1]
 const previous=junctions.get(key)
 junctions.set(key,previous===undefined||previous===id?id:-1)
 }}
 async function detail(x:number,z:number,enabled:boolean){
 const keys=enabled?d.tiles.filter(k=>{const [i,j]=k.split('_').map(Number);return Math.abs(i*500+250-x)<600&&Math.abs(j*500+250-z)<600}):[]
 const key=keys.join(',')
 if(key===active)return
 active=key;const token=++generation
 clear();pending=!!key
 if(!key)return
 const tiles:Poly[][]=await Promise.all(keys.map(k=>fetch('/geography/'+k+'.json').then(r=>r.json())))
 if(token!==generation)return
 const groups=new Map<string,{geometry:T.BufferGeometry,layer:string,items:number[][]}>()
 function put(layer:string,geometry:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,l:number,r:number,c:number){
 const key=layer+geometry.id
 if(!groups.has(key))groups.set(key,{geometry,layer,items:[]})
 groups.get(key)!.items.push([x,y,z,w,h,l,r,c])
 }
 for(const tile of tiles)for(const [p,,h,k,,id] of tile){
 if(hidden.has(id))continue
 if(Math.hypot(p[0]-x,p[1]-z)>400)continue
 const base=ground(p[0],p[1]),roof=base+h
 let cx=0,cz=0
 for(let j=0;j<p.length;j+=2){
 const a=p[j],b=p[j+1],dx=p[(j+2)%p.length]-a,dz=p[(j+3)%p.length]-b,L=Math.hypot(dx,dz),r=-Math.atan2(dz,dx)
 cx+=a;cz+=b
 if(L<1)continue
 const box=(u:number,y:number,w:number,h:number,l:number,c:number)=>put('Buildings',c===0x37525b?glazing:c===0x455d61?glowing:cube,a+dx*u,y,b+dz*u,w,h,l,r,c)
 box(.5,roof,L,.45,.36,k===1?0x456278:0xf6e5c9)
 const n=Math.min(35,Math.floor(L/(k===1?6:3.4)))
 for(let q=0;q<n;q++){
 const u=(q+.5)/n
 for(let f=0;f<(k===1?1:Math.floor(h/3));f++){
 const y=base+f*3.1+1.6
 box(u,k===1?roof-2:y,k===2?L/n-.14:1.55, k===2?2.5:1.48,.19,k===3?0x713c25:(id+f*7+q*3+j)%8<3?0x455d61:0x37525b)
 if(!k||k===4){
 const stone=[0xceb89a,0x885239,0x6b7578,0xa77653,0xb7b391][id%5]
 box(u,y+.86,1.95,.14,1.05,stone)
 if(q===1&&id%3&&L>10)box(u+.93/L,y,.45,3.12,.32,stone)
 if(f===0&&q===0)box(u,y+1.09,2.62,.16,2.85,stone)
 if(Math.hypot(x-a,z-b)<148){
 box(u,y,1.62,.075,.24,0x424348);box(u,y,.06,1.58,.25,0x424348)
 box(u,y-.8,1.86,.113,.47,stone)
 if(f>0&&(id+q)%3===0){
 box(u,y-1.34,2.58,.22,2.4,stone)
 box(u,y-.41,2.5,.076,2.42,0x3a4042)
 for(let j=-3;j<=3;j++)box(u+j*.38/L,y-.87,.045,.88,2.34,0x424344)
 }
 }
 }
 }
 if(q===0)box(u,base+1.24,Math.min(2,L/n),2.5,.25,0x654c39)
 }
 }
 cx*=2/p.length;cz*=2/p.length
 if(k===1&&p.length===8){
 const w=Math.hypot(p[2]-p[0],p[3]-p[1]),l=Math.hypot(p[4]-p[2],p[5]-p[3])
 if(w>5&&l>5&&Math.abs((p[2]-p[0])*(p[4]-p[2])+(p[3]-p[1])*(p[5]-p[3]))<.08*w*l){
 const r=-Math.atan2(p[3]-p[1],p[2]-p[0])
 for(let j=0;j<12;j++){
 const u=l*((j+.5)/12-.5)
 put('Buildings',cube,cx+u*Math.sin(r),roof+.22+Math.min(j,11-j)*.19,cz+u*Math.cos(r),w+.4,.24,l/12+.08,r,j%3?0x849ba8:0x9eb1bb)
 }}}
 if(k===3)put('Buildings',spire,cx,roof+2,cz,2,5,2,0,0xc37538)
 if((k===0||k===4)&&p.length===8){
 const span=Math.hypot(p[2]-p[0],p[3]-p[1])
 const depth=Math.hypot(p[4]-p[2],p[5]-p[3])
 if(Math.min(span,depth)>6){
 const angle=-Math.atan2(p[3]-p[1],p[2]-p[0])
 const vx=Math.cos(angle),vz=-Math.sin(angle)
 if(id%4!==2){
 put('Buildings',cube,cx-vx*1.6,roof+1.08,cz-vz*1.6,2.36,2.16,2.6,angle,palette[id%11])
 put('Buildings',cube,cx-vx*1.6,roof+2.21,cz-vz*1.6,2.57,.16,2.82,angle,0xd2c6af)
 }
 if(id%3===0){
 put('Buildings',tank,cx+vx,roof+.77,cz+vz,1.42,1.55,1.42,0,0x252c2b)
 put('Buildings',tank,cx+vx,roof+1.58,cz+vz,.73,.14,.73,0,0x2b3534)
 }else if(hidden.size){
 for(let t=-1;t<=1;t++)put('Buildings',glazing,cx+vx*1.5-vz*t*1.21,roof+.52,cz+vz*1.5+vx*t*1.21,2,.15,1.14,angle,0x1d3854)
 }
 }}
 
 }
 const nearby=d.roads.filter(([p])=>Math.hypot(p[0]-x,p[1]-z)<900)
 function tree(a:number,b:number){
 for(const [p,w] of nearby)for(let j=2;j<p.length;j+=2){
 const dx=p[j]-p[j-2],dz=p[j+1]-p[j-1],u=a-p[j-2],v=b-p[j-1]
 const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
 if((u-t*dx)**2+(v-t*dz)**2<(w/2+.35)**2)return
 }
 const y=ground(a,b)
 put('Green spaces',taper,a,y+2,b,.32,4,.32,0,0x705337)
 for(let j=0;j<12;j++)put('Green spaces',branch,a+Math.cos(j*2.4)*1.13,y+4.4+Math.sin(j),b+Math.sin(j*2.4)*1.13,3.5,3.7,2,j*2.4,0xf1ffd3)
 }
 for(const [p] of d.green)for(let j=0;j<p.length;j+=6)if(Math.hypot(p[j]-x,p[j+1]-z)<500)tree(p[j],p[j+1])
 for(const [p,w,br,id] of [...d.roads,...d.rail]){
 if(hidden.size&&streets.has(id))continue
 for(let j=2;j<p.length;j+=2){
 const a=p[j-2],b=p[j-1],dx=p[j]-a,dz=p[j+1]-b,L=Math.hypot(dx,dz),r=-Math.atan2(dz,dx)
 if(!L||Math.hypot(a-x,b-z)>550)continue
 const rail=w===3
 for(let q=1;q<L;q+=rail?1:6){
 const u=a+dx*q/L,v=b+dz*q/L,y=ground(u,v)+br*1.5
 if(rail)put('Railway',cube,u,y+.58,v,.2,.15,2.65,r,0x544941)
 else if(w>=5)put('Roads',cube,u,y+.29,v,2,.012,.12,r,0xf5edcf)
 if(q%30===1&&q>6&&q<L-5&&L>12&&w>=5&&!br){
 const X=u+dz/L*(w/2+.65),Z=v-dx/L*(w/2+.65)
 put('Roads',cube,X,y+2.7,Z,.1,5.4,.1,r,0x465055)
 put('Roads',cube,X,y+5.38,Z,.28,.14,1.35,r,0x495056)
 tree(u-dz/L*(w/2+1.3),v+dx/L*(w/2+1.3))
 }}
 if(!rail&&!br&&w>=5&&L>6)for(const side of [-1,1]){
 const n=Math.ceil(L/6)
 const atStart=junctions.get(a+','+b)===-1,atEnd=junctions.get(p[j]+','+p[j+1])===-1
 for(let seg=0;seg<n;seg++){
 if((atStart&&seg*L/n<4)||(atEnd&&(n-seg-1)*L/n<4))continue
 const X=a+dx*(seg+.5)/n+side*dz*(w/2+.58)/L,Z=b+dz*(seg+.5)/n-side*dx*(w/2+.58)/L
 put('Roads',cube,X,ground(X,Z)+.17,Z,L/n,.37,1.14,r,seg%2?0xc1b5a4:0xb5ab9c)
 }}
 if(br){
 const n=Math.ceil(L/2.4)
 for(let j=0;j<n;j++){
 const x=a+dx*(j+.5)/n,z=b+dz*(j+.5)/n,y=ground(x,z)+br*1.5+.24
 put('Roads',cube,x,y-.33,z,L/n+.05,.52,w+.16,r,0x8a7e70)
 for(const sign of [-1,1]){
 const sideX=x+sign*dz*w*.5/L,sideZ=z-sign*dx*w*.5/L
 put('Roads',cube,sideX,y+.48,sideZ,.13,1.08,.14,r,0x454642)
 for(const h of [.16,.54,1])put('Roads',cube,sideX,y+h,sideZ,L/n+.035,.083,.12,r,0x927654)
 }
 if(j%6===1)put('Roads',cube,x,y-1.4,z,.82,2.21,w*.67,r,0x877663)
 }
 }
 }}
 const tmp=new T.Object3D()
 for(const {geometry,layer,items} of groups.values()){
 const mesh=new T.InstancedMesh(geometry,geometry===branch?foliage:geometry===glazing?panes:geometry===glowing?windowsAtNight:solid,items.length)
 items.forEach(([a,y,b,w,h,l,r,c],i)=>{tmp.position.set(a,y,b);tmp.rotation.y=r;tmp.scale.set(w,h,l);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color(c))})
 mesh.castShadow=mesh.receiveShadow=true;details[layer].add(mesh)
 }
 pending=false
 }
 function classify(on:boolean){
 for(const m of meshes.values()){
 const mesh=m as T.Mesh
 mesh.geometry.setAttribute('color',on?m.userData.alt:m.userData.base);mesh.material=on?confidence:mat
 }}
 let hidden=new Set<number>()
 function replace(ids:Set<number>){
 hidden=ids;active='invalid'
 for(const [key,list] of skips){
 const m=meshes.get(key) as T.Mesh
 const g=m.geometry,original=m.userData.original??=g.index
 if(!ids.size){g.setIndex(original);continue}
 if(m.userData.filtered){g.setIndex(m.userData.filtered);continue}
 let start=0;const keep:number[]=[]
 for(let k=0;k<list.length;k+=2){
 const end=start+list[k+1]
 if(!ids.has(list[k]))for(let j=start;j<end;j++)keep.push(original.array[j])
 start=end
 }
 g.setIndex(keep.length===start?original:keep);m.userData.filtered=g.index
 }}
 return {layers,ground,detail,replace,classify,busy:()=>pending}
}
