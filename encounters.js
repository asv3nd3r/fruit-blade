// Ranked runs share a UTC course. Only wave decisions use this stream.
// Particle counts, audio variants and individual cuts must not change the next serve.
export function dailyRoute(day=Math.floor(Date.now()/86400000)){
 let n=(day^217)>>>0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
export const interval=217
export const seasonAt=m=>Math.floor((m+30)/interval)%4
export const guardianKinds=['daruma','dragon','oni','shogun','hydra','emperor']
export const guardianAt=index=>guardianKinds[(index-1)%guardianKinds.length]

// The direction is the SAFE lane. The models, touch buttons and hit test all
// read the same action. Wind-up and travel times are in world seconds.
function threat(move,action,warn,travel){
 return {move,action,warn,travel}
}
const wave=threat('wave','jump',.76,1.3)
const crest=threat('wave','jump',.41,.92)
const seeds=threat('seeds','duck',.76,1.02)
const roll=side=>threat('rush',side,.98,1.19)
const flight=way=>threat('flight',way,1.08,1.39)
const dive=flight('duck')
const lantern={move:'lantern',action:''}
const ice=side=>threat('ice',side,1.03,1.35)
const high=threat('crown','duck',.88,1.06)
const low=threat('crown','jump',.78,1.06)
const head=way=>threat('heads',way,.77,1.12)

// A row is the approach to a particular remaining seal, not a global
// time line. A miss repeats the pattern. A charged mallet or a burst can
// skip a whole attack. Each pair of seals introduces a new variation.
const patterns={
 daruma:[
  [wave],[wave],
  [wave,crest],[seeds],
  [roll('left')],[crest,roll('right')]
 ],
 dragon:[
  [dive,lantern],[lantern],
  [flight('right'),flight('left'),lantern],[lantern],
  [dive,flight('right'),dive,lantern],[lantern]
 ],
 oni:[
  [ice('left')],[ice('right')],
  [ice('left'),wave],[ice('right'),crest],
  [ice('left'),ice('right')],[wave,ice('left'),crest]
 ],
 shogun:[
  [low],[high],
  [low,high],[high,low],
  [high,low,high],[low,high,low]
 ],
 hydra:[
  [head('right')],[head('left')],
  [head('duck'),head('right')],[head('left'),head('duck')],
  [head('left'),head('right'),head('duck')],[head('right'),head('duck'),head('left')]
 ],
 emperor:[
  [wave,ice('left')],[ice('right'),wave],
  [high,low,head('left')],[head('right'),low,high],
  [head('duck'),ice('left'),low,lantern],[lantern]
 ]
}
// Each guardian gains an extra attack in Nightmare. Never shrink the
// input window below a few hundred ms, even on a very long endless run.
const nightmareOpeners={
 daruma:seeds,dragon:flight('left'),oni:wave,shogun:high,hydra:head('duck'),emperor:ice('right')
}
const cue={wave:'bound',rush:'charge',seeds:'seeds',flight:'fly',ice:'ice',crown:'crown',heads:'heads'}
const strikeTime=.92, beatPeriod=1.04

export function encounters(stats,emit,damage,award,celebrate){
 let elapsed,span,checked,missed,chain,attack,pace
 let notes,beat,again,beatGap
 function change(phase,duration){
  const b=stats.boss
  b.phase=phase;b.p=0;b.signal=-1;b.jump=b.act=false
  elapsed=0;span=duration
 }
 function start(index){
  const kind=guardianAt(index)
  const cycle=Math.floor((index-1)/guardianKinds.length)
  const maxHp=patterns[kind].length
  stats.boss={kind,index,cycle,nightmare:cycle>0,maxHp,hp:maxHp,
   age:0,stage:1,fury:0,round:0,signal:-1,landed:false,
   move:'',action:'',combo:0,attacks:0,dir:0}
  change('intro',1.74)
  emit(kind==='dragon'?'pitaya':kind)
 }
 function prepare(){
  const b=stats.boss, broken=b.maxHp-b.hp
  const stage=1+Math.floor(broken/2)
  if(b.stage!==stage){
   b.stage=stage;b.fury=1
   emit('fury',stage)
  }
  missed=false
  chain=patterns[b.kind][broken]
  if(b.nightmare&&broken%2===0)chain=[nightmareOpeners[b.kind],...chain]
  pace=1-.035*(stage-1)-.05*Math.min(3,b.cycle)
  b.attacks=chain.length
  b.combo=0
  warn()
 }
 function warn(){
  const b=stats.boss
  attack=chain[b.combo++]
  checked=false
  b.move=attack.move
  const direction=attack.action==='left'?-1:attack.action==='right'?1:0
  b.dir=direction&&b.cycle%2?-direction:direction
  b.action=b.dir===-1?'left':b.dir===1?'right':attack.action
  if(b.move==='lantern'){
   // The second phrase has a rest. The same interval separates the preview
   // notes and the gold rings, independently of the player's swing timing.
   notes=b.stage===1?[0,1]:b.stage===2?[2,0]:[1,2]
   if(b.cycle%2)notes.reverse()
   if(b.hp%2)notes=notes.slice(1)
   beat=0
   beatGap=beatPeriod*(b.stage===2?1.5:1)
   change('warn',(notes.length-1)*beatGap+beatPeriod-strikeTime*.25)
  }else{
   change('warn',attack.warn*pace)
   emit(cue[b.move],b.dir)
  }
 }
 function ready(){
  const b=stats.boss
  return b?.phase==='strike'&&b.p>=.25&&b.p<=.88
 }
 function recover(landed,follow){
  const b=stats.boss
  b.landed=landed
  again=follow&&b.move==='lantern'&&beat+1<notes.length
  // Hold the remaining time to the next pulse. On a late frame even an
  // accepted strike just before the ring closed must be allowed to land.
  change('hit',again?Math.max(.085,beatGap-elapsed):.59)
 }
 function hit(count){
  const b=stats.boss
  if(!b?.hp||b.phase==='intro')return
  const hits=Math.min(count,b.hp)
  b.hp-=hits
  stats.kills+=hits
  award(hits*(b.hp?1200:2400))
  emit(b.hp?'crack':'victory')
  celebrate(b)
  if(!b.hp){
   b.landed=true
   change('win',1.85)
   stats.defeated++
   stats.shield=Math.min(5,stats.shield+1)
  }else recover(true,b.phase==='strike'&&hits===1)
 }
 function strike(){
  const b=stats.boss
  change('strike',b.move==='lantern'?strikeTime:1.12*pace)
  if(b.move==='lantern')b.signal=notes[beat]
 }
 function avoid(b,player){
  if(b.dir)return b.dir*player.u>=.28
  return b.action==='duck'?player.duck>=.48:player.lift>=.135
 }
 function step(dt,queuedHit,player){
  const b=stats.boss
  const before=b.p
  b.age+=dt;elapsed+=dt;b.p=Math.min(1,elapsed/span)
  b.fury=Math.max(0,b.fury-dt/.85)
  if(b.phase==='warn'&&b.move==='lantern'){
   const i=Math.floor(elapsed/beatGap)
   const next=i<notes.length&&elapsed%beatGap<.55?notes[i]:-1
   if(next!==b.signal&&next>=0)emit('signal',next)
   b.signal=next
  }
  if(b.phase==='wave'){
   // Physics runs at real speed even when the threat is in slow motion.
   const seconds=(.72-b.p)*span/(1-.58*player.aim)
   b.act=seconds>0&&seconds<=(b.action==='jump'?.50:.94)
   b.jump=b.act&&b.action==='jump'
   if(!checked&&b.p>=.72){
    checked=true
    if(avoid(b,player))emit(b.action==='jump'?'clear':'dodge',b.dir)
    else if(!missed){damage();missed=true}
   }
  }
  if(b.phase==='strike'&&before<.25&&b.p>=.25)emit('ring',Math.max(0,b.signal))
  if(b.p<1)return
  switch(b.phase){
   case 'intro':prepare();break
   case 'warn':
    if(b.move==='lantern')strike()
    else{
     change('wave',attack.travel*pace)
     if(b.move==='wave')emit('splash')
    }
    break
   case 'wave':
    if(b.combo<b.attacks)warn()
    else strike()
    break
   case 'strike':
    if(queuedHit)return
    // No more than one shield lost to a combo and its counter window.
    if(!missed){damage();missed=true}
    recover(false,true)
    break
   case 'hit':
    b.round++
    if(again){beat++;strike()}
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
