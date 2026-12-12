import {passWeather} from './shelter.js'
// Six set pieces along the pass. Only their road coordinates repeat. Scenery
// follows s (rather than the distance record) so it also works in free roam.
import * as T from 'three'
import {heading,point,stream} from './course.js'
import {roof,paper,temple,lantern,stone} from './sanmon.js'
import {materials} from './scenic.js'
import {tunnel} from './bore.js'
import {hamlet} from './hamlet.js'
import {railway} from './railway.js'

const {sin,cos,abs,min,max,floor,PI}=Math
const clamp=x=>min(1,max(0,x))
const hash=i=>{const f=sin(i*119.9+3.32)*1331.73;return f-floor(f)}

// Attach distant features to their own 72 m terrain slots. 1302 is six
// metres longer than nine full terrain cycles, so the next lap can use a
// different switchback without ever drifting onto a junction or a boss.
const snap=(s,slot)=>Math.round((s-slot)/72)*72+slot
const courseLength=217*6
function place(object,s,u=0,h=0,turn=0){
 object.position.copy(point(s,u,h))
 object.rotation.y=-heading(s)+turn
}
export function landmarks({scene,world,camera,G},sound=()=>{}){
 const root=new T.Group()
 root.name='Landmarks'
 scene.add(root)
 world.scenery=root
 const {base,ghost,concrete}=materials(world)
 function model(name,geometry,mat=base,count=0){
  const obj=count?new T.InstancedMesh(geometry,mat,count):new T.Mesh(geometry,mat)
  if(count){
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  obj.castShadow=!count&&(mat===base||mat===concrete)
  obj.name=name;obj.visible=false;root.add(obj)
  return obj
 }
 const runTrain=railway({model,place,base,ghost,world})
 const village=hamlet({model,place,base,world,roof,paper})
 const lights=model('Matsuri',lantern(),base,86)
 const debris=model('Rockfall',stone(),base,46)
 const gate=model('Mountain temple',temple())
 const bore=model('Mountain tunnel',tunnel(),concrete)
 const bend=stream([[bore]])
 const instance=new T.Object3D()
 const weather=passWeather({world,G},root)
 const started=new Map()
 let lastS=0,lastT=0,cut=null,span=null
 function insert(mesh,i,x,y,z,size,rx,ry,rz){
  instance.position.set(x,y,z)
  instance.rotation.set(rx,ry,rz)
  instance.scale.setScalar(size)
  instance.updateMatrix()
  mesh.setMatrixAt(i,instance.matrix)
 }
 function festival(at,t,lap){
  lights.visible=true
  lights.count=G.quality.value<.1?52:86
  for(let j=0;j<lights.count;j++){
   const seed=j+lap*521
   const a=at+(hash(seed+17)-.5)*29
   const p=(hash(seed)+t*(.049+.041*hash(seed+14)))%1
   const phase=sin(seed+t*.89)
   const u=(j%2?1:-1)*(3.37-2.89*sin(PI*p*.72)+phase*.78)
   const pos=point(a,u,3.21+p*7.79+.23*phase)
   const size=(.64+.72*hash(seed+47))*clamp(min(p,1-p)*11)
   insert(lights,j,...pos,max(.001,size),phase*.11,j+t*.12,phase*.14)
  }
  lights.instanceMatrix.needsUpdate=true;lights.computeBoundingSphere()
 }
 function quake(at,t,motion,lap){
  const age=t-started.get('rockfall')
  if(!(age>=0&&age<4.5))return
  let count=0
  for(let j=0;j<46;j++){
   const seed=j+lap*93
   const delay=hash(seed)*2.38
   const q=age-delay
   if(q<0||q>1.85)continue
   const a=at-6+delay*6+4*(hash(seed+4)-.5)+q*.83
   const size=(.074+.31*hash(seed+71)**2)*clamp((1.85-q)*3)
   const x=-2.118-size-.58*(1-clamp(q/.87))**2
   const h=max(0,4.78-6.9*q*q)+size+.58*abs(sin(max(0,q-.833)*8))*clamp(1.79-q)**2
   const pos=point(a,x,h)
   insert(debris,count++,...pos,max(.002,size),q*8,j,q*3.56)
  }
  debris.count=count;debris.visible=count>0;debris.instanceMatrix.needsUpdate=true
  if(count)debris.computeBoundingSphere()
  if(motion&&age<2.62){
   const amount=.021*clamp(age*6)*clamp(2.62-age)
   camera.position.y+=amount*sin(age*48)*cos(age*3)
   camera.position.x+=amount*sin(age*31)*.71
   camera.updateMatrixWorld()
  }
 }
 // End utility lines on the timber gate instead of running them through
 // its roof. Restore their strip before it wraps around the next bend.
 function gateSpan(next){
  if(next===span)return
  if(span)span.visible=true
  span=next
  if(span)span.visible=false
 }
 function hideTerrain(index){
  if(index===cut)return
  function toggle(i,visible){
   for(const m of world.pieces[i])
    if(m!==world.roads[i]&&m!==world.litter[i])m.visible=visible
  }
  if(cut!==null)toggle(cut,true)
  if(index!==null)toggle(index,false)
  cut=index
 }
 function update(player,t,stats={},home=false,motion=true){
  const s=player.s
  root.visible=!home&&!stats.boss
  weather.clear()
  for(const obj of root.children)obj.visible=false
  if(home||t<lastT||abs(lastS-s)>115)started.clear()
  lastT=t;lastS=s
  if(!root.visible){hideTerrain(null);gateSpan(null);return}
  const lap=max(0,floor((s-1)/courseLength))
  const start=lap*courseLength
  const night=stats.nightmare&&!stats.dawn?1:0
  for(const mat of [base,ghost,concrete])mat.uniforms.nightmare.value=night
  // Fire a sound once on approach. Re-arm only after leaving the area,
  // including in reverse, so stopping never loops a transition.
  function arrive(name,at,lead,leave=26){
   const remaining=at-s
   if(remaining>lead+22||remaining< -leave-15)started.delete(name)
   if(remaining<=lead&&remaining>=-leave&&!started.has(name)){
    started.set(name,t);sound(name,lap)
   }
  }
  const rail=snap(start+78,68),town=snap(start+297,54)
  const fest=start+601,cliff=start+682
  const pass=snap(start+915,24),sanmon=snap(start+1227,3)
  arrive('train',rail,26,3)
  weather.update(s,t,rail,town,sanmon,pass,t-started.get('train'),lap,night)
  if(abs(rail-s)<65)runTrain(rail,t,lap,t-started.get('train'),night,s)
  if(abs(s-town)<48)village(town,lap,t,night,s)
  arrive('matsuri',fest,26)
  if(abs(fest-s)<59)festival(fest,t,lap)
  arrive('rockfall',cliff,18,3)
  if(abs(cliff-s)<29)quake(cliff,t,motion,lap)
  arrive('tunnel',pass,5)
  // Replace the matching streamed strip but keep its road and wet litter.
  // Never hide the same strip when it wraps to a different world location.
  const slot=pass/24,first=floor(s/24)-2
  bore.visible=slot>=first&&slot<first+6&&s>=pass-54
  hideTerrain(bore.visible?slot%6:null)
  if(bore.visible)bend(pass+48)
  arrive('temple',sanmon,24)
  const section=floor(sanmon/24)
  gateSpan(abs(sanmon-s)<57&&first<=section&&section<first+6?
   world.pieces[section%6].find(m=>m.userData.span):null)
  if(abs(sanmon-s)<57){
   place(gate,sanmon);gate.visible=true
  }
 }
 root.visible=false
 return {update,reset(){started.clear();hideTerrain(null);gateSpan(null);weather.clear();root.visible=false}}
}
