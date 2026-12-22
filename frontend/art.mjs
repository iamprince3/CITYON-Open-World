// CITYON mesh workshop | metric X forward, Y up, Z right. Run node art.mjs in frontend.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import fs from 'node:fs'
globalThis.FileReader=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend()})}}
const root=new T.Group(),V=T.Vector3,pi=Math.PI,signs=[-1,1],mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
function mat(name,color,metalness=.015,roughness=.54){
 const m=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});m.name=name;return m
}
const enamel=mat('paint',0x932016,.46,.24),tint=mat('smoked',0x0f2028,.38,.095),black=mat('trim',0x101318,.12,.39),silver=mat('alloy',0xb9c2c4,.78,.21),white=mat('head',0xe9f8ff,.06,.19),red=mat('tail',0xbe0901,.08,.25),rubber=mat('rubber',0x202022,.01,.79),green=mat('plate',0x0d553d)
let parts=new Map(),far=false
function add(m,g,x=0,y=0,z=0){
 g.translate(x,y,z)
 if(!parts.has(m))parts.set(m,[])
 parts.get(m).push(g.index?g.toNonIndexed():g)
}
function finish(name,data={}){
 const obj=new T.Group();obj.name=name;obj.userData=data
 let tris=0
 for(const [m,arr] of parts){
  const geo=mergeVertices(mergeGeometries(arr),.00001)
  // Remove zero-area faces at polar caps and coincident arch cuts.
  const normal=geo.attributes.normal,point=geo.attributes.position
  const triangles=[],a=new V(),b=new V(),c=new V()
  for(let k=0;k<geo.index.count;k+=3){
   const i=geo.index.getX(k),j=geo.index.getX(k+1),q=geo.index.getX(k+2)
   a.fromBufferAttribute(point,i);b.fromBufferAttribute(point,j);c.fromBufferAttribute(point,q)
   if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-17)triangles.push(i,j,q)
  }
  geo.setIndex(triangles)
  for(let k=0;k<normal.count;k++){
   a.fromBufferAttribute(normal,k)
   if(a.lengthSq()<1e-8)normal.setXYZ(k,0,1,0)
  }
  geo.normalizeNormals()
  geo.computeBoundingBox()
  if(!Number.isFinite(geo.boundingBox.max.length()))throw Error(name+' bad position')
  for(const attr of Object.values(geo.attributes))if(!attr.array.every(Number.isFinite))throw Error(name+' bad attribute')
  tris+=geo.index.count/3
  obj.add(new T.Mesh(geo,m))
 }
 root.add(obj);parts.clear()
 console.log(name,tris,new T.Box3().setFromObject(obj).getSize(new V()).toArray().map(d=>d.toFixed(3)).join(' × '))
}
function trim(m,x,y,z,w,h,d,r=.015){
 add(m,r>0&&!far?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z)
}
function seam(m,r,...coords){
 const pts=coords.map(a=>new V(...a))
 add(m,new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(2,Math.round(pts.length*1.3)),r,5))
}
function range(n,f){return Array.from({length:n+1},(_,i)=>f(i/n))}
function panel(m,n,l,point){
 const pts=[],idx=[],uv=[]
 for(let j=0;j<=l;j++)for(let i=0;i<=n;i++){
  const a=i/n,b=j/l
  pts.push(...point(a,b));uv.push(a,b)
  const k=j*(n+1)+i
  if(i&&j)idx.push(k-n-2,k-n-1,k-1,k-1,k-n-1,k)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 add(m,geo)
}
// Cubic Hermite rise and fall through designer's section table.
function profile(table){
 return x=>{
  let j=1
  while(j<table.length-1&&x>table[j][0])j++
  const [a,b]=table[j-1],[c,d]=table[j],t=clamp((x-a)/(c-a),0,1)
  const prev=table[Math.max(j-2,0)],next=table[Math.min(j+1,table.length-1)]
  return mix(b,d,t*t*(3-2*t))+t*(1-t)*(c-a)*((1-t)*(d-prev[1])/(c-prev[0])-t*(next[1]-b)/(next[0]-a))
 }
}
function plate(x,y,side){
 if(far)return
 trim(black,x,y,0,.025,.138,.48,.008)
 trim(green,x+side*.014,y,0,.007,.111,.45,0)
 // Illustrative MH 2050 studio plate. Camera-right changes sign at the rear.
 const glyphs=[
  [[0,0],[0,2],[.5,.98],[1,2],[1,0]],
  [[0,0],[0,2],null,[0,1],[1,1],null,[1,2],[1,0]],
  [[0,2],[1,2],[1,1],[0,1],[0,0],[1,0]],
  [[0,0],[0,2],[1,2],[1,0],[0,0]],
  [[1,2],[0,2],[0,1],[1,1],[1,0],[0,0]],
  [[0,0],[0,2],[1,2],[1,0],[0,0]]
 ]
 glyphs.forEach((glyph,i)=>glyph.forEach((to,k)=>{
  const from=glyph[k-1]
  if(!from||!to)return
  const dx=.037*(to[0]-from[0]),dy=.033*(to[1]-from[1])
  const z=(i-2.5)*.055+.037*(from[0]-.5)+dx*.5+(i<2?-.013:.013)
  add(white,new T.BoxGeometry(.002,.007,Math.hypot(dx,dy)+.004).rotateX(Math.atan2(-dy,-side*dx)),
   x+side*.019,y+.033*(from[1]-1)+dy*.5,-side*z)
 }))
}
// Native vehicle envelopes. Dimensions include axle centres, wheel track and contact radii.
const specs=[
 // name       rear  nose   axle  half body wheel radius  roof  base  height of belt
 ['Saloon',   2.34, 2.30, 1.42, .945, .349,1.47,.168,.944],
 ['Crossover',2.29, 2.32, 1.40, .975, .384,1.72,.225,1.09],
 ['Hatch',    1.94, 2.06, 1.265,.878, .316,1.534,.158,.961],
 ['Bus',      5,    5,    3.30,1.181, .492,3.19,.237,1.16],
 ['Metro',    8,    8,    5.88,1.265, .47, 3.27,.292,1.18],
 ['Van',      2.78, 2.73, 1.74,1.01,  .377,2.41,.222,1.12]
]
for(far of [false,true])for(const [name,R,F,A,W,r,H,b,B] of specs){
 const van=name==='Van',bus=van||name==='Bus'||name==='Metro',suv=name==='Crossover',saloon=name==='Saloon',metro=name==='Metro'
 const track=W-r*.368,halo=r+(bus?.073:suv?.064:.046)
 const taper=bus?.11:.229,facex=(s,u,v)=>s*((s<0?R:F)-taper*(.81*Math.abs(u)**4+.19*(1-u*u)*(1-v)**4)+.044*(1-u**4)*Math.sin(pi*v))
 const rear=-(R-.81*taper),front=F-.81*taper
 const line=bus?()=>B:profile([[rear,B+.018],[-A,B+.055],[-.45,B],[.5,B-.017],[A,B-.047],[front,B-(suv?.128:.165)]])
 const base=x=>b+.053*Math.max(0,Math.abs(x)-A)
 const lip=x=>Math.abs(Math.abs(x)-A)
 const floor=x=>lip(x)<halo?r+Math.sqrt(Math.max(0,halo**2-lip(x)**2)):base(x)
 function width(x,v){
  const wing=Math.exp(-(((Math.abs(x)-A)/.6)**2))
  const s=bus?.25:1
  return W+s*(-.028+.022*wing-.051*(1-v)**7-.057*v**12+.009*Math.exp(-(((v-.75)/.08)**2))+.012*Math.exp(-(((v-.16)/.08)**2)))
 }
 function flank(x,y,s,offset=0){return [x,y,s*(width(x,clamp((y-base(x))/(line(x)-base(x)),0,1))+offset)]}
 // Side loops terminate on actual semicircular inner fenders, including straight drops at the ends.
 const xs=[rear]
 function until(x,count){xs.push(...range(count,t=>mix(xs.at(-1),x,t)).slice(1))}
 for(const k of [-A,A]){
  until(k-halo,far?3:Math.round((k-halo-xs.at(-1))/.09))
  xs.push(...range(far?8:22,t=>k-halo*Math.cos(pi*t)))
  xs.push(k+halo)
 }
 until(front,far?3:8)
 const edge=xs.map(floor)
 // Duplicated end positions explicitly mark lower and upper spring points of the arch.
 for(let i=1;i<xs.length;i++)if(Math.abs(xs[i]-xs[i-1])<1e-6){
  const start=Math.abs(xs[i])>A?xs[i]<0:xs[i]>0
  edge[i-1]=start?base(xs[i]):r;edge[i]=start?r:base(xs[i])
 }
 for(const s of signs){
  panel(enamel,xs.length-1,far?4:13,(a,t)=>{
   const j=Math.round(a*(xs.length-1)),x=xs[j]
   return flank(x,mix(edge[j],line(x),t),s)
  })
  panel(black,xs.length-1,1,(a,t)=>{
   const j=Math.round(a*(xs.length-1)),x=xs[j]
   return flank(x,edge[j],s,-t*r*.98)
  })
  for(const k of [-A,A]){
   panel(black,far?8:21,2,(a,v)=>flank(k-(halo-.004)*Math.cos(a*pi),r+(halo-.004)*Math.sin(a*pi),s,-r*(v*.86+.07)))
   panel(black,far?8:22,1,(u,v)=>{
    const a=u*pi,d=halo*v
    return [k+d*Math.cos(a),r+d*Math.sin(a),s*(track-r*.42)]
   })
   panel(black,1,1,(u,v)=>[k+(u-.5)*2*halo,mix(b,r,v),s*(track-r*.42)])
   if(!far){
    const arch=range(22,a=>flank(k-(halo+.007)*Math.cos(a*pi),r+(halo+.007)*Math.sin(a*pi),s,.002))
    seam(suv||bus?black:enamel,suv||bus?.022:.011,...arch)
   }
  }
  const sill=A-halo
  panel(black,far?4:18,2,(u,v)=>flank(mix(-sill,sill,u),b+v*(suv?.106:.076),s,.006))
  if(!far)seam(silver,.008,...range(12,u=>flank(mix(-sill,sill,u),b+(suv?.097:.071),s,.008)))
 }
 trim(black,0,b+.057,0,R+F-.5,.088,2*(W-r*.78),0)
 // Blended end caps wrap the nose, fascia and rear apron.
 for(const s of signs){
  const x=s<0?rear:front,y=line(x),low=base(x)
  function face(u,v,bias=0){
   const z=u*width(x,v)
   return [facex(s,u,v)+s*bias,mix(low,y,v),z]
  }
  panel(enamel,far?10:30,far?4:13,(a,v)=>face(2*a-1,v))
  // Horizontal deck and bonnet with a folded shoulder along each fender.
  panel(enamel,far?8:24,3,(a,v)=>{
   const u=a*2-1;return [mix(x,facex(s,u,1),v),y+.03*(1-u*u)*(1-v),u*width(x,1)]
  })
  const mouth=s===1?.704:.936
  panel(black,far?6:22,3,(a,v)=>face((2*a-1)*mouth*(1-.18*v),.01+v*(s===1?.32:.144),.009))
  if(!far){
   for(let j=0;j<3;j++)seam(black,.008,...range(10,u=>face((2*u-1)*.53,.04+j*.074,.02)))
   plate(face(0,.38)[0]+s*.019,mix(low,y,s===1?.354:.44),s)
   if(s===-1)seam(silver,.008,...range(18,u=>face(u*1.84-.92,.16,.018)))
  }
  for(const h of signs){
   const lamp=(u,v,d=0)=>{
    const z=mix(s===1?.347:.267,1.004,u)
    return face(h*z,(s===1?.692:.748)+.083*u+(v-.5)*(.102+.112*Math.sin(u*pi)),d)
   }
   panel(black,far?6:14,3,(u,v)=>lamp(u,v,.012))
   panel(s===1?white:red,far?6:14,1,(u,v)=>lamp(u,.65+.23*v,.021))
   if(!bus&&!far){
    const sideLamp=(u,v,bias)=>{
     const xf=x+s*.012-s*(.259*u),ratio=(s>0?.775:.832)+.066*u+(.108-.106*u)*(v-.5)
     return flank(xf,mix(base(xf),line(xf),ratio),h,bias)
    }
    panel(black,7,2,(u,v)=>sideLamp(u,v,.006))
    panel(s>0?white:red,7,1,(u,v)=>sideLamp(u,.596+.318*v,.009))
   }
   if(!far){
    for(let j=0;j<4;j++)panel(s===1?white:red,2,1,(u,v)=>lamp(.31+j*.129+u*.087,.19+.26*v,.022))
    panel(black,6,3,(u,v)=>face(h*(.703+u*.159+.03*v),.123+v*(.38-.08*u),.009))
    panel(s===1?white:red,4,2,(u,v)=>face(h*(.817+u*.023+.03*v),.24+v*.217,.016))
   }
  }
  if(s<0)panel(red,12,1,(u,v)=>face(.60*u-.30,.77+.026*v,.015))
 }
 panel(enamel,far?18:52,far?10:28,(a,v)=>{
  const x=mix(rear,front,a),u=2*v-1
  return [x,line(x)+(.03+.028*Math.sin(a*pi))*(1-u*u)+Math.exp(-(((Math.abs(u)-.73)/.08)**2))*.012*Math.sin(a*pi),width(x,1)*u]
 })
 if(!bus){
  const back=rear+(saloon?.344:.033),nose=A-.33
  const rail=profile([[back,0],[mix(back,-.945,.43),saloon?.52:.7],[-.98,.921],[-.583,1],[-.036,.982],[.283,.852],[.706,.466],[nose,0]])
  // The same evaluated surface owns side windows, belt mouldings, roof rails and door shut lines.
  function glassEdge(x,v,s,d=0){
   const a=(x-back)/(nose-back),ratio=rail(x),height=ratio*(H-line(x)-.051)
   const shift=(saloon?.085:.017)*Math.cos(a*pi)*ratio
   const z=width(x,1)-.019-height*v*(suv?.209:.28)+.027*Math.sin(v*pi)*ratio
   return [x+shift*v,line(x)+.003+height*v,s*(z+d)]
  }
  for(const s of signs){
   panel(tint,far?14:45,far?2:6,(a,v)=>glassEdge(mix(back,nose,a),v,s))
   for(const [start,end] of [[back,back+(saloon?.39:.248)],[nose-.095,nose]]){
    panel(enamel,9,4,(a,v)=>glassEdge(mix(start,end,a),v,s,.005))
   }
   if(!far){
    for(const [x,w] of [[-.27,.127],[back+(saloon?.431:.28),.038],[nose-.284,.033]]){
     panel(black,2,8,(a,v)=>glassEdge(x+(a-.5)*w-.04*v,v,s,.007))
    }
    seam(silver,.009,...range(34,u=>glassEdge(mix(back+.031,nose-.035,u),.015,s,.008)))
    seam(enamel,.026,...range(38,u=>glassEdge(mix(back+.048,nose-.034,u),1,s,.006)))
    for(const x of [-A+.23,-.27,nose-.184]){
     const door=range(16,u=>{
      const xb=x+(x<-1?.24*(1-u):-.054*Math.sin(pi*u))
      return flank(xb,mix(Math.max(floor(xb),b+.081),line(xb),u),s,.002)
     })
     seam(black,.004,...door)
     if(x<0){
      const hx=x+.218,hy=line(hx)-.124
      seam(black,.02,...range(5,k=>flank(hx+.155*k,hy,s,.005)))
      seam(silver,.013,...range(5,k=>flank(hx+.155*k,hy+.001,s,.015)))
     }
    }
    const mx=nose-.33,my=line(mx)
    seam(black,.034,glassEdge(mx,.05,s),[mx-.017,my+.078,s*(W+.043)])
    trim(black,mx-.081,my+.094,s*(W+.076),.145,.087,.20,.04)
    trim(enamel,mx-.069,my+.114,s*(W+.076),.144,.069,.192,.034)
    trim(silver,mx-.158,my+.105,s*(W+.076),.006,.046,.156,0)
    if(suv)seam(silver,.019,...range(16,u=>{
     const x=mix(back+.614,.107,u),[xx,y]=glassEdge(x,1,s)
     return [xx,y+.04,s*.60]
    }))
   }
  }
  // Crown and windscreens share their boundaries. A broad curved wash catches environment light.
  const crown=(x,u,bias=0)=>{
   const [xx,y,z]=glassEdge(x,1,1),a=(x-back)/(nose-back)
   return [xx-.104*Math.cos(pi*a)*(1-u*u),y+.061*(1-u*u)+bias,z*u]
  }
  for(const [a,c,m] of [[back,-1.035,tint],[-1.035,.181,enamel],[.181,nose,tint]]){
   panel(m,far?7:22,far?8:18,(t,v)=>crown(mix(a,c,t),v*2-1))
   if(!far)seam(black,.006,...range(12,v=>crown(a,2*v-1,.002)))
  }
  if(!far){
   for(const s of signs)seam(black,.003,...range(15,a=>{
    const x=mix(nose+.012,front-.022,a),u=s*(.746+.026*a)
    return [x,line(x)+(.03+.028*Math.sin((x-rear)/(front-rear)*pi))*(1-u*u)+.01,width(x,1)*u]
   }))
   if(!saloon){
    panel(black,18,3,(u,v)=>{
     const [x,y,z]=crown(-1.205,u*2-1)
     return [x-.29*v,y+.022*v,z]
    })
    seam(red,.011,...range(18,u=>{
     const [x,y,z]=crown(-1.205,u*1.24-.62)
     return [x-.29,y+.022,z]
    }))
   }
  }
 }else{
  const start=rear+.046,end=front-(van?.676:metro?.612:.249)
  const glass=(s,u,t)=>[mix(start,end,u),mix(B,H-.26,t),s*(W-.031+.024*Math.sin(t*pi))]
  for(const s of signs){
   panel(van?enamel:tint,far?4:16,8,(u,v)=>glass(s,u,v))
   if(van)panel(tint,4,8,(u,v)=>{const p=glass(s,.81+u*.19,v);p[2]+=s*.012;return p})
   if(!far){
    for(let x=start+.06;x<=end;x+=1.19)trim(van?silver:black,x,(B+H-.26)/2,s*(W-.017),.072,H-B-.24,.047,0)
    if(!van&&s<0)for(const x of [-A+1.412,A-1.412]){
     trim(black,x,(H+b-.38)/2,s*(W+.002),1.077,H-b-.38,.023,0)
     for(const h of signs)trim(tint,x+h*.251,(H+b-.32)/2,s*(W+.015),.461,H-b-.52,.017,0)
     trim(silver,x,.27,s*(W+.012),1.077,.066,.055,0)
    }
    seam(silver,.019,[start,B-.048,s*W],[end,B-.048,s*W])
    const x1=van?end-.938:end-.642
    if(!metro){
     seam(black,.023,[x1+.316,H-.458,s*(W-.01)],[x1+.118,H-.466,s*(W+.018)],[x1+.109,H-.68,s*(W+.018)])
     trim(black,x1+.109,H-.744,s*(W+.018),.104,.304,.05,.022)
     trim(silver,x1+.052,H-.744,s*(W+.018),.012,.259,.042,.005)
    }
    if(van){
     for(const x of [end-1.037,start+.174])seam(black,.007,[x,H-.273,s*W],[x,B,s*W],[x,b+.176,s*W])
     trim(black,end-.857,.984,s*W,.187,.042,.031,.008)
     trim(black,start+.318,.984,s*W,.168,.042,.031,.008)
    }
    if(!van){
     // Low boarding skirt and twin contrast stripes, reflected in both wheel bays
     panel(silver,10,1,(a,v)=>flank(mix(-A+halo+.022,A-halo-.022,a),b+.102+v*.032,s,.008))
     panel(silver,10,1,(a,v)=>flank(mix(-A+halo+.022,A-halo-.022,a),b+.148+v*.015,s,.008))
    }
   }
  }
  for(const s of signs){
   const x=s<0?start:end
   panel(tint,far?9:24,6,(u,v)=>[mix((s<0?rear:front)+s*.071,x,v)+s*.077*Math.sin(pi*u),mix(B,H-.26,v),(u*2-1)*(W-.031+.024*Math.sin(pi*v))])
   for(const h of signs)panel(enamel,2,6,(u,v)=>[mix(x,mix((s<0?rear:front)+s*.071,x,v),u),mix(B,H-.26,v),h*(W-.031+.024*Math.sin(pi*v))])
  }
  panel(enamel,6,18,(u,v)=>[mix(start,end,u),H-.26+.254*Math.sin(pi*v)**.43,(W-.031)*(2*v-1)])
  trim(enamel,(start+end)/2,H-.191,0,end-start+.14,.198,W*1.933,.098)
  if(!far&&!van){
   const routeX=mix(front+.071,end,.837)+.109
   trim(black,routeX,H-.523,0,.069,.259,1.452,.026)
   for(let j=0;j<24;j++){
    trim(white,routeX+.038,H-.515,(j-11.5)*.049,.012,.036+.049*Math.cos(j)**2,.021,0)
   }
  }
  if(!far){
   trim(black,0,H-.017,0,(end-start)*.6,.24,1.6,.095)
   for(let i=0;i<9;i++)trim(silver,(i-4)*.132,H+.1,0,.057,.028,1.32,0)
  }
 }
 finish(name+(far?'Far':''),{axle:A,track,radius:r,length:R+F+.16,width:W*2+(bus?.086:.352)})
}

// Sheared split spokes with a recessed brake rotor. Wheels have independent local axle pivots.
for(far of [false,true])for(const small of [false,true]){
 const wall=small?.082:.112
 function spin(m,p){
  const g=new T.LatheGeometry(p.map(([z,r])=>new T.Vector2(r,z)),far?14:36)
  add(m,g.rotateX(pi/2))
 }
 spin(rubber,far?[[-wall,.19],[-wall,.328],[0,.35],[wall,.328],[wall,.19]]:
  [[-wall*.84,.231],[-wall*.99,.254],[-wall,.31],[-wall*.91,.335],[-wall*.78,.346],[0,.35],[wall*.78,.346],[wall*.91,.335],[wall,.31],[wall*.99,.254],[wall*.84,.231]])
 spin(black,[[-wall*.73,0],[-wall*.73,.244],[wall*.73,.244],[wall*.73,0]])
 if(!far){
  for(const j of [-1,0,1])spin(black,[[wall*(j*.46-.056),.348-.002*Math.abs(j)],[wall*(j*.46+.056),.35-.002*Math.abs(j)]])
  for(const s of signs){
   spin(silver,[[s*wall*.95,.225],[s*wall,.239],[s*wall*.85,.247]])
   spin(silver,[[s*wall*.72,0],[s*wall*.74,.055],[s*wall*1.1,.051],[s*wall*1.1,0]])
   spin(rubber,[[s*wall*.76,.091],[s*wall*.76,.186]])
   for(let j=0;j<5;j++){
    const a=j*2*pi/5
    add(black,new T.CylinderGeometry(.0085,.0085,.01,6).rotateX(pi/2),.035*Math.cos(a),.035*Math.sin(a),s*wall*1.11)
    for(const k of signs)panel(silver,4,3,(u,v)=>{
     const r=.044+u*.186,theta=a+k*(.065+.146*u)+(.28-.17*u)*(v-.5)+.15*u
     return [r*Math.cos(theta),r*Math.sin(theta),s*(.84+.137*u+.068*Math.sin(pi*v))*wall]
    })
   }
  }
 }else{
  spin(silver,[[-wall*.78,0],[-wall*.79,.17],[-wall*.71,.18],[wall*.71,.18],[wall*.79,.17],[wall*.78,0]])
 }
 finish((small?'ScooterWheel':'Wheel')+(far?'Far':''))
}
const skin=mat('skin',0x995a3a,0,.83),cloth=mat('cloth',0xb74229,0,.87),pants=mat('fabric',0x2d3a4a,0,.9)
function ell(m,x,y,z,w,h,d){add(m,new T.SphereGeometry(1,far?8:14,far?5:9).scale(w,h,d),x,y,z)}
// Electric step-through, 12-inch rim, sprung saddle and helmeted rider
for(far of [false,true]){
 const n=far?8:18
 panel(enamel,n,n,(u,v)=>{
  const x=-.87+.92*u,t=Math.sin(pi*u)**.47
  return [x,.594-.103*u+.198*t*Math.cos(v*2*pi),.224*t*Math.sin(v*2*pi)]
 })
 panel(enamel,n,n,(u,v)=>{
  const y=.258+.771*u,w=.147+.062*Math.sin(pi*u)
  return [.489+.088*Math.cos(v*2*pi)+.111*Math.sin(pi*u)-.074*u,y,w*Math.sin(v*2*pi)]
 })
 trim(black,.202,.239,0,.523,.091,.369,.038)
 trim(black,-.338,.794,0,.834,.154,.439,.072)
 ell(enamel,.648,.452,0,.241,.084,.087)
 seam(silver,.029,[.662,.227,0],[.54,.64,0],[.392,1.022,0])
 seam(black,.056,[.662,.234,0],[.599,.464,0])
 seam(black,.072,[-.653,.233,0],[-.319,.295,0],[-.084,.371,0])
 seam(black,.021,[.282,1.043,-.333],[.432,1.023,0],[.282,1.043,.333])
 ell(white,.541,.931,0,.038,.044,.125)
 ell(red,-.824,.686,0,.03,.036,.133)
 // Seated posture. Knees, wrists and elbows bent around handlebar.
 ell(pants,-.185,.879,0,.184,.114,.159)
 ell(cloth,-.139,1.159,0,.142,.323,.189)
 for(const s of signs){
  seam(pants,.081,[-.201,.923,s*.108],[.158,.783,s*.178],[.102,.385,s*.172])
  trim(black,.158,.351,s*.163,.239,.106,.102,.046)
  seam(cloth,.062,[-.125,1.348,s*.166],[.031,1.107,s*.211],[.308,1.063,s*.275])
  ell(black,.305,1.051,s*.275,.061,.049,.045)
  if(!far){
   seam(silver,.011,[.339,1.062,s*.229],[.378,1.199,s*.32])
   ell(black,.377,1.207,s*.328,.029,.048,.071)
   seam(silver,.016,[-.744,.814,s*.162],[-.812,.876,s*.182],[-.559,.86,s*.214])
  }
 }
 ell(black,-.081,1.477,0,.071,.084,.078)
 ell(enamel,-.047,1.592,0,.163,.171,.145)
 ell(tint,.021,1.593,0,.126,.111,.143)
 finish('Scooter'+(far?'Far':''),{length:1.83,width:.819,radius:.226,axle:.658,track:0})
}
far=false

// Anthropometric rings in metres, origin at the hip pivots. Face points toward +Z.
const hair=mat('hair',0x241916,0,.76),eyes=mat('features',0x291715,0,.67),dress=mat('dress',0x922e4c,0,.84)
function rings(m,sections,n=15,fold=0){
 panel(m,n,sections.length-1,(u,v)=>{
  const [y,w,d,z=0,x=0]=sections[Math.round(v*(sections.length-1))]
  const a=u*2*pi,q=1+fold*(Math.sin(a*8+v)+Math.cos(a*5-2*v))
  return [x+q*w*Math.sin(a),y,z+q*d*Math.cos(a)]
 })
}
rings(cloth,[[-.07,.184,.145],[-.035,.18,.139],[.032,.17,.135],[.069,.164,.126],[.075,.161,.121],[.084,.162,.122],[.147,.152,.111],[.267,.161,.111,.004],[.321,.177,.119,.006],[.387,.185,.115,.005],[.437,.198,.097],[.474,.187,.085],[.514,.09,.065],[.509,.053,.053]],20,.017)
rings(skin,[[.473,.059,.054],[.566,.054,.053],[.611,.062,.058]])
rings(skin,[[.557,.024,.036,.05],[.571,.048,.065,.031],[.587,.056,.081,.018],[.615,.069,.092,.012],[.647,.079,.098,.01],[.678,.083,.095,.009],[.704,.082,.099,.008],[.746,.079,.095,.008],[.79,.043,.052],[.802,0,0]],24)
for(const s of signs){
 ell(skin,s*.081,.65,.001,.013,.028,.018)
 ell(eyes,s*.033,.668,.098,.014,.004,.0035)
 seam(eyes,.003,[s*.018,.685,.103],[s*.036,.688,.099],[s*.053,.684,.089])
}
rings(skin,[[.627,.007,.007,.102],[.632,.016,.012,.109],[.641,.012,.015,.108],[.683,.007,.003,.102]],9)
seam(eyes,.0016,[-.017,.609,.101],[0,.607,.105],[.017,.609,.101])
panel(hair,26,10,(u,v)=>{
 const a=u*2*pi,b=(1-v)*(1.956-.693*Math.cos(a)+.042*Math.sin(a*3))
 return [.096*Math.sin(a)*Math.sin(b),.682+.133*Math.cos(b)+.006*Math.sin(3*a)*Math.sin(v*pi),.124*Math.cos(a)*Math.sin(b)+.002]
})
seam(cloth,.013,...range(18,u=>[.072*Math.sin(u*2*pi),.516-.047*Math.cos(u*2*pi),.068*Math.cos(u*2*pi)]))
finish('Torso')
rings(hair,[[.313,.038,.024,-.105],[.398,.053,.048,-.118],[.582,.075,.054,-.091],[.69,.095,.065,-.063],[.757,.078,.055,-.05],[.804,.058,.041,-.028]],16,.03)
ell(hair,.045,.711,-.101,.068,.077,.065)
finish('Hair')
ell(hair,.019,.785,.037,.076,.045,.082)
ell(hair,-.042,.781,.039,.053,.041,.066)
for(const s of signs)ell(hair,s*.083,.708,0,.014,.052,.041)
finish('ShortHair')
for(const s of signs)seam(hair,.007,[0,.596,.098],[s*.04,.592,.086],[s*.064,.606,.055],[s*.071,.632,.026])
seam(hair,.004,[-.025,.616,.102],[0,.619,.105],[.025,.616,.102])
finish('Beard')
rings(cloth,[[-.232,.219,.192],[-.201,.212,.191],[-.138,.205,.176],[-.064,.188,.159],[.043,.178,.143],[.178,.157,.112],[.285,.163,.111]],24,.03)
// Draped dupatta with contrasting selvedge.
for(const s of signs){
 panel(dress,5,15,(u,v)=>{
  const x=.098+(u-.5)*.119
  return [s*x,.498-.569*v,.066+.118*Math.sin(v*pi*.64)+.012*Math.sin(pi*3*u)]
 })
 seam(dress,.031,[s*.09,.49,.048],[s*.089,.526,-.013],[s*.113,.464,-.102],[s*.12,.186,-.13])
 if(s===1)seam(dress,.012,...range(20,u=>[.218*Math.sin(u*2*pi),-.213,.192*Math.cos(u*2*pi)]))
}
seam(dress,.027,[-.103,.488,.047],[0,.344,.132],[.108,.48,.052])
finish('Kurta')
trim(pants,0,.247,-.159,.312,.419,.174,.059)
trim(black,0,.181,-.244,.251,.186,.062,.026)
for(const s of signs)seam(pants,.016,[s*.13,.145,-.142],[s*.145,.49,-.106],[s*.128,.498,.044],[s*.122,.287,.107],[s*.147,.119,-.12])
finish('Pack')
rings(pants,[[-.448,.054,.056,.011],[-.412,.062,.061,.009],[-.38,.058,.062,.009],[-.348,.063,.068],[-.199,.077,.084],[-.051,.079,.079],[.017,.076,.081],[.059,.061,.062]],12,.031)
finish('Leg')
rings(pants,[[-.377,.055,.053],[-.352,.058,.059],[-.332,.049,.052],[-.31,.054,.061],[-.237,.055,.059],[-.143,.063,.069,-.004],[-.048,.057,.061],[.011,.06,.064],[.05,.043,.041]],12,.036)
rings(black,[[-.452,.059,.125,.044],[-.424,.061,.126,.044],[-.39,.054,.102,.026],[-.354,.049,.056]])
rings(rubber,[[-.454,.056,.123,.044],[-.442,.061,.127,.044],[-.437,.062,.127,.044],[-.434,.059,.125,.044]])
finish('Shin')
rings(skin,[[-.617,.015,.024,.064],[-.598,.021,.037,.067],[-.539,.027,.042,.066],[-.502,.023,.031,.059],[-.423,.031,.036,.036],[-.331,.041,.044,.008],[-.28,.039,.04],[-.042,.054,.054]],11)
ell(skin,0,-.567,.101,.014,.031,.012)
rings(cloth,[[-.221,.057,.061],[-.207,.062,.068],[-.196,.06,.062],[-.11,.066,.073],[-.021,.068,.084],[.029,.057,.069],[.049,.042,.056],[.062,0,0]],12,.018)
finish('Arm')
// Carved perforated terracotta sun screen, authored as a cut profile.
const shape=new T.Shape()
shape.moveTo(-.5,-.5);shape.lineTo(.5,-.5);shape.lineTo(.5,.5);shape.lineTo(-.5,.5);shape.closePath()
for(let j=0;j<8;j++)for(let k=0;k<4;k++){
 const x=(k+.5)/4-.5,y=(j+.5)/8-.5,p=new T.Path()
 p.moveTo(x-.101,y);p.quadraticCurveTo(x,y+.106,x+.101,y);p.quadraticCurveTo(x,y-.106,x-.101,y);shape.holes.push(p)
}
add(mat('clay',0xb05b32),new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:4}).translate(0,0,-.5))
finish('Jali')
const file=await new GLTFExporter().parseAsync(root,{binary:true})
fs.writeFileSync('public/art/city.glb',Buffer.from(file))
