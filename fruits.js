import * as T from 'three'

const {PI, sin, cos, exp, sqrt, min, max, abs, pow} = Math, TAU=PI*2
const V=(...a)=>new T.Vector3(...a)
const colors=[0xff304c,0xff911a,0xffc85a,0x9af322,0xff208f]
function sequence(seed){
 return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}

// A single atlas for each variety. The upper half wraps the skin. The two
// quarters below it contain a cross section and the veins of a young leaf.
function atlas(id){
 const rand=sequence(87123+id), c=document.createElement('canvas')
 c.width=c.height=768
 const g=c.getContext('2d',{alpha:false})
 g.scale(.75,.75)
 function spot(x,y,rx,ry,color,rotation=0){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,rotation,0,TAU);g.fill()
 }
 function stops(grad,rows){for(const [p,col] of rows)grad.addColorStop(p,col);return grad}
 const vertical=(...rows)=>stops(g.createLinearGradient(0,0,0,512),rows)
 const radial=(...rows)=>stops(g.createRadialGradient(0,0,0,0,0,240),rows)
 function line(x,y,X,Y,w,color){
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 const skin=[
  [[0,'#23491b'],[.23,'#7ad42a'],[.64,'#aee044'],[1,'#57821d']],
  [[0,'#ba6c02'],[.05,'#ffba14'],[.3,'#ff8c03'],[.75,'#ff7103'],[1,'#ffac13']],
  [[0,'#f9a319'],[.14,'#fe3624'],[.35,'#f80925'],[.77,'#cb0122'],[.93,'#ff5b22'],[1,'#6c2114']],
  [[0,'#735025'],[.18,'#b47c3f'],[.68,'#bf8d49'],[1,'#8e6034']],
  [[0,'#a82b3f'],[.16,'#ff527f'],[.68,'#fc0a71'],[1,'#bd1051']]
 ][id]
 g.fillStyle=vertical(...skin);g.fillRect(0,0,1024,512)
 if(id===0){
  // Ragged dark stripes converge on the blossom and stem poles.
  for(let i=-1;i<=10;i++){
   const x0=(i+.5)*102.4, seed=.93*i
   const wave=y=>x0+6*sin(y*.033+seed)+3*sin(y*.12+seed)+2*sin(y*.25)
   for(let j=0;j<3;j++){
    g.fillStyle=['#347e2d91','#1a7728','#085124'][j]
    g.beginPath()
    for(const s of [1,-1])for(let k=0;k<=256;k++){
     const y=s===1?k*2:512-k*2
     const w=27-j*7+7*sin(y*.042+i*4)+3*sin(y*.118+seed)+rand()*9
     g.lineTo(wave(y)+s*w,y)
    }
    g.closePath();g.fill()
   }
   for(let j=0;j<620;j++){
    const y=rand()*512
    spot(wave(y)+(rand()-.5)*95,y,rand()*4,rand()*6,rand()<.3?'#effe9438':'#2569105b')
   }
  }
 }else if(id===1){
  for(let i=0;i<6600;i++){
   const x=rand()*1024,y=rand()*512,w=rand()*1.65+.4
   spot(x,y+1,w+.45,w,'#ffe77d59');spot(x,y,w,w,'#b5390449')
  }
 }else if(id===2||id===4){
  for(let i=0;i<930;i++){
   const x=rand()*1024,y=rand()**2*512
   spot(x,y,rand()*4,rand()*97,rand()>.5?'#fff6720b':'#a001430e',.017)
  }
  for(let i=0;i<1300;i++){
   const x=rand()*1024,y=rand()*512,w=rand()**2*1.45+.25
   spot(x,y,w,w*.9,'#fff29777')
  }
 }else{
  for(let i=0;i<21000;i++){
   const x=rand()*1024,y=rand()*512
   line(x,y,x+6*rand()-3,y+1+rand()*8,rand()+.3,rand()<.5?'#fde08866':'#53231866')
  }
 }
 g.save()
 g.beginPath();g.rect(0,512,512,512);g.clip();g.translate(256,768)
 const pulp=[
  [[0,'#ff3655'],[.47,'#fa082d'],[.75,'#ff2f43'],[.81,'#ff6e6a'],[.86,'#ffedaa'],[.93,'#eaff98'],[.98,'#82c445'],[1,'#217724']],
  [[0,'#ffd779'],[.11,'#fff6bf'],[.14,'#ffaa09'],[.65,'#ff7400'],[.86,'#ffa013'],[.9,'#ffef92'],[.95,'#fff5b5'],[.968,'#ffae08'],[1,'#ff7103']],
  [[0,'#ebc97e'],[.24,'#fff1b8'],[.63,'#fff4c7'],[.93,'#ffe788'],[.962,'#ffb673'],[.974,'#f33d2b'],[1,'#c80422']],
  [[0,'#fff3b7'],[.2,'#fffaa8'],[.335,'#cbec47'],[.44,'#90c21d'],[.58,'#6dbd07'],[.9,'#bbf11a'],[.953,'#9fc30f'],[.976,'#dfd03e'],[1,'#835223']],
  [[0,'#ffefe6'],[.62,'#fff8ee'],[.84,'#ffd2d6'],[.903,'#ff6092'],[.942,'#ff0f66'],[1,'#bd0448']]
 ][id]
 g.fillStyle=radial(...pulp);g.fillRect(-256,-256,512,512)
 function seed(x,y,s,a){
  g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)
  spot(0,1,8,14,'#76141c52');spot(0,2,6.2,10.5,'#270d12')
  spot(-.4,0,5,9.5,'#13061a');spot(-2,-3,1.15,3.2,'#ffe6cb92',.17)
  g.restore()
 }
 if(id===0){
  for(let j=0;j<3;j++){
   g.rotate(TAU/3);g.beginPath();g.moveTo(0,0)
   g.bezierCurveTo(4,100,-55,142,-100,130)
   g.bezierCurveTo(-157,114,-82,39,-47,92)
   g.lineWidth=6;g.strokeStyle='#ffb58338';g.stroke()
   for(let i=0;i<6;i++){
    const a=(i+.45)*PI/9,r=136+rand()*22
    seed(r*sin(a),r*cos(a),.84+rand()*.25,-a+.3*rand())
   }
   for(let i=0;i<3;i++){
    const a=(i+.5)*PI/4.5,r=72+rand()*31
    seed(r*sin(a),r*cos(a),.68+rand()*.23,-a+.4)
   }
  }
 }else if(id===1){
  for(let i=0;i<10;i++){
   g.rotate(TAU/10)
   for(let j=0;j<138;j++){
    const r=35+rand()*170,a=rand()*.57+.026
    spot(r*sin(a),r*cos(a),rand()*3+.7,rand()*10+4,rand()>.3?'#ffec6d53':'#e04c002d',-a+rand()*.25)
   }
   const bent=rand()*10-5
   g.strokeStyle='#fff3af';g.lineWidth=5
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(bent,125,0,224);g.stroke()
   line(2,207,18,214,7,'#ffed96');line(-2,207,-18,214,7,'#ffed96')
  }
  spot(0,0,19,22,'#fff8be')
 }else if(id===2){
  for(const s of [-1,1]){
   g.beginPath();g.moveTo(s*8,-236);g.bezierCurveTo(s*-6,-146,s*88,-6,s*40,40)
   g.quadraticCurveTo(s*7,108,s*5,234);g.strokeStyle='#e6b5568c';g.lineWidth=3.5;g.stroke()
   spot(24*s,4,16,41,'#dc993f9d',s*.12)
   seed(22*s,-3,1.85,s*.16)
  }
 }else if(id===3){
  for(let i=0;i<130;i++){
   g.rotate(TAU/130)
   line(0,42,0,158+rand()*61,1+rand()*4,'#fdff9244')
   if(i%3===0){
    const r=96+rand()*31
    line(0,63,0,r+40,4,'#43870b75')
    seed(0,r,.48+rand()*.38,rand()*.26)
    if(rand()<.5)seed(5,r-22,.45,-.3)
   }
  }
  spot(0,0,48,52,'#fffbb3')
 }else{
  for(let i=0;i<278;i++){
   const a=rand()*TAU,r=sqrt(rand())*200
   seed(r*sin(a),r*cos(a),.33+.3*rand(),TAU*rand())
  }
 }
 for(let j=0;j<7600;j++){
  const x=rand()*480-240,y=rand()*480-240
  spot(x,y,rand()*1.5+.25,rand()*2+.5,rand()>.27?'#fffad53a':'#db400e17',x*.03)
 }
 g.restore()
 g.fillStyle='#ffffff';g.fillRect(512,512,512,512)
 g.translate(768,768)
 const green=stops(g.createLinearGradient(-208,0,208,0),[[0,'#c4fa3a'],[.48,'#5acc20'],[.5,'#c1fb60'],[.53,'#349421'],[1,'#85eb2d']])
 g.fillStyle=green;g.fillRect(-210,-240,420,480)
 for(let j=0;j<10;j++)for(const s of [-1,1]){
  const y=j*48-235
  g.strokeStyle='#edff8054';g.lineWidth=3;g.beginPath();g.moveTo(0,y)
  g.quadraticCurveTo(s*88,y+10,s*207,y+92);g.stroke()
 }
 const tex=new T.CanvasTexture(c)
 tex.flipY=false
 return tex
}

// Normal and thickness of a field of water beads. Shared across all peels.
function dew(){
 const side=256, data=new Uint8ClampedArray(side*side*4), rand=sequence(1894)
 for(let i=0;i<data.length;i+=4){
  data[i]=112+32*rand();data[i+1]=112+32*rand();data[i+2]=255*rand()
 }
 for(let i=0;i<160;i++){
  const r=1.3+pow(rand(),4)*6.2, x0=rand()*side,y0=rand()*side
  for(let x=Math.floor(x0-r);x<x0+r;x++)for(let y=Math.floor(y0-r);y<y0+r;y++){
   const dx=(x-x0)/r,dy=(y-y0)/r,d=dx*dx+dy*dy
   if(d>=1)continue
   const j=4*((x&255)+side*(y&255))
   data[j]=128+108*dx;data[j+1]=128+108*dy
   data[j+2]=135+108*dy;data[j+3]=255*min(1,(1-d)*3)
  }
 }
 const tex=new T.DataTexture(new Uint8Array(data.buffer),side,side)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

function shape(id,a,b){
 const y=cos(b), r=sin(b), h=cos(5*a+.23)
 let width=1,height=y
 if(id===0){width=.96;height*=1.08}
 if(id===1){
  width=1+.011*cos(10*a)*r
  height=y*(.865-.113*exp(-22*r*r))
 }
 if(id===2){
  width=1+.149*y+.033*h*(.35+y*y)
  height=y*(.995-.24*exp(-11*r*r)+.055*r*h*y*y)
 }
 if(id===3){width=.89;height*=1.105}
 if(id===4){width=.86-.09*y;height*=1.09}
 const x=r*sin(a)*width,z=r*cos(a)*width
 return id===1||id===3?V(height,-x,z):V(x,height,z)
}

function geometry(id,part){
 const pos=[],norm=[],uv=[],shade=[],index=[]
 const wax=[.71,.63,1,.1,.75][id]
 const white=[.521,.76]
 function sheet(nx,ny,point,flip=false){
  const start=pos.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny
   const [p,tex=white,tint=[1,1,1],coat=.25,n]=point(u,v)
   pos.push(p.x,p.y,p.z);uv.push(...tex);shade.push(...tint,coat)
   if(n)norm.push(n.x,n.y,n.z)
   else norm.push(0,0,0)
   if(i&&j){
    const d=start+j*(nx+1)+i,c=d-1,b=d-nx-1,a=b-1
    if(flip)index.push(a,c,b,b,c,d)
    else index.push(a,b,c,b,d,c)
   }
  }
 }
 const axial=id===1||id===3
 sheet(part&&!axial?32:64,part&&axial?16:32,(u,v)=>{
  const s=part&&!axial?(u+(part<0?1:0))*.5:u
  const t=part&&axial?(v+(part<0?1:0))*.5:v
  const a=TAU*s,b=PI*t,e=.001,k=max(e,min(PI-e,b))
  const da=shape(id,a+e,k).sub(shape(id,a-e,k))
  const db=shape(id,a,k+e).sub(shape(id,a,k-e))
  const ao=id===2||id===1?1-.72*exp(-35*sin(b)**2):1
  return [shape(id,a,b),[s,.004+.492*t],[ao,ao,ao],wax,db.cross(da).normalize()]
 },true)
 if(part){
  // Reuse the exact meridian of the peel, including the apple's dimples.
  sheet(64,4,(u,v)=>{
   const a=TAU*u,r=[0,.55,.92,.985,1][v*4]
   const p=(axial?shape(id,a-PI*.5,PI*.5):shape(id,a<=PI?0:PI,a<=PI?a:TAU-a)).multiplyScalar(r)
   p.x=0
   const n=V(-part,p.y*(r**64*.6+.045),p.z*(r**64*.6+.045)).normalize()
   return [p,[.25+sin(a)*r*.234375,.75-cos(a)*r*.234375],[1.08,1.07,1],-.56,n]
  },part<0)
 }
 if(id===1||id===2){
  const apple=id===2
  const orient=(x,y,z)=>apple?V(x,y,z):V(y,-x,z)
  if(part>=0){
   // Stalk leans toward the longer leaf.
   const start=apple ? .70 : .71
   sheet(10,5,(u,v)=>{
    const radius=(apple ? .056 : .066)*(1-.4*v)
    const x=(apple ? .061 : .005)+.10*v*v+radius*sin(u*TAU)
    const y=start+(apple ? .475 : .261)*v
    return [orient(x,y,.04*v+radius*cos(u*TAU)),white,apple?[.24,.072,.015]:[.125,.32,.013],.1]
   })
   sheet(10,1,(u,v)=>[orient((apple ? .161 : .105)+.034*v*sin(TAU*u),apple?1.175:.971,.04+.034*v*cos(TAU*u)),white,[.58,.24,.084],.1])
  }
  function leaf(angle,L,W,dy){
   const turn=cos(angle),s=sin(angle)
   sheet(8,16,(u,v)=>{
    const h=u*2-1, w=h*W*pow(sin(v*PI),.84)
    const x=(apple ? .11 : .038)+turn*L*v-s*w*.81
    const y=(apple?1.01:.89)+.14*sin(PI*v)+v*dy+.58*w+.36*abs(w)
    const z=.023+s*L*v+turn*w*.81
    const ao=.41+.59*min(1,v*3)
    return [orient(x,y,z),[.75+h*.199,.531+v*.44],[ao,ao,ao],.44]
   })
  }
  if(part>=0)leaf(.23,.76,.216,.12)
  if(part>=0&&apple)leaf(1.47,.52,.139,.113)
  if(part>=0&&!apple)leaf(PI+.41,.57,.17,.055)
 }
 if(id===3){
  // Short, fine hairs break up the smooth silhouette of a kiwi.
  const rand=sequence(672)
  for(let i=0;i<1300;i++){
   const a=TAU*rand(),b=Math.acos(1.96*rand()-.98)
   if(part&&part*cos(b)<0)continue
   const p=shape(id,a,b), tip=p.clone().multiplyScalar(1+.018*rand()+.011)
   tip.y+=rand()*.045-.024
   const side=V(0,cos(a),sin(a)).multiplyScalar(.007)
   const j=pos.length/3
   for(const q of [p.clone().sub(side),p.add(side),tip]){
    pos.push(q.x,q.y,q.z);uv.push(...white);shade.push(.52,.28,.08,.05)
    norm.push(p.x,p.y,p.z)
   }
   index.push(j,j+1,j+2)
  }
  for(const sign of [-1,1])if(!part||sign===part){
   sheet(14,3,(u,v)=>{
    const r=(.19+.027*cos(u*TAU*7))*v
    return [V(sign*(1.108-.006*v+.019*sin(PI*v)),r*sin(u*TAU),r*cos(u*TAU)),white,[.165,.075,.022],.07]
   },sign<0)
  }
 }
 if(id===4){
  // Fleshy curled bracts, with younger green tips at the crown.
  for(let row=0;row<4;row++){
   const count=[6,8,8,6][row]
   for(let i=0;i<count;i++){
    const a=(i+(row%2 ? .35 : .65))*TAU/count
    if(part&&part*sin(a)<0)continue
    const b=2.61-row*.611+.035*sin(i*7+row)
    const ca=cos(a),sa=sin(a)
    sheet(6,9,(u,v)=>{
     const h=2*u-1, width=(row===3 ? .155 : .233)*pow(max(0,sin((v*.84+.16)*PI)),1.25)
     const p=shape(id,a+.1*v*v,b-(.47+.11*sin(i*11+row))*v)
     const puff=-.085+.135*sin(v*PI)+(.348+.11*cos(i*13+row))*v**2-.076*h*h*(1-v)
     p.x+=ca*h*width+sa*puff;p.z+=-sa*h*width+ca*puff
     if(p.x*sa<0)p.x=0
     p.y+=.072*v+.047*v**3*(row+1)
     const f=max(0,min(1,(v-.39)*2.25+.13*h*h))
     const red=(1-f)*1.12+.058*f+.34*sin(PI*f)
     const green=.02+f*.62
     return [p,white,[red,green,.178*(1-f)+.008],.61]
    })
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('shade',new T.Float32BufferAttribute(shade,4))
 g.computeVertexNormals()
 const attr=g.attributes.normal
 for(let i=0;i<norm.length;i+=3){
  if(norm[i]||norm[i+1]||norm[i+2])attr.setXYZ(i/3,norm[i],norm[i+1],norm[i+2])
 }
 return g
}

const vertexShader=`
attribute vec4 shade;
varying vec4 tint;
varying vec3 P,N;
varying vec2 U;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 P=p.xyz;N=normalMatrix*normal;
 U=uv;tint=shade;
 gl_Position=projectionMatrix*p;
}`

const fragmentShader=`
varying vec4 tint;
varying vec3 P,N;
varying vec2 U;
uniform sampler2D atlas,beads;
void main(){
 vec3 v=normalize(-P),n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 base=texture2D(atlas,U).rgb;
 base=base*base*tint.rgb;
 float gloss=abs(tint.a);
 float skin=1.-step(.5,U.y);
 vec4 dew=texture2D(beads,U*4.);
 float bead=dew.a*skin;
 base*=1.+(dew.b-.5)*(.09+bead*.7);
 // Map the normal of each water bead onto the spinning fruit.
 vec3 dx=dFdx(P),dy=dFdy(P);
 vec2 du=dFdx(U),dv=dFdy(U);
 vec3 t=cross(dy,n),b=cross(n,dx);
 vec3 tx=t*du.x+b*dv.x,ty=t*du.y+b*dv.y;
 float amp=inversesqrt(max(1.e-20,max(dot(tx,tx),dot(ty,ty))));
 float bumps=.13+.15*skin+.84*bead;
 vec3 m=normalize(n+((dew.r*2.-1.)*tx+(dew.g*2.-1.)*ty)*amp*bumps);
 vec3 L=normalize(vec3(-.53,.71,.43));
 vec3 R=reflect(-v,m);
 float facing=clamp(dot(v,n),0.,1.);
 float fres=pow(1.-facing,2.35);
 float key=clamp(.29+.73*dot(n,L),0.,1.);
 float scatter=pow(1.-facing,1.7)*.54;
 float flesh=1.-step(0.,tint.a);
 vec3 diffuse=(vec3(.21,.195,.25)+vec3(1.67,1.56,1.43)*key+scatter);
 vec3 col=base*(diffuse+flesh*.39);
 // Soft reflections of the sky and two compact amber and blue lights.
 float sun=max(0.,dot(R,L));
 float glint=pow(sun,75.)*2.1+pow(sun,11.)*.18;
 vec3 edge=vec3(.043,.48,1.)*(.13+max(0.,n.x))+
           vec3(1.,.32,.039)*max(0.,-n.x);
 col+=edge*fres*(.38+gloss*.75);
 col+=vec3(1.,.88,.72)*glint*(gloss+bead);
 col+=vec3(.3,.69,1.)*pow(max(0.,dot(R,normalize(vec3(.91,.48,-.44)))),55.)*gloss;
 col+=vec3(.11,.22,.41)*smoothstep(.58,.95,R.y)*(.11+fres)*gloss;
 col+=bead*(.024+.55*pow(1.-clamp(dot(m,v),0.,1.),3.));
 gl_FragColor=vec4(col,1.);
}`

export function makeFruits(api){
 const beads=dew()
 const types=colors.map((_,i)=>{
  const material=new T.ShaderMaterial({
   vertexShader,fragmentShader,side:T.DoubleSide,
   uniforms:{atlas:{value:atlas(i)},beads:{value:beads}}
  })
  const forms=[-1,0,1].map(part=>geometry(i,part))
  return {forms,material}
 })
 function make(index,part=0){
  const {forms,material}=types[index]
  const root=new T.Group()
  root.add(new T.Mesh(forms[part+1],material))
  return root
 }
 return {count:types.length,make,colors}
}
