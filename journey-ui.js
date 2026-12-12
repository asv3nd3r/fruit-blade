import {tr} from './locale.js'
const $=id=>document.getElementById(id)
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const label=(id)=>[null,tr('Катана дождя','Rain Katana'),tr('Веер ветра','Wind Fan'),tr('Молот грома','Thunder Mallet')][id]
const about=id=>[null,tr('Точные взмахи заряжают сакуру','Build Sakura charge with precise cuts'),
 tr('Ветер ловит второй фрукт','A gust catches the next fruit'),
 tr('Снимает две метки босса','Break two boss seals at once')][id]

function notice(st){
 const x=st.toast
 if(x.startsWith('item'))return label(+x[4])+'  ·  '+about(+x[4])
 switch(x){
  case 'yuzu':return tr('Золотой юдзу  ·  +20% к сакуре','Golden yuzu  ·  +20% Sakura')
  case 'locked2':return tr('Победи Даруму на 217 м','Beat Daruma at 217 m')
  case 'locked3':return tr('Победи дракона на 434 м','Beat the dragon at 434 m')
  case 'spent':return tr('Гром  ·  точных взмахов катаной ','Thunder  ·  perfect katana cuts ')+st.bolt+'/5'
  case 'sleep':return tr('Дар уснул  ·  Три точных взмаха подряд','Dormant  ·  Land three perfect cuts in a row')
  case 'awake':return tr('Дар пробуждён','Gift restored')
  case 'fox':return tr('Тропа кицунэ  ·  Здоровье','Fox trail  ·  Health')
 }
 return ''
}
function direction(st,touch){
 const {trail:q,now}=st
 const right=q.endsWith('Right')
 const dir=right?'  →':'  ←'
 if(q==='jump')return now?tr('Прыгай!','Jump!'):tr('Бревно впереди','Fallen tree')
 if(q==='duck')return now?tr('Пригнись!','Duck!'):tr('Низкая ветка','Low branch')
 if(q==='secret')return tr('Собирай огни','Follow the lights')
 if(q.startsWith('fox'))return tr('За лисой','Follow the fox')+dir
 if(q.startsWith('water'))return tr('Обойди воду','Dodge the flood')+dir
 return tr('Обойди камни','Dodge the rocks')+dir
}
function tell(b){
 const dragon=b.kind==='dragon'
 if(b.phase==='win')return tr('Победа!','Victory!')
 if(b.phase==='intro')return dragon?tr('Следи за фонарями','Watch the lanterns'):tr('Перепрыгни волну','Jump over the wave')
 if(b.phase==='warn')return dragon?tr('Запомни ритм','Remember the beat'):tr('Приготовься','Get ready')
 if(b.phase==='wave')return b.jump?tr('Прыгай!','Jump!'):b.p<.72?tr('Волна','Wave'):''
 if(b.phase==='hit')return ''
 if(b.p<.25)return tr('Лови кольцо','Watch the ring')
 return b.p<=.88?tr('Сейчас!','Slice!'):''
}
export function journeyUI(control,actions){
 const bar=$('relics'),B=[...bar.children],picks=[...$('offers').children]
 const cue=$('cue'),line=$('checkpoint'),moon=$('moon')
 const labels=()=>B.forEach((b,i)=>{
  b.setAttribute('aria-label',label(i+1))
  b.title=label(i+1)+' — '+about(i+1)
 })
 labels()
 $('altar').src=window._files?.['shrine.png']||'assets/shrine.png'
 for(let i=0;i<3;i++){
  picks[i].onclick=()=>actions.offer(i+1)
  B[i].onpointerdown=e=>{e.preventDefault();control.select(i+1)}
  B[i].onclick=e=>{if(!e.detail)control.select(i+1)}
 }
 let lang='',signature=''
 function reveal(s){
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
  const b=s.boss,hit=b?.phase==='strike'&&!!s.target
  const jump=b?b.jump:s.trail==='jump'&&s.now
  const duck=s.trail==='duck'&&s.now
  $('jump').classList.toggle('call',jump)
  $('duck').classList.toggle('call',duck)
  $('slash').classList.toggle('call',hit)
  $('chain').hidden=s.free||!s.combo||!!b
  line.hidden=!b
  if(b){
   const m=(s.defeated+(b.phase==='win'?0:1))*217
   text($('bossSign'),b.kind==='dragon'?tr('Дракон питайи','Pitaya Dragon'):tr('Арбуз-дарума','Daruma'))
   $('seals').hidden=b.kind==='daruma'&&b.phase!=='strike'&&b.phase!=='win'
   text($('seals'),b.hp?'◆'.repeat(b.hp)+'◇'.repeat(3-b.hp):'✦')
   text($('bossDistance'),m+tr(' м',' m'))
  }
  moon.hidden=s.moon<=0||s.free||!!b
  if(!moon.hidden)text(moon,tr('Кровавая луна','Blood moon')+'   ×3   ·   '+Math.ceil(s.moon)+tr(' с',' s'))
  let key='',message=''
  if(b){
   message=tell(b)
   key=jump?tr('Пробел','Space'):hit?'E':''
  }else if(s.cursed)message=tr('Пропусти плод','Let it pass')
  else if(s.trail){
   message=direction(s,pad.touch)
   key=s.trail==='jump'?(jump?tr('Пробел','Space'):''):s.trail==='duck'?'C':s.trail.endsWith('Left')?'A':s.trail.endsWith('Right')?'D':''
  }else if(!s.free&&s.moon>13.4)message=tr('Двойная волна','Double wave')
  if(s.burstAge>=0&&s.burstAge<1.1)message=''
  cue.hidden=!message
  if(message){
   cue.classList.toggle('act',!!(hit||jump||duck||s.now))
   cue.classList.toggle('omen',s.cursed)
   text(cue.querySelector('span'),message)
   const k=cue.querySelector('kbd')
   k.hidden=pad.touch||!key
   text(k,key)
  }
  if(!s.free&&s.notice>0&&!s.readyCue&&!s.emptyCue)return notice(s)
  if(s.cursed&&!s.notice)return ''
  if(b?.hp>0&&b.phase!=='intro'&&s.readyCue<=0&&!s.emptyCue&&s.charge===100)return pad.touch?tr('Цветок снимет одну метку','Tap the flower for one seal'):tr('R   ·   Снять одну метку','R   ·   Break one seal')
  return hint
 }
 return {update,reveal}
}
