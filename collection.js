import {tr} from './locale.js'
import {choices,badges} from './progress.js'
import {guardianName} from './journey-ui.js'
import {guardianKinds,interval} from './encounters.js'
const $=name=>document.getElementById(name)
const attrs=(el,key,value)=>el.setAttribute(key,String(value))
const labels={
 blade:['Катана','Katana'],trail:['След','Trail'],mask:['Маска','Mask'],burst:['Сакура','Burst'],friend:['Спутник','Guide'],music:['Музыка','Music'],
 azure:['Летний дождь','Summer rain'],ember:['Угли','Embers'],jade:['Нефрит','Jade'],
 mist:['Туман','Mist'],rose:['Дикая роза','Wild rose'],aurora:['Сияние','Aurora'],
 pass:['Перевал 217','Route 217'],kitsune:['Кицунэ','Kitsune'],demon:['Красный они','Red oni'],
 sakura:['Цветение','Blossom'],sun:['Полуденное солнце','Midday sun'],
 fox:['Лисица','Fox'],hare:['Лунный заяц','Moon hare'],auto:['По ходу игры','Adaptive'],daybreak:['Рассвет','Daybreak'],
 first:['Победи Даруму','Defeat Daruma'],combo:['Собери серию из 12','Land a combo of 12'],
 harvest:['Срежь 4 плода ударом сакуры','Slice 4 fruit in one burst'],guide:['Догони духа леса','Catch the forest spirit'],
 summit:['Верни рассвет','Bring back the dawn'],night:['Победи в первом бою Кошмара','Win the first Nightmare fight']
}
const name=id=>tr(...labels[id])
const art=(body,fill='none')=>'<svg aria-hidden="true" viewBox="0 0 100 100"><g fill="'+fill+'">'+body+'</g></svg>'
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const flower=art(repeat(5,i=>'<path transform="rotate('+i*72+' 50 50)" d="M50 46Q19 23 42 7L50 14 58 7Q81 23 50 46Z"/>')+'<circle cx="50" cy="50" r="5"/>','currentColor')
const mask=(oni=false)=>art(
 '<path d="M12 47 8 7 36 23Q50 19 64 23L92 7 88 47Q96 69 73 78L60 92H40L27 78Q4 69 12 47Z" fill="'+(oni?'#e54736':'#fff4d5')+'" stroke="#ffca76" stroke-width="2"/>'+
 '<path fill="#301e2c" stroke="none" d="M14 43 44 55Q35 69 14 43 M86 43 56 55Q65 69 86 43 M42 73Q50 68 58 73L50 80Z"/>'+
 '<path fill="'+(oni?'#ffe791':'#c23635')+'" stroke="none" d="M16 21 31 30 19 39Z M84 21 69 30 81 39Z M40 33 50 38 60 33 50 56Z M19 57 34 65 16 62Z M81 57 66 65 84 62Z"/>'+
 (oni?'<path d="M31 37 21 2 48 29 M69 37 79 2 52 29 M36 77 33 66 44 81 M64 77 67 66 56 81" fill="#ffe59f" stroke="#87521d"/>':''))
function icon(slot,id){
 const color={azure:'#83dfff',ember:'#ff7547',jade:'#56f5ba',mist:'#87deff',rose:'#ff698f',aurora:'#51fdc7',sun:'#ffd25a',sakura:'#ff79b1'}[id]||'#ffd38f'
 if(slot==='mask')return id==='pass'?art('<path d="M50 5 88 24V76L50 95 12 76V24Z" stroke-width="4"/><text x="50" y="61" font-size="30" text-anchor="middle" fill="currentColor">217</text>'):mask(id==='demon')
 if(slot==='friend')return id==='fox'?mask():art('<path d="M35 54C10 4 28-14 48 46H52C71-14 90 4 65 54Q95 89 50 94Q5 89 35 54Z" fill="#fff2dd"/><path stroke="#323047" stroke-width="6" d="M36 71v1M64 71v1M49 80h2"/>')
 if(slot==='burst')return flower.replaceAll('currentColor',color)
 if(slot==='music')return art('<path d="M5 52h9m6-10v20m10-31v42m10-60v76m10-56v38m10-46v54m10-65v72m10-45v21m6-10h9" stroke-width="5" stroke="'+(id==='auto'?'#ffb2bd':color)+'"/>')
 if(slot==='blade')return art('<path d="M73 71Q30 49 6 5Q39 43 78 66Z"/><path d="M68 78 83 60M78 72 94 87" stroke="#ffd197" stroke-width="6"/>',color)
 return art('<path d="M7 85Q19 39 98 12Q37 42 7 85 M22 88Q40 54 97 31Q36 67 22 88Z"/>',color)
}
// Six paper lanterns on a sagging rope. The small diamond is the wick.
function lanterns(count){
 return '<svg aria-hidden="true" viewBox="0 0 302 65"><path d="M0 1Q151 31 302 1" stroke="#ffdd9e88"/>'+
 repeat(6,i=>'<g transform="translate('+(26+50*i)+' '+(16-1.65*(i-2.5)**2)+')"><g class="lantern '+(i<count?'on':'')+'" style="animation-delay:-'+i*.48+'s"><path d="M0 0v7m0 32v6" stroke-width="2"/><rect x="-12" y="8" width="24" height="30" rx="10" fill="currentColor" fill-opacity=".21"/><path d="M-11 15h22m-22 16h22" opacity=".56"/><path d="M0 17 4 23 0 29-4 23Z" fill="currentColor"/><path d="M-6 8H6M-6 38H6" stroke-width="3"/></g></g>')+'</svg>'
}
export function collection(profile,audio,open,setTrack,track){
 let slot='blade',tab=0
 const root=$('collection'),button=$('wardrobe'),line=$('lanternLine')
 const original=document.querySelector('#goal .shield').outerHTML
 button.onclick=()=>{tab=0;open()}
 line.onclick=()=>{tab=1;open()}
 function header(){
  button.innerHTML=flower+'<span>'+tr('Лепестки','Petals')+'</span> '+profile.balance
  attrs(button,'aria-label',tr('Путь сакуры. Лепестки ','Sakura path. Petals ')+profile.balance)
  line.innerHTML=lanterns(profile.lights)+'<small>'+profile.lights+' / 6</small>'
  attrs(line,'aria-label',tr('Хранители','Guardians')+' '+profile.lights+'/6')
  const badge=document.querySelector('#goal .shield')
  badge.outerHTML=profile.style.mask==='pass'?original:mask(profile.style.mask==='demon').replace('<svg ','<svg class="shield" ')
 }
 function render(){
  header()
  const tabs=[tr('Коллекция','Collection'),tr('Хранители','Guardians'),tr('Награды','Badges')]
  let content='<div class="pathTabs">'+tabs.map((text,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+text+'</button>').join('')+'</div>'
  if(tab===0){
   content+='<div class="pathSlots">'+Object.keys(choices).map(k=>'<button data-slot="'+k+'" aria-pressed="'+(k===slot)+'">'+name(k)+'</button>').join('')+'</div>'
   const active=slot==='music'?track():profile.style[slot]
   content+='<div class="objects">'+Object.entries(choices[slot]).map(([id,cost])=>{
    const owned=profile.owns(id),equipped=id===active,disabled=!owned&&profile.balance<cost
    let action=equipped?'✓ '+tr('Выбрано','Equipped'):owned?tr('Выбрать','Equip'):
     (disabled?'':tr('Купить','Buy'))+' '+flower+cost
    return '<button data-item="'+id+'" aria-pressed="'+equipped+'" '+(disabled||equipped?'disabled':'')+'>'+icon(slot,id)+'<b>'+name(id)+'</b><small>'+action+'</small></button>'
   }).join('')+'</div>'
   content+='<p>'+tr('За каждые 5 разрезов получаешь 1 лепесток, за победу над хранителем ещё 10. Облики не влияют на счёт.','Earn a petal every 5 slices and 10 for each guardian. Cosmetics have no effect on scores.')+'</p>'
  }else{
   const ids=tab===1?guardianKinds:badges
   content+='<ol>'+ids.map((id,i)=>{
    const lit=tab===1?i<profile.lights:profile.has(id)
    return '<li class="'+(lit?'earned':'')+'"><span>'+(lit?'✦':'◇')+'</span>'+(tab===1?guardianName(id) :name(id))+'<b>'+(tab===1?(i+1)*interval+tr(' м',' m'):'+5 '+flower)+'</b></li>'
   }).join('')+'</ol><p>'+(tab===1?tr('Зажги шесть фонарей за один забег, чтобы встретить рассвет.','Light all six lanterns in one run to reach daybreak.'):tr('Каждую награду можно получить один раз.','Each badge pays out once.'))+'</p>'
  }
  content+='<small class="keep">'+(profile.persistent?tr('Прогресс хранится в этом браузере.','Progress is saved in this browser.'):tr('Память браузера недоступна. Прогресс сохранится только до закрытия страницы.','Storage unavailable. Progress will be lost when you close this page.'))+'</small>'
  root.innerHTML=content
 }
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  const item=b.dataset.item
  if(item){
   const owned=profile.owns(item)
   if(!profile.select(slot,item))return
   if(slot==='music')setTrack(item)
   audio.event(owned?'fox':'yuzu')
  }else if(b.dataset.slot)slot=b.dataset.slot
  else tab=Number(b.dataset.tab)
  render()
  if(e.detail===0)root.querySelector(item||b.dataset.slot?'[data-slot="'+slot+'"]':'[data-tab="'+tab+'"]')?.focus({preventScroll:true})
 }
 return {header,render}
}
