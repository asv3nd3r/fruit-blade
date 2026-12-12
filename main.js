import {loadPass} from './pass.js'
import {AssetError,rememberPage} from './assets.js'
import {profile} from './graphics.js'
import {adaptiveQuality} from './adaptive.js'
import {point,heading} from './world.js'

import {landmarks} from './landmarks.js'
import {progress} from './progress.js'
import {tr} from './locale.js'
import {makeView} from './renderer.js'
import {Motor,clamp} from './motor.js'
import {Sound} from './audio.js'
import {swordRig} from './field.js'
import {mission} from './combat.js'
import {burstPose,impactAt} from './sakura.js'
import {guardians} from './guardians.js'
import {trail} from './trail.js'
import {makeFruits} from './fruits.js'
import {curseFruit} from './curse.js'
import {journeyUI} from './journey-ui.js'
import {controls} from './input.js'
import {menus,config,saveBest} from './menu.js'
const $=id=>document.getElementById(id)
const canvas=$('game')
const {sin,cos,exp,max,min,atan2,abs,PI}=Math
const set=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v}
const cells=Array.from($('cells').children)
let journey
const flower=$('sakura'),petals=[...flower.querySelectorAll('.petals use')]
function chargeMeter(st){
 flower.hidden=st.free
 if(st.free)return
 const ready=st.charge===100
 const label=ready?tr('Готово','Ready'):st.charge+'%'
 const name=tr('Удар сакуры','Sakura Burst')+' · '+label
 if(flower.getAttribute('aria-label')===name)return
 flower.setAttribute('aria-label',name)
 flower.classList.toggle('ready',ready)
 flower.setAttribute('aria-disabled',String(!ready))
 $('chargeTrack').setAttribute('stroke-dashoffset',100-st.charge)
 petals.forEach((el,i)=>el.classList.toggle('lit',st.charge>=20*(i+1)))
 set('chargeLabel',label)
}
function status(player,st,control,elapsed,hidden){
 $('hud').hidden=hidden
 $('damage').style.opacity=st.hurt*.94
 if(hidden)return
 const {free,nearest,kills,shield,score,combo}=st
 chargeMeter(st)
 const dist=Math.floor(player.distance)+tr(' м',' m')
 set('obj',free?tr('Прогулка','Free roam'):score.toLocaleString(document.documentElement.lang)+' '+tr('очк.','pts'))
 set('howfar',dist+(free?'':'   /   '+tr('Разрезано ','Sliced ')+kills))
 $('chain').hidden=free||!combo
 set('chainLabel',tr('Серия ','Combo ')+combo)
 $('meter').style.transform='scaleX('+st.comboTime+')'
 $('vitals').hidden=free
 cells.forEach((c,i)=>c.classList.toggle('empty',shield<=i))
 const center=$('center'),recovering=st.recovery>0
 center.classList.toggle('focus',player.aim>.68)
 center.classList.toggle('match',!recovering&&!!st.target)
 center.classList.toggle('recovering',recovering)
 if(recovering)center.style.setProperty('--remaining',st.recovery*360+'deg')
 center.style.setProperty('--spread',(9+player.bob*4+player.kick*6)+'px')
 $('confirm').style.opacity=String(clamp(st.flash*8))
 $('lamp').classList.toggle('lit',!!player.light)
 $('lamp').setAttribute('aria-pressed',String(!!player.light))
 const burst=st.burstAge>=0&&st.burstAge<1.1
 const released=st.burstAge>=impactAt
 center.hidden=burst&&!released
 $('info').classList.toggle('bloom',burst)
 let message=recovering?tr('Промах','Miss'):st.precise>0?tr('Точно!  ×3','Perfect!  ×3'):player.aim>.63?tr('Замедление','Slow motion'):''
 if(burst)message=released?
  (st.boss?tr('Метка снята','Seal broken'):tr('Разрезано '+st.burstCount,st.burstCount+' sliced'))+'  ·  +'+st.burstPoints.toLocaleString(document.documentElement.lang):
  tr('Удар сакуры','Sakura Burst')
 $('info').style.opacity=message?'1':'0'
 if(message)set('info',message)
 let hint=''
 if(st.emptyCue>0)hint=st.boss?tr('Дождись хранителя','Wait for the guardian'):tr('Дождись фруктов','Wait for fruit')
 else if(st.readyCue>0)hint=control.touch?
   tr('Удар сакуры готов  ·  Нажми на цветок','Sakura Burst ready  ·  Tap the flower'):
   tr('Удар сакуры готов  ·  Нажми R','Sakura Burst ready  ·  Press R')
 else if(elapsed<7.5&&kills===0&&!st.trail&&!st.boss){
  if(free)hint=control.touch?tr('Слева движение  ·  Справа обзор','Left to move  ·  Right to look'):
    tr('WASD  Идти   ·   Shift  Бег   ·   F  Фонарь   ·   H  Интерфейс','WASD  Move   ·   Shift  Run   ·   F  Light   ·   H  HUD')
  else hint=control.touch?tr('Слева движение  ·  Нажми на меч, когда кольцо станет золотым','Move on the left  ·  Tap the sword when the ring turns gold'):
    tr('WASD  Идти   ·   Shift  Бег   ·   Q  Замедление\nНажми ЛКМ или E, когда кольцо станет золотым','WASD  Move   ·   Shift  Run   ·   Q  Slow motion\nClick or press E when the ring turns gold')
 }
 hint=journey.update(st,control,hint)
 if(hint)set('note',hint)
 $('note').style.opacity=hint?'1':'0'
 const marker=$('bearing')
 let show=false
 if(nearest&&!free){
  const dir=nearest.root.position.clone().sub(player.view.position).applyQuaternion(player.view.quaternion.clone().invert())
  const x=dir.x,y=-dir.y
  const k=Math.tan(player.view.fov*PI/360)
  show=dir.z>=0||abs(x)>-.88*dir.z*k*player.view.aspect||abs(y)>-.81*dir.z*k
  if(show){
    let a=atan2(y,x)
    if(dir.z>=0&&Math.abs(x)<.5)a=x<0?Math.PI:0
    marker.style.left=(50+42*cos(a))+'%';marker.style.top=(50+34*sin(a))+'%'
    marker.style.transform='translate(-50%,-50%) rotate('+(a+PI/2)+'rad)'
  }
 }
 marker.toggleAttribute('hidden',!show)
}
async function launch(){
 const uploadImages=loadPass()
 const audio=new Sound(config),path=progress()
 let available=false
 let mode='menu',elapsed=0,t=0,frameStart=0,hidden=false,redraw=true
 let stormAt=10.83,thunderAt=Infinity,stormStart=-99
 const adaptive=adaptiveQuality()
 let lastFrame=0,dawnSeen=false
 const actions={
  offer(id){
   if(mode!=='shrine')return false
   if(ai.equip(id)){
    ai.stats.shrine=false
    $('shrine').hidden=true
    go('play')
   }
   return true
  },
  lamp(){if(!available)return;player.light=1-player.light;audio.tick()},
  hide(){hidden=!hidden},
  mute(){audio.mute();menu.syncSound()},
  quality(){
    if(!available)return
    adaptive.reset()
    api.fit(profile(control.touch,config.quality));redraw=true
  },
  refresh(){redraw=true},
  back(){if(!menu.back()&&mode==='pause')actions.start()},
  pause(){if(mode==='play')go('pause')},
  start(){
   if(!available)return
   if(mode==='menu'||mode==='fail')fresh(false)
   else if(mode==='dawn'){
    ai.stats.nightmare=true
    ai.stats.dawn=false
    go('play')
   }else if(mode==='pause')go('play')
  },
  alt(){
   if(!available)return
   if(mode==='menu')fresh(true)
   else if(mode==='dawn'){ai.stats.done=true;go('fail')}
   else fresh(false,true)
  }
 }
 const control=controls(canvas,null,config,actions)
 const menu=menus(control,audio,actions,path)
 menu.show('menu',{},0,0)
 // The settings, controls, gallery and leaderboard already work. Don't
 // start a run (or a ranking session) until the full scene is on screen.
 await new Promise(resolve=>setTimeout(resolve,30))
 const api=await makeView(canvas,uploadImages,profile(control.touch,config.quality))
 api.style=path.style
 const places=landmarks(api,(name,lap)=>audio.event(name,lap))
 const player=new Motor(api.world,api.camera,audio,config),pose=swordRig(api)
 const models=makeFruits(api)
 api.player=player
 api.trail=trail(api)
 api.curse=curseFruit()
 const actors=guardians(api,models)
 const ai=mission(api,audio,models)
 journey=journeyUI(control,actions,path.style)
 function go(next,freshRun=false){
  mode=next;redraw=true;frameStart=0;adaptive.interrupt()
  if(mode!=='play'){control.pause();audio.enter(mode)}
  if(mode==='pause'||mode==='fail'||mode==='dawn')saveBest(ai.stats,player.distance)
  if(next==='shrine'){
   journey.reveal(ai.stats)
   return
  }
  menu.show(mode,ai.stats,elapsed,Math.floor(player.distance),freshRun)
  if(mode==='play'){control.play(player);audio.start(ai.stats.free,freshRun)}
 }
 function fresh(free,home=false){
  player.reset();ai.reset(free);path.reset();dawnSeen=ai.stats.dawn=false
  elapsed=0;hidden=false;stormStart=-99;stormAt=t+10.83;thunderAt=Infinity
  go(home?'menu':'play',true)
 }
 function weather(){
  if(t>=stormAt&&ai.stats.season!==3){
   stormStart=t;thunderAt=t+2.36;stormAt=t+(ai.stats.season?24:13)+11*Math.random()
  }
  if(t>=thunderAt){thunderAt=Infinity;if(mode==='play')audio.thunder()}
  const x=t-stormStart
  return config.lightning?1.+.85*exp(-((x/.13)**2))+.43*exp(-(((x-.31)/.31)**2)):1.
 }
 function tick(dt){
  const home=mode==='menu',playing=mode==='play'
  const movement=config.motion?1:0
  const buttons=playing?control.read(dt):null
  if(playing&&buttons.item)ai.equip(buttons.item)
  if(playing&&buttons.burst&&ai.burst(player))control.swung()
  const realDt=dt
  if(playing)dt=ai.worldDelta(realDt)
  if(home)audio.lobby()
  if(home||playing)t+=dt
  if(playing){
   if(!ai.stats.dead){
    elapsed+=realDt
    if(ai.stats.boss){
     buttons.y=0
     const b=ai.stats.boss
     if(b.phase==='intro'){
      buttons.x=0
      const a=heading(player.s)-player.yaw
      player.yaw+=atan2(sin(a),cos(a))*(1-exp(-dt*6))
      player.pitch*=exp(-dt*6)
     }
    }
    // Substeps keep road contacts and jumps stable when the renderer is busy.
    for(let left=dt;left>1e-6;left-=1/100)player.update(min(.01,left),buttons,movement,elapsed,ai.stats.boss)
   }
  }
  player.pose(t,movement,home)
  const prior=ai.stats.boss?.phase
  if(home||playing)ai.update(dt,t,player,home)
  places.update(player,t,ai.stats,home,config.motion)
  if(playing){
   const phase=ai.stats.boss?.phase
   if(phase!==prior&&['intro','strike','win','warn'].includes(phase))control.releaseDuck()
   if(!ai.stats.free&&player.distance>=48)journey.prepareShrine()
   path.update(ai.stats)
   audio.update(player,ai.stats)
  }
  api.sakura.update(ai.stats.burstAge,config,path.style.burst)
  actors.update(home?null:ai.stats.boss,player,t,home?null:ai.stats)
  if(ai.stats.cursed)api.curse.animate(t)
  if(!home){
   if(playing&&buttons.slash&&ai.swing(player))control.swung()
   pose(player,t,movement,burstPose(ai.stats),ai.stats.item,ai.stats.bolt===5)
  }
  api.draw(t,player,weather(),home,ai.stats)
  if(playing){
   const st=ai.stats
   status(player,st,control,elapsed,hidden)
   if(st.done)go('fail')
   else if(st.shrine)go('shrine')
   else if(!dawnSeen&&!st.boss&&st.defeated===6){
    dawnSeen=st.dawn=true
    go('dawn')
   }
  }
 }
 function loop(ms){
  if(!document.hidden&&(redraw||mode==='play'||mode==='menu'&&ms-lastFrame>1000/31)){
   const dt=frameStart&&(mode==='play'||mode==='menu')?clamp((ms-frameStart)*.001,0,.093):0
   frameStart=ms;lastFrame=ms;redraw=false
   if(dt>0&&mode==='play'&&config.quality===0){
    const step=adaptive.sample(dt)
    if(step!==null)api.fit(profile(control.touch,0,step))
   }
   tick(dt)
  }
  requestAnimationFrame(loop)
 }
 window.addEventListener('resize',()=>{redraw=true;frameStart=0;adaptive.interrupt()})
 document.addEventListener('visibilitychange',()=>{frameStart=0;adaptive.interrupt();audio.visibility()})
 // Do not close a panel someone opened while the pass was loading.
 player.reset();ai.reset(false);path.reset()
 available=true
 actions.quality()
 audio.enter('menu')
 tick(0)
 $('firstRun').disabled=$('rankPlay').disabled=false
 $('load').remove()
 $('start').hidden=$('alt').hidden=false
 const vista=$('vista')
 vista.style.opacity=0
 setTimeout(()=>vista.remove(),460)
 if(DEV)window.lab={adaptive,path,places,point,heading,tick,config,api,player,ai,control,audio,actions,get mode(){return mode},get elapsed(){return elapsed}}
 window.ready=true
 rememberPage()
 requestAnimationFrame(loop)
}
function fail(msg){
 window.failure=String(msg)
 const notice=$('problem')
 notice.hidden=false
 $('reason').textContent=msg instanceof AssetError?
  tr('Не удалось загрузить перевал. Проверь подключение и попробуй ещё раз.','The pass could not load. Check your connection and try again.'):
  tr('Не удалось запустить 3D. Проверь, что в браузере включены WebGL 2 и аппаратное ускорение.','Could not start 3D. Check that WebGL 2 and hardware acceleration are enabled.')
 $('retry').onclick=()=>location.reload()
 $('retry').focus()
}
canvas.addEventListener('webglcontextlost',()=>fail('WebGL context lost'))
launch().catch(e=>{console.error(e);fail(e)})
