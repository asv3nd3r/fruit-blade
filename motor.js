import * as T from 'three'
import {point,forward,right,heading,shoulder} from './course.js'
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export const approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
const {sin,cos,PI}=Math
const v=()=>new T.Vector3()
const start=1.0
export const runSpeed=5.64*1.20, walkSpeed=2.88
// s is a coordinate for road queries only. Free movement is integrated in world XZ.
export class Motor{
 constructor(world,view,audio,settings){
  this.settings=settings
  this.world=world;this.view=view;this.audio=audio
  this.ground=point(start);this.vel=v();this.dir=v()
  this.reset()
 }
 reset(){
  this.ground.copy(point(start,-.31));this.vel.set(0,0,0)
  Object.assign(this,{s:start,distance:0,side:1,u:-.31,yaw:heading(start),pitch:-.032,aim:0,sprint:0,duck:0,lift:0,vY:0,
   step:0,jumpBuffer:0,last:0,land:0,bob:0,kick:0,light:1,flash:0,driftX:0,driftY:0,roll:0,travel:0})
 }
 look(dx,dy,scale){
  const gain=scale*(1-this.aim*.49)
  this.yaw+=dx*gain;this.pitch=clamp(this.pitch-dy*gain,-1.455,1.455)
  this.driftX=clamp(this.driftX+dx*gain*.16,-.09,.09)
  this.driftY=clamp(this.driftY+dy*gain*.16,-.086,.086)
 }
 // Two projections onto the local tangent remove bias on the inside of a bend.
 collide(){
  const p=this.ground
  for(let i=0;i<3;i++){
   const t=this.s
   this.s=Math.max(start-4,t+p.clone().sub(point(t)).dot(forward(t)))
  }
  const s=this.s
  let lo=Math.max(-2.028,this.world.wallX(s,.2)+.48)
  const m=(s+144)%144
  if(Math.abs(m-38.12)<.87)lo=Math.max(lo,-1.68)
  if(m<24||m>=96&&m<120)lo=Math.max(lo,-1.65)
  this.distance=Math.max(this.distance,s-start)
  this.u=clamp(p.clone().sub(point(s)).dot(right(s)),lo,2.015+shoulder(s))
  p.copy(point(s,this.u))
 }
 update(dt,input,motion,elapsed,arena){
  let {x,y,crouch,run,focus}=input
  const norm=Math.max(1,Math.hypot(x,y));x/=norm;y/=norm
  const canRun=run&&!crouch&&!focus&&(x*x+y*y)>.05
  this.aim=approach(this.aim,focus?1:0,19,dt)
  this.duck=approach(this.duck,crouch?1:0,12,dt)
  this.sprint=approach(this.sprint,canRun?1:0,9,dt)
  const speed=(walkSpeed+(runSpeed-walkSpeed)*this.sprint)*(1-.48*this.aim)*(1-.56*this.duck)
  const dx=sin(this.yaw)*y+cos(this.yaw)*x, dz=sin(this.yaw)*x-cos(this.yaw)*y
  const friction=this.lift>0?5.5:15
  this.vel.x=approach(this.vel.x,speed*dx,friction,dt)
  this.vel.z=approach(this.vel.z,speed*dz,friction,dt)
  this.roll=approach(this.roll,-.012*x,9,dt)
  const old=this.ground.clone(), oldS=this.s
  if(arena){
   // The arena is one road cross-section. A/D always points to the safe lane,
   // even when looking over a shoulder. No extra metres are awarded here.
   if(arena.phase==='intro')this.u=approach(this.u,0,6,dt)
   else this.u=clamp(this.u+speed*x*dt,-1.55,1.55)
   this.ground.copy(point(this.s,this.u))
  }else{
   this.ground.addScaledVector(this.vel,dt);this.collide()
  }
  if(this.settings.follow && y>0){
   this.yaw+=heading(this.s)-heading(oldS)
  }
  this.vel.copy(this.ground).sub(old).multiplyScalar(1/dt).clampLength(0,runSpeed)
  if(this.lift===0&&this.jumpBuffer>0&&!crouch){this.vY=4.19;this.jumpBuffer=0;this.audio.step(.53,.11)}
  this.jumpBuffer-=dt
  this.vY-=13.1*dt;this.lift+=this.vY*dt
  if(this.lift<=0){
   if(this.vY < -2.4){this.land=1;this.audio.step(1.55,0)}
   this.lift=0;this.vY=0
  }
  const dist=this.ground.distanceTo(old)
  this.travel+=dist
  const speedNow=dist/dt
  this.bob=approach(this.bob,this.lift>.03?0:clamp(speedNow/2.7),11,dt)
  if(this.lift<.02)this.step+=Math.PI*dist/(1.08+.53*this.sprint-.28*this.duck)
  const i=Math.floor(this.step/PI+.39)
  if(i!==this.last){
   this.last=i;this.audio.step(.85+.35*this.sprint-.44*this.duck,i%2?.19:-.19)
  }
  this.driftX*=Math.exp(-dt*10);this.driftY*=Math.exp(-dt*10)
  this.land*=Math.exp(-dt*10);this.kick*=Math.exp(-dt*15);this.flash*=Math.exp(-dt*24)
 }
 pose(t,amt,menu){
  const cam=this.view
  const amp=this.bob*amt*(1-this.aim*.86)
  const sway=amp*Math.sin(this.step)
  const breathe=(1-this.bob)*Math.sin(t*1.83)*amt
  cam.position.copy(this.ground)
  cam.position.y=1.615-.579*this.duck+this.lift-.092*this.land*amt
   +.004*breathe+.023*amp*Math.sin(this.step*2-.32)
  cam.position.x+=.023*cos(this.yaw)*sway
  cam.position.z+=.023*sin(this.yaw)*sway
  const yaw=menu?-.01+.022*Math.sin(t*.27):this.yaw
  if(menu)cam.position.y=1.39+.022*Math.sin(.57*t)
  cam.rotation.set(this.pitch+.018*this.kick*amt+.0017*breathe+.0022*sway,-yaw,amt*this.roll+.004*sway,'YXZ')
  this.fov=menu?55:this.settings.fov+4.4*this.sprint*amt-10*this.aim
  cam.fov=this.fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  cam.getWorldDirection(this.dir)
 }
}
