import assert from 'node:assert/strict'
import {Score,sceneTracks,trackOffset,trackModes} from './score.js'

const recording={duration:23.75}
const flush=async()=>{await Promise.resolve();await Promise.resolve()}
const themes=['menu','shrine','daruma','dragon','oni','shogun','hydra','emperor','moon']
assert.deepEqual(Object.keys(sceneTracks),themes)
for(const name of themes){
 assert.equal(trackModes.includes(name),false)
 assert.equal(trackOffset(name),0)
}

// A monotonic Web Audio clock and a loader that can finish out of order.
function setup(load=async()=>recording){
 const requests=[],sources=new Set()
 const ctx={
  currentTime:0,
  createGain(){
   return {connect(){},gain:{
    setValueAtTime(){},cancelAndHoldAtTime(){},
    linearRampToValueAtTime(value,at){this.target=value;this.at=at}
   }}
  },
  createBufferSource(){
   const src={
    stopTime:Infinity,
    connect(node){return node},
    start(at,offset){this.at=at;this.offset=offset;sources.add(this)},
    stop(at){this.stopTime=at}
   }
   return src
  }
 }
 function advance(dt){
  ctx.currentTime+=dt
  for(const src of sources)if(src.stopTime<=ctx.currentTime){
   sources.delete(src);src.onended()
  }
 }
 const score=new Score(ctx,{},name=>{requests.push(name);return load(name)})
 return {score,requests,advance,ctx,sources}
}

{
 const {score,advance,sources,ctx}=setup()
 score.scene('menu');await flush()
 const home=score.current
 assert.equal(home.name,'menu')
 assert.equal(home.src.loopEnd,recording.duration)
 advance(2)
 score.start('auto',false,true);await flush()
 const run=score.current
 assert.equal(run.name,'crossing')
 assert.ok(home.src.stopTime>run.start)
 advance(5)
 const offset=ctx.currentTime-run.start
 score.update(217,2,'daruma');await flush()
 const daruma=score.current
 assert.equal(daruma.name,'daruma')
 assert.equal(score.base,'crossing')
 assert.ok(daruma.start<ctx.currentTime+.04)
 assert.ok(run.src.stopTime<ctx.currentTime+.4)
 advance(.6)
 assert.equal(sources.size,1)
 score.start('auto',false,false)
 assert.equal(score.current,daruma)
 score.scene('shrine');await flush()
 assert.equal(score.current.name,'shrine')
 advance(5)
 score.start('auto',false,false);await flush()
 assert.equal(score.current.name,'crossing')
 assert.equal(score.current.offset,offset)
 advance(12)
 score.update(320,0);await flush()
 assert.equal(score.current.name,'storm')
 advance(3)
 for(const name of ['dragon','oni','shogun','hydra','emperor','moon']){
  score.update(455,0,name);await flush()
  assert.equal(score.current.name,name)
  assert.equal(score.current.src.loopEnd,recording.duration)
  advance(4)
  score.update(461,0,null);await flush()
  assert.equal(score.current.name,'storm')
  assert.equal(score.round,1)
  advance(1)
 }
 score.scene(null)
 score.update(470,0,'moon')
 advance(.2)
 assert.equal(score.current,null)
 assert.equal(sources.size,0)
}

{
 const {score,advance,requests}=setup()
 score.start('lanterns',false,true);await flush()
 advance(2)
 score.update(450,15,'moon');await flush()
 assert.deepEqual(requests,['music-lanterns'])
 score.scene('shrine');await flush()
 assert.equal(score.current.name,'shrine')
 score.start('lanterns',false,false);await flush()
 assert.equal(score.current.name,'lanterns')
}

{
 const pending=new Map()
 const {score,requests,advance,sources}=setup(name=>new Promise(resolve=>pending.set(name,resolve)))
 score.scene('menu')
 score.start('auto',false,true)
 pending.get('music-crossing')(recording);await flush()
 pending.get('music-menu')(recording);await flush()
 assert.equal(score.current.name,'crossing')
 advance(4)
 for(let i=0;i<60;i++)score.update(217,0,'daruma')
 assert.equal(requests.length,3)
 score.scene('shrine')
 pending.get('music-daruma')(recording);await flush()
 assert.equal(score.current.name,'crossing')
 score.scene(null)
 pending.get('music-shrine')(recording);await flush()
 advance(1)
 assert.equal(sources.size,0)
}

// A scheduled downbeat must not leak through an immediate scene change.
{
 const {score,advance,sources}=setup()
 score.start('auto',false,true);await flush()
 advance(10)
 score.update(120,0);await flush()
 const queued=score.current.src
 score.update(217,0,'daruma');await flush()
 assert.ok(queued.stopTime<queued.at)
 advance(.5)
 assert.equal(sources.size,1)
 assert.ok(sources.has(score.current.src))
}

{
 let offline=true
 const {score,requests,advance}=setup(async name=>{
  if(name==='music-menu')return null
  if(name==='music-dragon'&&offline)throw Error('offline')
  return recording
 })
 score.scene('menu');await flush()
 assert.equal(score.current.name,'lanterns')
 score.start('auto',false,true);await flush()
 advance(3)
 for(let i=0;i<100;i++){score.update(434,10,'dragon');await flush()}
 assert.equal(score.current.name,'crossing')
 assert.equal(requests.filter(n=>n==='music-dragon').length,1)
 offline=false
 advance(26)
 score.update(434,10,'dragon');await flush()
 assert.equal(score.current.name,'dragon')
}
{
 const {score,advance}=setup()
 score.start('auto',false,true);await flush();advance(4)
 score.update(1302,0,'emperor');await flush();advance(3)
 score.scene('daybreak');await flush()
 assert.equal(score.current.name,'daybreak')
 advance(4)
 score.start('auto',false,false);await flush()
 assert.equal(score.current.name,'crossing')
 score.start('daybreak',false,true);await flush()
 score.update(217,0,'daruma');await flush()
 assert.equal(score.current.name,'daybreak')
}
console.log('Adaptive scene loops, fades, manual selection, resume, retries and stale loads verified.')
