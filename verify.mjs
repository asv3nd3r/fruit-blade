import './verify-scenery.mjs'
import './verify-adaptive.mjs'
import './verify-progress.mjs'
import assert from 'node:assert/strict'
import './verify-trail.mjs'
import './verify-journey.mjs'
import './verify-score.mjs'
import {statSync,readFileSync} from 'node:fs'
import {Group,PerspectiveCamera,Scene} from 'three'
import {mission} from './combat.js'
import {controls} from './input.js'
import {Motor,runSpeed,walkSpeed} from './motor.js'
import {point,heading,shoulder} from './course.js'
import {autoTrack,Score,tracks,trackModes} from './score.js'
import {clips} from './clips.js'
import {spirits} from './spirits.js'
import {rituals} from './rituals.js'
import {sceneTracks} from './score.js'
import {Sound} from './audio.js'
import {nickname,periods,ranking} from './ranking.js'

assert.equal(runSpeed,5.64*1.20)
assert.equal(walkSpeed,2.88)
const settings={fov:74,follow:true}
const player=new Motor({wallX:()=>-2.6},new PerspectiveCamera(),{step(){}},settings)
const move={x:0,y:1,focus:false,run:true,crouch:false}
for(let i=0;i<81000;i++){
 const last=player.ground.clone()
 player.update(.01,move,1,i*.01)
 assert.ok(player.ground.distanceTo(last)<.069)
 assert.ok(Math.abs(player.yaw-heading(player.s))<.00001)
 assert.ok(player.u>=-2.03&&player.u<=2.016+shoulder(player.s))
}
assert.ok(player.distance>5300)
for(let i=0;i<35;i++)player.update(.01,{...move,y:-1,run:false},0,810+i*.01)
const furthest=player.distance
for(let i=0;i<180;i++)player.update(.01,{...move,y:-1,run:false},0,810+i*.01)
assert.ok(player.s<furthest&&player.distance===furthest)
for(const fov of [50,74,105]){
 settings.fov=fov
 player.pose(813,0,false)
 assert.equal(player.view.fov,fov)
}
for(let s of [0,24,72,144,248,960,4800,9600,98765]){
 assert.ok(point(s-.001).distanceTo(point(s+.001))<.00201)
}
console.log('Movement, bends, distance, FOV and centre line verified over '+Math.floor(furthest)+' m.')

// Use real input handlers with a small local event surface, including pointer lock.
function checkPresses(touch){
 const canvas={focus(){}},els={}
 const element=id=>els[id]??={classList:{remove(){},toggle(){}},firstElementChild:{style:{}}}
 const dispatch=(el,type,data={})=>el.dispatchEvent(Object.assign(new Event(type),data))
 globalThis.window=new EventTarget()
 globalThis.document=Object.assign(new EventTarget(),{body:element('body'),getElementById:element})
 globalThis.matchMedia=()=>({matches:touch})
 try{
  const pad=controls(canvas,player,{sense:90},{})
  pad.play()
  const checkOne=()=>{
   assert.equal(pad.read(.016).slash,true)
   pad.swung()
   for(let i=0;i<120;i++)assert.equal(pad.read(.016).slash,false)
  }
  if(touch){
   els.slash.onpointerdown({pointerId:1})
   checkOne()
   els.slash.onpointerdown({pointerId:2})
   checkOne()
  }else{
   document.pointerLockElement=canvas
   dispatch(document,'pointerlockchange')
   const down=()=>canvas.onmousedown({button:0,preventDefault(){}})
   down();checkOne()
   dispatch(window,'mouseup',{button:0})
   down();checkOne()
   dispatch(window,'mouseup',{button:0})
   dispatch(window,'keydown',{code:'KeyE'})
   checkOne()
   dispatch(window,'keydown',{code:'KeyE',repeat:true})
   assert.equal(pad.read(.016).slash,false)
   dispatch(window,'keyup',{code:'KeyE'})
   dispatch(window,'keydown',{code:'KeyE'})
  }
  const burst=()=>touch?els.sakura.onpointerdown():dispatch(window,'keydown',{code:'KeyR'})
  burst()
  assert.equal(pad.read(.016).burst,true)
  if(!touch)dispatch(window,'keydown',{code:'KeyR',repeat:true})
  assert.equal(pad.read(.016).burst,false)
  burst()
  pad.pause();pad.play()
  assert.equal(pad.read(.016).burst,false)
  assert.equal(pad.read(.016).slash,false)
 }finally{
  delete globalThis.matchMedia;delete globalThis.document;delete globalThis.window
 }
}
checkPresses(false);checkPresses(true)

// Keep collision, scoring and the fruit clock intact without creating a WebGL context.
const cues=[]
const sounds={step(){},slash(){},slice(){},hurt(){},
 readyBell(){cues.push('ready')},burstStart(){cues.push('start')},burstHit(){cues.push('hit')}}
const runner=new Motor({wallX:()=>-2.6},new PerspectiveCamera(),sounds,settings)
const run=mission({camera:runner.view,scene:new Scene()},sounds,
 {make:()=>new Group(),count:5,colors:[0,1,2,3,4]},()=>.1)
const stepRun=(seconds,slow=false)=>{
 for(let i=0;i<Math.round(seconds*100);i++){
  const dt=run.worldDelta(.01)
  if(dt>0)runner.update(dt,{...move,focus:slow},0,i*.01)
  runner.pose(i*.01,0,false)
  run.update(dt,i*.01,runner,false)
 }
}
assert.ok(run.swing(runner))
stepRun(.45)
assert.ok(run.stats.recovery>0)
assert.equal(run.swing(runner),false)
stepRun(.4,true)
assert.equal(run.swing(runner),false)
stepRun(.5)
assert.equal(run.stats.recovery,0)
run.reset();runner.reset()
for(let i=0;i<250&&!run.stats.target;i++)stepRun(.01)
assert.ok(run.stats.target)
assert.ok(run.swing(runner))
stepRun(.48)
assert.equal(run.stats.kills,1)
assert.equal(run.stats.score,300)
assert.equal(run.stats.charge,10)
assert.equal(run.burst(runner),false)
assert.equal(run.stats.recovery,0)
assert.ok(run.swing(runner))
stepRun(.45)
assert.ok(run.stats.recovery>0)
assert.equal(run.stats.charge,10)
stepRun(2)
assert.equal(run.stats.shield,4)
assert.equal(run.stats.charge,10)
run.reset(true)
assert.ok(run.swing(runner))
stepRun(.45)
assert.equal(run.stats.recovery,0)
assert.ok(run.swing(runner))
console.log('Single presses, held controls, misses, timed hits, slow motion and free roam verified.')

// Force paired waves at 50 m so a sweep can hit twice and a burst can
// distinguish the fruit already airborne from the second launch in the queue.
const st=run.stats
function paired(){
 run.reset();runner.reset();runner.distance=50
 cues.length=0
}
function checkBurst(){
 move.run=false
 paired()
 stepRun(.24)
 for(let i=0;i<190&&st.nearest.span-st.nearest.age>.56;i++)stepRun(.01)
 assert.ok(!st.target)
 assert.ok(run.swing(runner))
 stepRun(.48)
 assert.equal(st.kills,2)
 assert.equal(st.charge,5)

 paired()
 for(let i=0;i<10;i++){
  for(let frame=0;frame<250&&!st.target;frame++)stepRun(.01)
  assert.ok(st.target)
  assert.ok(run.swing(runner))
  stepRun(.48)
  assert.equal(st.kills,2*(i+1))
  assert.equal(st.charge,10*(i+1))
 }
 assert.deepEqual(cues,['ready'])
 stepRun(.65)
 const {combo,score,kills}=st
 assert.equal(combo,20)
 assert.ok(run.burst(runner))
 assert.equal(st.charge,0)
 assert.equal(run.burst(runner),false)
 const distance=runner.distance
 stepRun(.4)
 assert.equal(runner.distance,distance)
 assert.equal(st.kills,kills)
 assert.equal(run.swing(runner),false)
 stepRun(.05)
 assert.equal(st.kills,kills+2)
 assert.equal(st.burstCount,2)
 assert.equal(st.burstPoints,2000)
 assert.equal(st.score,score+2000)
 assert.equal(st.combo,combo)
 assert.ok(st.comboTime>.99)
 assert.equal(st.charge,0)
 stepRun(1.15)
 assert.deepEqual(cues,['ready','start','hit'])
 assert.equal(st.burstAge,-1)

 paired()
 st.charge=100
 assert.equal(run.burst(runner),false)
 assert.equal(st.charge,100)
 stepRun(.27)
 assert.ok(run.burst(runner))
 stepRun(.45)
 assert.equal(st.kills,1)
 assert.equal(st.score,100)
 assert.equal(st.combo,0)
 stepRun(.3)
 assert.ok(st.nearest)
 assert.equal(st.kills,1)

 paired()
 st.charge=100
 assert.ok(run.swing(runner))
 stepRun(.45)
 assert.ok(st.recovery>0)
 assert.ok(run.burst(runner))
 assert.equal(st.recovery,0)
 stepRun(.65,true)
 assert.equal(st.kills,2)
 assert.equal(st.shield,5)
 assert.equal(st.charge,0)
 assert.ok(run.swing(runner))
 run.reset(true)
 assert.equal(st.burstAge,-1)
 assert.equal(st.charge,0)
 assert.equal(run.burst(runner),false)
}
checkBurst()
console.log('Sakura Burst charge, freeze, combo, queued fruit, rescue and reset verified.')

assert.deepEqual(trackModes,['auto',...Object.keys(tracks)])
for(const asset of ['foley','spirits','rituals','rain','cedars',...Object.keys({...tracks,...sceneTracks}).map(k=>'music-'+k)]){
 assert.ok(statSync('docs/assets/'+asset+'.mp3').size>0)
}
let end=0
for(const [start,duration] of Object.values(clips)){
 assert.ok(start-end>.07&&duration>0)
 end=start+duration
}
assert.ok(end<34.54846)
assert.equal(Object.keys(rituals).length,20)
end=0
for(const [name,[start,duration]] of Object.entries(rituals)){
 assert.ok(!clips[name]&&start-end>.07&&duration>0)
 end=start+duration
}
assert.ok(end<27.55123)
end=0
for(const [name,[start,duration]] of Object.entries(spirits)){
 assert.ok(!clips[name]&&!rituals[name]&&start-end>.07&&duration>0)
 end=start+duration
}
assert.ok(end<17.378)


// Drive the same health transitions as a live run, with a controllable clock.
{
 const sound=new Sound({music:0})
 const fired=[]
 const player={distance:0,aim:0}
 const stats={shield:5,combo:0,season:0}
 const update=t=>{sound.ctx.currentTime=t;sound.update(player,stats)}
 sound.ctx={currentTime:0}
 sound.low={frequency:{setTargetAtTime(){}}}
 sound.score={update(){},scene:n=>fired.push(n)}
 sound.underLevel=1
 sound.play=(name)=>{assert.ok(rituals[name]||spirits[name]||clips[name]);fired.push(name);return true}
 sound.dip=sound.resonance=()=>{}
 update(0)
 stats.shield=2;update(1);update(1.33);update(2);update(2.26)
 stats.shield=1;update(2.5);update(2.83);update(3.43)
 stats.shield=3;update(4);update(6)
 stats.dead=true;stats.shield=0;update(7);update(7.3)
 assert.deepEqual(fired,['pulse','pulse','pulse','pulse','heal',null,'fall'])
 fired.length=0
 for(const cue of ['oni','shogun','hydra','emperor','charge','fly','ice','seeds','heads','crown','fury','dodge','train','temple','matsuri','tunnel','rockfall'])sound.event(cue,1)
 for(const id of Object.keys(spirits))assert.ok(fired.includes(id),id)
 fired.length=0
 for(let i=0;i<16;i++)sound.hurt()
 assert.ok(fired.every((name,i)=>/^hurt[1-4]$/.test(name)&&name!==fired[i-1]))
}
// The airborne preview has a short musical cue even at the edge of a Blood Moon.
{
 const sound=new Sound({music:0}),scenes=[],voices=[]
 sound.ctx={currentTime:1}
 sound.play=name=>voices.push(name)
 sound.score={update:(_,__,scene)=>scenes.push(scene)}
 sound.underscoring={gain:{setTargetAtTime(){}}}
 const player={aim:0,distance:581}
 const stats={shield:5,season:1,defeated:2,moon:1}
 sound.update(player,stats)
 sound.ctx.currentTime+=4.1
 sound.update(player,stats)
 stats.moon=0
 sound.update(player,stats)
 stats.boss={kind:'oni',hp:6}
 sound.update(player,stats)
 assert.deepEqual(scenes,['oni','moon',null,'oni'])
 assert.equal(voices.filter(x=>x==='frost').length,1)
}
assert.equal(autoTrack(false,94,7),'crossing')
assert.equal(autoTrack(false,95,0),'storm')
assert.equal(autoTrack(false,3,8),'storm')
assert.equal(autoTrack(true,600,15),'lanterns')

// Use a controllable audio clock to check the musical transitions without waiting two minutes.
const clock={
 currentTime:0,
 createBufferSource(){return {connect(node){return node},start(t,offset){this.offset=offset},stop(t){this.stopTime=t}}},
 createGain(){return {connect(){},gain:{cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){}}}}
}
let offline=false
const score=new Score(clock,{},async()=>offline?null:{duration:60})
const advance=async(age,meters=400,combo=10)=>{
 clock.currentTime=score.current.start+age
 score.update(meters,combo)
 await Promise.resolve()
}
score.start('auto',false,true)
await Promise.resolve()
const first=score.current
await advance(8)
assert.equal(score.current,first)
await advance(10)
assert.equal(score.current.name,'storm')
assert.equal(score.current.start-first.start,12)
assert.equal(score.current.src.offset,8*240/144)
await advance(39)
assert.equal(score.current.name,'crossing')
assert.equal(score.current.src.offset,24)
offline=true
const playing=score.current
await advance(32)
assert.equal(score.current,playing)
assert.equal(playing.src.stopTime,undefined)
offline=false
await advance(58)
assert.equal(score.current.name,'storm')
assert.equal(score.current.src.offset,0)
score.start('auto',true,true)
await Promise.resolve()
await advance(90)
assert.equal(score.current.name,'lanterns')
score.start('crossing',false,false)
await Promise.resolve()
await advance(100)
assert.equal(score.current.name,'crossing')
console.log(Object.keys(clips).length+Object.keys(spirits).length+Object.keys(rituals).length+' sound cues, music transitions, retries, free roam and manual selection verified.')

// Test the complete score flow with an in-memory player and no network access.
const rules=JSON.parse(readFileSync('leaderboard.json','utf8'))
assert.deepEqual(rules.boards.map(board=>board.slug),periods)
for(const board of rules.boards){
 assert.equal(board.keep,'best')
 assert.deepEqual(board.sort,[['score','desc'],['distance','desc']])
}
assert.equal(nickname('  Ниндзя    217  '),'Ниндзя 217')
for(const invalid of ['    ','<script>','one/two','x'.repeat(21)])assert.equal(nickname(invalid),'')
const memory=new Map()
const storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
const history=[]
const request=async (url,options)=>{
 const route=new URL(url)
 const body=options.body&&JSON.parse(options.body)
 assert.match(options.headers.apikey,/^unbase_\w+\.pk\./)
 assert.equal(options.headers.authorization,undefined)
 history.push({route,body})
 const json=data=>({ok:true,json:async()=>data})
 if(route.pathname.endsWith('/start'))return json({token:'attempt-'+history.length})
 if(route.pathname.endsWith('/submit'))return json({accepted:true,rank:{weekly:14}})
 if(route.pathname.endsWith('/around'))return json({rows:[{rank:13},{rank:14,me:true},{rank:15}]})
 return json({periodKey:'2026-W50',rows:Array.from({length:10},(_,i)=>({rank:i+1}))})
}
const board=ranking({storage,request})
const firstAttempt=board.start(),nextAttempt=board.start()
const stats={score:600,kills:3,done:true,free:false}
for(const changes of [{score:0},{done:false},{free:true}])assert.equal(firstAttempt.finish({...stats,...changes},42,12),false)
assert.equal((await firstAttempt.submit('Sam')).error,'no_run')
assert.equal(nextAttempt.finish(stats,42.9,12.1),true)
stats.score=800
assert.equal(nextAttempt.finish(stats,88,14),false)
assert.equal((await nextAttempt.submit('<Sam>')).error,'bad_name')
assert.equal(history.length,2)
const [sent,twin]=await Promise.all([nextAttempt.submit('Sam'),nextAttempt.submit('Sam')])
assert.equal(sent.rank.weekly,14)
assert.equal(twin.error,'no_run')
assert.equal(history.length,3)
assert.deepEqual(history[2].body,{token:'attempt-2',name:'Sam',values:{score:600,sliced:3,distance:42,seconds:13}})
assert.deepEqual(Object.keys(history[2].body.values).sort(),rules.fields.map(f=>f.name).sort())
const returning=ranking({request,storage})
assert.equal(returning.name,'Sam')
const result=await returning.list('weekly')
assert.equal(result.mine.rank,14)
assert.equal(history.at(-1).route.searchParams.get('device'),history[0].body.device)
assert.equal(history.at(-1).route.searchParams.get('period'),'2026-W50')
const disconnected=ranking({request:async()=>{throw Error('Offline')}})
assert.equal((await disconnected.start().ticket).error,'network')
assert.equal((await disconnected.list('daily')).error,'network')
console.log('Leaderboard rules, player identity, opt-in submission, ranks beyond ten and offline handling verified.')
