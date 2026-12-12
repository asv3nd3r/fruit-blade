// Local lights and shelter volumes for the current stretch. Distances use
// actual portal planes, not the camera, so weather stays visible at both ends.
import * as T from 'three'
import {railTurn} from './railway.js'
import {point,heading,forward,shoulder} from './course.js'
const sat=x=>Math.min(1,Math.max(0,x))
export function passWeather({world,G},model){
 const a=G.coverIn.value,b=G.coverOut.value
 const warm=G.warmPool.value,shop=G.shopPool.value
 const spot=(v,p,g)=>v.set(p.x,p.y,p.z,g)
 const edge=(v,s,d,h)=>{
  const p=point(s),f=forward(s).multiplyScalar(d)
  v.set(f.x,f.z,-p.dot(f),h)
 }
 const mask=(entry,exit,height)=>{
  edge(a,entry,1,height);edge(b,exit,-1,height)
 }
 const drops=new T.BufferGeometry()
 const count=4*7,positions=new Float32Array(count*6),phase=new Float32Array(count*2)
 drops.setAttribute('position',new T.BufferAttribute(positions,3))
 drops.setAttribute('tick',new T.BufferAttribute(phase,1))
 let builtFor=-1
 function leaks(s){
  if(builtFor===s)return
  builtFor=s
  for(let i=0;i<count;i++){
   const j=i%4,u=[-1.11,1.60,-1.85,.74][j]
   const p=point(s+3+6*j,u,4.86-.19*u*u)
   p.toArray(positions,6*i);p.toArray(positions,6*i+3)
   phase[i*2]=i;phase[i*2+1]=i+.25
  }
  drops.attributes.position.needsUpdate=true;drops.attributes.tick.needsUpdate=true
  drops.computeBoundingSphere()
 }
 const mat=world.material(`
 uniform float time;
 attribute float tick;varying float intensity;
 void main(){
  float k=floor(tick);
  float t=mod(time+mod(k,4.)*.719,1.53);
  vec3 p=position;
  float drop=sqrt(max(.1,p.y)/4.905);
  float r=floor(k/4.);
  if(r<.5){
   float age=t-(fract(tick)*.056);
   p.y-=4.905*age*age;intensity=age>=0.&&age<drop?.44:0.;
  }else{
   float age=t-drop,theta=6.28*fract(r*.618+k*.273);
   vec3 flight=vec3(cos(theta)*.85,1.31+sin(r)*.35,sin(theta)*.85);
   float m=age-.033*fract(tick);
   p.y=.006;p+=m*flight;p.y-=4.905*m*m;
   intensity=age>0.&&p.y>0.?max(0.,.45-age*1.64):0.;
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`
 varying float intensity;
 void main(){gl_FragColor=vec4(1.,.72,.42,intensity);}`)
 mat.transparent=true;mat.blending=T.AdditiveBlending;mat.depthWrite=false
 const drip=new T.LineSegments(drops,mat)
 drip.frustumCulled=false
 model.add(drip)
 function clear(){
  a.w=b.w=warm.w=shop.w=0
  drip.visible=false
  world.sheltered=false;world.reverb=0
 }
 function update(s,t,rail,town,temple,pass,age,lap,night){
  if(Math.abs(s-rail)<54){
   const origin=point(rail),theta=heading(rail)-railTurn
   const projected=origin.x*Math.sin(theta)-origin.z*Math.cos(theta)
   a.set(Math.sin(theta),-Math.cos(theta),2.12-projected,5)
   b.set(-a.x,-a.y,2.12+projected,5)
   if(age>0&&age<5.8){
    const head=7.1-age*12.5,dir=lap%2?-1:1
    // Passing windows wash the foliage in moving bands of light.
    const p=point(rail-2.2,dir*Math.max(-6,Math.min(6,head)),5.97)
    spot(warm,p,12*sat(1.6-Math.abs(head)/8))
    const flash=.46+.54*Math.pow(Math.sin(head*2),2)
    spot(shop,point(rail-1.86,dir*2.4*Math.sin(head*.58),5.63),
      (night?1.9:.85)*flash*sat(2.3-head)*sat(head+47))
   }
  }else if(Math.abs(s-town)<44){
   spot(shop,point(town+5.84,2.86+shoulder(town+6.26),1.56),1.36)
   spot(warm,point(town-1.45,3.1+shoulder(town+1),2.1),2.55)
  }else if(Math.abs(s-temple)<43){
   mask(temple-3.22,temple+3.22,5.28)
   spot(warm,point(temple-1.82,-2.26,3.26),3.16)
   spot(shop,point(temple-1.82,2.26,3.26),-3.16)
  }else if(Math.abs(s-(pass+12))<61){
   mask(pass,pass+24,6.72)
   const inside=Math.min(s-pass,pass+24-s)
   world.sheltered=inside>=0
   world.reverb=sat((inside+1.28)*.48)
   if(inside>-17){
    leaks(pass)
    drip.visible=true
   }
  }
 }
 return {clear,update}
}
