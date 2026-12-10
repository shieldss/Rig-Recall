import {DSL,pedals,presets,ampValues,slashMxrPresetId} from './gear.js?v=4';
export const key='rig-recall.v1';
const starterRevision=4;
export const uid=()=>globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)+Date.now().toString(36);
export const initial=()=>({version:1,starterRevision,selected:presets[0].id,amps:[structuredClone(DSL)],presets:structuredClone(presets)});
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const txt=(v,max=160)=>typeof v==='string'?v.trim().slice(0,max):'';
const ident=/^[a-z][a-z0-9-]{0,63}$/i;
export function makeAmp(name,labels,modes=[]){
 if(!txt(name)) throw Error('Give the amp a name.');
 labels=labels.map(s=>txt(s,40)).filter(Boolean);
 if(labels.length<1||labels.length>24||new Set(labels.map(s=>s.toLowerCase())).size!==labels.length)throw Error('Enter 1–24 unique knob labels.');
 return {id:'amp-'+uid(),name:txt(name),modes:[...new Set(modes.map(x=>txt(x,40)).filter(Boolean))].slice(0,12),controls:labels.map((label,i)=>({id:'knob-'+(i+1),label,group:'Controls',min:0,max:10,step:.5}))};
}
export function validateAmp(a){
 if(!obj(a)||!ident.test(a.id)||!txt(a.name)||!Array.isArray(a.controls)||!a.controls.length||a.controls.length>24||!Array.isArray(a.modes)||a.modes.length>12)throw Error('Invalid amp definition.');
 const seen=new Set();
 const controls=a.controls.map(c=>{
 if(!obj(c)||!ident.test(c.id)||seen.has(c.id)||!txt(c.label)||![c.min,c.max,c.step].every(Number.isFinite)||c.min>=c.max||c.step<=0||c.step>c.max-c.min)throw Error('Invalid or duplicate amp control.');
 seen.add(c.id);return {id:c.id,label:txt(c.label,40),group:txt(c.group,40)||'Controls',min:c.min,max:c.max,step:c.step};
 });
 const modes=a.modes.map(x=>txt(x,40));if(modes.some(x=>!x)||new Set(modes).size!==modes.length)throw Error('Invalid amp mode.');
 return {id:a.id,name:txt(a.name),controls,modes};
}
function readValues(values,fields,id){
 if(values==null)return {};
 if(!obj(values))throw Error('Settings must be an object.');
 const out={};
 for(const [k,v] of Object.entries(values)){
  const f=fields.find(x=>id(x)===k);
  if(!f)throw Error('Unknown control: '+k);
  if(v===null||v==='')continue;
  if(f.options?!f.options.includes(v):f.min!=null?typeof v!=='number'||!Number.isFinite(v)||v<f.min||v>f.max:typeof v!=='string'||v.length>160)throw Error('Invalid setting for '+k+'.');
  out[k]=v;
 }
 return out;
}
export function parsePreset(p,amps){
 if(!obj(p)||!txt(p.artist))throw Error('An artist or preset name is required.');
 const amp=amps.find(a=>a.id===(p.ampId??DSL.id));
 if(!amp)throw Error('Unknown amp. Add it first or include its definition.');
 const mode=p.mode??'';
 if(mode!==''&&!amp.modes.includes(mode))throw Error('Unknown amp mode: '+mode);
 const chain=p.chain??[];
 if(!Array.isArray(chain)||chain.length>64)throw Error('Pedal chain must contain at most 64 pedals.');
 return {id:uid(),artist:txt(p.artist),song:txt(p.song),ampId:amp.id,mode,toneShift:p.toneShift===true,
 settings:readValues(p.settings,amp.controls,f=>f.id),notes:txt(p.notes,3000),guitar:txt(p.guitar),location:txt(p.location),tags:txt(p.tags),favorite:p.favorite===true,source:txt(p.source)||'Imported preset',
 chain:chain.map(x=>{
  if(!obj(x)||(!Object.hasOwn(pedals,x.model)&&x.model!=='custom'))throw Error('Unknown pedal model.');
  const name=txt(x.name);
  if(x.model==='custom'&&!name)throw Error('Custom pedals need a name.');
  if(x.stage!=null&&!['input','loop'].includes(x.stage))throw Error('Pedal stage must be input or loop.');
  return {id:uid(),model:x.model,stage:x.stage??'input',enabled:x.enabled!==false,name,notes:txt(x.notes,1000),settings:readValues(x.settings,pedals[x.model]?.controls??[],f=>f.label)};
 })};
}
export function importRig(raw,existing){
 if(typeof raw!=='string'||raw.length>500000)throw Error('Use a JSON file under 500 KB.');
 let data;
 try{data=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,''))}catch{throw Error('Could not read that JSON. Use the example format.')}
 if(obj(data)&&data.version!=null&&data.version!==1)throw Error('Unsupported file version.');
 const fresh=obj(data)&&data.amps!==undefined?data.amps:[];
 if(!Array.isArray(fresh)||fresh.length>80)throw Error('Invalid amp list.');
 const amps=existing.slice();
 for(const a of fresh.map(validateAmp)){
  const same=amps.find(x=>x.id===a.id);
  if(!same)amps.push(a);
  else if(JSON.stringify(validateAmp(same))!==JSON.stringify(a))throw Error('This amp ID already belongs to a different definition.');
 }
 const items=Array.isArray(data)?data:obj(data)&&Array.isArray(data.presets)?data.presets:[data];
 if(!items.length||items.length>300)throw Error('Import between 1 and 300 presets.');
 return {amps,presets:items.map(p=>parsePreset(p,amps))};
}
export function move(chain,id,delta){
 const i=chain.findIndex(p=>p.id===id);if(i<0)return false;
 const same=chain.filter(p=>p.stage===chain[i].stage);
 const j=same.indexOf(chain[i])+delta;if(j<0||j>=same.length)return false;
 const k=chain.indexOf(same[j]);[chain[i],chain[k]]=[chain[k],chain[i]];return true;
}

// Refresh the starter library once without replacing edited settings, custom rigs, or deleted presets.
export function upgradeStarters(state){
 const revision=state.starterRevision??1;
 if(revision>=starterRevision)return false;
 const previous={
  slash:[5,5,7,5,4,4],zz:[5],evh:[7,5,7,6,5,4],zakk:[6,5,7,6,6,4],jimi:[6,5,8,6,5,4,0],
  john:[4,4,6,7,5,3,2],lenny:[5,5,7,6,5,4,2]
 };
 const notes={
  zz:'Main riff. Amp EQ values from the earlier interactive card weren’t recoverable; unset controls are blank.',
  jimi:'Earlier range: Gain 6–7, Reverb 0–1. Good Vibes optional for a live-style solo.'
 };
 if(revision<2)for(const p of state.presets){
  const fresh=presets.find(x=>x.id===p.id);
  if(!fresh||p.ampId!==fresh.ampId||p.mode!==fresh.mode)continue;
  if(Object.hasOwn(previous,p.id)&&obj(p.settings)){
   const before=ampValues(fresh.mode,previous[p.id]);
   for(const [control,value] of Object.entries(fresh.settings)){
    if(p.settings[control]===before[control])p.settings[control]=value;
   }
   if(p.source==='Earlier DSL40C recommendations · starting point')p.source='Earlier recommendations · DSL40C cheat sheet values checked';
   if(p.notes===notes[p.id])p.notes=fresh.notes;
  }
  const eq=fresh.chain.find(x=>x.model==='eq');
  if(eq&&Array.isArray(p.chain)&&!p.chain.some(x=>x.model==='eq')){
   const firstLoop=p.chain.findIndex(x=>x.stage==='loop');
   p.chain.splice(firstLoop<0?p.chain.length:firstLoop,0,structuredClone(eq));
  }
 }
 const nile=state.presets.find(p=>p.id==='nile'&&p.ampId===DSL.id&&p.mode==='Clean');
 if(revision<3&&nile&&obj(nile.settings)){
  const fresh=presets.find(p=>p.id==='nile');
  for(const [k,v] of Object.entries(fresh.settings))if(!Object.hasOwn(nile.settings,k))nile.settings[k]=v;
  if(nile.source==='Earlier DSL40C recommendations · starting point')nile.source=fresh.source;
  if(nile.notes==='Strat position 4 or 2; effects off. The earlier interactive amp values weren’t recoverable.')nile.notes=fresh.notes;
 }
 // Add only the new preset. Older starter deletions and personal rigs stay as they are.
 if(!state.presets.some(p=>p.id===slashMxrPresetId)){
  const next=presets.find(p=>p.id===slashMxrPresetId);
  const slashIndex=state.presets.findIndex(p=>p.id==='slash');
  state.presets.splice(slashIndex<0?state.presets.length:slashIndex+1,0,structuredClone(next));
 }
 state.starterRevision=starterRevision;
 return true;
}
