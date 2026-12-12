// Six set pieces along the pass. Only their road coordinates repeat. Scenery
// follows s (rather than the distance record) so it also works in free roam.
import * as T from 'three'
import {heading,point,stream,shoulder} from './course.js'
import {common} from './shaders.js'

const {sin,cos,abs,min,max,floor,PI}=Math
const UP=new T.Vector3(0,1,0)
const vec=(...args)=>new T.Vector3(...args)
const clamp=x=>min(1,max(0,x))
const hash=i=>{const f=sin(i*119.9+3.32)*1331.73;return f-floor(f)}
const iron=0x383747,black=0x231f2d,wood=0x88462e,red=0xd53720,gold=0xfdb343
const flame=0xff8938,cherry=0xff4024,ice=0x75edff,slate=0x3d505a

// Bake small details into indexed batches once. Keep an emission channel so
// a whole streetscape shares a single draw call, including lit windows.
const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10),orb=new T.SphereGeometry(1,12,9)
const rock=new T.DodecahedronGeometry(1)
const cap=new T.CylinderGeometry(.88,1,1,12)
class Batch{
 p=[];n=[];pigment=[];index=[]
 add(g,x,y,z,w,h,d,dye,glow=0,orient){
  const {position:v,normal:n}=g.attributes
  const c=new T.Color(dye),base=this.p.length/3,f=vec()
  for(let i=0;i<v.count;i++){
   f.set(v.getX(i)*w,v.getY(i)*h,v.getZ(i)*d)
   if(orient)f.applyQuaternion(orient)
   this.p.push(f.x+x,f.y+y,f.z+z)
   f.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize()
   if(orient)f.applyQuaternion(orient)
   this.n.push(f.x,f.y,f.z)
   this.pigment.push(c.r,c.g,c.b,glow)
  }
  if(g.index)for(const i of g.index.array)this.index.push(base+i)
  else for(let i=0;i<v.count;i++)this.index.push(base+i)
 }
 box(...args){this.add(box,...args)}
 post(x,y,z,r,h,color,glow=0){this.add(tube,x,y,z,r,h,r,color,glow)}
 line(a,b,r,color,glow=0,square=false){
  const to=vec(...b),dir=to.clone().sub(vec(...a))
  const len=dir.length(),center=to.addScaledVector(dir,-.5)
  this.add(square?box:tube,...center,r,len,r,color,glow,new T.Quaternion().setFromUnitVectors(UP,dir.normalize()))
 }
 finish(){
  const geom=new T.BufferGeometry()
  geom.setIndex(this.index)
  for(const [k,arr,d] of [['position',this.p,3],['normal',this.n,3],['pigment',this.pigment,4]])
   geom.setAttribute(k,new T.Float32BufferAttribute(arr,d))
  return geom
 }
}
const scenicVS=`
attribute vec4 pigment;
varying vec3 P,N,L;
varying vec4 ink;
void main(){
 mat4 local=modelMatrix;
 #ifdef USE_INSTANCING
 local*=instanceMatrix;
 #endif
 P=(local*vec4(position,1.)).xyz;
 N=normalize(mat3(local)*normal);
 L=position;
 ink=pigment;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const scenicFS=common+`
varying vec3 P,N,L;
varying vec4 ink;
uniform float nightmare,spectral,subway;
void main(){
 vec3 V=normalize(cameraPosition-P);
 vec3 n=normalize(N);
 if(dot(n,V)<0.)n=-n;
 float grit=n2((P.xz+P.y*vec2(.72,.56))*33.);
 float stain=fb(P.xz*3.+P.y*vec2(.37,.76));
 vec3 inked=ink.rgb*(.66+.46*stain+.29*grit);
 inked=mix(inked,vec3(.84,.89,.98),climate.x*.78*smoothstep(.3,.9,n.y));
 vec3 col=light(P,n,V,inked,.22,.53,.91)+inked*vec3(.083,.074,.087);
 vec3 fuel=mix(ink.rgb,ink.brg,nightmare*.68);
 float pulse=.22+.78*pow(.5+.5*sin(time*3.9),3.);
 float gain=ink.w<0.?-ink.w*pulse:ink.w;
 col+=fuel*gain*(.85+.14*grit+.11*sin(P.x+P.z+time*4.1));
 if(spectral>.0){
  float rim=sq(1.-abs(dot(n,V)));
  col+=spectral*mix(vec3(.022,.44,.57),vec3(.34,.055,.53),nightmare)
    *(.085+2.3*rim+.95*exp(-abs(L.y-.19)*14.)+.075*sin(L.y*91.+time*8.));
 }
 if(subway>.0){
  float arc=mod(L.z,4.)-2.;
  vec3 delta=vec3(abs(P.y-2.34),arc,0.);
  col+=subway*(.043+.82*pulse)*vec3(.86,.045,.009)*inked/(.65+dot(delta,delta));
 }
 gl_FragColor=vec4(mist(P,col),1.);
}`

function carriage(){
 const b=new Batch()
 b.box(0,1.49,0,8.74,2.26,2.2,0x81999e,.09)
 b.box(0,2.63,0,8.49,.16,2.13,slate)
 b.box(0,.29,0,8.35,.33,1.83,black)
 for(const x of [-2.76,0,2.76]){
  b.box(x,2.83,0,1.66,.29,1.39,slate)
  b.box(x,.19,0,1.24,.25,2,iron)
  for(let i=-4;i<=4;i++)b.box(x+i*.16,2.84,0,.074,.21,1.43,iron)
 }
 for(const side of [-1,1]){
  const z=side*1.12
  b.box(0,1.84,z,8.67,1.31,.08,black)
  b.box(0,1.07,z,8.73,.25,.09,0x048880,.52)
  b.box(0,.83,z,8.74,.051,.11,ice,2.7)
  b.box(0,2.46,z,8.71,.044,.11,ice,1.13)
  for(let i=-5;i<=5;i++){
   const x=.774*i
   if(abs(i)===3){
    for(const k of [-1,1]){
     b.box(x+k*.196,1.42,z,.374,2.01,.11,slate)
     b.box(x+k*.196,1.87,z,.259,.82,.12,ice,1.4)
    }
   }else{
    b.box(x,1.81,z,.684,.99,.093,ice,1.42+.87*hash(i))
    b.box(x,1.97,z,.688,.033,.12,slate)
    if(hash(i)>.42){
     b.add(orb,x,1.52,side*1.19,.127,.16,.06,0x265760,.19)
     b.box(x,1.385,z,.36,.19,.2,0x265760,.33)
    }
   }
  }
  const x=4.39*side
  b.box(x,1.81,0,.063,1.29,2.14,black)
  b.box(x,1.82,0,.089,.88,1.91,0x309bba,.86)
  b.box(x,1.81,0,.11,1.01,.059,black)
  b.box(x,2.41,0,.12,.16,.68,0xffb54e,2.5)
  for(const k of [-1,1]){
   b.box(x,.86,k*.77,.13,.21,.34,0xddfaff,11)
   b.box(x,.65,k*.77,.13,.076,.35,cherry,2.8)
   b.line([0,2.86,k*.32],[.63,3.31,k*.32],.031,slate)
   b.line([.63,3.31,k*.32],[.1,3.66,k*.32],.026,slate)
  }
 }
 b.box(.1,3.67,0,.17,.053,1.89,slate)
 return b.finish()
}

// Tile roofs use a pinched ridge and rising corner silhouette. Independent
// front/back slopes keep the lip thin against the mist.
function roof(b,y,width,depth,rise,accent=false){
 const eave=width*.5,over=depth*.5,segments=18,rows=5
 const x=(u,v)=>u*eave*(1-.41*v)
 const h=(u,v)=>y+rise*(.45*v+.55*v*v+.25*u**4*(1-v)**2)
 for(const side of [-1,1]){
  const p=(u,v)=>[x(u,v),h(u,v),over*(1-v)*side]
  const tile=new T.PlaneGeometry(1,1,segments,rows)
  const pos=tile.attributes.position
  for(let j=0;j<=rows;j++)for(let i=0;i<=segments;i++)
   pos.setXYZ(j*(segments+1)+i,...p(2*i/segments-1,j/rows))
  tile.computeVertexNormals()
  b.add(tile,0,0,0,1,1,1,slate);tile.dispose()
  for(let i=0;i<=segments;i++){
   const u=i*2/segments-1
   if(i<segments){
    const v=(i+1)*2/segments-1
    b.line(p(u,0),p(v,0),.091,iron)
    const a=p(u,0),c=p(v,0);a[1]-=.11;c[1]-=.11
    b.line(a,c,.047,accent?gold:wood,accent?.67:0)
   }
   for(let j=0;j<rows;j++)b.line(p(u,j/rows),p(u,(j+1)/rows),.036,abs(u)===1&&accent?gold:iron)
  }
 }
 // Hip faces, ridge and gilt end caps.
 for(const side of [-1,1]){
  const g=new T.BufferGeometry(),a=[]
  for(let j=0;j<rows;j++){
   const tri=(v,k)=>[x(side,v),h(side,v),k*over*(1-v)]
   const v=j/rows,w=(j+1)/rows
   a.push(...tri(v,-1),...tri(v,1),...tri(w,-1),...tri(w,-1),...tri(v,1),...tri(w,1))
  }
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals()
  b.add(g,0,0,0,1,1,1,slate);g.dispose()
  b.line([side*eave,y+.25*rise,-over],[side*eave,y+.25*rise,over],.071,iron)
  b.post(side*eave*.59,y+rise+.13,0,.118,.42,accent?gold:iron,accent?.43:0)
 }
 b.box(0,y+rise,0,eave*1.23,.197,.29,iron)
}
function paper(b,x,y,z,k,c=flame){
 b.add(orb,x,y,z,.21*k,.315*k,.21*k,c,3.8)
 for(let i=-3;i<=3;i++){
  const radius=k*.215*Math.sqrt(1-(i*.26)**2)
  b.post(x,y+i*.082*k,z,radius,.012*k,red,.41)
 }
 for(const side of [-1,1])b.post(x,y+.3*k*side,z,.12*k,.071*k,black)
 b.post(x,y-.407*k,z,.022*k,.154*k,gold,.32)
}
function house(ruined){
 const b=new Batch()
 b.box(0,1.54,0,5.64,3.2,3.82,0x6a5144)
 b.box(0,.21,0,6.12,.28,5.06,wood)
 for(let i=-2;i<=2;i++){
  const x=i*1.38
  b.box(x,1.88,1.95,1.32,1.96,.076,black)
  if(i!==0){
   if(!ruined||i===-1)b.box(x,1.91,2,1.2,1.81,.045,0xffa950,ruined?.48:.27)
   for(let j=-2;j<=2;j++)b.box(x+j*.23,1.91,2.05,.035,1.92,.06,black)
   for(let j=-2;j<=2;j++)b.box(x,1.91+j*.35,2.09,1.33,.041,.045,wood)
   if((i>0)===ruined){
    b.line([x-.63,1.13,2.14],[x+.61,2.22,2.14],.145,wood,0,true)
    b.line([x+.66,1.68,2.16],[x-.57,2.62,2.16],.13,wood,0,true)
   }
  }
  for(const z of [-1.96,2.36])b.box(x,-.32,z,.17,7.26,.17,wood)
 }
 b.box(0,3.06,2.31,5.97,.19,.24,wood)
 b.box(0,2.91,2.48,1.52,.57,.09,iron)
 for(let j=-1;j<=1;j++){
  const x=j*.37
  b.post(x,2.61,2.59,.013,.69,wood)
  b.box(x,2.26+.07*j,2.55,.329,.72,.028,0x993b25)
  b.add(orb,x,2.37+.07*j,2.57,.089,.1,.018,0xeece91,.42)
 }
 if(!ruined)paper(b,1.09,2.45,2.48,1.1,cherry)
 roof(b,3.11,7.31,5.79,1.81)
 return b.finish()
}

function vending(){
 const b=new Batch()
 b.box(0,-.07,0,2.79,.28,1.71,slate)
 for(const x of [-.98,.98])b.post(x,-1,0,.11,2.3,iron)
 b.box(0,1.14,0,1.53,2.22,.79,0xcd1523,.22)
 b.box(0,1.58,.405,1.386,1.08,.065,0x691328)
 b.box(0,1.58,.45,1.32,1.02,.07,0xbceeff,.85)
 b.box(0,2.19,.404,1.35,.049,.051,0xffb479,3)
 const paint=[0x18bfb7,0xdef3f7,0xec2418,0x3443b8,0xff940d]
 for(let i=0;i<3;i++){
  const y=1.31+i*.323
  b.box(0,y-.139,.5,1.35,.067,.082,black)
  for(let j=0;j<9;j++){
   const x=(j-4)*.144,col=paint[(j+i*3)%5]
   b.post(x,y,.521,.054,.17,col,.33)
   b.post(x,y,.521,.055,.058,0xfcf5cd,.93)
   b.post(x,y+.091,.521,.031,.047,col,.83)
   b.box(x,y-.139,.551,.094,.024,.012,i?ice:cherry,2.75)
  }
 }
 b.box(.376,.858,.424,.52,.27,.068,iron)
 b.box(.27,.89,.46,.22,.109,.033,ice,1.97)
 b.box(.56,.82,.467,.032,.11,.038,gold)
 b.box(0,.426,.41,1.14,.278,.074,black)
 b.box(0,.51,.453,1.06,.055,.048,slate)
 for(let i=-1;i<=1;i++)b.add(orb,-.395+i*.15,.89,.408,.066,.066,.039,0xffefe0,1.09)
 return b.finish()
}

function temple(){
 const b=new Batch()
 // A sanmon spans the road. Everything below the prayer bell is kept
 // outside the playable corridor. The stone footings continue into the ravine.
 for(const x of [-5.1,-3.14,3.14,5.1])for(const z of [-1.47,1.47]){
  b.post(x,-1.49,z,.61,4.12,slate)
  b.post(x,2.78,z,.31,4.71,red,.19)
  for(const y of [.63,.92,3.85,4.46]){
   b.post(x,y,z,.355,.193,black)
   b.post(x,y+.09,z,.36,.048,gold,.44)
  }
  for(let i=0;i<3;i++)b.box(x,4.28+i*.21,z,.78+.41*i,.17,.65+.26*i,red,.18)
 }
 for(const z of [-1.48,1.48]){
  b.box(0,4.37,z,11.1,.48,.46,red,.21)
  b.box(0,4.73,z,12.72,.25,.51,black)
  b.box(0,4.84,z,12.8,.07,.58,gold,.42)
  for(const x of [-4.1,-2.4,2.4,4.1]){
   b.post(x,3.93,z,.03,.9,iron)
   paper(b,x,3.43,z,1.52,x*x>8?flame:cherry)
  }
 }
 b.box(0,5.06,0,11.96,.41,4.35,iron)
 b.box(0,6.81,0,8.92,3.59,3.51,wood)
 roof(b,5.21,14.51,6.93,1.86,true)
 for(const k of [-1,1]){
  for(let i=-3;i<=3;i++){
   const x=1.22*i
   b.box(x,7.32,k*1.78,1.06,1.73,.072,0xffb854,1.65)
   b.box(x-.57,7.24,k*1.89,.132,2.42,.237,red,.18)
   for(let j=-2;j<=2;j++)b.box(x+j*.2,7.31,k*1.86,.051,1.82,.063,black)
   for(let y=6.49;y<=8.12;y+=.4)b.box(x,y,k*1.95,1.12,.055,.055,black)
  }
  b.box(0,6.29,2*k,9.62,.24,.27,red,.22)
  b.box(0,8.35,2*k,10.38,.31,.35,red,.29)
  for(let j=-16;j<=16;j++)b.box(j*.29,6.46,k*2.25,.064,.68,.081,red,.25)
  b.box(0,6.8,k*2.25,9.72,.101,.138,gold,.47)
  b.box(0,7.4,k*2.11,1.68,2.19,.08,gold,.67)
  b.box(0,7.4,k*2.19,1.53,2.07,.13,black)
  for(let j=0;j<8;j++){
   const a=j*PI/4
   b.add(orb,.42*cos(a),7.41+.42*sin(a),k*2.28,.244,.125,.037,gold,2.93,new T.Quaternion().setFromAxisAngle(vec(0,0,1),a))
  }
  b.add(orb,0,7.41,k*2.3,.118,.118,.056,gold,2.37)
 }
 roof(b,8.58,12.14,6.83,2.31,true)
 b.post(0,11.81,0,.088,2.11,gold,.77)
 for(let i=0;i<6;i++)b.post(0,11.21+.22*i,0,.55-.062*i,.12,gold,.71)
 b.add(orb,0,12.93,0,.11,.221,.11,gold,1.73)
 const rope=x=>[x,3.68+.29*(x/3)**2,1.66]
 for(let i=-12;i<12;i++){
  const [x,y,z]=rope(i*.25)
  b.line([x,y,z],rope(x+.25),.048,gold,.38)
  if(!(i%2))for(let k=0;k<3;k++){
   const dx=k%2?.059:-.059
   b.line([x+dx,y-k*.11,z],[x-dx,y-k*.11-.11,z],.056,0xf9e1be,.32,true)
  }
 }
 b.add(cap,0,3.95,0,.42,.84,.42,0xc78227,.34)
 b.post(0,3.58,0,.48,.093,gold,.61)
 b.post(0,3.45,0,.07,.24,iron)
 return b.finish()
}

function tunnel(){
 const b=new Batch()
 // Authored in one-metre slices. The same bending pass as the terrain
 // deforms these vertices, so the ceiling and curbs follow every switchback.
 for(let j=0;j<24;j++){
  const z=-j-.5
  b.box(0,5.31,z,3.46,.21,1.02,iron)
  for(const k of [-1,1]){
   b.box(2.68*k,1.81,z,.191,4.06,1.02,0xa4a299)
   const tilt=new T.Quaternion().setFromAxisAngle(vec(0,0,1),k*.598)
   b.box(k*2.16,4.43,z,.186,1.91,1.02,0x888890,0,tilt)
   b.box(2.42*k,.183,z,.35,.4,1.02,slate)
   b.box(2.45*k,.39,z,.28,.043,1.02,j%2?gold:black,.28)
   b.box(2.56*k,1.11,z,.061,.21,1.02,0xa93d18,.062)
   for(const y of [2.97,3.11])b.box(2.54*k,y,z,.129,.076,1.02,iron)
   if(j%4===2){
    b.box(2.47*k,2.34,z+.5,.26,.58,.49,black)
    b.box(2.306*k,2.34,z+.5,.1,.32,.28,0xff240c,-10)
   }
   if(!(j%2)){
    b.box(2.48*k,1.92,z+.5,.18,3.32,.119,slate)
    b.box(2.12*k,4.36,z+.5,.196,1.98,.119,slate,0,tilt)
    b.box(1.58*k,4.9,z+.5,.239,.29,.616,black)
    b.box(1.58*k,4.87,z+.5,.266,.127,.595,j%6===0?ice:cherry,j%6===0?3.11:-5)
    b.box(2.32*k,.42,z+.5,.15,.076,.149,flame,3.36)
   }
  }
 }
 // The pole is hidden with its terrain strip but its sodium light still
 // illuminates the bend. Hang a caged fixture at the original light source.
 b.post(1.56,4.43,-14,.048,.76,iron)
 b.add(cap,1.56,4.09,-14,.26,.19,.26,black)
 b.add(orb,1.56,3.93,-14,.2,.124,.2,0xffac56,12)
 b.post(1.56,3.82,-14,.17,.024,iron)
 for(let i=0;i<6;i++){
  const x=1.56+.194*cos(i*PI/3),z=-14+.194*sin(i*PI/3)
  b.post(x,3.92,z,.012,.22,iron)
 }
 for(const z of [0,-24]){
  const side=z===0?1:-1
  for(const k of [-1,1]){
   b.box(k*3.811,2.68,z,2.48,5.47,.82,0x777573)
   b.box(k*3.09,1.49,z+.48*side,.58,3.09,.21,black)
   for(let j=0;j<6;j++)b.box(k*3.09,.25+j*.47,z+.59*side,.65,.218,.04,gold,.75,new T.Quaternion().setFromAxisAngle(vec(0,0,1),k*.46))
   b.box(k*3.14,3.91,z+.47*side,.873,.73,.18,iron)
   b.add(orb,k*3.14,3.91,z+.61*side,.26,.26,.17,cherry,-9.41)
   b.box(k*2.13,4.37,z,.37,1.99,1,0x777573,0,new T.Quaternion().setFromAxisAngle(vec(0,0,1),k*.598))
   const fill=new T.BufferGeometry()
   fill.setAttribute('position',new T.Float32BufferAttribute([k*1.59,5.15,0,k*2.62,5.15,0,k*2.62,3.67,0],3))
   fill.computeVertexNormals()
   b.add(fill,0,0,z+.401*side,1,1,1,0x777573)
   fill.dispose()
  }
  b.box(0,5.82,z,10.37,1.43,.97,0x797872)
  b.box(0,6.57,z,10.81,.26,1.23,slate)
  b.box(0,5.81,z+.55*side,3.72,.85,.19,black)
  // A luminous mountain symbol and twin downward arrows above the opening.
  for(const k of [-1,1]){
   b.line([0,6.12,z+.67*side],[.53*k,5.54,z+.67*side],.049,gold,1.8)
   for(const d of [-1,1])b.line([1.25*k,5.64,z+.67*side],[1.25*k+.25*d,5.91,z+.67*side],.051,ice,3.4)
  }
 }
 return b.finish()
}

function lantern(){
 const b=new Batch()
 b.add(cap,0,0,0,.198,.51,.198,flame,3.4)
 b.add(cap,0,-.197,0,.201,.102,.201,0xffdf63,5)
 b.post(0,.259,0,.178,.018,red,.93)
 b.post(0,-.254,0,.205,.018,red,.43)
 b.post(0,-.301,0,.064,.039,gold,5)
 for(const dx of [-1,1])for(const dz of [-1,1])
  b.line([dx*.146,-.25,dz*.146],[dx*.126,.25,dz*.126],.008,wood)
 return b.finish()
}

function stone(){
 const b=new Batch()
 const facet=rock.clone(),p=facet.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.78+.225*hash(x+5*y+13*z)
  p.setXYZ(i,x*k,y*k,z*k)
 }
 facet.computeVertexNormals()
 b.add(facet,0,0,0,1,.83,.72,0x625646)
 b.add(facet,0,.31,0,.86,.62,.68,0xb1a396)
 facet.dispose()
 return b.finish()
}

// Attach distant features to their own 72 m terrain slots. 1302 is six
// metres longer than nine full terrain cycles, so the next lap can use a
// different switchback without ever drifting onto a junction or a boss.
const snap=(s,slot)=>Math.round((s-slot)/72)*72+slot
const courseLength=217*6
function place(object,s,u=0,h=0,turn=0){
 object.position.copy(point(s,u,h))
 object.rotation.y=-heading(s)+turn
}
export function landmarks({scene,world,camera,G},sound=()=>{}){
 const root=new T.Group()
 root.name='Landmarks'
 scene.add(root)
 const makeMaterial=(spectral=0,subway=0)=>world.material(scenicVS,scenicFS,{nightmare:0,spectral,subway})
 const base=makeMaterial(),ghost=makeMaterial(1),concrete=makeMaterial(0,1)
 function model(name,geometry,mat=base,count=0){
  const obj=count?new T.InstancedMesh(geometry,mat,count):new T.Mesh(geometry,mat)
  if(count){
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  obj.name=name;obj.visible=false;root.add(obj)
  return obj
 }
 const train=model('Night express',carriage(),ghost,6)
 const old=house(true)
 const houses=[model('Shuttered inn',old),model('Lantern house',house(false)),model('Shuttered inn',old)]
 const drinks=model('Vending machine',vending())
 const lights=model('Matsuri',lantern(),base,86)
 const debris=model('Rockfall',stone(),base,46)
 const gate=model('Mountain temple',temple())
 const bore=model('Mountain tunnel',tunnel(),concrete)
 const bend=stream([[bore]])
 const instance=new T.Object3D()
 const started=new Map()
 let lastS=0,lastT=0,cut=null
 function insert(mesh,i,x,y,z,size,rx,ry,rz){
  instance.position.set(x,y,z)
  instance.rotation.set(rx,ry,rz)
  instance.scale.setScalar(size)
  instance.updateMatrix()
  mesh.setMatrixAt(i,instance.matrix)
 }
 function runTrain(at,t,lap){
  const age=t-started.get('train')
  if(!(age>=0&&age<7.4))return
  const direction=lap%2?1:-1
  train.visible=true
  place(train,at,0,3.61,.23*direction)
  for(let i=0;i<6;i++){
   const x=direction*(age*12.5-17-i*8.9)
   insert(train,i,x,.09*sin(age*3+i*.31),0,1,0,0,0)
  }
  train.instanceMatrix.needsUpdate=true;train.computeBoundingSphere()
 }
 function village(at,lap){
  for(let i=0;i<3;i++){
   const a=at-5+i*7.46
   const u=6.27+max(shoulder(a-3.2),shoulder(a),shoulder(a+3.2))
   const house=houses[(i+lap)%3]
   house.visible=true;place(house,a,u,.14+i*.16,-1.27)
  }
  drinks.visible=true
  place(drinks,at+8,3.72,.24,-.61)
 }
 function festival(at,t,lap){
  lights.visible=true
  lights.count=G.quality.value<.1?52:86
  for(let j=0;j<lights.count;j++){
   const seed=j+lap*521
   const a=at+(hash(seed+17)-.5)*29
   const p=(hash(seed)+t*(.049+.041*hash(seed+14)))%1
   const phase=sin(seed+t*.89)
   const u=(j%2?1:-1)*(3.37-2.89*sin(PI*p*.72)+phase*.78)
   const pos=point(a,u,3.21+p*7.79+.23*phase)
   const size=(.64+.72*hash(seed+47))*clamp(min(p,1-p)*11)
   insert(lights,j,...pos,max(.001,size),phase*.11,j+t*.12,phase*.14)
  }
  lights.instanceMatrix.needsUpdate=true;lights.computeBoundingSphere()
 }
 function quake(at,t,motion,lap){
  const age=t-started.get('rockfall')
  if(!(age>=0&&age<4.5))return
  let count=0
  for(let j=0;j<46;j++){
   const seed=j+lap*93
   const delay=hash(seed)*2.38
   const q=age-delay
   if(q<0||q>1.85)continue
   const a=at-6+delay*6+4*(hash(seed+4)-.5)+q*.83
   const size=(.074+.31*hash(seed+71)**2)*clamp((1.85-q)*3)
   const x=-2.118-size-.58*(1-clamp(q/.87))**2
   const h=max(0,4.78-6.9*q*q)+size+.58*abs(sin(max(0,q-.833)*8))*clamp(1.79-q)**2
   const pos=point(a,x,h)
   insert(debris,count++,...pos,max(.002,size),q*8,j,q*3.56)
  }
  debris.count=count;debris.visible=count>0;debris.instanceMatrix.needsUpdate=true
  if(count)debris.computeBoundingSphere()
  if(motion&&age<2.62){
   const amount=.021*clamp(age*6)*clamp(2.62-age)
   camera.position.y+=amount*sin(age*48)*cos(age*3)
   camera.position.x+=amount*sin(age*31)*.71
   camera.updateMatrixWorld()
  }
 }
 function hideTerrain(index){
  if(index===cut)return
  function toggle(i,visible){
   for(const m of world.pieces[i])
    if(m!==world.roads[i]&&m!==world.litter[i])m.visible=visible
  }
  if(cut!==null)toggle(cut,true)
  if(index!==null)toggle(index,false)
  cut=index
 }
 function update(player,t,stats={},home=false,motion=true){
  const s=player.s
  root.visible=!home&&!stats.boss
  world.sheltered=false
  for(const obj of root.children)obj.visible=false
  if(home||t<lastT||abs(lastS-s)>115)started.clear()
  lastT=t;lastS=s
  if(!root.visible){hideTerrain(null);return}
  const lap=max(0,floor((s-1)/courseLength))
  const start=lap*courseLength
  const night=stats.nightmare&&!stats.dawn?1:0
  for(const mat of [base,ghost,concrete])mat.uniforms.nightmare.value=night
  // Fire a sound once on approach. Re-arm only after leaving the area,
  // including in reverse, so stopping never loops a transition.
  function arrive(name,at,lead,leave=26){
   const remaining=at-s
   if(remaining>lead+22||remaining< -leave-15)started.delete(name)
   if(remaining<=lead&&remaining>=-leave&&!started.has(name)){
    started.set(name,t);sound(name)
   }
  }
  const rail=snap(start+78,68),town=snap(start+297,54)
  const fest=start+601,cliff=start+682
  const pass=snap(start+915,24),sanmon=snap(start+1227,3)
  arrive('train',rail,23,3)
  if(abs(rail-s)<39)runTrain(rail,t,lap)
  if(abs(s-town)<48)village(town,lap)
  arrive('matsuri',fest,26)
  if(abs(fest-s)<59)festival(fest,t,lap)
  arrive('rockfall',cliff,18,3)
  if(abs(cliff-s)<29)quake(cliff,t,motion,lap)
  arrive('tunnel',pass,5)
  // Replace the matching streamed strip but keep its road and wet litter.
  // Never hide the same strip when it wraps to a different world location.
  const slot=pass/24,first=floor(s/24)-2
  bore.visible=slot>=first&&slot<first+6&&s>=pass-54
  hideTerrain(bore.visible?slot%6:null)
  if(bore.visible){
   bend(pass+48)
   world.sheltered=s>=pass&&s<=pass+24
  }
  arrive('temple',sanmon,24)
  if(abs(sanmon-s)<57){
   place(gate,sanmon);gate.visible=true
  }
 }
 root.visible=false
 return {update,reset(){started.clear();hideTerrain(null);world.sheltered=root.visible=false}}
}
