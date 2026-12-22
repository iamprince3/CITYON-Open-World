import * as T from 'three'
import {branch,foliage,screen} from './assets'
import {type Kit,type Site} from './design'

/** All dimensions are in project metres. The assemblies are authored in local
 * frontage coordinates, with +Z facing the storefront and +Y upwards. */
const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry()
const post=new T.CylinderGeometry(.5,.5,1,12)
const putty=new T.MeshStandardMaterial({roughness:.7})
const display=new T.MeshStandardMaterial({transparent:true,opacity:.22,roughness:.11,metalness:.61,depthWrite:false,envMapIntensity:1.75})
const windowWall=new T.MeshStandardMaterial({roughness:.13,metalness:.43,envMapIntensity:1.92})
const frame=0x252c2e, brass=0xb38b57
const light={value:0}
const screenNames=[
 ['वाटा','W A T A     /     D E S I G N   L A B'],['KAAPI  HOUSE','कॉफी   •   बेकरी'],['कागद','B O O K S    +    P R I N T'],
 ['NALIN','फुलांचे दुकान'],['ORCHARD','फळे   •   भाज्या'],['किरण','S O L A R   S T U D I O'],
 ['लय','C A F É    +    M U S I C'],['RELAY','सायकल केंद्र'],['STUDIO  SEVEN','वास्तुकला'],
 ['अंगण','P O T T E R Y'],['AAROHI','संगीत'],['आभाळ','C L O U D    /    A T E L I E R'],
 ['सह्याद्री','T E R R A C E   H O M E S'],['गोदावरी','R I V E R   G A L L E R Y'],['नाशिक रोड','M O B I L I T Y'],['सभागृह','C I V I C   F O R U M']
]
function shopfronts(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=4096
 const c=canvas.getContext('2d')!
 c.textAlign='center';c.textBaseline='middle'
 const labels=screenNames.map(([name,byline],i)=>{
   c.save();c.translate(512,256*i+128)
   c.fillStyle=['#163439','#512f22','#1e2928','#403842','#385038'][i%5]; c.fillRect(-512,-128,1024,256)
   c.strokeStyle='#d8af79';c.lineWidth=3;c.strokeRect(-500,-115,1000,230)
   c.fillStyle='#fff4d6';c.font=(i%2?'bold ':'')+'116px Georgia, "Nirmala UI"'
   c.fillText(name,0,-17,904);c.fillStyle='#eed4ad';c.font='bold 43px Arial, "Nirmala UI"';c.fillText(byline,0,74,860)
   c.restore()
   const panel=pane.clone(),uv=panel.getAttribute('uv')
   for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+.984-uv.getY(j)*.968)/16)
   return panel
 })
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const sign=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffedc6,emissiveIntensity:.79,roughness:.62})
 return {labels,sign}
}
const {labels,sign}=shopfronts()

// Seeded longitudinal heartwood and sapwood bands. A single grain repeat is
// shared across the timber soffits, shop counters, jambs and projecting fins.
function makeTeak(){
 const c=document.createElement('canvas');c.width=256;c.height=512
 const ctx=c.getContext('2d')!
 for(let x=0;x<262;x++){
   const n=122+12*Math.sin(x*.31)+20*Math.sin(x*2.6)+10*Math.sin(x*.074)
   ctx.strokeStyle='rgb('+n+','+n*.6+','+n*.34+')';ctx.lineWidth=2
   ctx.beginPath()
   for(let y=0;y<=512;y+=8)ctx.lineTo(x-3+3*Math.sin(y*Math.PI/256)*Math.sin(x*.079),y)
   ctx.stroke()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshStandardMaterial({map,roughness:.51})
}
const teak=makeTeak()
const stock=teak.clone()
stock.emissive.set(0x733a1c)
stock.emissiveMap=stock.map
stock.emissiveIntensity=.48
// Interior parallax from view rays hitting the back and side walls of each
// room. Door openings, blinds and occupied windows vary by floor and bay.
windowWall.onBeforeCompile=s=>{
 s.uniforms.evening=light
 const vertex='varying vec3 roomPos; varying vec3 ray; varying float seed;\n'
 s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vec3 scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 eye=transpose(mat3(instanceMatrix))*(cameraPosition-instanceMatrix[3].xyz)/scale;
 vec3 pos=position*scale;
 roomPos=vec3(abs(normal.z)>.5?pos.x:pos.z,pos.y,normal.y);
 vec3 dir=pos-eye;
 ray=vec3(abs(normal.z)>.5?dir.x:dir.z, dir.y, -dot(dir,normal));
 seed=fract(sin(dot(instanceMatrix[3].xyz,vec3(.145,5.271,.792)))*4571.);
 `)
 s.fragmentShader=vertex+'uniform float evening;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 uvRoom=vec2(roomPos.x/3.24+.5,roomPos.y/3.95+.5);
 float cell=floor(uvRoom.x);
 float roomHash=fract(sin(seed*31.9+cell*5.5)*183.5);
 vec2 glassUv=fract(uvRoom);
 vec2 drift=ray.xy/max(.01,ray.z);
 vec2 back=glassUv+drift*vec2(.76,.6);
 vec2 dist=abs(back-.5);
 float side=step(.5,dist.x);
 float cap=step(.5,dist.y);
 float chair=step(.18,back.y);
 float blinds=step(.98-.65*roomHash,glassUv.y);
 float stripe=sin(glassUv.y*210.)*.10*(1.-smoothstep(.001,.027,fwidth(glassUv.y)));
 float floorShade=mix(.22,1.,chair);
 float indoors=mix(floorShade, .58, side)*mix(1.,.52,cap);
 float lightOn=smoothstep(.54,.61,fract(seed+roomHash));
 vec3 occupied=mix(vec3(.026,.046,.057),vec3(.17,.19,.17),roomHash*.55);
 occupied+=vec3(.042,.072,.085)*(1.-evening);
 occupied+=evening*lightOn*mix(vec3(.84,.49,.23),vec3(.92,.74,.57),roomHash);
 vec3 shade=occupied*indoors*(.41+.45*glassUv.y);
 shade=mix(shade,occupied*(.64+stripe),blinds);
 float AO=.65+.35*smoothstep(.01,.20,glassUv.y);
 float edgeFade=1.-smoothstep(80.,195.,length(vViewPosition));
 float fres=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 outgoingLight=mix(outgoingLight,shade,(.83+.17*edgeFade)*(1.-fres*fres)*.42)*AO;
 #include <opaque_fragment>
 `)
}

function extrusion(shape:T.Shape,depth=1){
 return new T.ExtrudeGeometry(shape,{depth,curveSegments:8,bevelEnabled:false}).translate(0,0,-depth/2)
}
function deckProfile(bow:number,corner:number){
 const s=new T.Shape()
 const k=.5-corner
 s.moveTo(-k,-.5);s.lineTo(k,-.5);s.quadraticCurveTo(.5,-.5,.5,-k);s.lineTo(.5,k)
 s.quadraticCurveTo(.5,.5,k,.5);s.bezierCurveTo(.25,.5+bow,-.13,.5-bow,-k,.5)
 s.quadraticCurveTo(-.5,.5,-.5,k);s.lineTo(-.5,-k);s.quadraticCurveTo(-.5,-.5,-k,-.5)
 return extrusion(s).rotateX(Math.PI/2)
}
const deck=deckProfile(0,.12),wave=deckProfile(.11,.18)
function arcade(){
 const s=new T.Shape()
 s.moveTo(-.5,0);s.lineTo(-.5,1);s.lineTo(.5,1);s.lineTo(.5,0);s.lineTo(.425,0)
 s.lineTo(.425,.43);s.bezierCurveTo(.425,1,-.425,1,-.425,.43);s.lineTo(-.425,0)
 return extrusion(s)
}
const arch=arcade()
const jar=new T.LatheGeometry([[0,0],[.29,0],[.37,.08],[.45,.69],[.46,.82],[.45,.9],[.4,.9],[.39,.8],[0,.79]].map(([x,y])=>new T.Vector2(x,y)),16)
const shade=new T.LatheGeometry([[0,.98],[.08,.96],[.1,.73],[.28,.61],[.44,.33],[.49,0],[.44,0],[.3,.43],[0,.54]].map(([x,y])=>new T.Vector2(x,y)),16)
function hipRoof(){
 const base=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.22,1,0],[.22,1,0]]
 const ids=[0,4,5,0,5,1,1,5,2,3,2,5,3,5,4,3,4,0,0,1,2,0,2,3]
 const g=new T.BufferGeometry()
 const pos=ids.flatMap(i=>base[i]),uv=ids.flatMap(i=>[base[i][0]+.5+(base[i][2]+.5)*.31,base[i][1]])
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 return g
}
const hip=hipRoof(),roofTile=new T.MeshStandardMaterial({roughness:.83,side:T.DoubleSide})
roofTile.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 ridge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ridge=uv;')
 s.fragmentShader='varying vec2 ridge;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float corrugation=.81+.16*sin(ridge.x*441.)-.16*step(.94,fract(ridge.y*23.));
 diffuseColor.rgb*=mix(corrugation,1.,smoothstep(33.,131.,length(vViewPosition)));
 `)
}
const finial=new T.LatheGeometry([[.44,0],[.44,.08],[.24,.17],[.38,.35],[.32,.49],[.12,.56],[.06,.98],[0,1]].map(([x,y])=>new T.Vector2(x,y)),16)
function concourseVault(){
 const s=new T.Shape()
 s.moveTo(-.5,0);s.bezierCurveTo(-.5,1.26,.5,1.26,.5,0)
 s.lineTo(.47,0);s.bezierCurveTo(.47,1.11,-.47,1.11,-.47,0)
 return extrusion(s)
}
const vault=concourseVault()
export const panel=new T.MeshStandardMaterial({roughness:.24,metalness:.43})
panel.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 cellUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cellUv=uv;')
 s.fragmentShader='varying vec2 cellUv;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 pitch=cellUv*vec2(12.,8.);
 vec2 edge=abs(fract(pitch)-.5);
 float lines=smoothstep(.443,.48,max(edge.x,edge.y));
 float fade=1.-smoothstep(.09,.55,length(fwidth(pitch)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.22,.25),lines*fade);
 `)
}

type Palette={stone:T.MeshStandardMaterial,metal:T.MeshStandardMaterial,lamp:T.MeshStandardMaterial}
export function campus(kit:Kit,sites:Site[],ground:(x:number,z:number)=>number,lod:number,phase:number,district:number,{stone,metal,lamp}:Palette){
 const counts:Record<string,number>={a:8,r:16,o:12,m:10,l:3,i:1,t:7,c:3,h:2,s:26}
 windowWall.onBeforeRender=()=>{light.value=lamp.emissiveIntensity*.47}
 sites.forEach(([X,Z,A,W,D,type],index)=>{
   const cos=Math.cos(A),sin=Math.sin(A),base=ground(X,Z)+.47
   const residential=district===3,exchange=district===6,skyline=district===7,spire=type==='s'
   const villa=residential||'ral'.includes(type),lab=type==='t',curved=villa||type==='m'||exchange||spire
   const count=counts[type]+(villa?index%3:0),finish=residential?[0xf6ecdb,0xe8ddd1,0xc8b497][index%3]:exchange?(index%2?0x2f786c:0xe5e2d2):skyline?(spire?0xbb9766:0x5e6d70):lab?0xb56d4d:[0xd6bd91,0xe9e5d6,0x4b585d,0xbcc6c5,0xd7cbb7][index%5]
   const glint=[0x487380,0x556665,0x577a87,0x5c7784,0x4b6670][index%5]
   const H=villa?3.42:3.9,GF=4.65
   function put(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m=putty,g:T.BufferGeometry=cube,r=0,tilt=0){
     kit.add(X+x*cos+z*sin,base+y,Z-x*sin+z*cos,w,h,d,c,m,g,A+r,tilt)
   }
   function tree(x:number,y:number,z:number,h:number){kit.tree(X+x*cos+z*sin,base+y,Z-x*sin+z*cos,h)}
   function shrubs(x:number,y:number,z:number,len:number,h=.77){
     for(let j=0;j<len;j+=.32){
       const a=x-len/2+j+.16
       put(a,y+h*.26,z,h*1.25,h*(1+Math.sin(a*3)*.17),1,0xcaf493,foliage,branch,j*5,.2)
       if(lod===0)put(a,y+h*.04,z+.18,h*.86,h*.89,1,0xafcf84,foliage,branch,j*3+.42,.71)
     }
   }
   function potted(x:number,z:number,size:number){
     put(x,0,z,size,size,size,0xb76c48,stone,jar)
     shrubs(x,size*.86,z,.48,size*1.08)
   }
   if(lod===3){
     const h=type==='i'?11.6:GF+(count-1)*H
     put(0,h/2-1,0,W*.89,h+2,D*.89,finish)
     return
   }
   if(district===4||district===5){
     const heavy=district===4,h=heavy?10.3:10.8,accent=heavy?0xca6335:0x167879
     const cladding=heavy?0xacb6bc:0xd2cfc0
     put(0,-.86,0,W+.8,1.72,D+.7,0xb6b9b5,stone)
     put(0,h/2,0,W-.42,h,D-.42,cladding,metal)
     put(0,h-.22,0,W+.34,.48,D+.4,frame,metal)
     // Service roof. The central span is left open for the active HVAC plant.
     const pitch=D*.174
     for(const s of [-1,1])for(let b=0;b<2;b++){
       const z=s*(D*.156+(b+.5)*pitch)
       put(0,h+.76,z,W+.05,.2,pitch*1.1,0xbbc1bd,metal,cube,0,s*.29)
       put(0,h+.58,z-s*pitch*.485,W-.11,1.17,.12,0x53737d,windowWall)
       if(lod>1)continue
       for(let k=0;k<=Math.floor(W/2);k++){
         const x=k*2-W/2
         put(x,h+.63,z-s*pitch*.495,.09,1.32,.23,frame,metal)
         if(phase>=2&&k*2<W-1)put(x+1,h+.97,z,1.94,.078,pitch*.96,0x27445e,panel,cube,0,s*.29)
       }
     }
     if(lod>1)return
     // Maintenance walk, roof outlets, condenser plinths and paired pipe runs.
     for(const s of [-1,1]){
       const z=s*D*.115
       put(0,h+.05,z,W-.9,.08,1.11,0x8c908d,stone)
       for(let j=0;j<2;j++)put(0,h+.29,z+s*(j*.28-.16),W-.8,.186,.186,j?frame:accent,metal,post,Math.PI/2,Math.PI/2)
       for(let k=0;k<W-1;k+=2.1)put(k-W/2+.7,h+.14,z,.13,.26,.88,0xb4bdb8,metal)
       for(let k=0;k<(index===0?2:3);k++){
         const x=s*(W*.5-1.94-k*2.54)
         put(x,h+.58,0,2.21,1.16,2.47,0x8f9b9f,metal)
         put(x,h+1.18,0,1.77,.08,1.77,frame,metal,post)
         for(let m=-4;m<=4;m++)put(x+m*.192,h+1.25,0,.043,.07,1.79,0xb3c3c6,metal)
       }
     }
     if(index===0){
       // Local paved receiving area, outside the roadway face of the depot.
       put(0,-.44,D/2+2.64,W-.27,.85,5.41,0xa2a6a7,stone)
       for(let j=-2;j<=2;j++){
         put(j*5.88,.001,D/2+3.55,.097,.02,3.3,0xf5cc70)
         put(j*5.88,.001,D/2+5.23,1.52,.02,.09,0xf5cc70)
       }
     }
     for(const s of [-1,1]){
       const z=s*D/2
       const n=Math.floor(W/6)
       put(0,7.92,z,W-.2,1.71,.21,0x517781,windowWall)
       put(0,6.86,z,W+.18,.39,.29,accent,metal)
       put(0,8.83,z,W+.39,.23,.42,frame,metal)
       for(let j=0;j<=n;j++){
         const x=(j/n-.5)*(W-.62)
         put(x,h*.5,z,.4,h,.41,frame,metal)
         if(j===n)continue
         const pitch=(W-.62)/n,m=x+pitch/2
         put(m,7.92,z+s*.08,.09,1.78,.15,0x8c9696,metal)
         if(j%3===0&&index!==0){
           put(m,2.12,z,pitch-.94,2.16,.25,0x446e7c,windowWall)
           for(let i=-1;i<=1;i++)put(m+i*1.1,2.12,z+s*.11,.08,2.16,.09,frame,metal)
           continue
         }
         put(m,2.56,z,pitch-.87,5.15,.33,0x283238,metal)
         put(m,2.41,z+s*.17,pitch-1.35,4.82,.08,0x647179,metal)
         put(m,5.55,z+s*.69,pitch-.23,.184,1.93,accent,metal,cube,0,s*.11)
         put(m,5.36,z+s*.75,2.14,.052,.18,0xffdf98,lamp)
         for(let l=0;l<17;l++)put(m,.28*l+.18,z+s*.227,pitch-1.51,.036,.062,0x344348,metal)
         for(let k=-1;k<=1;k++)put(m+k*1.2,3.06,z+s*.27,.83,.48,.071,0x162838,windowWall)
         if(index>0)for(const r of [-1,1]){
           put(m+r*(pitch/2-.57),.55,z+s*.64,.17,1.1,.17,0xf7bb43,metal,post)
           for(const y of [.22,.61,.92])put(m+r*(pitch/2-.57),y,z+s*.64,.176,.124,.176,frame,metal,post)
         }
       }
       const x=s*(W/2-.1)
       put(x,7.4,0,.34,2.34,D-.65,0x4a6777,windowWall)
       put(x,6.12,0,.5,.24,D+.12,accent,metal)
       for(let k=0;k<D;k+=.63)put(x+s*.16,h/2,k-D/2+.38,.32,h,k%.63<.07?.083:.122,k%3<.6?frame:cladding,metal)
       if(!heavy){
         for(let q=0;q<2;q++){
           const z=q*2.5-D*.26
           put(x+s*1.14,3.11,z,2,6.18,2,0xb7bdbb,metal,post)
           for(const y of [.67,4.79,5.26,6.1])put(x+s*1.14,y,z,2.07,.14,2.07,accent,metal,post)
           put(x+s*1.14,6.76,z,.32,1.4,.32,0x798791,metal,post)
         }
       }
     }
     return
   }
   if(district<2){
     const river=district===1,brick=river?0xb76e47:0xab5535,stonework=river?0xddbc89:0xc39569
     const levels=type==='h'?2:3,h=3.55,n=river?3:5,span=W/n,top=h*levels
     put(0,-.93,0,W+.36,1.86,D+.32,0x877166,stone)
     for(let j=0;j<3;j++)put(0,-.144*j-.11,D/2+.17+j*.31,W+.39,.226,.38,0x978473,stone)
     put(0,top/2,0,W-2.52,top,D-2.62,brick,stone)
     for(let i=0;i<levels;i++){
       const y=i*h
       put(0,y+h-.14,0,W+.55,.28,D+.8,stonework,stone)
       put(0,y+h-.39,0,W+.18,.19,D+.58,0x773f28,teak)
       for(const side of [-1,1]){
         const z=side*(D/2-.34)
         for(let j=0;j<n;j++){
           const x=(j+.5)*span-W/2
           put(x,y,z,span,h-.36,.38,stonework,stone,arch)
           if(lod>1)continue
           put(x,y+1.29,z-side*.93,span*.79,2.56,.24,0x62656a,windowWall)
           put(x,y+2.05,z-side*.79,span*.83,.104,.18,0x854733,teak)
           for(const edge of [-1,1]){
             put(x+edge*span*.356,y+1.23,z-side*.79,.103,2.46,.17,0x70402a,teak)
             put(x+edge*.142,y+1.16,z-side*.72,.036,.69,.036,brass,metal,post)
           }
           put(x,y+1,z-side*.78,.067,2.05,.09,frame,metal)
           if(i>0){
             put(x,y+.55,z+side*.12,span*.82,.98,.13,0xe5bc83,putty,screen)
             put(x,y+1.1,z+side*.12,span,.14,.28,0x713e25,teak)
           }
           for(const s of [-1,1]){
             const a=x+span*.433*s
             put(a,y+1.29,z+side*.19,.17,2.57,.24,0xa65d38,stone,post)
             for(const k of [.18,.31,1.91,2.02])put(a,y+k,z+side*.19,.27,.095,.35,0xc48b55,stone)
           }
           put(x,y+2.84,z-side*.44,.024,.76,.024,brass,metal,post)
           put(x,y+2.36,z-side*.44,.19,.33,.19,0xeab174,lamp,post)
           put(x,y+2.54,z-side*.44,.29,.14,.29,0x855537,metal,shade)
         }
         for(let m=-1;m<=1;m++)put(side*(W/2-.41),y,m*D/3,D/3,h-.36,.38,stonework,stone,arch,Math.PI/2)
       }
     }
     // The valley-facing civic halls have a folded roof. Heritage dwellings
     // are crowned with a terracotta hipped roof and turned ridge ornaments.
     if(river&&type==='c'){
       for(const s of [-1,1]){
         put(0,top+.88,s*D*.265,W+1.5,.24,D*.61,0xb37042,metal,cube,0,-s*.28)
         for(let j=-4;j<=4;j++)put(j*1.58,top+.69,s*D*.265,.14,.18,D*.61,0xf4cea2,teak,cube,0,-s*.28)
         put(0,top+.73,s*D*.47,W-.66,1.46,.14,0x4e6466,windowWall)
       }
     }else{
       put(0,top,0,W+1.1,2.24,D+1.13,brick,roofTile,hip)
       put(0,top+2.28,0,W*.54,.21,.26,0x904625,stone)
       for(const s of [-1,1])put(s*W*.25,top+2.35,0,.39,.85,.39,brass,metal,finial)
     }
     if(lod<=1){
       if(river&&type==='c')put(0,h-.36,D/2+.42,3.33,.77,1,0xffffff,sign,labels[13])
       for(const side of [-1,1]){
         potted(side*W*.32,D/2+.27,.73)
         tree(side*W*.54,ground(X+side*W*.54*cos-D*.22*sin,Z-side*W*.54*sin-D*.22*cos)-base,-D*.22,4.8)
       }
     }
     return
   }
   const face=D/2-.8
   const slab=curved?deck:cube
   put(0,-1,0,W+.34,2,D+.73,0xb7afa1,stone)
   if(lod<=1){
     put(0,-.18,D/2+.49,W+.33,.353,1.23,0xdacaba,stone)
     put(0,-.24,D/2+1.19,W+.33,.24,.37,0xa6917d,stone)
     // Retail plinth. Glazing is 3 m in front of the core, leaving real space
     // for shelves, pendant luminaires and furniture inside the display bays.
     put(0,GF/2,-1.5,W-1.4,GF,D-4.8,0x766b58,stone)
     put(0,.049,face-1.6,W-1.2,.096,3.5,0xcead86,stone)
     put(0,3.29,face-1.41,W-1.2,.21,3.65,0xe6dfcc)
     put(0,3.81,face-.96,W-1.24,.98,3.2,frame,metal)
     // Side galleries and a planted return continue the active ground floor
     // around exposed corners. A second entrance faces the civic courtyard.
     if(district!==2)for(const side of [-1,1]){
       const x=side*(W/2-.61)
       put(x,2.09,-.94,.2,4.11,D-5.6,0x536d73,windowWall)
       put(x+side*.19,.32,-.91,.72,.68,D-5.1,finish,stone)
       for(let j=0;j<D-5;j+=1.58){
         const z=j-D/2+1.49
         put(x+side*.14,2.07,z,.37,4.18,.14,frame,metal)
         if(lod===0)put(x+side*.45,.93,z,1.97,1.42,1,0xc1d383,foliage,branch,Math.PI*.5)
       }
       if(skyline){
         if(side===1){
           put(0,1.97,-D/2+.76,W-1.32,3.91,.37,0x587985,windowWall)
           put(0,3.54,-D/2+.39,W-.6,.23,1.33,finish,metal)
         }
         put(side*W*.24,.24,-D/2+.13,W*.34,.47,.69,0x807761,stone)
         shrubs(side*W*.24,.59,-D/2-.13,W*.31,.93)
         for(let j=0;j<W/2-1;j+=1.87)put(side*(j+.7),1.77,-D/2+.51,.11,3.57,.21,brass,metal)
       }
     }
     if(district!==2){
       // Through-lobby, split stone piers and long entrance canopy. The
       // residential edge gives a garden court priority over retail.
       const address=exchange?14:skyline?15:12
       put(0,1.63,face,W-1.81,3.24,.12,0x759798,display)
       put(0,3.9,face+.72,4.77,1.13,.13,frame,metal)
       put(0,3.9,face+.798,4.56,1.09,1,0xffffff,sign,labels[address])
       put(0,3.28,face+.44,W*.52,.16,2.04,brass,metal,deck)
       for(const s of [-1,1]){
         put(s*.15,1.43,face+.18,.057,1.27,.05,brass,metal,post)
         for(let j=0;j<W/2-1.4;j+=2.06){
           put(s*(1.17+j),1.68,face,.125,3.29,.25,frame,metal)
         }
         put(s*(W/2-1),2.13,face,.73,4.26,1.41,finish,stone)
         put(s*(W/2-1),1.64,face-1.53,.52,3.25,3.22,0x53737a,windowWall)
         put(s*W*.21,.63,face-2.09,W*.24,1.21,.76,0xd2b996,teak)
         put(s*W*.21,1.25,face-2.09,W*.26,.09,.86,0xe2dac8,stone)
         put(s*W*.24,2.84,face-1.07,W*.25,.071,.37,0xffd8ab,lamp)
         put(s*W*.25,.28,face+.86,W*.29,.58,.82,finish,stone)
         shrubs(s*W*.25,.64,face+.86,W*.28,1.04)
         if(residential)tree(s*W*.316,.53,face+.88,4.82)
         if(exchange){
           put(s*W*.353,2.73,D*.5,.48,5.46,.48,0x226756,metal,post)
           put(s*W*.353,5.37,D*.5,.84,.31,.84,0xefb14f,metal,post)
         }
       }
       if(exchange){
         put(0,5.41,D*.5,W*.77,2.25,2.73,0x6d98a0,windowWall,vault)
         for(const j of [-1,0,1])put(0,5.41,D*.5+j*1.33,W*.78,2.34,.14,0xece6d0,metal,vault)
       }
     }else{
     const bayWidth=(W/2-1.93)/3
     for(const s of [-1,1]){
       put(s*(W/2-.75),1.7,face-1.54,.24,3.4,3.15,glint,display)
       put(s*(W/2-.48),2.09,face+.11,.72,4.18,1.1,finish,stone)
       put(s*1.18,1.65,face,.19,3.3,.27,frame,metal)
       put(s*1.21,1.68,face+.11,.094,3.22,.23,brass,metal)
       put(s*.58,1.57,face,1.14,3.02,.048,0x8aa4ac,display)
       put(s*.045,1.58,face,.064,3.13,.14,frame,metal)
       put(s*.18,1.38,face+.155,.038,.95,.038,0xd6b377,metal,post)
       for(const h of [1.03,1.68])put(s*.18,h,face+.104,.03,.03,.12,brass,metal)
       const nx=(W/2+1.2)/2*s
       put(nx,.17,face,bayWidth*3,.34,.28,frame,metal)
       put(nx,2.62,face,bayWidth*3,.07,.12,brass,metal)
       put(nx,1.24,face-.05,bayWidth*3,.05,.016,0xddcebc)
       put(nx,1.52,face-.006,bayWidth*3,2.96,.049,0x87a1a5,display)
       put(nx,.6,face-1.48,bayWidth*2.1,1.06,.71,0xfff5e2,stock)
       put(nx,1.14,face-1.48,bayWidth*2.2,.12,.82,0xd6c7b4,stone)
       put(nx,1.74,face-2.94,bayWidth*2.4,2.99,.39,0xe4d7bd,stock)
       if(lod===0)for(let j=-12;j<=12;j++)put(nx+j*bayWidth*.078,.62,face-1.116,.046,.96,.055,0xffddb0,teak)
       for(let row=0;row<4;row++){
         put(nx,.79+row*.53,face-2.65,bayWidth*2.48,.075,.49,0xf2c888)
         put(nx,.74+row*.53,face-2.44,bayWidth*2.36,.026,.042,0xffdb92,lamp)
         if(lod===0)for(let n=-3;n<=3;n++){
           const c=[0xab4026,0xd2a255,0x77a2a3,0x38424c,0xe1d8bc][(index+n+row*2+5)%5]
           const h=.27+.1*Math.sin(n*4.8+row*6.91+index),off=nx+n*bayWidth*.303,base=.83+row*.53
           if(index%3===2||lab&&s<0){
             for(let q=-2;q<=2;q++)put(off+q*.071,base+(h+.022*q)/2,face-2.62,.062,h+.022*q,.22,q%2===0?c:q<0?0x91654e:0xe3c8a6)
           }else{
             put(off,base,face-2.62,.29,h,.26,c,putty,jar)
             if((index+row+n)%2===0)put(off,base+h,face-2.59,.48,.43,1,0xd4ed91,foliage,branch)
           }
         }
       }
       for(let k=0;k<3;k++){
         const x=s*(1.21+(k+.5)*bayWidth)
         put(x+bayWidth*.5*s,1.58,face,.075,3.15,.133,frame,metal)
         put(x,2.92,face-1.44,.021,.62,.02,frame,metal)
         put(x,2.43,face-1.44,.47,.31,.47,brass,metal,shade)
         put(x,2.43,face-1.44,.36,.057,.36,0xffddae,lamp,post)
         put(x,1.2,face-1.42,.26,.36,.26,index%2?0xbc8654:0x498078,putty,jar)
         if(k!==1)shrubs(x,1.54,face-1.42,.24,.51)
       }
       put(nx,3.29,face+.7,bayWidth*3,.135,1.7,index%3?frame:0xd2a073,metal,cube,0,.16)
       put(nx,3.16,face+1.5,bayWidth*3,.18,.1,index%3?frame:0x8a5139,metal)
       for(let j=-4;j<=4;j++)put(nx+j*bayWidth*.32,3.17,face+.7,.086,.1,1.56,0xffead3,teak,cube,0,.16)
       potted((W/2-1.07)*s,face+.92,.91)
       if(!lab&&index%3){
         put(nx,.24,face+1.06,bayWidth*1.69,.46,.61,0x735844,stone)
         shrubs(nx,.47,face+1.06,bayWidth*1.61)
       }else{
         put(nx,.45,face+.95,2.1,.085,.57,0xffddbc,teak)
         for(const k of [-1,1])put(nx+k*.79,.21,face+.95,.127,.41,.48,frame,metal)
       }
       // The service facade returns into full-height shade fins, clear of the front doors.
       for(let j=0;j<D-5;j++){
         put(s*(W/2-.61),2.17,j-D/2+1.25,.59,4.34,.151,0xe8ddd2,teak,cube,.34*s)
       }
     }
     put(0,3.74,face+1.2,4.5,1.12,1.29,frame,metal)
     put(0,3.74,face+1.852,4.36,1.068,1,0xffffff,sign,labels[index%labels.length])
     put(0,3.16,face+.76,4.56,.098,2.15,0xa88355,metal)
     put(0,3.09,face+.72,4.2,.043,.07,0xffd18a,lamp)
     }
     put(0,GF-.15,0,W+.42,.3,D+.89,finish,stone,slab)
   }else put(0,GF/2,0,W,GF,D,finish)
   let w=W,d=D,top=GF
   for(let f=1;f<count;f++){
     const sky=f%5===0||f===count-1,setback=(spire?f*.168:residential&&f>4?2.2:f>3?1:0)+Math.floor(f/8)*.72+(sky?.65:0)
     w=W-setback;d=D-setback
     const y=top;top+=H
     const over=sky?1.85:residential?1.86:villa?1.42:lab?1.06:.78
     const profile=curved&&f%2===1?wave:slab
     put(0,y+H/2,0,w-2*over,H,d-2*over,glint,windowWall)
     put(0,top-.184,0,w,.362,d,spire&&f%4?0x465456:finish,putty,profile)
     if(spire)for(const s of [-1,1])for(const edge of [-1,1]){
       const x=(w*.382+Math.sin(.24*f)*1.08)*edge
       put(x,y+H*.5,s*(d/2-.31),.84,H+.21,.97,finish,metal,cube,edge*.29)
       put(x,y+H*.5,s*(d/2+.198),.076,H+.18,.07,0xffe0ac,lamp)
     }
     if(residential){
       const x=W*.237*Math.sign(Math.sin(f*.96+index))
       put(x,y+.37,d*.5-.43,W*.31,.82,1.32,0xe6d4af,stone,deck)
       if(lod===0)shrubs(x,y+.8,d*.5-.19,W*.28,1.12)
       if(f%3===2&&lod<2)tree(x,y+.82,d*.5-.44,2.38)
       for(const s of [-1,1])put(s*(w/2-.65),y+H/2,.17*d,1.21,H,2.8,0xf2dfbd,stone)
     }
     if(lod>1)continue
     put(0,top-.399,0,w-.14,.083,d-.13,lab?0x6c3f31:0x42403b,metal,profile)
     const core=w/2-over,fDepth=d/2-over
     for(const s of [-1,1]){
       const n=Math.max(4,Math.round(core)),pitch=2*core/n,z=s*fDepth
       for(let k=0;k<=n;k++){
         const x=(k-n/2)*pitch
         put(x,y+H*.45,z,.081,H*.9,.17,frame,metal)
         if(k===n)continue
         if(lab&&k%3===1){
           put(x+.45,y+H*.45,z+s*.39,.78,H*.9,.76,0xb17152,stone)
           put(x+.45,y+H*.45,z+s*.794,.64,H*.9,.034,0xe3a574,metal)
         }else if(!villa&&k%2===0)put(x+.27,y+H*.45,z+s*.17,.115,H*.9,.58,finish,metal,cube,.27)
       }
       put(0,y+H*.69,z+s*.034,core*2,.073,.109,frame,metal)
       put(0,y+.17,z+s*.032,core*2,.31,.111,frame,metal)
       for(let j=0;j<Math.ceil(fDepth*2/.91);j++){
         const depth=j*.91-fDepth
         put(s*(core+.1),y+H*.446,depth,villa?.31:.66,H*.9,.105,lab||villa?0xffefce:finish,lab||villa?teak:metal,cube,.38*s)
       }
       const shift=Math.sin(index+f*.59)*w*.23
       if(sky||villa){
         const bx=d/2-.46
         put(0,y+.61,s*bx,w-2,.98,.044,0x728d95,display)
         put(0,y+1.145,s*bx,w-2,.058,.086,frame,metal)
         for(let n=1;n<w-.8;n+=1.55)put(n-w/2,y+.6,s*bx,.049,1.17,.087,frame,metal)
         for(const edge of [-1,1]){
           put(edge*(w*.5-1),y+.58,s*(bx-.52),.09,1.15,1.05,frame,metal)
         }
       }
       if((sky||villa||lab)&&!residential){
         const len=sky?w*.7:w*.37,x=sky?0:shift
         put(x,y+.29,s*(d/2-.42),len,.61,.71,finish,stone)
         if(phase>0)shrubs(x,y+.66,s*(d/2-.24),len-.45,sky?1.27:.89)
         if(sky)tree(w*.19,y+.54,s*(d/2-.52),2.66)
       }
       if(lod===0&&(lab||villa)&&!sky){
         put(-Math.sign(shift)*core*.73,y+H*.44,s*(fDepth+.52),1.82,H*.88,.135,lab?0xe2ad74:0xc48c54,putty,screen)
       }
     }
   }
   if(spire){
     for(let k=0;k<32;k++){
       const a=2*Math.PI*k/32,h=6.35+3.88*Math.cos(a+index)
       put(Math.cos(a)*w*.424,top+h/2,Math.sin(a)*d*.427,.41,h,.27,finish,metal,cube,-a)
     }
     put(0,top+1.76,0,w*.784,3.21,d*.766,0x3a7181,windowWall,post)
   }
   if(exchange&&type==='c'){
     put(0,top+.42,0,w*.97,4.91,d*.95,0x86abb4,windowWall,vault)
     for(let k=-4;k<=4;k++)put(0,top+.4,k*d*.118,w,5.09,.17,0xede7d5,metal,vault)
     for(const s of [-1,1]){
       put(0,top+.64,s*d*.466,w*.93,.76,.19,0x32464a,metal)
       for(let j=-4;j<=4;j++){
         const x=j*w*.103,rise=3.99*Math.sqrt(1-(x/(w*.48))**2)
         put(x,top+.64+rise*.5,s*d*.466,.107,rise,.123,0xe9e1cc,metal)
       }
     }
     return
   }
   // Coped parapets, service core, pergola and racked PV field.
   put(0,top+.12,0,w*.94,.25,d*.95,0x687456,stone,slab)
   for(const s of [-1,1]){
     put(0,top+.44,s*(d/2-.36),w-1.2,.74,.21,finish,stone)
     put(s*(w/2-.58),top+.44,0,.21,.74,d-.74,finish,stone)
   }
   put(-w*.19,top+1.63,-d*.22,w*.39,3.21,d*.31,finish,stone)
   put(-w*.19,top+3.19,-d*.22,w*.43,.23,d*.37,frame,metal)
   if(lod<2){
     for(let j=0;j<11;j++)put(-w*.19,top+1.38+.129*j,-d*.061,w*.31,.068,.18,frame,metal)
     for(let j=0;j<14;j++){
       const x=w*(.046+.026*j)
       put(x,top+2.91+Math.cos(j*.38)*.19,-d*.202,.13,.18,d*.39,0xf8dbb3,teak)
       if(j%6===0)for(const s of [-1,1])put(x,top+1.52,-d*.2+s*d*.18,.149,3.04,.16,frame,metal)
     }
     for(const s of [-1,1])put(w*.212,top+2.73,-d*.2+s*d*.18,w*.39,.26,.21,frame,metal)
     for(let j=0;j<3;j++)tree((j-1)*w*.32,top+.25,d*.34,3.07+.37*Math.sin(index+3*j))
   }
   if(phase>=2){
     const cols=Math.floor((w-2.3)/2.08)
     for(let j=0;j<cols;j++){
       const x=(j+.5-cols/2)*2.08
       put(x,top+1.02,d*.123,2.04,.097,1.51,0x193859,panel,cube,0,-.21)
       if(lod<2)put(x,top+.56,d*.123,.096,.87,.111,frame,metal)
     }
   }
 })
}
