const spec = (label,min=0,max=10,step=.5) => ({label,min,max,step});
export const DSL={id:'dsl40c',name:'Marshall DSL40C',modes:['Clean','Crunch','Lead 1','Lead 2'],controls:[
['classicGain','Gain','Classic Gain'],['classicVolume','Volume','Classic Gain'],['ultraGain','Gain','Ultra Gain'],['ultraVolume','Volume','Ultra Gain'],['treble','Treble','Equalisation'],['middle','Middle','Equalisation'],['bass','Bass','Equalisation'],['presence','Presence','Equalisation'],['resonance','Resonance','Equalisation'],['classicReverb','Classic','Reverb'],['ultraReverb','Ultra','Reverb']
].map(([id,label,group])=>({id,group,...spec(label)}))};
const mk=(name,brand,type,color,face,fields)=>({name,brand,type,color,face,controls:fields.map(f=>typeof f==='string'?spec(f):f)});
export const pedals={
 m75:mk('Super Badass Distortion','MXR','Distortion','#cbd0d4','m75',['Output','Distortion','Bass','Mid','Treble']),
 ts:mk('Tube Screamer','Ibanez style','Overdrive','#488d52','ibanez',['Drive','Tone','Level']),
 klon:mk('Klon','Centaur style','Overdrive','#c2a36c','klon',['Gain','Treble','Output']),
 kot:mk('King of Tone','Analog Man','Dual overdrive','#795290','dual',['R Volume','R Drive','R Tone','Y Volume','Y Drive','Y Tone']),
 phase:mk('Phase 95','MXR','Phaser','#e78a4a','mini',['Speed',{label:'Circuit',options:['45','90']},{label:'Voicing',options:['Block','Script']}]),
 good:mk('Good Vibes','Electro-Harmonix','Uni-vibe','#181c20','vibe',['Volume','Intensity','Speed',{label:'Mode',options:['Chorus','Vibrato']},{label:'Expression',options:['Speed','Intensity']}]),
 boss:mk('CE-2 Chorus','BOSS','Chorus','#59acd0','boss',['Rate','Depth']),
 canyon:mk('Canyon','Electro-Harmonix','Delay & looper','#f2d29a','canyon',['FX Level',spec('Delay',5,3000,1),'Feedback',{label:'Mode',options:['Echo','Mod','Multi','Reverse','DMM','Tape','Verb','Oct','Shim','S/H','Loop']}]),
 joyo:mk('American Sound','JOYO','Amp preamp','#df9b46','joyo',['Low','Mid','High','Level','Voice','Drive']),
 eq:mk('Ten Band EQ','MXR','Graphic EQ','#b7c2c8','eq',['Gain','31.25 Hz','62.5 Hz','125 Hz','250 Hz','500 Hz','1 kHz','2 kHz','4 kHz','8 kHz','16 kHz','Volume'].map(l=>spec(l,-12,12,1))),
 gp:mk('GP-5','Valeton','Modeler','#596d61','modeler',[{label:'Preset'}]),
 wah:mk('Wah','Treadle style','Wah','#2b2d31','wah',[]),
 aby:mk('AB/Y','Switch box','Routing','#545963','dual',[{label:'Route',options:['A','B','Y']}])
};
const pedal=(model,settings={},stage='input',notes='')=>({model,settings,stage,enabled:true,notes});
export const verifiedAmpValues={
 // Updated DSL40C print sheet: gain, bass, middle, treble, presence, resonance, reverb.
 slash:[6,6,8,5,4,5,2], zz:[5,4,7,6,5,3,1], evh:[7,5,7,6,5,4,1],
 zakk:[6,5,7,6,6,4,1], jimi:[6,5,8,6,5,4,1], john:[4,4,6,7,5,3,2], lenny:[5,5,7,6,5,4,2]
};
const eqValues={
 // MXR 10-Band EQ print sheet: low to high bands, in dB.
 slash:[-6,-4,-2,0,1,3,3,1,-2,-4], zz:[-6,-3,-1,1,2,2,1,0,-2,-4],
 evh:[-6,-3,0,1,2,3,2,1,-2,-4], zakk:[-8,-5,-2,-1,0,2,4,2,-2,-5],
 jimi:[-4,-2,0,1,2,1,0,-1,-2,-4], john:[-4,-2,-1,0,0,1,2,2,0,-2],
 lenny:[-5,-2,0,2,3,2,0,-1,-3,-5], nile:[-6,-4,-2,-1,0,1,3,3,1,-2]
};
export function ampValues(mode,[gain,bass,middle,treble,presence,resonance,reverb]){
 const ultra=mode.startsWith('Lead');
 return Object.fromEntries([[ultra?'ultraGain':'classicGain',gain],['bass',bass],['middle',middle],['treble',treble],['presence',presence],['resonance',resonance],[ultra?'ultraReverb':'classicReverb',reverb]].filter(([,v])=>v!=null));
}
const seed=(id,artist,song,mode,values,chain=[],notes='')=>{
 const verified=verifiedAmpValues[id], eq=eqValues[id];
 const board=chain.map((p,i)=>({...p,id:id+'-p'+i}));
 if(eq){
  const entry={...pedal('eq',Object.fromEntries(pedals.eq.controls.map(({label},i)=>[label,[0,...eq,0][i]])),'loop','Optional: exact dB values from the MXR 10-Band EQ cheat sheet. Engage when you want the extra EQ.'),id:id+'-eq',enabled:false};
  const i=board.findIndex(x=>x.stage==='loop');
  board.splice(i<0?board.length:i,0,entry);
 }
 return {id,artist,song,ampId:DSL.id,mode,toneShift:false,settings:ampValues(mode,verified??values),chain:board,notes,source:verified?'DSL40C cheat sheet · artist-inspired starting point':id==='nile'?'Nile Rodgers-inspired DSL40C starting point · not original rig settings':'Earlier DSL40C recommendations · starting point'};
};
export const slashMxrPresetId='slash-mxr-m75';
export const presets=[
seed('slash','Slash','Appetite-era crunch','Crunch',[5,5,7,5,4,4],[pedal('ts',{Drive:1,Tone:5,Level:9},'input','Lead boost. Previous solo variant used amp Gain around 6.')],'Bridge humbucker. Use the channel volume to taste.'),
{
 ...seed(slashMxrPresetId,'Slash','Super Badass Distortion (M75)','Clean',[3.5,4,6,4,3,3,1],[
  pedal('m75',{Distortion:5.5,Bass:3.5,Mid:6.5,Treble:4},'input','Clock positions: Distortion 12:30, Bass 10:30, Mid 1:30, Treble 11:00. The 0–10 values are approximate. Start with Output low and match the bypassed volume.')
 ],'Bridge humbucker. Run the M75 into the amp’s front input on Classic Gain / Clean, with Tone Shift off. Set Classic Volume to taste.\n\nMXR: Distortion 12:30, Bass 10:30, Mid 1:30, Treble 11:00. Start with Output low and match the bypassed volume. Leave the Klon and Tube Screamer off while dialing it in. If it sounds fizzy at bedroom volume, turn down the M75 Treble first.'),
 guitar:'Bridge humbucker',
 tags:'Hard rock, Slash-style, MXR M75',
 source:'Earlier tone recommendation · Slash-inspired starting point, not an original rig'
},
seed('zz','ZZ Top','La Grange','Crunch',[5],[pedal('klon',{Gain:2,Treble:6,Output:7},'input','Gain 2–3 was suggested.')],'Main riff. Use the channel volume to taste.'),
seed('evh','Eddie Van Halen','Early Van Halen','Crunch',[7,5,7,6,5,4],[pedal('phase',{Circuit:'90',Voicing:'Script'},'input','Speed at 9 o’clock.')]),
seed('zakk','Zakk Wylde','No More Tears','Lead 1',[6,5,7,6,6,4],[pedal('ts',{Drive:0,Tone:6,Level:9})],'Bridge humbucker. Optional solo delay: about 320 ms, 2–3 repeats, 15% mix.'),
seed('jimi','Jimi Hendrix','Voodoo Child · Strat','Crunch',[6,5,8,6,5,4,0],[pedal('wah',{},'input','First in chain; broad sweeps for the opening.'),pedal('klon',{Gain:2,Treble:5,Output:8},'input','Main riff and leads.')],'Cheat sheet uses Gain 6 and Reverb 1. Good Vibes optional for a live-style solo.'),
seed('john','John Frusciante','Chili Peppers cleans','Clean',[4,4,6,7,5,3,2],[pedal('boss',{},'loop','Optional clean chorus; Rate and Depth weren’t specified.')]),
seed('lenny','Lenny Kravitz','Funk-rock crunch','Crunch',[5,5,7,6,5,4,2]),
seed('nile','Nile Rodgers','Chic clean','Clean',[3,4,5,7,5,2,1],[],'Strat position 4 (neck + middle) or 2 (bridge + middle). Start with effects bypassed and set Classic Volume to taste. If hard strumming breaks up, lower Classic Gain.'),
seed('page','Jimmy Page','Classic Zeppelin','Crunch',[5,4,7,7,6,3],[pedal('kot',{'R Drive':4,'R Tone':6,'R Volume':6},'input','Earlier single-side starting point; use whichever side you set to overdrive.')]),
seed('angus','Angus Young','Back in Black','Crunch',[4,5,7,7,6,3]),
seed('randy','Randy Rhoads','Crazy Train','Lead 1',[5,4,8,7,6,3],[pedal('ts',{Drive:1,Tone:6,Level:7})]),
seed('eric','Eric Clapton','Bluesbreakers / Beano','Crunch',[5,5,8,4,3,4]),
seed('gary','Gary Moore','Still Got the Blues','Crunch',[6,5,8,5,4,4],[pedal('klon',{Gain:2,Treble:5,Output:8}),pedal('canyon',{Delay:350},'loop','Subtle mix.')]),
seed('tony','Tony Iommi','Black Sabbath','Crunch',[7,6,7,5,4,5]),
seed('paul','Paul Kossoff','All Right Now','Crunch',[4,5,8,6,5,3])
];
