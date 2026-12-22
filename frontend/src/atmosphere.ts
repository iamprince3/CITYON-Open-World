import * as T from 'three'
import {clock,soil} from './assets'
const noise=`
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
float field(vec2 x){
 vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 q){return field(q)*.52+field(q*2.2)*.26+field(q*4.7)*.14+field(q*9.4)*.08;}
`
export function atmosphere(scene:T.Scene,camera:T.Camera,sun:T.DirectionalLight){
 const uniforms={
 hour:clock,over:{value:0},night:{value:0},gold:{value:0},solar:{value:new T.Vector3()},
 horizon:{value:new T.Color()},height:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
 uniforms,depthWrite:false,side:T.BackSide,
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:noise+`
 varying vec3 dir;
 uniform float hour,over,night,gold,height;
 uniform vec3 solar,horizon;
 void main(){
 vec3 d=normalize(dir);
 float h=max(.0,d.y),light=max(.0,dot(d,solar));
 vec3 high=mix(vec3(.074,.276,.52),vec3(.13,.225,.365),gold);
 high=mix(high,vec3(.172,.214,.26),over);
 high=mix(high,vec3(.001,.003,.013),night);
 vec3 col=mix(horizon,high,1.-exp(-h*4.));
 vec2 cloud=d.xz/(h+.075)*1.15+vec2(.002*hour,.001*hour);
 float p=fb(cloud)+.097*field(cloud*19.);
 float white=smoothstep(.50-.28*over,.78-.07*over,p)*smoothstep(.015,.25,h);
 vec3 vapor=mix(vec3(1.31,1.26,1.19),vec3(1.55,.82,.49),gold);
 vapor=mix(vapor,vec3(.49,.52,.53),over)*(1.-.978*night);
 col=mix(col,vapor*(1.28-p*.48),white);
 col+=mix(vec3(.89,.86,.76),vec3(1.21,.42,.13),gold)*(pow(light,9.)*.32+pow(light,115.)*.7+10.*smoothstep(.99976,.99989,light))*(1.-over)*(1.-night);
 float line=d.y+min(.28,height*.00009);
 for(int i=0;i<3;i++){
 float n=float(i);float peak=.012+(.07-.012*n)*fb(d.xz*(7.+2.*n)+n*13.)-.008*n;
 float mask=1.-smoothstep(peak-.001,peak+.001,line);
 col=mix(col,horizon*vec3(.52,.64,.72),(.34+.16*n)*mask);
 }
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 dome.frustumCulled=false;dome.renderOrder=990;scene.add(dome)
 // Illustrative surround underneath the clipped DEM. No cartographic features are extrapolated.
 const skirt=new T.Mesh(new T.PlaneGeometry(115000,115000).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x818566,roughness:1}))
 skirt.position.y=-120
 skirt.material.onBeforeCompile=s=>{
 s.fragmentShader=noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 a=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xz;
 diffuseColor.rgb*=.67+.6*fb(a/900.)+.24*field(a/120.);`)
 }
 scene.add(skirt)
 soil.color.set(0xffffff);soil.normalScale.set(.35,.35)
 soil.onBeforeCompile=s=>{
 s.fragmentShader=noise+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec2 zone=vMapUv;
 float m=fb(zone*.14)+.24*field(zone*2.73);
 vec3 turf=mix(vec3(.064,.087,.027),vec3(.255,.274,.116),smoothstep(.24,.8,m));
 float dust=field(zone*.047);
 vec3 plot=mix(turf,vec3(.29,.214,.13),.52*smoothstep(.45,.8,dust));
 diffuseColor.rgb=plot*(.63+1.6*diffuseColor.g+.18*field(zone*7.));`)
 }
 return (fog:T.FogExp2,dark:boolean,gold:boolean,clouds:boolean,scan:boolean)=>{
 dome.visible=skirt.visible=!scan
 uniforms.height.value=camera.position.y
 uniforms.solar.value.copy(sun.position).sub(sun.target.position).normalize()
 uniforms.gold.value=Number(gold);uniforms.night.value=Number(dark);uniforms.over.value=Number(clouds)
 fog.color.set(dark?0x21334c:gold?0xfcc598:clouds?0xb2bdc1:0xc7dce4)
 uniforms.horizon.value.copy(fog.color)
 }
}
