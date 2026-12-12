import * as T from 'three'
import {sculpture,TAU,smooth,mix,gold,ink,crimson,lime,rose} from './guardian-art.js'
import {cast} from './guardian-court.js'

const {sin,cos,PI,min}=Math
const ice=[.33,1.24,2.6],plum=[.23,.013,.42],jade=[.042,2.2,1.15]
const hues={ice,heads:jade,crown:gold,rush:[2.5,.21,.061],seeds:[2.5,.21,.061],flight:[2.54,.013,.615]}

// Only mark the dangerous lane. Arrows travel towards the approaching player.
// A single, softly emissive strip remains readable on a bright wet road.
function omen(root){
 const mark=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{tone:{value:new T.Color()},age:{value:0},power:{value:0}},
  vertexShader:`
   varying vec2 U;
   void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 U;
   uniform vec3 tone;
   uniform float age,power;
   void main(){
    float x=abs(U.x*2.-1.);
    float edge=1.-smoothstep(.003,.052,abs(x-.94));
    float wave=fract(U.y*4.-x*.36+age*1.84);
    float arrow=(1.-smoothstep(.016,.09,abs(wave-.5)))*(1.-smoothstep(.45,.71,x));
    float f=smoothstep(0.,.24,U.y)*(1.-smoothstep(.69,1.,U.y));
    gl_FragColor=vec4(tone,power*f*(.08+.66*edge+.46*arrow));
   }`
 }))
 mark.rotation.x=-PI/2
 root.add(mark)
 return mark
}

function corona(root,mat){
 const s=sculpture()
 s.band([0,0,0],.897,.079,gold,PI/2)
 s.band([0,.11,0],.81,.022,[3.37,.99,.076],PI/2)
 s.band([0,0,0],.79,.086,crimson,PI/2)
 for(let i=0;i<16;i++){
  const a=TAU*i/16,c=cos(a),q=sin(a)
  s.gem([q*.88,.052,c*.88],[.118,.074,i%2?.283:.469],i%2?gold:[2.3,.86,.091],0,a)
  s.gem([q*.855,.131,c*.855],[.082,.073,.104],crimson,0,a)
 }
 return cast(root,s,mat)
}
function grape(root,mat){
 const s=sculpture()
 s.oval([0,0,0],[.49,.52,.51],plum)
 s.oval([0,-.205,.423],[.168,.102,.038],ink)
 for(const a of [-1,1]){
  s.curl([[a*.29,.13,.06],[a*.42,.37,.14],[a*.56,.634,.117]],.163,[1.13,.38,1.45])
  s.oval([a*.19,.056,.442],[.189,.087,.069],ink,.48*a,.39*a)
  s.oval([a*.19,.057,.476],[.134,.056,.058],jade,.48*a,.39*a)
  s.gem([a*.115,-.21,.472],[.032,.077,.041],gold)
  s.leaf([[0,.428,0],[a*.1,.54,0],[a*.24,.58,.078],[a*.38,.52,.127]],.081,[0,1,0],plum,lime)
 }
 for(let i=0;i<5;i++)s.oval([.11*sin(i),.16*cos(i),-.4-.29*i],[.37-.06*i,.35-.05*i,.374],i%2?jade:plum)
 return cast(root,s,mat)
}

// Geometry is shared between stages, including the Emperor's reprises.
// The head of each moving hazard reaches the camera plane at wave.p = .72.
export function hazards(root,mat,models){
 const mark=omen(root),disc=corona(root,mat),snake=grape(root,mat)
 const seeds=Array.from({length:7},()=>{
  const part=models.make(0)
  root.add(part)
  return part
 })
 const quartz=sculpture()
 quartz.gem([0,0,0],[1,1,1],(u,v)=>[.038+v*v*.55,.221+.951*v,.617+1.48*v])
 quartz.gem([.61,-.234,.018],[.44,.835,.57],[.17,.66,1.03],-.25)
 quartz.gem([-.531,-.11,.391],[.484,.713,.48],[.58,1.23,1.93],.21)
 const field=new T.InstancedMesh(quartz.geometry(),mat,63)
 const shard=new T.Object3D()
 field.instanceMatrix.setUsage(T.DynamicDrawUsage)
 field.frustumCulled=false
 root.add(field)
 return function update(b,offset,x,scale){
  const {phase,move,p,action,dir,age:t}=b
  const warn=phase==='warn',wave=phase==='wave',active=wave||warn
  const foe=offset-dir*.96
  const q=wave?p/.72:0
  const grow=(warn?smooth(p*2):1)*(wave?1-smooth((p-.73)*4):1)
  const z=-3.52*(1-q)
  const high=action==='duck'
  mark.visible=active&&!!hues[move]
  if(mark.visible){
   mark.position.set(foe,.023,-2.57)
   mark.scale.set(dir?2.35:4.27,5.92,1)
   const u=mark.material.uniforms
   u.tone.value.setRGB(...hues[move])
   u.age.value=t;u.power.value=grow
  }
  field.visible=active&&move==='ice'&&grow>.003
  disc.visible=active&&move==='crown'
  snake.visible=active&&move==='heads'
  if(field.visible){
   for(let i=0;i<field.count;i++){
    const k=i%7,r=Math.floor(i/7),near=r/8
    const h=(.27+1.16*(.5+.5*cos(i*3.711)))*grow
    const size=warn?.066+.13*p:smooth((q-near+.153)*6.4)*(1-.77*smooth((q-near-.21)*4))
    const height=h*(.1+.9*size)
    shard.position.set(foe+(k-3)*.292+.08*sin(i*2.49),height*.27,(near-1)*4.14+.16*cos(i*4))
    shard.rotation.set(.26+.37*sin(i*1.34),i,.24*cos(i*1.76))
    shard.scale.set(.093+.13*size,height,.14+.15*size)
    shard.updateMatrix()
    field.setMatrixAt(i,shard.matrix)
   }
   field.instanceMatrix.needsUpdate=true
  }
  if(disc.visible){
   const y=high?1.74:.244
   disc.position.set(mix(x,offset,smooth(q)),y+grow*.054*sin(t*8),z)
   disc.rotation.set(.073*cos(t*9),t*10,.065*sin(t*7))
   disc.scale.setScalar(grow*mix(.78,1.24,smooth(q)))
  }
  if(snake.visible){
   const r=smooth(min(1,q*1.8))
   snake.position.set(mix(x-dir*.71*scale,foe,r)+.12*sin(t*7),high?1.78:1.32+.22*cos(t*6),z)
   snake.rotation.set(.23*sin(t*6),.188*cos(t*7),.29*sin(t*8))
   snake.scale.setScalar(grow*(high?.79:1.04))
  }
  seeds.forEach((m,i)=>{
   m.visible=active&&move==='seeds'
   if(!m.visible)return
   const a=i-3
   m.position.set(mix(x,offset,smooth(q))+a*(.389+.27*smooth(q)),1.72+.091*sin(4*a+t*7),z-.047*a*a)
   m.scale.setScalar((.221+.046*cos(t*5+a))*grow)
   m.rotation.set(t*5.7+i,.77*i,.3*a)
  })
 }
}

// A short outward pulse on a phase change. On victory fragments tumble
// through the rain, hitting the road before the shrine appears.
const colors={
 daruma:[lime,[2.3,.086,.116]],dragon:[rose,lime],oni:[ice,[.58,2,.067]],
 shogun:[gold,[1.55,.051,.009]],hydra:[jade,[1.04,.047,2.62]],emperor:[[2.81,.014,.066],gold]
}
export function fragments(root){
 const stars=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),116)
 const node=new T.Object3D(),tint=new T.Color()
 stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
 stars.frustumCulled=false
 root.add(stars)
 let last
 return (state,x,scale)=>{
  const victory=state.phase==='win'
  const f=victory?state.p:1-state.fury
  stars.visible=f>=0&&f<1
  if(!stars.visible)return
  if(state.kind!==last){
   last=state.kind
   for(let i=0;i<stars.instanceMatrix.count;i++){
    tint.setRGB(...(i%5?colors[last][i%2]:[3.45,1.98,.36]))
    stars.setColorAt(i,tint)
   }
   stars.instanceColor.needsUpdate=true
  }
  const life=1-smooth((f-.69)*3.23)
  const burst=1-(1-f)**3
  stars.count=victory?116:57
  for(let i=0;i<stars.count;i++){
   const a=i*2.399963,rand=.5+.5*sin(i*14.466)
   const r=scale*(victory?.34+burst*(1.12+rand*2.15):.84+burst*(.56+rand))
   const size=scale*life*(.019+.042*rand)*(victory?1:.48)
   const y=1.51+r*sin(a)+(victory?f*(3.1+2.66*cos(i*9))-f*f*11:.29*f)
   node.position.set(x+r*cos(a),y>.03?y:.03-.22*y,-(victory?3.31:4.39)+.76*sin(i*17)*burst)
   node.rotation.set(3*f+i,a+f*8,PI*.5+a+(victory?f*11:0))
   node.scale.set(size,size*(victory?2.21:5.51-3*f),size)
   node.updateMatrix()
   stars.setMatrixAt(i,node.matrix)
  }
  stars.instanceMatrix.needsUpdate=true
 }
}
