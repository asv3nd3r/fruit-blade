// The release build gives every file its own content key. Cache Storage is
// optional (e.g. blocked storage or private browsing). Development and offline builds bypass it.
const release=typeof PASS_FILES==='undefined'?{}:PASS_FILES
// Static files only, pinned to the same public repository. Forks and
// standalone HTML never contact this origin. Validate before using a copy.
const mirror='https://raw.githubusercontent.com/asv3nd3r/fruit-blade/1910fee760e7ab0360a56f567b6c69615fc0333b/docs/assets/'
let cache,preferMirror=false
function storage(){
 if(!cache)cache=Promise.resolve().then(()=>caches.open('fruit-blade-pass-v1')).catch(()=>null)
 return cache
}
export class AssetError extends Error {}
export const sizeOf=name=>release[name]?.[0]||1

// A stall timeout resets on each chunk. A long but progressing transfer is OK.
async function receive(url,report,retry,timeout){
 const controller=new AbortController()
 let timer
 const touch=()=>{
  clearTimeout(timer)
  timer=setTimeout(()=>controller.abort(),timeout)
 }
 try{
  touch()
  const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:retry?'reload':'default'})
  if(!response.ok)throw Error('HTTP '+response.status)
  if(!response.body?.getReader)return await response.blob()
  const reader=response.body.getReader(),parts=[]
  let length=0
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   touch()
   parts.push(value)
   length+=value.byteLength
   report?.(length)
  }
  return new Blob(parts,{type:response.headers.get('content-type')||''})
 }finally{clearTimeout(timer)}
}

// Reuse the original bytes. Consume first, so a broken image or audio stream
// can't poison subsequent visits. No caching of scores, IDs or API requests.
export async function asset(name,consume,report){
 const inline=window._files?.[name]
 if(inline)return consume(await (await fetch(inline)).blob())
 const version=release[name]
 const url='assets/'+name+(version?'?v='+version[1].slice(0,16):'')
 const published=version&&location.origin==='https://asv3nd3r.github.io'&&location.pathname.startsWith('/fruit-blade/')
 const firstMirror=published&&preferMirror
 const store=version?await storage():null
 if(store){
  try{
   const hit=await store.match(url)
   if(hit)return await consume(await hit.blob())
  }catch{store.delete(url).catch(()=>{})}
 }
 for(let attempt=0;attempt<3;attempt++){
  try{
   const backup=published&&(attempt===0?firstMirror:attempt===1&&!firstMirror)
   const blob=await receive(backup?mirror+name:url,report,attempt===2,attempt?14000:6500)
   if(version&&blob.size!==version[0])throw Error('Incomplete download')
   if(version&&crypto.subtle){
    const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
    const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
    if(hash!==version[1])throw Error('Asset content mismatch')
   }else if(backup)throw Error('Could not verify alternate copy')
   const value=await consume(blob)
   if(published&&attempt===1)preferMirror=!firstMirror
   if(store)store.put(url,new Response(blob)).catch(()=>{})
   return value
  }catch(error){
   if(attempt===2)throw new AssetError(name,{cause:error})
   await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)))
  }
 }
}

export function imageAsset(name,report){
 return asset(name,async blob=>{
  const url=URL.createObjectURL(blob)
  const image=new Image()
  try{
   image.src=url
   await image.decode()
   return image
  }finally{URL.revokeObjectURL(url)}
 },report)
}

// Seed the first navigation fallback from the browser's HTTP cache only
// after a successful game start. Future navigations refresh it in launch.js.
export async function rememberPage(){
 if(!('serviceWorker' in navigator)||!('caches' in window)||window._files||DEV)return
 try{
  const controlled=navigator.serviceWorker.controller
  navigator.serviceWorker.register('./launch.js').catch(()=>{})
  if(controlled)return
  const home=new URL('./',location.href).href
  const page=await fetch(location.href,{cache:'only-if-cached',mode:'same-origin'})
  if(page.ok&&page.headers.get('Content-Type')?.includes('text/html')){
   await (await caches.open('fruit-blade-page-v1')).put(home,page)
  }
 }catch{/* A cache miss must not trigger a second document download. */}
}
