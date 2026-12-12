import {imageAsset} from './assets.js'
import {tr} from './locale.js'
import {interval} from './encounters.js'
const $=id=>document.getElementById(id)
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const label=(id)=>[null,tr('Катана дождя','Rain Katana'),tr('Веер ветра','Wind Fan'),tr('Молот грома','Thunder Mallet')][id]
const about=id=>[null,tr('Точные взмахи заряжают сакуру','Build Sakura charge with precise cuts'),
 tr('Ветер ловит второй фрукт','A gust catches the next fruit'),
 tr('Снимает две метки босса','Break two boss seals at once')][id]

function notice(st,hare){
 const x=st.toast
 if(x.startsWith('item'))return label(+x[4])+'  ·  '+about(+x[4])
 switch(x){
  case 'yuzu':return tr('Золотой юдзу  ·  +20% к сакуре','Golden yuzu  ·  +20% Sakura')
  case 'locked2':return tr('Победи Даруму на 217 м','Beat Daruma at 217 m')
  case 'locked3':return tr('Победи дракона на 434 м','Beat the dragon at 434 m')
  case 'spent':return tr('Гром  ·  точных взмахов катаной ','Thunder  ·  perfect katana cuts ')+st.bolt+'/5'
  case 'sleep':return tr('Дар уснул  ·  Три точных взмаха подряд','Dormant  ·  Land three perfect cuts in a row')
  case 'awake':return tr('Дар пробуждён','Gift restored')
  case 'fox':return hare?tr('Лунная тропа  ·  Здоровье','Moon trail  ·  Health'):tr('Тропа кицунэ  ·  Здоровье','Fox trail  ·  Health')
 }
 return ''
}
function direction(st,hare){
 const {trail:q,now}=st
 const right=q.endsWith('Right')
 const dir=right?'  →':'  ←'
 if(q==='jump')return now?tr('Прыгай!','Jump!'):tr('Бревно впереди','Fallen tree')
 if(q==='duck')return now?tr('Пригнись!','Duck!'):tr('Низкая ветка','Low branch')
 if(q==='secret')return tr('Собирай огни','Follow the lights')
 if(q.startsWith('fox'))return (hare?tr('За зайцем','Follow the hare'):tr('За лисой','Follow the fox'))+dir
 if(q.startsWith('water'))return tr('Обойди воду','Dodge the flood')+dir
 return tr('Обойди камни','Dodge the rocks')+dir
}
const guardianLabels={
 daruma:['Арбуз-дарума','Daruma'],dragon:['Дракон питайи','Pitaya Dragon'],
 oni:['Ледяной они','Ice Oni'],shogun:['Ананас-сёгун','Pineapple Shogun'],
 hydra:['Виноградная гидра','Grape Hydra'],emperor:['Император луны','Moon Emperor']
}
export const guardianName=kind=>tr(...guardianLabels[kind])
function tell(b){
 if(b.phase==='win'){
  if(b.kind==='emperor'&&!b.nightmare)return tr('Рассвет над перевалом','Dawn over the pass')
  return b.nightmare?tr('Победа!','Victory!'):tr('Фонарь зажжён','Lantern lit')+'  ·  '+b.index+'/6'
 }
 if(b.phase==='intro'){
  if(b.nightmare)return tr('Кошмар  ·  Круг ','Nightmare  ·  Loop ')+(b.cycle+1)
  switch(b.kind){
   case 'daruma':return tr('Перепрыгни волну','Jump over the wave')
   case 'dragon':return tr('Следи за фонарями','Watch the lanterns')
   case 'oni':return tr('Уклоняйся от льда','Dodge the ice')
   case 'shogun':return tr('Следи за высотой диска','Watch the blade height')
   case 'hydra':return tr('Следи за головами','Watch the heads')
   case 'emperor':return tr('Последняя битва','The final battle')
  }
 }
 if(b.phase==='hit')return b.landed?'':tr('Промах','Missed the ring')
 if(b.phase==='strike')return b.p<.25?tr('Лови кольцо','Watch the ring'):b.p<=.88?tr('Сейчас!','Slice!'):''
 if(b.move==='lantern')return tr('Запомни ритм','Remember the beat')
 if(b.phase==='wave'&&b.p>=.72)return ''
 if(b.jump)return tr('Прыгай!','Jump!')
 if(b.action==='jump')return b.move==='wave'?
  (b.combo>1?tr('Ещё волна','Another wave'):tr('Волна','Wave')):
  tr('Низкий диск','Low blade')
 if(b.action==='duck')return tr('Пригнись!','Duck!')
 return b.dir===1?tr('Уйди вправо  →','Move right  →'):tr('←  Уйди влево','←  Move left')
}
function actionKey(b,hit){
 if(hit)return 'E'
 if(b.jump)return tr('Пробел','Space')
 if(b.phase!=='warn'&&b.phase!=='wave')return ''
 if(b.dir)return b.dir<0?'A':'D'
 return b.action==='duck'?'C':''
}
export function journeyUI(control,actions,style={}){
 const bar=$('relics'),B=[...bar.children],picks=[...$('offers').children]
 const cue=$('cue'),line=$('checkpoint'),moon=$('moon')
 const labels=()=>B.forEach((b,i)=>{
  b.setAttribute('aria-label',label(i+1))
  b.title=label(i+1)+' — '+about(i+1)
 })
 labels()
 // Only a ranked run can reach the shrine. Load during the approach,
 // leaving the menu and free roam free of this 2.8 MB transfer.
 let artwork,failed=false
 function prepareShrine(reveal=false){
  if(artwork&&!(reveal&&failed))return
  failed=false
  artwork=imageAsset('shrine.png').then(image=>{
   image.id='altar';image.alt=$('altar').alt
   $('altar').replaceWith(image)
  }).catch(()=>{failed=true})
 }
 for(let i=0;i<3;i++){
  picks[i].onclick=()=>actions.offer(i+1)
  B[i].onpointerdown=e=>{e.preventDefault();control.select(i+1)}
  B[i].onclick=e=>{if(!e.detail)control.select(i+1)}
 }
 let lang='',signature=''
 function reveal(s){
  prepareShrine(true)
  $('hud').hidden=$('touch').hidden=$('damage').hidden=true
  $('shrine').hidden=false
  const id=s.unlocked
  text($('newGift'),tr('Открыт новый дар','Gift unlocked'))
  text($('giftName'),label(id))
  text($('take'),control.touch?tr('Коснись дара, чтобы продолжить забег','Tap a gift to continue'):tr('Выбери дар  ·  Меняй дары в забеге клавишами 1, 2, 3','Choose a gift  ·  Switch with 1, 2, 3 during the run'))
  picks.forEach((b,k)=>{
   const i=k+1
   b.disabled=i>id||s.wear[i]>=2
   b.classList.toggle('fresh',i===id)
   text(b.querySelector('b'),label(i))
   text(b.querySelector('small'),i>id?tr('После 434 м','After 434 m'):b.disabled?tr('Дар уснул','Dormant'):about(i))
  })
  picks[id-1].focus({preventScroll:true})
 }
 function update(s,pad,hint){
  if(lang!==document.documentElement.lang){labels();lang=document.documentElement.lang}
  const sig=[s.free,s.unlocked,s.item,s.bolt,s.restore,...s.wear].join()
  if(signature!==sig){
   signature=sig
   bar.hidden=s.free||s.unlocked===1
   B.forEach((b,k)=>{
    const i=k+1,rest=s.wear[i]>=2
    b.classList.toggle('chosen',i===s.item)
    b.classList.toggle('locked',i>s.unlocked||rest||i===3&&s.bolt<5)
    b.setAttribute('aria-pressed',String(i===s.item))
    text(b.querySelector('small'),i>s.unlocked?tr('434м','434m'):rest?s.restore+'/3':i===3&&s.bolt<5?s.bolt+'/5':i===1?'':s.wear[i]?'◆◇':'◆◆')
   })
  }
  const b=s.boss,hit=b?.phase==='strike'&&!!s.target,hare=style.friend==='hare'
  const jump=b?b.jump:s.trail==='jump'&&s.now
  const duck=b?b.action==='duck'&&(b.phase==='warn'||b.phase==='wave'&&b.p<.72):s.trail==='duck'&&s.now
  $('jump').classList.toggle('call',jump)
  $('duck').classList.toggle('call',duck)
  $('slash').classList.toggle('call',hit)
  $('chain').hidden=s.free||!s.combo||!!b
  line.hidden=!b
  if(b){
   const phase=tr('Фаза ','Phase ')+b.stage+'/3'
   const mode=b.nightmare?tr('Кошмар  ·  ','Nightmare  ·  '):''
   text($('bossSign'),guardianName(b.kind))
   const seals='◆'.repeat(b.hp)+'◇'.repeat(b.maxHp-b.hp)
   text($('seals'),b.hp?seals.slice(0,2)+' '+seals.slice(2,4)+' '+seals.slice(4):'✦')
   text($('bossDistance'),mode+b.index*interval+tr(' м  ·  ',' m  ·  ')+phase)
  }
  moon.hidden=s.moon<=0||s.free||!!b
  if(!moon.hidden)text(moon,tr('Кровавая луна','Blood moon')+'   ×3   ·   '+Math.ceil(s.moon)+tr(' с',' s'))
  let key='',message=''
  if(b){
   message=tell(b)
   key=actionKey(b,hit)
  }else if(s.cursed)message=tr('Пропусти плод','Let it pass')
  else if(s.trail){
   message=direction(s,hare)
   key=s.trail==='jump'?(jump?tr('Пробел','Space'):''):s.trail==='duck'?'C':s.trail.endsWith('Left')?'A':s.trail.endsWith('Right')?'D':''
  }else if(!s.free&&s.moon>13.4)message=tr('Двойная волна','Double wave')
  if(s.burstAge>=0&&s.burstAge<1.1)message=''
  cue.hidden=!message
  if(message){
   cue.classList.toggle('act',!!(hit||b?.act||jump||duck||s.now))
   cue.classList.toggle('omen',s.cursed)
   text(cue.querySelector('span'),message)
   const k=cue.querySelector('kbd')
   k.hidden=pad.touch||!key
   text(k,key)
  }
  if(!s.free&&s.notice>0&&!s.readyCue&&!s.emptyCue)return notice(s,hare)
  if(s.cursed&&!s.notice)return ''
  if(b?.hp>0&&b.phase!=='intro'&&s.readyCue<=0&&!s.emptyCue&&s.charge===100)return pad.touch?tr('Цветок снимет одну метку','Tap the flower for one seal'):tr('R   ·   Снять одну метку','R   ·   Break one seal')
  return hint
 }
 return {update,reveal,prepareShrine}
}
