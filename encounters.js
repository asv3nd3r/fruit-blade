// Ranked runs share a UTC course. Only wave decisions use this stream.
// Particle counts, audio variants and individual cuts must not change the next serve.
export function dailyRoute(day=Math.floor(Date.now()/86400000)){
 let n=(day^217)>>>0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
export const interval=217
export const seasonAt=m=>Math.floor((m+30)/interval)%4

export function encounters(stats,emit,damage,award,celebrate){
 let elapsed,span,checked,missed,beats,beat
 // An early hit should not pull the next lantern off the preview rhythm.
 const beatPeriod=1.04, strikeTime=.92
 const gap=()=>Math.max(.12,beatPeriod-elapsed)
 function change(phase,duration){
  const b=stats.boss
  b.phase=phase;b.p=0;b.signal=-1;b.jump=false
  elapsed=0;span=duration
 }
 function start(index){
  const dragon=index%2===0
  stats.boss={kind:dragon?'dragon':'daruma',hp:3,age:0,round:0,signal:-1}
  change('intro',1.74)
  emit(dragon?'pitaya':'daruma')
 }
 function prepare(){
  const b=stats.boss
  missed=checked=false;beat=0
  beats=b.kind==='dragon'?b.hp:1
  change('warn',b.kind==='dragon'?beats*beatPeriod-.25*strikeTime:.76)
  if(b.kind==='daruma')emit('bound')
 }
 function ready(){
  const b=stats.boss
  return b?.phase==='strike'&&b.p>=.25&&b.p<=.88
 }
 function hit(count){
  const b=stats.boss
  const hits=Math.min(count,b.hp)
  b.hp-=hits
  stats.kills+=hits
  award(hits*(b.hp?1200:2400))
  emit(b.hp?'crack':'victory')
  celebrate(b)
  if(b.hp===0){
   change('win',1.85)
   stats.defeated++
   stats.shield=Math.min(5,stats.shield+1)
  }else if(b.kind==='dragon'&&b.phase!=='strike')prepare()
  else change('hit',b.kind==='dragon'?gap():.63)
 }
 function strike(){
  change('strike',stats.boss.kind==='dragon'?strikeTime:1.14-.07*(3-stats.boss.hp))
 }
 function step(dt,queuedHit,player){
  const b=stats.boss
  const before=b.p
  b.age+=dt;elapsed+=dt;b.p=Math.min(1,elapsed/span)
  const dragon=b.kind==='dragon'
  if(b.phase==='warn'&&dragon){
   const index=Math.floor(elapsed/beatPeriod)
   const cue=index<beats&&elapsed%beatPeriod<.55?index:-1
   if(cue!==b.signal&&cue>=0)emit('signal',cue)
   b.signal=cue
  }
  // Jump physics stay at real speed even when focus slows down the wave.
  if(b.phase==='wave'){
   const seconds=(.72-b.p)*span/(1-.58*player.aim)
   b.jump=seconds>0&&seconds<=.51
  }
  if(b.phase==='wave'&&!checked&&b.p>=.72){
   checked=true
   if(player.lift<.135){damage();missed=true}
   else emit('clear')
  }
  if(b.phase==='strike'){
   if(dragon)b.signal=beat
   if(before<.25&&b.p>=.25)emit('ring',beat)
  }
  if(b.p<1)return
  switch(b.phase){
   case 'intro':prepare();break
   case 'warn':
    if(dragon)strike()
    else {change('wave',1.30-.11*(3-b.hp));emit('splash')}
    break
   case 'wave':strike();break
   case 'strike':
    // A press just before closing still gets its normal contact frame.
    if(queuedHit)return
    if(!missed)damage()
    change('hit',dragon?gap():.62)
    break
   case 'hit':
    b.round++
    if(dragon&&++beat<beats)strike()
    else prepare()
    break
   case 'win':
    stats.boss=null
    if(stats.defeated<=2){
     stats.unlocked=1+stats.defeated
     stats.shrine=true
    }
    break
  }
 }
 return {start,step,hit,ready}
}
