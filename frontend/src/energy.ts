// Pure one-hour AC bus simulation. No clock, scene or external data dependencies.
export const defaults={scale:1,residential:300,commercial:340,industry:275,public:90,efficiency:10,solar:1650,irradiance:950,pr:.83,cellC:38,wind:480,speed:7,cutIn:3,rated:11,cutOut:25,capacity:1500,chargeLimit:380,dischargeLimit:400,etaC:.94,etaD:.93,minSOC:10,maxSOC:90,initial:10,vehicles:120,daily:13,charger:7,start:7,end:22,tariff:8,credit:2,carbon:.71,grid:1600,exportLimit:230}
export type Inputs=typeof defaults
export type Key=keyof Inputs
export const keys=Object.keys(defaults) as Key[]
export const cases=['Baseline','Renewable','Intelligent']
export function validate(p:Inputs){
 for(const k of keys)if(!Number.isFinite(p[k])||p[k]<0||p[k]>1e6)throw Error('Invalid value for '+k)
 if(p.scale>20||p.efficiency>100||p.pr>1||p.cellC>95||p.irradiance>1500||p.speed>100||p.cutOut>100||!(p.cutIn<p.rated&&p.rated<p.cutOut))throw Error('Check resource limits and wind thresholds')
 if(p.etaC<=0||p.etaD<=0||p.etaC>1||p.etaD>1||p.minSOC>p.initial||p.initial>p.maxSOC||p.maxSOC>100)throw Error('Check battery bounds or efficiency')
 if(![p.vehicles,p.start,p.end].every(Number.isInteger)||p.end>24||p.start>=p.end||p.vehicles>0&&p.daily>(p.end-p.start)*p.charger)throw Error('Infeasible EV count, energy or window')
}
export function solar(p:Inputs,g:number){
 return p.solar*Math.max(0,Math.min(1,g/1000*p.pr*(1-.004*(p.cellC-25))))
}
export function wind(p:Inputs,v:number){
 return v<p.cutIn||v>=p.cutOut?0:v>=p.rated?p.wind:p.wind*(v**3-p.cutIn**3)/(p.rated**3-p.cutIn**3)
}
export function simulate(p:Inputs,scenario:number){
 validate(p)
 if(![0,1,2].includes(scenario))throw Error('Unknown scenario')
 const smart=scenario===2,cap=smart?p.capacity:0,lo=cap*p.minSOC/100,hi=cap*p.maxSOC/100
 let stored=cap*p.initial/100
 const base=Array.from({length:24},(_,h)=>{
 const pulse=(center:number,width:number)=>Math.exp(-(((h-center)/width)**2))
 const f=p.scale*(1-p.efficiency/100)
 const residential=p.residential*f*(.31+.43*pulse(8,2)+.75*pulse(20,3))
 const commercial=p.commercial*f*(h>=9&&h<19?1:.19)
 const industry=p.industry*f*(h>=6&&h<22?1:.62)
 const civic=p.public*p.scale*(h>=6&&h<18?.55:1)
 const irradiance=p.irradiance*Math.max(0,Math.sin((h-6)*Math.PI/12))
 const speed=p.speed*(1+.27*Math.cos((h-17)*Math.PI/12))
 const pv=scenario?solar(p,irradiance):0,turbine=scenario?wind(p,speed):0
 return {h,residential,commercial,industry,civic,base:residential+commercial+industry+civic,irradiance,speed,pv,wind:turbine,renewable:pv+turbine,ev:0}
 })
 const window=base.slice(p.start,p.end)
 let request=p.vehicles*p.daily
 // Fill hourly valleys in the residual load by bisection, including PV surplus.
 const rate=p.vehicles*p.charger
 let low=Math.min(...window.map(r=>r.base-r.renewable)),high=Math.max(...window.map(r=>r.base-r.renewable))+rate
 const fill=(v:number,net:number)=>Math.max(0,Math.min(rate,v-net))
 if(smart)for(let i=0;i<80;i++){
 const mid=(low+high)/2
 if(window.reduce((s,r)=>s+fill(mid,r.base-r.renewable),0)<request)low=mid
 else high=mid
 }
 for(const r of window){
 r.ev=Math.min(request,smart?fill(high,r.base-r.renewable):rate)
 request-=r.ev
 }
 if(request>1e-6)throw Error('EV schedule incomplete')
 const rows=base.map(r=>{
 const demand=r.base+r.ev,net=demand-r.renewable
 const charge=Math.max(0,Math.min(-net,p.chargeLimit,(hi-stored)/p.etaC))
 const discharge=Math.max(0,Math.min(net,p.dischargeLimit,(stored-lo)*p.etaD))
 stored+=charge*p.etaC-discharge/p.etaD
 const balance=net+charge-discharge
 const grid=Math.max(0,Math.min(balance,p.grid)),sold=Math.max(0,Math.min(-balance,p.exportLimit))
 const unmet=Math.max(0,balance-grid),curtailed=Math.max(0,-balance-sold),served=demand-unmet
 const residual=grid+r.renewable+discharge-served-charge-sold-curtailed
 if(Math.abs(residual)>1e-6||stored<lo-1e-6||stored>hi+1e-6)throw Error('Conservation failure')
 return {...r,demand,served,grid,charge,discharge,stored,soc:cap?100*stored/cap:0,sold,curtailed,unmet,evServed:Math.max(0,r.ev-unmet),cost:grid*p.tariff-sold*p.credit,co2:grid*p.carbon,residual}
 })
 const sum=(k:keyof typeof rows[number])=>rows.reduce((a,b)=>a+b[k],0)
 const renewable=sum('renewable'),throughput=sum('charge')+sum('discharge')
 const summary={demand:sum('demand'),grid:sum('grid'),renewable,peak:Math.max(...rows.map(r=>r.grid)),cost:sum('cost'),co2:sum('co2'),throughput,cycles:hi>lo?(sum('charge')*p.etaC+sum('discharge')/p.etaD)/(2*(hi-lo)):0,unmet:sum('unmet'),curtailed:sum('curtailed'),sold:sum('sold'),ev:sum('ev'),evServed:sum('evServed'),utilization:renewable?100*(renewable-sum('sold')-sum('curtailed'))/renewable:null,deltaStorage:stored-cap*p.initial/100}
 return {name:cases[scenario],rows,summary}
}
export type Result=ReturnType<typeof simulate>
export type Hour=Result['rows'][number]
export function run(inputs:Inputs){return {inputs:{...inputs},results:cases.map((_,i)=>simulate(inputs,i))}}
export function csv(bundle:ReturnType<typeof run>){
 const cols=Object.keys(bundle.results[0].rows[0]) as (keyof Hour)[]
 return [['scenario',...cols,...keys.map(k=>'input_'+k)].join(','),...bundle.results.flatMap(s=>s.rows.map(r=>[s.name,...cols.map(k=>r[k]),...keys.map(k=>bundle.inputs[k])].join(',')))].join('\r\n')
}
