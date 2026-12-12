import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Scene} from 'three'
import {mission} from './combat.js'
import {Motor} from './motor.js'
import {point,heading} from './course.js'

// Only the scene assets and sound output are stand-ins. Use the production
// clocks, contact frames, jump physics, daily reset and encounter state machine.
function journey(roll){
 const cues=[],cuts=[]
 const audio={
  step(){},slash(){},slice(id,combo,perfect){cuts.push(perfect)},hurt(){cues.push('hurt')},
  rustle(){cues.push('launch')},
  event(name){cues.push(name)},readyBell(){},burstStart(){},burstHit(){}
 }
 const player=new Motor({wallX:()=>-2.6},new PerspectiveCamera(),audio,{fov:74,follow:true})
 const scene=new Scene(),curse=new Group()
 const run=mission({camera:player.view,player,scene,curse},audio,
  {make:()=>new Group(),count:5,colors:[0,1,2,3,4]},roll)
 const st=run.stats
 const idle={x:0,y:0,run:false,focus:false,crouch:false}
 let t=0
 function at(meters){
  player.distance=meters
  player.s=meters+1
  player.ground.copy(point(player.s,player.u))
  player.yaw=heading(player.s)
 }
 function frames(n=1){
  for(let i=0;i<n;i++){
   const dt=run.worldDelta(.01)
   t+=dt
   if(dt>0&&!st.dead)player.update(dt,idle,0,t)
   player.pose(t,0,false)
   run.update(dt,t,player,false)
  }
 }
 function until(condition,limit=500,auto=false){
  for(let i=0;i<limit&&!condition();i++){
   if(auto&&st.target&&st.phase<0)press()
   frames()
  }
  assert.ok(condition(),'Timed out waiting for '+String(condition))
 }
 function press(){
  assert.equal(run.swing(player),true)
 }
 function choose(id){
  assert.ok(st.shrine)
  assert.equal(run.equip(id),true)
  st.shrine=false
 }
 function strike(){
  until(()=>st.target&&st.phase<0)
  press()
  until(()=>st.phase<0)
 }
 function defeat(index){
  const dragon=index===2
  at(index*217);frames()
  assert.equal(st.boss.kind,dragon?'dragon':'daruma')
  assert.equal(st.boss.hp,3)
  const cue=dragon?'signal':'clear',before=cues.length
  const sequence=st.item===3?[1,0]:[2,1,0]
  for(const remaining of sequence){
   if(!dragon){
    until(()=>st.boss.phase==='wave'&&st.boss.p>=.50)
    player.jumpBuffer=.1
   }
   strike()
   assert.equal(st.boss.hp,remaining)
  }
  until(()=>!st.boss)
  assert.equal(st.shrine,index<=2)
  assert.equal(st.unlocked,Math.min(3,index+1))
  assert.equal(st.defeated,index)
  assert.equal(cues.slice(before).filter(name=>name===cue).length,sequence.length)
  assert.equal(st.shield,5)
 }
 return {at,frames,until,press,strike,choose,defeat,player,run,st,cues,cuts,curse,idle}
}

// Two blocked gifts at the start. Each guardian unlocks one. The third
// encounter uses a charged hammer for two seals and then returns to katana.
{
 const {run,st,defeat,choose}=journey(()=>.99)
 assert.equal(run.equip(2),false)
 assert.equal(run.equip(3),false)
 defeat(1)
 assert.equal(run.equip(3),false)
 choose(2)
 defeat(2)
 choose(3)
 defeat(3)
 assert.equal(st.item,1)
 assert.equal(st.bolt,1)
 assert.equal(st.kills,9)
 run.reset(true)
 assert.equal(run.equip(2),false)
 assert.equal(st.unlocked,1)
 assert.equal(st.defeated,0)
}

// Missing both the wave and its follow-up can only cost one shield.
// Jumping over the next wave still requires landing the timed hit.
{
 const {at,until,st,player}=journey(()=>.99)
 at(217)
 until(()=>st.boss?.round===1,700)
 assert.equal(st.shield,4)
 until(()=>st.boss.phase==='wave'&&st.boss.p>=.5)
 player.jumpBuffer=.1
 until(()=>st.target)
 assert.equal(st.shield,4)
 until(()=>st.boss.round===2)
 assert.equal(st.shield,3)
 assert.equal(st.boss.hp,3)
}

// Even in focus mode the player can jump at the visual call and clear the wave.
for(const focus of [false,true]){
 const {at,until,idle,player,st}=journey()
 idle.focus=focus
 at(217)
 until(()=>st.boss?.jump,1200)
 player.jumpBuffer=.1
 until(()=>st.target)
 assert.equal(st.shield,5)
}

// A three-fruit volley. The third fruit becomes cuttable after the swing
// has ended. Only a successful fan hit can reach it with a delayed echo.
for(const id of [1,2]){
 const {defeat,choose,until,press,frames,st,cues,cuts}=journey(()=>.24)
 defeat(1);choose(id)
 until(()=>st.target)
 frames(11);press();frames(35)
 assert.equal(cuts.length,2)
 frames(17)
 assert.equal(st.phase,-1)
 assert.equal(cuts.length,id===2?3:2)
 assert.equal(cues.includes('wind'),id===2)
 assert.equal(st.charge,id===2?30:40)
 if(id===2)assert.deepEqual(cuts,[true,true,false])
}

// Damage accumulates on the active gift. Even a paired hit only counts
// once toward the three perfect katana swings needed to wake it.
{
 const {defeat,choose,until,st,run,strike}=journey(()=>.99)
 defeat(1);choose(2)
 until(()=>st.shield===4)
 assert.equal(st.wear[2],1)
 assert.equal(st.item,2)
 until(()=>st.shield===3)
 assert.equal(st.wear[2],2)
 assert.equal(st.item,1)
 for(const progress of [0,1,2]){
  assert.equal(st.restore,progress)
  assert.equal(run.equip(2),false)
  strike()
 }
 assert.equal(st.restore,0)
 assert.equal(st.wear[2],0)
 assert.equal(run.equip(2),true)
}

{
 const {defeat,choose,run,st,strike,cues}=journey(()=>.99)
 defeat(1);choose(2);defeat(2);choose(3)
 strike()
 assert.ok(cues.includes('impact'))
 assert.equal(st.item,1)
 for(let i=0;i<5;i++){
  assert.equal(st.bolt,i)
  assert.equal(run.equip(3),false)
  strike()
 }
 assert.equal(st.bolt,5)
 assert.equal(run.equip(3),true)
}

// A fully charged blossom can break a seal before an incoming wave, but
// cannot be spent on the arrival animation or on an already defeated guardian.
{
 const {at,st,run,player,until,frames}=journey()
 at(217);frames()
 st.charge=100
 assert.equal(run.burst(player),false)
 until(()=>st.boss.phase==='warn')
 assert.equal(run.burst(player),true)
 until(()=>st.boss.hp===2)
 assert.equal(st.charge,0)
 assert.equal(st.burstPoints,1200)
 assert.equal(st.shield,5)
}

// Run through ordinary waves to the first curse, then try both responses.
for(const cut of [false,true]){
 const {at,until,frames,press,run,st,curse,player}=journey(()=>.99)
 at(100)
 until(()=>st.cursed,3000,true)
 assert.ok(curse.parent)
 const {score,kills}=st
 assert.equal(st.shield,5)
 assert.equal(st.charge,100)
 assert.equal(run.burst(player),false)
 assert.equal(st.charge,100)
 frames(124)
 assert.equal(st.target,null)
 if(cut)press()
 frames(52)
 assert.equal(curse.parent,null)
 assert.equal(st.cursed,false)
 assert.equal(st.shield,cut?4:5)
 assert.equal(st.recovery,0)
 assert.equal(st.score,score)
 assert.equal(st.kills,kills)
}

{
 const {defeat,choose,at,frames,strike,until,st,cues}=journey(()=>.99)
 defeat(1);choose(2);defeat(2);choose(1)
 at(463);frames()
 assert.equal(st.moon,15)
 assert.equal(st.season,2)
 const {score}=st
 until(()=>st.nearest);frames(50)
 assert.equal(cues.filter(name=>name==='launch').length,2)
 strike()
 assert.equal(st.score-score,900)
 until(()=>!st.moon,1500,true)
 assert.equal(cues.filter(name=>name==='moon').length,1)
 assert.equal(st.shield,5)
 assert.ok(st.score<=3000*st.kills)
}

// Use the actual daily reset. Different numbers of cuts and juice particles
// must not alter later launches. Pin UTC only during reset to avoid midnight.
{
 const {run,st,player,until,press}=journey()
 function waves(day,skip){
  const now=Date.now
  try{Date.now=()=>day*86400000;run.reset()}finally{Date.now=now}
  player.reset()
  const trace=[]
  for(let i=0;i<8;i++){
   until(()=>st.nearest)
   const f=st.nearest
   trace.push([f.id,f.flank,f.span,f.high,f.radius])
   if(i>=skip){
    until(()=>st.target)
    press()
   }
   until(()=>!st.nearest)
  }
  assert.equal(st.kills,8-skip)
  return trace
 }
 const route=waves(20260,0)
 assert.deepEqual(waves(20260,3),route)
 assert.notDeepEqual(waves(20261,0),route)
}
console.log('Guardians, gifts, echo, recovery, thunder, cursed fruit, moon and UTC replay verified.')
