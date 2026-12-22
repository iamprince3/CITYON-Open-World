import * as T from 'three'
type NodeSet={pan:PannerNode,gain:GainNode,filter:BiquadFilterNode,tone?:OscillatorNode}
let ctx:AudioContext,master:GainNode,out:MediaStreamAudioDestinationNode,muted=false,volume=.6
const nodes:NodeSet[]=[]
let ambience:GainNode,environment=.73
export function environmentLevel(v:number){
 environment=v
 if(ambience)ambience.gain.setTargetAtTime(v,ctx.currentTime,.05)
}
export function level(v:number){volume=v;if(master)master.gain.setTargetAtTime(muted?0:v,ctx.currentTime,.06)}
export async function activate(){
 if(!ctx){
 ctx=new AudioContext()
 master=ctx.createGain();ambience=ctx.createGain();ambience.connect(master);ambience.gain.value=environment;out=ctx.createMediaStreamDestination()
 master.connect(ctx.destination);master.connect(out);level(volume)
 const buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 for(let i=0;i<22;i++){
 const pan=ctx.createPanner(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
 pan.refDistance=i<2?32:11;pan.rolloffFactor=.68;pan.distanceModel='inverse'
 gain.gain.value=0;filter.type='bandpass';filter.Q.value=.74
 filter.frequency.value=[220,1470,2900,630,180,77,1600,160,670,250][i]??(i%2?330:790)
 filter.connect(gain).connect(pan).connect((i===3||i===4||i>=10)?master:ambience)
 const node:NodeSet={pan,gain,filter}
 if([4,5,6,7].includes(i)||(i>=10&&i%2)){
 const osc=ctx.createOscillator();osc.type=i===5?'triangle':'sine';osc.connect(filter);osc.start();node.tone=osc
 }else{
 const noise=ctx.createBufferSource()
 Object.assign(node,{source:buffer});noise.buffer=buffer;noise.loop=true;noise.playbackRate.value=.8+i*.047;noise.connect(filter);noise.start()
 }
 nodes.push(node)
 }
 Object.assign(window,{soundBus:out.stream})
 }else muted=!muted
 await ctx.resume();level(volume)
 return muted?'Unmute':'Mute'
}
document.addEventListener('visibilitychange',()=>{if(ctx)document.hidden?ctx.suspend():ctx.resume()})
let voices:{tone:OscillatorNode,gain:GainNode}[]=[],exhaust:PannerNode,low:BiquadFilterNode
export const mix={vehicle:.55,interface:.5}
export function cue(freq:number,seconds=.14,noise=false){
 if(!ctx)return
 const g=ctx.createGain(),t=ctx.currentTime,f=ctx.createBiquadFilter()
 f.frequency.value=freq;f.type='lowpass'
 if(noise){const b=ctx.createBufferSource();b.buffer=(nodes[0] as any).source;b.connect(f);b.start(t,.8);b.stop(t+seconds)}
 else{const o=ctx.createOscillator();o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.58,t+seconds);o.connect(f);o.start();o.stop(t+seconds)}
 f.connect(g).connect(master);g.gain.value=.17*mix.interface;g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
}
export function engineSound(p:T.Vector3,rpm:number,load:number,inside:boolean,speed:number,brake:boolean){
 if(!ctx)return
 if(!voices.length){
 exhaust=ctx.createPanner();exhaust.refDistance=3;low=ctx.createBiquadFilter();low.connect(exhaust).connect(master)
 voices=[1,2,3,4].map((_,i)=>{const tone=ctx.createOscillator(),gain=ctx.createGain()
 gain.gain.value=0;tone.type=i===1?'sawtooth':'triangle';tone.connect(gain).connect(low);tone.start();return {tone,gain}})
 }
 const t=ctx.currentTime
 exhaust.positionX.value=p.x;exhaust.positionY.value=p.y;exhaust.positionZ.value=p.z
 low.frequency.setTargetAtTime(inside?640:2400,t,.07)
 voices.forEach(({tone,gain},i)=>{
 tone.frequency.setTargetAtTime(Math.max(22,rpm/60*[2.5,5,10.03,15][i]),t,.026)
 const weight=Math.max(.06,1-Math.abs(rpm-[900,2900,5300,7900][i])/3100)
 gain.gain.setTargetAtTime(rpm>50?mix.vehicle*weight*(.034+.067*load):0,t,.04)
 })
 nodes[3].filter.frequency.setTargetAtTime(brake?1700:520,t,.05)
 driveNoise=Math.abs(speed)*mix.vehicle
}
let driveNoise=0
export function listen(cam:T.Camera,weather:string,id:number,vehicle?:{source:T.Vector3,speed:number,sources:{p:T.Vector3,speed:number}[]}){
 if(!ctx)return
 const l=ctx.listener,p=cam.position,d=cam.getWorldDirection(new T.Vector3()),t=ctx.currentTime
 l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z
 l.forwardX.value=d.x;l.forwardY.value=d.y;l.forwardZ.value=d.z
 function emit(i:number,x:number,y:number,z:number,v:number,f=100){
 const n=nodes[i]
 n.pan.positionX.value=x;n.pan.positionY.value=y;n.pan.positionZ.value=z
 n.gain.gain.setTargetAtTime(v,t,.16);n.tone?.frequency.setTargetAtTime(f,t,.03)
 }
 const v=Math.abs(vehicle?.speed||0),a=vehicle?.source||p
 // Keep one pair of drive and tyre emitters per vehicle, with no distance sorting jumps.
 for(let j=0;j<6;j++){
 const car=vehicle?.sources[j+1],q=car?.p||p,m=car?.speed||0
 emit(10+2*j,q.x,q.y,q.z,m*(weather==='Rain'?.026:.014))
 emit(11+2*j,q.x,q.y,q.z,m*.0028,87+13*m+j*8)
 }
 emit(0,p.x+8,p.y,p.z-4,.042+.012*Math.sin(t*.64))
 emit(1,261,-29,-790,.43+.08*Math.sin(t*1.9))
 emit(2,p.x,p.y+4,p.z,weather==='Rain'?.32:0)
 emit(3,a.x,a.y,a.z,v*.024+driveNoise*.009)
 emit(4,a.x,a.y,a.z,v*.004,92+v*18)
 emit(5,id===4?-7280:-5640,2,id===4?-248:3766,id===4||id===5?.13:0,75+Math.sin(t*3))
 const chirp=Math.max(0,Math.sin(t*1.44))**16*Math.max(0,Math.sin(t*17))**3
 emit(6,279,-23,-788,.055*chirp,2330+330*Math.sin(17*t))
 emit(7,5297,-4,5714,id===6?.07:0,150+24*Math.sin(t))
 emit(8,5300,-4,5700,id===6?.38:0)
 emit(9,p.x+5,p.y-2,p.z+4,.024*(1+Math.sin(t*10))*Math.min(1,20/Math.max(1,p.y+40)))
}
