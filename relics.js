import * as T from 'three'

const {sin,cos,PI,max,min}=Math
const P=(...v)=>new T.Vector3(...v),tau=PI*2
const gold=[1,.53,.093],bronze=[.46,.131,.017],ivory=[1,.76,.33],jade=[.008,.221,.121],
 red=[.62,.021,.014],dark=[.013,.007,.015],mint=[.14,2.37,1.42]

// The upper half of one atlas is painted on a flat sheet before pleating it.
// The lower half wraps seamlessly around the lantern-red barrel.
function atlas(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const c=canvas.getContext('2d')
 const pearl='#fff9dd',metal='#edbd59',ink='#153640'
 const path=(d,fill,edge,w=2)=>{
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
 }
 const dot=(x,y,r,color)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 const flower=(x,y,r,color)=>{
  c.save();c.translate(x,y);c.scale(r/30,r/30)
  for(let i=0;i<5;i++){
   c.rotate(tau/5)
   path('M0 -2Q-20 -20 -5 -30L0 -25L5 -30Q20 -20 0 -2',color,metal,1)
   path('M0 -2L0 -14',0,'#b26a29',1.5);dot(0,-14,2,metal)
  }
  dot(0,0,6,metal);c.restore()
 }
 const green=c.createRadialGradient(512,530,124,512,530,570)
 green.addColorStop(0,'#69df9a');green.addColorStop(.6,'#159559');green.addColorStop(1,'#005838')
 c.fillStyle=green;c.fillRect(0,0,1024,512)
 for(let i=0;i<4;i++){
  c.save();c.translate(758+i*79,242-i*56)
  path('M-12 86C-117 50 179 12 37 -44C117 21 -123 5 -114 64Q-104 91 -12 86','#fff0b7a8',pearl,3)
  path('M-38 78C-127 44 116 3 42 -38',0,metal,3)
  c.restore()
 }
 path('M93 350Q193 349 266 266L225 311Q284 269 325 281Q264 283 195 351L65 402','#753122',metal,4)
 for(const [x,y,r] of [[144,335,36],[178,288,28],[234,310,17],[276,246,22],[235,238,13],[322,284,17]])flower(x,y,r,pearl)
 // Black tail feathers, white primaries, a curved neck and the red crown.
 c.save();c.translate(12,-18)
 path('M551 216L682 307M576 213L702 293',0,ink,5)
 for(let i=0;i<7;i++){
  c.save();c.translate(558,207);c.rotate(i*.102)
  path('M-35 -10Q84 -66 118 -24Q75 -32 22 24',ink,metal,2);c.restore()
 }
 path('M541 173C440 200 529 79 390 108C470 99 414 255 563 232Q621 201 541 173',pearl,metal,4)
 path('M401 110Q437 109 454 153T502 188Q465 178 446 151T401 110',ink)
 path('M536 198Q614 187 577 96Q598 42 710 23L650 158L579 213',pearl,metal,4)
 const wing='M0 0C-27 -5 -65 -29 -92 -61Q-82 -29 -20 14L0 11'
 for(let i=0;i<11;i++){
  c.save();c.translate(570+i*1.6,106+i*8);c.rotate(-4.19+.084*i);c.scale(1.48-.032*i,.92)
  path(wing,pearl,metal,2);c.restore()
 }
 path('M567 199Q430 152 352 194L303 196Q367 256 537 219',pearl,metal,4)
 for(let i=0;i<15;i++){
  c.save();c.translate(370+12*i,187+.087*(i-4)**2);c.rotate(-1.03-.074*i)
  c.scale(1.05-i*.042,.89);path(wing,pearl,metal,2);c.restore()
 }
 path('M404 112L314 68L396 100','#ffbd31',ink,3)
 path('M395 102Q413 84 465 126Q427 100 395 102','#d04329')
 dot(412,106,5,ink);c.restore()
 const lacquer=c.createLinearGradient(0,512,0,1024)
 lacquer.addColorStop(0,'#78050b');lacquer.addColorStop(.5,'#d31d24');lacquer.addColorStop(1,'#74090b')
 c.fillStyle=lacquer;c.fillRect(0,512,1024,512)
 for(let j=0;j<4;j++){
  c.save();c.translate(j*256,512)
  for(let i=0;i<2;i++){
   c.save();c.translate(108,i?455:50);if(i)c.rotate(PI)
   path('M-144 0Q-119 92 -65 46C-79 202 71 211 64 126Q156 164 161 21L128 -16','#b6661b',metal,6)
   path('M-104 12Q-65 48 -43 10C-99 148 65 215 37 100C21 51 -26 95 1 112Q21 123 13 108 M61 102Q128 103 133 25',0,'#ffdc71',5)
   c.restore()
  }
  path('M64 158Q164 242 115 389M126 310L213 247',0,metal,4)
  flower(112,212,59,'#ffaf99');flower(65,296,32,'#ffd4b4');flower(191,254,33,pearl)
  c.restore()
 }
 let seed=17
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<2600;i++)dot(random()*1024,random()*1024,random()*2.23,'#ffe0a364')
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
function paintMaterial(mat){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{...mat.uniforms,paint:{value:atlas()}},
  vertexShader:`
  varying vec2 UV;
  varying vec3 N,V;
  void main(){
    UV=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    N=normalMatrix*normal;
    V=-p.xyz;
    gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`
  varying vec2 UV;
  varying vec3 N,V;
  uniform sampler2D paint,noiseMap;
  uniform float pulse,time,storm;
  void main(){
    vec3 v=normalize(V),n=normalize(N);
    if(dot(v,n)<0.)n=-n;
    vec3 color=texture2D(paint,UV).rgb;
    float paper=step(.5,UV.y),leaf=smoothstep(.19,.64,color.r);
    float dust=texture2D(noiseMap,UV*2.).g;
    float line=sin(UV.x*14.-UV.y*5.+1.7*time);
    vec3 key=normalize(vec3(-.7,.67,.58));
    vec3 finish=color*(.53+.62*dot(n,key)+.09*storm+.16*dust);
    finish+=color*max(.0,line)*(.22+.68*pulse)*(.4+leaf);
    finish+=vec3(1.,.85,.61)*pow(max(0.,dot(reflect(-v,n),key)),29.)*(.42-.32*paper+.13*leaf);
    finish+=vec3(.56,.91,1.)*pow(1.-dot(n,v),3.)*.26;
    gl_FragColor=vec4(finish,1.);
  }`
 })
}

function fan(craft,mat,paint){
 const {band,bead,line,finish}=craft()
 const vertices=[],uv=[],beats=12
 const spoke=(i,r,z=0)=>{
  const a=1.115*(i/beats-1)
  return P(sin(a)*r,cos(a)*r,z+(i%2?-.026:.009)*r/.39)
 }
 for(let i=0;i<2*beats;i++){
  for(const [k,r] of [[i,.141],[i+1,.141],[i+1,.39],[i,.141],[i+1,.39],[i,.39]]){
   const p=spoke(k,r)
   vertices.push(...p);uv.push(.5+p.x/.78,.5+p.y/.78)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals()
 for(let i=0;i<=beats*2;i+=2){
  const outside=i===0||i===beats*2
  line([P(0,0,-.008),spoke(i,.06),spoke(i,.143),spoke(i,.171)],outside?.008:.005,gold)
  line([spoke(i,.14,.001),spoke(i,.25,.001),spoke(i,.39,.001)],outside?.005:.00085,outside?ivory:jade,outside?0:1)
  bead(...spoke(i,.161,.003),.004,.004,.004,ivory,0)
 }
 for(let i=0;i<beats*2;i++)for(const r of [.143,.39]){
  const a=spoke(i,r),b=spoke(i+1,r)
  line([a,a.clone().lerp(b,.5),b],r<.2?.0027:.0033,gold,0,false,2)
 }
 band(-.012,.032,.054,bronze)
 band(-.032,.035,.012,gold)
 bead(0,0,0,.042,.042,.025,gold,0)
 bead(0,0,.021,.032,.032,.013,jade,1)
 bead(0,0,.033,.014,.014,.008,mint,3)
 for(let i=0;i<8;i++)bead(.022*sin(i*PI/4),.022*cos(i*PI/4),.03,.003,.003,.004,ivory,0)
 const group=new T.Group()
 group.add(new T.Mesh(finish(),mat),new T.Mesh(geo,paint))
 return group
}

function mallet(craft,mat,paint){
 const {add,band,bead,line,finish}=craft()
 const y=.265
 const shell=new T.Group()
 // The painted surface tapers towards the two gilded drum heads.
 const shape=Array.from({length:13},(_,i)=>new T.Vector2(.135+.014*sin(i*PI/12),(i-6)*.021))
 const drum=new T.LatheGeometry(shape,52,0,tau)
 const uv=drum.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,.02+.46*uv.getY(i))
 shell.add(new T.Mesh(drum.rotateX(PI/2),paint))
 const face=(z,r,h,color,kind=0)=>add(new T.CylinderGeometry(r,r,h,48).rotateX(PI/2),color,kind,0,0,z)
 for(const dir of [-1,1]){
  face(dir*.122,.14,.033,gold)
  face(dir*.137,.142,.007,ivory)
  face(dir*.14,.131,.013,bronze)
  face(dir*.15,.128,.009,gold)
  face(dir*.155,.117,.006,dark,2)
  for(let i=0;i<20;i++){
   const x=.139*sin(tau*i/20),h=.139*cos(tau*i/20)
   bead(x,h,dir*.121,.005,.005,.005,bronze,0)
  }
  // Three interlocking lacquer swirls on each end.
  for(let i=0;i<3;i++){
   const spiral=new T.Shape()
   spiral.moveTo(0,.105)
   spiral.bezierCurveTo(.064,.105,.109,.055,.109,-.006)
   spiral.bezierCurveTo(.093,.062,.058,.065,.033,.037)
   spiral.bezierCurveTo(-.018,-.012,-.069,.102,0,.105)
   const seal=new T.ExtrudeGeometry(spiral,{depth:.003,bevelThickness:.001,bevelSize:.001,bevelSegments:1})
   add(seal.rotateZ(tau*i/3),gold,1,0,0,.16*dir)
  }
  bead(0,0,.167*dir,.012,.012,.004,ivory,0)
 }
 shell.add(new T.Mesh(finish(),mat))
 shell.rotation.y=.64;shell.position.y=y
 const stock=craft()
 stock.band(.058,.027,.17,red,2)
 for(let i=0;i<8;i++)stock.band(.006+.013*i,.028,.005,i%3?bronze:gold)
 stock.band(.101,.034,.02,dark,1)
 stock.band(.118,.068,.019,gold,0,.045)
 stock.band(.125,.069,.011,bronze)
 stock.band(-.019,.033,.014,gold)
 stock.band(.411,.061,.012,gold)
 stock.band(.424,.044,.022,bronze,0,.037)
 stock.band(.439,.053,.009,ivory)
 for(let i=0;i<5;i++){
  const a=i*tau/5
  stock.bead(.032*sin(a),.468+.032*cos(a),0,.026,.03,.025,gold,0)
  stock.bead(.032*sin(a),.468+.032*cos(a),.01,.02,.021,.024,red,1)
 }
 stock.bead(0,.468,.023,.017,.017,.017,ivory,0)
 const cords=craft()
 for(const s of [-1,1]){
  const x=s===-1?-.073:-.112,h=s===-1?-.031:.018
  cords.line([P(0,.01,0),P(x*.38,.027,.01),P(x*.75,.031,.014),P(x,h,.014)],.004,red,2)
  cords.bead(x,h,.014,.013,.014,.013,gold,0)
  cords.add(new T.CylinderGeometry(.011,.023,.076,16),red,2,x,h-.052,.014)
  for(let i=0;i<10;i++){
   const a=i*tau/10
   cords.line([.01,.016,.022].map((r,j)=>P(x+r*sin(a),h-.014-j*.04,.014+r*cos(a))),.0025,i%2?red:bronze,2)
  }
 }
 const silks=new T.Mesh(cords.finish(),mat)
 silks.position.set(-.016,.076,0)
 const group=new T.Group()
 group.add(shell,new T.Mesh(stock.finish(),mat),silks)
 return {group,silks}
}

// Additive, camera-facing ribbons. The paired jade arcs move smoothly while
// the forked discharge takes short, angular steps around the brass drum.
function aura(mat){
 const geo=new T.BufferGeometry(),n=68,positions=new T.BufferAttribute(new Float32Array((n+1)*12),3)
 const uv=[],indices=[]
 for(let i=0;i<=n;i++)for(let k=0;k<2;k++){
  const j=4*i+k*2
  uv.push(i/n,0,i/n,1)
  if(i)indices.push(j-4,j-3,j,j,j-3,j+1)
 }
 positions.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',positions)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
 const mode={value:2}
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{mode,pulse:mat.uniforms.pulse},transparent:true,side:T.DoubleSide,
  depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true,
  vertexShader:`varying vec2 U;
   void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 U;uniform float pulse,mode;
   void main(){
    float q=abs(2.*U.y-1.);
    float thin=exp(-23.*q)*3.+.47*exp(-4.*q);
    vec3 rgb=mix(vec3(.12,1.95,1.02),vec3(2.3,1.3,.19),step(2.5,mode));
    gl_FragColor=vec4(rgb*thin*sin(3.14159*U.x)*(.9+pulse),1.);
   }`
 }))
 mesh.frustumCulled=false
 function update(id,t,charged){
  const fan=id===2
  mesh.visible=fan||charged
  if(!mesh.visible)return
  mode.value=id
  const tick=Math.floor(t*9)
  for(let i=0;i<=n;i++)for(let k=0;k<2;k++){
   const u=i/n,j=4*i+k*2,a=u*4.2+k*PI+t*(fan?2.6:4.1)
   const noise=fan?0:.022*sin(12.78*tick+31*k+i*4.029)+.019*sin(i*1.14+tick)
   const y=fan?.106+.017*cos(2*a)+.044*sin(a):.265
   const x=cos(a),b=sin(a)
   if(fan){
    positions.setXYZ(j,.325*x,y-.014,.079*b+.036)
    positions.setXYZ(j+1,.325*x,y+.014,.079*b+.036)
   }else{
    const r=.244+noise+.008*cos(i*7.36),z=.062+.11*sin(a*1.7)
    positions.setXYZ(j,(r-.024)*x,y+(r-.024)*b,z)
    positions.setXYZ(j+1,(r+.024)*x,y+(r+.024)*b,z)
   }
  }
  positions.needsUpdate=true
 }
 return {mesh,update}
}

// Phase, wrist x/y, tilt, forward pitch, depth and roll.
// A fluttering cross-cut for the fan and a heavier overhead beat for thunder.
const open=[0,.51,-.482,.29,.25,.681,-.29]
const sweep=[
 open,[.156,.71,-.41,.89,.63,.67,-1.15],[.25,.43,-.32,.28,.18,.635,-.67],
 [.35,.073,-.28,-.35,.17,.601,.25],[.533,-.295,-.394,-1.16,.4,.684,1.01],
 [.76,.29,-.75,.05,.68,.651,-.58],[1,...open.slice(1)]
]
const back=[
 open,[.131,.011,-.555,-1.4,.26,.644,.54],[.217,-.289,-.45,-.43,.35,.644,1.12],
 [.35,-.041,-.26,.29,.13,.61,-.32],[.556,.633,-.27,.96,.55,.65,-1.22],
 [.792,.636,-.538,1.145,.43,.695,-.95],[1,...open.slice(1)]
]
const rest=[0,.509,-.498,.302,.26,.656,-.28]
const thunder=[
 rest,[.167,.555,.187,.334,.09,.549,-1.073],[.27,.268,.097,-.39,.398,.647,-.97],
 [.362,.022,-.328,-.28,.43,.649,-.517],[.504,-.081,-.756,-.797,.876,.623,-.6],
 [.598,-.061,-.702,-.621,.827,.606,-.64],[.882,.534,-.593,.372,.45,.663,-1.321],
 [1,...rest.slice(1)]
]
export function makeRelics(craft,mat){
 const paint=paintMaterial(mat),group=new T.Group()
 const wind=fan(craft,mat,paint),drum=mallet(craft,mat,paint),glow=aura(mat)
 group.add(wind,drum.group,glow.mesh)
 function update(id,t,phase,narrow,draw,motion,charged){
  group.visible=id!==1
  if(!group.visible)return
  const jade=wind.visible=id===2
  drum.group.visible=!jade
  group.scale.setScalar((jade?.91:.93)-narrow*(jade?.41:.40))
  const flutter=phase>0?sin(min(1,phase)*PI):0
  wind.scale.x=(.935-narrow*.15)*(1-draw*.78-flutter*.19)
  drum.silks.rotation.z=-.34+.119*motion*sin(t*3)-.65*flutter
  glow.update(id,motion?t:0,charged&&mat.uniforms.sakura.value.z>0)
 }
 return {group,update,keys:(id,side)=>id===3?thunder:side===-1?back:sweep}
}
