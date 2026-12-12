// All unlocks are cosmetic. A run never reads these values for damage, speed or points.
export const choices={
 blade:{azure:0,ember:24,jade:54},
 trail:{mist:0,rose:18,aurora:42},
 mask:{pass:0,kitsune:30,demon:72},
 burst:{sakura:0,sun:48},
 friend:{fox:0,hare:60},
 music:{auto:0,daybreak:36}
}
export const badges=['first','combo','harvest','guide','summit','night']
const key='fruit217/orchard-v1'
const integer=n=>Number.isSafeInteger(n)&&n>0?n:0
export function progress(storage){
 let data={},persistent=true
 try{storage??=localStorage;data=JSON.parse(storage.getItem(key))||{}}catch{persistent=false}
 const owned=new Set(),style={}
 for(const [slot,items] of Object.entries(choices)){
  for(const [id,cost] of Object.entries(items)){
   if(!cost||Array.isArray(data.owned)&&data.owned.includes(id))owned.add(id)
  }
  const id=data.style?.[slot]
  style[slot]=Object.hasOwn(items,id)&&owned.has(id)?id:Object.keys(items)[0]
 }
 const medals=new Set(badges.filter(id=>Array.isArray(data.badges)&&data.badges.includes(id)))
 let balance=integer(data.balance),lights=Math.min(6,integer(data.lights))
 let cut,wins,gain
 function reset(){cut=wins=gain=0}
 reset()
 function save(){
  try{
   storage.setItem(key,JSON.stringify({balance,lights,style,owned:[...owned],badges:[...medals]}))
   persistent=true
  }catch{persistent=false}
 }
 function select(slot,id){
  if(!Object.hasOwn(choices,slot)||!Object.hasOwn(choices[slot],id))return false
  if(!owned.has(id)){
   const price=choices[slot][id]
   if(balance<price)return false
   balance-=price;owned.add(id)
  }
  style[slot]=id
  save()
  return true
 }
 function update(st){
  if(st.free)return
  const count=Math.floor(st.kills/5),last=st.defeated
  const earned=Math.max(0,count-cut)+Math.max(0,last-wins)*10
  cut=Math.max(count,cut);wins=Math.max(wins,last)
  lights=Math.max(lights,Math.min(6,last))
  let bonus=0
  function grant(id,ok){
   if(ok&&!medals.has(id)){medals.add(id);bonus+=5}
  }
  grant('first',last>=1)
  grant('combo',st.bestCombo>=12)
  grant('harvest',st.burstCount>=4&&st.burstAge>=.42)
  grant('guide',st.toast==='fox')
  grant('summit',last>=6)
  grant('night',last>=7)
  if(earned+bonus){
   gain+=earned+bonus;balance+=earned+bonus
   save()
  }
 }
 return {select,owns:id=>owned.has(id),has:id=>medals.has(id),style,update,reset,
  get balance(){return balance},get lights(){return lights},get gain(){return gain},get persistent(){return persistent}}
}
