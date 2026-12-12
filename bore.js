// Ugetsu tunnel. Dimensions are metres, z runs from 0 to -24. The streamed
// road bends every vertex in this batch, including conduits and masonry.
import * as T from 'three'
import {Batch} from './scenic.js'

const {sin,cos,abs,PI,min}=Math
const R=2.78,spring=2.25,iron=0x4d4a43,black=0x242424,cement=0x938d81,aluminum=0xabaea8
const turn=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const along=turn(PI/2,0,0), barrel=new T.CylinderGeometry(1,1,1,20), rim=new T.CylinderGeometry(1,1,1,20,1,true)
const housing=new T.SphereGeometry(1,12,8), small=new T.CylinderGeometry(1,1,1,6,1,true)
const stone=new T.IcosahedronGeometry(1,1),rock=new T.DodecahedronGeometry(.95)
function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

// Parametric surfaces keep contour normals continuous even around a tight
// switchback. All geometry becomes part of one draw call before first use.
function skin(b,n,m,fn,dye){
 const p=[],idx=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  p.push(...fn(i/n,j/m))
  if(i*j){
   const k=j*(n+1)+i
   idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
 b.add(g,0,0,0,1,1,1,dye)
 g.dispose()
}
const arc=(a,r,z)=>[r*sin(a),spring+r*cos(a),z]
function shell(b){
 b.surface('concrete')
 skin(b,36,48,(u,v)=>arc((u-.5)*PI,R,.32-24.64*v),cement)
 for(const side of [-1,1]){
  skin(b,2,48,(u,v)=>[side*R,-.18+u*(spring+.18),.32-24.64*v],cement)
  b.surface('tile')
  skin(b,1,48,(u,v)=>[side*(R-.023),.24+u*1.51,.28-24.56*v],0xc1bdab)
  b.surface('concrete')
 }
 for(let i=1;i<8;i++){
  const z=-3*i
  b.surface('rubber')
  skin(b,36,1,(u,v)=>arc((u-.5)*PI,R-.003,z+v*.022),black)
  for(const side of [-1,1])b.box(side*(R-.016),1.15,z,.02,2.3,.018,black)
 }
}
function fittings(b){
 for(const side of [-1,1]){
  const X=x=>side*x
  b.surface('concrete')
  for(let j=0;j<24;j++){
   const z=-j-.5
   b.box(X(2.53),.061,z,.48,.27,.987,0x858279)
   b.box(X(2.33),.185,z,.108,.108,.991,0x9d978a)
  }
  b.surface('metal')
  for(let j=0;j<24;j++){
   const z=-j-.5
   b.box(X(2.628),.196,z,.224,.013,.976,black)
   for(let k=0;k<3;k++)b.box(X(2.554+.075*k),.21,z,.023,.023,.976,iron)
   b.box(X(2.628),.211,z,.22,.023,.043,iron)
   b.box(X(2.628),.211,z+.385,.22,.023,.043,iron)
   b.add(small,X(2.66),2.36,z,.065,1.021,.065,iron,0,along)
   b.add(small,X(2.67),2.51,z,.04,1.02,.04,black,0,along)
   if(side>0){
    b.add(small,X(2.66),2.62,z,.04,1.02,.04,iron,0,along)
    b.add(small,X(2.61),2.75,z,.027,1.02,.027,0x393633,0,along)
   }
   b.box(X(2.731),1.766,z,.083,.045,1.02,0x847762)
   if(j%2===1){
    b.surface('rust')
    b.box(X(2.724),2.465,z,.093,.66,.075,0x9c8e7a)
    b.box(X(2.631),2.239,z,.264,.055,.065,0x8a8279)
    b.box(X(2.557),2.46,z,.025,.456,.035,0x929086)
    b.add(small,X(2.66),2.36,z,.084,.074,.084,0x7a756c,0,along)
    b.surface('metal')
   }
   if(j%4===0){
    b.box(X(2.649),.48,z,.066,.54,.044,0x9a907d)
    b.add(barrel,X(2.61),.75,z,.074,.07,.074,black,0,along)
    b.add(barrel,X(2.61),.75,z,.056,.083,.056,0xff9a42,.31,along)
   }
  }
  for(const end of [0,-24]){
   // Junction boxes seal each end of the conduit rack.
   const z=end===0?.048:-24.048,h=side>0?.665:.442,y=side>0?2.53:2.425
   b.box(X(2.658),y,z,.232,h,.216,iron)
   b.box(X(2.536),y,z,.028,h-.025,.192,0x6f6a5a)
   b.box(X(2.649),y+h*.5,z,.285,.03,.258,0x7e7664)
   b.post(X(2.705),2.007,z,.032,.413,0x6f644e)
   b.post(X(2.705),1.83,z,.054,.059,iron)
  }
 }
 for(const [side,z] of [[1,-6.5],[-1,-17.5]]){
  b.surface('rust')
  b.box(side*2.675,1.17,z,.22,1.44,.83,0x612416)
  b.box(side*2.545,1.15,z,.073,1.32,.767,0x9c3824)
  b.box(side*2.602,1.905,z,.35,.047,.913,0x61201a)
  b.surface('metal')
  b.box(side*2.497,.985,z+.26,.03,.19,.083,0x494333)
  b.box(side*2.479,.985,z+.26,.033,.124,.029,aluminum)
  for(const y of [.66,1.093,1.537])b.post(side*2.502,y,z-.358,.013,.098,iron)
  for(let i=0;i<5;i++)b.box(side*2.503,.607+i*.039,z,.018,.017,.356,0x441d14)
  b.box(side*2.496,1.74,z,.027,.132,.132,iron)
  b.box(side*2.491,1.74,z-.223,.043,.088,.198,black)
  for(const dx of [-.286,-.21,-.134])b.box(side*2.461,1.74,z+dx,.026,.049,.028,aluminum)
  b.surface('paint')
  b.box(side*2.495,1.465,z,.008,.345,.536,0xc94831)
  b.box(-side*2.735,1.996,z,.091,.44,.647,0x1b5240)
  b.surface('glass')
  b.add(housing,side*2.49,1.74,z,.062,.055,.055,0xff290c,4)
  b.surface('metal')
  b.box(side*2.725,2.04,z,.075,.49,.153,iron)
 }
}
function vents(b){
  // One twin-shrouded axial fan, suspended at the crown.
  const z=-10.9,y=4.43
  b.surface('metal')
  b.add(rim,0,y,z,.43,1.78,.43,0x807d6e,0,along)
  b.add(barrel,0,y,z,.423,.61,.423,0x191b1e,0,along)
  for(const s of [-1,1]){
   b.add(rim,0,y,z+.88*s,.453,.056,.453,aluminum,0,along)
   b.add(rim,0,y,z+.55*s,.45,.046,.45,iron,0,along)
   b.add(barrel,0,y,z+.49*s,.12,.472,.12,0x625e54,0,along)
   for(let j=0;j<7;j++){
    const a=j*2*PI/7
    b.add(small,.264*sin(a),y+.264*cos(a),z+s*.628,.068,.32,.021,iron,0,turn(0,0,-a))
   }
   for(let j=-2;j<=2;j++){
    const x=.142*j,h=Math.sqrt(.418**2-x*x)
    b.box(x,y,z+.906*s,.012,2*h,.014,0x90928e)
   }
   b.box(0,y,z+.914*s,.83,.017,.013,aluminum)
   for(const x of [-.33,.33])b.box(x,y+.432,z+.55*s,.065,.45,.05,iron)
  }
}
function lamps(b){
 for(let j=0;j<6;j++){
  const z=-(2+j*4),s=j%2?1:-1,x=s*1.56
  b.surface('rust')
  for(const k of [-.29,.29]){
   b.line([x,4.019,z+k],[x+.10*s,4.59,z+k],.026,0x928776,0,true)
   b.box(x,4.082,z+k,.266,.027,.049,iron)
  }
  b.surface('metal')
  b.box(x,4.028,z,.31,.146,.937,0x615949)
  b.box(x,3.977,z,.346,.066,.94,0x928b76)
  b.surface('glass')
  b.add(housing,x,3.937,z,.141,.104,.421,0xffbe73,11.4)
  b.surface('metal')
  for(let k=-2;k<=2;k++){
   b.box(x,3.835,z+k*.154,.269,.012,.013,iron)
   for(const a of [-1,1])b.box(x+a*.134,3.899,z+k*.154,.013,.131,.013,iron)
  }
  for(const a of [-1,1])b.box(x+a*.132,3.834,z,.017,.014,.778,iron)
 }
}
// A broken ridge with cedars behind the portal. Keep the silhouette above
// even the portrait view, where a straight cut through the hill is obvious.
function ridge(b,Z,rnd){
 b.surface('stone')
 skin(b,44,14,(u,v)=>{
  const x=(u-.5)*20,shoulder=min(1,abs(x)*.185)
  const y=6.14-shoulder**3*1.21+v*(5.86+1.4*cos(2*u)+.75*sin(13*u))
  return [x,y+.58*rnd(),Z(-.31-v*4.84+.59*(rnd()-.5)+.32*sin(27*u+3*v))]
 },0x3e4532)
 // Use the same cutouts as the forest along the road. "paper" here
 // denotes a textured plane, so replace projected grain with authored UVs.
 const plane=new T.PlaneGeometry(1,1,1,2)
 const uv=plane.attributes.uv
 b.surface('paper')
 for(let i=0;i<32;i++){
  const x=(rnd()-.5)*19,y=6.84+rnd()*1.5,z=-1.97-rnd()*5.05
  const h=5.22+rnd()*12.8,w=h*(.34+rnd()*.18),start=b.uv.length
  const q=turn(0,(rnd()-.5)*1.37,(rnd()-.5)*.105)
  b.add(plane,x,y+h*.5,Z(z),w,h,1,0x739958,0,q)
  for(let v=0;v<uv.count;v++){
   b.uv[start+2*v]=i%2?1-uv.getX(v):uv.getX(v)
   b.uv[start+2*v+1]=uv.getY(v)
  }
 }
 plane.dispose()
}
function portal(b,sign,rnd){
 const z=sign>0?0:-24,Z=d=>z+sign*d
 b.surface('concrete')
 // Raised voussoirs have recessed joints backed by a continuous headwall.
 skin(b,64,1,(u,v)=>{
  const a=(u-.5)*PI
  const far=min(4.19/abs(sin(a)),4.23/cos(a))
  return arc(a,R+(far-R)*v,Z(.24))
 },0x8f887b)
 for(let j=0;j<31;j++){
  const a=(u)=>((j+.009+.982*u)/31-.5)*PI
  const tone=[0x989488,0x8f8b82,0x868375,0x999488][Math.floor(rnd()*4)]
  const outer=j===15?3.37:3.28,d=j===15?.53:.458
  skin(b,2,1,(u,v)=>arc(a(u),R+(outer-R)*v,Z(d)),tone)
  skin(b,2,1,(u,v)=>arc(a(u),R,Z(.29+v*(d-.29))),tone)
  skin(b,2,1,(u,v)=>arc(a(u),outer,Z(.215+(d-.215)*v)),tone)
 }
 b.box(0,6.435,Z(-.08),8.72,.19,1.24,0x90887b)
 b.box(0,6.31,Z(.389),8.57,.076,.137,0x676152)
 for(const side of [-1,1]){
  b.surface('concrete')
  b.box(3.484*side,1.04,Z(-.198),1.414,2.51,.875,cement)
  for(let i=0;i<5;i++)b.box(3.028*side,.214+.454*i,Z(.305),.5,.441,.305,0x958b7b)
  b.box(3.019*side,2.231,Z(.294),.605,.125,.427,0x999083)
  b.box(3.093*side,.16,Z(.334),.719,.357,.466,0x797263)
  b.box(4.036*side,3.039,Z(.162),.525,6.48,.551,0x7f7c72)
  b.surface('rust')
  b.post(3.627*side,3.144,Z(.4),.081,6.39,0x6f563b)
  for(let j=0;j<5;j++){
   b.box(3.627*side,.537+j*1.32,Z(.369),.26,.065,.187,0x80745d)
   b.post(3.627*side,.537+j*1.32,Z(.4),.1,.056,0x706e61)
  }
  b.surface('stone')
  // A battered retaining wing with small position/size variations.
  for(let i=0;i<11;i++){
   const h=i*.453
   for(let k=0;k<4;k++){
    const x=4.47+k*.848+i%2*.424
    b.box(x*side,h,Z(.089-.14*h-(x-4.47)*.246),.839,.446,.913+rnd()*.139,0x827f74)
   }
  }
  b.surface('metal')
  b.box(2.942*side,1.134,Z(.509),.108,.751,.075,0x392f21)
  for(let i=-1;i<=1;i++)b.box(2.942*side,1.134+i*.21,Z(.55),.082,.129,.017,0xf6bf6f,.32)
 }
 b.surface('brass')
 b.box(0,5.937,Z(.356),2.382,.624,.252,0x928463)
 b.surface('paint')
 b.box(0,5.937,Z(.49),2.319,.576,.018,0x30372a)
 b.box(3.37*sign,1.588,Z(.285),.405,.405,.103,0x776952)
 b.surface('metal')
 for(const x of [-1.114,1.114])for(const y of [5.742,6.131])
  b.add(barrel,x,y,Z(.51),.014,.025,.014,aluminum,0,along)
 // Moss-covered rock piling and hanging vines round off both abutments.
 b.surface('stone')
 for(let i=0;i<41;i++){
  const x=(rnd()-.5)*21
  const y=abs(x)<4.45?7.58+rnd()*2.26:5.5+rnd()*2.74
  b.add(i%2?stone:rock,x,y,Z(-3.12-rnd()*2.6),1.86+rnd()*2.9,min(y-(abs(x)<5.4?5.73:3.26),1.51+rnd()*2.09),1.67+rnd()*1.23,0x676456,0,turn(0,rnd(),0))
 }
 for(const side of [-1,1]){
  for(let i=0;i<17;i++)b.add(rock,(6.8+3*rnd())*side,1.12+rnd()*4,Z(-1.8-rnd()*2.5),2.512,2.147,2.114,0x595746)
 }
 b.surface('foliage')
 const p=[],idx=[]
 for(let i=0;i<73;i++){
  const x=(rnd()-.5)*13.3
  const k=rnd(),y=6.7+rnd()*.35-(abs(x)>4.27?1.78:0)
  const h=abs(x)<1.235?.22:abs(x)<3.22?.45+.87*k:1.3+2.03*k
  const d=abs(x)>4.27?-.14-(abs(x)-4.27)*.212:.597
  const L=Math.ceil(h/.125)
  let a=[x,y+.092,Z(d-.39)]
  for(let j=0;j<=L;j++){
   const t=j/L,xx=x+.104*sin(j*.77+i)+.27*t*sin(i),yy=y-h*t,zz=Z(d+.071*sin(.51*j+2*i))
   if(j%4===0||j===L){
    b.line(a,[xx,yy,zz],.017,0x403f21,0,true)
    a=[xx,yy,zz]
   }
   for(let f=0;f<3;f++){
    const r=.066+rnd()*.119,v=(rnd()-.5)*3.69
    const k=p.length/3,u=r*sin(v),w=-r*cos(v)
    p.push(xx,yy,zz,xx+.38*u-.445*w,yy+.4*w+.423*u,zz+sign*r*.25,xx+u,yy+w,zz+sign*r*.72,xx+.45*u+.459*w,yy+.44*w-.45*u,zz+sign*r*.38)
    idx.push(k,k+1,k+2,k,k+2,k+3)
   }
  }
 }
 // Sprays reaching out over the rock crest, with denser leaves at the tips.
 for(let i=0;i<142;i++){
  const x=(rnd()-.5)*11.4,y=abs(x)>4.2?4.98+rnd()*.54:6.5+rnd()*.52
  const z0=abs(x)>4.2?-.68:-.41,span=(rnd()-.5)*1.76,rise=.27+.93*rnd()
  const reach=.45+rnd()*.67,curl=rnd()*.84
  for(let j=0;j<7;j++){
   const t=j/7,u=x+t*span,v=y+rise*t-curl*t*t,w=z0+reach*t,r=.106*(1.53-t)
   for(const s of [-1,1]){
    const k=p.length/3
    p.push(u,v,Z(w),u+s*.56*r,v+.19*r,Z(w+.57*r),
     u+s*1.58*r,v-.22*r,Z(w+1.39*r),u+s*.27*r,v-.36*r,Z(w+.83*r))
    idx.push(k,k+1,k+2,k,k+2,k+3)
   }
  }
 }
 const vine=new T.BufferGeometry()
 vine.setAttribute('position',new T.Float32BufferAttribute(p,3));vine.setIndex(idx);vine.computeVertexNormals()
 b.add(vine,0,0,0,1,1,1,0x537135)
 vine.dispose()
 ridge(b,Z,rnd)
}
export function tunnel(){
 const b=new Batch(),rnd=random(21822)
 shell(b);fittings(b);lamps(b);vents(b)
 portal(b,1,rnd);portal(b,-1,rnd)
 return b.finish()
}
