import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {heading,point} from './course.js'

const {sin,cos,sqrt,abs,min,max,PI}=Math,TAU=PI*2
const V=(...v)=>new T.Vector3(...v)
const sat=n=>max(0,min(1,n))
const smooth=n=>sat(n)**2*(3-2*sat(n))
const mix=(a,b,k)=>a+(b-a)*k
const rose=[1,.009,.137],crimson=[.42,.001,.064],lime=[.52,.84,.015]
const jade=[.078,.39,.014],ink=[.021,.003,.016],gold=[1.6,.66,.047]
const blend=(a,b,t)=>a.map((c,i)=>mix(c,b[i],sat(t)))

// Build each articulated piece once, with one draw call per rigid part.
function sculpture(){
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
  const g=new T.SphereGeometry(1,20,12)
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
 return {oval,leaf,curl,ribbon,geometry:()=>mergeGeometries(parts)}
}

// The hand-painted mask is projected onto the curved, wet peel in the shader.
function darumaPaint(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const g=canvas.getContext('2d')
 g.translate(384,384);g.scale(3.84,3.84)
 g.lineCap='round';g.lineJoin='round'
 function gradient(y,r,a,b){
  const f=g.createLinearGradient(0,y,0,y+r)
  f.addColorStop(0,a);f.addColorStop(1,b)
  return f
 }
 function ellipse(x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fill()
 }
 function stroke(shape,width,color){
  g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D(shape))
 }
 function flourish(d,y){
  const p=new Path2D(d)
  stroke(d,4.6,'#19101a')
  g.fillStyle=gradient(y,27,'#ffec8a','#bb600c');g.fill(p)
  stroke(d,.8,'#ffcb4c')
 }
 for(const side of [-1,1]){
  g.save();g.scale(side,1)
  const eye=g.createRadialGradient(24,-6,3,26,-10,20)
  eye.addColorStop(0,'#fffbd8');eye.addColorStop(.67,'#ffe4a8');eye.addColorStop(1,'#94501b')
  ellipse(26,-12,21,20,'#352014')
  ellipse(26,-12,18,17,eye)
  ellipse(21,-12,10,11,'#8e5418')
  ellipse(21,-12.7,9.7,10,'#160e15')
  ellipse(21-4*side,-16,2.9,2.9,'#ffffff')
  ellipse(21+4*side,-10,1,1,'#ffefa9')
  stroke('M 5 -28 Q 9 -8 22 -18 C 51 -45 56 -22 64 -21',10,'#160f0d')
  flourish('M 7 -38 C -4 -25 5 -14 17 -20 C 33 -28 47 -54 57 -37 Q 61 -30 70 -31 C 64 -20 54 -24 48 -28 C 37 -36 25 -11 11 -12 Q -6 -14 7 -38 Z',-41)
  stroke('M 11 -25 C 29 -28 35 -48 48 -41',1.25,'#fff4bd')
  stroke('M 8 20 C 29 12 39 52 64 33 C 80 19 73 2 62 4',12,'#160d08')
  flourish('M 1 27 C 7 3 23 16 39 25 C 48 30 66 27 67 18 C 67 11 58 9 58 16 Q 63 12 63 19 C 61 26 47 21 51 11 C 56 -4 78 -1 78 17 C 77 36 50 45 32 34 Q 11 18 1 27 Z',7)
  flourish('M 4 31 C 18 26 33 42 45 44 Q 14 40 7 37 Q 14 48 12 54 Z',29)
  stroke('M 28 23 Q 54 41 65 26',1,'#ffed97')
  g.restore()
 }
 g.fillStyle='#1c0f07';g.fill(new Path2D('M -14 34 Q 0 26 14 34 Q 0 32 -14 34'))
 ellipse(-4,8,2,1.2,'#302512');ellipse(4,8,2,1.2,'#302512')
 return new T.CanvasTexture(canvas)
}

// Like the smaller fruit, the guardians are lit directly in the HDR scene.
// The same shading runs in the reflected camera below the puddles.
function glaze(flash,peel){
 return new T.ShaderMaterial({
  side:T.DoubleSide,defines:peel?{MELON:1}:{},
  uniforms:{flash,damage:{value:0},mask:{value:peel?darumaPaint():null}},
  vertexShader:`
   varying vec3 N,P,local,tint;
   #ifndef MELON
   attribute vec3 paint;
   #endif
   void main(){
    local=position;
    N=normalMatrix*normal;
    P=(modelViewMatrix*vec4(position,1.)).xyz;
    #ifndef MELON
    tint=paint;
    #endif
    gl_Position=projectionMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   varying vec3 N,P,local,tint;
   uniform float flash;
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
    col=mix(col,vec3(4.2,.078,.018),cracks)+vec3(1.5,.65,.21)*flash;
    gl_FragColor=vec4(col,1.);
   }`
 })
}

function melon(root,mat,flash){
 const group=new T.Group()
 root.add(group)
 const skin=glaze(flash,true)
 group.add(new T.Mesh(new T.SphereGeometry(1,72,44),skin))
 const leaf=sculpture()
 leaf.curl([[0,.95,0],[0,1.12,0],[.14,1.18,.04],[.31,1.12,.04]],.045,jade)
 leaf.curl([[0,1.06,0],[-.24,1.17,.04],[-.31,1.065,.055],[-.22,1.058,.045],[-.235,1.12,.05],[-.29,1.08,.06]],.014,lime)
 for(let i=0;i<3;i++){
  const h=i*.12
  leaf.leaf([[.20,1.15,.02],[.44,1.16-h*.32,.04],[.6,1.18-h,.14],[.69-.37*h,1.14-h,.28]],.126,[0,1,-1],jade,lime)
 }
 group.add(new T.Mesh(leaf.geometry(),mat))
 const diamond=new T.OctahedronGeometry(1)
 const pips=Array.from({length:3},()=>{
  const m=new T.Mesh(diamond,new T.MeshBasicMaterial())
  root.add(m)
  return m
 })
 return {group,skin,pips}
}

// Layers of pink bracts fold into the brow, snout and long green crest.
function pitaya(root,mat,models){
 const head=sculpture()
 const cranial=rose.map(n=>n*.84)
 head.oval([0,.05,-.19],[.78,.71,.94],cranial)
 head.oval([0,-.24,.35],[.53,.41,.74],rose)
 head.oval([0,-.54,.76],[.37,.12,.46],crimson)
 head.oval([0,-.50,.79],[.39,.077,.45],ink)
 head.oval([0,-.35,.76],[.4,.202,.54],rose)
 head.leaf([[0,-.35,.99],[0,.48,.34],[0,.97,-.4],[0,1.36,-1.09]],.29,[1,0,0])
 for(const a of [-1,1]){
  // Swept horns and overlapping scales outline the silhouette.
  for(let i=0;i<6;i++){
   const f=i/5
   head.leaf([[a*.22,.32-.46*f,.46],[a*(.33+.44*f),.58-.69*f,.21],
    [a*(.53+.52*f),.93-1.37*f,-.39],[a*(.82+.39*f),1.34-1.97*f,-1.14+.48*f]],
    .245,[1-f,a*f,.35],i%2?crimson:rose)
  }
  head.leaf([[a*.12,.12,.74],[a*.28,.62,.49],[a*.48,.84,.23],[a*.61,1.18,-.13]],.151,[1,-.13*a,0],rose,lime)
  // Deep sockets, glowing amber irises and slitted pupils.
  const roll=.49*a,yaw=.62*a
  head.oval([a*.442,.025,.548],[.31,.156,.17],ink,roll,yaw)
  head.oval([a*.478,.027,.625],[.222,.104,.123],[5.2,.94,.021],roll,yaw)
  head.oval([a*.506,.025,.721],[.034,.105,.034],ink,0,yaw)
  head.oval([a*.546,.064,.719],[.031,.031,.032],[6,5,2])
  head.leaf([[a*.10,-.12,.84],[a*.42,.241,.73],[a*.69,.445,.36],[a*1.07,.74,.22]],.13,[-a*.86,.55,.24],crimson,rose)
  head.leaf([[a*.18,-.29,.92],[a*.51,-.152,.71],[a*.84,.03,.48],[a*1.22,.37,.01]],.135,[-a*.32,1,-.19],rose,lime)
  head.leaf([[a*.15,-.47,1],[a*.52,-.32,.56],[a*.82,-.21,.35],[a*1.11,-.039,-.41]],.116,[-a*.31,1,-.22],crimson,lime)
  head.oval([a*.184,-.28,1.175],[.096,.078,.129],crimson,0,yaw*.6)
  head.oval([a*.212,-.254,1.268],[.038,.037,.036],ink)
  head.curl([[a*.26,-.375,1.01],[a*.57,-.34,1.19],[a*.97,-.47,1.06],[a*1.30,-.43,.81],
   [a*1.57,-.06,.55],[a*1.38,.04,.61],[a*1.39,-.12,.58]],.045,lime)
  head.curl([[a*.18,-.5,1.11],[a*.42,-.57,.89],[a*.71,-.43,.55],[a*1.06,-.39,.31]],.046,greenGold)
  head.leaf([[a*.12,-.58,.86],[a*.21,-.71,.8],[a*.19,-.81,.69],[a*.08,-.912,.42]],.114,[1,0,0],rose,lime)
 }
 const skull=new T.Mesh(head.geometry(),mat)
 root.add(skull)
 const body=Array.from({length:13},(_,i)=>{
  const part=models.make(4,i===0?-1:i===1?1:0)
  root.add(part)
  return part
 })
 const projectile=models.make(4)
 root.add(projectile)
 const lamps=Array.from({length:3},()=>{
  const lamp=new T.Group()
  const trim=sculpture()
  for(let j=-1;j<=1;j+=2){
   trim.oval([0,j*.27,0],[.115,.042,.115],ink)
   trim.oval([0,j*.254,0],[.13,.023,.13],gold)
  }
  for(let j=-3;j<=3;j++){
   const w=.189*sqrt(1-(j/4.5)**2)
   trim.oval([0,j*.063,0],[w,.004,w],crimson)
  }
  trim.oval([0,-.345,0],[.03,.08,.03],rose)
  const bulb=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshBasicMaterial())
  bulb.scale.set(.186,.285,.186)
  lamp.add(bulb,new T.Mesh(trim.geometry(),mat))
  root.add(lamp)
  return {lamp,bulb}
 })
 return {skull,body,projectile,lamps}
}
const greenGold=[.91,.67,.062]

function splash(root){
 const ripple=new T.Mesh(new T.PlaneGeometry(1,1,256,14),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{radius:{value:1},age:{value:0}},
  vertexShader:`
   uniform float radius,age;
   varying float phase,level,span;
   void main(){
    float a=uv.x*6.283185;
    float h=uv.y*2.-1.;
    span=h;
    level=pow(.5+.5*cos(h*3.14159),1.7);
    float r=radius+h*.31+.07*level+.033*sin(a*16.+age*7.)+.029*sin(a*22.-age*12.);
    float height=(.23+.077*exp(-age*4.))*(1.+.32*sin(a*14.+age*17.)+.11*cos(a*35.));
    phase=a;
    vec3 q=vec3(r*sin(a),.016+height*level,r*cos(a));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
   }`,
  fragmentShader:`
   uniform float age;
   varying float phase,level,span;
   void main(){
    float sparkle=sin(86.*phase+age*17.+level*7.)*cos(157.*phase+age*23.+level*4.);
    float crest=smoothstep(.84,.998,level+.20*sparkle);
    float line=abs(span-.68+.037*sin(phase*31.+age*17.)+.035*sparkle);
    float glint=1.-smoothstep(.009,.049,line);
    vec3 color=mix(vec3(.025,.095,.19),vec3(.31,.73,1.22),level);
    color+=vec3(.39,.71,.89)*smoothstep(.24,.9,sparkle)*level;
    color+=vec3(3.45,1.28,.28)*(crest+glint);
    float opacity=.67*level+.35*crest+.6*glint;
    gl_FragColor=vec4(color,(1.-smoothstep(.84,1.,age))*opacity);
   }`
 }))
 ripple.frustumCulled=false
 ripple.renderOrder=13
 root.add(ripple)
 return ripple
}

function halo(root){
 const circle=new T.Mesh(new T.PlaneGeometry(2.15,2.15),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{p:{value:0}},
  vertexShader:`
   varying vec2 U;
   void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 U;
   uniform float p;
   void main(){
    float r=length(U);
    float d=abs(r-.9);
    float arc=atan(U.y,U.x);
    float pulse=.84+.16*sin(4.*arc-p*9.);
    float k=exp(-d*19.)*.45+(1.-smoothstep(.006,.023,d))*1.9;
    k+=(1.-smoothstep(.001,.006,abs(r-.962)))*.35;
    gl_FragColor=vec4(vec3(1.95,.88,.11)*k*pulse,1.);
   }`
 }))
 circle.renderOrder=14
 root.add(circle)
 return circle
}

export function guardians({scene,camera},models){
 const root=new T.Group(),summer=new T.Group(),sky=new T.Group()
 root.add(summer,sky)
 root.visible=false
 scene.add(root)
 const flash={value:0},mat=glaze(flash,false)
 const {group,skin,pips}=melon(summer,mat,flash)
 const {skull,body,projectile,lamps}=pitaya(sky,mat,models)
 const ring=halo(root),ripple=splash(summer)
 const beads=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),132)
 beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
 beads.frustumCulled=false
 const bead=new T.Object3D(),tone=new T.Color()
 for(let i=0;i<beads.count;i++){
  if(i%4===0)tone.setRGB(2.7,1.19,.23)
  else tone.setRGB(.68,1.28,1.78)
  beads.setColorAt(i,tone)
 }
 summer.add(beads)
 function update(state,player){
  root.visible=!!state
  if(!state)return
  const {kind,hp,phase,p,signal,age:t}=state
  const dragon=kind==='dragon',warn=phase==='warn',wave=phase==='wave'
  const strike=phase==='strike',hit=phase==='hit',win=phase==='win'
  const intro=phase==='intro'?1-smooth(p):0
  const appear=(1-intro)*(win?1-smooth(p*2.6):1)
  const aspect=camera.aspect,view=Math.tan(camera.fov*PI/360)/.75
  const scale=min(1.07,view,view*min(1,aspect/.73))
  const width=min(1,aspect*.97*view)
  const turn=heading(player.s)
  root.position.copy(camera.position);root.position.y=0;root.rotation.y=-turn
  // Keep the guardian in the open lane even if a player arrived on the shoulder.
  const local=point(player.s+4.5,0).sub(root.position)
  const lane=(local.x*cos(turn)+local.z*sin(turn))
  const x=lane*(.17+.52*smooth((abs(lane)-.57)/1.75))*min(1,aspect)
  sky.visible=dragon;summer.visible=!dragon
  ring.visible=strike&&p>=.25&&p<=.88
  ring.material.uniforms.p.value=p
  flash.value=(hit||win)?(1-smooth(p*4))*.74:0
  if(!dragon){
   const approach=strike?smooth(p*3.5):hit?1-smooth(p*2):win?1:0
   const leap=warn?sin(PI*p):0
   const settle=wave?sin(p*23)*Math.exp(-p*12):0
   const dist=4.43+3.6*intro-1.48*approach
   const radius=1.21*scale,stretch=1+.11*leap-.22*settle
   const base=max(1.53-radius,0)*.34
   const y=radius*stretch+base+.69*leap+intro*1.63+approach*(1.62-radius-base)
   const sx=x*(1-.64*approach)
   group.position.set(sx,y,-dist)
   group.scale.set(radius/stretch,radius*stretch,radius)
   group.scale.multiplyScalar(appear)
   group.rotation.set(.075*sin(2*t)-.11*leap,-.05*sin(t)-Math.atan2(sx,dist),-.035*cos(t*3)+intro*2.6+(hit?.4*sin(PI*p*2)*(1-p):0))
   skin.uniforms.damage.value=3-hp
   for(let i=0;i<3;i++){
    const m=pips[i],lit=i<hp
    m.visible=!win&&approach<.1
    m.position.set(x+(i-1)*.36*scale,1.6+1.52*scale+.04*sin(t*3+i)+.41*leap,-4.1)
    m.scale.setScalar((lit?.139:.092)*scale*appear)
    m.rotation.y=t*1.8+i
    if(lit)m.material.color.setRGB(3.8,1.69,.09)
    else m.material.color.setRGB(.16,.076,.03)
   }
   if(ring.visible){
    ring.position.copy(group.position)
    ring.scale.setScalar(radius*(1.32-.20*p))
   }
   ripple.visible=beads.visible=wave
   if(wave){
    // The leading crest crosses the player's feet on the gameplay sample.
    const r=mix(radius*.9,Math.hypot(sx,dist),p/.72)
    ripple.position.set(sx,0,-dist)
    ripple.material.uniforms.radius.value=r
    ripple.material.uniforms.age.value=p
    for(let i=0;i<beads.count;i++){
     const a=i*2.399963
     const q=(p*3+(i*.234)%1)%1
     const d=r+.36*sin(i*12)+.29*q
     bead.position.set(sx+d*sin(a),.035+q*(1-q)*(1.1+1.4*(.5+.5*cos(i*13))+.98*(1-p)),d*cos(a)-dist)
     const size=.024*(.65+.4*cos(i))*sin(PI*q)*(1-smooth((p-.74)*4))
     bead.scale.set(size,2.35*size,size)
     bead.rotation.set(cos(a)*(q-.5),0,-sin(a)*(q-.5))
     bead.updateMatrix()
     beads.setMatrixAt(i,bead.matrix)
    }
    beads.instanceMatrix.needsUpdate=true
   }
   return
  }

  const z=4.75+intro*4.2
  const lift=win?smooth(p)*6:0
  const faceX=x-width*(1.26+.26*cos(t*1.47)+.42*intro)
  const faceY=1.6+scale*(.27+.225*sin(2.3*t))+.47*intro+lift
  skull.position.set(faceX,faceY,-z)
  skull.rotation.set(.01+.09*cos(2.3*t),-.015+.18*sin(t*1.47),.14*sin(t*.98))
  skull.scale.setScalar(.94*scale*(1-.4*intro)*(1-smooth(lift*.31)))
  for(let i=0;i<body.length;i++){
   const segment=body[i],k=i+1
   const w=1-.047*k
   const dx=width*(.71*sin(k*.48+t*1.21)+3.98*sin(k*.226))
   segment.position.set(faceX+dx,faceY+.56*sin(k*.75+t*2.3)+.092*k,-z-.38-.48*k)
   segment.rotation.set(.28*sin(t+k),i===0?-1.42:i===1?1.58:.34*sin(t+k),i<2?-.29:-1.03+.31*cos(1.4*t+k))
   segment.scale.setScalar(.665*scale*w*(1-.73*intro)*(1-smooth((p*2.1-.061*k)*(win?1:0))))
  }
  lamps.forEach(({lamp,bulb},i)=>{
   const active=i===signal
   lamp.position.set(x+(i-1)*.71*scale,1.58+1.62*scale+.04*sin(t*2+i),-4.16)
   lamp.visible=!win
   lamp.rotation.z=.12*sin(2.46*t+i)
   lamp.scale.setScalar(scale*appear*(active?1.30:1))
   if(active)bulb.material.color.setRGB(6,2.82,.28)
   else bulb.material.color.setRGB(.66,.028,.007)
  })
  projectile.visible=strike
  if(strike){
   const k=1-smooth(p*2.24)
   projectile.position.set(mix(x*.27,faceX,k),mix(1.60,faceY,k)+.12*sin(PI*p),-mix(1.72,z-.71,(1-p)**1.2))
   projectile.rotation.set(p*4.24,2.5*p,.57)
   projectile.scale.setScalar((.58+.12*sin(PI*p))*scale*smooth(p*5))
   ring.position.copy(projectile.position)
   ring.scale.setScalar(.96*scale)
  }
 }
 return {update}
}
