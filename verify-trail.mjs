import assert from 'node:assert/strict'
import {trail} from './trail.js'
import {Motor} from './motor.js'

const course=trail({})
const effects=[]
const events={
 cue:t=>effects.push(t),reward:n=>effects.push(n),
 damage:()=>effects.push('damage'),yuzu:()=>effects.push('yuzu'),fox:()=>effects.push('secret')
}
const cross=(m,pose={},dt=.05)=>course.update(dt,{s:m+1,u:0,lift:0,duck:0,...pose},events)
function check(...expected){
 assert.deepEqual(effects,expected)
 effects.length=0
}

assert.equal(cross(64),'')
assert.equal(course.busy,false)
cross(65)
assert.ok(course.busy)
assert.equal(cross(72),'jump')
for(let i=0;i<30;i++)cross(72)
assert.equal(course.busy,false)
cross(70)
cross(71)
assert.equal(course.busy,false)
cross(76)
cross(76.3)
assert.equal(course.now,false)
cross(76.7)
assert.equal(course.now,true)
cross(80,{lift:.54})
cross(81)
cross(74)
cross(80)
check('jump',500,'yuzu')
assert.equal(cross(140),'duck')
cross(146,{duck:.9})
check('duck',500)
assert.equal(cross(289),'rocksRight')
cross(297,{u:-.4})
check('rocks','damage')
assert.equal(cross(355),'waterLeft')
cross(363,{u:-1.2})
check('water',500)
assert.equal(cross(507),'foxRight')
assert.equal(cross(514,{u:1}),'secret')
cross(522,{u:-1})
cross(520)
cross(522,{u:-1})
cross(529,{u:1})
cross(536,{u:-1})
check('fox','secret',300,300,300)
course.hide()
assert.equal(course.busy,false)
assert.equal(course.now,false)
course.reset()
cross(80)
cross(146)
check('damage','damage')
course.reset()
cross(80,{lift:.46,u:1.6})
check(500)
course.reset()
cross(514,{u:-1})
cross(522)
check()
for(let i=1;i<=150;i++){
 assert.equal(cross(i*217),'')
 assert.equal(course.busy,false)
}
check()

// A jump on the sound or a third of a second later should clear the log.
// Feed the trail once per frame, using the same motor substeps as main.js.
for(const fps of [24,60,120])for(const run of [false,true])for(const delay of [0,.33]){
 const dt=1/fps
 const player=new Motor({wallX:()=>-2.6},null,{step(){}},{follow:true})
 const move={x:0,y:1,crouch:false,run,focus:false}
 let jumpAt=Infinity,duckAt=Infinity
 course.reset()
 for(let frame=0;frame<fps*65&&player.distance<146;frame++){
  if(frame===jumpAt)player.jumpBuffer=.12
  if(frame===duckAt)move.crouch=true
  for(let left=dt;left>1e-6;left-=.01)player.update(Math.min(.01,left),move)
  const hint=course.update(dt,player,events)
  if(hint==='jump'&&course.now&&jumpAt===Infinity)jumpAt=frame+1+Math.ceil(delay*fps)
  if(hint==='duck'&&course.now&&duckAt===Infinity)duckAt=frame+1+Math.ceil(delay*fps)
  if(hint==='duck'&&move.crouch)assert.ok(course.now)
 }
 check('jump',500,'yuzu','duck',500)
}
// Checkpoint placement and the safe side are functions of the UTC day.
function dailyStations(day){
 course.reset(day)
 const route=[]
 let last=''
 for(let m=0;m<434;m++){
  const hint=cross(m)
  if(hint&&hint!==last)route.push([m,hint])
  last=hint
 }
 effects.length=0
 return route
}
const route=dailyStations(20999)
assert.equal(route.length,4)
assert.deepEqual(dailyStations(20999),route)
assert.notDeepEqual(dailyStations(21000),route)
console.log('Road obstacles, yuzu, fox trail, idle, backtracking, resets, boss gaps and movement timing verified.')
