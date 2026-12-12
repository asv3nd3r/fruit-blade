// Linear-light shading. The road is a dielectric aggregate under a thin water coat.
export const common=`
uniform float time,storm,beam,quality;
uniform vec2 season, climate, lampGain;
uniform vec4 source, echo, trace, emberA, emberB;
uniform vec4 coverIn,coverOut,warmPool,shopPool;
float roofDistance(vec3 p){
 if(coverIn.w<=0.||p.y>coverIn.w)return -20.;
 vec3 r=vec3(p.xz,1.);
 return min(dot(r,coverIn.xyz),dot(r,coverOut.xyz));
}
float shelter(vec3 p){
 return smoothstep(-.055,.15,roofDistance(p));
}
vec3 lanternSpill(vec3 p){
 vec3 a=warmPool.xyz-p,b=shopPool.xyz-p;
 return vec3(1.,.405,.128)*(warmPool.w/(.96+dot(a,a)))+
 (shopPool.w<0.?vec3(1.,.405,.128):vec3(.72,.75,.86))*(abs(shopPool.w)/(.62+dot(b,b)));
}
vec3 cold=vec3(.062,.72,1.);
vec3 flare(vec3 p){
 vec3 s=p-source.xyz,e=p-echo.xyz,f=p-trace.xyz;
 vec3 a=p-emberA.xyz,b=p-emberB.xyz;
 vec3 red=vec3(1.,.123,.011)*(emberA.w/(.57+dot(a,a))+emberB.w/(.57+dot(b,b)));
 return red+cold*(source.w/(.35+dot(s,s))+echo.w/(.22+dot(e,e))+trace.w/(.24+dot(f,f)));
}

uniform vec3 lampA,lampB,car,front;
uniform sampler2D noiseMap;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float n2(vec2 p){return textureLod(noiseMap,(p+.5)/256.,0.).r;}
float fb(vec2 p){return .56*n2(p)+.27*n2(p*2.3+4.2)+.12*n2(p*5.1)+.05*n2(p*12.);}
vec3 hash3(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973)); h+=dot(h,h.yzx+33.33);
 return fract((h.xxy+h.yzz)*h.zyx);
}
const vec3 sodium=vec3(1.,.268,.027);
const vec3 halogen=vec3(.72,.864,1.);
const vec3 zenith=vec3(.071,.16,.31);
vec3 mist(vec3 x,vec3 c){
 vec3 d=x-cameraPosition;
 float r=length(d);
 float a=1.-exp(-.021*r*(.082+smoothstep(1.,35.,r))*(.62+.75*fb(x.xz*.14+vec2(-time*.19,x.y*.2))));
 return mix(c,(vec3(.031,.076,.152)+vec3(.037,.007,-.018)*season.x+vec3(.039,.014,.051)*season.y+vec3(.084,.119,.155)*climate.x+vec3(.29,-.035,-.08)*climate.y)*storm*(.77+.36*sat(x.y*.2)),a);
}

vec3 side(){return normalize(vec3(-front.z,0.,front.x));}
float lampMask(vec3 p){return .012+.988*smoothstep(-.24,.37,-p.y*inversesqrt(dot(p,p)+.01));}
float heads(vec3 p){
 vec3 d=p-car;
 float d2=dot(d,d)+.00002;
 float ca=dot(d,front)*inversesqrt(d2);
 float rim=smoothstep(.914,.985,ca);
 float hot=smoothstep(.968,.997,ca);
 return beam*(.055*smoothstep(.53,.927,ca)+.24*rim+.32*hot)/(d2+2.9);
}
float lowBeam(vec3 p){return .088*heads(p);}
uniform highp sampler2DShadow s0Tex,s1Tex,s2Tex;
uniform mat4 s0Proj,s1Proj,s2Proj;
float visibility(highp sampler2DShadow tex,mat4 xform,vec3 p,vec3 lightPos,float delta){
 vec4 cp=xform*vec4(p+normalize(lightPos-p)*delta,1.);
 vec3 uv=cp.xyz/cp.w*.5+.5;
 if(cp.w<=0.||uv.z>1.||max(abs(uv.x-.5),abs(uv.y-.5))>.498)return 1.;
 if(quality<.1)return texture(tex,uv);
 float r=mix(.0013,.00072,quality);
 vec2 k=vec2(.78,.35)*r,j=vec2(-k.y,k.x);
 return .25*(texture(tex,uv+vec3(k,0))+texture(tex,uv-vec3(k,0))+texture(tex,uv+vec3(j,0))+texture(tex,uv-vec3(j,0)));
}
float lampShadow(int i,vec3 p){
 return (i==0?lampGain.x:lampGain.y)*(.21+.79*(i==0?visibility(s0Tex,s0Proj,p,lampA,.035):visibility(s1Tex,s1Proj,p,lampB,.035)));
}
float carShadow(vec3 p){
 return .31+.69*visibility(s2Tex,s2Proj,p,car,.026);
}
float fres(float f0,float d){return f0+(1.-f0)*pow(1.-sat(d),5.);}
float ggx(vec3 N,vec3 V,vec3 L,float a,float f0){
 vec3 H=normalize(L+V);
 float nl=max(dot(N,L),0.),nv=max(dot(N,V),.003),nh=sat(dot(N,H));
 float D=sq(a)/max(.0000001,sq(nh*nh*(a*a-1.)+1.));
 float G=.5/(nl*mix(nv,1.,a)+nv*mix(nl,1.,a)+.0001);
 return D*G*nl*fres(f0,dot(V,H));
}
vec3 light(vec3 p,vec3 N,vec3 V, vec3 base,float a,float spec,float occl){
 vec3 col=base*zenith*storm*occl*(.28+.67*max(N.y,0.));
 for(int i=0;i<2;i++){
  vec3 r=(i==0?lampA:lampB)-p;
  float amp=10.8*lampMask(-r)/(dot(r,r)+.18);
  vec3 L=normalize(r);
  col+=(base*sat(dot(N,L))+spec*ggx(N,V,L,a,.035))*amp*sodium*lampShadow(i,p);
 }
 vec3 L=normalize(car-p);
 col+=halogen*heads(p)*carShadow(p)*39.*(base*sat(dot(N,L))+spec*ggx(N,V,L,a,.04));
 col+=flare(p)*(.074+base*.79);
 if(warmPool.w>0.||shopPool.w!=0.){
  for(int i=0;i<2;i++){
   vec4 bulb=i==0?warmPool:shopPool;
   vec3 ray=bulb.xyz-p;
   float dist2=dot(ray,ray);
   vec3 localDir=ray*inversesqrt(max(.0001,dist2));
   vec3 fill=(i==0||bulb.w<0.?vec3(1.,.405,.128):vec3(.72,.75,.86))*abs(bulb.w)/(.83+dist2);
   col+=fill*((.009+base)*(.21+.75*sat(dot(N,localDir)))+min(.15,spec*ggx(N,V,localDir,a,.04)));
  }
 }
 vec3 R=reflect(-V,N);
 col+=fres(.032,dot(N,V))*spec*zenith*occl*storm*(.014+pow(smoothstep(.27,.91,R.y),4.)*.86);
 return col;
}
`
export const solidVS=`
varying vec3 P,N;
varying vec2 U;
varying vec3 tint;
attribute vec3 shade;
uniform float time;
void main(){
 vec3 p=position;
 #ifdef WALL
  p+=normal*(texture2D(displace,uv).r-.5)*.24;
 #endif
 #ifdef GRASS
  p.x+=p.y*(.1*sin(p.x*1.3+p.z*2.4+time*4.)+.25*sin(time*1.9+p.z));
 #endif
 P=(modelMatrix*vec4(p,1.)).xyz;
 N=mat3(modelMatrix)*normal; U=uv; tint=shade;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
export const solidFS=common+`
uniform sampler2D albedo,nmap,displace,rock,rockNorm;
uniform vec3 dye;
uniform float surface,shine,glow;
varying vec3 P,N,tint;
varying vec2 U;
vec3 bump(vec3 n,vec3 p,vec2 uv,vec3 map,float power){
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec2 st=dFdx(uv),tt=dFdy(uv);
 vec3 a=cross(dy,n),b=cross(n,dx);
 vec3 T=a*st.x+b*tt.x, B=a*st.y+b*tt.y;
 float inv=inversesqrt(max(1.e-20,max(dot(T,T),dot(B,B))));
 vec3 off=map*2.-1.;
 return normalize(n*max(off.z,.45)+(T*off.x+B*off.y)*power*inv);
}
void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 v=normalize(cameraPosition-P);
 vec3 base=dye;
 float a=surface, sp=shine, occ=1.;
 #ifdef COLOR
 base*=tint;
 #endif
 #ifdef TEXTURED
 vec3 tex=texture2D(albedo,U).rgb;
 base*=tex*tex;
 vec3 map=texture2D(nmap,U).xyz;
 float h=texture2D(displace,U).r;
 occ=mix(.19,1.,smoothstep(.16,.73,h));
 #ifdef WALL
 vec2 q=U*1.27;
 float m=smoothstep(.31,.67,fb(P.zy*.92)+.14*sin(P.x)-.06*P.y);
 vec3 stone=texture2D(rock,q).rgb;
 base=mix(base,stone*stone*.52,m);
 map=mix(map,texture2D(rockNorm,q).rgb,m);
 float moss=smoothstep(.34,.68,fb(U*5.4)+.28*(.54-h)+.22*n.y+.08*sin(P.y*7.));
 base*=mix(vec3(.85),vec3(.45,.86,.18),moss);
 base*=.38+fb(U*4.);
 sp*=mix(.63,.22,moss)*smoothstep(.04,.3,P.y);
 occ*=.24+.76*smoothstep(-.2,2.7,P.y);
 a+=.064*moss;
 #endif
 n=bump(n,P,U,map,.81);
 #endif
 #ifdef METAL
 vec2 u=vec2((P.x+P.z*.89),P.y+.08*P.x)*10.;
 float metal=fb(u);
 float streak=fb(u*vec2(5.7,.42)+.45*fb(u*4.));
 float rim=smoothstep(.56,.86,n.y);
 float scratches=fb(u*9.);
 float rust=smoothstep(.575,.69,.42*metal+.23*scratches+.35*streak+.1*(n.y<-.15?1.:.0));
 base*=mix(vec3(.29+.64*scratches),vec3(.28,.105,.035)*(.66+metal),rust);
 sp*=1.-.85*rust;
 base*=.56+.8*smoothstep(.27,.68,metal+.36*(streak-.5));
 occ*=.42+.58*smoothstep(.1,1.1,P.y);
 n=normalize(n+.09*(texture2D(noiseMap,u*.24).rgb-.5)+.04*(texture2D(noiseMap,u*2.).rgb-.5));
 #endif
 #ifdef TIMBER
 float split=fb(U*vec2(43.,3.)+h);
 float peel=smoothstep(.42,.74,.52*split+.32*h+.16*fb(P.xy));
 base=mix(dye*(.31+1.12*h),tex*tex*vec3(.53,.36,.21),peel);
 occ=.5+.47*smoothstep(.16,.7,h);
 sp*=.84-.49*peel;
 #endif
 vec3 color=light(P,n,v,base,a,sp,occ);
 #ifdef PAPER
 float rice=.66+.23*n2(U*142.)+.14*n2(U*24.);
 rice*=.81+.19*cos(29.*U.y);
 color+=(rice-1.)*glow*dye;
 #endif
 #ifdef METAL
 color+=rim*sp*vec3(.036,.071,.123)*(.29+.71*streak);
 #endif
 #ifdef REFL
 color+=min(2.,heads(P)*32.)*base;
 #endif
 gl_FragColor=vec4(mist(P,color+glow*dye),1.);
}`

export const roadFS=common+`
uniform sampler2D albedo,nmap,displace,litter,litterNorm,pool;
uniform mat4 reflection;
varying vec3 P;
varying vec2 U;
// A population of expanding, dispersing capillary waves, with independent clocks.
vec3 impact(vec2 p, float t) {
 vec2 id=floor(p), uv=fract(p);
 vec3 h=hash3(id);
 vec2 d=uv-mix(vec2(.25),vec2(.75),h.xy);
 float r=length(d);
 float age=fract(t+h.z);
 float dr=r-age*.335;
 float w=smoothstep(-.14,-.07,dr)*(1.-smoothstep(-.016,.02,dr))*(1.-age)*smoothstep(.0,.23,age);
 return vec3(d/(r+.001)*cos(dr*140.)*w, (1.-smoothstep(.0,.027,r))*pow(1.-age,12.));
}
vec3 strip(vec3 lp,vec3 n,vec3 v,float a, vec3 base,float gain){
 vec3 l=lp-P;float d2=dot(l,l); l=normalize(l);
 float hi=ggx(n,v,l,a,.021);
 // Broad tails from rough, elongated wheel tracks.
 vec3 h=normalize(l+v),along=normalize(v.x*vec3(1.,0.,0.)+v.z*vec3(0.,0.,1.));
 vec3 across=vec3(-along.z,0.,along.x);
 hi+=.45*exp(-sq(dot(h-n,across)/.049)-sq(dot(h-n,along)/.28))*sat(1.23-h.y*.21);
 return sodium*(base*sat(dot(n,l))+gain*min(hi,90.)*4.83)*lampShadow(lp.x==lampA.x?0:1,P)*10.8/(d2+.18);
}
void main(){
 vec2 uv=vec2(U.x,U.y);
 vec2 q=P.xz;
 vec2 asphalt=uv*(53./144.)+vec2(fb(q*.66),fb(q*.45+12.))*.087;
 vec3 diff=texture2D(albedo,asphalt).rgb;
 vec2 gran=texture2D(nmap,asphalt).xy*2.-1.;
 float height=texture2D(displace,asphalt).r;
 vec2 detail=texture2D(nmap,asphalt*2.74).xy*2.-1.;
 float dist=length(P-cameraPosition);
 vec3 v=(cameraPosition-P)/dist;
 float pullOff=mod(uv.y,72.)-48.;
 float shoulder=pullOff>0.&&pullOff<14.?sq(sin(pullOff*3.14159265/14.))*(uv.y<72.?3.84:2.95):0.;
 float edge=abs(uv.x)-shoulder*smoothstep(0.,2.015+shoulder,uv.x);
 float coarse=fb(q*2.3);
 float wear=fb(uv*vec2(7.,3.3));
 float dry=.44*fb(q*1.05)+.28*coarse+.18*height+.10*wear;
 float water=1.-smoothstep(.482,.618,dry+.065*cos(U.x*3.6));
 float muck=smoothstep(1.78,2.58,edge+.65*(coarse-.48));
 float rim=abs(edge-2.026+.023*(coarse-.5)+.024*(wear-.5));
 float paint=(1.-smoothstep(.034,.057,rim))*smoothstep(.35,.51,wear+.34*(height-.55)+.13*(coarse-.5));
 vec3 base=mix(vec3(diff.g),diff,.44);
 base=base*base*vec3(.41,.52,.66)*(.55+.45*dry);
 base=mix(base,vec3(.41,.38,.30),paint*(.76+.79*gran.x));
 vec3 bot=texture2D(litter,uv*.67).rgb;
 base=mix(base,bot*bot*vec3(.38,.34,.26),muck);
 gran=mix(gran,texture2D(litterNorm,uv*.67).xy*2.-1.,muck);
 water*=1.-muck;
 float spec=mix(.21,1.,water)*(1.-muck*.9);
 float mm=1.-smoothstep(3.,14.,dist);
 vec3 rings=impact(q*2.05,time*1.63)+impact(q*2.77+37.,time*2.11);
 if(quality>.1)rings+=impact(q.yx*3.22-27.,time*1.84).yxz+impact(q*4.1-43.,time*2.46)*.85;
 float roof=smoothstep(-.36,.94,roofDistance(P));
 rings*=1.-roof;
 if(coverIn.w>6.&&roof>0.){
  // Four leaking seams per 24 m. Phase matches the fall time in shelter.js.
  float z=mod(U.y,24.),j=floor(z/6.);
  float u=j==0.?-1.11:j==1.?1.60:j==2.?-1.85:.74;
  float age=mod(time+j*.719,1.53)-sqrt((4.86-.19*u*u)/4.905);
  vec2 r=vec2(U.x-u,z-(3.+6.*j));
  float d=length(r),b=d-age*.58;
  if(age>0.&&b<.027&&b>-.178){
   float h=(1.-smoothstep(.16,.51,age))*(1.-smoothstep(.005,.15,abs(b)));
   rings.xy+=r/(.001+d)*cos(b*108.)*h*.55;
   rings.z+=.063*h;
  }
 }
 vec2 wave=vec2(fb(q*13.+vec2(-time*.88,time*.7)),fb(q*17.-time))-.5;
 vec2 dx=(gran+.39*detail)*mix(.36,.118,water)+(.12-.095*roof)*wave+.29*rings.xy*mm*(.29+.71*water);
 vec3 n=normalize(vec3(dx.x,1.,dx.y));
 vec3 L=normalize(car-P);
 float shadow=carShadow(P)*mix(1.,.25,smoothstep(1.84,2.62,edge));
 vec3 col=base*(zenith*.77*storm+heads(P)*halogen*36.*max(.014,dot(L,n)));
 col+=halogen*lowBeam(P)*186.*(base*max(.039,dot(L,n))+vec3(.0015+.013*paint));
 col+=halogen*min(1.,heads(P)*18.)*paint*.15;
 vec4 clip=reflection*vec4(P,1.);
 vec2 pos=clip.xy/clip.w*.5+.5;
 vec2 bend=dx*vec2(.137,.43);
 vec2 uvr=clamp(pos+bend,vec2(.002),vec2(.998));
 vec3 ref=texture2D(pool,uvr).rgb;
 float f=fres(.021,sat(dot(n,v)));
 col+=min(ref,vec3(1.35,.64,.31))*f*spec*1.87;
 float a=.021+.14*(1.-water)+.0019*dist;
 col+=strip(lampA,n,v,a,base,spec)+strip(lampB,n,v,a,base,spec);
 vec3 spill=lanternSpill(P);
 col+=spill*(base+.033+spec*f*.49);
 float transition=smoothstep(-1.6,1.28,roofDistance(P));
 if(coverIn.w>6.&&transition>0.){
  // Grazing, wet service-light reflections. The 14 m lamp already has a
  // shadow map from the corresponding outdoor strip.
  float z=mod(U.y+2.,24.)-2.;
  if(z<0.&&dot(vec3(P.xz,1.),coverOut.xyz)<2.1)z+=24.;
  float broken=1.-.58*smoothstep(.775,.91,n2(vec2(floor(time*12.5),14.)));
  for(int i=0;i<6;i++){
   if(i==3)continue;
   float gain=(i==1||i==4)?broken:1.;
   vec3 off=vec3((mod(float(i),2.)-.5)*3.12-U.x,3.93,z-2.-float(i)*4.);
   float lightPool=transition*gain/(.66+dot(off,off));
   col+=vec3(1.,.397,.115)*lightPool*(base*3.8+.068);
  }
 }
 float spray=rings.z*mm;
 col+=spray*(zenith+heads(P)*halogen*11.+sodium*6./(1.+sq(length(P-lampA))));
 col+=flare(P)*(.107+spec*.12);
 gl_FragColor=vec4(mist(P,col*mix(1.,shadow,beam)),1.);
}`

export const skyVS=`
varying vec3 ray;
void main(){ray=position; vec4 cp=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=cp.xyww;}
`
export const skyFS=common+`
varying vec3 ray;
uniform sampler2D vista;
void main(){
 vec3 d=normalize(ray);
 vec2 uv=vec2(.25+atan(d.x,-d.z)/3.141593,.104+asin(d.y)*1.19);
 vec3 c=texture2D(vista,vec2(uv.x,clamp(uv.y,.002,.998))).rgb;
 c=mix(c,vec3(.15,.235,.33),smoothstep(.85,1.45,uv.y));
 vec3 sky=c*c*(vec3(1.22,1.39,1.63)+vec3(1.31,.14,-.13)*season.x+vec3(1.50,.10,.44)*season.y)*storm;
 if(climate.y>0.){
  // World-space disc in the sky pass, occluded by the mountain canopy.
  vec3 axis=normalize(vec3(.48,.43,-.92));
  float r=length(d-axis);
  float craters=fb(d.xy*57.);
  float streaks=fb(d.xy*vec2(7.,61.)+vec2(time*.14,0.));
  float disc=(1.-smoothstep(.075,.077,r))*(.74+craters)*(.7+.6*streaks);
  vec3 fire=vec3(1.8,.24,.066)*disc+vec3(.51,.033,.009)*exp(-5.6*r);
  sky=mix(sky,sky*vec3(1.38,.68,.46)+fire,climate.y);
 }
 gl_FragColor=vec4(sky,1.);
}`
export const plantVS=`
uniform float time;
attribute vec3 shade;
attribute float wind;
varying vec3 P,tint;
varying vec2 U;
void main(){
 U=uv;P=position;tint=shade;
 float w=sin(time*1.83+P.z*.63+P.x*.27)+.72*sin(time*3.15+P.z*.91+P.x*.7)+.23*sin(time*5.8+P.x*2.+P.y);
 float gust=.68+.42*sin(time*1.03+P.z*.16);
 P+=wind*(vec3(.67,.19,.24)*w*gust+vec3(.24,-.13,.1)*sin(time*4.8+P.x*2.1+P.y*3.+P.z));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
export const plantFS=common+`
uniform sampler2D leaf;
varying vec3 P,tint;
varying vec2 U;
void main(){
 vec4 tex=texture2D(leaf,U);
 if(coverIn.w==5.28&&P.y>2.57&&P.y<9.8&&roofDistance(P-vec3(0.,P.y,0.))>-.27)discard;
 if(tex.a<.38)discard;
 vec3 v=normalize(cameraPosition-P);
 vec3 c=tex.rgb*tex.rgb*tint;
 float sil=dot(tex.rgb,vec3(.17,.74,.09));
 float glossy=smoothstep(.41,.8,sil);
 float sky= .62+.35*sin(P.x*2.+P.z*.38)+.16*sin(P.y*6.28+P.z);
 vec3 radiance=zenith*storm*sky*(c*.53+glossy*glossy*.59);
 for(int i=0;i<2;i++){
  vec3 d=(i==0?lampA:lampB)-P;
  float amp=lampMask(-d)*10./(dot(d,d)+.2);
  radiance+=sodium*amp*lampShadow(i,P)*(c*.71+glossy*glossy*1.13);
 }
 radiance+=c*flare(P)*.87;
 radiance+=heads(P)*carShadow(P)*halogen*28.*(c*.58+glossy*.21);
 float glint=smoothstep(.53,.84,tex.g+(.49-tex.r)*.28);
 float peak=pow(glint,4.);
 radiance+=(zenith*storm*.73+sodium*(3./(.52+sq(length(P-lampA)))+3./(.52+sq(length(P-lampB)))))*peak;
 #ifdef BROADLEAF
 float patchiness=fb(P.xz*.38+P.y*.19);
 float exposed=smoothstep(.16,1.72,P.y)*smoothstep(.34,.66,patchiness+.09);
 vec3 red=vec3(.75,.088,.012)+vec3(.56,.25,.017)*patchiness;
 vec3 blossom=vec3(1.,.39,.54)+vec3(.22,.49,.48)*patchiness;
 vec3 pigment=red*season.x+blossom*season.y+climate.x*vec3(.91,1.34,1.76);
 float a=(season.x+season.y+climate.x)*exposed;
 radiance=radiance*(1.-.75*a)+exposed*pigment*(.023+sil*sil*.38+dot(radiance,vec3(.94,1.4,.91)))*tint.y;
 #endif
 radiance+=lanternSpill(P)*(.036+.41*tex.rgb);
 gl_FragColor=vec4(mist(P,radiance),1.);
}`
export const mirrorFS=common+`
varying vec3 P,N;
varying vec2 U;
uniform samplerCube panorama;
uniform vec3 center;
void main(){
 vec3 v=normalize(cameraPosition-P), n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 vec2 p=vec2(P.x*.82+P.z*.57,P.y);
 vec2 d=(fract(p*55.)-.5)-.58*(hash3(floor(p*55.)).xy-.5);
 float water=1.-smoothstep(.028,.148,length(d*vec2(1.,.76)));
 n=normalize(n+vec3(d.x,d.y,d.x)*water*1.87);
 vec3 r=reflect(-v,n);
 vec3 c=textureCube(panorama,r).rgb;
 c+=sodium*2.5*pow(sat(dot(r,normalize(lampA-P))),440.);
 c+=halogen*beam*pow(sat(dot(r,normalize(car-P))),640.);
 float dust=fb(p*73.);
 c=c*mix(.32,1.,dust)+(.0006+.003*water+.003*sq(dust))*vec3(.62,.68,.73);
 gl_FragColor=vec4(mist(P,c),1.);
}`
export const screenVS=`
varying vec2 U;
void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const gradeFS=common+`
varying vec2 U;
uniform sampler2D frame;
void main(){
 vec3 col=texture2D(frame,U).rgb;
 col*=1.02-.32*length((U-.5)*1.4);
 col=col*(1.+.085*col)/(1.+col);
 col=pow(max(col,vec3(.000001)),vec3(.46));
 gl_FragColor=vec4(col,1.);
}`
