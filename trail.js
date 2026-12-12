import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {heading,point,shoulder} from './course.js'
import {common} from './shaders.js'

const {PI,sin,cos,abs,min,max}=Math
const course=['jump','duck','rocks','water','fox','jump','duck','rocks','water','jump','fox','duck']
const lead={jump:.52,duck:.95,fox:1.25,rocks:1.25,water:1.25}
const spacing=22/3
const foxLane=(offset,side)=>side*1.12*cos(PI*offset/spacing)

function station(i,seed){
 const kind=course[i%course.length]
 // Mirror the safe lanes and stagger the stations for today's course.
 const code=seed?Math.imul(seed+i,0x9e3779b1)>>>0:0
 const side=(kind==='water'?-1:1)*(i%course.length>=6?-1:1)*(code>>>31?-1:1)
 let at=217*Math.floor(i/2)+(i%2?146:80)+(seed?((code>>>12)%13)-6:0)
 // Keep the full width of both lanes visible, including far enough into
 // the run for these encounters to drift out of sync with the lay-bys.
 while(shoulder(at+1)>.01)at++
 return {kind,at,side,done:false,cued:false,secret:false,waypoint:1}
}

// Advance a one-way checkpoint cursor, even if the player turns around.
// World space uses s=1 for the starting line. Only forward crossings count.
export function trail(api){
 const art=api.scene&&api.world?.solid?scenery(api):null
 let index,mark,clock,last,furthest,idle,busy,now,seed
 function hide(){
  art?.hide()
  busy=now=false
 }
 function reset(day=0){
  seed=day
  hide()
  index=clock=last=furthest=idle=0
  mark=station(index,seed)
 }
 function update(dt,player,events){
  const pos=player.s==null?player.distance:player.s-1
  const speed=dt>0?(pos-last)/dt:0
  clock+=dt
  idle=pos>furthest&&speed>.1?0:idle+dt
  furthest=max(pos,furthest)
  last=pos
  if(pos>mark.at+(mark.secret?24:2)){
   // Fast-forward on a distant restart without processing missed stations.
   index=max(index+1,2*Math.floor((pos-2)/217))
   mark=station(index,seed)
   while(pos>mark.at+2)mark=station(++index,seed)
  }
  const {at,kind,side}=mark,gap=at-pos
  if(gap>34){hide();return ''}
  busy=idle<1.3&&gap<=15.5&&(!mark.done||mark.secret||gap>-.9)
  // Crouching slows the runner. Keep the cue lit while holding the pose.
  const ducking=kind==='duck'&&mark.cued&&player.duck>.12&&gap<9
  now=!mark.done&&gap>0&&(ducking||gap<=max(.45,min(9,speed)*lead[kind]))
  if(now&&!mark.cued){
   mark.cued=true
   events.cue(kind)
  }
  if(!mark.done&&gap<=0&&dt>0){
   mark.done=true
   if(kind==='fox'){
    if(side*player.u>=.28){mark.secret=true;events.fox()}
   }else{
    const safe=kind==='jump'?player.lift>=.21:
     kind==='duck'?player.duck>=.48&&player.lift<.08:
     side*player.u>=.28
    if(!safe)events.damage()
    else{
     events.reward(500)
     if(kind==='jump'&&abs(player.u)<=1.1)events.yuzu()
    }
   }
  }
  if(mark.secret&&mark.waypoint<=3&&-gap>=spacing*mark.waypoint){
   const offset=spacing*mark.waypoint++
   if(abs(player.u-foxLane(offset,side))<1.05)events.reward(300)
  }
  art?.draw(mark,gap,clock,now)
  if(mark.secret&&mark.waypoint<=3)return 'secret'
  if(mark.done||gap>10.5)return ''
  return kind==='duck'||kind==='jump'?kind:kind+(side>0?'Right':'Left')
 }
 reset()
 return {reset,update,hide,get busy(){return busy},get now(){return now}}
}


// Merge each finish into one draw call. All models live in checkpoint-local
// coordinates and are reused, so the trail doesn't grow with a long run.
const v=(...p)=>new T.Vector3(...p)
const orient=(a,b)=>new T.Quaternion().setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize())
function batch(parent){
 const bins=new Map()
 function add(g,m){
  if(!bins.has(m))bins.set(m,[])
  bins.get(m).push(g.index?g.toNonIndexed():g)
 }
 function ell(m,x,y,z,w,h,d,angle=0,k=9){
  add(new T.SphereGeometry(1,k,Math.max(5,k-2)).scale(w,h,d).rotateZ(angle).translate(x,y,z),m)
 }
 function twig(m,a,b,r,r2=r,k=8){
  const g=new T.CylinderGeometry(r2,r,a.distanceTo(b),k)
  g.applyQuaternion(orient(a,b)).translate(...a.clone().lerp(b,.5))
  add(g,m)
 }
 function finish(){
  for(const [mat,gs] of bins)parent.add(new T.Mesh(mergeGeometries(gs),mat))
 }
 return {add,ell,twig,finish}
}

function wood(group,low,m){
 const {add,ell,twig,finish}=batch(group)
 const center=x=>low?.176+.016*sin(3*x):1.553+.042*x*x-.025*x
 const radius=x=>low?.194-.013*x:.159-.015*x
 const trunk=new T.CylinderGeometry(1,1,5.48,23,49,true).rotateZ(-PI/2)
 const {position:p,uv}=trunk.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,z)
  const r=radius(x)*(1+.044*sin(9*a+x)+.022*cos(13*a-x*2)+.031*sin(6*x-5*a))
  const end=low?x:x*(1+.33*(x/2.74)**8)
  p.setXYZ(i,end+.17*sin(a*6)*(x/2.74)**12,center(end)+r*y,z*r)
  uv.setXY(i,uv.getX(i)*.87,uv.getY(i)*3.7)
 }
 trunk.computeVertexNormals()
 add(trunk,m.bark)
 for(let i=0;i<70;i++){
  const x=2.36*sin(i*17.31),a=.4*sin(7.13*i)
  ell(m.moss,x,center(x)+radius(x)*cos(a),radius(x)*sin(a),.09+.055*sin(i),.017+.014*cos(9*i),.052+.038*sin(i*19),a*.17,6)
 }
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const x=side*(1.91+j*.095)
   const a=v(x,center(x),.04),b=v(x+.29*side,center(x)+.33+.22*sin(j*17),.26*cos(j*3))
   twig(m.bark,a,b,.063,.013)
   twig(m.bark,b,b.clone().add(v(.06*side,.14,-.08)),.017,.005)
   if(!low)for(let k=-2;k<=2;k++)ell(m.moss,b.x+k*.08,b.y+.12*cos(k),b.z+.1*sin(j),.046,.16,.022,-.54*k)
  }
  // Two woven warning bows. Their loose tails point down in the rain.
  const x=side*1.44,y=center(x),r=radius(x)+.032
  function wrap(dx,w,mat,offset){
   add(new T.CylinderGeometry(r+offset,r+offset,w,22,1,true).rotateZ(-PI/2).translate(x+dx,y,0),mat)
  }
  wrap(0,.225,m.red,0)
  for(const s of [-1,1]){
   wrap(s*.079,.029,m.white,.005)
   const h=low?.19:.24
   twig(m.red,v(x,y,r),v(x+.09*s,y-h,r+.051),.036,.065)
   twig(m.white,v(x,y,r+.035),v(x+.09*s,y-h,r+.11),.008,.019)
   const bow=new T.TorusGeometry(.076,.024,6,20)
   bow.scale(.8,1.37,.76).rotateZ(-s*.8).translate(x+s*.07,y+.073,r+.026)
   add(bow,m.red)
  }
  ell(m.white,x,y,r+.047,.069,.049,.04)
  ell(m.red,x,y,r+.064,.042,.054,.03)
 }
 finish()
}

function citrus(group,world,m){
 const g=new T.SphereGeometry(.187,40,28).scale(1,.93,1)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
  const r=1+.026*sin(Math.atan2(z,x)*9)+.014*cos(x*109+y*157)
  p.setXYZ(i,x*r,y*(1-.1*(y/.174)**10),z*r)
 }
 g.computeVertexNormals()
 const mat=world.material(`
 varying vec2 st;varying vec3 n,P;
 void main(){
  st=uv;
  n=mat3(modelMatrix)*normal;
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,common+`
 varying vec2 st;varying vec3 n,P;
 void main(){
  vec3 N=normalize(n),V=normalize(cameraPosition-P);
  float peel=n2(st*vec2(167.,99.));
  float rim=1.-sat(dot(N,V)),top=smoothstep(-.7,.98,N.y);
  vec3 c=mix(vec3(.95,.183,.008),vec3(4.6,2.28,.075),top*top);
  c*=.72+.42*peel;
  c+=vec3(4.,1.67,.09)*rim*rim;
  c+=vec3(1.,.85,.36)*smoothstep(.74,.97,peel)*(1.+top*3.);
  gl_FragColor=vec4(mist(P,c),1.);
 }`)
 group.add(new T.Mesh(g,mat))
 const {ell,twig,finish}=batch(group)
 twig(m.stem,v(0,.147,0),v(.023,.21,0),.009,.005)
 ell(m.leaf,.112,.218,.003,.105,.035,.021,.16)
 twig(m.stem,v(.023,.21,.02),v(.195,.233,.022),.004,.001)
 finish()
}

function rocks(group,m){
 const {add,twig,finish}=batch(group)
 for(let j=0;j<35;j++){
  const x=j<4?-1.97+j*.529:-1.09+1.29*sin(j*18.13)
  const z=j<4?.13*cos(j*1.86):.81*cos(j*29.74)
  const size=j<4?.39-.068*x:.104+.067*sin(j*17.3)
  const g=new T.DodecahedronGeometry(size,1)
  const p=g.attributes.position
  for(let n=0;n<p.count;n++)p.setX(n,p.getX(n)+.13*size*sin(12*p.getY(n)+4*p.getZ(n)))
  g.rotateZ(j*2.9).rotateX(j*14).scale(.96,.93+.25*cos(j),1.15).translate(x,j<4?size*.33:.02,z)
  g.computeVertexNormals()
  add(g,m.rock)
 }
 for(const x of [-1.9,-.13]){
  const a=v(x,.03,.75),b=v(x+.11,.77,.75)
  for(let i=0;i<6;i++){
   twig(i%2?m.red:m.white,a.clone().lerp(b,i/6),a.clone().lerp(b,(i+1)/6),.046)
  }
  twig(m.glow,b,b.clone().add(v(0,.085,0)),.054)
 }
 finish()
}

// A sheet of runoff with a luminous broken foam line on its safe edge.
function flood(group,world){
 const mat=world.material(`
 varying vec2 local;varying vec3 P;
 void main(){
  local=uv;
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,common+`
 varying vec2 local;varying vec3 P;
 void main(){
  vec2 u=local;
  vec2 a=P.xz*3.2;
  float noise=fb(a+time*vec2(.43,1.5));
  float wave=fb(1.25*a+vec2(.22*time,-1.88*time)+noise);
  float rim=abs(2.*u.y-1.)+pow(u.x,7.)*.83;
  float bank=(1.-rim)*.38+.35*(noise-.5);
  if(bank<0.)discard;
  float foam=1.-smoothstep(.008,.088,bank);
  float troughs=smoothstep(.56,.7,wave)*smoothstep(.35,.65,noise);
  vec3 col=mix(vec3(.008,.061,.21),vec3(.007,.42,.56),wave);
  col+=vec3(.39,.94,1.)*(foam*(.37+noise)+troughs*1.6);
  col+=vec3(.73,.84,1.)*smoothstep(.76,.88,wave);
  gl_FragColor=vec4(mist(P,col),.84);
 }`)
 mat.transparent=true;mat.depthWrite=false
 group.add(new T.Mesh(new T.PlaneGeometry(3.26,3.5).rotateX(-PI/2).translate(-1.18,.039,0),mat))
}

function kitsune(group,m){
 const {twig,ell,finish}=batch(group)
 const tails=[]
 ell(m.cream,0,.345,-.085,.155,.192,.306)
 ell(m.cream,0,.61,.184,.22,.207,.171)
 ell(m.cream,0,.531,.324,.1,.076,.091)
 ell(m.ink,0,.548,.405,.039,.027,.019)
 for(const side of [-1,1]){
  const tip=v(side*.204,.981,.15)
  twig(m.cream,v(side*.137,.733,.178),tip,.104,.015,5)
  twig(m.red,v(side*.145,.759,.23),v(side*.197,.933,.196),.056,.008,5)
  ell(m.cream,side*.136,.535,.196,.145,.062,.128,side*.37)
  ell(m.ink,side*.104,.626,.331,.053,.033,.013,side*.33)
  ell(m.glow,side*.104,.631,.342,.012,.019,.006)
  ell(m.red,side*.11,.682,.334,.071,.017,.009,side*.47)
  for(let i=0;i<2;i++){
   ell(m.red,side*.154,.568-.033*i,.313,.057,.011,.01,side*.36)
   twig(m.cream,v(side*.096,.26,.081-i*.34),v(side*.114,.029,.13-i*.42),.051,.028)
   ell(m.gold,side*.114,.037,.147-i*.42,.043,.033,.066)
  }
 }
 ell(m.red,0,.414,.15,.174,.058,.141)
 ell(m.glow,0,.365,.279,.036,.038,.034)
 finish()
 // Taper each tail from a warm gold root to a white, upturned tip.
 for(let j=-1;j<=1;j++){
  const tuft=new T.Group(),part=batch(tuft)
  const pos=t=>v(0,.31*sin(PI*t*.7)+.28*t,-.75*t)
  const width=t=>.012+.118*sin(PI*t)**.9
  for(let i=0;i<9;i++)part.twig(i<6?m.gold:m.cream,pos(i/9),pos((i+1)/9),width(i/9),width((i+1)/9))
  part.finish()
  tuft.position.set(0,.31,-.22)
  group.add(tuft);tails.push(tuft)
 }
 return t=>{
  tails.forEach((tail,i)=>{
   tail.rotation.z=(i-1)*.78+.15*sin(4*t+i)
   tail.rotation.x=.22+.11*sin(t*3+i)
  })
 }
}

function moonHare(group,m){
 const body=batch(group)
 const head=new T.Group(),eyes=new T.Group()
 const face=batch(head),gaze=batch(eyes),ears=[]
 head.position.set(0,.572,.073)
 eyes.position.set(0,.007,.173)
 group.add(head);head.add(eyes)
 // A white hare in a vermilion shrine bib. Its crescent, ear linings
 // and bright eye reflections stay legible against the night road.
 body.ell(m.snow,0,.28,-.055,.196,.222,.21,0,14)
 body.ell(m.snow,0,.266,-.274,.095,.098,.095)
 body.ell(m.red,0,.406,.02,.221,.067,.204)
 body.ell(m.red,0,.327,.146,.116,.118,.035)
 body.ell(m.gold,0,.305,.181,.048,.046,.033)
 body.ell(m.ink,0,.301,.211,.038,.005,.004)
 body.ell(m.glow,-.013,.325,.207,.01,.009,.006)
 face.ell(m.snow,0,0,0,.241,.211,.196,0,18)
 face.ell(m.ink,0,-.027,.206,.022,.014,.012)
 face.add(new T.TorusGeometry(.043,.011,7,19,PI*1.41)
  .rotateZ(.81*PI).rotateX(-.6).translate(0,.111,.168),m.glow)
 for(const side of [-1,1]){
  body.ell(m.snow,.143*side,.152,-.056,.112,.141,.155)
  body.ell(m.snow,.149*side,.052,.05,.078,.051,.138,-side*.1)
  body.ell(m.snow,.142*side,.287,.132,.048,.105,.05,-side*.29)
  face.ell(m.snow,.033*side,-.05,.178,.049,.035,.028)
  face.ell(m.rose,.149*side,-.04,.148,.044,.017,.007,side*.16)
  gaze.ell(m.ink,.107*side,0,0,.029,.04,.017)
  gaze.ell(m.snow,.107*side-.006,.015,.015,.009,.012,.005)
  const ear=new T.Group(),part=batch(ear)
  ear.position.set(.096*side,.151,-.025)
  head.add(ear);ears.push(ear)
  part.ell(m.snow,0,.15,0,.071,.208,.046,0,13)
  part.ell(m.rose,0,.16,.031,.044,.164,.019,0,13)
  part.finish()
 }
 body.finish();face.finish();gaze.finish()
 return (t,travel,side)=>{
  // Link the bound to distance. Pausing on a waypoint stops the hop,
  // while breathing, blinks and independent ear flicks continue.
  const arc=PI*((travel/2.05)%1),hop=sin(arc)**2
  group.position.y=.37*hop
  group.rotation.x=.14*sin(2*arc)
  group.scale.y=1+.052*hop+.014*sin(t*3.7)
  head.rotation.z=side*(.087+.054*sin(t*2.4))
  eyes.scale.y=1-.94*max(0,cos(2.21*t))**105
  ears.forEach((ear,i)=>{
   ear.rotation.z=(1-2*i)*(.28+.054*sin(4*t+i)+.24*max(0,sin(t*1.69+3*i))**14)
   ear.rotation.x=-.09+.082*cos(3*t+i)-.36*hop
  })
 }
}

function scenery(api){
 const {scene,world}=api
 const root=new T.Group(),fruit=new T.Group()
 const {solid}=world
 const m={
  bark:solid([1.74,1.48,1.27],.31,.48,'','bark'),
  moss:solid([.81,1.76,.47],.38,.31,'','rock'),
  rock:solid([1.1,1.25,1.37],.25,.69,'','rock'),
  red:solid([.94,.023,.014],.31,.28,'',null,.25),
  white:solid([1,.92,.77],.38,.31,'',null,.33),
  cream:solid([1,.84,.65],.3,.17,'',null,.88),
  snow:solid([.85,.91,1],.34,.18,'',null,.82),
  rose:solid([1,.15,.26],.32,.11,'',null,.64),
  ink:solid([.02,.018,.024],.32,.34),
  gold:solid([1,.46,.046],.22,.69,'',null,.68),
  glow:solid([1,.39,.032],.32,.1,'',null,6),
  leaf:solid([.31,.68,.04],.21,.72,'',null,.68),
  stem:solid([.38,.26,.037],.31,.36,'',null,.24)
 }
 const models={jump:new T.Group(),duck:new T.Group(),rocks:new T.Group(),water:new T.Group(),fox:new T.Group()}
 wood(models.jump,true,m)
 wood(models.duck,false,m)
 rocks(models.rocks,m)
 flood(models.water,world)
 citrus(fruit,world,m)
 // The guide is cosmetic. Both companions use the same UTC checkpoints,
 // collision test and reward path, including when switched mid-run.
 const foxGuide=new T.Group(),hareGuide=new T.Group()
 foxGuide.name='kitsune';hareGuide.name='moon-hare'
 models.fox.add(foxGuide,hareGuide)
 const swish=kitsune(foxGuide,m),hop=moonHare(hareGuide,m)
 models.jump.add(fruit)
 const shadowMat=world.material(`
 varying vec2 st;
 void main(){
  st=uv*2.-1.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,`
 varying vec2 st;
 void main(){
  gl_FragColor=vec4(.001,.003,.009,.68*(1.-smoothstep(.03,1.,dot(st,st))));
 }`)
 shadowMat.transparent=true
 shadowMat.depthWrite=false
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),shadowMat)
 // The guide arcs and fox lights fit in one instanced draw each frame.
 const dots=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial(),112)
 dots.instanceMatrix.setUsage(T.DynamicDrawUsage);dots.frustumCulled=false
 const bead=new T.Object3D()
 function dot(x,y,z,r){
  bead.position.set(x,y,z);bead.scale.setScalar(r);bead.updateMatrix()
  dots.setMatrixAt(dots.count++,bead.matrix)
 }
 root.add(...Object.values(models),shadow,dots)
 scene.add(root);root.visible=false
 function hide(){root.visible=false}
 function draw(mark,gap,t,now){
  const {at,kind,side,secret,done}=mark,s=at+1
  const fox=kind==='fox'
  if((fox&&done&&!secret)||(gap<.25&&kind==='duck')||(secret&&mark.waypoint>3))return hide()
  root.visible=true
  for(const [key,model] of Object.entries(models))model.visible=kind===key
  const model=models[kind]
  const angle=-heading(s)
  if(!fox){
   model.position.copy(point(s))
   model.rotation.y=angle+(side<0&&(kind==='rocks'||kind==='water')?PI:0)
  }
  shadow.visible=kind!=='water'&&kind!=='duck'
  shadow.rotation.y=angle
  shadow.position.copy(point(s,kind==='rocks'?-1.15*side:0,.011))
  shadow.scale.set(6,1,.84)
  dots.count=0
  const boost=now?1.6+.3*sin(t*19):1
  dots.material.color.setRGB(9*boost,3.72*boost,.4)
  if(kind==='jump'||kind==='duck'){
   const low=kind==='jump'
   if(low){
    fruit.visible=gap>.48
    fruit.position.set(0,1.38+.06*sin(3*t),0)
    fruit.rotation.y=t*1.46
   }
   dots.position.copy(model.position);dots.rotation.y=angle
   if(gap>.5)for(let i=-14;i<=14;i++){
    const q=i/14
    if(low&&abs(q)<.12)continue
    const y=low?1.36-.9*q*q:.41+.43*q*q
    dot(q*1.42,y+.016*sin(i*.6-4*t),.26,.016*boost*(1+.2*sin(i*.31-t*7)))
   }
  }else if(fox){
   dots.position.set(0,0,0);dots.rotation.y=0
   const travel=secret?min(25,max(0,-gap+4*(1-Math.exp(gap*.92)))):0
   const hare=api.style?.friend==='hare'
   const u=foxLane(travel,side),bounce=abs(sin(8*t))
   const p=point(s+travel,u)
   model.position.copy(p)
   model.rotation.y=-heading(s+travel)-side*.19*sin(2*t)
   hareGuide.visible=hare;foxGuide.visible=!hare
   if(hare)hop(t,travel,side)
   else{
    model.position.y=secret?.32*bounce:.025*sin(4*t)+.035
    swish(t)
   }
   shadow.scale.set(1.36,1,1.58)
   shadow.position.copy(p);shadow.position.y=.01
   shadow.rotation.y=-heading(s+travel)
   if(hare)dots.material.color.setRGB(6.5,3.45,9)
   else dots.material.color.setRGB(3,6,8)
   const taps=secret?72:12
   for(let i=0;i<=taps;i++){
    const q=secret?i*22/72:i/4-3
    if(q+gap<.18)continue
    const lane=foxLane(max(q,0),side)
    const w=point(s+q,lane,.19+.066*sin(i+t*5))
    dot(w.x,w.y,w.z,.027+.009*cos(i-7*t))
   }
   if(secret)for(let i=mark.waypoint;i<=3;i++){
    const q=spacing*i
    for(let k=0;k<12;k++){
     const a=k*PI/6
     const w=point(s+q,foxLane(q,side)+.46*cos(a),.91+.46*sin(a))
     dot(w.x,w.y,w.z,.038)
    }
   }
  }else{
   if(kind==='rocks')shadow.scale.set(4.6,1,2.25)
   dots.position.copy(model.position);dots.rotation.y=angle
   dots.material.color.setRGB(4.2*boost,1.65*boost,.19)
   for(let i=-10;i<=10;i++){
    const z=i*.24
    dot(side*1.11,.17+.047*sin(i+t*6),z,.024*boost)
    if(i===-5||i===4)for(let j=1;j<=4;j++)for(const edge of [-1,1]){
     dot(side*1.11+.079*j*edge,.19,z+.095*j,.026)
    }
   }
  }
  dots.instanceMatrix.needsUpdate=true
 }
 return {draw,hide}
}
