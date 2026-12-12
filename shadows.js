import * as T from 'three'
import {solidVS,plantVS} from './shaders.js'

// Share the vertex deformation and the foliage cutouts with the colour pass.
const depth=`
varying vec2 U;
#ifdef CUTOUT
 uniform sampler2D leaf;
#endif
void main(){
 #ifdef CUTOUT
 if(texture2D(leaf,U).a<.38)discard;
 #endif
 gl_FragColor=vec4(1.);
}`
export function cast(scene,draw,globals,offline){
 let models=new T.Scene(),cache=new Map()
 scene.updateMatrixWorld(true)
 scene.traverse(mesh=>{
  if(!mesh.isMesh||mesh.renderOrder>=10)return
  let m=mesh.material,foliage=m.vertexShader===plantVS
  let key=foliage?m.uniforms.leaf.value.uuid:m.defines.WALL?'wall':m.defines.GRASS?'grass':'flat'
  if(!cache.has(key)){
   const mat=new T.ShaderMaterial({
    defines:foliage?{CUTOUT:1}:m.defines,
    vertexShader:m.vertexShader,fragmentShader:depth,uniforms:m.uniforms,
    colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:2
   })
   cache.set(key,mat)
  }
  const clone=new T.Mesh(mesh.geometry,cache.get(key))
  clone.matrixAutoUpdate=false;clone.matrix.copy(mesh.matrixWorld);models.add(clone)
 })
 function create(name,res,fov,ratio=1){
  let t=new T.WebGLRenderTarget(res,Math.round(res/ratio))
  let d=t.depthTexture=new T.DepthTexture(t.width,t.height)
  d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter
  let cam=new T.PerspectiveCamera(fov,ratio,.15,47)
  let mat=new T.Matrix4()
  globals[name+'Tex'].value=d;globals[name+'Proj'].value=mat
  return (p,dir)=>{
   cam.position.copy(p);cam.lookAt(dir.clone().add(p));cam.updateMatrixWorld()
   mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   draw(models,cam,t)
  }
 }
 let lower=new T.Vector3(0,-1,-.001)
 const a=create('s0',offline?2048:1024,147)
 const b=create('s1',offline?2048:1024,147)
 let head=create('s2',768,61,1)
 const pass=()=>head(globals.car.value,globals.front.value)
 pass.relight=()=>{a(globals.lampA.value,lower);b(globals.lampB.value,lower)}
 pass.relight()
 return pass
}
