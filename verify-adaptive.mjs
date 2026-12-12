import assert from 'node:assert/strict'
import {adaptiveQuality} from './adaptive.js'

const auto=adaptiveQuality()
function run(seconds,fps,expected=[]){
 const changes=[]
 for(let i=0;i<seconds*fps;i++){
  const update=auto.sample(1/fps)
  if(update!==null){
   assert.equal(auto.step,update)
   changes.push(update)
  }
 }
 assert.deepEqual(changes,expected)
}

// Stay within bounds, settling for one second between consecutive changes.
assert.equal(auto.step,0)
run(10,60)
run(1,30)
run(1,30,[1])
run(2,30)
run(1,30,[2])
run(10,15)
run(4,60)
run(1,60,[1])
run(6,60,[0])

// Exact thresholds and the neutral band between them.
auto.reset()
run(6,33)
run(2,32,[1])
run(8,49)
run(5,50,[0])

// Neither a partial slow window nor a recovery streak survives a pause.
auto.reset()
run(1.5,30)
auto.interrupt()
run(1.5,30)
run(.5,30,[1])
run(5,60)
auto.interrupt()
assert.equal(auto.step,1)
run(4,60)
run(1,60,[0])

// Single stalls and alternating loads must not ratchet the quality down.
auto.reset()
for(let i=0;i<8;i++){
 run(1,30)
 run(1,60)
}
run(1,30)
for(const dt of [0,-1,NaN,Infinity,2])assert.equal(auto.sample(dt),null)
run(5,60)
assert.equal(auto.step,0)
run(3,30,[1])
for(let i=0;i<3;i++){
 run(4,60)
 run(1,45)
}
assert.equal(auto.step,1)

// An unsuccessful upgrade delays the next attempt, then allows recovery.
auto.reset()
run(3,30,[1])
run(5,60,[0])
run(3,30,[1])
run(15,60)
run(1,60,[0])
auto.reset()
run(5,25,[1,2])
auto.reset()
assert.equal(auto.step,0)
run(2,30,[1])
console.log('Adaptive quality checks passed')
