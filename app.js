import {DSL,pedals} from './gear.js?v=4';
import {key,uid,initial,makeAmp,importRig,move,upgradeStarters} from './core.js?v=4';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const opt=(v,s=v,selected)=>'<option value="'+esc(v)+'"'+(selected===v?' selected':'')+'>'+esc(s)+'</option>';
const clone=structuredClone;
let state=initial(),storageError=false;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.version===1&&Array.isArray(saved.presets)&&Array.isArray(saved.amps))state=saved}catch{storageError=true}
let favorites=false, query='', onSave=null, drag=null;
const dlg=$('#dialog'), form=$('#edit-form'), workspace=$('#workspace');
const current=()=>state.presets.find(x=>x.id===state.selected)??state.presets[0];
const ampOf=p=>state.amps.find(a=>a.id===p.ampId)??DSL;
const note=s=>{$('#status').textContent=s};
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));storageError=false}
 catch{storageError=true;note('Could not save locally. Export a backup before leaving.')}
}
function renderList(){
 const items=state.presets.filter(p=>(!favorites||p.favorite)&&[p.artist,p.song,p.guitar,p.tags,p.location,ampOf(p).name].join(' ').toLowerCase().includes(query));
 const select=$('#artist-select'), selected=current()?.id;
 const choice=items.some(p=>p.id===selected)?selected:'';
 select.innerHTML=(choice?'':opt('',items.length?'Choose an artist preset':'No matching presets',''))+
  items.map(p=>opt(p.id,p.artist+(p.song?' · '+p.song:'')+(p.favorite?' ★':''),choice)).join('');
 select.disabled=!items.length;
 $('#filter').textContent=favorites?'★':'☆';$('#filter').setAttribute('aria-pressed',favorites);
}
function dial(f,v,id,context=''){
 const angle=v==null?-135:((v-f.min)/(f.max-f.min))*270-135;
 return '<button class="knob'+(v==null?' unset':'')+'" data-act="knob" data-id="'+esc(id)+'" aria-label="'+esc((context?context+' ':'')+f.label+', '+(v==null?'not set':v))+'"><span class="knob-label">'+esc(f.label)+'</span><span class="knob-ring"><span class="rotor" style="--angle:'+angle+'deg"></span></span><b>'+esc(v??'·')+'</b></button>';
}
function drawAmp(p,a){
 const unique=[...new Set(a.controls.map(c=>c.group))];
 return '<div class="cabinet"><div class="handle" aria-hidden="true"></div><div class="amp-metal"><div class="amp-info"><b>'+esc(a.name)+'</b><div><button class="switch" data-act="mode">'+esc(p.mode||'Mode not set')+'</button>'+(a.id===DSL.id?'<button data-act="shift" class="switch" aria-pressed="'+!!p.toneShift+'">Tone Shift '+(p.toneShift?'on':'off')+'</button>':'')+'</div></div><div class="controls">'+unique.map(g=>'<section class="control-group"><h4>'+esc(g)+'</h4><div>'+a.controls.filter(c=>c.group===g).map(c=>dial(c,p.settings[c.id],c.id,g)).join('')+'</div></section>').join('')+'</div></div><div class="grille"><img src="./wordmark.svg" alt="Rig Recall"></div></div>';
}
function pedalFace(m,p){
 let values=m.controls.filter(f=>f.min!=null);
 let settings=values.map(f=>{
 const v=p.settings[f.label], angle=v==null?-135:(v-f.min)/(f.max-f.min)*270-135;
 return m.face==='eq'?'<span class="fader" title="'+esc(f.label)+'"><i style="--pos:'+((v==null?50:(f.max-v)/(f.max-f.min)*100))+'%"></i><small>'+esc(f.label.replace(' Hz','').replace(' kHz','k'))+'</small></span>':'<span class="mini-dial"><i style="--angle:'+angle+'deg"></i><small>'+esc(f.label)+'</small></span>';
 }).join('');
 return '<span class="stomp '+m.face+'" style="--pedal:'+m.color+'"><span class="pedal-brand">'+esc(m.brand)+'</span><span class="pedal-dials">'+settings+'</span><span class="pedal-model">'+esc(p.name||m.name)+'</span><span class="led '+(p.enabled?'on':'')+'"></span><span class="foot" aria-hidden="true"></span></span>';
}
const custom={name:'Custom pedal',brand:'Custom',type:'Pedal',color:'#646765',face:'mini',controls:[]};
const numText=(v,f)=>f.label==='Delay'?v+' ms':f.min===-12?(v>0?'+':'')+v+' dB':v;
function drawStage(p,stage){
 const group=p.chain.filter(x=>x.stage===stage), isLoop=stage==='loop';
 return '<section class="stage" data-stage="'+stage+'"><div class="stage-head"><div><h4>'+(isLoop?'FX loop':'Amp input')+'</h4><small>'+(isLoop?'Send → pedals → return':'Guitar → pedals → amp')+'</small></div><button data-act="add-pedal" data-id="'+stage+'">+ Add pedal</button></div>'+
 (group.length?'<ol class="pedals">'+group.map((x,i)=>{
 const m=pedals[x.model]??custom, name=x.name||m.name;
 const summary=Object.entries(x.settings).map(([l,v])=>esc(l)+' '+esc(numText(v,m.controls.find(f=>f.label===l)??{}))).join(' · ');
 return '<li class="pedal" data-pedal="'+esc(x.id)+'" draggable="true"><div class="pedal-top"><span>0'+(i+1)+'</span><button data-act="toggle-pedal" data-id="'+esc(x.id)+'" aria-label="'+esc(name)+(x.enabled?' engaged; bypass':' bypassed; engage')+'" aria-pressed="'+x.enabled+'">'+(x.enabled?'ON':'BYPASS')+'</button></div><button class="face-button" data-act="edit-pedal" data-id="'+esc(x.id)+'" aria-label="Edit '+esc(name)+'">'+pedalFace(m,x)+'</button><p>'+esc(m.type)+(summary?' · '+summary:'')+'</p><div class="order"><button data-act="move" data-id="'+esc(x.id)+'" data-dir="-1" aria-label="Move '+esc(name)+' earlier" '+(!i?'disabled':'')+'>←</button><button data-act="move" data-id="'+esc(x.id)+'" data-dir="1" aria-label="Move '+esc(name)+' later" '+(i===group.length-1?'disabled':'')+'>→</button></div></li>';
 }).join('')+'</ol>':'<p class="muted empty">No pedals here yet.</p>')+'</section>';
}
function render(){
 renderList();
 const p=current();
 if(!p){workspace.innerHTML='<section class="block"><h2>No presets yet</h2><button data-act="new" class="primary">+ New preset</button></section>';return}
 const a=ampOf(p);
 workspace.innerHTML='<section class="block title-block"><div class="eyebrow">CURRENT PRESET'+((p.source.startsWith('Earlier')||p.source.startsWith('DSL40C cheat sheet'))?' / ARTIST STARTING POINT':'')+'</div><div class="title-row"><div><h2>'+esc(p.artist)+'</h2><p>'+esc(p.song||a.name)+'</p></div><button data-act="favorite" class="star" aria-pressed="'+!!p.favorite+'" aria-label="Favorite this preset">'+(p.favorite?'★':'☆')+'</button></div><div class="chips">'+[p.guitar,p.location,p.tags].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><div class="toolbar"><button data-act="meta">Edit details</button><button data-act="duplicate">Duplicate</button><button data-act="export-one">Export</button></div></section>'+
 '<section class="block"><div class="section-head"><div><div class="eyebrow">02 / AMPLIFIER</div><h3>Amp settings</h3></div><button data-act="amp">Change amp</button></div>'+drawAmp(p,a)+'<p class="muted footnote">Tap a knob to edit. A dot means no value was recorded.</p></section>'+
 '<section class="block"><div class="section-head"><div><div class="eyebrow">03 / SIGNAL PATH</div><h3>Pedalboard</h3></div></div>'+drawStage(p,'input')+drawStage(p,'loop')+'<p class="muted footnote">Drag pedals on desktop or use the arrows. Edit a pedal to move it between the amp input and FX loop.</p></section>'+
 '<section class="block notes"><div class="section-head"><div><div class="eyebrow">04 / SESSION NOTES</div><h3>Notes</h3></div><button data-act="meta">Edit notes</button></div><p>'+esc(p.notes||'Save pickup choices, routing notes, or anything you want to remember.')+'</p><small>'+esc(p.source)+'</small></section>'+
 (storageError?'<p role="alert">Could not save locally. Export a backup before leaving.</p>':'');
}
const input=(label,name,value='',extra='')=>'<label>'+esc(label)+'<input name="'+name+'" value="'+esc(value)+'" '+extra+'></label>';
const area=(label,name,val='',extra='')=>'<label>'+esc(label)+'<textarea name="'+name+'" '+extra+'>'+esc(val)+'</textarea></label>';
const select=(label,name,options)=>'<label>'+esc(label)+'<select name="'+name+'">'+options+'</select></label>';
const val=(data,name)=>String(data.get(name)??'').trim();
const number=(d,k)=>val(d,k)===''?null:Number(val(d,k));
function numeric(label,name,f,v){
 return input(label,name,v??'','type="number" inputmode="decimal" min="'+f.min+'" max="'+f.max+'" step="any"');
}
function dialog(title,html,fn,submit='Save'){
 $('#dialog-title').textContent=title;$('#fields').innerHTML=html;$('#error').textContent='';$('#submit').textContent=submit;onSave=fn;
 if(!dlg.open)dlg.showModal();
}
form.addEventListener('submit',async e=>{
 e.preventDefault();const button=$('#submit');button.disabled=true;
 try{const done=await onSave(new FormData(form));if(done!==false){dlg.close();save();render()}}
 catch(err){$('#error').textContent=err.message}
 finally{button.disabled=false}
});
function metadata(p,creating=false){
 const ff=[['Artist or preset name','artist'],['Song or version','song'],['Guitar / pickup','guitar'],['Location','location'],['Tags / genre','tags']];
 dialog(creating?'New preset':'Edit preset',ff.map(([l,k],i)=>input(l,k,p[k],i?'maxlength="160"':'required maxlength="160"')).join('')+area('Notes','notes',p.notes,'maxlength="3000"')+
 (creating?select('Amplifier','amp',state.amps.map(a=>opt(a.id,a.name,p.ampId)).join('')):'<button type="button" class="danger" data-act="delete-preset">Delete preset</button>'),d=>{
  const next={...p};for(const [,k] of ff)next[k]=val(d,k);next.notes=val(d,'notes');
  if(!next.artist)throw Error('Enter an artist or preset name.');
  if(creating){next.ampId=val(d,'amp');state.presets.unshift(next);state.selected=next.id;query='';$('#search').value='';favorites=false}
  else state.presets[state.presets.indexOf(p)]=next;
 });
}
function newAmp(p){
 dialog('Add an amp',input('Amp name','name','','required maxlength="160"')+area('Knob labels (one per line)','knobs','Gain\nVolume\nTreble\nMiddle\nBass','required')+input('Modes (comma separated, optional)','modes')+'<p class="muted">New amps use a 0–10 knob scale. Pick the new amp in Change amp, or when saving a new preset.</p>',d=>{
 const a=makeAmp(val(d,'name'),val(d,'knobs').split('\n'),val(d,'modes').split(','));state.amps.push(a);note(a.name+' added to amp library.');
 });
}
function editPedal(p,x){
 const m=pedals[x.model]??custom;
 const fields=m.controls.map((f,i)=>f.options?select(f.label,'c'+i,opt('','Not set',x.settings[f.label]??'')+f.options.map(y=>opt(y,y,x.settings[f.label])).join('')):f.min!=null?numeric(f.label+(f.label==='Delay'?' (ms)':f.min===-12?' (dB)':''),'c'+i,f,x.settings[f.label]):input(f.label,'c'+i,x.settings[f.label],'maxlength="160"')).join('');
 dialog('Edit '+(x.name||m.name),select('Position','stage',opt('input','Amp input',x.stage)+opt('loop','FX loop',x.stage))+fields+area('Notes','notes',x.notes,'maxlength="1000"')+'<button type="button" class="danger" data-act="remove-pedal" data-id="'+esc(x.id)+'">Remove pedal</button>',d=>{
 const newSettings={};m.controls.forEach((f,i)=>{let v=val(d,'c'+i);if(v!=='')newSettings[f.label]=f.min!=null?Number(v):v});x.settings=newSettings;x.notes=val(d,'notes');
 const stage=val(d,'stage');if(stage!==x.stage){x.stage=stage;p.chain=p.chain.filter(y=>y!==x);p.chain.push(x)}
 });
}
function download(data,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const example={artist:'My artist',song:'Song title',ampId:'dsl40c',mode:'Crunch',settings:{classicGain:5,treble:6,middle:7,bass:4},chain:[{model:'ts',stage:'input',settings:{Drive:1,Tone:5,Level:8}}]};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const p=current(), a=p&&ampOf(p), id=b.dataset.id, action=b.dataset.act;
 if(action==='close'){dlg.close();return}
 if(action==='filter'){favorites=!favorites;renderList();return}
 if(action==='import'){
 dialog('Import artist settings',area('Paste preset or backup JSON','payload','','placeholder="Paste JSON here"')+'<label>Or choose a JSON file<input type="file" name="file" accept=".json,application/json"></label><details><summary>Example format</summary><pre>'+esc(JSON.stringify(example,null,2))+'</pre><button type="button" data-act="example">Use example</button></details><p class="muted">Import adds new copies. It never replaces your existing presets.</p>',async d=>{
 const f=d.get('file');if(f?.size>500000)throw Error('Use a file under 500 KB.');
 const r=importRig(f?.size?await f.text():val(d,'payload'),state.amps);
 state.amps=r.amps;state.presets.unshift(...r.presets);state.selected=r.presets[0].id;query='';$('#search').value='';favorites=false;note('Imported '+r.presets.length+' preset(s).');
 },'Import');return;
 }
 if(action==='example'){form.elements.payload.value=JSON.stringify(example,null,2);return}
 if(action==='new'){metadata({id:uid(),artist:'',song:'',ampId:DSL.id,settings:{},mode:'',notes:'',chain:[],source:'Personal preset'},true);return}
 if(action==='export-all'){download({version:1,amps:state.amps,presets:state.presets},'rig-recall-backup.json');return}
 if(!p)return;
 if(action==='meta'){metadata(p);return}
 if(action==='favorite'){p.favorite=!p.favorite;save();render();workspace.querySelector('[data-act="favorite"]').focus();return}
 if(action==='duplicate'){const c=clone(p);c.id=uid();c.song=(c.song?c.song+' · ':'')+'Copy';c.favorite=false;c.chain.forEach(x=>x.id=uid());state.presets.unshift(c);state.selected=c.id;save();render();return}
 if(action==='export-one'){download({version:1,amps:[a],presets:[p]},'rig-recall-preset.json');return}
 if(action==='delete-preset'){
 dialog('Delete preset?','<p>This removes '+esc(p.artist)+' from this browser.</p>',()=>{state.presets=state.presets.filter(x=>x!==p);state.selected=state.presets[0]?.id??''},'Delete');return
 }
 if(action==='amp'){
 dialog('Change amp',select('Amp model','model',state.amps.map(x=>opt(x.id,x.name,a.id)).join(''))+'<p class="muted">Changing amps clears knob and channel settings for this preset only. The pedalboard stays.</p><button type="button" data-act="new-amp">+ Add amp model</button>',d=>{
 const next=val(d,'model');if(next!==p.ampId){p.ampId=next;p.settings={};p.mode='';p.toneShift=false}
 });return
 }
 if(action==='new-amp'){newAmp(p);return}
 if(action==='mode'){dialog('Amp mode',select('Channel / mode','mode',opt('','Not set',p.mode)+a.modes.map(v=>opt(v,v,p.mode)).join(''))+(a.modes.length?'':'<p>This model has no defined modes.</p>'),d=>p.mode=val(d,'mode'));return}
 if(action==='shift'){p.toneShift=!p.toneShift;save();render();workspace.querySelector('[data-act="shift"]').focus();return}
 if(action==='knob'){
 const f=a.controls.find(x=>x.id===id);if(!f)return;
 dialog(f.group+' · '+f.label,numeric('Value ('+f.min+'–'+f.max+')','setting',f,p.settings[id])+'<p class="muted">Leave blank if not recorded.</p>',d=>{
 const n=number(d,'setting');if(n===null)delete p.settings[id];else p.settings[id]=n
 });return
 }
 if(action==='add-pedal'){
 dialog('Add pedal',select('Pedal model','model',Object.entries(pedals).map(([k,m])=>opt(k,m.brand+' · '+m.name)).join('')+opt('custom','Custom pedal'))+input('Custom or alternate name','name','','maxlength="160"')+'<p class="muted">Choose a model to get its controls. Custom pedals use notes.</p>',d=>{
 const model=val(d,'model'),name=val(d,'name');
 if(model==='custom'&&!name)throw Error('Enter a custom pedal name.');
 if(p.chain.length>=64)throw Error('This preset already has 64 pedals.');
 p.chain.push({id:uid(),model,name,stage:id,notes:'',settings:{},enabled:true});
 },'Add pedal');return
 }
 const x=p.chain.find(y=>y.id===id);if(!x)return;
 if(action==='edit-pedal'){editPedal(p,x);return}
 if(action==='remove-pedal'){p.chain=p.chain.filter(y=>y!==x);dlg.close();save();render();return}
 if(action==='toggle-pedal')x.enabled=!x.enabled;
 if(action==='move'){move(p.chain,id,Number(b.dataset.dir));note('Pedal order updated.')}
 save();render();
 workspace.querySelector('[data-pedal="'+CSS.escape(id)+'"] [data-act="'+action+'"]:not(:disabled)')?.focus()??undefined;
});
$('#artist-select').addEventListener('change',e=>{
 const id=e.target.value;
 if(!state.presets.some(p=>p.id===id))return;
 state.selected=id;save();render();
 note('Showing '+current().artist+'.');
});
$('#search').addEventListener('input',e=>{query=e.target.value.toLowerCase().trim();renderList()});
workspace.addEventListener('dragstart',e=>{const el=e.target.closest('[data-pedal]');if(!el)return;drag=el.dataset.pedal;e.dataTransfer.setData('text/plain',drag);e.dataTransfer.effectAllowed='move'});
workspace.addEventListener('dragover',e=>{if(drag&&e.target.closest('[data-pedal]'))e.preventDefault()});
workspace.addEventListener('dragend',()=>drag=null);
workspace.addEventListener('drop',e=>{
 const p=current(),to=e.target.closest('[data-pedal]')?.dataset.pedal;if(!drag||!to||to===drag||!p)return;
 e.preventDefault();
 const idx=p.chain.findIndex(x=>x.id===drag), target=p.chain.findIndex(x=>x.id===to);
 if(idx<0||target<0||p.chain[idx].stage!==p.chain[target].stage)return;
 const [entry]=p.chain.splice(idx,1);p.chain.splice(target,0,entry);drag=null;save();render();note('Pedal order updated.');
});
if(upgradeStarters(state))save();
render();
navigator.serviceWorker?.register('./sw.js').catch(()=>{});
