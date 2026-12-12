import * as T from 'three'
import {point,heading,shoulder} from './course.js'
import {makeFruits} from './fruits.js'
import {impactAt,releaseAt,fadeAt} from './sakura.js'

const {PI,sin,cos,max,min,exp}=Math
const V=(...args)=>new T.Vector3(...args)
const clamp=(n,lo=0,hi=1)=>max(lo,min(n,hi))
const duration=.40, comboLife=2.8, missDelay=.55, maxLead=.50
const radii=[.415,.34,.332,.33,.354]

// Elongated, lit beads. One instanced draw covers all active splashes.
function spray(scene,colors,range){
 const limit=384
 const shader=new T.ShaderMaterial({
  vertexShader:`
   varying vec3 tint,N;
   void main(){
    tint=instanceColor;
    N=normalMatrix*mat3(instanceMatrix)*normal;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 tint,N;
   void main(){
    vec3 n=normalize(N);
    float s=max(dot(n,vec3(-.4,.6,.693)),0.);
    float rim=pow(1.-abs(n.z),3.);
    vec3 c=tint*(1.1+.52*n.y+1.3*rim)+vec3(1.,.86,.61)*(3.7*pow(s,15.)+.37*rim);
    gl_FragColor=vec4(c,1.);
   }`
 })
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),shader,limit)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
 const beads=Array.from({length:limit},()=>({p:V(),v:V(),life:0}))
 const palette=colors.map(c=>new T.Color(c)),gold=new T.Color(0xffeba4)
 const drop=new T.Object3D(),up=V(0,1,0),dir=V()
 let cursor=0
 function put(p,v,color,r,length){
  const i=mesh.count++
  drop.position.copy(p)
  drop.scale.set(r,r*length,r)
  drop.quaternion.setFromUnitVectors(up,dir.copy(v).normalize())
  drop.updateMatrix()
  mesh.setMatrixAt(i,drop.matrix);mesh.setColorAt(i,color)
 }
 function finish(){
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
 function burst(f,view,tilt,drive){
  for(let i=0;i<54;i++){
   const b=beads[cursor]
   cursor=(cursor+1)%limit
   const a=i<19?tilt+PI*.5+range(-.31,.31)+PI*(i%2):range(0,2*PI)
   const speed=range(1.3,5.3)
   b.v.set(cos(a)*speed,sin(a)*speed,range(-2.15,1.42)).applyQuaternion(view)
   b.p.copy(f.root.position).addScaledVector(b.v,range(.017,.079))
   b.v.y+=range(.21,1.5)
   b.v.add(drive)
   b.life=b.span=range(.31,.81)
   b.size=range(.013,.046)
   b.stretch=i%4===0?range(3,6):range(.3,1.45)
   b.color=i%9===0?gold:palette[f.id]
  }
 }
 function step(dt){
  mesh.count=0
  for(const b of beads){
   if(b.life<=0)continue
   b.life-=dt
   b.v.y-=dt*9.8
   b.p.addScaledVector(b.v,dt)
   if(b.life<=0||b.p.y<.02)continue
   const q=b.life/b.span
   put(b.p,b.v,b.color,b.size*clamp(q*2.3),1+b.stretch*q*q)
  }
  finish()
 }
 function clear(){
  for(const b of beads)b.life=0
  mesh.count=0;finish()
 }
 return {burst,step,put,finish,clear,mesh,palette}
}

// Compose the floating still life in camera space, keeping clearance for the menu.
function showcase(camera,scene,make,juice){
 const group=new T.Group()
 scene.add(group)
 const models=[make(0,-1),make(0,1),make(1),make(4)]
 group.add(...models)
 const v=V(),p=V()
 function update(t){
  const a=camera.aspect,portrait=a<.93
  const x=portrait?.68:.74,y=portrait?.24:.43
  const unit=2*Math.tan(camera.fov*PI/360)
  const width=unit*min(a*(portrait?.5:.4),.76)
  function place(obj,dx,dy,z,r){
   obj.position.set(((x-.5)*a*unit+dx*width)*z,((.5-y)*unit+dy*width)*z,-z)
    .applyQuaternion(camera.quaternion).add(camera.position)
   obj.lookAt(camera.position)
   obj.scale.setScalar(r*width*z)
  }
  const drift=sin(.89*t)
  for(const side of [-1,1]){
   const m=models[side<0?0:1]
   place(m,-.041+side*(.151+.01*drift),.008-side*(.085+.008*drift),2.6-side*.09,.202)
   m.rotateZ(-.51+.049*sin(t*.82))
   m.rotateY(side*(.70+.103*cos(t*.65+side)+side*.123))
   m.rotateX(side*.39+t*.16)
  }
  place(models[2],.238+.017*sin(t*.87),.241+.021*sin(t),2.95,.139)
  models[2].rotateZ(1.05+.24*cos(.76*t));models[2].rotateX(.6*t)
  place(models[3],-.263+.013*cos(.84*t),-.278+.016*cos(.92*t),2.38,.12)
  models[3].rotateZ(.67+.17*sin(.68*t));models[3].rotateY(-.56*t)
  juice.mesh.count=0
  for(let i=0;i<35;i++){
   const angle=i*2.4+.02*t,d=.34+.145*sin(i*5.4+.14*t)
   const dx=cos(angle)*d,dy=sin(angle)*d+.015*sin(t+i)
   const z=2.01+.24*cos(i)
   p.set(((x-.5)*a*unit+dx*width)*z,((.5-y)*unit+dy*width)*z,-z)
    .applyQuaternion(camera.quaternion).add(camera.position)
   v.set(dx,dy,0).applyQuaternion(camera.quaternion)
   juice.put(p,v,juice.palette[i%4===0?1:0],width*z*(.006+.003*cos(i*2.7)),1.6+.51*cos(i))
  }
  juice.finish()
 }
 return {group,update}
}

export function mission(api,audio,models=makeFruits(api),random=Math.random){
 const {scene,camera,G}=api
 const {make,count,colors}=models
 const stats={},live=[],pieces=[],queue=[]
 const range=(a,b)=>a+(b-a)*random()
 const juice=spray(scene,colors,range)
 const menuFruit=showcase(camera,scene,make,juice)
 const pool=Array.from({length:count*3},()=>[])
 const light=G?.emberA?.value
 const delta=V(),drive=V()
 let wave,serial,next,side,freeze,invincible,wait,contact,onCue,earned,pending
 function acquire(id,part){
  const root=pool[id*3+1+part].pop()||make(id,part)
  scene.add(root)
  return root
 }
 function recycle(list,i){
  const f=list[i]
  scene.remove(f.root)
  pool[f.id*3+1+f.part].push(f.root)
  list.splice(i,1)
 }
 function reset(free=false){
  for(const list of [live,pieces])while(list.length)recycle(list,list.length-1)
  queue.length=0
  menuFruit.group.visible=false;juice.clear()
  if(light)light.w=0
  wave=serial=freeze=invincible=wait=0;side=-1;next=.23;onCue=contact=false
  earned=0;pending=false
  Object.assign(stats,{free,phase:-1,recovery:0,kills:0,score:0,combo:0,bestCombo:0,comboTime:0,
   charge:0,burstAge:-1,burstCount:0,burstPoints:0,emptyCue:0,readyCue:0,
   shield:5,hurt:0,flash:0,precise:0,target:null,nearest:null,dead:false,done:false,warning:false})
 }
 function swing(player){
  if(stats.phase>=0||stats.recovery>0||stats.dead||stats.burstAge>=0&&stats.burstAge<releaseAt)return false
  stats.phase=0;contact=false;onCue=!!stats.target;earned=0
  player.side=side=-side
  audio.slash(side)
  return true
 }
 function charge(perfect){
  // A later perfect cut in the same sweep can upgrade its award, never stack it.
  const value=perfect?10:5
  if(earned>=value||stats.charge===100)return
  stats.charge=min(100,stats.charge+value-earned)
  earned=value
  if(stats.charge===100){stats.readyCue=2.6;audio.readyBell()}
 }
 function burst(player){
  if(stats.free||stats.dead||stats.charge<100||stats.burstAge>=0)return false
  if(!live.length){stats.emptyCue=.7;return false}
  stats.charge=stats.emptyCue=stats.readyCue=stats.recovery=stats.precise=stats.flash=freeze=0
  stats.phase=-1;stats.burstAge=0;stats.burstCount=live.length
  stats.target=stats.nearest=null;stats.warning=false
  player.side=side=-side
  pending=true
  api.sakura?.prime(live)
  audio.burstStart()
  return true
 }
 // The effect and run timer use real time. The road, rain and volleys share a
 // second clock which stops at activation and eases back in after the cut.
 function worldDelta(dt){
  stats.emptyCue=max(0,stats.emptyCue-dt)
  stats.readyCue=max(0,stats.readyCue-dt)
  const age=stats.burstAge
  if(age<0)return dt
  stats.burstAge=age+dt
  if(stats.burstAge>=fadeAt)stats.burstAge=-1
  const since=age+dt-impactAt
  return min(dt,max(0,since))*clamp(since/.21)
 }

 function waveAt(player){
  const meters=player.distance||0,ramp=1-exp(-meters/127)
  const bend=heading(player.s+10)-heading(player.s)
  const flank=wave%2?1:-1
  const pair=meters>14&&(wave%3===2||random()<ramp*.86)
  const triple=pair&&meters>73&&random()<ramp*.67
  const around=Math.abs(bend)>.23&&wave%3!==0
  const pack=triple&&meters>175&&random()<.78*(1-exp(-(meters-175)/225))
  const extra=pack&&meters>390&&random()<.68*(1-exp(-(meters-390)/370))
  const lateral=around?-Math.sign(bend):flank
  // Stagger a paired volley within one sweep. A third fruit arrives a beat later.
  for(let n=0;n<(extra?5:pack?4:triple?3:pair?2:1);n++){
   queue.push({delay:[0,.115,.505,.61,.75][n],flank:n%2?-lateral:lateral,
    around:around&&n===0,span:1.88-.52*ramp+range(-.05,.05),
    high:n%2?.80:range(1.15,1.61),lane:n===4?.03:pair?.37:.12})
  }
  wave++
  next=2.18-ramp*1.22+range(-.10,.14)
 }
 function launch(player,event){
  const {flank,around,span,lane,high}=event
  const id=serial<count?[0,2,1,4,3][serial]:Math.floor(random()*count)
  serial++
  const radius=radii[id]*range(.95,1.06)
  const root=acquire(id,0)
  root.scale.setScalar(radius)
  const speed=max(0,player.vel.x*sin(heading(player.s))-player.vel.z*cos(heading(player.s)))
  audio.rustle?.(flank,around)
  live.push({id,part:0,root,radius,flank,span,high,lane,
   around,startU:around?flank*1.34:flank<0?-2.52:2.84,startH:around?.92:flank<0?.31:.39,
   gap:max(range(6.2,7.3),speed*span+.84)+(around?6.4:0),
   age:0,spin:range(-PI,PI),roll:range(.9,2.1)*flank,aim:player.u,height:1.49})
 }
 function advance(f,dt,player){
  f.age+=dt
  const q=clamp(f.age/f.span)
  // Lock the lateral and vertical aim before impact so a last-second dodge works.
  if(f.span-f.age>.36){
   f.aim=player.u
   f.height=1.49-.58*player.duck
  }
  const end=f.aim+f.lane*f.flank
  const u=end+(f.startU-end)*(1-q)**1.65
  const h=f.startH+(f.height-f.startH)*q+f.high*5.06*q*(1-q)**1.42
  // Express the closing distance along the road. Accelerating mid-flight or
  // entering a bend cannot shorten the reaction window.
  const gap=.83+f.gap*(1-q)*(f.around?1-.78*q:1)
  const s=player.s+gap
  const x=u+(f.flank>0&&!f.around?shoulder(s)*(1-q)**2:0)
  f.root.position.copy(point(s,Math.min(x,2.85+shoulder(s)),h))
  f.root.scale.setScalar(f.radius*clamp(f.age*8))
  f.root.rotation.set(.37*sin(f.spin+f.age*2),f.spin+1.53*f.age-heading(s),f.roll*(f.age-.41),'YXZ')
  delta.subVectors(f.root.position,camera.position)
  f.dist=delta.length()
  // Walking or standing still must not leave a fruit in range for its entire arc.
  f.cuttable=f.span-f.age<=maxLead&&f.dist<3.35+f.radius&&delta.dot(player.dir)>.56*f.dist
 }
 function split(f,player,mass=false){
  const angle=(side>0?.52:.40)-PI*.5
  const speed=clamp(player.vel.dot(player.dir),0,7)
  drive.set(0,0,-speed*.82-min(1.55,1.25/f.dist)).applyQuaternion(camera.quaternion)
  for(const part of [-1,1]){
   const root=acquire(f.id,part)
   const v=V(cos(angle)*part*2.17,sin(angle)*part*1.85,range(-.31,.31))
   if(mass)v.multiplyScalar(1.45)
   v.applyQuaternion(camera.quaternion).add(drive)
   v.y+=1.43
   root.position.copy(f.root.position)
   root.scale.setScalar(f.radius)
   pieces.push({root,id:f.id,part,r:f.radius,v,angle,age:0,view:camera.quaternion.clone(),roll:range(-2.5,2.5)})
  }
  juice.burst(f,camera.quaternion,angle,drive)
  if(light)light.set(...f.root.position,1.8)
  stats.kills++
  if(mass)return
  if(!contact){freeze=.04;contact=true}
  player.kick=.56
  stats.flash=.20;stats.comboTime=1
  stats.combo++
  stats.bestCombo=max(stats.bestCombo,stats.combo)
  // A fruit can enter an early swing, but the bonus requires starting on the cue.
  const perfect=onCue&&f.dist>=1.30&&f.dist<=3.40
  charge(perfect)
  if(perfect)stats.precise=.62
  stats.score+=(perfect?300:100)*min(stats.combo,10)
  audio.slice(f.id,stats.combo,perfect,f.flank)
 }
 function detonate(player){
  // No flight or wave updates during the wind-up: live is exactly the set
  // present on the button press. Fruit still waiting in queue is untouched.
  pending=false
  while(live.length){
   split(live[live.length-1],player,true)
   recycle(live,live.length-1)
  }
  stats.burstPoints=stats.burstCount*100*clamp(stats.combo,1,10)
  stats.score+=stats.burstPoints
  stats.comboTime=stats.combo?1:0
  stats.flash=.24;player.kick=.87
  audio.burstHit()
 }
 function effects(dt){
  for(let i=pieces.length-1;i>=0;i--){
   const {root,r,v,view,part,angle,roll}=pieces[i]
   const t=pieces[i].age+=dt
   if(t>.97){recycle(pieces,i);continue}
   v.y-=9.81*dt
   root.position.addScaledVector(v,dt)
   if(root.position.y<.65*r&&v.y<0){
    root.position.y=.65*r
    v.multiplyScalar(.62);v.y*=-.47
   }
   root.quaternion.copy(view)
   root.rotateZ(angle+t*roll*.42)
   root.rotateY(part*(.095+1.26*(1-exp(-6.5*t))+t*t))
   root.rotateX(roll*t)
   root.scale.setScalar(r*clamp((.97-t)*4))
  }
  juice.step(dt)
 }
 function damage(){
  if(invincible>0)return
  stats.combo=stats.comboTime=stats.precise=0
  stats.hurt=1;invincible=.88;stats.shield--
  audio.hurt()
  if(stats.shield===0){stats.dead=true;wait=.56}
 }
 function update(dt,t,player,menu){
  menuFruit.group.visible=menu
  if(menu){menuFruit.update(t);return}
  if(pending){
   if(stats.burstAge<impactAt)return
   detonate(player)
  }
  stats.flash=max(0,stats.flash-dt)
  stats.precise=max(0,stats.precise-dt)
  stats.hurt=max(0,stats.hurt-1.6*dt)
  if(light)light.w*=exp(-dt*10)
  const hold=min(freeze,dt)
  freeze-=hold
  const step=(dt-hold)*(1-.58*player.aim)
  // Misses recover on the fruit clock, including in slow motion.
  stats.recovery=max(0,stats.recovery-step/missDelay)
  const prev=stats.phase
  if(prev>=0){
   stats.phase+=(dt-hold)/duration
   if(stats.phase>=1){
    stats.phase=-1
    if(!contact&&!stats.free&&!stats.dead)stats.recovery=1
   }
  }
  const striking=prev>=0&&prev<.59&&stats.phase>=.30
  stats.nearest=stats.target=null;stats.warning=false
  if(stats.dead){
   wait-=dt;stats.done=wait<=0
   effects(step);return
  }
  if(stats.free)return
  invincible=max(0,invincible-step)
  stats.comboTime=max(0,stats.comboTime-step/comboLife)
  if(!stats.comboTime)stats.combo=0
  next-=step
  if(next<=0)waveAt(player)
  for(let i=queue.length-1;i>=0;i--){
   if((queue[i].delay-=step)>0)continue
   launch(player,queue[i]);queue.splice(i,1)
  }
  for(let i=live.length-1;i>=0;i--){
   const f=live[i]
   advance(f,step,player)
   if(f.cuttable&&striking){
    split(f,player);recycle(live,i);continue
   }
   // A press on the last frame still lands at the blade's contact frame.
   const windingUp=f.cuttable&&stats.phase>=0&&stats.phase<.30
   if(f.age>=f.span+.052&&!windingUp){
    const linedUp=Math.abs(f.aim+f.flank*f.lane-player.u)<.63
    if(linedUp&&Math.abs(camera.position.y-f.height)<.45)damage()
    recycle(live,i)
    if(stats.dead)break
    continue
   }
   if(!stats.nearest||stats.nearest.dist>f.dist)stats.nearest=f
   if(f.cuttable)stats.target=f
   if(f.span-f.age<.67)stats.warning=true
  }
  effects(step)
 }
 reset()
 return {update,reset,swing,burst,worldDelta,stats}
}
