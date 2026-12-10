import test from 'node:test';
import assert from 'node:assert/strict';
import {DSL,pedals,presets,slashMxrPresetId} from './gear.js';
import {initial,importRig,makeAmp,move,upgradeStarters} from './core.js';
test('all starter presets survive JSON export/import',()=>{
 const initialState=initial();
 const x=importRig(JSON.stringify(initialState),[DSL]);
 assert.equal(x.presets.length,presets.length);
 assert.deepEqual(x.presets[0].settings,initialState.presets[0].settings);
 assert.equal(x.presets.find(x=>x.artist==='Nile Rodgers').settings.classicGain,3);
 assert.equal(x.presets.find(x=>x.artist==='Jimi Hendrix').settings.classicReverb,1);
});
test('custom amp and favorite metadata round-trip',()=>{
 const amp=makeAmp('Studio 10',['Gain','ISF'],['Clean','OD']);
 const r=importRig(JSON.stringify({version:1,amps:[amp],presets:[{artist:'Player',ampId:amp.id,mode:'Clean',favorite:true,guitar:'Strat',settings:{'knob-1':4}}]}),[DSL]);
 assert.equal(r.amps.length,2);assert.equal(r.presets[0].favorite,true);assert.equal(r.presets[0].guitar,'Strat');
 assert.equal(r.presets[0].settings['knob-1'],4);
});
test('imports reject wrong amp, range, route and conflicting model',()=>{
 for(const p of [{ampId:'nope'},{mode:'Wrong'},{settings:{bass:11}},{chain:[{model:'ts',stage:'out'}]},{settings:{unknown:4}}]){
  assert.throws(()=>importRig(JSON.stringify({artist:'X',...p}),[DSL]));
 }
 assert.throws(()=>importRig(JSON.stringify({amps:[{...DSL,name:'Changed'}],presets:[{artist:'X'}]}),[DSL]));
});
test('valid import preserves pedal order, engaged state, and exact units',()=>{
 const p={artist:'Test',chain:[{model:'ts',stage:'input',enabled:false,settings:{Drive:0}},{model:'canyon',stage:'loop',settings:{Delay:320}}]};
 const {presets:[q]}=importRig(JSON.stringify(p),[DSL]);
 assert.equal(q.chain[0].enabled,false);assert.equal(q.chain[1].settings.Delay,320);
});
test('reorder stays inside the selected signal stage',()=>{
 const p=[{id:'1',stage:'input'},{id:'2',stage:'loop'},{id:'3',stage:'input'}];
 assert.equal(move(p,'3',-1),true);assert.deepEqual(p.map(x=>x.id),['3','2','1']);
 assert.equal(move(p,'2',-1),false);
});
test('amp and MXR values match the two reference sheets',()=>{
 const d=initial().presets;
 const rows=[
  ['slash',[6,6,8,5,4,5,2]],['zz',[5,4,7,6,5,3,1]],['evh',[7,5,7,6,5,4,1]],['zakk',[6,5,7,6,6,4,1]],
  ['jimi',[6,5,8,6,5,4,1]],['john',[4,4,6,7,5,3,2]],['lenny',[5,5,7,6,5,4,2]]
 ];
 for(const [id,vals] of rows){
  const p=d.find(x=>x.id===id), active=id==='zakk'?'ultra':'classic';
  assert.deepEqual([active+'Gain','bass','middle','treble','presence','resonance',active+'Reverb'].map(k=>p.settings[k]),vals);
  assert.equal(p.settings[active+'Volume'],undefined);
  assert.equal(p.toneShift,false);
  assert.equal(p.chain.find(x=>x.model==='eq').enabled,false);
 }
 const zz=d.find(p=>p.id==='zz').chain.find(x=>x.model==='eq');
 assert.deepEqual(Object.values(zz.settings),[0,-6,-3,-1,1,2,2,1,0,-2,-4,0]);assert.equal(zz.stage,'loop');
 assert.equal(d.find(p=>p.id==='nile').chain.find(x=>x.model==='eq').settings['4 kHz'],3);
});
test('starter migration preserves edited and cleared knobs and does not restore deleted presets',async()=>{
 const {upgradeStarters}=await import('./core.js');
 const s=initial();
 const slash=s.presets.find(p=>p.id==='slash');
 slash.settings={classicGain:8,bass:5,middle:7,presence:4,resonance:4,classicVolume:3};
 slash.favorite=true;
 slash.chain=slash.chain.filter(x=>x.model!=='eq');
 s.presets=s.presets.filter(p=>p.id!=='nile');
 delete s.starterRevision;
 assert.equal(upgradeStarters(s),true);
 assert.deepEqual(slash.settings,{classicGain:8,bass:6,middle:8,presence:4,resonance:5,classicVolume:3,classicReverb:2});
 assert.equal(slash.favorite,true);
 assert.equal(slash.chain.filter(x=>x.model==='eq').length,1);
 assert.equal(s.presets.some(p=>p.id==='nile'),false);
 slash.settings.bass=2;
 assert.equal(upgradeStarters(s),false);
 assert.equal(slash.settings.bass,2);
});
test('Nile clean starting point fills blanks and retains user edits and bypassed EQ',async()=>{
 const {upgradeStarters}=await import('./core.js');
 const s=initial(), nile=s.presets.find(x=>x.id==='nile');
 assert.deepEqual(nile.settings,{classicGain:3,bass:4,middle:5,treble:7,presence:5,resonance:2,classicReverb:1});
 assert.equal(nile.settings.classicVolume,undefined);
 assert.equal(nile.chain.find(x=>x.model==='eq').enabled,false);
 s.starterRevision=2;
 nile.settings={bass:1,classicVolume:3};
 nile.notes='My rehearsal notes';
 assert.equal(upgradeStarters(s),true);
 assert.deepEqual(nile.settings,{classicGain:3,bass:1,middle:5,treble:7,presence:5,resonance:2,classicReverb:1,classicVolume:3});
 assert.equal(nile.notes,'My rehearsal notes');
 assert.equal(upgradeStarters(s),false);
});
test('Slash M75 preset has the clean DSL40C settings and a single engaged input pedal',()=>{
 const p=initial().presets.find(x=>x.id===slashMxrPresetId);
 assert.equal(p.artist,'Slash');
 assert.equal(p.ampId,DSL.id);
 assert.equal(p.mode,'Clean');
 assert.equal(p.toneShift,false);
 assert.deepEqual(p.settings,{classicGain:3.5,bass:4,middle:6,treble:4,presence:3,resonance:3,classicReverb:1});
 assert.deepEqual(pedals.m75.controls.map(c=>c.label),['Output','Distortion','Bass','Mid','Treble']);
 assert.equal(p.chain.length,1);
 const [m75]=p.chain;
 assert.equal(m75.model,'m75');
 assert.equal(m75.stage,'input');
 assert.equal(m75.enabled,true);
 assert.deepEqual(m75.settings,{Distortion:5.5,Bass:3.5,Mid:6.5,Treble:4});
 assert.match(p.notes,/Distortion 12:30, Bass 10:30, Mid 1:30, Treble 11:00/);
 const {presets:[copy]}=importRig(JSON.stringify(p),[DSL]);
 assert.deepEqual(copy.chain[0].settings,m75.settings);
 assert.match(copy.chain[0].notes,/match the bypassed volume/);
});
test('revision 4 adds one new starter without changing existing rigs or selection',()=>{
 const s=initial();
 s.starterRevision=3;
 const slash=s.presets.find(p=>p.id==='slash');
 slash.settings.classicGain=8;
 slash.favorite=true;
 delete s.presets.find(p=>p.id==='nile').settings.classicGain;
 s.presets=s.presets.filter(p=>![slashMxrPresetId,'zz'].includes(p.id));
 s.presets.push({id:'local',artist:'My local rig'});
 s.selected='local';
 const before=structuredClone(s.presets);
 assert.equal(upgradeStarters(s),true);
 assert.equal(s.starterRevision,4);
 assert.equal(s.selected,'local');
 assert.deepEqual(s.presets.filter(p=>p.id!==slashMxrPresetId),before);
 const added=s.presets.find(p=>p.id===slashMxrPresetId);
 added.chain[0].settings.Output=4;
 assert.equal(upgradeStarters(s),false);
 assert.equal(s.presets.filter(p=>p.id===slashMxrPresetId).length,1);
 assert.equal(added.chain[0].settings.Output,4);
 s.presets=s.presets.filter(p=>p.id!==slashMxrPresetId);
 assert.equal(upgradeStarters(s),false);
 assert.equal(s.presets.some(p=>p.id===slashMxrPresetId),false);
});
