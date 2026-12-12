import {spirits} from './spirits.js'
import {guardianKinds,guardianAt,interval} from './encounters.js'
import {rituals} from './rituals.js'
import {clips} from './clips.js'
import {Score,autoTrack,trackOffset} from './score.js'
const asset=name=>window._files?.[name+'.mp3']||'assets/'+name+'.mp3'
const rand=(a,b)=>a+Math.random()*(b-a)
const fruits=[['melon-a','melon-b'],['orange-a','orange-c'],['apple-a','apple-b'],['kiwi-a','kiwi-b'],['dragon-b','dragon-c']]
const swishes=['swish-a','swish-d','swish-e','swish-f']
const steps=['step-a','step-b','step-c','step-e','step-f']
const scale=[2,5,7,9,12,14,17,19,21,24]
function gain(ctx,to,v=1){
 const node=ctx.createGain()
 node.gain.value=v;node.connect(to)
 return node
}
const level=value=>Math.pow(value/100,1.35)
const smooth=(ctx,param,v,t=.035)=>param.setTargetAtTime(v,ctx.currentTime,t)

// Sound assets are local to the build. Do not block the first frame on audio.
export class Sound{
 constructor(settings){
  this.settings=settings
  this.buffers=new Map()
  this.previous={}
  this.voices=new Set()
  this.enclosure=0
  this.free=false
  this.screen='menu'
  this.reset()
 }
 get muted(){return this.settings.muted}
 get selected(){
  const mode=this.settings.track
  if(mode!=='auto')return mode
  return !this.atHome&&this.score?.mode==='auto'&&this.score?.base&&this.score.free===this.free?
   this.score.base:autoTrack(this.free,0,0)
 }
 reset(){
  for(const voice of this.voices)voice.stop()
  this.voices.clear()
  this.slow=false;this.lastCut=this.lastRustle=this.lastNote=this.lastFocus=this.lastSwing=-99
  this.landmark=0;this.lastHealth=5;this.nextPulse=0;this.lastHover=-1
  this.announced=0;this.nextTrackAt=0;this.snowy=false
  if(this.ctx){
   this.room(0)
   this.low.frequency.cancelScheduledValues(this.ctx.currentTime)
   this.low.frequency.value=19000
   this.duck.gain.cancelScheduledValues(this.ctx.currentTime)
   this.duck.gain.value=1
  }
 }
 async load(name,ctx=this.ctx){
  if(this.buffers.has(name)){
   const cached=this.buffers.get(name)
   // Preserve recency when restarting a run midway through a lap.
   this.buffers.delete(name);this.buffers.set(name,cached)
   return cached
  }
  // A full lap is over 70 MB of decoded boss music. Keep only this encounter and its successor.
  if(guardianKinds.some(kind=>name==='music-'+kind)){
   const loaded=[...this.buffers.keys()].filter(key=>guardianKinds.includes(key.slice(6)))
   while(loaded.length>=2){
    const key=loaded.find(k=>k!=='music-'+this.score?.current?.name)
    loaded.splice(loaded.indexOf(key),1)
    this.buffers.delete(key)
   }
  }
  const task=fetch(asset(name)).then(r=>{
   if(!r.ok)throw Error('audio unavailable')
   return r.arrayBuffer()
  }).then(b=>ctx.decodeAudioData(b)).catch(()=>{
   this.buffers.delete(name)
   return null
  })
  this.buffers.set(name,task)
  return task
 }
 init(){
  const c=this.ctx=new AudioContext()
  c.onstatechange=()=>this.onState?.()
  const limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-8;limiter.knee.value=7;limiter.ratio.value=9
  limiter.attack.value=.003;limiter.release.value=.18
  limiter.connect(c.destination)
  this.out=gain(c,limiter,0)
  this.fx=gain(c,this.out)
  this.low=c.createBiquadFilter()
  this.low.type='lowpass';this.low.Q.value=-2;this.low.frequency.value=19000
  this.low.connect(this.out)
  this.world=gain(c,this.low)
  // Leave the music bus dry. The two outdoor beds lose treble through
  // concrete while footsteps and cues return from either side of the bore.
  this.outside=c.createBiquadFilter()
  this.outside.type='lowpass';this.outside.frequency.value=19000;this.outside.Q.value=-3
  this.exterior=gain(c,this.outside)
  this.outside.connect(this.world)
  this.reflections=gain(c,this.out,0)
  const send=c.createBiquadFilter()
  send.type='highpass';send.frequency.value=219
  this.fx.connect(send);this.world.connect(send)
  for(const [pan,delay,amount] of [[-.63,.039,.29],[.65,.074,.32]]){
   const echo=c.createDelay(.12),filter=c.createBiquadFilter(),ear=c.createStereoPanner()
   echo.delayTime.value=delay
   filter.type='lowpass';filter.frequency.value=2750;filter.Q.value=-3
   ear.pan.value=pan
   send.connect(echo).connect(filter).connect(ear).connect(this.reflections)
   filter.connect(gain(c,echo,amount))
  }
  this.duck=gain(c,this.low)
  this.underscoring=gain(c,this.duck)
  this.music=gain(c,this.underscoring)
  this.score=new Score(c,this.music,name=>this.load(name))
  this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
  const data=this.noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=rand(-1,1)
 }
 get blocked(){
  return this.screen==='menu'&&!this.muted&&!!this.ctx&&this.ctx.state!=='running'
 }
 wake(){
  if(!this.ctx){
   try{this.init()}catch{this.ctx=null;return false}
  }
  if(!document.hidden&&this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
  return true
 }
 // The menu, shrine, run and results share a single clock and two ambience beds.
 // Only a real pause or a hidden tab freezes them.
 enter(screen){
  const was=this.screen
  this.screen=screen
  if(screen==='pause'){this.ctx?.suspend().catch(()=>{});return false}
  if(!this.wake())return false
  const c=this.ctx
  this.atHome=screen==='menu'
  const game=screen==='play'
  this.mix()
  if(!this.spiritBank)this.load('spirits').then(b=>{this.spiritBank=b})
  if(!this.ritualBank)this.load('rituals').then(b=>{this.ritualBank=b})
  if(!this.bank)this.load('foley').then(b=>{this.bank=b})
  this.bed('rain',.60)
  this.bed('cedars',.73)
  if(was!=='pause'||!game){
   this.slow=false
   smooth(c,this.low.frequency,19000,.10)
   if(this.underLevel!==1){this.underLevel=1;smooth(c,this.underscoring.gain,1,.14)}
  }
  if(!game){
   this.score.scene(screen==='fail'?null:screen==='dawn'?'daybreak':screen)
   if(screen==='dawn')this.play('gate',.44)
   if(screen==='shrine')this.play('gift',.5)
   if(screen==='menu'){
    this.reset()
    this.nextThunder=c.currentTime+7.5
    if(this.rainLevel)smooth(c,this.rainLevel,.60,.65)
   }
  }
  this.onState?.()
  return true
 }
 start(free,fresh){
  this.stopPreview()
  if(!this.enter('play'))return
  if(fresh)this.reset()
  this.free=free
  if(fresh&&this.rainLevel)smooth(this.ctx,this.rainLevel,.60,.25)
  this.score.start(this.settings.track,free,fresh)
  if(fresh)this.play('accept',.45)
 }
 visibility(){
  if(!this.ctx)return
  if(document.hidden||this.screen==='pause')this.ctx.suspend().catch(()=>{})
  else this.wake()
 }
 lobby(){
  if(this.screen!=='menu'||this.ctx?.state!=='running'||this.muted)return
  const t=this.ctx.currentTime
  if(t>this.nextThunder){
   this.nextThunder=t+rand(23,41)
   this.play(this.pick('sky',['thunder-a','thunder-b']),.24,rand(-.4,.4),.87,0,this.world)
  }
 }
 ui(hover){
  if(!this.ctx||this.ctx.state!=='running'||this.muted||this.preview)return
  if(hover){
   if(this.ctx.currentTime-this.lastHover<.095)return
   this.lastHover=this.ctx.currentTime
  }
  this.play(hover?'brush':'accept',hover?.16:.29,0,rand(.96,1.04))
 }
 bed(name,volume){
  if(this[name])return
  this[name]=true
  this.load(name).then(b=>{
   if(!b){this[name]=false;return}
   const c=this.ctx,src=c.createBufferSource(),v=gain(c,this.exterior,0)
   src.buffer=b;src.loop=true;src.connect(v);src.start()
   if(name==='rain')this.rainLevel=v.gain
   smooth(c,v.gain,volume,.25)
  })
 }
 mix(){
  const s=this.settings
  if(this.ctx){
   const c=this.ctx
   smooth(c,this.out.gain,s.muted?0:.89)
   const theme=this.screen==='menu'?.84:this.screen==='shrine'?.82:1.11
   smooth(c,this.music.gain,this.preview?0:level(s.music)*theme,.12)
   smooth(c,this.fx.gain,level(s.effects)*1.47)
   const bed=this.screen==='shrine'?.35:this.screen==='menu'?.58:this.screen==='fail'?.87:1
   smooth(c,this.world.gain,level(s.ambience)*bed,.14)
  }
  if(this.preview)smooth(this.preview.ctx,this.preview.vol.gain,s.muted?0:level(s.music)*.98)
 }
 mute(){
  if(!this.blocked)this.settings.muted=!this.muted
  if(!this.muted&&this.screen!=='pause')this.wake()
  this.mix()
  this.onState?.()
 }
 // Audition through a separate context so opening the mixer cannot resume a paused run.
 async audition(name){
  this.stopPreview()
  let state
  try{
   const ctx=new AudioContext()
   state=this.preview={ctx,vol:gain(ctx,ctx.destination,0)}
   const [b]=await Promise.all([this.load('music-'+name,ctx),ctx.resume()])
   if(state!==this.preview)return false
   if(!b){this.stopPreview();return false}
   this.mix()
   const src=ctx.createBufferSource()
   src.buffer=b;src.loop=true;src.connect(state.vol)
   src.start(0,this.settings.track==='auto'?trackOffset(name):0)
   return true
  }catch{
   if(this.preview===state)this.stopPreview()
   return false
  }
 }
 stopPreview(){
  if(!this.preview)return
  const {ctx,vol}=this.preview
  this.preview=null
  this.mix()
  smooth(ctx,vol.gain,0,.01)
  setTimeout(()=>ctx.close().catch(()=>{}),60)
 }
 pick(key,options){
  let i=Math.floor(Math.random()*options.length)
  if(this.previous[key]===i)i=(i+1)%options.length
  this.previous[key]=i
  return options[i]
 }
 // Short cues share one decoded bank. A negative/positive pan follows the player.
 play(name,amp,pan=0,rate=1,delay=0,bus=this.fx,sweep=0){
  const c=this.ctx
  const bank=spirits[name]?this.spiritBank:rituals[name]?this.ritualBank:this.bank
  if(!c||!bank)return false
  if(this.muted)return true
  const [offset,length]=spirits[name]||rituals[name]||clips[name],t=c.currentTime+delay
  const src=c.createBufferSource(),st=c.createStereoPanner()
  src.buffer=bank;src.playbackRate.value=rate
  st.pan.value=pan
  if(sweep){
   st.pan.setValueAtTime(pan,t)
   st.pan.linearRampToValueAtTime(-pan,t+sweep)
  }
  src.connect(st).connect(gain(c,bus,amp))
  this.voices.add(src)
  src.onended=()=>this.voices.delete(src)
  src.start(t,offset)
  src.stop(t+length/rate)
  return true
 }
 dip(depth,release){
  const c=this.ctx,t=c.currentTime,g=this.duck.gain
  const v=g.value
  g.cancelScheduledValues(t)
  g.setValueAtTime(v,t);g.linearRampToValueAtTime(Math.min(v,depth),t+.02)
  g.setTargetAtTime(1,t+.055,release)
 }
 // Each guardian uses distinct samples and pitches. Sync these to simulation
 // signals rather than wall-clock delays so they follow focus and pause.
 event(name,index=0){
  const play=(...args)=>this.play(...args)
  const note=i=>2**([0,4,7,12][i%4]/12)
  switch(name){
   case 'daruma':play('bound',.8,0,.83);play('shrine',.24,0,.75,.08);break
   case 'pitaya':play('flight',.68,-.72,1,0,this.fx,1.4);play('shrine',.24,0,1.42);break
   case 'oni':play('growl',.72,0,.85);play('frost',.6,0,.71,.28);break
   case 'shogun':play('crown',.58);play('gong',.45,0,1.27,.2);break
   case 'hydra':play('serpent',.76,-.58,.79,0,this.fx,1.3);play('growl',.41,.5,1.25,.23);break
   case 'emperor':play('eclipse',.87);play('gong',.51,0,.65);break
   case 'fury':play('fury',.61,0,index===2?.9:1.17);break
   case 'charge':play('growl',.59,-index*.46,1.29);break
   case 'dodge':play('dash',.46,index*.6,1.2);break
   case 'fly':play('flight',.52,-index*.73,1.13,0,this.fx,1.24);break
   case 'ice':play('frost',.74,-index*.58);break
   case 'crown':play('crown',.48,0,1.27);break
   case 'heads':play('serpent',.69,-index*.67,1.43);break
   case 'seeds':play('leaves-a',.47,0,1.27);play('dash',.42,0,.78,.05);break
   case 'train':play('steam',.78,index%2?-.76:.76,1,0,this.world,2.77);break
   case 'rockfall':play('stonefall',.74,-.51,.96,0,this.world);break
   case 'temple':play('gate',.48,0,.8,0,this.world);break
   case 'tunnel':play('eclipse',.43,0,.64,0,this.world);break
   case 'matsuri':for(let i=0;i<4;i++)play('koto',.24,.34,note(i),.23*i,this.world);break
   case 'bound':play('spring',.39,0,.51);break
   case 'splash':play('wave',.73);play('land',.29,0,.74);break
   case 'signal':play('koto',.48,(index-1)*.38,note(index));if(this.ctx)this.dip(.63,.15);break
   case 'ring':play('bell',.39,0,note(index));break
   case 'clear':play('swish-e',.22,0,.78);break
   case 'victory':
    play('gong',.84)
    for(let i=0;i<4;i++)play('koto',.21,0,note(i),i*.13)
    play('melon-b',.48,0,.78);break
   case 'crack':play('apple-b',.61,0,.71);play('juice',.37,0,.85);break
   case 'impact':play('thud',.55,0,.62);play('thunder-b',.38,0,1.62);break
   case 'moon':play('blood',.7);play('bell',.23,0,.44);break
   case 'fan':play('swish-a',.42,-.51,1.16,0,this.fx,.16);break
   case 'wind':play('swish-b',.28,.52,.91,0,this.fx,.32);break
   case 'hammer':play('swish-d',.45,0,.67);break
   case 'lost':play('sleep',.58,0,1,.14);break
   case 'awake':play('awake',.53);break
   case 'equip':{
    const full=this.screen==='shrine'
    play(['','silver','breeze','rumble'][index],full?.57:.28,0,full?1:1.25)
    play('koto',full?.26:.14,0,note(index-1),.035)
    break
   }
   case 'curse':play('focus',.31,0,.82);play('koto',.26,0,.59);break
   case 'fox':play('bell',.25,0,1.57);break
   case 'shrine':play('shrine',.23,0,1.27);break
   case 'yuzu':play('bell',.28,0,1.7);play('koto',.26,0,2,.12);break
   case 'jump':play('hop',.34,0,.72);break
   case 'duck':play('leaves-a',.32,0,.75);break
   case 'rocks':play('step-b',.27,0,.6);break
   case 'water':play('land',.32,0,.57);break
  }
 }
 room(value){
  if(value===this.enclosure)return
  this.enclosure=value
  const c=this.ctx
  smooth(c,this.outside.frequency,19000*Math.pow(.043,value),.095)
  smooth(c,this.exterior.gain,1-.64*value,.13)
  smooth(c,this.reflections.gain,value*.27,.107)
 }
 update(player,stats){
  if(!this.ctx)return
  const c=this.ctx,t=c.currentTime
  this.room(player.world?.reverb||0)
  if(stats.dead){
   if(this.lastHealth>0){
    this.lastHealth=0
    this.score.scene(null)
    smooth(c,this.low.frequency,19000,.12)
    if(!this.play('fall',.73,0,.94,.22)){
     for(const [i,f] of [440,349.23,293.66].entries())this.resonance(f,f,.10,1.24,.22+i*.3)
    }
   }
   return
  }
  if(stats.shield>this.lastHealth)this.play('heal',.48,0,1,stats.boss ? .55 : 0)
  if(stats.shield!==this.lastHealth){
   this.lastHealth=stats.shield
   this.nextPulse=t+.32
  }
  if(!stats.free&&stats.shield<=2&&t>=this.nextPulse){
   const critical=stats.shield===1
   this.nextPulse=t+(critical?.59:.91)
   if(!this.play('pulse',critical?.48:.33,0,critical?1.1:.98)){
    this.resonance(110,63,.093,.16)
    this.resonance(104,60,.071,.13,.18)
   }
  }
  // A glimpse in the sky borrows the guardian's theme, then the road
  // track resumes on the same beat. Hold the sting for at most four seconds.
  const markIndex=stats.defeated+1,gap=interval*markIndex-player.distance
  const preview=!stats.free&&!stats.boss&&gap<88&&gap>61
  if(preview&&markIndex!==this.announced){
   this.announced=markIndex
   this.teaseUntil=t+4
   this.play(['bound','flight','frost','crown','serpent','eclipse'][(markIndex-1)%6],.31,.4,.72,0,this.world)
  }
  const glimpse=preview&&t<this.teaseUntil
  const scene=stats.boss?.kind||(glimpse?guardianAt(markIndex):stats.moon>0?'moon':null)
  this.score.update(player.distance,stats.combo,scene)
  if(!stats.free&&this.settings.music&&!this.muted&&t>=this.nextTrackAt){
   this.nextTrackAt=t+2
   if(!stats.boss&&gap<115&&this.settings.track==='auto'){
    this.load('music-'+guardianAt(markIndex))
   }
   if(stats.boss?.index===6)this.load('music-daybreak')
   if(stats.boss&&markIndex<=2)this.load('music-shrine')
   if(markIndex===2&&stats.boss&&this.settings.track==='auto')this.load('music-moon')
  }
  const gain=stats.boss ? (stats.boss.hp ? .77 : .24) : stats.cursed||glimpse ? .68 : 1
  if(gain!==this.underLevel){this.underLevel=gain;smooth(c,this.underscoring.gain,gain,.17)}
  const snowy=stats.season===3
  if(this.rainLevel&&this.snowy!==snowy){
   this.snowy=snowy
   smooth(c,this.rainLevel,snowy?.085:.60,1.27)
  }
  const slow=player.aim>.5
  if(slow!==this.slow){
   this.slow=slow
   smooth(c,this.low.frequency,slow?1400:19000,slow ? .08 : .17)
   if(slow&&t-this.lastFocus>1.5){
    this.play('focus',.33,0,1.28)
    this.lastFocus=t
   }
  }
  // An overlook with a pagoda and a row of torii recur in each group of road segments.
  const mark=Math.floor((player.distance+95)/144)
  if(mark>this.landmark&&!stats.boss){
   this.landmark=mark
   this.play('shrine',.23,.54,.697,0,this.world)
   this.play('bell',.079,-.31,.66,2.4,this.world)
  }
 }
 step(a,pan){
  const name=a>1.4?'land':this.pick('step',steps)
  const volume=name==='land' ? .28 : name==='step-c' ? .075 : name==='step-e' ? .125 : .18
  if(!this.play(name,a*volume,pan,rand(.91,1.09))){
   this.hiss(.16,a*.28,370,pan)
  }
 }
 thunder(){
  if(!this.play(this.pick('sky',['thunder-a','thunder-b']),.85,rand(-.35,.35),rand(.91,1.05),0,this.world)){
   this.hiss(3.38,1.3,115,-.2,this.world)
  }
 }
 rustle(side,bend){
  if(!this.ctx)return
  const t=this.ctx.currentTime
  if(t-this.lastRustle<.085)return
  const power=t-this.lastRustle<.23 ? .55 : 1
  this.lastRustle=t
  const pan=(bend ? .42 : .72)*side
  const sound=bend?'spring':this.pick('bush',['leaves-a','leaves-b'])
  if(!this.play(sound,.23*power,pan,rand(.84,1.16)))this.hiss(.27,.076,3100,pan)
  if(bend||Math.random()<.32)this.play('hop',.10*power,pan*.64,rand(.68,1.04),.072)
 }
 slash(side){
  if(!this.ctx)return
  const t=this.ctx.currentTime
  const strength=t-this.lastSwing<.59 ? rand(.55,.74) : 1
  this.lastSwing=t
  const rate=rand(.9,1.08)*(this.slow ? .8 : 1)
  if(!this.play(this.pick('air',swishes),.36*strength,side*.47,rate,0,this.fx,.24)){
   this.hiss(.24,.24,1150,side*.38)
  }
  this.play('swish-b',rand(.09,.19)*strength,-side*.2,rand(.76,1.04),.038)
 }
 // Synthesized partials sit above the koto, with a falling sub note on release.
 resonance(from,to,level,decay,delay=0){
  const c=this.ctx,t=c.currentTime+delay
  const src=c.createOscillator(),env=gain(c,this.fx,0)
  src.frequency.setValueAtTime(from,t)
  src.frequency.exponentialRampToValueAtTime(to,t+Math.min(.19,decay))
  env.gain.setValueAtTime(0,t)
  env.gain.linearRampToValueAtTime(level,t+.006)
  env.gain.exponentialRampToValueAtTime(.0001,t+decay)
  src.connect(env);src.start(t);src.stop(t+decay+.01)
  this.voices.add(src)
  src.onended=()=>this.voices.delete(src)
 }
 readyBell(){
  if(!this.ctx||this.muted)return
  this.play('bell',.28,0,.91,.065)
  for(const [note,delay] of [[880,.06],[1174.66,.18]]){
   this.resonance(note,note,.074,1.13,delay)
   this.resonance(note*2.72,note*2.713,.024,.47,delay)
  }
 }
 burstStart(){
  if(!this.ctx)return
  const g=this.duck.gain,t=this.ctx.currentTime
  g.cancelScheduledValues(t)
  g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(.07,t+.051)
  if(this.muted)return
  this.play('bell',.35,0,.62)
  this.resonance(587.33,586,.09,.91)
  this.resonance(1218,1214,.034,.61)
  this.play('swish-f',.29,-.84,1.36,.05,this.fx,.15)
  this.play('swish-e',.32,.82,1.45,.17,this.fx,.135)
  this.play('swish-d',.43,-.58,1.54,.256,this.fx,.18)
 }
 burstHit(){
  if(!this.ctx)return
  const g=this.duck.gain,t=this.ctx.currentTime
  g.cancelScheduledValues(t)
  g.setValueAtTime(.07,t);g.linearRampToValueAtTime(1,t+.096)
  if(this.muted)return
  this.resonance(152,48,.52,.83)
  this.resonance(252,84,.12,.32)
  this.play('thud',.51,0,.74)
  this.play('melon-b',.51,-.42,.92)
  this.play('juice',.56,.37,1.12,.029)
  this.play('koto',.28,0,2**(2/12),.045)
  this.play('koto',.2,.32,2**(9/12),.121)
 }
 slice(id,combo,perfect,side){
  if(!this.ctx)return
  const t=this.ctx.currentTime
  const strength=t-this.lastCut<.083 ? .56 : 1
  this.lastCut=t
  const p=side*rand(.08,.29)
  const rate=rand(.92,1.085)*(this.slow ? .84 : 1)
  const kind=this.pick('fruit'+id,fruits[id])
  if(!this.play(kind,.68*strength,p,rate))this.hiss(.18,.45,1520,p)
  this.play('juice',(id===0 ? .43 : .24)*strength,-p*.68,rand(.97,1.47),.012)
  if(t-this.lastNote>.143){
   this.lastNote=t
   // The sampled koto is C4. Keep the combo notes within the score's D minor pentatonic scale.
   const note=scale[combo<=10?combo-1:4+(combo-11)%6]
   const pitch=2**(note/12)
   if(!this.play('koto',perfect ? .265 : .137,0,pitch,.024))this.tone(261.63*pitch,.05)
   if(perfect||combo%10===0)this.play('bell',.095,0,.54,.053)
   this.dip(perfect ? .68 : .83,.12)
  }
 }
 hurt(){
  if(!this.ctx)return
  const hit=this.pick('hurt',['hurt1','hurt2','hurt3','hurt4'])
  if(!this.play(hit,.87,0,rand(.94,1.06)))this.play('thud',.8,0,.77)
  this.resonance(149,54,.29,.24)
  this.resonance(302,144,.094,.11,.012)
  this.dip(.26,.25)
 }
 tick(){this.tone(327,.07)}
 // Immediate feedback while the sample bank is downloading or unavailable.
 tone(f,amp){
  const c=this.ctx;if(!c)return
  const t=c.currentTime,src=c.createOscillator(),g=gain(c,this.fx,amp)
  src.frequency.value=f;src.frequency.exponentialRampToValueAtTime(.66*f,t+.15)
  g.gain.exponentialRampToValueAtTime(.0001,t+.22)
  src.connect(g);src.start();src.stop(t+.23)
 }
 hiss(duration,amp,hz,pan,bus=this.fx){
  const c=this.ctx;if(!c)return
  const t=c.currentTime,src=c.createBufferSource(),filter=c.createBiquadFilter(),st=c.createStereoPanner()
  filter.type='bandpass';filter.frequency.value=hz;st.pan.value=pan
  const g=gain(c,bus,0)
  g.gain.linearRampToValueAtTime(amp,t+.02)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  src.buffer=this.noise;src.loop=true;src.connect(filter).connect(st).connect(g)
  src.start(t);src.stop(t+duration)
 }
}
