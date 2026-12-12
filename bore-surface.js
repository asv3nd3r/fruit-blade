import * as T from 'three'

// One small authored atlas for a cast bronze nameplate, edge marker signs,
// emergency cabinets and the construction date. No external image/font fetch.
export function boreSign(){
 const page=document.createElement('canvas')
 page.width=1024;page.height=512
 const c=page.getContext('2d')
 c.textAlign='center';c.textBaseline='middle'
 const label=(s,x,y,h,color,serif=false)=>{
  c.font='bold '+h+'px '+(serif?'"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", serif':'"Hiragino Kaku Gothic ProN", Meiryo, "Noto Sans CJK JP", sans-serif')
  c.fillStyle=color;c.fillText(s,x,y)
 }
 const color='#dfd0a7'
 c.fillStyle='#202a29';c.fillRect(0,0,1024,512)
 c.strokeStyle='#938763';c.lineWidth=5;c.strokeRect(13,15,998,226)
 c.lineWidth=2;c.strokeRect(21,23,982,210)
 for(let j=0;j<4;j++){
  const ch='雨月隧道'[j],x=173+j*226
  label(ch,x+4,115,153,'#0b110f',true)
  label(ch,x,110,153,color,true)
 }
 label('U G E T S U     T U N N E L',512,206,27,'#ceb787')
 c.fillStyle='#1d322d';c.fillRect(0,256,384,256)
 c.strokeStyle='#e2efdb';c.lineWidth=8;c.strokeRect(10,266,364,236)
 label('非常電話',192,327,73,'#f7f0e4')
 label('←  S O S',192,434,77,'#f7f0e4')
 c.fillStyle='#b63420';c.fillRect(384,256,384,256)
 c.lineWidth=7;c.strokeRect(394,266,364,236)
 label('消 火 器',576,329,71,'#ffebc8')
 label('消火栓',576,431,66,'#ffebc8')
 c.fillStyle='#4a493e';c.fillRect(768,256,256,256)
 c.lineWidth=4;c.strokeStyle='#b9ae91';c.strokeRect(778,266,236,236)
 label('昭和五十二年',896,314,32,color)
 label('十月竣功',896,364,32,color)
 label('群 馬 県',896,442,43,color)
 const t=new T.CanvasTexture(page)
 t.flipY=false
 return t
}

// Insertion point: scenicFS, after scene BRDF and emissive response. Use
// unbent local coordinates for formwork and the path of each sodium pool.
export const tunnelGLSL=`
 float boreZ=-L.z;
 float boreEnd=min(boreZ,24.-boreZ);
 float distEnd=smoothstep(-.15,2.8,boreEnd);
 float boreX=abs(L.x);
 float inside=(1.-smoothstep(2.79,2.96,boreX))*smoothstep(-.13,.18,boreEnd);
 vec3 tubeWarm=vec3(1.,.364,.083);
 float broken=1.-.58*smoothstep(.775,.91,n2(vec2(floor(time*12.5),14.)));
 float indexLamp=clamp(floor(boreZ*.25),0.,5.);
 float flicker=(indexLamp==1.||indexLamp==4.)?broken:1.;
 vec3 albedo=inked;
 float film=0.,contact=1.,fleck=1.;
 vec2 alarm=vec2(boreZ-(L.x>0.?6.5:17.5),L.y-1.17);
 // Infer the tangent frame of the bent segment from its two sets of
 // coordinates. Specular reflections stay attached to their own luminaires.
 vec2 rX=dFdx(L.xz),rY=dFdy(L.xz),pX=dFdx(P.xz),pY=dFdy(P.xz);
 vec2 rot=normalize(vec2(1e-13+dot(pX,rX)+dot(pY,rY),
   dot(pX,vec2(-rX.y,rX.x))+dot(pY,vec2(-rY.y,rY.x))));
 if(k==4. || k==7.){
  float h=L.y;
  // Unwrap both walls and the crown continuously. Different sections of
  // the streak field come into view on opposite sides of a casting seam.
  float arc=h>2.25?2.78*atan(L.x,h-2.25):sign(L.x)*(6.617-h);
  vec2 concreteUV=vec2(boreZ,6.617-arc);
  if(boreEnd<0. && (boreX>2.78||h>2.25))concreteUV=vec2(L.x,h);
  float mottled=fb(concreteUV*vec2(1.8,1.03));
  float seep=fb(concreteUV*vec2(5.74,.188)+vec2(.77*mottled,1.3));
  float drips=n2(concreteUV*vec2(34.,.29)+.95*mottled);
  float dirt=smoothstep(.38,.724,.32*mottled+.5*seep+.18*drips);
  float joint=abs(mod(boreZ+1.5,3.)-1.5);
  float leach=1.-smoothstep(.013,.46,joint+(.54-drips)*.31);
  film=sat(.92*dirt+.59*leach+.42*(1.-smoothstep(.04,1.14,h)));
  vec3 stain=mix(vec3(1.08),vec3(.114,.105,.077),film);
  float salt=smoothstep(.685,.91,.65*drips+.35*mottled)*smoothstep(.44,.69,seep+.17*leach);
  stain+=vec3(.59,.64,.64)*salt;
  stain*=1.-.57*inside*(1.-smoothstep(.006,.029,joint));
  if(k==7.){
   vec2 grid=concreteUV*vec2(3.2,6.5);
   vec2 cell=fract(grid);
   vec2 grout=min(cell,1.-cell);
   vec2 radius=vec2(.013,.026),pixel=.5*fwidth(grid)+.003;
   vec2 line=(1.-smoothstep(radius-pixel,radius+pixel,grout))*min(vec2(1.),.065/pixel);
   stain*=1.-.64*max(line.x,line.y);
   stain*=.82+.27*n2(floor(grid));
  }else{
   vec2 pins=fract(concreteUV*vec2(1.26,1.97)+.35)-.5;
   stain*=.53+.47*smoothstep(.018,.037,length(pins*vec2(1.,.7)));
  }
  float moss=smoothstep(.49,.81,.69*mottled+.48*seep+.25*leach)*(1.-distEnd);
  stain*=mix(vec3(1.),vec3(.23,.49,.085),moss);
  col*=stain;albedo*=stain;
  vec2 reliefN=texture2D(graniteN,concreteUV*vec2(.82,.42)).rg-.5;
  fleck=.09+1.31*smoothstep(.35,.67,grit*.49+drips*.32+grain*.19);
  vec3 tangent=vec3(-rot.y,0.,rot.x);
  n=normalize(n+(k==7.?.22:.77)*(tangent*reliefN.x+cross(tangent,n)*reliefN.y));
  if(inside>.0){
   float underPipe=abs(h-2.37)*2.8;
   contact*=.43+.57*smoothstep(.18,.89,underPipe);
   contact*=.51+.49*smoothstep(.014,.153,abs(h-1.773));
   float jamb=max(abs(alarm.x)-.42,abs(alarm.y+.09)-.77);
   contact*=.26+.74*smoothstep(.015,.28,jamb);
   float fan=max(boreX-.48,abs(boreZ-10.9)-1.05);
   contact*=.3+.7*smoothstep(.03,.38,fan);
  }
 }
 if(inside>.0){
  if(ink.w>4.)col*=flicker;
  else if(ink.w<=.0){
   col*=mix(1.,.225+.39*beam,distEnd);
   float warm=0.,shine=0.;
   float gloss=k==7.?.16:k==4.?.245:.193;
   gloss*=1.-.55*film;
   for(int i=0;i<3;i++){
    float ii=indexLamp+float(i)-1.;
    vec3 bulb=vec3((mod(ii,2.)-.5)*3.12,3.93,-2.-4.*ii);
    vec3 delta=bulb-L;
    float rad=dot(delta,delta);
    float lum=ii<0.||ii>5.?0.:ii==1.||ii==4.?broken:1.;
    // Softly retire the furthest lamp before advancing to the next pool.
    lum*=(1.-smoothstep(4.,6.,abs(delta.z)))/(rad+.22);
    delta.xz=mat2(rot,vec2(-rot.y,rot.x))*delta.xz;
    vec3 dir=normalize(delta);
    float shade=.23+.77*smoothstep(-.24,1.28,delta.y);
    float incident=sat(dot(dir,n));
    warm+=lum*shade*(.19+1.21*incident);
    shine+=lum*ggx(n,V,dir,gloss,.043);
   }
   float glossScale=k==4.||k==7.?.21+film*2.86:.78;
   col+=tubeWarm*inside*(albedo*warm*1.56+min(1.5,shine*glossScale*fleck*3.45));
   vec3 bell=vec3(boreX-2.46,alarm.y-.57,alarm.x);
   col+=vec3(1.,.036,.009)*(.0063+.032*albedo.r)/(.078+dot(bell,bell));
   col*=contact*(.39+.61*smoothstep(.17,.64,L.y));
  }
 }
 if(k==8.){
  vec4 needles=texture2D(cedarCut,coord);
  if(needles.a<.38)discard;
  float sky=.62+.35*sin(P.x*2.+P.z*.38)+.16*sin(P.y*6.28+P.z);
  col=zenith*storm*sky*needles.rgb*needles.rgb*.48;
 }
 if(kind>9.9&&kind<10.1){
  float s=L.z>-12.?1.:-1.;
  vec2 uv;
  if(L.y>5.5){
   uv=vec2(.5+s*L.x/2.319,.25-(L.y-5.937)/1.152);
  }else if(boreX>3.1){
   uv=vec2(.875+(s*L.x-3.37)/1.62,.75-(L.y-1.588)/.81);
  }else{
   float center=L.z>-12.?-6.5:-17.5;
   float dx=sign(L.x)*(L.z-center);
   if(L.y>1.7)uv=vec2(.1875+dx*.375/.647,.75-(L.y-1.996)*.5/.44);
   else uv=vec2(.5625+dx*.375/.536,.75-(L.y-1.465)*.5/.345);
  }
  vec3 marks=texture2D(boreMarks,uv).rgb;
  col=col*.44+marks*marks*(vec3(.32,.34,.315)+vec3(.18,.065,0.)*inside);
 }
`
