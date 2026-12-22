import type {Data} from './city'
import {courses} from './events'
type Point=number[]
export function atlas(root:HTMLElement,d:Data,current:()=>number[],garages:number[][],close:()=>void){
 const box=document.createElement('div');box.id='atlas';box.hidden=true
 box.innerHTML='<canvas></canvas><div><button>‹ Back</button><select aria-label="Destination"><option>Set destination</option></select><button>−</button><button>+</button><button>Locate</button><button>Clear</button></div><output></output>'
 root.append(box)
 const c=box.querySelector('canvas')!,g=c.getContext('2d')!,buttons=box.querySelectorAll('button'),select=box.querySelector('select')!,label=box.querySelector('output')!
 const nodes:Point[]=[],graph:number[][]=[],lookup=new Map<string,number>()
 function node(x:number,z:number){
 const k=x+','+z
 if(!lookup.has(k)){lookup.set(k,nodes.length);nodes.push([x,z]);graph.push([])}
 return lookup.get(k)!
 }
 for(const [p,w] of d.roads)if(w>=3)for(let i=2;i<p.length;i+=2){
 const a=node(p[i-2],p[i-1]),b=node(p[i],p[i+1]);graph[a].push(b);graph[b].push(a)
 }
 const dist=(p:Point,q:Point)=>Math.hypot(p[0]-q[0],p[1]-q[1])
 let path:Point[]=[],destination='',remaining=0,cx=0,cz=0,scale=.11,drag=false
 function set(target:Point,name:string){
 const pos=current(),n=nodes.length
 function snap(p:Point){
 let best=Infinity,ends=[0,0],point:Point=[]
 for(let i=0;i<n;i++)for(const j of graph[i]){
 if(i>=j)continue
 const [a,b]=nodes[i],dx=nodes[j][0]-a,dz=nodes[j][1]-b
 const t=Math.max(0,Math.min(1,((p[0]-a)*dx+(p[1]-b)*dz)/(dx*dx+dz*dz)))
 const x=a+dx*t,z=b+dz*t,rank=(x-p[0])**2+(z-p[1])**2
 if(rank<best){point=[x,z];ends=[i,j];best=rank}
 }
 return {point,ends}
 }
 const src=snap(pos),dst=snap(target)
 const start=src.ends[0],end=dist(dst.point,nodes[dst.ends[0]])<dist(dst.point,nodes[dst.ends[1]])?dst.ends[0]:dst.ends[1],cost=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1)
 const queue=new Set(src.ends);for(const j of queue)cost[j]=dist(src.point,nodes[j])
 while(queue.size){
 let u=-1,best=Infinity
 for(const j of queue){const score=cost[j]+dist(nodes[j],nodes[end]);if(score<best){best=score;u=j}}
 if(u===end)break
 queue.delete(u)
 for(const v of graph[u]){
 const alt=cost[u]+dist(nodes[u],nodes[v])
 if(alt<cost[v]){cost[v]=alt;prev[v]=u;queue.add(v)}
 }}
 path=[]
 if(!Number.isFinite(cost[end])){label.textContent='No connected route to the nearest road';destination='';draw();return}
 for(let i=end;i!==-1;i=prev[i])path.unshift(nodes[i])
 path.unshift(src.point);if(src.ends[0]===dst.ends[0]&&src.ends[1]===dst.ends[1])path=[src.point];path.push(dst.point);destination=name;remaining=path.slice(1).reduce((s,p,i)=>s+dist(path[i],p),0);cx=(nodes[start][0]+nodes[end][0])/2;cz=(nodes[start][1]+nodes[end][1])/2;scale=Math.min(.35,innerWidth*.78/(1+Math.abs(nodes[start][0]-nodes[end][0])),innerHeight*.74/(1+Math.abs(nodes[start][1]-nodes[end][1])))
 label.textContent=name+' · '+(remaining/1000).toFixed(2)+' km · nearest road · drag to pan'
 draw()
 }
 d.places.forEach(([name],i)=>select.add(new Option(name,String(i))))
 const approach=d.roads.find(p=>p[3]===230300981)![0];select.add(new Option('Dwarka · bridge approach','bridge'))
 select.onchange=()=>{if(select.value==='bridge'){set(approach.slice(-2),'Dwarka bridge');return}if(select.selectedIndex){const [name,,x,z]=d.places[+select.value];set([x,z],name)}}
 function zoom(n:number){scale=Math.max(.021,Math.min(7,scale*n));draw()}
 buttons[0].onclick=close;buttons[1].onclick=()=>zoom(.65);buttons[2].onclick=()=>zoom(1.55)
 buttons[3].onclick=()=>{[cx,cz]=current();draw()}
 buttons[4].onclick=()=>{path=[];destination='';select.selectedIndex=0;label.textContent='Choose a destination or click a road';draw()}
 c.onwheel=e=>{e.preventDefault();e.stopPropagation();zoom(e.deltaY>0?.78:1.28)}
 let px=0,pz=0,shift=0
 c.onpointerdown=e=>{drag=true;px=e.clientX;pz=e.clientY;shift=0;c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(drag){cx-=(e.clientX-px)/scale;cz-=(e.clientY-pz)/scale;shift+=Math.hypot(e.clientX-px,e.clientY-pz);px=e.clientX;pz=e.clientY;draw()}}
 c.onpointerup=e=>{drag=false;if(shift<6)set([cx+(e.clientX-c.width/2)/scale,cz+(e.clientY-c.height/2)/scale],'Waypoint')}
 function route(ctx:CanvasRenderingContext2D,s:number,pts:Point[]=path){
 if(!pts.length)return
 ctx.beginPath();for(const [x,z] of pts)ctx.lineTo(x,z)
 ctx.strokeStyle='#43dffc';ctx.lineWidth=4/s;ctx.stroke()
 const [a,b]=pts[pts.length-1];ctx.fillStyle='#67ffce';ctx.beginPath();ctx.arc(a,b,6/s,0,7);ctx.fill()
 }
 function draw(){
 c.width=innerWidth;c.height=innerHeight;g.fillStyle='#10212a';g.fillRect(0,0,c.width,c.height)
 g.translate(c.width/2,c.height/2);g.scale(scale,scale);g.translate(-cx,-cz)
 function line(p:Point){g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 g.fillStyle='#246486';for(const [p] of d.water){g.beginPath();line(p);g.fill()}
 for(const major of [false,true]){
 g.beginPath()
 for(const [p,w] of d.roads)if((w>=7)===major)line(p)
 g.strokeStyle=major?'#74898b':'#344853';g.lineWidth=(major?1.4:.6)/scale;g.stroke()}
 route(g,scale)
 function pin(x:number,z:number,color:string,name:string){
 g.fillStyle=color;g.beginPath();g.arc(x,z,4/scale,0,7);g.fill();g.font='600 '+13/scale+'px Arial';g.fillText(name,x+7/scale,z)}
 for(const [name,,a,b] of d.places)pin(a,b,'#e6eeea',name)
 for(const [a,b] of garages)pin(a,b,'#ffac63','G')
 for(const race of courses.slice(0,3))pin(race.points[0][0],race.points[0][1],'#f2df71',race.kind)
 const [x,z,a,u,v]=current();pin(u,v,'#ff7559','Vehicle')
 g.translate(x,z);g.rotate(-a);g.scale(1/scale,1/scale);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-14);g.lineTo(9,9);g.lineTo(-9,9);g.fill()
 }
 function guidance(){
 if(!path.length)return ''
 const pos=current()
 while(path.length>1&&(dist(pos,path[1])<=dist(pos,path[0])||dist(path[1],path[0])<.05)){remaining-=dist(path[0],path[1]);path.shift()}
 const meters=path.length>1?remaining-dist(path[0],path[1])+dist(pos,path[1]):dist(pos,path[0])
 return destination+' · '+(meters<14?'Arrived':Math.round(meters)+' m')
 }
 return {box,route,guidance,open(){[cx,cz]=current();box.hidden=false;label.textContent=destination||'Click a road · G garage · yellow race starts · drag to pan';draw()}}
}
