import * as T from 'three'
import {Batch} from './scenic.js'

const {PI,sin,cos,abs}=Math
const iron=0x382e2a,soot=0x211818,wood=0x834932,lacquer=0xa33f25,brass=0xb5894e
const tile=0x4b555e,graniteColor=0x887b68,washi=0xffab60
const orb=new T.SphereGeometry(1,12,9),Z=new T.Vector3(0,0,1)
const turn=a=>new T.Quaternion().setFromAxisAngle(Z,a)
function lathe(points,n){
 return new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),n)
}

// Kawara tiles. The flutes and the overlap of the courses belong to the
// surface, so the silhouette also reads in the reflections and from below.
export function roof(b,y,width,depth,rise,accent=false){
 const old=b.id,half=width*.5,over=depth*.5
 const ridges=Math.round(width/.263),rows=Math.ceil(over/.39)
 const x=(u,v)=>u*half*(1-.41*v)
 const h=(u,v)=>y+rise*(.45*v+.55*v*v+.25*u**4*(1-v)**2)
 for(const side of [-1,1]){
  const pt=(u,v)=>[x(u,v),h(u,v),over*(1-v)*side]
  const nx=ridges*5, g=new T.PlaneGeometry(1,1,nx,rows*2),pos=g.attributes.position
  for(let j=0;j<=rows*2;j++)for(let i=0;i<=nx;i++){
   const v=(Math.floor(j/2)+j%2*.965)/rows
   const p=pt(i*2/nx-1,v)
   p[1]+=[.082,.016,0,0,.016][i%5]+(j%2?-.032:0)
   pos.setXYZ(j*(nx+1)+i,...p)
  }
  g.computeVertexNormals()
  b.surface('tile').add(g,0,0,0,1,1,1,tile);g.dispose()
  for(let i=0;i<ridges;i++){
   const u=2*i/ridges-1,v=u+2/ridges
   const a=pt(u,0),c=pt(v,0)
   b.line(a,c,.133,iron,0,true)
   a[1]-=.136;c[1]-=.136
   b.surface('wood').line(a,c,.143,wood,0,true)
   const r=pt((u+v)/2,0)
   b.box(r[0],r[1]-.23,side*(over-.39),.131,.134,.68,iron)
   b.box(r[0],r[1]-.23,side*(over-.04),.113,.113,.033,accent?0xc5a779:0x77583f)
   b.surface('tile')
   const p=pt(u,0)
   b.add(orb,p[0],p[1]+.003,p[2],.084,.084,.081,0x606368)
  }
  for(let j=0;j<rows;j++)b.line(pt(side,j/rows),pt(side,(j+1)/rows),.127,tile)
  const gable=new T.PlaneGeometry(1,1,8,rows)
  for(let j=0;j<=rows;j++)for(let i=0;i<=8;i++){
   const v=j/rows
   gable.attributes.position.setXYZ(j*9+i,x(side,v),h(side,v),over*(1-v)*(i/4-1))
  }
  gable.computeVertexNormals()
  b.add(gable,0,0,0,1,1,1,tile);gable.dispose()
  b.line([side*half,y+.25*rise,-over],[side*half,y+.25*rise,over],.098,iron)
  b.box(half*.59*side,y+rise+.101,0,.195,.46,.441,tile)
  b.add(orb,half*.59*side,y+rise+.29,0,.172,.191,.244,tile)
 }
 b.box(0,y+rise,0,half*1.23,.197,.29,iron)
 b.box(0,y+rise+.12,0,half*1.23,.088,.33,tile)
 b.id=old
}
const shade=lathe([[.127,-.286],[.176,-.248],[.205,-.177],[.216,0],[.205,.177],[.176,.248],[.127,.286]],20)
export function paper(b,x,y,z,k,c=washi){
 const old=b.id
 b.surface('paper').add(shade,x,y,z,k,k,k,c,2.21)
 b.surface('wood')
 for(let i=-6;i<=6;i++){
  const r=k*(.221-.037*(i/6)**2)
  b.post(x,y+i*.039*k,z,r,.006*k,0x924630,.13)
 }
 for(const d of [-1,1])b.post(x,y+.295*k*d,z,.147*k,.054*k,iron)
 b.post(x,y-.395*k,z,.023*k,.168*k,0x8a2518)
 b.id=old
}
function bell(b){
 const shell=lathe([[.001,.58],[.235,.56],[.325,.487],[.368,.379],[.403,.16],[.429,-.225],[.48,-.469],[.519,-.524],[.519,-.565],[.454,-.565],[.34,-.27],[.29,.293],[.001,.431]],40)
 b.surface('brass').add(shell,0,3.63,0,1,1,1,0x627066)
 shell.dispose()
 for(const [h,r] of [[3.1,.526],[3.18,.478],[3.218,.478],[3.55,.43],[3.845,.412],[3.89,.402],[4.02,.372]]){
  b.post(0,h,0,r,.019,0xad8850)
 }
 for(let j=0;j<28;j++){
  const a=2*PI*j/28
  for(let i=0;i<3;i++){
   const r=.401-i*.012
   b.add(orb,r*cos(a),3.923+i*.043,r*sin(a),.022,.021,.022,brass)
  }
  if(j%7===0)b.line([.382*cos(a),4,.382*sin(a)],[.487*cos(a),3.14,.487*sin(a)],.018,brass)
 }
 const hanger=new T.TorusGeometry(.121,.032,8,20)
 b.add(hanger,0,4.27,0,1,1,1,brass);hanger.dispose()
 b.surface('metal').post(0,3.05,0,.044,.34,iron)
 b.add(orb,0,2.91,0,.091,.095,.091,iron)
}
function cord(b){
 // Three counterposed strands twisted along a catenary. The paper strips
 // fold away from the cord, casting alternating light and dark facets.
 const curve=x=>3.84+.35*(x/3)**2
 b.surface('wood')
 for(let j=0;j<3;j++){
  const v=[]
  for(let i=0;i<=128;i++){
   const x=i*6/128-3,t=x*13+j*2*PI/3
   v.push(new T.Vector3(x,curve(x)+.044*cos(t),1.839+.044*sin(t)))
  }
  const twist=new T.TubeGeometry(new T.CatmullRomCurve3(v),184,.046,6)
  b.add(twist,0,0,0,1,1,1,[0xcc9d5f,0xa87c43,0xd6af78][j]);twist.dispose()
 }
 for(const x of [-1.92,-1.33,-.78,.78,1.33,1.92]){
  const y=curve(x)-.063
  if(abs(x)===1.33){
   b.surface('wood')
   for(let i=0;i<10;i++)b.line([x,y,1.84],[x+.061*cos(i*2.4),y-.38-.055*sin(i),1.81+.061*sin(i*2.4)],.013,0xc59a55)
   b.post(x,y-.135,1.83,.055,.057,wood)
  }else for(let i=0;i<5;i++){
   const d=i%2?-1:1
   b.surface('paper').box(x+.012*d,y-.047-i*.085,1.845+.023*i,.119,.123,.012,i%2?0xada798:0xffebc9,.07,turn(.52*d))
  }
 }
}
function toro(b,x,z){
 b.surface('stone')
 for(const [y,r,h] of [[-.85,.42,2],[.18,.33,.16],[.54,.15,.62],[.81,.224,.117],[.925,.34,.11],[1.42,.333,.095],[1.69,.14,.079]])b.post(x,y,z,r,h,graniteColor)
 for(const u of [-1,1])for(const v of [-1,1])b.box(x+.154*u,1.18,z+.154*v,.059,.45,.059,graniteColor)
 const cap=lathe([[.035,.21],[.21,.105],[.52,0],[.49,-.055],[.18,-.106]],6)
 b.add(cap,x,1.52,z,1,1,1,graniteColor);cap.dispose()
 b.add(orb,x,1.803,z,.096,.136,.096,graniteColor)
 b.surface('paper').box(x,1.18,z,.268,.373,.268,washi,1.58)
}
export function temple(){
 const b=new Batch()
 for(const side of [-1,1]){
  toro(b,side*2.57,3.27)
  for(const z of [-1.46,1.46]){
   for(const x of [3.15*side,4.91*side]){
    b.surface('stone').post(x,-1.49,z,.528,3.86,graniteColor)
    b.post(x,.47,z,.445,.164,graniteColor)
    b.surface('wood').post(x,2.83,z,.325,4.68,lacquer)
    for(const y of [.63,.92,4.03,4.43]){
     b.surface('metal').post(x,y,z,.346,.153,iron)
     b.surface('brass').post(x,y+.079,z,.347,.026,brass)
     for(let i=0;i<10;i++)b.add(orb,x+.329*cos(.628*i),y,z+.329*sin(.628*i),.023,.023,.023,brass)
    }
    b.surface('wood')
    for(let j=0;j<3;j++){
     const w=.61+.47*j
     b.box(x,4.47+.19*j,z,w,.151,.442,j%2?wood:lacquer)
     b.box(x,4.55+.19*j,z,.356,.129,w,wood)
     for(const k of [-1,1]){
      b.box(x+.42*w*k,4.568+.19*j,z,.232,.174,.535,iron)
      b.box(x+.42*w*k,4.599+.19*j,z,.271,.071,.551,0xb85931)
     }
    }
    b.box(x,4.25,0,.265,.287,4.93,wood)
   }
   for(let j=0;j<9;j++)b.box((3.36+j*.167)*side,2.23,z,.124,3.87,.12,0x683c2a)
   for(const h of [.81,1.19,3.79])b.box(4*side,h,z,1.91,.159,.266,wood)
  }
 }
 b.surface('wood')
 b.box(0,4.57,0,.411,.427,4.52,wood)
 for(const k of [-1,1]){
  const z=k*1.48
  b.box(0,4.37,z,11.1,.48,.46,lacquer)
  b.box(0,4.73,z,12.32,.25,.51,iron)
  b.box(0,4.84,z,12.36,.062,.58,wood)
  for(const x of [-4.1,-2.44,2.44,4.1]){
   const f=abs(x)>3?1.13:1.51
   b.post(x,3.969,z*1.36,.017,.59,soot)
   b.box(x,4.24,z*1.16,.117,.177,.87,wood)
   paper(b,x,3.36,z*1.36,f,abs(x)>3?0xee7232:washi)
   const ring=new T.TorusGeometry(.106*f,.012*f,5,24)
   b.add(ring,x,3.36,k*(2.013+.215*f),1,1,1,soot);ring.dispose()
   for(let j=0;j<8;j++)b.box(x,3.36,k*(2.013+.216*f),.014*f,.224*f,.018,soot,0,turn(PI*j/8))
  }
  b.box(0,4.374,k*1.747,2.74,.434,.124,iron)
  for(let j=-3;j<=3;j++){
   const u=.358*j
   for(let i=0;i<8;i++)b.add(orb,u+.085*cos(i*PI/4),4.374+.085*sin(i*PI/4),k*1.818,.061,.025,.017,brass,.067,turn(i*PI/4))
  }
  for(let j=-3;j<=3;j++){
   const x=1.22*j
   const lit=[.24,.64,.48,.21,.79,.37,.11][j+3]
   b.surface('paper').box(x,7.32,k*1.78,1.06,1.73,.072,0xffb66a,lit)
   b.surface('wood').box(x-.57,7.24,k*1.89,.132,2.42,.237,lacquer)
   for(let i=-3;i<=3;i++)b.box(x+i*.149,7.31,k*1.86,.045,1.82,.063,soot)
   for(let y=6.49;y<=8.12;y+=.29)b.box(x,y,k*1.94,1.12,.041,.055,soot)
  }
  b.box(0,6.29,2*k,9.62,.24,.27,wood)
  b.box(0,8.35,2*k,10.38,.31,.35,lacquer)
  for(let i=-20;i<=20;i++)b.box(i*.236,6.46,k*2.25,.071,.68,.081,lacquer)
  b.box(0,6.8,k*2.25,9.72,.105,.161,iron)
 }
 b.box(0,5.06,0,11.96,.34,4.35,iron)
 for(let j=-16;j<=16;j++)b.box(j*.33,4.87,0,.118,.143,5.91,wood)
 b.box(0,6.81,0,8.92,3.59,3.51,wood)
 roof(b,5.33,14.51,6.93,1.86,true)
 roof(b,8.58,12.14,6.83,2.31,true)
 cord(b);bell(b)
 return b.finish()
}
export function lantern(){
 const b=new Batch()
 b.surface('paper').add(shade,0,0,0,.94,1,.94,0xff8839,2.36)
 b.surface('wood')
 for(const y of [-.277,.277])b.post(0,y,0,.134,.035,iron)
 for(let j=-3;j<=3;j++)b.post(0,j*.068,0,.209-.0017*j*j,.006,wood)
 b.surface('paper').post(0,-.299,0,.074,.014,0xffd486,4)
 return b.finish()
}
export function stone(){
 const b=new Batch(),facet=new T.IcosahedronGeometry(1,2),p=facet.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.87+.127*sin(4*x+3*y+5*z)+.08*cos(8*x-9*z)
  p.setXYZ(i,x*k+.17*y,y*k,z*k)
 }
 facet.computeVertexNormals()
 b.surface('stone').add(facet,0,0,0,1,.83,.72,0x625646)
 facet.dispose()
 return b.finish()
}
