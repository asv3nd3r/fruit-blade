// Each regular loop ends on a whole bar. The two faster themes alternate on long runs.
export const tracks={
 crossing:{bpm:120, bars:28, offset:12},
 storm:{bpm:144, bars:32, offset:8},
 lanterns:{bpm:72, bars:15, offset:0},
 daybreak:{bpm:120,bars:18,offset:0}
}
export const trackModes=['auto','crossing','storm','lanterns','daybreak']
// Scene recordings have their loop edges baked in. A regular track covers a
// missing scene, including on a first visit with no other loop playing.
export const sceneTracks={
 menu:{fallback:'lanterns',fade:.86},
 shrine:{fallback:'lanterns',fade:.76},
 daruma:{fallback:'storm',fade:.27},
 dragon:{fallback:'storm',fade:.27},
 oni:{fallback:'storm',fade:.33},
 shogun:{fallback:'storm',fade:.28},
 hydra:{fallback:'storm',fade:.32},
 emperor:{fallback:'storm',fade:.24},
 moon:{fallback:'storm',fade:.22}
}
export function autoTrack(free,meters,combo){
 return free?'lanterns':meters>=95||combo>=8?'storm':'crossing'
}
// Alternate entrances so long runs also play the second half of Crossing and Storm's intro.
export function trackOffset(name,round=0){
 const track=tracks[name]
 if(!track)return 0
 const alternate=name==='crossing'?round%2===1:round%2===0
 return alternate?track.offset*240/track.bpm:0
}

function fadeOut(voice,now,at,duration){
 const {src,vol,start}=voice
 // A bar-aligned transition may still be queued when a guardian appears.
 // Never let a scheduled source start after the player has left its scene.
 const end=start>=now?now:at+duration
 if(voice.stopAt<=end)return
 if(end>now){
  const g=vol.gain
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(at)
  else{
   const v=g.value
   g.cancelScheduledValues(at)
   g.setValueAtTime(v,at)
  }
  g.linearRampToValueAtTime(0,end)
 }
 voice.stopAt=end
 src.stop(end)
}

export class Score{
 constructor(ctx,bus,load){
  this.ctx=ctx
  this.bus=bus
  this.load=load
  this.pending=null
  this.current=null
  this.sources=new Set()
  this.retry=new Map()
  this.round=0
  this.base=null
  this.playing=false
 }
 start(mode,free,fresh){
  const reset=fresh||this.mode!==mode||this.free!==free
  if(reset){
   this.mode=mode;this.free=free;this.round=0
   this.base=mode==='auto'?autoTrack(free,0,0):mode
   this.resume=null
  }
  // A pause suspends the audio clock. Resume the encounter at the same beat.
  if(reset||!this.playing)this.choose(this.base)
  this.playing=true
 }
 scene(name){
  this.playing=false
  if(!name)this.resume=null
  this.choose(name)
 }
 update(meters,combo,scene=null){
  if(!this.playing||!this.mode)return
  if(this.mode==='auto'&&!this.free){
   if(sceneTracks[scene]){
    this.choose(scene)
    return
   }
   const playing=this.current
   if(playing&&this.desired===playing.name&&this.base===playing.name){
    const age=this.ctx.currentTime-playing.start
    if(playing.name==='crossing'){
     const ready=this.round?age>=31:age>=9&&autoTrack(false,meters,combo)==='storm'
     if(ready||age>=55)this.base='storm'
    }else if(playing.name==='storm'&&age>=39)this.base='crossing'
   }
  }
  this.choose(this.base)
 }
 choose(name){
  if(name!==this.desired){
   this.desired=name
   this.pending=null
   if(!name){
    const now=this.ctx.currentTime
    for(const voice of this.sources)fadeOut(voice,now,now,.16)
    this.current=null
   }
  }
  if(name&&!this.pending&&name!==this.current?.name)this.sync()
 }
 async sync(){
  let name=this.desired
  const now=this.ctx.currentTime
  if(this.retry.get(name)>now){
   // Never replace a working regular loop with silence on a failed download.
   if(tracks[this.current?.name]&&this.playing)return
   name=sceneTracks[name]?.fallback||(name==='crossing'?'storm':'crossing')
   if(name===this.current?.name||this.retry.get(name)>now)return
  }
  const request=this.pending={}
  let buffer
  try{buffer=await this.load('music-'+name)}catch{buffer=null}
  if(this.pending!==request)return
  this.pending=null
  if(!buffer?.duration){
   this.retry.set(name,this.ctx.currentTime+25)
   if(name===this.desired)this.sync()
   return
  }
  this.retry.delete(name)
  this.transition(name,buffer)
 }
 transition(name,buffer){
  const {ctx,current:old}=this
  const now=ctx.currentTime,track=tracks[name]
  const from=sceneTracks[old?.name],to=sceneTracks[name]
  const byBar=this.playing&&old&&old.name!=='daybreak'&&track&&!from&&this.mode==='auto'&&!this.free&&old.name!=='lanterns'
  let start=now+.018
  const fade=to?.fade??from?.fade??(old ? .42 : .65)
  if(byBar){
   const bar=240/tracks[old.name].bpm
   start=old.start+Math.ceil((now+.4-old.start)/bar)*bar
  }
  // Return to the underlying run music after a boss, shrine or moon.
  if(to&&old?.name===this.base&&now>=old.start){
   this.resume={name:old.name,offset:(old.offset+now-old.start)%old.src.loopEnd}
  }
  for(const voice of this.sources){
   if(voice.name===name)fadeOut(voice,now,now,.017)
   else if(byBar&&voice===old)fadeOut(voice,now,start-.4,.76)
   else fadeOut(voice,now,now,fade)
  }
  const src=ctx.createBufferSource(),vol=ctx.createGain()
  src.buffer=buffer
  src.loop=true
  src.loopEnd=track?Math.min(track.bars*240/track.bpm,buffer.duration):buffer.duration
  src.connect(vol).connect(this.bus)
  vol.gain.value=0
  vol.gain.setValueAtTime(0,start)
  vol.gain.linearRampToValueAtTime(1,start+fade)
  const back=name===this.resume?.name&&name===this.base
  const offset=back?this.resume.offset:byBar?trackOffset(name,this.round):0
  if(name===this.base)this.resume=null
  const voice={src,vol,name,start,offset,stopAt:Infinity}
  this.sources.add(voice)
  src.onended=()=>this.sources.delete(voice)
  src.start(start,offset)
  this.current=voice
  if(name==='storm'&&name===this.base&&!back)this.round++
 }
}
