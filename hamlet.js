// The last tea shop before the snow. All moving reflections, paper signs,
// pressed steel and the bottles share the same pass lighting as the road.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {common} from './shaders.js'
import {Batch} from './scenic.js'
import {shoulder} from './course.js'
import {menu,prices,marks,printShop} from './hamlet-print.js'
const PI=Math.PI
const detailVS=`
attribute vec4 tint;
varying vec4 dye;
varying vec3 P,N,L,axis;
varying vec2 U;
uniform float time;
void main(){
 vec3 pos=position;
 // The free hems of the four split curtains stir independently in the wind.
 if(tint.z<.5)pos.z+=tint.x*(.044+.035*sin(time*2.6+position.x*6.));
 P=(modelMatrix*vec4(pos,1.)).xyz;
 N=normalize(mat3(modelMatrix)*normal);
 L=pos;U=uv;dye=tint;axis=abs(normal);
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(pos,1.));
}`
const detailFS=common+`
varying vec4 dye;
varying vec3 P,N,L,axis;
varying vec2 U;
uniform sampler2D labels;
uniform samplerCube panorama;
void main(){
 vec3 V=normalize(cameraPosition-P),n=normalize(N);
 if(dot(n,V)<0.)n=-n;
 float gain=dye.w,tag=dye.z;
 vec2 p=axis.y>.71?L.xz:axis.z<.68?L.zy:L.xy;
 vec3 ink=texture2D(labels,U).rgb;
 ink*=ink;
 vec3 c=vec3(0.);
 if(tag<.5){
  // Letterpressed enamel and worn signs.
  float edge=.57+.4*fb(p*19.)+.31*n2(p*258.);
  c=light(P,n,V,ink*edge,.28,.32,.76)+ink*gain*edge;
 }else if(tag<1.5){
  // Rack lighting on the curved sleeve and its chrome rim.
  float side=sat(dot(V,n)),top=fract((L.y-.96)/.316);
  // Uneven fluorescent pools in a mostly unlit cabinet.
  float u=L.x+.41-.163*floor((L.y-.96)/.316);
  float wrap=(.055+.46*side*side+.4*top)*(.51+.71*exp(-4.2*u*u));
  float occl=smoothstep(.2,.43,top)*(.35+.65*side);
  float lamp=pow(sat(dot(n,normalize(vec3(-.61,.35,.71)))),15.);
  float halo=pow(sat(dot(n,normalize(vec3(.75,.05,-.61)))),22.);
  float strip=pow(sat(dot(n,normalize(vec3(-.26,.065,.87)))),48.);
  float grit=n2(L.xy*476.);
  c=ink*gain*wrap*(.54+.46*occl)*(.86+.22*grit);
  c+=vec3(.88,.86,.92)*(.118*lamp+.09*halo+.21*strip);
  c+=vec3(.158,.14,.091)*(1.-side)*top;
  c*=vec3(1.13,.94,.78);
  c+=vec3(1.,.59,.19)*exp(-35.*u*u-8.*(1.-top))*.6;
 }else{
  // Project the rain and oxidation onto each panel, including the sides.
  bool side=axis.z<.68;
  vec3 color=vec3(dye.x,dye.y,.019)*(side?.76:1.);
  float grit=n2(p*317.);
  float streak=fb(p*vec2(143.,6.)+.6*grit);
  float drip=fb(p*vec2(21.,4.));
  float patina=clamp(.28*grit+.4*streak+.32*drip,0.,1.);
  float dirt=1.-smoothstep(.08,.7,L.y);
  float edge=1.-smoothstep(.0,.08,min(.753-abs(L.x),abs(L.y-.128)));
  float chips=smoothstep(.57,.76,patina+.147*dirt+.059*edge);
  float rivulet=smoothstep(.56,.71,fb(p*vec2(73.,.9)+.61*grit));
  vec3 enamel=mix(color*vec3(.98,.51,.9),vec3(.104,.032,.016),chips)*(.54+.63*patina);
  vec3 bump=texture2D(noiseMap,p*.3).xyz-.5;
  n=normalize(n+.04*bump);
  vec3 R=reflect(-V,n);
  c=light(P,n,V,enamel,.17+.14*dirt,.75,.84);
  float spill=exp(-6.2*max(0.,max(abs(L.x)-.621,abs(L.y-1.47)-.46)))*smoothstep(.079,.42,L.z);
  c+=enamel*(.095+.24*spill)*(.68+.46*drip);
  c+=min(vec3(1.),textureCube(panorama,R).rgb)*(.2+.42*fres(.04,dot(n,V)));
  c*=1.-.58*dirt-.21*edge;
  c*=1.-.37*rivulet;
  c*=.9+.18*streak+.19*grit;
  c+=vec3(.16,.145,.098)*smoothstep(.7,.9,streak)*drip;
 }
 gl_FragColor=vec4(mist(P,c),1.);
}`
const glassVS=`
varying vec3 P,N;
varying vec2 U;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=normalize(mat3(modelMatrix)*normal);
 U=uv;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`
const glassFS=common+`
varying vec3 P,N;
varying vec2 U;
uniform samplerCube panorama;
vec3 beads(vec2 st,float rate){
 vec2 cell=floor(st),local=fract(st);
 vec3 seed=hash3(cell);
 vec2 k=local-(.2+.6*seed.xy);
 k.y*=mix(.48,1.,seed.y);
 float r=length(k);
 float water=(1.-smoothstep(.093,.138,r))*smoothstep(rate,1.,seed.z);
 return vec3(k*water,water);
}
void main(){
 vec3 V=normalize(cameraPosition-P);
 vec2 p=U*vec2(1.33,1.);
 vec3 drop=beads(p*24.,.52)+beads(p*55.,.33)+beads(p*124.,.5);
 vec2 run=p*vec2(86.,1.);
 run.x+=.15*sin(U.y*38.+12.*floor(run.x));
 float track=pow(sat(1.-abs(fract(run.x)-.5)*6.),2.);
 vec3 strand=hash3(floor(run));
 float rain=track*smoothstep(.82,1.,strand.x)*smoothstep(.18,.87,fract(U.y+time*(.14+.11*strand.x)+strand.z));
 vec3 n=normalize(N+vec3(drop.x*6.+rain*.07,drop.y*6.,drop.x*6.));
 vec3 R=reflect(-V,n);
 float angle=fres(.061,abs(dot(n,V)));
 vec3 env=min(textureCube(panorama,R).rgb,vec3(1.5))*1.24;
 float edge=1.-smoothstep(.0,.09,min(min(U.x,1.-U.x),min(U.y,1.-U.y)));
 float bloom=pow(sat((U.y-.71)*3.5),7.);
 float rim=drop.z*pow(sat(.53+drop.x*5.+drop.y*7.),3.);
 vec3 color=env+vec3(.22,.34,.51)*(.15+angle+rain*.49)+vec3(.79,.9,1.)*(rim*1.8+.25*bloom);
 float alpha=clamp(.066+.3*edge+.47*angle+.35*rain+.65*drop.z+.31*bloom,0.,.86);
 gl_FragColor=vec4(mist(P,color),alpha);
}`
// One indexed mesh per group for curved product labels, signs and faceplates.
class Prints{
 p=[];n=[];uv=[];ink=[];ix=[]
 add(x,y,z,nx,ny,nz,u,v,tag,gain,r=0,g=0){
  this.p.push(x,y,z);this.n.push(nx,ny,nz)
  this.uv.push(u/2048,1-v/1024);this.ink.push(r,g,tag,gain)
 }
 sign(x,y,z,w,h,rect,gain=.28,angle=0,cloth=false){
  const [u,v,du,dv]=rect,c=Math.cos(angle),s=Math.sin(angle),i=this.p.length/3
  for(const j of [0,1])for(const k of [0,1]){
   this.add(x+(k-.5)*w*c,y+(.5-j)*h,z-(k-.5)*w*s,s,0,c,u+3+k*(du-6),v+3+j*(dv-6),0,gain,cloth?j:0)
  }
  this.ix.push(i,i+2,i+1,i+1,i+2,i+3)
 }
 sleeve(x,y,z,r,h,id){
  const u=(id%4)*256,v=Math.floor(id/4)*256,steps=16
  for(let k=0;k<=steps;k++){
   const a=(k/steps-.5)*PI*1.48,dx=Math.sin(a),dz=Math.cos(a)
   for(const j of [0,1]){
    this.add(x+dx*r,y+(.5-j)*h,z+dz*r,dx,0,dz,u+2+k*(252/steps),v+2+j*252,1,1.5)
   }
   const i=this.p.length/3-2
   if(k)this.ix.push(i-2,i-1,i,i,i-1,i+1)
  }
 }
 shell(x,y,z,w,h,d,rad,r=.62,g=.016){
  const mesh=new RoundedBoxGeometry(w,h,d,2,rad)
  const {position:p,normal:n}=mesh.attributes
  for(let j=0;j<p.count;j++){
   this.ix.push(this.p.length/3)
   this.add(x+p.getX(j),y+p.getY(j),z+p.getZ(j),n.getX(j),n.getY(j),n.getZ(j),0,0,2,0,r,g)
  }
  mesh.dispose()
 }
 geometry(){
  const g=new T.BufferGeometry()
  for(const [name,arr,stride] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['tint',this.ink,4]])g.setAttribute(name,new T.Float32BufferAttribute(arr,stride))
  g.setIndex(this.ix)
  return g
 }
}
const dark=0x161621,iron=0x464347,steel=0x83888a,cream=0xe0d2be,red=0xa7191a,cedar=0x7a5033,oak=0x483328
function dispenser(){
 const b=new Batch(),p=new Prints()
 const bulb=new T.SphereGeometry(1,10,6)
 const button=(x,y,z,w,h,d,col,gain=0)=>b.add(bulb,x,y,z,w,h,d,col,gain)
 b.surface('concrete')
 b.box(0,-.165,-.21,2.36,.33,1.93,0x696969)
 for(const x of [-.52,.52]){
  b.box(x,.028,.01,.24,.056,.94,0x95958e)
  for(const z of [-.28,.27])b.post(x,.095,z,.044,.112,iron)
 }
 // The back of the case stays closed, with a real recessed showcase.
 p.shell(0,1.118,-.142,1.51,2.01,.58,.048)
 p.shell(0,.527,.236,1.504,.829,.336,.032)
 p.shell(0,2.022,.26,1.506,.205,.369,.035)
 for(const k of [-1,1]){
  p.shell(.722*k,1.435,.257,.069,1.031,.359,.022)
  p.shell(.669*k,1.435,.396,.032,1.026,.109,.012,.34)
 }
 b.surface('rubber')
 b.box(0,1.433,.156,1.365,.995,.053,dark)
 b.surface('metal')
 b.box(0,1.433,.195,1.343,.955,.024,0x524e48,.09)
 for(const k of [-1,1]){
  b.box(.655*k,1.438,.326,.018,.958,.234,steel,.12)
  b.box(.641*k,1.438,.421,.012,.966,.026,iron)
  b.box(.634*k,1.438,.415,.005,.956,.059,cream,.29)
  for(let i=0;i<5;i++)button(k*.72,.28+.39*i,.443,.009,.009,.006,steel,.18)
 }
 // Three racks with different stock, pricing and hot/cold buttons.
 const stock=[[14,14,7,13,6,6,8,0,1],[11,3,3,4,12,15,15,9,5],[0,1,1,2,2,5,10,10,4]]
 const shape=[[.045,.125],[.044,.178],[.043,.171],[.043,.181]]
 const bottle=new T.CylinderGeometry(1,1,1,16)
 const neck=new T.CylinderGeometry(.55,1,1,16)
 for(let row=0;row<3;row++){
  const y=.96+row*.316
  b.box(0,y+.041,.31,1.312,.082,.197,0x3d4554,.12)
  b.box(0,y+.071,.374,1.308,.024,.088,0xb7ac9f,.3)
  b.box(0,y+.291,.301,1.305,.038,.202,0xddd7c9,.57)
  b.box(0,y+.295,.382,1.308,.017,.084,0x725745,.4)
  b.box(-.41+.163*row,y+.289,.419,.388,.016,.023,0xffc989,5.3)
  b.box(0,y+.004,.422,1.302,.016,.066,iron)
  for(let i=0;i<9;i++){
   const x=(i-4)*.141,id=stock[row][i],form=menu[id][5],hot=row===0
   const [r,h]=shape[form],glass=form===1||form===2,low=y+.084,z=.32
   const chrome=glass?0x79918f:0x9c9f9f
   const body=parseInt(menu[id][0].slice(1),16)
   const can=h-(glass?.052:0)
   b.add(bottle,x,low+can*.5,z,r,can,r,chrome,.55)
   b.add(bottle,x,low+.006,z,r+.001,.009,r+.001,chrome,.99)
   const capHeight=glass?.024:.006
   const capR=glass?.021:r-.001
   if(glass)b.add(neck,x,low+h-.037,z,r,.031,r,chrome,.51)
   b.add(bottle,x,low+h-capHeight/2,z,capR,capHeight,capR,glass?(id===10?0xf4f5f6:body):chrome,.57)
   const sh=h-(glass?.066:.014)
   p.sleeve(x,low+.007+sh*.5,z,r+.0007,sh,id)
   // Separate button lens and its shadow, metal shaft, backlit price ticket.
   b.box(x,y+.03,.429,.108,.043,.043,dark,.065)
   button(x,y+.03,.448,.049,.017,.012,steel,.24)
   button(x,y+.032,.455,.043,.011,.012,hot?0xff450c:0x2587da,(row===1&&i===6)?.025:1.14)
   const pr=prices.indexOf([140,140,120,160,150,150,110,100,150,130,150,120,140,130,110,150][id])
   p.sign(x,y+.067,.428,.099,.048,[1024+pr*128,hot?128:0,128,128],.68)
  }
 }
 bottle.dispose();neck.dispose()
 b.box(0,2.024,.448,1.373,.159,.014,dark)
 p.sign(0,2.024,.458,1.342,.136,marks.title,.53)
 b.box(0,1.938,.452,1.339,.011,.012,0xffcf99,1.3)
 b.box(0,2.118,.448,1.404,.009,.031,steel)
 // Change return, NFC reader, coin slot and bill acceptor.
 p.sign(-.419,.747,.406,.495,.157,marks.logo,.32)
 p.sign(-.448,.583,.407,.384,.094,marks.warn,.23)
 b.surface('metal')
 b.box(.339,.726,.422,.592,.34,.089,0x555354,.14)
 b.box(.339,.727,.468,.56,.307,.015,0x1a2026,.08)
 p.sign(.238,.814,.48,.311,.081,marks.panel,1.49)
 b.box(.239,.662,.483,.251,.113,.031,iron)
 b.box(.239,.671,.511,.222,.038,.031,dark)
 b.box(.239,.681,.528,.189,.007,.008,0x60d597,2)
 button(.501,.805,.496,.058,.058,.021,steel,.37)
 button(.501,.805,.514,.044,.044,.012,dark)
 b.box(.501,.805,.528,.009,.067,.005,steel,.23)
 b.box(.498,.681,.499,.146,.045,.063,0xe25f20,.31)
 b.box(.553,.639,.499,.028,.086,.037,0xa53c23)
 b.box(-.097,.711,.431,.125,.16,.058,dark)
 button(-.097,.724,.459,.048,.048,.004,0x80e9f2,.62)
 button(-.097,.724,.463,.036,.036,.003,0x235169,.33)
 b.box(.585,.504,.431,.153,.056,.041,iron)
 b.box(.585,.504,.458,.113,.03,.018,dark)
 for(const j of [-1,1])for(const k of [-1,1])button(.342+j*.268,.729+k*.136,.482,.008,.008,.005,steel,.54)
 b.surface('rubber')
 b.box(-.108,.383,.416,.944,.219,.067,dark)
 b.box(-.108,.385,.458,.871,.171,.014,0x383942,.11)
 b.box(-.108,.457,.472,.873,.019,.016,steel)
 b.box(-.108,.316,.474,.888,.027,.049,iron)
 b.surface('metal')
 for(let k=0;k<10;k++){
  const y=.265+k*.019
  b.box(.529,y,.408,.21,.009,.014,dark)
  b.box(.529,y+.006,.415,.21,.003,.013,0x9c5250)
 }
 for(let k=0;k<4;k++)b.box(0,.153+k*.018,.404,1.364,.011,.016,dark)
 for(const j of [-1,1]){
  for(let k=0;k<12;k++)b.box(.756*j,.249+k*.018,-.14,.013,.009,.43,iron)
  b.box(.761*j,1.177,-.089,.011,1.061,.303,red,.24)
  p.sign(.77*j,1.505,-.09,.276,.109,marks.logo,.41,PI*.5*j)
  for(const y of [.25,.92,1.82])b.box(.757*j,y,.132,.021,.176,.028,steel)
 }
 bulb.dispose()
 const front=new T.PlaneGeometry(1.29,.956)
 front.translate(0,1.442,.437)
 return [b.finish(),p.geometry(),front]
}
function bicycle(b,x,y,z){
 // Step-through commuter with mudguards, kickstand and a wire shopping basket.
 const tread=new T.TorusGeometry(.314,.019,5,28)
 const rim=new T.TorusGeometry(.292,.009,5,28)
 const fender=new T.TorusGeometry(.352,.017,4,16,PI*.87)
 const line=(a,d,r=.014,color=0x4e695f)=>b.line([x+a[0],y+a[1],z+(a[2]||0)],[x+d[0],y+d[1],z+(d[2]||0)],r,color)
 const left=[-.518,.342],right=[.518,.342],gear=[-.062,.318],seat=[-.197,.91],handle=[.351,1.077]
 for(const [u,h] of [left,right]){
  b.surface('rubber');b.add(tread,x+u,y+h,z,1,1,1,0x110f12)
  b.surface('metal');b.add(rim,x+u,y+h,z,1,1,1,steel)
  b.add(fender,x+u,y+h,z,1,1,1,steel)
  for(let j=0;j<14;j++)line([u+.287*Math.cos(j*PI/7),h+.287*Math.sin(j*PI/7)],[u,h],.0028,0x908781)
 }
 for(const [a,d] of [[gear,seat],[gear,right],[right,handle],[left,gear],[left,seat],[[.393,.779],[-.106,.454]],[[.423,.69],gear],[left,[-.64,.717]]])line(a,d)
 const sprocket=new T.TorusGeometry(.094,.013,5,18)
 b.add(sprocket,x+gear[0],y+gear[1],z+.045,1,1,1,iron)
 sprocket.dispose()
 for(const j of [-1,1]){
  const pedal=[gear[0]+.101*j,gear[1]-.11*j,j*.063]
  line([left[0],left[1]+j*.047,.045],[gear[0],gear[1]+j*.094,.045],.007,dark)
  line(gear,pedal,.014,steel)
  b.box(x+pedal[0],y+pedal[1],z+.136*j,.08,.034,.124,dark)
 }
 line(gear,[-.028,.02,.21],.009,iron)
 line(handle,[.285,1.08,.232],.013,steel)
 line(handle,[.285,1.08,-.232],.013,steel)
 for(const j of [-1,1]){
  line([.334,1.083,.126*j],[.266,1.08,.253*j],.022,dark)
  line([.268,1.068,.162*j],[.389,.885,.132*j],.005,dark)
  line([.389,.885,.132*j],[.436,.748,.028*j],.005,dark)
 }
 b.box(x-.211,y+.92,z,.204,.059,.145,dark)
 b.box(x-.54,y+.718,z,.341,.021,.155,iron)
 for(const a of [0,.086,.165,.21]){
  const r=.122+a*.204
  for(const k of [-1,1]){
   line([.554+k*r,.714+a,-r],[.554+k*r,.714+a,r],.006,steel)
   line([.554-r,.714+a,k*r],[.554+r,.714+a,k*r],.006,steel)
  }
 }
 for(const a of [-1,-.5,0,.5,1])for(const k of [-1,1])
  line([.554+a*.122,.714,k*.122],[.554+a*.165,.924,k*.165],.004,steel)
 // A reflector and a folded umbrella hooked over the front basket.
 b.box(x-.721,y+.704,z,.034,.046,.067,0xc63323,.36)
 line([.572,.718,.014],[.705,1.411,.014],.011,steel)
 b.surface('paper')
 for(let k=0;k<6;k++){
  const a=k*PI/3
  line([.57,.725,.014],[.669+Math.cos(a)*.041,1.255,.014+Math.sin(a)*.041],.019,k%2?0x142939:0x1c3445)
 }
 b.surface('metal')
 const hook=i=>[.763-.058*Math.cos(i*PI/8),1.411+.057*Math.sin(i*PI/8),.014]
 for(let i=0;i<8;i++)line(hook(i),hook(i+1),.013,cream)
 line(hook(8),[.821,1.38,.014],.013,cream)
 tread.dispose();rim.dispose();fender.dispose()
}
const rnd=x=>{const u=Math.sin(313.18*x+7.84)*17321;return u-Math.floor(u)}
function shophouse(variant,roof,paper){
 const b=new Batch(),p=new Prints(),inn=variant===0,shop=variant===1
 const tall=inn?2.07:0,eave=3.12+tall
 const bar=(x,y,z,w,h,d,tint=oak)=>b.box(x,y,z,w,h,d,tint)
 // Stacked fieldstone retaining wall, dark ventilated space, plinth.
 b.surface('concrete')
 bar(0,-1.7,0,6.48,3.54,5.52,0x534d47)
 b.surface('stone')
 for(let j=0;j<5;j++)for(let i=0;i<8;i++){
  const l=i*21+j
  bar((i-3.5)*.81+(j%2?.12:0),-.09-.37*j,2.782,.79,.35,.18+rnd(l)*.12,rnd(l+24)>.5?0x776c60:0x625f57)
 }
 b.surface('plaster')
 bar(0,1.68+tall*.5,0,5.91,2.824+tall,4.08,shop?0xc0ada1:0xa5998c)
 b.surface('wood')
 for(let i=0;i<11;i++)bar(0,.218,1.965+i*.103,6.16,.145,.099,rnd(i)>.37?cedar:oak)
 bar(0,.266,0,6.06,.22,4.964,oak)
 for(let i=0;i<5;i++){
  const x=(i-2)*1.15
  for(const k of [-1,1])bar(x,k===1?1.68:.63,k*2.1,.15,k===1?2.996:.863,.135,cedar)
  const closed=(!shop&&!inn&&i!==3)||(inn&&i===0)
  const door=i===2
  const y=door?1.315:1.62,h=door?2.104:1.572
  b.surface('wood')
  bar(x,y,2.058,1.101,h+.092,.082,dark)
  if(closed){
   for(let j=0;j<9;j++)bar(x+.113*(j-4),1.447,2.144,.107,2.21,.073,rnd(j*71+i)<.43?cedar:oak)
   for(const k of [-1,1])bar(x,1.436+.67*k,2.196,1.08,.09,.051)
  }else{
   b.surface('paper')
   for(let j=0;j<4;j++){
    const f=.39+.45*rnd(j+i*28+variant)
    b.box(x+.253*(j-1.5),y,2.117,.248,h,.024,inn?0xffb15d:0xffba6d,(inn?.39:.57)*f*(i===1?.47:1))
   }
   b.surface('wood')
   for(let j=0;j<=8;j++)bar(x+.128*(j-4),y,2.148,j%4?.017:.052,h+.032,.058)
   for(const k of [-1,1])bar(x,y+h*.5*k,2.164,1.044,.041,.078,dark)
   for(let j=1;j<6;j++)bar(x,y+h*(j/6-.5),2.162,1.044,.019,.032)
  }
  if(!door)for(let j=0;j<4;j++)bar(x,.333+j*.121,2.127,1.129,.111,.088,cedar)
 }
 for(let i=0;i<=5;i++)bar((i-2.5)*1.15,1.664,2.22,.11,2.804,.156,i%2?cedar:oak)
 for(const k of [-1,1]){
  for(let i=0;i<25;i++)bar(k*2.995,1.484,i*.163-1.934,.098,2.39,.153,rnd(i)>.37?oak:cedar)
  for(const y of [.48,1.994,2.596])bar(k*3.037,y,0,.132,.088,4.22,oak)
  for(const z of [-2.13,2.327])bar(k*2.931,eave*.5,z,.167,eave,.161,cedar)
 }
 bar(0,2.526,2.167,6.08,.221,.211)
 bar(0,2.957,2.272,6.237,.171,.211,cedar)
 if(inn){
  bar(0,3.124,2.343,6.839,.143,1.273,0x554642)
  for(let i=0;i<4;i++){
   const x=1.36*(i-1.5)
   b.surface('glass')
   b.box(x,4.039,2.098,1.18,1.159,.15,i===2?0x322f32:0xfbb561,i===2?0:.33)
   b.surface('wood')
   for(let k=-3;k<=3;k++)bar(x+.184*k,4.04,2.203,k?.023:.06,1.16,.07)
   for(let k=-2;k<=2;k++)bar(x,4.04+.293*k,2.214,1.23,.032,.046)
  }
  for(let i=0;i<35;i++)bar(.168*(i-17),3.536,2.756,.047,.716,.056)
  bar(0,3.882,2.756,5.878,.071,.11,cedar)
 }
 // Overhang, charcoal tiles, copper flashing, gutter brackets and drain.
 for(let i=-11;i<=11;i++)bar(i*.279,eave-.068,2.41,.071,.086,1.259,cedar)
 b.surface('tile');roof(b,eave,7.09,6.09,inn?1.451:1.761)
 b.surface('metal')
 b.line([-3.288,eave-.058,3.059],[3.288,eave-.058,3.059],.061,iron)
 for(let i=-4;i<5;i++)b.line([i*.74,eave,2.78],[i*.74,eave-.115,3.113],.016,steel)
 b.line([2.753,eave-.065,3.059],[2.753,eave-.467,2.615],.059,iron)
 b.post(2.753,(eave-.522)*.5,2.615,.059,eave-.407,iron)
 for(let i=0;i<4;i++)b.post(2.753,.432+i*.64,2.615,.067,.05,steel)
 const peak=eave+1.77
 b.post(-2.657,peak,1.2,.022,3.86,steel)
 b.line([-3.368,peak+1.426,1.2],[-1.92,peak+1.426,1.2],.027,iron)
 for(let j=-2;j<=2;j++)b.line([-2.642+j*.27,peak+1.426,.873],[-2.642+j*.27,peak+1.426,1.638],.017,steel)
 b.surface('rubber')
 for(let i=0;i<3;i++){
  const q=k=>[-2.657+k*5.461,eave-.11-i*.137-.471*Math.sin(k*PI),2.653+.2*k]
  for(let j=0;j<14;j++)b.line(q(j/14),q((j+1)/14),i?.009:.017,dark)
 }
 if(shop||inn){
  b.surface('metal')
  for(const z of [2.471,3.053])b.post(-2.46,3.011,z,.016,.144,iron)
  b.surface('wood')
  bar(-2.46,2.25,2.817,.107,1.43,.783,oak)
  b.surface('paper')
  for(const side of [-1,1])p.sign(-2.46+.057*side,2.25,2.817,.56,1.316,inn?marks.room:marks.food,.77,PI*.5*side)
  b.surface('wood')
  bar(0,2.724,2.514,1.981,.372,.075,oak)
  p.sign(0,2.724,2.559,1.88,.334,marks.wood,.31)
  function lamp(x,y,z,k,c){
   b.surface('metal');b.post(x,(y+3.33)*.5,z,.014,3.33-y-.375,iron)
   b.surface('paper');paper(b,x,y,z,k,c)
  }
  if(shop){
   b.line([-1.072,2.457,2.465],[1.072,2.457,2.465],.019,cedar)
   for(let j=0;j<4;j++){
    const x=(j-1.5)*.488,h=.518+.011*j
    b.surface('paper')
    for(const side of [-1,1])bar(x+side*.156,2.443,2.478,.073,.064,.025,0x151c2f)
    p.sign(x,2.426-h*.5,2.477,.478,h,[marks.banner[0]+j*154,marks.banner[1],154,162],.414,0,true)
   }
   lamp(-1.281,2.234,2.716,.924,0xff7938)
   bicycle(b,-1.433,.277,2.627)
  }else{
   for(let i=0;i<2;i++)lamp(1.657-.629*i,2.319,2.635,.82,0xff9630)
  }
 }else{
  // A shuttered annex, outdoor condenser and vent blades.
  b.surface('metal')
  bar(-1.334,.767,2.387,1.162,.902,.511,0x8c8377)
  for(let k=0;k<15;k++)bar(-1.334,.407+k*.05,2.648,1.008,.029,.024,0x33343a)
 }
 return [b.finish(),shop||inn?p.geometry():null]
}
export function hamlet({model,place,base,world,roof,paper}){
 const detail=world.material(detailVS,detailFS,{labels:printShop()})
 const glass=world.material(glassVS,glassFS)
 glass.transparent=true;glass.depthWrite=false;glass.side=T.FrontSide
 const [body,trim,pane]=dispenser()
 const drinks=[model('Vending machine',body,base),model('Okuyama · illuminated shelves',trim,detail),model('Rain on glass',pane,glass)]
 const row=[0,1,2].map((n)=>{
  const [shape,sign]=shophouse(n,roof,paper)
  const set=[model(['Shuttered inn','Lantern house','Store room'][n],shape,base)]
  if(sign)set.push(model('Tea house · noren',sign,detail))
  return set
 })
 function group(set,a,u,y,theta){
  for(const part of set){part.visible=true;place(part,a,u,y,theta)}
 }
 return at=>{
  const shop=at-.88,rack=at+6.26
  group(row[0],at-8.17,6.66,.071,-1.28)
  group(row[1],shop,6.18+shoulder(at+1),.134,-1.347)
  group(row[2],at+6.19,8.17,.072,-1.43)
  group(drinks,rack,3.34+shoulder(rack),.143,-.87)
 }
}
