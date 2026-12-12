// Each loop ends on a whole bar. The two faster themes alternate on long runs.
export const tracks={
 crossing:{bpm:120, bars:28, offset:12},
 storm:{bpm:144, bars:32, offset:8},
 lanterns:{bpm:72, bars:15, offset:0}
}
export const trackModes=['auto','crossing','storm','lanterns']
export function autoTrack(free,meters,combo){
 return free?'lanterns':meters>=95||combo>=8?'storm':'crossing'
}
// Alternate entrances so long runs also play the second half of Crossing and Storm's intro.
export function trackOffset(name,round=0){
 const track=tracks[name]
 const alternate=name==='crossing'?round%2===1:round%2===0
 return alternate?track.offset*240/track.bpm:0
}
const ramp=(param,level,at,duration)=>{
 param.cancelScheduledValues(at)
 param.setValueAtTime(param.value,at)
 param.linearRampToValueAtTime(level,at+duration)
}

export class Score{
 constructor(ctx,bus,load){
  this.ctx=ctx
  this.bus=bus
  this.load=load
  this.pending=null
  this.current=null
  this.sources=new Set()
  this.round=0
  this.retryAt=0
 }
 start(mode,free,fresh){
  if(fresh){
   for(const src of this.sources)src.stop()
   this.sources.clear()
   this.current=null
  }
  if(fresh||this.mode!==mode||this.free!==free){
   this.mode=mode;this.free=free;this.round=0
   this.desired=mode==='auto'?autoTrack(free,0,0):mode
   this.retryAt=0
   this.pending=null
  }
  this.sync()
 }
 update(meters,combo){
  const now=this.ctx.currentTime,playing=this.current
  if(playing&&this.mode==='auto'&&!this.free&&!this.pending&&this.desired===playing.name){
   const age=now-playing.start
   if(playing.name==='crossing'){
    const ready=this.round?age>=31:age>=9&&autoTrack(false,meters,combo)==='storm'
    if(ready||age>=55)this.desired='storm'
   }else if(playing.name==='storm'&&age>=39)this.desired='crossing'
  }
  this.sync()
 }
 sync(){
  const {ctx,desired:name,current:old}=this
  if(!name||this.pending||name===old?.name||ctx.currentTime<this.retryAt)return
  const request=this.pending={}
  this.load('music-'+name).then(buffer=>{
   if(this.pending!==request)return
   this.pending=null
   if(!buffer){
    // Keep the previous loop alive when the next download is slow or unavailable.
    this.retryAt=ctx.currentTime+25
    return
   }
   const now=ctx.currentTime
   let start=now+.018
   // Let the outgoing bar resolve. Short fades keep the different tempos apart.
   if(old){
    const bar=240/tracks[old.name].bpm
    if(this.mode==='auto'&&!this.free&&old.name!=='lanterns'){
     start=old.start+Math.ceil((now+.4-old.start)/bar)*bar
    }else start=now+.45
    const fadeStart=Math.max(now,start-.4)
    ramp(old.vol.gain,.0001,fadeStart,start-fadeStart+.36)
    old.src.stop(start+.4)
   }
   const src=ctx.createBufferSource(),vol=ctx.createGain()
   const track=tracks[name],duration=track.bars*240/track.bpm
   src.buffer=buffer
   src.loop=true
   src.loopEnd=Math.min(duration,buffer.duration)
   vol.gain.value=0
   src.connect(vol).connect(this.bus)
   ramp(vol.gain,1,start,old ? .42 : .65)
   const offset=old&&this.mode==='auto'?trackOffset(name,this.round):0
   this.sources.add(src)
   src.onended=()=>this.sources.delete(src)
   src.start(start,offset)
   this.current={src,vol,name,start}
   if(name==='storm')this.round++
  })
 }
}
