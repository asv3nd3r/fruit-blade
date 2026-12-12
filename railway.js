import * as T from 'three'
import {Batch} from './scenic.js'
import {common,plantFS} from './shaders.js'

// In the bridge frame +Z faces the climb. Wheels, rail heads and the overhead
// collector share one datum, even as the camera rounds a hairpin.
const gauge=1.067,deck=6.20,pitch=15.2,speed=12.5,span=28
export const railTurn=.13
const {PI,sin,cos,abs}=Math
const soot=0x28292c,rail=0x696765,rust=0x8e4b2c,oxide=0xa95939,bolts=0xc58a66
const ivory=0xe5dbb9,sea=0x156670,trim=0x9caca0,jade=0x123e43
const phi=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2)
const axis=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),PI/2)
const drum=new T.CylinderGeometry(1,1,1,12)
const puck=new T.CylinderGeometry(1,1,1,6)
const seed=x=>{const n=sin(x*1.2657+2.919)*2752.88;return n-Math.floor(n)}

function viaduct(){
 const b=new Batch()
 // Water-streaked concrete abutments over the stone bank and valley floor.
 for(const side of [-1,1]){
  const x=side*4.19
  b.surface('concrete')
  b.box(x,-2.17,0,1.35,13.4,3.76,0x9c9784)
  b.box(x,4.76,0,1.69,.48,4.06,0xc0b9a1)
  b.box(x,5,0,1.72,.12,4.11,0x6a6b5a)
  b.box(x+side*8.94,-.98,0,1.9,12.1,3.89,0x8b8475)
  for(let i=0;i<4;i++)b.box(x-side*.68,.46+i*1.09,0,.043,.05,3.78,0x706c64)
  // Simpler approach spans disappear into the cedar grove on both banks.
  for(let i=0;i<5;i++){
   const p=side*(19.6+i*11.2)
   b.box(p,-8,0,1.88,26.9,3.59,0x797763)
   b.box(p,4.85,0,2.27,.85,3.78,0xa49a8e)
  }
  b.surface('rust')
  b.box(side*42,5.62,0,56,.72,2.84,0x693923)
  for(const z of [-1.48,1.48]){
   b.box(side*42,5.94,z,56,.107,.236,rust)
   b.box(side*42,5.31,z,56,.092,.236,rust)
   for(let i=1;i<9;i++)b.box(side*(13+i*1.32),5.62,z,.082,.59,.189,rust)
  }
  b.surface('metal')
  for(const s of [-1,1]){
   b.box(side*42,6.1,s*gauge*.5,56,.2,.074,rail)
   b.box(x,5.10,s*1.31,1.1,.16,.52,soot)
   b.box(x,5.19,s*1.31,.72,.094,.43,rail)
   b.post(x+side*.42,2.76,s*2.152,.076,5.34,0x52483b)
   b.line([x+side*.42,5.37,s*2.152],[x+side*.42,5.74,s*1.55],.076,0x52483b)
   for(let j=0;j<5;j++){
    b.box(x+side*.42,.71+j*.905,s*2.017,.064,.07,.311,soot)
    b.post(x+side*.42,.71+j*.905,s*2.152,.091,.063,0x847668)
   }
  }
 }
 // Underside stringers and cross bracing.
 b.surface('rust')
 b.box(0,5.87,0,span,.11,3.28,0x462e25)
 for(const z of [-.58,.58])b.box(0,5.62,z,span,.44,.16,0x5d392b)
 for(let i=-5;i<=5;i++){
  let x=1.42*i
  b.box(x,5.58,0,.15,.572,2.65,0x66382b)
  b.box(x,5.307,0,.209,.065,2.69,0x442824)
  b.line([x,5.31,-1.29],[x+1.42,5.31,1.29],.052,0x623f30,0,true)
  b.line([x,5.36,1.29],[x+1.42,5.36,-1.29],.052,0x623f30,0,true)
 }
 // Riveted plate girders, pipework with saddles and a narrow service walk.
 for(const s of [-1,1]){
  const z=1.36*s
  b.surface('rust')
  b.box(0,5.62,z,span,.69,.136,rust,.061)
  for(const y of [5.28,5.949]){
   b.box(0,y,z,span,.094,.375,oxide,.054)
   b.box(0,y+.039,z+s*.175,span,.014,.035,bolts,.087)
  }
  for(let i=-11;i<=11;i++){
   const x=i*1.142
   b.box(x,5.623,z+s*.14,.061,.61,.193,oxide,.072)
   b.box(x+.041,5.623,z+s*.078,.142,.61,.042,rust,.023)
   if(abs(i)<7){
    for(const y of [5.364,5.84])for(let j=1;j<6;j++)b.add(puck,x+j*.188,y,z+s*.073,.026,.036,.026,bolts,.04,phi)
    for(const y of [5.46,5.69,5.818])b.add(puck,x+.076,y,z+s*.11,.023,.046,.023,bolts,.054,phi)
    for(let j=0;j<4;j++)b.add(puck,x+j*.285,5.23,z+s*.108,.032,.043,.032,0x75412b,.045)
   }
  }
  b.surface('metal')
  b.line([-14,5.47,z+.29*s],[14,5.47,z+.29*s],.056,soot)
  b.line([-14,5.57,z+.25*s],[14,5.57,z+.25*s],.027,rail)
  for(let i=-8;i<=8;i++){
   const x=i*1.5
   b.box(x,5.532,z+s*.292,.043,.24,.125,0x918575)
   b.box(x,5.92,z+s*.31,.063,.071,.47,0x4e4944)
   b.line([x,5.93,1.786*s],[x,6.84,1.786*s],.022,rail,.055,true)
   b.line([x,5.48,z+s*.10],[x,5.906,1.785*s],.045,rail,0,true)
  }
  for(const y of [6.35,6.84])b.line([-14,y,1.786*s],[14,y,1.786*s],.021,0x767476,.072,true)
  b.box(0,6.1,s*gauge*.5,span,.149,.061,rail)
  b.box(0,6.18,s*gauge*.5,span,.04,.079,0x9ba2a5,.083)
  // Faded clearance chevrons at the lowest edge of the span.
  b.surface('paint')
  b.box(0,5.261,s*1.811,2.488,.23,.04,0x322925)
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.56)
  for(let j=-5;j<=5;j++){
   b.box(j*.209,5.261,s*1.834,.107,.192,.009,0xecac49,.097,tilt)
  }
  b.surface('metal')
  for(const end of [-1,1]){
   b.box(end*1.18,5.426,s*1.782,.061,.514,.032,soot)
   b.add(puck,end*1.18,5.261,s*1.837,.029,.027,.029,rail,.087,phi)
  }
 }
 b.surface('wood')
 for(let i=-21;i<22;i++)b.box(i*.63,5.998,0,.216,.142,2.12,0x664531)
 // Catenary. Messenger wire dips between portal masts, contact wire stays level.
 b.surface('metal')
 for(const s of [-1,1]){
  const x=4.74*s
  for(const z of [-1.66,1.66]){
   b.post(x,8.81,z,.078,5.72,rail,.051)
   b.post(x,6.29,z,.117,.48,soot)
   for(const y of [6.63,10.74,11.36])b.post(x,y,z,.106,.086,trim)
   b.line([x,10.87,z],[x,11.57,z*.54],.059,rail,.041,true)
  }
  b.box(x,11.57,0,.17,.139,3.51,rail,.067)
  b.line([x,11.57,0],[x,10.82,0],.018,soot)
  for(let j=0;j<4;j++)b.post(x,11.365-.071*j,0,.088,.044,0x8d9989,.069)
  b.line([x,10.64,1.66*s],[x,10.82,0],.026,rail,.041,true)
 }
 for(let j=-1;j<=1;j++){
  const c=j*9.48
  for(let k=-4;k<4;k++){
   const v=t=>[c+t*1.185,11.17+.24*(t/4)**2,0]
   b.line(v(k),v(k+1),.015,soot)
   if(k%2)b.line(v(k),[c+k*1.185,10.82,0],.011,soot)
  }
 }
 b.line([-70,10.82,0],[70,10.82,0],.015,soot)
 b.line([-70,11.45,-1.69],[70,11.45,-1.69],.016,soot)
 // Amber maintenance lamp, under the down-line flange.
 for(const x of [-2.68,2.68]){
  b.surface('metal')
  b.box(x,5.134,1.346,.39,.21,.168,soot)
  b.surface('glass')
  b.box(x,5.11,1.403,.285,.107,.129,0xffb962,3.36)
 }
 return b.finish()
}

// Match the surrounding forest's wind, wet specular glints and seasons.
// Cedars frame the valley and vines drape over the damp pier caps.
function greenery(model,world,cedars){
 const pos=[],uv=[],shade=[],wind=[],idx=[]
 function card(x,y,z,w,h,angle,roll,r){
  const base=pos.length/3
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const u=i*.5,v=j*.5,lx=w*(u-.5),ly=h*v
   const dx=lx*cos(roll)-ly*sin(roll),dy=ly*cos(roll)+lx*sin(roll)
   const bend=sin(u*PI)*w*.14
   pos.push(x+dx*cos(angle)+bend*sin(angle),y+dy,z-dx*sin(angle)+bend*cos(angle))
   uv.push(r<.5?u:1-u,v)
   const f=(.29+.44*v)*(.67+r*.32)
   shade.push(f,f*(1.2-r*.23),f*.88)
   wind.push(v*(cedars?.13:.018))
   if(i<2&&j<2){
    const a=base+j*3+i
    idx.push(a,a+1,a+3,a+3,a+1,a+4)
   }
  }
 }
 for(const side of [-1,1])for(const near of [-1,1]){
  const phase=24*side+near
  if(cedars){
   for(let i=0;i<17;i++){
    const k=phase*31+i,q=seed(k),x=side*(10.2+1.07*i+1.22*q)
    const z=near*(2.81+3*seed(k+19)),h=15.8+10*seed(k+52)-.21*i
    card(x,-6.1,z,h*(.19+.197*q),h,(seed(k+13)-.5)*1.81,(q-.5)*.21,q)
   }
  }else{
   for(let i=0;i<9;i++){
    const k=phase*12+i,x=side*(3.58+1.4*seed(k)),q=seed(k+25)
    const len=3+Math.round(10*q*q)
    for(let j=0;j<len;j++){
     const r=seed(19*k+j),w=.24+.41*r
     card(x+.103*sin(k+.55*j),5.14-j*.144,near*(2.04+.091*r),w,w*.81,
      (q-.5)*1.8,PI+(r-.5)*1.8,r)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,arr,n] of [['position',pos,3],['uv',uv,2],['shade',shade,3],['wind',wind,1]])
  g.setAttribute(name,new T.Float32BufferAttribute(arr,n))
 g.setIndex(idx)
 const vs=`uniform float time;
 attribute vec3 shade;
 attribute float wind;
 varying vec3 P,tint;
 varying vec2 U;
 void main(){
  U=uv;tint=shade;
  P=(modelMatrix*vec4(position,1.)).xyz;
  P+=wind*vec3(.74,.12,.24)*sin(time*1.83+P.z*.63+P.x*.27);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
 const mat=world.material(vs,plantFS,{leaf:cedars?world.tex.cedar:world.tex.leaf},cedars?{}:{BROADLEAF:1})
 const obj=model(cedars?'Trackside cedars':'Pier ivy',g,mat)
 obj.renderOrder=cedars?5:3
 return obj
}

// A shallow round roof rather than a chamfered box. The curved edge catches
// a moving reflection even looking nearly straight up from the road.
function canopy(){
 const arc=new T.Shape()
 arc.moveTo(-1.349,3.135)
 arc.bezierCurveTo(-1.349,3.63,-.85,3.757,0,3.757)
 arc.bezierCurveTo(.85,3.757,1.349,3.63,1.349,3.135)
 arc.lineTo(-1.349,3.135)
 const g=new T.ExtrudeGeometry(arc,{depth:14.86,bevelEnabled:false,curveSegments:7})
 g.translate(0,0,-7.43)
 return g.rotateY(PI/2)
}
const curve=canopy()

function bogies(b){
 b.surface('metal')
 b.box(0,.735,0,14.66,.21,2.43,soot)
 for(const x of [-5.11,5.11]){
  b.box(x,.519,0,2.75,.165,2.045,0x332c28)
  for(const side of [-1,1]){
   const a=x+side*.904
   b.add(drum,a,.369,0,.095,1.871,.095,soot,0,phi)
   for(const s of [-1,1]){
    b.add(drum,a,.369,gauge*.5*s,.369,.146,.369,soot,0,phi)
    b.add(drum,a,.369,gauge*.5*s,.304,.152,.304,rail,0,phi)
    b.add(puck,a,.369,.965*s,.152,.194,.152,rail,.042,phi)
    b.box(a,.498,.966*s,.358,.092,.214,0x59524a)
   }
  }
 }
 for(let j=-2;j<=2;j++)b.box(j*1.26,.491,0,1.14,.457,1.851,j%2?soot:rail)
}
function roofEquipment(b,id){
 b.surface('metal')
 b.add(curve,0,0,0,1,1,1,0x7c847f,.041)
 for(let i=-3;i<=3;i++){
  if(id===1&&abs(i)>1)continue
  const x=i*1.987
  b.box(x,3.755,0,1.37,.119,1.344,rail,.033)
  b.box(x,3.842,0,1.304,.141,1.176,0x3e484b,.041)
  for(const k of [-1,1]){
   b.line([x-.601,3.87,k*.551],[x+.601,3.87,k*.551],.024,trim,.045,true)
   b.box(x+k*.55,3.956,0,.087,.084,1.087,rail,.047)
  }
 }
 if(id===1){
  for(const center of [-5.1,5.1]){
   for(const z of [-.47,.47]){
    for(const x of [-.76,.76]){
     b.post(center+x,3.84,z,.063,.29,rail)
     for(let j=0;j<3;j++)b.post(center+x,3.796+j*.053,z,.089,.028,trim,.043)
    }
    b.line([center-.88,4,z],[center+.88,4,z],.035,soot)
    for(const s of [-1,1]){
     b.line([center,4,z],[center+.82*s,4.285,z],.042,soot)
     b.line([center+.82*s,4.285,z],[center,4.59,z],.027,soot)
    }
   }
   b.box(center,4.59,0,.176,.059,2.194,soot)
  }
 }
}

// An interior atlas at the back of the window recess gives the outside
// frames parallax. No image requests, including on the standalone build.
function interior(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=1024
 const c=cv.getContext('2d',{alpha:false})
 c.fillStyle='#070d10';c.fillRect(0,0,1024,1024)
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function oval(x,y,w,h,angle,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,PI*2);c.fill()
 }
 for(let j=0;j<12;j++){
  const n=j+1,q=seed(n+31)
  c.save()
  c.translate(256*(j%4),256*Math.floor(j/4))
  c.beginPath();c.rect(0,0,256,256);c.clip()
  let g=c.createLinearGradient(0,0,0,256)
  g.addColorStop(0,'#8f6836')
  g.addColorStop(.47,j%3?'#ffca75':'#ffde96')
  g.addColorStop(.71,'#f6ca85')
  g.addColorStop(1,'#997643')
  rect(0,0,256,256,g)
  // far partition, destination maps and luggage rack
  rect(0,113,256,143,'#daae75')
  rect(j%2?106:-57,139,205,180,'#534a39')
  rect(j%2?112:-63,147,199,155,'#1b2425')
  rect(0,126,256,3,'#916649')
  rect(0,106,256,7,'#715031')
  for(let k=0;k<3;k++){
   let a=(k*94+38*j)%271-31
   rect(a,71,71,32,k%2?'#ffde92':'#da8345')
   rect(a+3,75,21,23,'#9b542e')
   rect(a+31,75,33,3,'#744927')
   rect(a+31,82,25,3,'#8d7652')
  }
  rect(0,17,256,29,'#c0954d')
  rect(0,23,256,21,'#ffffdf')
  rect(0,60,256,4,'#ac7b43')
  rect(q*185+28,0,6,256,'#776045')
  for(let k=0;k<2;k++){
   const x=24+k*138+27*seed(j+19*k),y=91+14*seed(14*j+k)
   rect(x-3,63,6,y-64,'#624b36')
   c.lineWidth=4;c.strokeStyle='#764f28'
   c.beginPath();c.arc(x,y+10,10,0,PI*2);c.stroke()
  }
  // Sparse passengers; some empty compartments and lowered sun blinds.
  if(j===4||j===7){
   rect(0,0,256,58+122*q,'#ad8e60')
   rect(0,56+122*q,256,6,'#614733')
  }
  for(let i=0;i<(j===8?2:j%3===1||j===6?1:0);i++){
   const x=(i?183:j===8?79:q*122+65),y=(j===6?74:151)+58*seed(j*4+i),lean=(seed(j+14*i)-.5)*.81
   let coat=i||j===1?'#392b24':'#202325'
   oval(x,y+115,74,88,lean*.3,coat)
   c.save();c.translate(x,y);c.rotate(lean)
   rect(-14,-1,29,52,'#453027')
   oval(0,0,29,39,0,'#674029')
   oval(j%2?5:-5,-8,30,33,.07,coat)
   if(j%2)oval(-28,-10,9,14,-.5,coat)
   else oval(-18,17,19,37,.14,coat)
   c.restore()
  }
  // Dark corners and the feathered top lip.
  const h=c.createRadialGradient(128,131,69,128,131,174)
  h.addColorStop(0,'#28140600');h.addColorStop(1,'#28140699')
  rect(0,0,256,256,h)
  c.restore()
 }
 c.textAlign='center';c.textBaseline='middle'
 ;[' 高 崎 ',' 普 通 ',' 上 越 線 ',' ２１７ '].forEach((txt,k)=>{
  c.save();c.translate(k*256,768)
  rect(0,0,256,256,k===1?'#ebe4c7':'#171f23')
  c.scale(1,2.36);c.font='bold 66px sans-serif'
  c.fillStyle=k===1?'#152d31':'#ffbe65';c.fillText(txt,128,57,243)
  c.restore()
 })
 const atlas=new T.CanvasTexture(cv)
 atlas.anisotropy=2
 return atlas
}

// The map contains local colour, not a pre-lit landscape. Droplets are
// anchored to the glass and reflected light changes with the viewing angle.
function panes(world){
 const vs=`varying vec2 U;
 varying vec3 P,N;
 varying float power;
 attribute float lum;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  U=uv;power=lum;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
 const fs=common+`
 uniform sampler2D insideMap;
 uniform float haunted;
 varying vec2 U;
 varying vec3 P,N;
 varying float power;
 void main(){
  vec3 v=normalize(cameraPosition-P);
  float rim=1.-abs(dot(v,N));
  vec2 uv=U;
  float drops=n2(uv*vec2(396.,289.));
  float tracks=n2(uv*vec2(812.,19.));
  uv.x+=.0016*(tracks-.5)+.0008*(drops-.5);
  vec3 img=texture2D(insideMap,uv).rgb;
  vec3 c=img*img*vec3(1.12,.87,.68)*power*(.83+.23*tracks+.13*drops);
  c=mix(c,c.brg*vec3(.7,1.23,1.8),haunted);
  c=c*(1.-.62*rim*rim)+zenith*(.31+rim*.57);
  c+=.16*vec3(.46,.72,.84)*smoothstep(.8,.94,drops);
  gl_FragColor=vec4(mist(P,c),1.);
 }`
 return world.material(vs,fs,{insideMap:interior(),haunted:0})
}
class Lights{
 p=[];uv=[];norm=[];lum=[];idx=[]
 put(x,y,z,w,h,side,tile,lum,end=false){
  const a=this.p.length/3
  for(const i of [-1,1])for(const j of [-1,1]){
   this.p.push(x+(end?0:j*w*.5),y+i*h*.5,z+(end?j*w*.5:0))
   this.uv.push((tile%4+.5+(end?-side:side)*j*.486)*.25,1-(Math.floor(tile/4)+.5-i*.485)*.25)
   this.norm.push(end?side:0,0,end?0:side)
   this.lum.push(lum)
  }
  this.idx.push(a,a+1,a+2,a+2,a+1,a+3)
 }
 mesh(){
  const g=new T.BufferGeometry()
  g.setIndex(this.idx)
  for(const [id,src,n] of [['position',this.p,3],['uv',this.uv,2],['normal',this.norm,3],['lum',this.lum,1]])g.setAttribute(id,new T.Float32BufferAttribute(src,n))
  return g
 }
}

function coach(id){
 const b=new Batch(),glass=new Lights()
 // Open the wall behind each pane. There are no overlapping faces a few
 // millimetres apart to flicker as the player reaches kilometre-scale laps.
 function frame(x,y,z,w,h,d,innerW,innerH,c,g,offset=0){
  const rail=(w-innerW)*.5
  for(const k of [-1,1]){
   b.box(x+k*(w-rail)*.5,y,z,rail,h,d,c,g)
   const rim=(h-innerH)*.5-k*offset
   if(rim>.001)b.box(x,y+k*(h-rim)*.5,z,innerW,rim,d,c,g)
  }
 }
 bogies(b)
 roofEquipment(b,id)
 b.surface('metal')
 b.box(0,1.87,0,14.86,2.17,2.41,soot)
 for(const s of [-1,1]){
  // Deep blue-green sash on warm, weathered enamel. Framing is proud
  // of the body while the windows sit within the body, behind the seals.
  const stripe=(y,h,d,c,level)=>b.box(0,y,s*1.258,14.854,h,d,c,level)
  b.surface('paint')
  stripe(1.183,.77,.159,sea,.149)
  stripe(.82,.107,.169,ivory,.12)
  stripe(1.493,.051,.177,ivory,.084)
  stripe(1.604,.121,.158,jade,.106)
  stripe(2.929,.31,.159,ivory,.15)
  stripe(3.17,.175,.211,sea,.19)
  b.surface('metal')
  stripe(1.665,.032,.19,trim,.082)
  stripe(3.254,.043,.275,rail,.075)
  for(const y of [.923,.991,1.058])stripe(y,.018,.181,0x638981,.167)
  for(let i=-5;i<=5;i++){
   const k=abs(i),door=k===3,driver=k===5&&((i<0&&id===0)||(i>0&&id===2))
   const x=k<=3?1.403*i:Math.sign(i)*(k===4?5.546:6.77)
   const width=driver?.94:door?1.163:k===5?1.01:k===4?1.09:1.154
   const height=driver?1.158:1.019
   const y=driver?2.27:2.215
   const cell=(10+i+id*3+(s<0?5:0))%12
   const strength=(.76+1.49*seed(cell*2+1))*(cell===2?.31:1)
   b.surface('paint')
   if(!door)frame(x,2.229,s*1.256,k<=2?1.399:1.292,1.15,.147,width,height,ivory,.173,y-2.229)
   if(door){
    b.surface('rubber')
    frame(x,1.921,s*1.351,1.333,2.177,.057,1.2,1.98,soot,0)
    b.box(x,1.921,s*1.351,.027,2.119,.057,soot)
    b.surface('metal');b.box(x,3.016,s*1.366,1.384,.058,.165,rail,.12)
    b.box(x,.808,s*1.404,1.357,.056,.233,trim,.064)
    b.surface('paint')
    for(const j of [-1,1]){
     const xx=x+j*.31
     frame(xx,1.91,s*1.378,.604,2.09,.031,.393,.904,ivory,.157,.281)
     b.box(xx,1.207,s*1.397,.604,.643,.015,sea,.16)
     frame(xx,2.191,s*1.399,.419,.938,.028,.358,.873,0x121b1a,0)
     glass.put(xx,2.191,s*1.389,.394,.905,s,[0,2,3,5,9,11][(cell+(j>0?1:0))%6],.80*strength)
     b.box(xx,1.689,s*1.408,.381,.054,.012,0xe88d50,.21)
     b.box(xx,.957,s*1.411,.565,.154,.034,rail,.069)
    }
    b.box(x,3.107,s*1.365,.533,.176,.025,soot)
    glass.put(x,3.107,s*1.382,.45,.149,s,(id+i)%2===0?12:13,.77)
    continue
   }
   b.surface('metal')
   frame(x,y,s*1.317,width+.084,height+.076,.066,width,height,trim,.115)
   b.surface('rubber')
   frame(x,y,s*1.354,width+.031,height+.019,.032,width-.023,height-.032,soot,0)
   glass.put(x,y,s*1.342,width+.006,height,s,cell,driver?.112:strength)
   b.surface('metal')
   if(!driver){
    b.box(x,y-.112,s*1.382,width,.031,.048,0x645d4d,.097)
    b.box(x,y-.094,s*1.388,width,.015,.048,trim,.085)
   }
   for(const d of [-1,1])b.box(x+d*width*.5,y,s*1.384,.041,height,.056,rail,.063)
   b.box(x,y-height*.5,s*1.373,width+.071,.045,.103,trim,.08)
   if(k===1&&i>0)glass.put(x,3.021,s*1.377,.657,.172,s,14,1.61)
   if(k===2&&i<0)glass.put(x,1.25,s*1.342,.56,.135,s,15,.26)
  }
 }
 for(const s of [-1,1]){
  const cab=(s<0&&id===0)||(s>0&&id===2)
  if(!cab){
   b.surface('rubber')
   b.box(s*7.5,1.907,0,.176,2.218,1.247,soot)
   b.box(s*7.52,.596,0,.225,.206,.374,soot)
   continue
  }
  b.surface('paint')
  b.box(s*7.42,1.201,0,.126,.826,2.63,sea,.175)
  b.box(s*7.42,.89,0,.128,.112,2.641,ivory,.11)
  b.box(s*7.415,2.43,0,.141,1.623,2.63,ivory,.143)
  b.surface('rubber')
  b.box(s*7.505,2.288,0,.066,1.298,2.514,soot)
  b.surface('glass')
  for(const k of [-1,1]){
   b.box(s*7.55,2.311,.817*k,.035,1.034,.754,0x2d4549,.281)
   b.line([s*7.581,1.84,.516*k],[s*7.581,2.227,.923*k],.023,soot)
   b.line([s*7.581,2.024,.923*k],[s*7.581,2.516,.923*k],.021,soot)
   b.add(drum,s*7.49,1.397,.988*k,.189,.101,.189,soot,0,axis)
   b.add(drum,s*7.55,1.397,.988*k,.152,.048,.152,trim,.09,axis)
   b.add(drum,s*7.58,1.397,.988*k,.118,.034,.118,s<0?0xffedbc:0xff2405,s<0?12:4,axis)
   b.box(s*7.504,1.025,.995*k,.056,.107,.231,0xad2817,s<0?.42:2.58)
   b.box(s*7.412,.564,.849*k,.204,.437,.771,rail)
  }
  b.surface('paint')
  b.box(s*7.532,1.87,0,.055,1.994,.784,sea,.135)
  b.box(s*7.568,2.306,0,.041,.99,.56,0x1b2e39,.079)
  b.box(s*7.546,3.11,0,.19,.304,.986,soot)
  glass.put(s*7.648,3.11,0,.91,.25,s,12,2.2,true)
  b.surface('metal')
  b.box(s*7.507,.612,0,.428,.227,.354,soot)
 }
 return [b.finish(),glass.mesh()]
}

// Thin sheets of atomised water drift behind each bogie. The density field
// evolves in a train-relative frame; no per-particle scene objects are needed.
function spray(world){
 const vs=`varying vec2 U;
 varying vec3 P;
 void main(){
  U=uv;P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
 const fs=common+`
 varying vec2 U;
 varying vec3 P;
 uniform float haunted;
 void main(){
  vec2 q=vec2(U.x*9.-time*1.48,U.y*3.7);
  float clouds=fb(q+vec2(0.,time*.28));
  float wake=pow(max(0.,1.-abs(U.y*2.-1.)),1.6)*(1.-U.x)*smoothstep(0.,.32,U.x);
  float fog=smoothstep(.22,.76,clouds)*wake;
  vec3 c=mix(vec3(.35,.45,.47),vec3(.65,.08,.9),haunted);
  gl_FragColor=vec4(mist(P,c),fog*.43);
 }`
 const surf=world.material(vs,fs,{haunted:0})
 surf.transparent=true;surf.depthWrite=false;surf.forceSinglePass=true
 const geo=new T.PlaneGeometry(5.98,1.127)
 return {surf,geo}
}
export function railway({model,place,base,ghost,world}){
 const steel=model('Riveted mountain viaduct',viaduct(),base)
 const fixed=[steel,greenery(model,world,true),greenery(model,world,false)]
 const windows=panes(world),trail=spray(world)
 const cars=[],tmp=new T.Object3D()
 for(let i=0;i<3;i++){
  const [body,glass]=coach(i)
  const frame=model(i===0?'Night express':'Railcar '+(i+1),body,ghost)
  const lit=model('Compartment glow',glass,windows)
  const wake=model('Wheel spray',trail.geo,trail.surf,4)
  let k=0
  for(const axle of [-5.11,5.11])for(const side of [-1,1]){
   tmp.position.set(axle+2.347,.422,side*1.493)
   tmp.rotation.set(0,-side*.175,.046)
   tmp.updateMatrix()
   wake.setMatrixAt(k++,tmp.matrix)
  }
  wake.computeBoundingSphere()
  cars.push({frame,lit,wake})
 }
 return (at,t,lap,age,night,s)=>{
  for(const obj of fixed){
   place(obj,at,0,0,railTurn)
   obj.visible=true
  }
  if(!(age>=0&&age<8.4))return
  const rot=steel.rotation.y+(lap%2?PI:0)
  windows.uniforms.haunted.value=trail.surf.uniforms.haunted.value=night
  for(let i=0;i<cars.length;i++){
   const x=14.6-age*speed+pitch*i
   if(abs(x)>59.8)continue
   const {frame,lit,wake}=cars[i]
   frame.rotation.y=rot
   frame.position.copy(steel.position)
   frame.position.x+=x*cos(rot)
   frame.position.z-=x*sin(rot)
   frame.position.y=deck
   lit.position.copy(frame.position)
   lit.rotation.y=rot
   frame.visible=lit.visible=true
   if(ghost.uniforms.quality.value<.1||abs(s-at)>34||abs(x)>20)continue
   wake.position.copy(frame.position)
   wake.rotation.y=rot
   wake.visible=true
  }
 }
}
