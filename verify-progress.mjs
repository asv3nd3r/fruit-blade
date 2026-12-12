import assert from 'node:assert/strict'
import {progress,choices} from './progress.js'
let saved=null,writes=0
const store={getItem(){return saved},setItem(_,value){writes++;saved=value}}
const p=progress(store)
assert.equal(p.select('mask','demon'),false)
assert.equal(p.select('mask','toString'),false)
assert.equal(p.select('blade','pass'),false)
p.update({free:true,kills:100,defeated:6})
assert.equal(writes,0)
const stats={kills:15,defeated:1,bestCombo:12}
for(let i=0;i<30;i++)p.update(stats)
assert.equal(p.balance,23)
assert.equal(writes,1)
assert.ok(p.select('trail','rose'))
assert.equal(p.balance,5)
assert.equal(p.gain,23)
assert.ok(p.select('trail','mist')&&p.select('trail','rose'))
assert.equal(p.balance,5)
p.reset()
p.update(stats)
assert.equal(p.gain,13)
stats.defeated=7
p.update(stats)
assert.equal(p.lights,6)
assert.equal(p.balance,88)
assert.ok(p.select('friend','hare'))
const q=progress(store)
assert.equal(q.style.friend,'hare');assert.equal(q.style.trail,'rose')
assert.equal(q.balance,28);assert.equal(q.gain,0);assert.ok(q.has('night'))
saved='{"balance":-5,"lights":999,"style":{"friend":"hare"}}'
assert.equal(progress(store).style.friend,'fox')
assert.equal(progress(store).balance,0)
const fallback=progress({getItem(){throw Error()},setItem(){throw Error()}})
fallback.update(stats);assert.equal(fallback.persistent,false)
for(const [slot,items] of Object.entries(choices))assert.ok(fallback.select(slot,Object.keys(items)[0]))
console.log('Petals, duplicate frames, badges, storage fallback and equip checks passed.')
