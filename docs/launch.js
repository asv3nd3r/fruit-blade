// Same-scope document only. Leave assets, leaderboard requests, and every
// other GitHub Pages project alone. The query selects language or board in JS.
const home=self.registration.scope
const cacheName='fruit-blade-page-v1'
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))

self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.mode!=='navigate'||request.method!=='GET')return
 const path=request.url.split('?')[0]
 if(path!==home&&path!==home+'index.html')return
 const stored=caches.open(cacheName).then(store=>store.match(home)).catch(()=>null)
 const live=fetch(request).then(async response=>{
  if(!response.ok||!response.headers.get('Content-Type')?.includes('text/html'))return response
  // Wait for the body too. A server can send headers and then stall.
  const page=response.clone()
  await page.arrayBuffer()
  return response
 })
 // Keep refreshing a slow connection in the background. On the next
 // navigation a working network wins again, including after a deployment.
 event.waitUntil(live.then(async response=>{
  if(!response.ok||!response.headers.get('Content-Type')?.includes('text/html'))return
  const copy=response.clone()
  const cache=await caches.open(cacheName)
  await cache.put(home,copy)
 }).catch(()=>{}))
 event.respondWith((async()=>{
  const copy=await stored
  if(!copy)return live
  const result=await Promise.race([live.catch(()=>null),delay(1200)])
  return result?.ok?result:copy
 })())
})
