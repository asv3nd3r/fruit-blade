// The same performance drives the painted eyes and the articulated heads.
// Use the encounter clock (also slowed by focus), never a wall-clock timer.
const {sin,cos,max,min,PI}=Math
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function expression(b,lookX,lookY){
 const {age:t,phase,p,stage=1,signal,action,dir,fury=0}=b
 const strike=phase==='strike',win=phase==='win',hit=phase==='hit'&&b.landed!==false
 const recoil=hit?sin(PI*p)*(1-p)*2:win?smooth(p*13):0
 const inhale=phase==='warn'&&b.move!=='lantern'?smooth(p*1.5):0
 const lunge=phase==='wave'?1-smooth(1.6*p):0
 const alarm=clamp(recoil+fury*.48)
 const blink=1-smooth(Math.abs(t%3.46-2.71)/.115)
 const rage=(stage-1)*.5
 const shout=clamp(fury+win*smooth(p*14)+lunge+strike*(1-smooth(p*1.73)))
 const gaze=phase==='warn'&&b.move==='lantern'&&signal>=0
 const aim=phase==='warn'&&(action==='left'||action==='right')?-dir*.48:0
 return {
  alarm,blink,inhale,lunge,rage,shout,t,
  irisX:clamp(.5+.5*(gaze?(signal-1)*.86:aim+lookX+.16*sin(2*t)))*2-1,
  irisY:gaze?.69:clamp(.5+.5*lookY+.06*cos(1.2*t))*2-1,
  open:max(.035,(1-blink*(1-alarm))*(1-.15*rage-.44*inhale+.39*alarm+.14*lunge))
 }
}

// Daruma ink remains conformal to the wet sphere. Reuse the paths and texture,
// changing only the mask, at most 30 times a second while the guardian is visible.
export function darumaInk(T){
 const canvas=document.createElement('canvas')
 const px=512
 canvas.width=canvas.height=px
 const g=canvas.getContext('2d')
 g.translate(px/2,px/2);g.scale(px/200,px/200)
 g.lineCap='round';g.lineJoin='round'
 function gradient(y,r,a,b){
  const f=g.createLinearGradient(0,y,0,y+r)
  f.addColorStop(0,a);f.addColorStop(1,b)
  return f
 }
 function ellipse(x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
 }
 const ink='#190e14',gold='#ffd057'
 function stroke(shape,width,color){
  g.strokeStyle=color;g.lineWidth=width;g.stroke(shape)
 }
 function flourish(path,y){
  stroke(path,4.6,ink)
  g.fillStyle=gradient(y,27,'#ffec8a','#bb600c');g.fill(path)
  stroke(path,.8,gold)
 }
 const brow=new Path2D('M 7 -38 C -4 -25 5 -14 17 -20 C 33 -28 47 -54 57 -37 Q 61 -30 70 -31 C 64 -20 54 -24 48 -28 C 37 -36 25 -11 11 -12 Q -6 -14 7 -38 Z')
 const arc=new Path2D('M 11 -25 C 29 -28 35 -48 48 -41')
 const stache=new Path2D('M 1 27 C 7 3 23 16 39 25 C 48 30 66 27 67 18 C 67 11 58 9 58 16 Q 63 12 63 19 C 61 26 47 21 51 11 C 56 -4 78 -1 78 17 C 77 36 50 45 32 34 Q 11 18 1 27 Z')
 const chin=new Path2D('M 4 31 C 18 26 33 42 45 44 Q 14 40 7 37 Q 14 48 12 54 Z')
 const curl=new Path2D('M 28 23 Q 54 41 65 26')
 const tex=new T.CanvasTexture(canvas)
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
 let last=-1
 function paint(e,night){
  const {t,irisX,irisY,alarm,inhale,open,rage,shout,lunge}=e
  if(t>=last&&t-last<1/30-.0001)return
  last=t
  g.clearRect(-100,-100,200,200)
  const mouth=max(inhale*.78,alarm,shout)
  const mw=12+11*mouth-13*inhale,mh=2+17*mouth
  const my=32+mh*.68
  ellipse(0,my,mw+2,mh+2,ink)
  ellipse(0,my,mw,mh,gradient(my,mh,'#3f101f','#9e1c3d'))
  if(mouth>.12){
   g.save();g.clip()
   ellipse(0,my+mh*.83,mw*.84,mh*.47,'#ff6c59')
   if(!inhale)ellipse(0,my-mh,mw*.98,mh*.31,'#fff6ca')
   g.restore()
  }
  for(const side of [-1,1]){
   g.save();g.scale(side,1)
   const x=26+alarm*1.8,y=-12+inhale*3
   g.save();g.translate(x,y);g.rotate(-.14-.13*rage+.21*alarm)
   const iris=night||rage>.9
   const eye=g.createRadialGradient(0,0,3,0,0,22)
   eye.addColorStop(0,'#fffcec');eye.addColorStop(.62,iris?'#ffae38':'#fff5bd')
   eye.addColorStop(1,iris?'#fa1a1f':'#bc6e1b')
   ellipse(0,0,21+2*alarm,17.5*open+2.45,ink)
   if(open>.06){
    ellipse(0,0,18.7+2*alarm,17.5*open,eye)
    g.clip()
    const ix=-4.5+side*irisX*8,iy=-irisY*8+1
    const r=10.3-3*alarm-1.4*rage
    ellipse(ix,iy,r+1.3,r+2.2,iris?'#dc290a':'#974010')
    ellipse(ix,iy,r,r+1.05,ink)
    ellipse(ix-3.6*side,iy-3.4,2.7,2.7,'#ffffff')
    ellipse(ix+3.5*side,iy+2.7,1.1,1.1,'#fff0b4')
   }
   g.restore()
   g.save()
   g.translate(26,-17-15*alarm-3*shout+3.7*inhale+.98*sin(t*3+side))
   g.rotate(.22*alarm-.12*rage-.08*inhale)
   g.translate(-26,17)
   flourish(brow,-41);stroke(arc,1.25,'#fff4bd')
   g.restore()
   ellipse(4,8,2,1.2,ink)
   g.save()
   g.translate(0,-3*mouth)
   g.rotate(.028*sin(6*t+side)+inhale*.15-.16*lunge-.09*alarm)
   flourish(stache,7);stroke(curl,1,'#ffed97')
   g.restore()
   g.save()
   g.translate(mouth*15,mouth*10);g.scale(1-.4*mouth,1)
   flourish(chin,29)
   g.restore();g.restore()
  }
  tex.needsUpdate=true
 }
 return {tex,paint}
}
