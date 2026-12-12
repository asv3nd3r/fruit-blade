import * as T from 'three'

export const impactAt=.42, releaseAt=.59, fadeAt=1.54
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

export function burstPose({burstAge:t,phase}){
 if(t<0||t>=releaseAt)return phase
 // Draw back, hang for the crossing trails, then follow through on the beat.
 return .158*smooth(t/.18)+.842*smooth((t-impactAt+.09)/(releaseAt-impactAt+.09))
}

// A cupped cherry petal with a notch at the tip and a fold along its spine.
function petal(){
 const geo=new T.PlaneGeometry(2,2,10,8)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),u=(y+1)*.5
  const span=.72*Math.sqrt(Math.max(.001,1-y*y))*(.68+.54*u)
  p.setXYZ(i,x*span,y-Math.pow(u,5)*.21*Math.exp(-44*x*x),
   .23*x*x+.17*y*y-.055*Math.abs(x)+.12*x*y)
 }
 return geo
}

export function sakuraEffect(scene,camera,G){
 const params=G.sakura.value,lines=G.cuts.value
 const mat=new T.ShaderMaterial({
  uniforms:{sakura:G.sakura},
  side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
  vertexShader:`
   uniform vec4 sakura;
   varying vec3 tint;
   void main(){
    vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
    vec3 n=normalize(mat3(modelViewMatrix*instanceMatrix)*vec3(-position.x*.48,-position.y*.31,1.));
    float light=.64+.65*abs(dot(n,normalize(vec3(.24,.74,.64))));
    tint=mix(instanceColor,vec3(2.1,1.08,1.28),smoothstep(.28,1.,uv.y)*.66)*light;
    if(sakura.w>.5)tint=vec3(tint.r,tint.r*.55+.2,tint.g*.34);
    tint+=vec3(.42,.24,.29)*pow(1.-abs(n.z),3.);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 tint;
   void main(){gl_FragColor=vec4(tint,.94);}
  `
 })
 const mesh=new T.InstancedMesh(petal(),mat,158)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=42
 scene.add(mesh)
 const obj=new T.Object3D(),eye=new T.Vector3(),pos=new T.Vector3()
 const anchors=[],angles=[.49,-.64,.12,1.07,-1.19]
 let seed=217
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const flakes=Array.from({length:mesh.count},(_,i)=>{
  mesh.setColorAt(i,new T.Color().setRGB(1.65+rand(),.044+.28*rand(),.35+.59*rand()))
  return {p:new T.Vector3(),v:new T.Vector3(),angle:i*2.39996,r:rand(),
   spin:rand()*12-6,size:.019+.048*rand(),life:.61+.49*rand()}
 })
 function prime(live){
  eye.copy(camera.position)
  anchors.length=0
  for(const f of live)anchors.push(f.root.position.clone())
  flakes.forEach(({p,v,angle,r},i)=>{
   p.copy(anchors[i%anchors.length])
   // The nearest petals arrive from the edges of the frame, even on sharp bends.
   if(i%4===0)p.set((rand()-.5)*2.6,(rand()-.5)*1.9,-1.7-r*2.2)
    .applyQuaternion(camera.quaternion).add(eye)
   const speed=1.6+4.2*r
   v.set(Math.cos(angle)*speed,Math.sin(angle)*speed+1.48,rand()*3.5-2.1)
    .applyQuaternion(camera.quaternion)
  })
 }
 function update(age,config,style){
  const s=age-impactAt
  params.set(age<0?-2:s,+config.motion,+config.lightning,+(style==='sun'))
  mesh.visible=age>=0&&s<1.1
  G.streak.value=age<0?.018:.006+.012*smooth(s/.23)
  if(!mesh.visible)return
  // Aim the slashes at projected fruit centers, keeping a readable fan when
  // the player looks away, the aspect changes, or several targets overlap.
  if(s<.26){
   lines.forEach((line,i)=>{
    const a=angles[i]+params.w*.72,offset=i<anchors.length?0:(i%2?-.14:.15)
    pos.copy(anchors[i%anchors.length]).project(camera)
    if(pos.z>1||pos.z<0)pos.set(0,0,0)
    line.set(.5+.33*Math.tanh(pos.x*1.47),.5+.32*Math.tanh(pos.y*1.49)+offset,Math.cos(a),Math.sin(a))
   })
  }
  mesh.count=config.motion?(s<0?34:flakes.length):30
  const drag=(1-Math.exp(-2.4*Math.max(0,s)))/2.4,progress=smooth(age/impactAt)
  mesh.position.copy(camera.position).sub(eye).multiplyScalar(.74)
  // Measure proximity in the cloud's local space as the player runs through it.
  pos.subVectors(camera.position,mesh.position)
  const distance=s<0?(.43-.39*progress):.04+drag
  const time=Math.max(s,0)
  for(let i=0;i<mesh.count;i++){
   const {p,v,r,spin,angle,size,life}=flakes[i]
   obj.position.copy(p).addScaledVector(v,distance*(config.motion?1:.42))
   obj.position.y+=.23*drag-1.85*time*time+.08*Math.sin(8*s+angle)
   obj.position.x+=.89*time*time+.12*Math.sin(spin+8*age)
   obj.rotation.set(angle+spin*age,spin-age*(2+4*r),angle+spin*1.4*age)
   const sizeK=s<0?.65*smooth(age/.16):smooth((life-s)/.33)*(.7+.48*smooth(s/.14))
   obj.scale.setScalar(size*sizeK*smooth((pos.distanceTo(obj.position)-.18)/.6))
   obj.updateMatrix()
   mesh.setMatrixAt(i,obj.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 return {prime,update}
}
