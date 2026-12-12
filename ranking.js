// Only the publishable project key belongs in the browser. See leaderboard.json for server rules.
const key='unbase_7tz9w32li5st.pk.zu4u32l5Cqh9dlnkqSbxVXITkSd_HRsLvsW8pgKT1l4'
const root='https://api.unbase.dev/v1/projects/'+key.split('.')[0]+'/leaderboards/'
export const periods=['daily','weekly','all']

export function nickname(value){
 const name=value.normalize('NFC').trim().replace(/ +/g,' ')
 return /^[\p{L}\p{N} _.'-]{1,20}$/u.test(name)?name:''
}

export function ranking({request=fetch,storage}={}){
 function read(field){
  try{return storage.getItem('fruit217/'+field)||''}catch{return ''}
 }
 function save(field,value){
  try{storage.setItem('fruit217/'+field,value)}catch{}
 }
 let device=read('device')
 if(!/^[a-zA-Z0-9_-]{8,64}$/.test(device)){
  device=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
  save('device',device)
 }
 let name=nickname(read('name'))
 async function call(path,body){
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),6500)
  try{
   const headers={apikey:key}
   if(body)headers['Content-Type']='application/json'
   const res=await request(root+path,{
    method:body?'POST':'GET',headers,body:JSON.stringify(body),
    signal:controller.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'
   })
   const data=await res.json()
   if(!res.ok)return {error:data?.error?.code||'network'}
   return data||{error:'network'}
  }catch{return {error:'network'}}
  finally{clearTimeout(timeout)}
 }
 // Each attempt owns its start token, including when a previous request is still in flight.
 function start(){
  const ticket=call('runs/start',{device})
  let result,pending=false
  return {
   ticket,
   finish(stats,distance,elapsed){
    if(result||!stats.done||stats.free||!stats.score)return false
    result={score:stats.score,distance:Math.floor(distance),sliced:stats.kills,seconds:Math.ceil(elapsed)}
    return true
   },
   async submit(input){
    const valid=nickname(input)
    if(!valid)return {error:'bad_name'}
    if(!result||pending)return {error:'no_run'}
    pending=true
    const {token,error}=await ticket
    if(!token)return {error:error||'network'}
    const data=await call('runs/submit',{token,name:valid,values:result})
    if(data.accepted){
     name=valid
     save('name',name)
    }else if(['network','bad_name','rate_limited'].includes(data.error))pending=false
    return data
   }
  }
 }
 async function list(period){
  if(!periods.includes(period))return {error:'invalid_period'}
  const path='boards/'+period+'/'
  const top=await call(path+'top?limit=10&device='+device)
  if(!Array.isArray(top.rows))return {error:top.error||'network'}
  const mine=top.rows.find(row=>row.me)
  if(mine||top.rows.length<10)return {rows:top.rows,mine}
  // Request only our own position if it isn't already in the first ten.
  const around=await call(path+'around?span=1&device='+device+'&period='+encodeURIComponent(top.periodKey))
  const extra=around.rows?.find(row=>row.me)
  return {rows:top.rows,mine:extra,partial:!Array.isArray(around.rows)}
 }
 return {start,list,get name(){return name}}
}
