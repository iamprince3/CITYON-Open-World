// Optional steering assistance. Follow only shared vertices, never snap position.
import {MathUtils} from 'three'
const {cos,sin,hypot,abs}=Math
export function navigatorForRoads(){
 const joins=new Map<string,number[][]>()
 function connect(segment:number[]){
 const [x,z,u,v]=segment
 for(const key of [x+','+z,(x+u).toFixed(2)+','+(z+v).toFixed(2)]){
 const norm=key.split(',').map(n=>Number(n).toFixed(2)).join(',')
 if(!joins.has(norm))joins.set(norm,[])
 joins.get(norm)!.push(segment)
 }}
 function steering(lines:number[][],x:number,z:number,a:number,speed:number){
 const dirX=cos(a),dirZ=-sin(a)
 let best=Infinity,road:number[]|undefined
 for(const seg of lines){
 const [p,q,u,v,w,h]=seg,len=hypot(u,v)
 if(!len||w<1.35||h===.385)continue
 const f=MathUtils.clamp(((x-p)*u+(z-q)*v)/(len*len),0,1)
 const rank=hypot(p+u*f-x,q+v*f-z)+10*(1-abs((dirX*u+dirZ*v)/len))
 if(rank<best){best=rank;road=seg}
 }
 if(!road||best>7)return 0
 let distance=MathUtils.clamp(5+speed*.33,5,20),dx=dirX,dz=dirZ,X=x,Z=z
 for(let i=0;i<10;i++){
 let [p,q,u,v,w]:number[]=road
 if(dx*u+dz*v<0){p+=u;q+=v;u=-u;v=-v}
 const len=hypot(u,v)
 dx=u/len;dz=v/len
 const toEnd=i?len:MathUtils.clamp((p+u-x)*dx+(q+v-z)*dz,0,len)
 const offset=Math.min(1.45,Math.max(0,w-1.34)*.52)
 X=p+u+dz*offset;Z=q+v-dx*offset
 if(distance<=toEnd){X-=(toEnd-distance)*dx;Z-=(toEnd-distance)*dz;break}
 distance-=toEnd
 const key=(p+u).toFixed(2)+','+(q+v).toFixed(2)
 let next:number[]|undefined,score=.53
 for(const seg of joins.get(key)||[]){
 if(seg===road||seg[4]<1.35)continue
 const [l,m,b,c]=seg,sign=hypot(p+u-l,q+v-m)<.01?1:-1
 const alignment=sign*(dx*b+dz*c)/hypot(b,c)
 if(alignment>score){next=seg;score=alignment}
 }
 if(!next)break
 road=next
 }
 const error=-(X-x)*sin(a)-(Z-z)*cos(a)
 const wheel=Math.atan2(5.36*error,(X-x)**2+(Z-z)**2)
 return MathUtils.clamp(wheel/Math.min(.55,Math.atan(26.3/(speed*speed+.01))),-1,1)
 }
 return {connect,steering}
}
