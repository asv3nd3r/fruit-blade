import assert from 'node:assert/strict'
import {Group,ShaderMaterial,Vector4} from 'three'
import {point} from './course.js'
import {tunnel} from './bore.js'
import {temple,lantern,stone} from './sanmon.js'
import {passWeather} from './shelter.js'
import {profile,qualityMode,qualityModes,renderSize} from './graphics.js'

for(const touch of [false,true]){
 const modes=qualityModes(touch)
 assert.deepEqual(modes,touch?[2,0,1]:[2,0,1,3])
 for(const invalid of [undefined,null,'0',false,2.5,4,-1])
  assert.equal(qualityMode(touch,invalid),touch?0:1)
 for(const mode of modes)assert.equal(qualityMode(touch,mode),mode)
}
assert.equal(qualityMode(true,3),0)
assert.deepEqual(profile(true,3),profile(true,0))
const ultra=profile(false,3),cinema=profile(false,1)
assert.equal(ultra.budget,3840*2160)
for(const prop of ['budget','reflection','fog'])assert.ok(ultra[prop]>cinema[prop])
for(const prop of ['samples','drops','quality'])assert.ok(ultra[prop]>=cinema[prop])
for(const [w,h,scale,maxW,maxH,expected] of [
 [1920,1080,2,8192,8192,[3840,2160]],
 [3840,2160,1,8192,8192,[3840,2160]],
 [7680,4320,1,8192,8192,[3840,2160]],
 [1280,720,1,8192,8192,[1280,720]],
 [3840,2160,1,2048,4096,[2048,1152]],
 [2160,3840,1,4096,2048,[1152,2048]],
 [0,0,2,8192,8192,[64,64]]
])assert.deepEqual(renderSize(ultra,w,h,scale,maxW,maxH),expected)


for(const touch of [false,true]){
 const levels=[profile(touch,1),profile(touch,0),profile(touch,0,1),profile(touch,0,2)]
 assert.deepEqual(levels.at(-1),profile(touch,2))
 for(let i=1;i<levels.length;i++){
  for(const prop of ['budget','samples','fog','reflection','drops']){
   assert.ok(levels[i][prop]<=levels[i-1][prop],prop)
  }
  assert.ok(levels[i].budget<levels[i-1].budget)
 }
}
for(const model of [tunnel,temple,lantern,stone]){
 const g=model()
 for(const x of Object.values(g.attributes)){
  assert.equal(x.count,g.attributes.position.count)
  assert.ok(x.array.every(Number.isFinite))
 }
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
 const v=g.attributes.position
 if(model===tunnel||model===temple){
  for(let i=0;i<v.count;i++)if(v.getY(i)>.03&&v.getY(i)<2.66){
   assert.ok(Math.abs(v.getX(i))>1.85,model.name+' blocks the running lane')
  }
 }
 g.dispose()
}

const root=new Group(),world={material:(vs,fs)=>new ShaderMaterial({vertexShader:vs,fragmentShader:fs})}
const G=Object.fromEntries(['coverIn','coverOut','warmPool','shopPool'].map(name=>[name,{value:new Vector4()}]))
const weather=passWeather({world,G},root)
const depth=p=>Math.min(...[G.coverIn.value,G.coverOut.value].map(v=>v.x*p.x+v.y*p.z+v.z))
function visit(s,start=888){
 weather.clear()
 weather.update(s,1,68,270,1227,start,1.1,0,0)
}
// The road turns differently under each copy of the same arch.
for(let lap=0;lap<24;lap++){
 const start=Math.round((1302*lap+915-24)/72)*72+24
 visit(start+12,start)
 assert.equal(world.reverb,1)
 assert.ok(root.children[0].visible)
 for(const u of [-2,0,2]){
  for(let t=.5;t<24;t+=.5)assert.ok(depth(point(start+t,u))>0)
  for(const t of [-.5,24.5])assert.ok(depth(point(start+t,u))<0)
 }
}
for(const s of [917,891,890,887,876,896,912,918]){
 visit(s)
 assert.equal(world.sheltered,s>=888&&s<=912)
 assert.ok(world.reverb>=0&&world.reverb<=1)
}
visit(68)
assert.ok(depth(point(68))>0&&G.warmPool.value.w>0)
visit(273)
assert.ok(G.shopPool.value.w>0&&G.coverIn.value.w===0)
visit(1227)
assert.ok(depth(point(1227))>0)
weather.clear()
assert.equal(world.reverb,0)
assert.equal(root.children[0].visible,false)
for(const v of Object.values(G))assert.equal(v.value.w,0)
console.log('Scenery geometry, passage clearance, graphics profiles, shelter and reverb across 24 laps verified.')
