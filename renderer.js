import {renderSize} from './graphics.js'
import * as T from 'three'
import {maps,build,uniforms,point,lamps,forward} from './world.js'
import {rain,volumeFS,downFS,finish} from './weather.js'
import {cast} from './shadows.js'
import {sakuraEffect} from './sakura.js'

import {screenVS} from './shaders.js'


const {floor,max,min}=Math
const vec=()=>new T.Vector3()
export async function makeView(canvas,uploadImages,initialPlan){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})
 renderer.autoClear=false
 if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))throw Error('This renderer requires HDR color buffers in WebGL 2.')
 const camera=new T.PerspectiveCamera(65,16/9,.055,184), mirror=camera.clone()
 const scene=new T.Scene(),handScene=new T.Scene()
 const rt=(depth=true)=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:depth})
 const frame=rt(),pool=rt()
 const gl=renderer.getContext()
 const extent=min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const [maxW,maxH]=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
 // HDR and depth must support the same sample count on this GPU.
 const supported=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[]
 const depthSamples=supported(gl.DEPTH_COMPONENT24)
 const counts=[...supported(gl.RGBA16F)].filter(n=>depthSamples.includes(n)).sort((a,b)=>a-b)
 const msaa=n=>n&&counts.length?(counts.find(x=>x>=n)??counts.at(-1)):0
 frame.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
 const cube=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const eye=new T.CubeCamera(.075,175,cube)
 const G=uniforms({season:new T.Vector2(),climate:new T.Vector2(),lampGain:new T.Vector2(1,1),s0Tex:null,s1Tex:null,s2Tex:null,s0Proj:null,s1Proj:null,s2Proj:null,time:0,viewEye:camera.position,drive:vec(),pixel:0,streak:.018,inv:new T.Matrix4(),px:new T.Vector2(),jitter:0,lightScreen0:vec(),lightScreen1:vec(),depth:frame.depthTexture,beam:0,quality:.7,storm:1,noiseMap:null,lampA:lamps[0],lampB:lamps[1],car:vec(),front:forward(1),reflection:new T.Matrix4(),pool:pool.texture,panorama:cube.texture,frame:frame.texture,emberA:new T.Vector4(0,0,0,0),emberB:new T.Vector4(0,0,0,0),source:new T.Vector4(0,0,0,0),echo:new T.Vector4(0,0,0,0),trace:new T.Vector4(0,0,0,0)})
 Object.assign(G,uniforms({coverIn:new T.Vector4(),coverOut:new T.Vector4(),warmPool:new T.Vector4(),shopPool:new T.Vector4(),sakura:new T.Vector4(-2,0,0,0),cuts:Array.from({length:5},()=>new T.Vector4())}))
 const sakura=sakuraEffect(scene,camera,G)
 const quad=new T.PlaneGeometry(2,2)
 const screen=(source,vars={})=>new T.Mesh(quad,new T.ShaderMaterial({uniforms:{...G,...uniforms(vars)},depthWrite:false,depthTest:false,vertexShader:screenVS,fragmentShader:source}))
 const vol=rt(false),chain=Array.from({length:6},()=>rt(false))
 const fogPasses=[6,9,12].map(n=>screen('#define VOLUMETRIC_STEPS '+n+'\n'+volumeFS))
 let volume
 const levels=chain.map((t,i)=>screen(downFS,{src:i===0?frame.texture:chain[i-1].texture,first:+(i===0),stepUV:new T.Vector2()}))
 const grade=screen(finish,{epilogue:0,filmGrain:0,vol:vol.texture,bloom1:chain[1].texture,bloom2:chain[2].texture,bloom3:chain[3].texture,bloom4:chain[5].texture})
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let settings=initialPlan
 function fit(plan=settings){
  settings=plan
  const [w,h]=renderSize(plan,innerWidth,innerHeight,devicePixelRatio,min(extent,maxW),min(extent,maxH))
  renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  G.pixel.value=1.23/h;G.px.value.set(1/w,1/h)
  const samples=msaa(plan.samples)
  // setSize alone does not invalidate MSAA when the CSS size is unchanged.
  if(frame.samples!==samples){frame.dispose();frame.samples=samples}
  G.quality.value=plan.quality
  volume=fogPasses[plan.quality<.1?0:plan.quality<.5?1:2]
  vol.setSize(floor(w*plan.fog),floor(h*plan.fog))
  chain.forEach((target,i)=>{let k=2**(i+1);target.setSize(max(1,floor(w/k)),max(1,floor(h/k)));levels[i].material.uniforms.stepUV.value.set(k*.41/w,k*.41/h)})
  frame.setSize(w,h);pool.setSize(floor(w*plan.reflection),floor(h*plan.reflection))
 }
 function paint(object,cam,target){
  renderer.setRenderTarget(target);renderer.clear();renderer.render(object,cam)
 }
 fit()
 const tex=maps()
 G.noiseMap.value=tex.noise
 const world=build(scene,tex,G)
 const dry=[...world.roads,...world.litter]
 // Compile against the actual HDR target. The very first shadow pass
 // samples leaf alpha, so attach every decoded original before calling cast.
 renderer.setRenderTarget(pool)
 renderer.compile(scene,camera)
 renderer.setRenderTarget(null)
 await uploadImages((key,image)=>{
  tex[key].image=image
  tex[key].needsUpdate=true
  renderer.initTexture(tex[key])
 })
 const shadowPass=cast(scene,paint,G,false)
 G.car.value.copy(point(1,0,1.5))
 shadowPass()
 world.mirror.visible=false;eye.position.copy(world.mirror.userData.eye)
 renderer.autoClear=true;eye.update(renderer,scene);renderer.autoClear=false
 world.mirror.visible=true
 const rainMeshes=rain(world,point,false)
 function reflect(){
  const m=mirror;m.projectionMatrix.copy(camera.projectionMatrix)
  m.position.copy(camera.position);m.position.y*=-1
  const axis=camera.getWorldDirection(vec());axis.y*=-1
  m.up.set(0,1,0).applyQuaternion(camera.quaternion);m.up.y*=-1
  m.lookAt(m.position.clone().add(axis));m.updateMatrixWorld()
  G.reflection.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
  for(const strip of dry)strip.visible=false
  paint(scene,m,pool)
  for(const strip of dry)strip.visible=true
 }
 const lastPos=vec(),lastDir=vec()
 function draw(t,player,storm,menu=false,stats={}){
  G.time.value=t;G.storm.value=storm
  G.beam.value=menu?0:player.light
  // Crossfade into the next grove just before the guardian comes into view.
  const stretch=menu?0:Math.max(0,player.s-1+45)
  const i=Math.floor(stretch/217)%4,mix=T.MathUtils.smoothstep(stretch%217,0,30)
  const weight=n=>i===n?mix:(i+3)%4===n?1-mix:0
  const moon=stats.moon||0
  // The sixth seal is counted before the Emperor's victory animation ends.
  // Change the palette only once the player chooses to continue at dawn.
  grade.material.uniforms.filmGrain.value=player.settings.grain/100
  grade.material.uniforms.epilogue.value=menu?0:stats.dawn?1:stats.nightmare?-1:0
  G.season.value.set(weight(2),weight(1))
  G.climate.value.set(weight(3),T.MathUtils.smoothstep(Math.min(moon,15-moon),0,1.15))
  const alpha=((player.s-14)%24+24)%24
  G.lampGain.value.set(1-T.MathUtils.smoothstep(alpha,15,24),T.MathUtils.smoothstep(alpha,0,9))
  G.front.value.copy(player.dir)
  G.car.value.copy(camera.position).addScaledVector(player.dir,.052)
  G.car.value.y-=.14
  G.drive.value.copy(player.vel)
  G.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
  const moved=world.update(player.s)
  const occlusion=shadowPass.sync(world.scenery,G.quality.value)
  if(moved||occlusion)shadowPass.relight()
  lamps.forEach((p,i)=>{
    const q=G['lightScreen'+i].value,d=-q.copy(p).applyMatrix4(camera.matrixWorldInverse).z
    q.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5);q.z=d
  })

  if(G.beam.value>0&&(moved||occlusion||lastPos.distanceToSquared(G.car.value)>.004||lastDir.dot(player.dir)<.9997)){
    shadowPass();lastPos.copy(G.car.value);lastDir.copy(player.dir)
  }
  rainMeshes.follow(player.s,G.climate.value.x,settings.drops)
  for(const r of rainMeshes)r.visible=false
  reflect()
  for(const r of rainMeshes)r.visible=true
  renderer.setRenderTarget(frame);renderer.clear()
  if(!menu)renderer.render(handScene,camera)
  renderer.render(scene,camera)
  paint(volume,flat,vol)
  for(let i=0;i<levels.length;i++)paint(levels[i],flat,chain[i])
  paint(grade,flat,null)
 }
 window.addEventListener('resize',()=>fit())
 return {camera,G,world,scene,handScene,draw,fit,sakura}
}
