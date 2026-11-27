import test from 'node:test';
import assert from 'node:assert/strict';
import {DSL,presets} from './gear.js';
import {initial,importRig,makeAmp,move} from './core.js';
test('all starter presets survive JSON export/import',()=>{
 const initialState=initial();
 const x=importRig(JSON.stringify(initialState),[DSL]);
 assert.equal(x.presets.length,presets.length);
 assert.deepEqual(x.presets[0].settings,initialState.presets[0].settings);
 assert.equal(x.presets.find(x=>x.artist==='Nile Rodgers').settings.classicGain,undefined);
 assert.equal(x.presets.find(x=>x.artist==='Jimi Hendrix').settings.classicReverb,0);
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
