import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {PerspectiveCamera} from 'three'
import {Motor,runSpeed,walkSpeed} from './motor.js'
import {point,heading,shoulder} from './course.js'
import {autoTrack,Score,tracks,trackModes} from './score.js'
import {clips} from './clips.js'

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

assert.deepEqual(trackModes,['auto',...Object.keys(tracks)])
for(const asset of ['foley','rain','cedars',...Object.keys(tracks).map(k=>'music-'+k)]){
 assert.ok(statSync('docs/assets/'+asset+'.mp3').size>0)
}
let end=0
for(const [start,duration] of Object.values(clips)){
 assert.ok(start-end>.07&&duration>0)
 end=start+duration
}
assert.ok(end<34.54846)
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
console.log(Object.keys(clips).length+' sound cues, music transitions, retries, free roam and manual selection verified.')
