import * as T from 'three'
import {common} from './shaders.js'
const rainV=common+`
attribute vec4 seed;
varying vec2 U;
varying vec3 rgb;
uniform vec3 viewEye,drive;
uniform float pixel,streak;
void main(){
 U=uv*2.-1.;
 // A periodic volume of drops. Only the distant sides wrap around the camera.
 float speed=mix(5.0,9.2,seed.w);
 vec3 vel=vec3(.74+.32*sin(time*1.68+seed.z*13.)+.58*sin(.77*time),-speed,.24-.31*seed.w);
 float fall=time*speed+seed.y*13.;
 vec3 c;
 c.y=13.-mod(fall,13.);
 vec2 drift=vec2(.74*time-.75*cos(.77*time)-.19*cos(time*1.68+seed.z*13.),vel.z*time);
 vec2 box=vec2(34.,36.);
 c.xz=viewEye.xz+mod(vec2(seed.x,seed.z)*box+drift-viewEye.xz,box)-.5*box;
 vec3 r=c-viewEye;
 float d=length(r);
 float size=mix(.00052,.00165,seed.w);
 float blur=.0016/(.22+d*d*.31);
 float footprint=max(d*pixel*.75,size)+blur;
 vec3 streakDir=(vel-drive)*streak;
 vec3 width=normalize(cross(streakDir,r));
 vec3 p=c+streakDir*U.y*.5+width*U.x*footprint*1.64;
 float fade=(1.-shelter(c))*smoothstep(.43,1.88,d)*(1.-smoothstep(13.,16.9,d))*smoothstep(.0,.14,c.y);
 vec3 color=zenith*(.24+.57*seed.w)*storm;
 for(int i=0;i<2;i++){
  vec3 f=c-(i==0?lampA:lampB);
  float back=sat(dot(normalize(-f),normalize(r)));
  color+=sodium*lampMask(f)*(1.+3.5*sq(back))*7.2/(.27+dot(f,f));
 }
 color+=lanternSpill(c)*.56+halogen*heads(c)*3.21+flare(c)*.58;
 rgb=(quality<.1?1.58:quality<.5?1.23:1.)*(1.-.965*climate.x)*fade*color*(size/footprint)*(.105+.63*sq(seed.w))*pow(.016/streak,.94);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const rainF=`
varying vec2 U;
varying vec3 rgb;
void main(){
 float alpha=exp(-5.7*U.x*U.x)*(.62+.38*cos(3.1416*U.y))*(1.-smoothstep(.86,1.,abs(U.y)));
 gl_FragColor=vec4(rgb*alpha,1.);
}`
const sprayV=common+`
attribute vec4 seed;
varying vec2 U;
varying vec3 rgb;
uniform vec3 viewEye;
uniform float pixel;
void main(){
 U=uv*2.-1.;
 vec3 c=position;
 float t=time*mix(1.24,2.71,seed.y)+seed.x,ph=fract(t);
 float age=ph*.2;
 c.y=.002+max(0.,age*(seed.z*1.42-4.9*age));
 c.xz+=hash3(seed.xy+floor(t)).xz*.24+vec2(cos(seed.w*6.),sin(seed.w*6.))*age*.33;
 vec3 r=c-viewEye;float d=length(r);
 float size=.002+.0017*seed.w;
 float w=max(size,d*pixel*.65);
 vec3 dx=normalize(cross(r,vec3(0.,1.,0.)));
 vec3 p=c+dx*w*U.x+vec3(0.,U.y*(w+.011*abs(.9*seed.z-9.8*age)),0.);
 vec3 col=zenith*.75*storm+halogen*heads(c)*8.;
 for(int i=0;i<2;i++){
  vec3 f=(i==0?lampA:lampB)-c;
  col+=sodium*24./dot(f,f);
 }
 rgb=(1.-shelter(c))*(1.-.965*climate.x)*col*size/w*(1.-smoothstep(.001,.66,ph))*(1.-smoothstep(6.,14.,d))*.52;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export function rain(world,point,offline){
 let seed=386538
 let random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function drops(count,vert,ground){
  let g=new T.InstancedBufferGeometry()
  g.setIndex([0,1,2,2,1,3])
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2))
  g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(12),3))
  let S=new Float32Array(count*4),P=new Float32Array(count*3)
  for(let i=0;i<S.length;i++)S[i]=random()
  g.instanceCount=count
  if(ground){
   for(let i=0;i<count;i++)point(random()*65-6,random()*4.3-2.26).toArray(P,i*3)
   g.setAttribute('position',new T.InstancedBufferAttribute(P,3))
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(S,4))
  let mat=world.material(vert,rainF)
  mat.transparent=true;mat.depthWrite=false;mat.blending=T.AdditiveBlending;mat.forceSinglePass=true
  let m=world.add(g,mat,30);m.frustumCulled=false;return m
 }
 const petals=drops(4100,petalV,false)
 petals.material.fragmentShader=petalF
 petals.material.blending=T.NormalBlending
 const meshes=[petals,drops(offline?294000:106000,rainV,false),drops(offline?37500:10400,sprayV,true)]
 const spots=meshes[2].geometry.attributes.position
 const data=meshes[2].geometry.attributes.seed.array
 let old=NaN
 meshes.follow=(s,snow,density=1)=>{
  petals.geometry.instanceCount=Math.floor((790+3310*snow)*Math.sqrt(density))
  meshes[1].geometry.instanceCount=Math.floor(meshes[1].geometry.attributes.seed.count*density)
  meshes[2].geometry.instanceCount=Math.floor(spots.count*density)
  const m=Math.floor(s/6)*6
  if(m===old)return
  old=m
  for(let i=0;i<spots.count;i++)point(m-15+36*data[i*4],data[i*4+1]*4.54-2.27).toArray(spots.array,i*3)
  spots.needsUpdate=true
 }
 return meshes
}

export const volumeFS=common+`
varying vec2 U;
uniform sampler2D depth;
uniform mat4 inv;
uniform vec3 viewEye;
uniform float jitter;
vec3 unproject(vec2 uv,float z){
 vec4 w=inv*vec4(uv*2.-1.,2.*z-1.,1.);
 return w.xyz/w.w;
}
float fog(vec3 p){
 vec2 a=p.xz*.48+vec2(-.3*time+p.y*.07,p.y*.32);
 return .26+1.1*sq(n2(a)+.36*n2(a*2.32+5.4));
}
void main(){
 vec3 end=unproject(U,texture2D(depth,U).r);
 vec3 v=end-viewEye;
 float l=length(v);
 vec3 rd=v/l;
 const int samples=VOLUMETRIC_STEPS;
 float dt=min(l,33.)/float(samples);
 float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+jitter);
 vec3 color=vec3(0.);
 float scatter=0.;
 for(int i=0;i<samples;i++){
  float t=(float(i)+j)*dt;
  vec3 p=viewEye+t*rd;
  float strength=fog(p)*exp(-t*.034);
  vec3 a=p-lampA,b=p-lampB;
  float f=lampMask(a)/(.105+dot(a,a))+lampMask(b)/(.105+dot(b,b));
  color+=strength*(sodium*f*.045/(1.+.29*min(dot(a,a),dot(b,b)))+halogen*(heads(p)*.008));
  if(quality>.2)color+=lanternSpill(p)*strength*.0055;
  scatter+=strength*(.00021+.0018*exp(-sq(p.y-.42)*2.28)*smoothstep(3.,14.,t)*fog(p*.713));
 }
 gl_FragColor=vec4((color+scatter*zenith*storm)*dt,l);
}`

export const downFS=`
varying vec2 U;
uniform vec2 stepUV;
uniform sampler2D src;
uniform float first;
vec3 tap(vec2 p){
 vec3 c=texture2D(src,U+stepUV*p).rgb;
 return mix(c,max(vec3(0.),c-.073),first);
}
void main(){
 vec3 c=tap(vec2(0.))*.2;
 c+=.2*(tap(vec2(-1,-1))+tap(vec2(-1,1))+tap(vec2(1,-1))+tap(vec2(1,1)));
 gl_FragColor=vec4(c,1.);
}
`
export const finish=common+`
varying vec2 U;
uniform sampler2D frame,depth,vol,bloom1,bloom2,bloom3,bloom4;
uniform vec4 sakura,cuts[5];
uniform float epilogue;
uniform float filmGrain;
uniform vec2 px;
uniform mat4 inv;
uniform vec3 viewEye;
uniform vec3 lightScreen0,lightScreen1;
vec3 unproject(vec2 uv,float z){
 vec4 w=inv*vec4(uv*2.-1.,2.*z-1.,1.);
 return w.xyz/w.w;
}
float shade(vec3 center){
 vec3 n=normalize(cross(dFdx(center),dFdy(center)));
 float d=length(center-viewEye);
 if(d>22.||d<.39||quality<.1)return 1.;
 float occ=0.;
 vec2 dir=vec2(.81,.58);
 float x=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 dir=vec2(cos(x*6.28),sin(x*6.28));
 for(int i=0;i<7;i++){
  vec2 u=U+dir*(1.5*px+.021*vec2(px.x/px.y,1.)*float(i)/max(1.,d));
  vec3 v=unproject(u,texture2D(depth,u).r)-center;
  occ+=max(0.,dot(n,v)/max(.0001,length(v))-.09)/(1.+dot(v,v)*15.);
  dir=mat2(-.737,.675,-.675,-.737)*dir;
 }
 return exp(-.26*occ);
}
vec3 glow(vec3 light){
 if(light.z<=.01)return vec3(0.);
 vec2 q=(U-light.xy)*vec2(px.y/px.x,1.);
 float r=length(q)*max(1.,light.z);
 float z=texture2D(depth,light.xy).r;
 float depthMeters=(.055*184.)/(184.-z*(184.-.055));
 float clipped=max(abs(light.x-.5),abs(light.y-.5));
 float vis=mix(smoothstep(light.z-.68,light.z-.29,depthMeters),1.,smoothstep(.485,.515,clipped));
 vis*=1.-smoothstep(.53,.65,clipped);
 float a=exp(-r*2.94)*.39+.045*exp(-r*.99)+.048*exp(-abs(q.y)*330.-abs(q.x)*10.);
 return vec3(1.,.262,.013)*a*vis*smoothstep(.01,2.,light.z);
}
vec3 blur(sampler2D m,vec2 dx){
 return (texture2D(m,U).rgb*4.+texture2D(m,U+dx).rgb+texture2D(m,U-dx).rgb+texture2D(m,U+vec2(-dx.x,dx.y)).rgb+texture2D(m,U+vec2(dx.x,-dx.y)).rgb)*.125;
}
// Signed time around the break. Each luminous edge races from one side of
// the frame to the other before all fruit split on the same frame.
vec3 blossom(vec3 col,vec2 ratio,float t,float r){
 float wind=smoothstep(-.42,-.22,t)*(1.-smoothstep(-.025,.105,t));
 float impact=exp(-abs(t-.022)*16.);
 vec3 dusk=vec3(.18,.23,.40)*dot(col,vec3(.28,.61,.11));
 col=mix(col,dusk,wind*(.53+.21*smoothstep(.12,.65,r)));
 col+=mix(vec3(.26,.012,.105),vec3(.25,.108,.01),sakura.w)*wind*smoothstep(.2,.85,r);
 float f=0.,mist=0.;
 for(int i=0;i<5;i++){
  vec4 cut=cuts[i];
  vec2 q=(U-cut.xy)*ratio;
  float u=dot(q,cut.zw),v=dot(q,vec2(-cut.w,cut.z));
  float age=t+.372-float(i)*.068;
  float tip=mix(-1.5,1.5,smoothstep(0.,.165,age));
  float lead=mod(float(i),2.)<.5?u:-u;
  float path=abs(v-.026*u*u);
  float amount=smoothstep(0.,.04,age)*(1.-smoothstep(.01,.20,t));
  float reach=(1.-smoothstep(tip-.18,tip,lead))*amount*exp(-u*u*.92);
  float spark=exp(-abs(tip-lead)*19.-path*83.)*amount;
  float edge=1.-smoothstep(.0007,.0017+px.y,path);
  f+=reach*(edge+.38*exp(-path*382.))*(.32+.62*exp(-age*4.5))+spark;
  mist+=reach*(.5*exp(-path*66.)+.11*exp(-path*16.))+.83*spark;
 }
 float wave=exp(-abs(r-.024-max(0.,t)*2.8)*24.)*smoothstep(-.04,.04,t)*(1.-smoothstep(.12,.37,t));
 col+=mix(vec3(1.,.10,.46),vec3(1.,.56,.02),sakura.w)*mist+vec3(1.,.83,.81)*f;
 col+=mix(vec3(1.,.31,.57),vec3(1.,.71,.12),sakura.w)*(.43*wave*sakura.y+.17*impact*sakura.z);
 return col;
}
void main(){
 vec3 center=unproject(U,texture2D(depth,U).r);
 float ao=shade(center);
 float v=length((U-.5)*vec2(1.36,1.12));
 vec2 d=(U-.5)*.00145*v*v;
 vec2 ratio=vec2(px.y/px.x,1.);
 float st=sakura.x;
 float r=length((U-.5)*ratio);
 if(st>-.43&&st<.32)d+=(U-.5)*.018*exp(-abs(st)*14.)*sakura.y;
 vec3 col=vec3(texture2D(frame,U+d).r,texture2D(frame,U).g,texture2D(frame,U-d).b);
 vec3 air=blur(vol,px*1.12);
 col=col*ao+air;
 col+=glow(lightScreen0)*lampGain.x+glow(lightScreen1)*lampGain.y;
 vec3 bloom=texture2D(bloom1,U).rgb*.078+blur(bloom2,px*4.)*.113+blur(bloom3,px*9.)*.141+blur(bloom4,px*22.)*.187;
 col+=bloom*vec3(.61,.45,.29);
 col*=1.36-.55*v*v;
 col=max(col-vec3(.0028,.0019,.0008),vec3(.0));
 col=col*(1.+.133*col)/(.91+col);
 col=pow(max(vec3(.00001),col),vec3(.483,.474,.455));
 col=mix(col,col*vec3(.88,1.,1.12)+vec3(.036,.062,.078),climate.x*.84);
 col=mix(col,col*vec3(1.17,.72,.81)+vec3(.32,.018,.044)*smoothstep(.17,1.1,r),climate.y);
 // Let the far bank catch the sunrise and leave the foreground legible.
 if(epilogue!=0.){
  float valley=smoothstep(3.,34.,length(center-viewEye));
  if(epilogue>0.){
   float haze=exp(-2.8*abs(normalize(center-viewEye).y-.12));
   col=col*vec3(1.09,1.035,.91)+vec3(.096,.043,.022);
   col=mix(col,vec3(1.,.69,.44),valley*(.35+.43*haze));
  }else{
   col=col*vec3(1.055,.89,1.025)+vec3(.081,.008,.072)*(.15+valley+.62*r);
  }
 }
 if(st>-.43&&st<.37)col=blossom(col,ratio,st,r);
 col+=vec3(.001,.003,.007);
 if(filmGrain>0.){
  float grain=hash3(gl_FragCoord.xy+mod(time,16.)*51.).x-.5;
  col+=grain*.013*filmGrain;
 }
 #ifdef ACCUMULATE
 gl_FragColor=vec4(col*col/ACCUMULATE,1.);
 #else
 gl_FragColor=vec4(col,1.);
 #endif
}`


// A thin layer of windblown leaves goes from copper to cherry blossom
// across the different groves. Their drift stays in world space while running.
const petalV=common+`
attribute vec4 seed;
uniform vec3 viewEye;
varying vec4 color;
varying vec2 U;
void main(){
 U=uv*2.-1.;
 float t=time*(.5+.73*seed.w)+seed.z*43.;
 vec3 p=vec3(0.);
 p.xz=viewEye.xz+mod(seed.xy*24.-viewEye.xz+vec2(.97*t+sin(t),.62*cos(t*.96)),24.)-12.;
 p.y=mod(10.*seed.z-.89*t+.19*cos(t*2.),10.);
 float a=t*2.7;
 float d=length(p-viewEye);
 vec3 along=normalize(vec3(sin(a),cos(a),.66*sin(a*.56)));
 vec3 across=normalize(cross(along,vec3(.6,1.,.38)));
 float sz=mix(.022,.055,seed.y)*(1.-.68*climate.x);
 p+=sz*(1.4*U.x*along+U.y*across+.47*U.x*U.x*cross(along,across));
 vec3 tint=vec3(1.5,.27,.027)*season.x+vec3(1.24,.57,.75)*season.y+vec3(1.25,1.45,1.7)*climate.x;
 vec3 c=tint*(.34+.38*sin(1.84*t)*sin(1.84*t)+9.*heads(p)+2.3/(.5+dot(lampB-p,lampB-p)));
 color=vec4(c,(1.-shelter(p))*(season.x+season.y+climate.x)*smoothstep(.67,2.,d)*(1.-smoothstep(7.,11.,d))*smoothstep(.04,.78,p.y));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const petalF=`
varying vec4 color;
varying vec2 U;
void main(){
 if(dot(U,U)+.15*U.x>.98)discard;
 gl_FragColor=color;
}`
