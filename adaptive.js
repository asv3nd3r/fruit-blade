// Only feed active gameplay frames. A step changes the render budget, so
// leave a second for the GPU to settle before measuring the new setting.
export function adaptiveQuality(){
 let step=0,elapsed=0,frames=0,slow=0,fast=0,cooldown=0,trial=0,recovery=5
 function interrupt(){
  elapsed=frames=slow=fast=0
 }
 function reset(){
  interrupt()
  step=cooldown=trial=0
  recovery=5
 }
 function sample(dt){
  if(!Number.isFinite(dt)||dt<=0)return null
  const seconds=Math.min(.1,dt)
  if(cooldown>1e-9){
   cooldown-=seconds
   return null
  }
  elapsed+=seconds
  frames++
  if(elapsed<1-1e-9)return null
  const fps=frames/elapsed+1e-9
  elapsed=frames=0
  slow=step<2&&fps<33?slow+1:0
  fast=step>0&&fps>=50?fast+1:0
  if(slow>=2){
   step++
   // If the better setting immediately proved too expensive, retry later.
   recovery=trial>0?15:5
   trial=0
  }else if(fast>=recovery){
   step--
   trial=3
   recovery=5
  }else{
   if(trial>0)trial--
   return null
  }
  slow=fast=0
  cooldown=1
  return step
 }
 return {sample,reset,interrupt,get step(){return step}}
}
