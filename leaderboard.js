import {tr} from './locale.js'
import {nickname,periods,ranking} from './ranking.js'

const $=id=>document.getElementById(id)
const format=n=>n.toLocaleString(document.documentElement.lang)

function row(entry,personal=false){
 const line=document.createElement('tr')
 const mine=personal||entry.me
 if(mine)line.className='mine'
 if(entry.rank<=3)line.classList.add('podium')
 const cell=(value)=>{
  const td=line.insertCell()
  td.textContent=value
  return td
 }
 cell(String(entry.rank).padStart(2,'0'))
 const player=cell('')
 const label=document.createElement('bdi')
 label.textContent=entry.name
 player.append(label)
 if(mine){
  const tag=document.createElement('small')
  tag.textContent=tr('Ты','You')
  player.append(tag)
 }
 cell(format(entry.values.score))
 cell(format(entry.values.distance)+tr(' м',' m'))
 return line
}

export function leaderboard(open,play){
 // Offline exports and forks don't contact the live project.
 if(location.origin!=='https://asv3nd3r.github.io'||!location.pathname.startsWith('/fruit-blade/')){
  return {panel(){},show(){},openOnLoad:()=>false}
 }
 let storage
 try{storage=window.localStorage}catch{}
 const api=ranking({storage})
 const tabs=Array.from(document.querySelectorAll('button[data-board]'))
 const field=$('nick'),form=$('scoreForm'),receipt=$('receipt'),hint=$('postHint')
 let linked=new URL(location.href).searchParams.get('board')
 let period=periods.includes(linked)?linked:'weekly'
 let attempt,mode,requestId=0
 const button=$('rankingButton')
 button.hidden=false
 button.onclick=open
 $('firstRun').onclick=$('rankPlay').onclick=play
 $('retryBoard').onclick=$('refreshBoard').onclick=refresh
 for(const tab of tabs)tab.onclick=()=>{
  if(period===tab.dataset.board)return
  period=tab.dataset.board
  refresh()
 }
 function panel(visible){
  button.disabled=visible
  button.setAttribute('aria-expanded',String(visible))
  $('leaders').hidden=!visible
  $('panel').classList.toggle('ranked',visible)
  if(!visible){requestId++;return}
  $('firstRun').hidden=mode!=='menu'
  refresh()
  $('panelTitle').focus({preventScroll:true})
 }
 async function refresh(){
  const id=++requestId
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.board===period))
  const status=$('rankStatus')
  $('scores').hidden=$('noScores').hidden=$('retryBoard').hidden=true
  $('rankPlay').hidden=true
  $('refreshBoard').disabled=true
  $('leaders').setAttribute('aria-busy','true')
  status.textContent=tr('Загружаем результаты…','Loading scores…')
  const {rows,mine,partial,error}=await api.list(period)
  if(id!==requestId)return
  $('leaders').removeAttribute('aria-busy')
  $('refreshBoard').disabled=false
  if(error){
   $('retryBoard').hidden=false
   status.textContent=tr('Не удалось загрузить рейтинг. Проверь подключение.','Could not load scores. Check your connection.')
   return
  }
  $('topRows').replaceChildren(...rows.map(entry=>row(entry)))
  $('myRow').replaceChildren()
  if(mine&&!rows.includes(mine))$('myRow').append(row(mine,true))
  $('scores').hidden=!rows.length
  $('scores').scrollTop=0
  $('noScores').hidden=!!rows.length
  $('rankPlay').hidden=mode!=='menu'||!rows.length
  status.textContent=partial?tr('Не удалось загрузить твоё место.','Could not load your rank.'):
   mine?tr('Твоё место · ','Your rank · ')+'#'+format(mine.rank):
   rows.length?tr('Лучший забег каждого игрока','Best run per player'):''
 }
 function show(next,stats,meters,elapsed,fresh){
  mode=next
  $('postRun').hidden=true
  if(fresh)attempt=mode==='play'&&!stats.free?api.start():null
  if(mode!=='fail'||!attempt)return
  if(!stats.score){
   $('postRun').hidden=false
   form.hidden=receipt.hidden=true
   hint.textContent=tr('Для рейтинга нужно набрать хотя бы 100 очков.','Score at least 100 points to enter the leaderboard.')
   return
  }
  if(!attempt.finish(stats,meters,elapsed))return
  $('postRun').hidden=false
  receipt.hidden=true
  form.hidden=false
  field.value=api.name
  field.disabled=$('sendScore').disabled=false
  field.removeAttribute('aria-invalid')
  const current=attempt
  hint.textContent=disclosure()
  current.ticket.then(data=>{
   if(attempt!==current||data.token)return
   form.hidden=true
   hint.textContent=tr('Нет связи с рейтингом. Этот забег останется на устройстве.','Leaderboard unavailable. This run stays on this device.')
  })
 }
 function invalid(){
  field.setAttribute('aria-invalid','true')
  field.focus()
  hint.textContent=tr("От 1 до 20 символов. Можно использовать буквы, цифры, пробел и _ . - '","Use 1–20 letters, digits, spaces or _ . - '")
 }
 const disclosure=()=>tr('Ник и результат увидят другие игроки.','Your nickname and score will be public.')
 field.oninput=()=>{field.removeAttribute('aria-invalid');hint.textContent=disclosure()}
 receipt.onclick=()=>{period='weekly';open()}
 form.onsubmit=async event=>{
  event.preventDefault()
  if(mode!=='fail'||form.hidden||field.disabled||!attempt)return
  const name=nickname(field.value)
  if(!name){invalid();return}
  const current=attempt
  field.disabled=$('sendScore').disabled=true
  hint.textContent=tr('Отправляем результат…','Posting score…')
  const data=await current.submit(name)
  if(current!==attempt)return
  if(data.accepted){
   form.hidden=true
   receipt.hidden=false
   const rank=data.rank?.weekly
   receipt.querySelector('span').textContent=rank?
    (data.newBest?.weekly?tr('Твой рекорд за неделю','Your weekly best'):tr('За неделю','This week'))+' · #'+format(rank):
    tr('Открыть рейтинг','View leaderboard')
   hint.textContent=''
   if($('panel').hidden)receipt.onclick()
   else if(!$('leaders').hidden)refresh()
   return
  }
  const code=data.error
  if(code==='network'||code==='rate_limited'||code==='bad_name'){
   field.disabled=$('sendScore').disabled=false
   if(code==='bad_name'){invalid();return}
   hint.textContent=tr('Не удалось подтвердить отправку. Попробуй ещё раз.','Could not confirm your score. Please try again.')
   return
  }
  form.hidden=true
  hint.textContent=code==='run_used'?tr('Забег уже отправлен. Проверь рейтинг.','Already sent. Check the leaderboard.'):
   tr('Забег не прошёл проверку рейтинга.','This run could not be verified.')
 }
 return {panel,show,openOnLoad(){
  const open=periods.includes(linked)
  linked=null
  return open
 }}
}
