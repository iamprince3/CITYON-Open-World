import * as T from 'three'
import {clock} from './assets'

/** A local reflection plane approximates the short, gently sloping Ramkund reach.
 * Outside this reach, the normal field continues to sample the sky probe. */
export function riverPass(renderer:T.WebGLRenderer,world:T.Scene,camera:T.PerspectiveCamera,layer:T.Group,terrain:T.Group){
 const buffer=new T.WebGLRenderTarget(768,432,{type:T.HalfFloatType})
 const mirror=new T.PerspectiveCamera(),mat=new T.MeshStandardMaterial({color:0x224f51,roughness:.22,side:T.DoubleSide,metalness:.25})
 const projection=new T.Matrix4(),blend={value:0},night={value:0},dusk={value:0}
 const water=layer.children.slice(0,2) as T.Mesh[]
 for(const item of water){
 item.material=mat
 item.geometry.computeVertexNormals()
 }
 mat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{tide:clock,reflection:{value:buffer.texture},reproject:{value:projection},mixRiver:blend,nightRiver:night,duskRiver:dusk})
 s.vertexShader='varying vec3 riverPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n riverPt=position;')
 s.fragmentShader=`uniform sampler2D reflection;
 uniform mat4 reproject;
 uniform float tide,mixRiver,nightRiver,duskRiver;
 varying vec3 riverPt;
 `+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec2 r=riverPt.xz;
 float phase=sin(r.x*1.77+r.y*.53+tide*.58);
 float swell=sin(1.48*r.y+phase+.66*tide)+.76*sin(r.y*2.97+r.x*1.33+tide*1.45);
 float wave=swell*.54+.41*sin(r.y*8.9+r.x*1.9+phase+tide*2.)+.27*cos(r.y*13.2+swell+r.x*5.4-tide*2.);
 vec2 slope=vec2(.038*sin(r.x*2.5+2.*swell-tide),.056*wave);
 normal=normalize(normal+vec3(slope,0.));`)
 .replace('#include <opaque_fragment>',`
 vec4 uvw=reproject*vec4(riverPt,1.);
 vec2 uv=uvw.xy/uvw.w*.5+.5+slope*.23;
 vec3 refl=texture2D(reflection,clamp(uv,.002,.998)).rgb;
 float fres=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
 float mask=smoothstep(.0,.06,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 outgoingLight=mix(outgoingLight*.71,refl*vec3(.76,.875,.95),(.43+.51*fres)*mixRiver*mask);
 outgoingLight+=vec3(.78,.31,.086)*duskRiver*(.13+.13*wave)*(.31+.69*fres);
 outgoingLight+=vec3(.028,.051,.038)*(.62+.31*wave)*(1.-nightRiver);
 #include <opaque_fragment>`)
 }
 const plane=new T.Plane(new T.Vector3(0,1,0),36.45)
 let old=0
 return (range:number,time:number,enabled:boolean,dark:boolean,gold:boolean)=>{
 const p=camera.position
 blend.value=enabled?1-T.MathUtils.smoothstep(Math.hypot(p.x-251,p.z+761),130,300):0
 night.value=Number(dark);dusk.value=Number(gold)
 mat.color.set(dark?0x132535:gold?0x435854:0x245357)
 if(!blend.value||range>400||!layer.visible||time-old<60)return
 old=time
 const aim=camera.getWorldDirection(new T.Vector3())
 mirror.copy(camera);mirror.position.y=-72.54-p.y
 aim.y*=-1;mirror.up.set(0,-1,0);mirror.lookAt(aim.add(mirror.position))
 mirror.updateMatrixWorld()
 projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 const clip=renderer.clippingPlanes
 const landVisible=terrain.visible,autoShadow=renderer.shadowMap.autoUpdate
 // The sampled river follows the terrain. Omit the ground below the water
 // from the reflected scene to prevent it covering the bridge reflection.
 terrain.visible=false
 renderer.clippingPlanes=[plane]
 renderer.shadowMap.autoUpdate=false
 for(const m of water)m.visible=false
 try{
 renderer.setRenderTarget(buffer)
 renderer.render(world,mirror)
 }finally{
 renderer.setRenderTarget(null)
 terrain.visible=landVisible
 for(const m of water)m.visible=true
 renderer.clippingPlanes=clip
 renderer.shadowMap.autoUpdate=autoShadow
 }
 }
}
