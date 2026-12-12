import {imageAsset,sizeOf} from './assets.js'

// Stage the panorama first. It doubles as the menu backdrop while the pass
// is being built, then the same Image goes into the sky shader.
export const surfaces={valley:'valley.webp'}
for(const name of ['leaf','spray','fern','cedar','shrub'])surfaces[name]=name+'.webp'
for(const [key,path] of Object.entries({pave:'worn_asphalt',bank:'mossy_stone_wall',rock:'mossy_rock',bark:'japanese_cedar_bark',dirt:'leaves_forest_ground'})){
 for(const [suffix,kind] of [['','diff'],['N','nor_gl'],['H','disp']])surfaces[key+suffix]=path+'_'+kind+'.webp'
}

export function loadPass(){
 const queue=Object.keys(surfaces).sort((a,b)=>sizeOf(surfaces[b])-sizeOf(surfaces[a]))
 queue.splice(queue.indexOf('valley'),1)
 queue.unshift('valley')
 const total=Object.values(surfaces).reduce((sum,name)=>sum+sizeOf(name),0)
 const bar=document.getElementById('load'),percent=document.getElementById('percent')
 const pending=[]
 let current=0,upload
 async function next(){
  while(queue.length){
   const key=queue.shift(),name=surfaces[key],size=sizeOf(name)
   let loaded=0
   function record(bytes){
    const n=Math.max(loaded,Math.min(size,bytes))
    current+=n-loaded
    loaded=n
    const value=Math.floor(100*current/total)
    if(percent.textContent!==value+'%'){
     percent.textContent=value+'%'
     bar.style.setProperty('--progress',value/100)
    }
   }
   const img=await imageAsset(name,record)
   if(name===surfaces.valley)document.getElementById('vista').append(img)
   record(size)
   if(upload)upload(key,img)
   else pending.push([key,img])
  }
 }
 const complete=Promise.all(Array.from({length:4},next))
 // The renderer may still be preparing geometry when a download fails.
 complete.catch(()=>{})
 return async attach=>{
  upload=attach
  for(const [key,image] of pending)upload(key,image)
  await complete
 }
}
