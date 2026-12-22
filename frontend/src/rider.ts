import * as T from 'three'
import {asset,walker} from './assets'
export function bike(body:T.Group,paint:T.Material,cycle:boolean,electric:boolean){
 const frame=new T.Group(),rubber=new T.MeshStandardMaterial({color:0x131822}),steel=new T.MeshStandardMaterial({color:0xadb9c0,metalness:.73,roughness:.23})
 body.add(frame)
 const span=cycle?.54:.707
 function tube(a:number[],b:number[],r:number,m:T.Material=steel,parent=frame){
 const A=new T.Vector3(...a),B=new T.Vector3(...b)
 const o=new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),12),m);o.position.lerpVectors(A,B,.5)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());o.castShadow=true;parent.add(o)}
 function pod(x:number,y:number,z:number,l:number,h:number,w:number,m:T.Material){
 const p=new T.Mesh(new T.SphereGeometry(1,24,14),m);p.scale.set(l,h,w);p.position.set(x,y,z);frame.add(p);p.castShadow=true;return p}
 const wheels=[-1,1].map(s=>{
 const w=new T.Group();w.position.set(s*span,.35,0);w.rotation.order='YXZ';frame.add(w)
 if(cycle){
 w.add(new T.Mesh(new T.TorusGeometry(.327,.023,10,48),rubber),new T.Mesh(new T.TorusGeometry(.304,.009,8,48),steel))
 for(let i=0;i<20;i++)tube([0,0,0],[.305*Math.sin(i*.31416),.305*Math.cos(i*.31416),0],.0028,steel,w)
 }else{const tyre=asset('Wheel');tyre.scale.z=.59;w.add(tyre)}
 return w})
 for(const s of [-1,1]){
 const z=s*(cycle?.044:.102)
 tube([span,.35,z],[.35,1.03,z],cycle?.016:.039)
 tube([-span,.35,z],[0,.33,z],cycle?.012:.046,paint)
 tube([-span,.35,z],[-.23,.8,z],cycle?.01:.033,paint)
 }
 tube([0,.32,0],[.38,.87,0],cycle?.023:.087,paint)
 tube([-.26,.92,0],[0,.32,0],.022,paint);tube([-.22,.8,0],[.38,.87,0],.022,paint)
 tube([.35,1.03,-.32],[.35,1.03,.32],.018,rubber)
 pod(-.245,.88,0,cycle?.138:.29,.049,cycle?.083:.173,rubber)
 if(!cycle){
 pod(.09,.824,0,.299,.176,.19,paint)
 pod(.078,.521,0,.367,.259,.199,rubber)
 pod(.491,.939,0,.236,.159,.214,paint).rotation.z=-.39
 pod(.659,.94,0,.056,.049,.162,new T.MeshBasicMaterial({color:0xfff5df}))
 pod(.477,1.079,0,.17,.057,.151,rubber).rotation.z=-.55
 pod(-.478,.83,0,.256,.083,.18,paint).rotation.z=-.22
 for(const s of [-1,1]){
 pod(.24,.56,s*.163,.269,.183,.067,paint).rotation.z=.61
 if(!electric)tube([-.05,.293,s*.176],[-.72,.56,s*.199],.052,steel)
 }}
 const rider=walker(9);frame.add(rider);rider.rotation.y=Math.PI/2
 const hips=rider.children[0],torso=hips.children[0]
 torso.rotation.x=.48
 if(!cycle)pod(.071,1.55,0,.15,.17,.151,rubber)
 const crank=new T.Group();frame.add(crank);crank.position.y=.33
 for(const s of [-1,1])tube([0,0,s*.091],[0,s*.15,s*.107],.012,steel,crank)
 function animate(d:number,speed:number,turn:number,on:boolean){
 rider.visible=on
 if(!cycle)frame.children[frame.children.indexOf(rider)+1].visible=on
 if(cycle&&speed>0)crank.rotation.z-=d*1.62
 frame.rotation.x=T.MathUtils.clamp(-speed*speed*Math.tan(turn)/(19*span),-.59,.59)
 for(let i=0;i<2;i++){
 const leg=rider.userData.limbs[2*i],arm=rider.userData.limbs[2*i+1],stroke=cycle?Math.cos(crank.rotation.z+i*Math.PI):0
 leg.rotation.x=-1.23+.37*stroke;leg.children[0].rotation.x=1.61+.25*stroke;arm.rotation.x=-.4
 }
 }
 return {wheels,animate}
}
