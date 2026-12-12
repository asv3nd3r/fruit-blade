import {qualityMode,qualityModes} from './graphics.js'
import {collection} from './collection.js'
import {tr,toggleLanguage} from './locale.js'
import {trackModes} from './score.js'
import {leaderboard} from './leaderboard.js'
const $=id=>document.getElementById(id)
const read=key=>{try{return JSON.parse(localStorage.getItem('fruit217/'+key))||{}}catch{return {}}}
const store=(key,x)=>{try{localStorage.setItem('fruit217/'+key,JSON.stringify(x))}catch{}}
const reduced=matchMedia('(prefers-reduced-motion)').matches
export const config={sense:90,grain:0,motion:!reduced,lightning:!reduced,follow:true,fov:74,
 music:62,effects:82,ambience:69,track:'auto',muted:false}
const saved=read('settings')
const channels=['music','effects','ambience']
if(trackModes.includes(saved.track))config.track=saved.track
for(const key of channels)if(Number.isInteger(saved[key])&&saved[key]>=0&&saved[key]<=100)config[key]=saved[key]
for(const key of ['motion','lightning','follow','muted'])if(typeof saved[key]==='boolean')config[key]=saved[key]
for(const [k,a,b] of [['grain',0,100],['fov',50,105],['sense',25,185]])if(Number.isInteger(saved[k])&&saved[k]>=a&&saved[k]<=b)config[k]=saved[k]
const best=read('best')
export function saveBest(st,distance){
 if(st.free)return
 best.score=Math.max(best.score||0,st.score)
 best.distance=Math.floor(Math.max(best.distance||0,distance))
 best.combo=Math.max(best.combo||0,st.bestCombo)
 store('best',best)
}
function keys(touch){
 return touch?[
  [tr('Движение','Move'),tr('Левый стик','Left stick')],
  [tr('Бег','Sprint'),tr('Стик до упора','Push stick to the edge')],
  [tr('Обзор','Look'),tr('Свайп по сцене','Drag on the scene')],
  [tr('Взмах','Slice'),tr('Кнопка с мечом','Sword button')],
  [tr('Смена дара','Switch gift'),tr('Значки даров','Gift icons')],
  [tr('Удар сакуры','Sakura Burst'),tr('Цветок','Flower button')],
  [tr('Замедление','Slow motion'),tr('Песочные часы','Hourglass')],
  [tr('Прыжок и приседание','Jump and crouch'),tr('Стрелки ↑ / ↓','Arrows ↑ / ↓')],
  [tr('Фонарь и пауза','Light and pause'),tr('Справа сверху','Top right')]
 ]:[
  [tr('Движение','Move'),'W A S D'],
  [tr('Обзор','Look'),tr('Мышь или стрелки','Mouse or arrow keys')],
  [tr('Бег','Sprint'),tr('Удерживай Shift','Hold Shift')],
  [tr('Взмах','Slice'),tr('ЛКМ или E','Left click or E')],
  [tr('Смена дара','Switch gift'),'1 / 2 / 3'],
  [tr('Удар сакуры','Sakura Burst'),'R'],
  [tr('Замедление','Slow motion'),tr('Удерживай ПКМ или нажми Q','Hold right click or toggle Q')],
  [tr('Прыжок / присесть','Jump / crouch'),tr('Пробел / C','Space / C')],
  [tr('Фонарь / звук / интерфейс','Light / audio / HUD'),'F / M / H'],
  [tr('Пауза','Pause'),tr('Esc или P','Esc or P')]
 ]
}
export function menus(control,audio,actions,path){
 config.quality=qualityMode(control.touch,saved.quality)
 const available=()=>trackModes.filter(k=>k!=='daybreak'||path.owns(k))
 if(!available().includes(config.track))config.track='auto'
 const gallery=collection(path,audio,()=>{sheet('collection');$('panelTitle').focus({preventScroll:true})},id=>{
  config.track=id;syncSound()
 },()=>config.track)
 let nested=false,previewId=0
 const board=leaderboard(()=>sheet('leaders'),()=>{back();actions.start()})
 function stopPreview(){
  previewId++
  audio.stopPreview()
  $('audition').setAttribute('aria-pressed','false')
  $('audition').removeAttribute('data-loading')
 }
 async function preview(){
  const id=++previewId
  $('audition').setAttribute('aria-pressed','true')
  $('audition').setAttribute('data-loading','')
  const ok=await audio.audition(audio.selected)
  if(id!==previewId)return
  $('audition').removeAttribute('data-loading')
  $('audition').setAttribute('aria-pressed',String(ok))
  if(!ok)$('mixHint').textContent=tr('Не удалось загрузить тему. Попробуй ещё раз.','Could not load this track. Try again.')
  else soundLabel()
 }
 function sheet(active,fromSettings=false){
  stopPreview()
  nested=fromSettings
  const shown=!!active
  $('front').hidden=shown;$('panel').hidden=!shown
  $('panelTitle').textContent=active==='collection'?tr('Путь сакуры','Sakura path'):active==='keys'?tr('Управление','Controls'):active==='mix'?tr('Звук','Sound'):active==='leaders'?tr('Рейтинг','Leaderboard'):tr('Настройки','Settings')
  $('collection').hidden=active!=='collection'
  $('wardrobe').disabled=active==='collection'
  if(active==='collection')gallery.render()
  board.panel(active==='leaders')
  $('keys').hidden=active!=='keys';$('prefs').hidden=active!=='prefs'
  $('mix').hidden=active!=='mix';$('soundButton').disabled=active==='mix'
  if(active==='mix')soundLabel()
  $('controls').disabled=active==='keys';$('settings').disabled=active==='prefs'
  $('menu').classList.toggle('shade',shown||$('title').hidden)
  $('panel').scrollTop=0
 }
 function back(){
  if($('panel').hidden)return false
  const fromCollection=!$('collection').hidden
  const returnToBoard=!$('leaders').hidden
  sheet(nested?'prefs':null)
  if(fromCollection)$('wardrobe').focus({preventScroll:true})
  if(returnToBoard)$('rankingButton').focus({preventScroll:true})
  return true
 }
 function fillKeys(){
  $('keys').replaceChildren()
  for(const [k,v] of keys(control.touch)){
   const row=document.createElement('div');row.className='item'
   const name=document.createElement('span');name.textContent=v;row.append(k,name);$('keys').append(row)
  }
  const hint=document.createElement('p')
  hint.style.cssText='font-size:14px;margin-top:13px;opacity:.88;max-width:38em'
  hint.textContent=tr('Одно нажатие — один взмах. Нажми, когда в центре вспыхнет золотое кольцо, чтобы получить ×3. Если промахнёшься, дождись, пока исчезнет красная дуга.','Press once per swing. Time your tap with the gold ring for triple points. If you miss, wait for the red arc to disappear.')
  if(!control.touch)hint.textContent+=tr(' Если курсор виден, зажми мышь и тяни для обзора.',' If the cursor stays visible, drag to look around.')
  $('keys').append(hint)
  const special=document.createElement('p')
  special.style.cssText=hint.style.cssText
  special.textContent=tr('Катана даёт 5% заряда за попадание и 10% за точный взмах. Золотой юдзу даёт ещё 20%. Полный цветок разрежет все обычные плоды или снимет одну метку босса.','A katana hit adds 5% Sakura charge, a perfect swing 10%. A golden yuzu adds 20%. A full flower clears all ordinary fruit or breaks one guardian seal.')
  $('keys').append(special)
  for(const text of [
   tr('Пропускай чёрные плоды с крестом. Перепрыгивай волны Дарумы и повторяй ритм фонарей дракона. Следуй за духом леса, чтобы вернуть здоровье.','Let black fruit marked with a cross pass. Jump over Daruma’s waves and follow the dragon’s lanterns. Follow your spirit guide to heal.'),
   control.touch?tr('На арене сдвигай стик в сторону стрелки. При новой атаке приседание сбрасывается.','In battle, move the stick in the direction of the arrow. A new attack resets crouch.'):tr('На арене нажимай A или D в сторону стрелки. Между атаками отпускай C.','In battle, move with A or D in the direction of the arrow. Release C between attacks.'),
   tr('После двух попаданий по тебе выбранный дар уснёт. Три точных взмаха катаной подряд его пробудят. Молоту нужно пять точных взмахов для нового заряда.','After you take two hits, your equipped gift goes dormant. Three perfect katana swings in a row wake it. Five perfect swings recharge the mallet.'),
   tr('Маршрут дня меняется в полночь по UTC. В новом забеге дары нужно открыть заново.','The daily course resets at midnight UTC. Unlock the gifts anew on each run.')
  ]){
   const p=document.createElement('p')
   p.style.cssText=hint.style.cssText;p.textContent=text;$('keys').append(p)
  }
 }
 fillKeys()
 $('controls').onclick=()=>sheet('keys');$('settings').onclick=()=>sheet('prefs');$('back').onclick=back
 $('soundButton').onclick=()=>sheet('mix');$('soundSettings').onclick=()=>sheet('mix',true)
 $('audition').onclick=()=>audio.preview?stopPreview():preview()
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview()})
 window.addEventListener('pagehide',stopPreview)
 $('speaker').onclick=$('audio').onclick=actions.mute
 // If the browser blocks autoplay, retry synchronously on the first user gesture.
 // Keep the audio button itself as a one-click unlock in that state.
 const unlock=e=>{
  if(e.target.closest?.('#speaker,#audio')||e.code==='KeyM')return
  if(!audio.ctx||audio.blocked)audio.wake()
 }
 for(const type of ['pointerdown','keydown','click'])document.addEventListener(type,unlock,true)
 for(const id of ['menu','shrine']){
  const root=$(id)
  root.addEventListener('pointerover',e=>{
   const b=e.target.closest('button:enabled')
   if(e.pointerType==='mouse'&&b&&!b.contains(e.relatedTarget))audio.ui(true)
  })
  root.addEventListener('click',e=>{
   if(e.target.closest('button:enabled')&&!e.target.closest('#speaker,#audio,#start,#alt,#audition,#offers'))audio.ui(false)
  },true)
 }
 function speaker(){
  const btn=$('speaker')
  btn.classList.toggle('locked',audio.blocked)
  btn.setAttribute('aria-pressed',String(!audio.muted&&!audio.blocked))
  btn.setAttribute('aria-label',audio.blocked?tr('Включить звук','Enable sound'):tr('Звук','Audio'))
  document.body.classList.toggle('mute',audio.muted||audio.blocked)
 }
 audio.onState=speaker
 const set=(id,v)=>$(id).querySelector('span').textContent=v
 const yes=b=>b?tr('Вкл.','On'):tr('Выкл.','Off')
 function soundLabel(){
  const auto=config.track==='auto'
  const titles={daybreak:tr('Рассвет','Daybreak'),crossing:tr('Перевал','Crossing'),storm:tr('Гроза','Storm'),lanterns:tr('Фонари','Lanterns')}
  $('trackNumber').textContent=auto?tr('АВТО · ПО ХОДУ ИГРЫ','AUTO · ADAPTIVE'):
   '0'+available().indexOf(config.track)+' / 0'+(available().length-1)
  $('trackName').textContent=titles[audio.selected]
  for(const k of channels){
   $(k).value=config[k]
   $(k+'Value').textContent=config[k]+'%'
  }
  $('audition').disabled=audio.muted||!config.music
  $('mixHint').textContent=audio.muted?tr('Включи звук, чтобы послушать музыку.','Turn audio on to preview the music.'):
   !config.music?tr('Прибавь громкость музыки, чтобы послушать тему.','Turn up the music to preview a track.'):
   auto?tr('У каждого хранителя и Кровавой луны своя тема. В прогулке звучат «Фонари». В меню и святилище музыка меняется автоматически.','Each guardian and the Blood Moon have a theme. Free roam plays Lanterns. The menu and shrine have their own music.'):
    tr('Эта тема звучит весь забег и в прогулке. Для музыки боссов выбери «Авто».','This track loops in both game modes. Choose Auto for guardian themes.')
  set('audio',yes(!audio.muted))
  speaker()
 }
 function syncSound(){
  if(audio.muted||!config.music)stopPreview()
  soundLabel();store('settings',config)
 }
 function skip(delta){
  const list=available(),i=list.indexOf(config.track)
  config.track=list[(i+delta+list.length)%list.length]
  syncSound()
  if(audio.preview)preview()
 }
 $('nextTrack').onclick=()=>skip(1);$('prevTrack').onclick=()=>skip(-1)
 for(const k of channels)$(k).oninput=e=>{config[k]=Number(e.target.value);audio.mix();syncSound()}
 const picker=$('quality')
 for(const id of qualityModes(control.touch))picker.add(new Option('',String(id)))
 function label(){
  for(const k of ['motion','lightning','follow'])set(k,yes(config[k]))
  soundLabel()
  const labels=control.touch?[tr('Авто · моб.','Mobile auto'),tr('Детали','Detail'),tr('Экономия','Battery')]:
   [tr('Авто · ПК','Desktop auto'),tr('Кино','Cinematic'),tr('Скорость','Performance'),tr('Ultra · до 4K','Ultra · up to 4K')]
  for(const option of picker.options)option.textContent=labels[option.value]
  picker.value=config.quality
  $('angle').textContent=config.fov+'°'
  $('grainValue').textContent=config.grain+'%'
  $('grain').value=config.grain
  $('sensitivity').value=config.sense;$('fov').value=config.fov
 }
 label()
 function refresh(){label();store('settings',config);actions.refresh()}
 for(const k of ['motion','lightning','follow'])$(k).onclick=()=>{config[k]=!config[k];refresh()}
 picker.onchange=()=>{config.quality=+picker.value;refresh();actions.quality()}
 $('sensitivity').oninput=e=>{config.sense=+e.target.value;refresh()}
 $('grain').oninput=e=>{config.grain=+e.target.value;refresh()}
 $('fov').oninput=e=>{config.fov=+e.target.value;refresh()}
 if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)$('full').hidden=true
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else await(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
  }catch{}
 }
 $('lamp').onclick=actions.lamp;$('pause').onclick=actions.pause
 $('start').onclick=actions.start;$('alt').onclick=actions.alt
 function show(mode,stats,elapsed,meters,freshRun=false){
  const play=mode==='play',home=mode==='menu',pause=mode==='pause'
  $('menu').hidden=play;$('hud').hidden=!play;$('damage').hidden=!play;$('touch').hidden=!play||!control.touch
  board.show(mode,stats,meters,elapsed,freshRun)
  if(play){stopPreview();return}
  const dawn=mode==='dawn',finished=stats.dawn&&mode==='fail'
  gallery.header()
  $('menu').classList.toggle('dawn',dawn)
  $('lanternLine').hidden=!home&&!dawn
  $('earned').hidden=!path.gain||stats.free||home
  $('earned').textContent=tr('Лепестки за забег  +','Petals earned  +')+path.gain
  audio.free=!!stats.free
  audio.atHome=home
  $('language').hidden=!home
  $('language').onclick=()=>{
   const collectionOpen=!$('collection').hidden
   const rankingOpen=!$('leaders').hidden
   toggleLanguage();fillKeys();label();show(mode,stats,elapsed,meters)
   if(collectionOpen)sheet('collection')
   if(rankingOpen)sheet('leaders')
  }
  $('title').hidden=!home;$('state').hidden=home
  $('stamp').textContent=home?tr('Перевал 217   /   Гумма, Япония','Route 217   /   Gunma, Japan'):stats.free?tr('Прогулка','Free roam'):tr('Перевал 217   /   ','Route 217   /   ')+meters+tr(' м',' m')
  $('state').textContent=dawn?tr('Рассвет','Daybreak'):finished?tr('Перевал пройден','Pass cleared'):pause?tr('Пауза','Paused'):tr('Итоги','Run over')
  $('copy').textContent=dawn?
   tr('Шестой фонарь зажёгся. Луна побледнела, и в садах снова запели птицы. Можно сохранить результат или уйти в Кошмар с тем же счётом. Там хранители меняют атаки.','The sixth lantern glows. The moon fades and the birds return to the orchards. Finish here or carry your score into Nightmare, where the guardians know new moves.'):
   home?tr('Кровавая луна разбудила духов сада. Разрезай фрукты, обходи ловушки и зажги шесть фонарей до рассвета. Каждые 217 м тебя ждёт хранитель.','The Blood Moon woke the orchard spirits. Slice fruit, dodge traps and light six lanterns before dawn. A guardian awaits every 217 m.'):
   stats.free?tr('Пройдено ','Distance ')+meters+tr(' м',' m'):
    tr('Счёт ','Score ')+stats.score+'   ·   '+tr('Разрезано ','Sliced ')+stats.kills+'   ·   '+tr('Лучшая серия ','Best combo ')+stats.bestCombo
  $('record').hidden=(!best.score&&!best.distance)||stats.free
  $('record').textContent=tr('Рекорды   /   ','Bests   /   ')+(best.score||0)+tr(' очк.  ·  ',' pts  ·  ')+(best.distance||0)+tr(' м',' m')
  $('startText').textContent=dawn?tr('Войти в Кошмар','Enter Nightmare'):home?tr('Начать забег','Start run'):pause?tr('Продолжить','Resume'):tr('Ещё раз','Run again')
  $('alt').textContent=dawn?tr('Завершить забег','Finish run'):home?tr('Прогулка','Free roam'):tr('В главное меню','Main menu')
  sheet(home&&board.openOnLoad()?'leaders':null)
 }
 return {show,label,syncSound,back}
}
