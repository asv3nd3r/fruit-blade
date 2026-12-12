import * as T from 'three'
import {heading,point} from './course.js'
import {guardianAt,guardianKinds,interval} from './encounters.js'
import {rose,crimson,lime,gold,jade,ink,smooth,mix,TAU,sculpture,glaze} from './guardian-art.js'
import {expression,darumaInk} from './guardian-mask.js'
import {cast,court,eyes} from './guardian-court.js'
import {hazards,fragments} from './guardian-effects.js'

const {sin,cos,sqrt,abs,min,max,PI}=Math

function melon(root,mat,flash,night){
 const group=new T.Group()
 root.add(group)
 const mask=darumaInk(T),skin=glaze(flash,night,mask.tex)
 group.add(new T.Mesh(new T.SphereGeometry(1,72,44),skin))
 const leaf=sculpture()
 leaf.curl([[0,.95,0],[0,1.12,0],[.14,1.18,.04],[.31,1.12,.04]],.045,jade)
 leaf.curl([[0,1.06,0],[-.24,1.17,.04],[-.31,1.065,.055],[-.22,1.058,.045],[-.235,1.12,.05],[-.29,1.08,.06]],.014,lime)
 for(let i=0;i<3;i++){
  const h=i*.12
  leaf.leaf([[.20,1.15,.02],[.44,1.16-h*.32,.04],[.6,1.18-h,.14],[.69-.37*h,1.14-h,.28]],.126,[0,1,-1],jade,lime)
 }
 group.add(new T.Mesh(leaf.geometry(),mat))
 return {group,skin,mask}
}

// A single instanced draw for all overlapping vertebrae. Orient each
// segment between successive points on the spine, even in a tight turn.
function spine(root,mat){
 const s=sculpture()
 s.oval([0,0,0],[.91,.91,.79],crimson)
 for(let i=0;i<8;i++){
  const a=i*PI/4,dx=sin(a),dy=cos(a)
  s.leaf([[.65*dx,.65*dy,.53],[.92*dx,.92*dy,.12],[.94*dx,.94*dy,-.39],[1.161*dx,1.161*dy,-.79]],
   .434,[dy,-dx,0],dy<-.25?[1,.305,.065]:rose,lime)
 }
 s.leaf([[0,.738,.37],[0,.978,0],[0,1.23,-.49],[0,1.69,-.848]],.29,[1,0,0],crimson,gold)
 const body=new T.InstancedMesh(s.geometry(),mat,17)
 body.instanceMatrix.setUsage(T.DynamicDrawUsage)
 body.frustumCulled=false
 root.add(body)
 const node=new T.Object3D(),a=new T.Vector3(),b=new T.Vector3()
 return (pivot,t,width,scale,preview,dive)=>{
  body.visible=scale>.006
  if(!body.visible)return
  a.copy(pivot)
  for(let i=0;i<body.count;i++){
   const k=i+1,f=k/body.count
   const dx=width*(.327*(sin(k*.41+t*1.63)-sin(t*1.63))+4.11*sin(f*PI*.976))
   const arc=preview?.511*k:mix(dx,.211*sin(t+k),dive)
   const y=.59*(sin(k*.537+t*2.3)-sin(t*2.3))+.061*k
   b.set(pivot.x+arc,pivot.y+y,pivot.z-(preview?.11:.33)*k)
   node.position.lerpVectors(a,b,.5)
   node.lookAt(a)
   const r=.65*scale*(1-.74*f*f)
   node.scale.set(r,r,.612*a.distanceTo(b)+.636*r)
   node.updateMatrix()
   body.setMatrixAt(i,node.matrix)
   a.copy(b)
  }
  body.instanceMatrix.needsUpdate=true
 }
}

// Layers of pink bracts fold into the brow, snout and long green crest.
function pitaya(root,mat,models){
 const head=sculpture(),jaw=sculpture(),whiskers=sculpture()
 const cranial=rose.map(n=>n*.84)
 head.oval([0,.05,-.19],[.78,.71,.94],cranial)
 head.oval([0,-.24,.35],[.53,.41,.74],rose)
 jaw.oval([0,-.09,.46],[.37,.12,.46],crimson)
 jaw.oval([0,-.05,.49],[.39,.077,.45],ink)
 head.oval([0,-.35,.76],[.4,.202,.54],rose)
 head.leaf([[0,-.35,.99],[0,.48,.34],[0,.97,-.4],[0,1.36,-1.09]],.29,[1,0,0])
 for(const a of [-1,1]){
  // Swept horns and overlapping scales outline the silhouette.
  for(let i=0;i<6;i++){
   const f=i/5
   head.leaf([[a*.22,.32-.46*f,.46],[a*(.33+.44*f),.58-.69*f,.21],
    [a*(.53+.52*f),.93-1.37*f,-.39],[a*(.82+.39*f),1.34-1.97*f,-1.14+.48*f]],
    .245,[1-f,a*f,.35],i%2?crimson:rose)
  }
  head.leaf([[a*.12,.12,.74],[a*.28,.62,.49],[a*.48,.84,.23],[a*.61,1.18,-.13]],.151,[1,-.13*a,0],rose,lime)
  // Deep sockets, glowing amber irises and slitted pupils.
  const yaw=.62*a
  head.leaf([[a*.10,-.12,.84],[a*.42,.241,.73],[a*.69,.445,.36],[a*1.07,.74,.22]],.13,[-a*.86,.55,.24],crimson,rose)
  head.leaf([[a*.18,-.29,.92],[a*.51,-.152,.71],[a*.84,.03,.48],[a*1.22,.37,.01]],.135,[-a*.32,1,-.19],rose,lime)
  head.leaf([[a*.15,-.47,1],[a*.52,-.32,.56],[a*.82,-.21,.35],[a*1.11,-.039,-.41]],.116,[-a*.31,1,-.22],crimson,lime)
  head.oval([a*.184,-.28,1.175],[.096,.078,.129],crimson,0,yaw*.6)
  head.oval([a*.212,-.254,1.268],[.038,.037,.036],ink)
  whiskers.curl([[a*.26,-.375,1.01],[a*.57,-.34,1.19],[a*.97,-.47,1.06],[a*1.30,-.43,.81],
   [a*1.57,-.06,.55],[a*1.38,.04,.61],[a*1.39,-.12,.58]],.045,lime)
  whiskers.curl([[a*.18,-.5,1.11],[a*.42,-.57,.89],[a*.71,-.43,.55],[a*1.06,-.39,.31]],.046,greenGold)
  head.gem([a*.238,-.532,1.102],[.057,.136,.067],[1.6,1.24,.63])
  jaw.gem([a*.266,.008,.533],[.05,.107,.057],[1.36,1.13,.79])
  jaw.leaf([[a*.12,-.13,.56],[a*.21,-.26,.5],[a*.19,-.36,.39],[a*.08,-.462,.12]],.114,[1,0,0],rose,lime)
 }
 const skull=new T.Mesh(head.geometry(),mat)
 root.add(skull)
 const lower=cast(skull,jaw,mat),curl=cast(skull,whiskers,mat)
 const gaze=eyes(skull,mat,.448,.031,.585,1,[5.2,.94,.021],.62,.49)
 lower.position.set(0,-.45,.3)
 const pearl=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial())
 skull.add(pearl)
 function animate(e,b){
  gaze(e)
  const k=max(e.shout,.32*e.alarm,e.inhale*.84,b.signal>=0?.79:0)
  lower.rotation.x=.055+.67*k+.04*sin(e.t*4.5)
  curl.rotation.x=.051*cos(e.t*5.13)-.12*k
  curl.rotation.z=.038*sin(e.t*3.9)
  pearl.position.set(0,-.512-.132*k,.995)
  pearl.scale.setScalar(.161*k*(1+.116*sin(15*e.t)))
  pearl.material.color.setRGB(6,b.nightmare?.06:2.47,.15)
 }
 const body=spine(root,mat)
 const projectile=models.make(4)
 root.add(projectile)
 const lamps=Array.from({length:3},()=>{
  const lamp=new T.Group()
  const trim=sculpture()
  for(let j=-1;j<=1;j+=2){
   trim.oval([0,j*.27,0],[.115,.042,.115],ink)
   trim.oval([0,j*.254,0],[.13,.023,.13],gold)
  }
  for(let j=-3;j<=3;j++){
   const w=.189*sqrt(1-(j/4.5)**2)
   trim.oval([0,j*.063,0],[w,.004,w],crimson)
  }
  trim.oval([0,-.345,0],[.03,.08,.03],rose)
  const bulb=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshBasicMaterial())
  bulb.scale.set(.186,.285,.186)
  lamp.add(bulb,new T.Mesh(trim.geometry(),mat))
  root.add(lamp)
  return {lamp,bulb}
 })
 return {skull,body,projectile,lamps,animate}
}
const greenGold=[.91,.67,.062]

function splash(root){
 const ripple=new T.Mesh(new T.PlaneGeometry(1,1,256,14),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{radius:{value:1},age:{value:0}},
  vertexShader:`
   uniform float radius,age;
   varying float phase,level,span;
   void main(){
    float a=uv.x*6.283185;
    float h=uv.y*2.-1.;
    span=h;
    level=pow(.5+.5*cos(h*3.14159),1.7);
    float r=radius+h*.31+.07*level+.033*sin(a*16.+age*7.)+.029*sin(a*22.-age*12.);
    float height=(.23+.077*exp(-age*4.))*(1.+.32*sin(a*14.+age*17.)+.11*cos(a*35.));
    phase=a;
    vec3 q=vec3(r*sin(a),.016+height*level,r*cos(a));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
   }`,
  fragmentShader:`
   uniform float age;
   varying float phase,level,span;
   void main(){
    float sparkle=sin(86.*phase+age*17.+level*7.)*cos(157.*phase+age*23.+level*4.);
    float crest=smoothstep(.84,.998,level+.20*sparkle);
    float line=abs(span-.68+.037*sin(phase*31.+age*17.)+.035*sparkle);
    float glint=1.-smoothstep(.009,.049,line);
    vec3 color=mix(vec3(.025,.095,.19),vec3(.31,.73,1.22),level);
    color+=vec3(.39,.71,.89)*smoothstep(.24,.9,sparkle)*level;
    color+=vec3(3.45,1.28,.28)*(crest+glint);
    float opacity=.67*level+.35*crest+.6*glint;
    gl_FragColor=vec4(color,(1.-smoothstep(.84,1.,age))*opacity);
   }`
 }))
 ripple.frustumCulled=false
 ripple.renderOrder=13
 root.add(ripple)
 return ripple
}

function halo(root){
 const circle=new T.Mesh(new T.PlaneGeometry(2.15,2.15),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{p:{value:0}},
  vertexShader:`
   varying vec2 U;
   void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 U;
   uniform float p;
   void main(){
    float r=length(U);
    float d=abs(r-.9);
    float arc=atan(U.y,U.x);
    float pulse=.84+.16*sin(4.*arc-p*9.);
    float k=exp(-d*19.)*.45+(1.-smoothstep(.006,.023,d))*1.9;
    k+=(1.-smoothstep(.001,.006,abs(r-.962)))*.35;
    gl_FragColor=vec4(vec3(1.95,.88,.11)*k*pulse,1.);
   }`
 }))
 circle.renderOrder=14
 root.add(circle)
 return circle
}

function roadWave(root){
 const ripple=splash(root)
 const beads=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),132)
 beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
 beads.frustumCulled=false
 const bead=new T.Object3D(),tone=new T.Color()
 for(let i=0;i<beads.count;i++){
  if(i%4===0)tone.setRGB(2.7,1.19,.23)
  else tone.setRGB(.68,1.28,1.78)
  beads.setColorAt(i,tone)
 }
 root.add(beads)
 return (state,sx,dist,scale)=>{
  ripple.visible=beads.visible=state.phase==='wave'&&state.move==='wave'
  if(!ripple.visible)return
  const p=state.p
  // The leading crest crosses the player's feet on the gameplay sample.
  const r=mix(scale*1.09,Math.hypot(sx,dist),p/.72)
  ripple.position.set(sx,0,-dist)
  ripple.material.uniforms.radius.value=r
  ripple.material.uniforms.age.value=p
  for(let i=0;i<beads.count;i++){
   const a=i*2.399963
   const q=(p*3+(i*.234)%1)%1
   const d=r+.36*sin(i*12)+.29*q
   bead.position.set(sx+d*sin(a),.035+q*(1-q)*(1.1+1.4*(.5+.5*cos(i*13))+.98*(1-p)),d*cos(a)-dist)
   const size=.024*(.65+.4*cos(i))*sin(PI*q)*(1-smooth((p-.74)*4))
   bead.scale.set(size,2.35*size,size)
   bead.rotation.set(cos(a)*(q-.5),0,-sin(a)*(q-.5))
   bead.updateMatrix()
   beads.setMatrixAt(i,bead.matrix)
  }
  beads.instanceMatrix.needsUpdate=true
 }
}

// Previews use the very same rig as the encounter. Progress follows distance,
// so stopping on the pass holds the spirit in view without freezing its face.
function teaser(stats,distance,time){
 if(!stats||stats.free||stats.dead||stats.shrine)return null
 const index=stats.defeated+1,gap=index*interval-distance
 if(!(gap<88&&gap>61))return null
 return {phase:'preview',age:time,p:(88-gap)/27,kind:guardianAt(index),
  nightmare:index>guardianKinds.length,maxHp:6,hp:6,stage:1,fury:0,signal:-1,dir:0,move:''}
}
export function guardians({scene,camera},models){
 const root=new T.Group(),sky=new T.Group()
 root.add(sky)
 root.visible=false
 scene.add(root)
 const flash={value:0},night={value:0},mat=glaze(flash,night)
 const melonRig=melon(root,mat,flash,night)
 const dragonRig=pitaya(sky,mat,models)
 const {skull,body,projectile,lamps}=dragonRig
 root.add(projectile,...lamps.map(l=>l.lamp))
 const ring=halo(root),ripple=roadWave(root),attacks=hazards(root,mat,models)
 const shatter=fragments(root)
 const rigs={daruma:melonRig}
 sky.visible=melonRig.group.visible=false
 let last
 function update(state,player,clock,stats){
  if(!state)state=teaser(stats,player.distance,clock)
  root.visible=!!state
  if(!state)return
  const {kind,hp,phase,p,signal,age:t,move,dir,fury=0}=state
  const dragon=kind==='dragon',warn=phase==='warn',wave=phase==='wave'
  const strike=phase==='strike',hit=phase==='hit',win=phase==='win',preview=phase==='preview'
  const intro=phase==='intro'?1-smooth(p):0
  const lantern=move==='lantern',pain=hit&&state.landed!==false
  const recoil=pain?sin(PI*p)*(1-p)*1.8:0
  const appear=preview?smooth(5*p)*smooth((1-p)*5):(1-intro)*(win?1-smooth((p-.19)*2):1)
  const aspect=camera.aspect,view=Math.tan(camera.fov*PI/360)/.75
  const scale=min(1.07,view,view*min(1,aspect/.73))
  const width=min(1,aspect*.97*view)
  const turn=heading(player.s)
  root.position.copy(camera.position);root.position.y=0;root.rotation.y=-turn
  // Keep the guardian in the open lane even if a player arrived on the shoulder.
  const local=point(player.s+4.5,0).sub(root.position)
  const lane=local.x*cos(turn)+local.z*sin(turn)
  const x=lane*(.17+.52*smooth((abs(lane)-.57)/1.75))*min(1,aspect)
  const offset=-player.u
  const look=expression(state,player.u*.34,.57*player.lift-.4*player.duck)
  if(last)last.visible=false
  if(!dragon&&!rigs[kind]){
   rigs[kind]=court(kind,mat)
   root.add(rigs[kind].group)
  }
  const rig=dragon?dragonRig:rigs[kind]
  const actor=dragon?skull:rig.group
  last=dragon?sky:actor;last.visible=true
  ring.visible=strike&&p>=.25&&p<=.88
  ring.material.uniforms.p.value=p
  flash.value=((pain||win)?(1-smooth(p*4))*.74:0)+.22*fury
  night.value=state.nightmare?1:0
  if(kind==='daruma'){
   rig.skin.uniforms.damage.value=state.maxHp-hp
   rig.mask.paint(look,state.nightmare)
  }else rig.animate(look,state)
  attacks(state,offset,x,scale)
  ripple(state,x,4.43,scale)
  if(!dragon){
   const daruma=kind==='daruma'
   const approach=lantern?0:strike?smooth(p*3.5):hit?1-smooth(p*2):win?1:0
   const leap=warn&&move==='wave'?sin(PI*p):0
   const settle=wave&&move==='wave'?sin(p*23)*Math.exp(-p*12):0
   const radius=scale*(daruma?1.21:kind==='hydra'?.974:kind==='emperor'?1:1.06)
   const stretch=1+.11*leap-.22*settle-.073*look.inhale+.054*look.lunge
   const dist=4.43+3.6*intro-1.35*approach+.61*recoil
   const base=daruma?radius+.33*max(0,1.53-radius):1.51+.081*sin(2.74*t)
   const y=base+radius*(stretch-1)+.69*leap+intro*1.63+approach*(1.56-base)+.14*fury
   const sx=x*(1-.64*approach)
   actor.position.set(sx,y,-dist)
   actor.scale.set(radius/stretch,radius*stretch,radius)
   actor.scale.multiplyScalar(appear)
   actor.rotation.set(.075*sin(2*t)-.11*leap-.19*look.shout+.13*look.inhale,
    -.093*sin(t)-Math.atan2(sx,dist),-.04*cos(t*3)+intro*2.6+recoil*.29+.055*fury*sin(t*34))
   if(move==='rush'&&(warn||wave)){
    // A rolling charge passes beside the safe lane, then recoils to centre.
    const roll=wave?smooth(p/.72):0,back=wave?smooth((p-.72)/.28):0
    const lock=(warn?smooth(p):1)*(1-back)
    actor.position.x=mix(x,offset-dir*1.04,lock)
    actor.position.z=mix(-dist,.07,roll-back)
    actor.rotation.x+=PI*2*roll
    actor.scale.multiplyScalar(1-.27*roll*(1-back))
   }
   if(win){
    actor.position.y+=.79*sin(p*PI*1.65)-2*p*p
    actor.rotation.z+=2.71*p*p
   }
   if(preview){
    actor.position.set(width*1.24*sin(TAU*p),3.97+.49*sin(t*2.2),-10.42+1.7*sin(PI*p))
    actor.rotation.x=.12
    actor.scale.multiplyScalar(.86)
   }
   if(ring.visible&&!lantern){
    ring.position.copy(actor.position)
    ring.scale.setScalar(radius*(1.36-.19*p))
   }
  }else{
   const z=4.75+intro*4.2
   const lift=win?smooth(p)*6:0
   const faceX=x-width*(1.26+.26*cos(t*1.47)+.42*intro)
   const faceY=1.6+scale*(.27+.225*sin(2.3*t))+.47*intro+lift
   skull.position.set(faceX,faceY,-z-.62*recoil)
   skull.rotation.set(.01+.09*cos(2.3*t)-.21*look.shout,.19+.18*sin(t*1.47),.14*sin(t*.98)+recoil*.36)
   skull.scale.setScalar(.94*scale*appear)
   if(preview){
    skull.position.set(width*(3.6-9*p),4.31+.578*sin(PI*p*2),-9.03+.7*sin(PI*p))
    skull.rotation.y=-1.22
   }
   const fly=move==='flight'&&(warn||wave)
   const dive=fly&&wave?smooth(p/.72)-smooth((p-.72)/.28):0
   if(fly){
    const lock=warn?smooth(p):1-smooth((p-.72)/.28)
    skull.position.x=mix(faceX,offset-dir*1.18,lock)
    skull.position.y=mix(faceY,dir?1.67:2.62,lock)+.29*sin(lock*PI)
    skull.position.z+=dive*4.82
    skull.rotation.y*=1-lock
    skull.rotation.z+=.38*lock*dir
    skull.scale.multiplyScalar(1-.201*dive)
   }
   body(skull.position,t,width,scale*appear,preview,dive)
  }
  shatter(state,actor.position.x,scale)
  lamps.forEach(({lamp,bulb},i)=>{
   lamp.visible=lantern&&!win
   if(!lamp.visible)return
   const active=i===signal
   lamp.position.set(x+(i-1)*.71*scale,1.58+1.62*scale+.04*sin(t*2+i),-4.16)
   lamp.rotation.z=.12*sin(2.46*t+i)
   lamp.scale.setScalar(scale*appear*(active?1.30:1))
   if(active)bulb.material.color.setRGB(6,2.82,.28)
   else bulb.material.color.setRGB(.66,.028,.007)
  })
  projectile.visible=lantern&&strike
  if(projectile.visible){
   const k=1-smooth(p*2.24)
   const pos=actor.position
   projectile.position.set(mix(x*.27,pos.x,k),mix(1.60,pos.y,k)+.12*sin(PI*p),-mix(1.72,-pos.z-.71,(1-p)**1.2))
   projectile.rotation.set(p*4.24,2.5*p,.57)
   projectile.scale.setScalar((.58+.12*sin(PI*p))*scale*smooth(p*5))
   ring.position.copy(projectile.position)
   ring.scale.setScalar(.96*scale)
  }
 }
 return {update}
}
