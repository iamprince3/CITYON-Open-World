import {defaults,keys,run,csv,cases,type Key,type Hour,type Result} from './energy'
import {networks,hues,flows,shades} from './systems'
import {years} from './future'
export const $=(k:string)=>document.getElementById(k)!
const opt=(list:string[])=>list.map(s=>'<option>'+s+'</option>').join('')
const tabs=['City overview','Architecture & development','Renewable energy','Battery storage','Demand analysis','Electric mobility','Environment','Sustainability','Scenario builder','Comparative research','Results export','Engineering guide']
const modes=['Explorer','2050 journey','Drone','Walk','Timeline','X-ray','Blueprint','Energy','Demand map','Simulation','Command','Quick view']
const names:Record<Key,string>={scale:'Demand multiplier',residential:'Residential kW',commercial:'Commercial kW',industry:'Industrial kW',public:'Civic kW',efficiency:'Building savings %',solar:'PV kW',irradiance:'Peak W/m²',pr:'PV ratio',cellC:'Cell °C',wind:'Wind kW',speed:'Mean m/s',cutIn:'Cut-in m/s',rated:'Rated m/s',cutOut:'Cut-out m/s',capacity:'Battery kWh',chargeLimit:'Charge kW',dischargeLimit:'Discharge kW',etaC:'Charge η',etaD:'Discharge η',minSOC:'Min SOC %',maxSOC:'Max SOC %',initial:'Start SOC %',vehicles:'EV count',daily:'kWh / EV',charger:'kW / EV',start:'Plug in h',end:'Unplug h',tariff:'Buy ₹/kWh',credit:'Sell ₹/kWh',carbon:'kg CO₂e/kWh',grid:'Grid limit kW',exportLimit:'Export kW'}
const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('en-IN',{maximumFractionDigits:2})
const metrics:Record<keyof Result['summary'],string>={demand:'Demand kWh',grid:'Grid kWh',renewable:'Renewable kWh',peak:'Peak grid kW',cost:'Cost ₹',co2:'kg CO₂e',throughput:'Throughput kWh',cycles:'Battery cycles',unmet:'Unserved kWh',curtailed:'Curtailed kWh',sold:'Exports kWh',ev:'EV requested kWh',evServed:'EV served kWh',utilization:'Local RE %',deltaStorage:'Δ stored kWh'}
const color=(c:number)=>'#'+c.toString(16).padStart(6,'0')
const plots:(keyof Hour)[][]=[['demand','grid','renewable'],[],['pv','wind','curtailed'],['charge','discharge'],['residential','commercial','industry','civic'],['ev','evServed'],['irradiance'],['co2'],['demand','grid'],['grid'],['unmet'],[]]
function plot(r:Result,cols:(keyof Hour)[],unit='kW'){
 const max=Math.max(1,...r.rows.flatMap(row=>cols.map(k=>row[k]))),colors=['#006e60','#c87318','#3672bf','#b13568']
 return '<h4>'+r.name+' · '+unit+'</h4><svg class="plot" viewBox="0 0 332 146" role="img" aria-label="'+cols.join(', ')+' by hour"><path stroke="#b2c5bd" fill="none" d="M44 8V120H323 M44 65H323 M44 10H323"/><text x="1" y="14">'+Math.ceil(max)+'</text><text x="22" y="121">0</text><text x="44" y="138">00</text><text x="155" y="138">Hour IST</text><text x="306" y="138">23</text>'+cols.map((k,i)=>'<polyline fill="none" stroke-width="2" stroke="'+colors[i]+'" points="'+r.rows.map((h,j)=>(44+12*j)+','+(120-h[k]*110/Math.ceil(max))).join(' ')+'"/>').join('')+'</svg>'+cols.map((k,i)=>'<span style="color:'+colors[i]+'">● '+k+' </span>').join('')
}
export const state={mode:'Explorer',step:0,weather:'Day',density:60,hour:12,scenario:2,tab:0,opacity:.23,section:false,network:networks.map(()=>true),linked:false,bundle:run(defaults),ms:0}
export function hour(){return state.bundle.results[state.scenario].rows[state.hour]}
export function panel(change:(mode:string)=>void,invalidate:()=>void){
 const s=state
 $('view').parentElement!.insertAdjacentHTML('beforeend',`
 <div id="tools"><select aria-label="City mode" id="toolsMode">${opt(modes)}</select><button id="showcase">2050 ↗</button><button id="command">Command</button></div>
 <div id="time"><button id="before">2026</button><input id="timeline" aria-label="Development year" type="range" min="0" max="3" step="1" list="epochs"><datalist id="epochs"><option value="0"><option value="1"><option value="2"><option value="3"></datalist><button id="after">2050</button><button id="swap">Compare</button></div>
 <section hidden id="panel"><div class="toolbar"><select id="workspace" aria-label="Command workspace">${opt(tabs)}</select><button id="dismiss" aria-label="Close panel">×</button></div>
 <div id="common"><small>24 H · SYNTHETIC DISTRICT</small><div class="toolbar"><select id="case" aria-label="Scenario">${opt(cases)}</select><input aria-label="Simulation hour" id="hour" type="range" min="0" max="23" value="12"><output id="clock"></output></div></div>
 <div id="settings"></div><div id="status" role="status"></div><div id="analysis"></div></section><div id="instructions"></div>`)
 const sel=(id:string)=>$(id) as HTMLSelectElement
 const input=(id:string)=>$(id) as HTMLInputElement
 sel('case').selectedIndex=2
 function timeline(n:number){s.step=n;input('timeline').value=String(n);change('Timeline')}
 $('before').onclick=()=>timeline(0);$('after').onclick=()=>timeline(3)
 $('swap').onclick=()=>timeline(s.step?0:3)
 $('timeline').oninput=()=>timeline(+input('timeline').value)
 $('toolsMode').onchange=()=>change(sel('toolsMode').value)
 $('command').onclick=()=>change('Command')
 $('showcase').onclick=()=>change('Showcase')
 $('dismiss').onclick=()=>{$('panel').hidden=true}
 $('workspace').onchange=()=>{s.tab=sel('workspace').selectedIndex;render()}
 $('case').onchange=()=>{s.scenario=sel('case').selectedIndex;refresh()}
 $('hour').oninput=()=>{s.hour=+input('hour').value;refresh()}
 function calc(){
 try{
 const p={...s.bundle.inputs}
 for(const k of keys)if($('in-'+k))p[k]=input('in-'+k).valueAsNumber
 const t=performance.now()
 s.bundle=run(p);s.ms=performance.now()-t
 $('status').textContent='Calculated · '+s.ms.toFixed(2)+' ms'
 refresh();return true
 }catch(e){$('status').textContent=String(e)+' · last valid results retained';return false}
 }
 function refresh(){
 const tab=s.tab,r=s.bundle.results[s.scenario],h=hour(),p=s.bundle.inputs
 $('clock').textContent=String(s.hour).padStart(2,'0')+':00'
 invalidate()
 if(s.mode==='X-ray'||s.mode==='Blueprint'){$('analysis').innerHTML='';return}
 const items=Object.keys(metrics) as (keyof Result['summary'])[]
 const chart=(k:keyof Result['summary'])=>{
 const max=Math.max(1,...s.bundle.results.map(a=>Math.abs(a.summary[k]||0)))
 return '<h4>'+metrics[k]+'</h4>'+s.bundle.results.map(a=>'<div class="bar">'+a.name+'<meter min="0" max="'+max+'" value="'+Math.abs(a.summary[k]||0)+'"></meter>'+fmt(a.summary[k])+'</div>').join('')
 }
 const compare=tab===9||tab===7
 $('analysis').innerHTML=(s.mode==='Demand map'?'<p>Illustrative allocation of '+fmt(h.demand)+' kW across eight study anchors. Green to red from 0 to 260 kW. Column depth 1.8 m/kW. No metered local loads.</p>':'')+(s.mode==='Energy'?'<h4>Virtual bus · kW</h4>'+flows.map((k,i)=>'<div class="metric"><b><span style="color:'+color(shades[i])+'">■</span> '+k+'</b>'+fmt(h[k])+'</div>').join('')+'<p>Centre SOC '+fmt(h.soc)+'%. Heights scale with √kW. Moving dots show direction. N / E / S / W discs show civic, residential, commercial and industrial demand from green to red at 400 kW. Red bar indicates unmet load.</p>':'')+
 (compare?['cost','co2','peak','unmet','utilization','grid','demand','renewable','throughput','cycles','curtailed','deltaStorage','evServed'].map(k=>chart(k as keyof Result['summary'])).join(''):'')+
 (plots[tab].length?plot(r,plots[tab],tab===7?'kg CO₂e':tab===6?'W/m²':'kW'):'')+
 (tab===3?plot(r,['soc'],'SOC %'):'')+
 '<p>'+p.solar+' kW PV · '+p.wind+' kW wind · '+p.capacity+' kWh storage · ₹'+p.tariff+'/kWh · '+p.carbon+' kg CO₂e/kWh. Capacity use depends on case.</p>'+
 '<h4>'+r.name+' · 24 h</h4>'+items.map(k=>'<div class="metric">'+metrics[k]+'<b>'+fmt(r.summary[k])+'</b></div>').join('')
 }
 function render(){
 const t=s.tab,p=s.bundle.inputs,scan=['X-ray','Blueprint'].includes(s.mode)
 sel('workspace').selectedIndex=t
 $('common').hidden=scan;$('workspace').hidden=scan
 $('status').textContent=''
 const fields=[[],[],keys.slice(6,15),keys.slice(15,23),keys.slice(0,6),keys.slice(23,28),['irradiance','speed','cellC'],keys.slice(28),keys,[],[],[]][t] as Key[]
 const text=[
 '<p>Choose a workspace above. All calculations describe one synthetic district. The study boundary is provisional.</p><button id="energy">3D energy flows</button>',
 '<p>Proposed redevelopment. Footprints hidden in the future are restored in 2026. Choose a place below the city.</p><button id="visit">Visit College Road</button>',
 '<p>AC solar and wind. Edit the resource assumptions or capacities.</p>',
 '<p>Intelligent case only. Surplus charging, deficit discharge. η is a fraction.</p>',
 '<p>Nominal loads before hourly scheduling. Efficiency excludes civic loads and vehicles.</p>',
 '<label>Illustrative traffic density <input id="density" type="range" value="'+s.density+'" min="0" max="100"></label><p id="travel"></p><p>Road animation and plugged-in fleet are separate experiments.</p>',
 '<label>Appearance <select id="weather">'+opt(['Day','Sunrise','Sunset','Night','Cloudy','Rain','Haze'])+'</select></label><label><input type="checkbox" id="linked"> Link daylight to hour</label><p>Visual weather is independent. Irradiance, wind and temperature below change the calculation.</p>',
 '<p>Operational grid emissions only. Cost includes export credits. Compare service delivered and final storage before interpreting savings.</p>',
 '<select id="example" aria-label="Example">'+opt(['Default district','Overcast','Grid stress','Saved scenario'])+'</select><button id="loadExample">Load</button><div class="toolbar"><button id="run">Run simulation</button><button id="resetInputs">Reset</button><button id="save">Save</button></div><button id="compareCases">Compare cases</button>',
 '<p>Common requested demand. A uses grid only. B adds renewables. C adds storage and managed EVs. Bars show absolute magnitude. Check signed values.</p>',
 '<button id="json">Export JSON</button> <button id="csv">Export CSV</button><p>Three cases, 72 hourly rows and common inputs. JSON includes daily summaries. Power in kW, storage in kWh, SOC in %, net cost in ₹ and CO₂e in kg.</p>',
 '<h4>AC balance · 1 hour</h4><p>Grid + PV + wind + discharge = served + charge + export + curtailment. Unmet = requested − served. Storage adds ηc × charge and subtracts discharge / ηd each hour. EVs fill low net demand hours within the plug window. See docs/URBAN_ENERGY_MODELS.md for equations and limits.</p>'][t]
 $('settings').innerHTML=scan?'<h4>'+s.mode+' · conceptual section</h4><p>Illustrative local grid only. Depths are illustrative metres.</p><label>Surface opacity <input id="opacity" type="range" min="0" max="80" value="'+s.opacity*100+'"></label><label><input id="slice" type="checkbox"> Cut south half</label>'+networks.map((k,i)=>'<label><input id="net'+i+'" type="checkbox"><b style="color:'+color(hues[i])+'">■</b> '+k+' · '+(4+3*i)+' m</label>').join(''):text+'<div class="params">'+fields.map(k=>'<label>'+names[k]+'<input id="in-'+k+'" type="number" step="any" min="0" value="'+p[k]+'"></label>').join('')+'</div>'
 if(scan){
 input('slice').checked=s.section
 $('slice').onchange=()=>{s.section=input('slice').checked;invalidate()}
 $('opacity').oninput=()=>{s.opacity=+input('opacity').value/100;invalidate()}
 networks.forEach((_,i)=>{input('net'+i).checked=s.network[i];$('net'+i).onchange=()=>{s.network[i]=input('net'+i).checked;invalidate()}})
 }else{
 fields.forEach(k=>$('in-'+k).oninput=calc)
 if(t===0)$('energy').onclick=()=>change('Energy')
 if(t===1)$('visit').onclick=()=>change('Showcase')
 if(t===5)$('density').oninput=()=>{s.density=+input('density').value;invalidate()}
 if(t===6){
 sel('weather').value=s.weather;input('linked').checked=s.linked
 $('weather').onchange=()=>{s.weather=sel('weather').value;s.linked=input('linked').checked=false;invalidate()}
 $('linked').onchange=()=>{s.linked=input('linked').checked;invalidate()}
 }
 if(t===8){
 $('run').onclick=calc
 $('save').onclick=()=>{if(calc()){localStorage.setItem('cityon-study',JSON.stringify(s.bundle.inputs));$('status').textContent='Saved on this device'}}
 $('resetInputs').onclick=()=>{s.bundle=run(defaults);render()}
 $('compareCases').onclick=()=>{if(calc()){s.tab=9;render()}}
 $('loadExample').onclick=()=>{
 const i=sel('example').selectedIndex
 try{s.bundle=run([defaults,{...defaults,irradiance:370},{...defaults,grid:280},JSON.parse(localStorage.getItem('cityon-study')||'null')][i]);render()}catch{$('status').textContent='No valid saved scenario'}
 }
 }
 if(t===10)for(const ext of ['json','csv'])$(ext).onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ext==='csv'?csv(s.bundle):JSON.stringify(s.bundle,null,2)],{type:ext==='csv'?'text/csv':'application/json'}));a.download='CITYON-study.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 }
 $('panel').scrollTop=0;refresh()
 }
 return (tab:number)=>{s.tab=tab;$('panel').hidden=false;render()}
}
