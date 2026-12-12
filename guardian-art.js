import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export {rose,crimson,lime,gold,jade,ink,blend,smooth,mix,TAU}

const {sin,abs,min,max,PI}=Math,TAU=PI*2
const V=(...v)=>new T.Vector3(...v)
const sat=n=>max(0,min(1,n))
const smooth=n=>sat(n)**2*(3-2*sat(n))
const mix=(a,b,k)=>a+(b-a)*k
const rose=[1,.009,.137],crimson=[.42,.001,.064],lime=[.52,.84,.015]
const jade=[.078,.39,.014],ink=[.021,.003,.016],gold=[1.6,.66,.047]
const blend=(a,b,t)=>a.map((c,i)=>mix(c,b[i],sat(t)))

// Build each articulated piece once, with one draw call per rigid part.
export function sculpture(){
 const parts=[]
 function add(g,tint){
  const {position,uv}=g.attributes,colors=[]
  for(let i=0;i<position.count;i++){
   colors.push(...(typeof tint==='function'?tint(uv.getX(i),uv.getY(i)):tint))
  }
  g.deleteAttribute('uv')
  g.setAttribute('paint',new T.Float32BufferAttribute(colors,3))
  parts.push(g)
 }
 function oval(center,scale,tint,roll=0,yaw=0){
  const n=max(...scale)>.36?20:max(...scale)>.1?14:10
  const g=new T.SphereGeometry(1,n,n/2+1)
  g.scale(...scale).rotateZ(roll).rotateY(yaw).translate(...center)
  add(g,tint)
 }
 function ribbon(nx,ny,shape,tint){
  const g=new T.PlaneGeometry(1,1,nx,ny)
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)position.setXYZ(i,...shape(uv.getX(i),uv.getY(i)))
  g.computeVertexNormals()
  add(g,tint)
 }
 // Cupped bracts with a raised centre vein and folded tips.
 function leaf(nodes,radius,axis,base=rose,tip=lime){
  const path=new T.CatmullRomCurve3(nodes.map(p=>V(...p)))
  const span=V(...axis).normalize()
  ribbon(8,14,(u,t)=>{
   const v=2*u-1,w=radius*max(0,sin(PI*(.09+.91*t)))**.81
   const fold=path.getTangent(t).cross(span).normalize()
   const q=path.getPoint(t).addScaledVector(span,w*v)
   q.addScaledVector(fold,w*(.33*abs(v)+.08*v*v-.10*(v===0)))
   return q.toArray()
  },(u,t)=>{
   const c=blend(base,tip,smooth((t-.5+.19*abs(2*u-1))/.43))
   return c.map(k=>k*(.65+.48*t+(u===.5?.31:0)))
  })
 }
 function curl(nodes,radius,tint){
  const path=new T.CatmullRomCurve3(nodes.map(p=>V(...p)))
  const g=new T.TubeGeometry(path,32,1,7)
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
   const t=uv.getX(i),p=path.getPointAt(t)
   p.lerp(V().fromBufferAttribute(position,i),radius*(1-.96*t**1.5))
   position.setXYZ(i,p.x,p.y,p.z)
  }
  add(g,tint)
 }
 function gem(center,scale,color,roll=0,rot=0){
  const g=new T.OctahedronGeometry(1)
  g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  g.scale(...scale).rotateZ(roll).rotateY(rot).translate(...center)
  add(g,color)
 }
 function band(center,radius,thickness,tint,rx=0,ry=0,arc=TAU,rz=0){
  const g=new T.TorusGeometry(radius,thickness,6,48,arc)
  g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(...center)
  add(g,tint)
 }
 return {oval,leaf,curl,ribbon,gem,band,geometry:()=>mergeGeometries(parts)}
}


// Like the smaller fruit, the guardians are lit directly in the HDR scene.
// The same shading runs in the reflected camera below the puddles.
export function glaze(flash,night,mask){
 return new T.ShaderMaterial({
  side:T.DoubleSide,defines:mask?{MELON:1}:{},
  uniforms:{flash,night,damage:{value:0},mask:{value:mask||null}},
  vertexShader:`
   varying vec3 N,P,local,tint;
   #ifndef MELON
   attribute vec3 paint;
   #endif
   void main(){
    local=position;
    vec4 q=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING
    q=instanceMatrix*q;
    mat3 axes=mat3(instanceMatrix);
    n=axes*(n/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));
    #endif
    N=normalMatrix*n;
    P=(modelViewMatrix*q).xyz;
    #ifndef MELON
    tint=paint;
    #endif
    gl_Position=projectionMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   varying vec3 N,P,local,tint;
   uniform float flash,night;
   uniform sampler2D mask;
   uniform float damage;
   float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   void main(){
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(-P);
    vec3 base;
    float wet=.44,cracks=0.;
    #ifdef MELON
     vec3 s=normalize(local);
     float a=atan(s.x,s.z)*11.,y=s.y;
     float k=a+.32*sin(12.*y+a*.27273)+.21*sin(31.*y)+.13*sin(67.*y+a)+.092*sin(141.*y+a);
     float stripe=smoothstep(-.18,.31,cos(k)+.21*sin(34.*y)+.17*cos(64.*y-a));
     base=mix(vec3(.14,.386,.032),vec3(.004,.042,.014),stripe);
     base*=.93+.15*sin(3.*k+4.*y)+.084*cos(a*11.+23.*y);
     if(s.z>.0){
      vec4 paint=texture2D(mask,s.xy*.5+.5);
      base=mix(base,paint.rgb*paint.rgb,paint.a);
      wet=.74-.63*paint.a;
      float seam=abs(s.x+.86*s.y-1.03+.044*abs(sin(13.*y))+.009*sin(60.*y));
      float seam2=abs(s.x+.63*s.y+.954+.046*abs(cos(9.*y))+.015*cos(40.*y));
      if(damage>=1.)cracks=1.-smoothstep(.019,.031,seam);
      if(damage>=2.)cracks=max(cracks,1.-smoothstep(.019,.031,seam2));
      float split=abs(y+.64-.12*sin(8.*s.x+.5)-.033*cos(40.*s.x));
      if(damage>=3.)cracks=max(cracks,1.-smoothstep(.011,.026,split));
      if(damage>=4.)cracks=max(cracks,(1.-smoothstep(.026,.083,min(seam,seam2)))*.44);
      if(damage>=5.)cracks=max(cracks,(1.-smoothstep(.028,.091,split))*.55);
     }
    #else
     base=tint;
    #endif
    vec2 p=(local.xy+local.z*vec2(.18,-.11))*36.;
    vec2 q=fract(p)-.5;
    float b=hash(floor(p));
    vec2 bead=q-(b-.5)*.44;
    float drop=(1.-smoothstep(.07,.233,length(bead)))*step(.84,b);
    n=normalize(n+vec3(bead*drop*3.,0.));
    float rim=pow(1.-clamp(dot(v,n),0.,1.),2.);
    vec3 light=normalize(vec3(-.43,.79,.62)),r=reflect(-v,n);
    float gloss=max(dot(light,r),0.);
    vec3 col=base*(vec3(.37,.33,.44)+1.13*max(.0,dot(n,light))+.19*rim);
    col+=rim*(vec3(.13,.35,.69)*max(n.x,0.)+vec3(.95,.39,.07)*max(-n.x,0.));
    col+=(wet+drop)*vec3(1.,.9,.68)*(2.35*pow(gloss,75.)+.16*pow(gloss,9.));
    col+=vec3(.38,.65,1.)*wet*(.16*rim+.42*drop+.96*pow(max(0.,dot(r,normalize(vec3(.74,.51,-.32)))),60.));
    if(night>.5){
     // Indigo lacquer in shadow and a scarlet rim in moonlight.
     col*=vec3(.90,.56,.91);
     col+=vec3(1.82,.026,.12)*rim+vec3(.041,.014,.096)*(1.-rim);
    }
    col=mix(col,vec3(4.2,.078,.018),cracks)+vec3(1.5,.65,.21)*flash;
    gl_FragColor=vec4(col,1.);
   }`
 })
}
