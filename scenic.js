import * as T from 'three'
import {common} from './shaders.js'
import {tunnelGLSL,boreSign} from './bore-surface.js'
const UP=new T.Vector3(0,1,0),vec=(...a)=>new T.Vector3(...a)
// Bake small details into indexed batches once. Keep an emission channel so
// a whole streetscape shares a single draw call, including lit windows.
const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10)
const surfaces=['plain','metal','rust','wood','concrete','stone','glass','tile','paper','foliage','paint','brass','plaster','rubber','ceramic']
export class Batch{
 uv=[];kind=[]; id=0
 surface(name){
  const id=surfaces.indexOf(name)
  if(id<0)throw Error('Invalid surface '+name)
  this.id=id
  return this
 }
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
   const dx=Math.abs(f.x),dy=Math.abs(f.y),dz=Math.abs(f.z)
   // Dominant-axis projection in the undeformed mesh.
   let u=dy>.68||dz>=dx?this.p.at(-3):this.p.at(-1)
   let vv=dy>.68?this.p.at(-1):this.p.at(-2)
   if(this.id===3&&h<Math.max(w,d))[u,vv]=[vv,u]
   this.uv.push(u,vv)
   this.kind.push(this.id);this.pigment.push(c.r,c.g,c.b,glow)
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
  geom.setAttribute('kindId',new T.Float32BufferAttribute(this.kind,1))
  geom.setAttribute('grainUV',new T.Float32BufferAttribute(this.uv,2))
  geom.setAttribute('rest',geom.attributes.position.clone())
  return geom
 }
}
const scenicVS=`
attribute vec4 pigment;attribute vec2 grainUV;attribute float kindId;attribute vec3 rest;varying float kind;varying vec2 coord;
varying vec3 P,N,L;
varying vec4 ink;
void main(){
 vec4 q=vec4(position,1.);
 mat4 local=modelMatrix;
 #ifdef USE_INSTANCING
 local*=instanceMatrix;
 q=instanceMatrix*q;
 #endif
 P=(local*vec4(position,1.)).xyz;
 N=normalize(mat3(local)*normal);
 L=rest;coord=grainUV;kind=kindId;
 ink=pigment;
 gl_Position=projectionMatrix*(modelViewMatrix*q);
}`
const scenicFS=common+`
varying vec3 P,N,L;
varying vec4 ink;
uniform sampler2D granite,graniteN,timber,timberN,boreMarks,cedarCut;varying float kind;varying vec2 coord;
uniform float nightmare,spectral,subway;
void main(){
 vec3 V=normalize(cameraPosition-P);
 vec3 n=normalize(N);
 if(dot(n,V)<0.)n=-n;
 // Map in object space. Each batch remembers the unbent coordinates, so wood
 // grain follows the joinery and water streaks ride on the passing train.
 vec2 uv=coord.xy;
 float k=floor(kind+.5);
 float grit=n2(uv*49.);
 float grain=texture2D(granite,uv*.61).r;
 float streak=n2(uv*vec2(24.,.38)+.46*grain);
 float grime=fb(uv*vec2(2.1,.94)+.24*grain);
 float line=fb(uv*vec2(12.,.23)+.28*grime);
 vec3 inked=ink.rgb*(.59+.45*grime+.23*grit+.18*streak);
 float spec=.52,rough=.24,relief=.04;
 vec3 stoneSample=texture2D(granite,uv*.43).rgb;
 vec2 bump=texture2D(graniteN,uv*.43).xy-.5;
 float weathering=smoothstep(.41,.79,.32*grime+.46*line+.22*grain);
 float damp=sat(n.y*.64+weathering*.68+.12*streak);
 float ao=.7+.24*smoothstep(.02,1.18,P.y);
 if(k==1.||k==2.||k==11.){
  bool bronze=k==11.;
  float oxide=smoothstep(k==2.?.17:.5,k==2.?.65:.8,.48*line+.23*grit+.29*grain);
  vec3 patina=bronze?vec3(.083,.162,.108):vec3(.255,.067,.023);
  inked=mix(inked*(.49+grain*.98),patina*.72,oxide*(k==2.?.83:.55));
  spec=1.14-.52*oxide; rough=.11+.22*oxide-.063*damp; relief=.075+.21*oxide;
 }else if(k==3.){
  vec2 fiber=uv*vec2(.93,.39);
  vec3 cedar=texture2D(timber,fiber).rgb;
  float tone=dot(cedar,vec3(.31,.57,.12));
  float peel=smoothstep(.48,.77,.3*line+.38*grime+.32*streak);
  inked=mix(inked*(.47+pow(tone+.07,2.)*2.19),cedar*cedar*vec3(.67,.55,.44),peel*.63);
  bump=texture2D(timberN,fiber).xy-.5;
  relief=.39;spec=.53+.64*damp;rough=.33-.225*damp;
 }else if(k==4.||k==5.||k==12.){
  float moss=smoothstep(.48,.76,.52*grime+.18*streak+.19*line+.15*grain+.12*sat(1.-abs(P.y)));
  if(k==5.){
   inked=stoneSample*stoneSample*vec3(.8,.81,.69)+.15*inked;
   inked*=mix(vec3(1.),vec3(.44,.76,.18),moss);
   relief=.89;
  }else{
   float runs=streak*line;
   inked*=.52+.65*grain+.39*grit-.38*runs;
   if(k==4.)inked*=mix(vec3(1.),vec3(.46,.53,.28),.64*moss);
   relief=k==4.?.31:.095;
  }
  spec=.28+.73*damp; rough=.44-.34*damp;
 }else if(k==6.||k==10.||k==14.){
  float beads=smoothstep(.82,.94,grit*.53+.47*n2(uv*93.));
  spec=k==6.?1.63:1.08; rough=.065+.063*streak;
  relief=.02+.91*beads;
  inked=ink.rgb*(.71+.31*grime+.18*line);
 }else if(k==7.){
  spec=1.23;rough=.082+.106*grime;relief=.17;
  inked*=.49+.8*grain;
 }else if(k==8.){
  spec=.12;rough=.48;
 }else if(k==9.){
  inked*=.4+grain;relief=.5;spec=.74;rough=.19;
 }else if(k==13.){
  spec=.19;rough=.47;
 }
 if(quality>.2||k==4.||k==5.){
  vec3 tangent=normalize(cross(n,abs(n.y)>.92?vec3(0.,0.,1.):vec3(0.,1.,0.)));
  n=normalize(n+relief*(bump.x*tangent+bump.y*cross(tangent,n)));
 }
 inked*=1.-.24*damp;
 float snow=climate.x*.78*smoothstep(.3,.9,n.y);
 inked=mix(inked,vec3(.84,.89,.98),snow);
 vec3 col=light(P,n,V,inked,rough,spec,ao)+inked*vec3(.071,.069,.08)*ao;
 vec3 fuel=mix(ink.rgb,ink.brg,nightmare*.52);
 float pulse=.22+.78*pow(.5+.5*sin(time*3.9),3.);
 float gain=ink.w<0.?-ink.w*pulse:ink.w;
 float variation=k==8.?.75+.21*grain+.12*grit+.04*sin(4.*time+L.x+2.*L.z):.86+.16*grit;
 col+=fuel*gain*variation;
 if(spectral*nightmare>.0){
  float rim=sq(1.-abs(dot(n,V)));
  col+=spectral*mix(vec3(.022,.44,.57),vec3(.34,.055,.53),nightmare)
    *(.085+2.3*rim+.95*exp(-abs(L.y-.19)*14.)+.075*sin(L.y*91.+time*8.));
 }
 if(subway>.0){
  ${tunnelGLSL}
 }
 gl_FragColor=vec4(mist(P,col),1.);
}`

export function materials(world){
 const boreMarks=boreSign()
 const {rock:granite,rockN:graniteN,bark:timber,barkN:timberN}=world.tex
 const makeMaterial=(spectral=0,subway=0)=>world.material(scenicVS,scenicFS,{nightmare:0,spectral,subway,boreMarks,granite,graniteN,timber,timberN,cedarCut:world.tex.cedar})
 const base=makeMaterial(),ghost=makeMaterial(1),concrete=makeMaterial(0,1)
 return {base,ghost,concrete}
}
