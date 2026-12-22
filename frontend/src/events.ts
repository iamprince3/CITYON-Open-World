import * as T from 'three'
import {car} from './assets'
import type {Ground} from './corridor'
import {obstacle} from './v10'
type Course={name:string,kind:string,points:number[][],laps:number,length:number}
export const courses:Course[]=await fetch('/events.json').then(r=>r.json())
courses.push({...courses[0],kind:'Duel',name:'Ghost rival · '+courses[0].name})
export function competition(scene:T.Scene,ground:Ground){
 const gate=new T.Group(),posts=new T.MeshBasicMaterial({color:0x62ffe0})
 for(const side of [-1,1]){
 const pole=new T.Mesh(new T.CylinderGeometry(.1,.12,4.6,8),posts)
 pole.position.set(0,2.3,side*3.8);gate.add(pole)
 }
 const bar=new T.Mesh(new T.BoxGeometry(.22,.35,7.82),posts)
 bar.position.y=4.56;gate.add(bar)
 const rival=car(0,1)
 rival.traverse(o=>{if(o instanceof T.Mesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.64}})
 gate.visible=rival.visible=false;scene.add(gate,rival)
 let index=-1,lap=0,checkpoint=1,elapsed=0,finished=false,lapStart=0,time=0,rivalSpeed=0,rivalDistance=0,rivalFinish=Infinity
 let points:number[][]=[],laps:number[]=[]
 function start(i:number){
 index=i;obstacle.racing=true;finished=false;elapsed=-3;checkpoint=1;lap=1;lapStart=time=rivalSpeed=rivalDistance=0;rivalFinish=Infinity;laps=[]
 const path=courses[i].points.map(p=>[...p])
 if(i===0||i===3)for(const j of [0,1])path[1][j]+=(path[0][j]-path[1][j])*.025
 points=[path[0]]
 for(let j=1;j<path.length;j++){
 const [a,b]=path[j-1],[x,z]=path[j],n=Math.ceil(Math.hypot(x-a,z-b)/90)
 for(let k=1;k<=n;k++)points.push([a+(x-a)*k/n,b+(z-b)*k/n])
 }
 const [a,b]=points[0],[x,z]=points[1]
 gate.visible=true;rival.visible=i===3
 mark()
 return {x:a,z:b,yaw:-Math.atan2(z-b,x-a)}
 }
 function mark(){
 const [x,z]=points[checkpoint],[a,b]=points[checkpoint-1]
 gate.position.set(x,ground(x,z)+.25,z);gate.rotation.y=-Math.atan2(z-b,x-a)
 }
 function tick(dt:number,x:number,z:number){
 if(index<0||finished)return
 elapsed+=dt
 const route=courses[index],p=points[checkpoint],q=points[checkpoint-1],dx=p[0]-q[0],dz=p[1]-q[1],l=Math.hypot(dx,dz)
 if(index===3){
 const [u,v]=points[0],a=gate.rotation.y
 rivalSpeed=Math.min(52,rivalSpeed+(elapsed>0?dt*5.35:0))
 rivalDistance=Math.min(route.length*.975,rivalDistance+rivalSpeed*dt)
 if(rivalDistance===route.length*.975&&!Number.isFinite(rivalFinish))rivalFinish=elapsed
 const X=u+Math.cos(a)*rivalDistance+Math.sin(a)*2.2,Z=v-Math.sin(a)*rivalDistance+Math.cos(a)*2.2
 rival.position.set(X,ground(X,Z)+.24,Z);rival.rotation.y=a
 for(const w of rival.userData.wheels)w.rotation.z=-rivalDistance/.35
 }
 if(elapsed<0)return
 const along=((x-p[0])*dx+(z-p[1])*dz)/l,cross=Math.abs((x-p[0])*dz-(z-p[1])*dx)/l
 if(along<-.5||along>4.5||cross>4.2)return
 if(++checkpoint===points.length){
 laps.push(elapsed-lapStart);lapStart=elapsed
 if(lap===route.laps){
 finished=true;time=elapsed;gate.visible=false
 try{localStorage.setItem('cityon.best.'+index,String(Math.min(best(),time)))}catch{}
 return
 }
 lap++;checkpoint=1
 }
 mark()
 }
 function best(){try{return Number(localStorage.getItem('cityon.best.'+index))||Infinity}catch{return Infinity}}
 function info(x:number,z:number){
 const total=courses[index]?.laps
 const place=index===3?(finished?time<=rivalFinish:Math.hypot(x-points[0][0],z-points[0][1])>=rivalDistance)?'1 / 2':'2 / 2':'Solo'
 return {index,lap,total,checkpoint,elapsed,finished,time,place,laps,best:best(),count:points.length-1}
 }
 return {start,tick,info,get active(){return index>=0},get locked(){return index>=0&&(elapsed<0||finished)},get finished(){return finished},get route(){return index<0?[]:points},stop(){index=-1;obstacle.racing=gate.visible=rival.visible=false}}
}
