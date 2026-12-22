import {MathUtils} from 'three'
// Planar single-track rigid body. Integrate lateral momentum and yaw torque.
// At low speed blend to the geometric solution to avoid singular tyre slip.
export class Chassis{
 lateral=0
 yawRate=0
 reset(){this.lateral=this.yawRate=0}
 advance(dt:number,speed:number,steer:number,base:number,mass:number,wet:boolean,bike:boolean){
 const {abs,atan,tan}=Math,{clamp,damp}=MathUtils
 const v=abs(speed),a=base*.48,b=base-a
 const target=speed*tan(steer)/base
 const max=mass*9.81*(wet?.58:.98)*.5
 const stiffness=mass*(bike?34:46)
 const front=clamp(stiffness*(steer-atan((this.lateral+a*this.yawRate)/Math.max(5,v))),-max,max)
 const rear=clamp(-1.15*stiffness*atan((this.lateral-b*this.yawRate)/Math.max(5,v)),-max,max)
 const inertia=mass*base*base*.23
 const fraction=speed<0?0:MathUtils.smoothstep(v,5,11)
 const moment=(a*front-b*rear)/inertia
 this.yawRate=MathUtils.lerp(damp(this.yawRate,target,16,dt),this.yawRate+moment*dt,fraction)
 this.lateral=clamp((this.lateral+dt*((front+rear)/mass-speed*this.yawRate))*fraction,-v*.11,v*.11)
 return {yaw:dt*this.yawRate,side:this.lateral*dt}
 }
}
