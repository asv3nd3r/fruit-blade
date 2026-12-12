import {clamp} from './motor.js'
const $=id=>document.getElementById(id)
export function controls(canvas,player,settings,actions){
 let input={x:0,y:0,crouch:false,run:false,focus:false}
 const keys=new Set()
 let focus=false,toggle=false,stick=null,sx=0,sy=0,queue=0
 let selection=0
 let drag=null,active=false,locked=false,duck=false,burst=false
 const touch=matchMedia('(pointer:coarse)').matches
 document.body.classList.toggle('touch',touch)
 function release(){
  selection=0;keys.clear();focus=toggle=duck=burst=false;stick=drag=null;sx=sy=queue=0
  $('stick').firstElementChild.style.transform='';$('focus').classList.remove('held');$('duck').classList.remove('held')
 }
 // One pending press at most. A held button never refreshes the buffer.
 const requestSlice=()=>{queue=.16}
 const setFocus=()=>{toggle=!toggle;$('focus').classList.toggle('held',toggle)}
 const sensitivity=()=>.00208*settings.sense/90
 const capture=()=>{
  if(!active||touch||document.pointerLockElement===canvas)return
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){
   if(!active)document.exitPointerLock?.()
   else{locked=true;drag=null}
  }else if(locked){
   locked=false
   if(active)actions.pause()
  }
 })
 const keylist=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyQ','KeyE','KeyR','Digit1','Digit2','Digit3','KeyF','KeyM','KeyP','KeyC','ShiftLeft','ShiftRight','KeyH','Escape']
 const requestBurst=()=>{if(active)burst=true}
 $('sakura').onpointerdown=requestBurst
 $('sakura').onclick=e=>{if(e.detail===0)requestBurst()}
 window.addEventListener('keydown',e=>{
   const k=e.code
   if(e.metaKey||e.altKey||e.ctrlKey)return
   const digit=/^(?:Digit|Numpad)[123]$/.test(k)?+k.slice(-1):0
   if(digit&&!e.repeat){
    if(active){selection=digit;e.preventDefault()}
    else if(actions.offer?.(digit))e.preventDefault()
    return
   }
   if(!active){
    if(e.target.matches('input[type="text"],select')){
     if(k==='Escape')e.target.blur()
     return
    }
    if(e.repeat)return
    if(k==='Escape')actions.back()
    if(k==='KeyM')actions.mute()
    if(k==='Enter'&&!e.target.closest('button,input')&&$('panel').hidden)actions.start()
    return
   }
   if(!keylist.includes(k))return
   e.preventDefault()
   if(e.repeat)return
   keys.add(k)
   if(k==='KeyP'||k==='Escape')actions.pause()
   if(k==='KeyQ')setFocus()
   if(k==='KeyE')requestSlice()
   if(k==='KeyR')requestBurst()
   if(k==='KeyF')actions.lamp()
   if(k==='KeyM')actions.mute()
   if(k==='KeyH')actions.hide()
   if(k==='Space')player.jumpBuffer=.16
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{if(active)actions.pause()})
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)actions.pause()})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onmousedown=e=>{
  if(!active||touch)return
  e.preventDefault()
  if(e.button===2){focus=true;return}
  if(e.button!==0)return
  if(locked)requestSlice()
  else drag={x:e.clientX,y:e.clientY,s:0}
 }
 window.addEventListener('mouseup',e=>{
  if(e.button===2)focus=false
  if(e.button===0){
   if(drag&&!touch&&drag.s<6&&active)requestSlice()
   drag=null
  }
 })
 document.addEventListener('mousemove',e=>{
  if(!active||touch)return
  if(locked){
   if(Math.abs(e.movementX)>innerWidth*.78||Math.abs(e.movementY)>innerHeight*.78)return
   player.look(e.movementX,e.movementY,sensitivity())
  }else if(drag){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   drag.x=e.clientX;drag.y=e.clientY;drag.s+=Math.hypot(x,y)
   player.look(x,y,1.57*sensitivity())
  }
 })
 if(touch){
  canvas.onpointerdown=e=>{
   if(!active||drag)return
   drag={id:e.pointerId,x:e.clientX,y:e.clientY}
   canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
   if(!active||drag?.id!==e.pointerId)return
   player.look(e.clientX-drag.x,e.clientY-drag.y,2.13*sensitivity())
   drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onpointerup=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
  const area=$('stick')
  function walk(e){
   if(e.pointerId!==stick)return
   const r=area.getBoundingClientRect()
   const dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5
   const len=Math.max(42,Math.hypot(dx,dy))
   sx=dx/len;sy=-dy/len
   area.firstElementChild.style.transform='translate('+sx*39+'px,'+(-sy*39)+'px)'
  }
  area.onpointerdown=e=>{stick=e.pointerId;area.setPointerCapture(stick);walk(e)}
  area.onpointermove=walk
  area.onpointercancel=area.onpointerup=e=>{if(e.pointerId===stick){stick=null;sx=sy=0;area.firstElementChild.style.transform=''}}
  $('focus').onpointerdown=setFocus
  $('jump').onpointerdown=()=>{player.jumpBuffer=.17}
  $('duck').onpointerdown=()=>{duck=!duck;$('duck').classList.toggle('held',duck)}
  $('slash').onpointerdown=()=>{if(active)requestSlice()}
 }
 function read(dt){
  const key=k=>Number(keys.has(k))
  input.x=clamp(key('KeyD')-key('KeyA')+sx,-1,1)
  input.y=clamp(key('KeyW')-key('KeyS')+sy,-1,1)
  input.crouch=keys.has('KeyC')||duck
  input.focus=focus||toggle
  input.item=selection;selection=0
  input.burst=burst;burst=false
  input.run=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(sx,sy)>.91
  input.slash=queue>0
  queue=Math.max(0,queue-dt)
  const hor=key('ArrowRight')-key('ArrowLeft'),ver=key('ArrowDown')-key('ArrowUp')
  if(hor||ver)player.look(hor,ver,dt*(input.focus?1.24:1.92))
  return input
 }
 return {read,touch,releaseDuck(){duck=false;$('duck').classList.remove('held')},select(id){if(active)selection=id},get locked(){return locked},swung(){queue=0},
  play(current=player){player=current;release();active=true;canvas.focus({preventScroll:true});capture()},
  pause(){active=false;release();if(document.pointerLockElement===canvas)document.exitPointerLock?.();locked=false}
 }
}
