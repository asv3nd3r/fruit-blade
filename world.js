import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as shader from './shaders.js'
const {PI,sin,cos,pow,abs,sqrt,min,max}=Math
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), up=vec(0,1,0), qturn=(a,b)=>new T.Quaternion().setFromUnitVectors(a,b)
let seed=69739
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const R=(a,b)=>a+rnd()*(b-a)
import {stream,shoulder,length as L,point as at,forward as along,right as across} from './course.js'
import {sign} from './sign.js'
import {landmarks} from './terrain.js'
export {point,heading,forward,right,lamps} from './course.js'
// Mesh templates are authored in metres, before the road bends.
const point=(s,u=0,h=0)=>vec(u,h,-s)
const heading=()=>0, right=()=>vec(1,0,0), forward=()=>vec(0,0,-1)
const A=14
const lamps=[point(A,1.56,3.93)]
const wallX=(s,h)=>-2.51-.265*h-.15*sin(s*PI/8)-.09*cos(s*PI/2+h*.8)+.045*sin(s*PI+h*1.5)
const wallH=s=>2.36+.52*cos(s*PI/36)+.58*sin(s*PI/24)+.29*sin(s*PI/8)+.61*cos(s*PI/72)

export function build(scene,tex,G){
 const pieces=[],roads=[],litter=[]
 let first
 for(let i=0;i<6;i++){
  const meshes=pieces[i]=[]
  const w=section(scene,tex,G,i,meshes)
  forest(w,tex,i)
  if(i===1)sign(w)
  landmarks(w,i)
  if(i===2||i===5)for(const mesh of meshes){
   if(mesh.userData.anchor!==undefined)continue
   const {position:v,uv}=mesh.geometry.attributes
   const road=mesh===w.road
   for(let n=0;n<v.count;n++){
    const x=v.getX(n)
    if(x<.001)continue
    const m=shoulder(i*L-v.getZ(n)),offset=m*Math.min(1,x/2.026)
    v.setX(n,x+offset)
    if(road)uv.setX(n,x+offset)
   }
   if(road)mesh.geometry.computeVertexNormals()
  }
  roads.push(w.road);litter.push(w.litter)
  if(!i)first=w
 }
 const update=stream(pieces)
 update(1)
 const eye=at(A-.945,2.648,2.39).addScaledVector(across(A),-.186).addScaledVector(along(A),-.245)
 first.mirror.userData.eye=eye
 return {...first,tex,roads,litter,update,wallX,wallH,pieces}
}
export const uniforms=(obj)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{value:v}]))
export async function maps(){
 const tex={},loader=new T.TextureLoader()
 const files={}
 for(let k of ['leaf','spray','fern','cedar','shrub','valley'])files[k]=k+'.webp'
 for(let [k,path] of Object.entries({pave:'worn_asphalt',bank:'mossy_stone_wall',rock:'mossy_rock',bark:'japanese_cedar_bark',dirt:'leaves_forest_ground'})){
  for(let [d,s] of [['','diff'],['N','nor_gl'],['H','disp']])files[k+d]=path+'_'+s+'.webp'
 }
 const count=Object.keys(files).length
 let loaded=0
 await Promise.all(Object.entries(files).map(async([k,f])=>{
  let t=await loader.loadAsync(window._files?.[f]||'assets/'+f)
  const tiled=f.includes('_')
  t.wrapS=t.wrapT=tiled?T.RepeatWrapping:T.ClampToEdgeWrapping
  if(k==='valley')t.wrapS=T.MirroredRepeatWrapping
  t.anisotropy=tiled?(k.startsWith('pave')?8:3):2
  tex[k]=t
  document.querySelector('.bar')?.style.setProperty('--progress',.04+.91*(++loaded/count))
 }))
 let data=new Uint8Array(256*256*4)
 for(let i=0;i<data.length;i++)data[i]=Math.floor(rnd()*256)
 let noise=new T.DataTexture(data,256,256,T.RGBAFormat)
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true
 tex.noise=noise;return tex
}
function section(scene,tex,G,index,meshes){
 function material(vs,fs,obj={},defines={}){
  return new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,defines,uniforms:{...G,...uniforms(obj)},side:T.DoubleSide})
 }
 const solid=(dye,a=.3,spec=.5,props='',map=null,glow=0)=>{
  let defs=Object.fromEntries(props.split(' ').filter(Boolean).map(x=>[x,1]))
  if(map)defs.TEXTURED=1
  return material('uniform sampler2D displace;\n'+shader.solidVS,shader.solidFS,
    {dye:vec(...dye),surface:a,shine:spec,glow,albedo:tex[map],nmap:tex[map+'N'],displace:tex[map+'H'],rock:tex.rock,rockNorm:tex.rockN},defs)
 }
 function add(g,m,order=0){
  const mesh=new T.Mesh(g,m);mesh.renderOrder=order;scene.add(mesh);if(order<10)meshes.push(mesh);return mesh
 }
 if(!index){
 const sky=add(new T.SphereGeometry(120,48,24),material(shader.skyVS,shader.skyFS,{vista:tex.valley}),10)
 sky.frustumCulled=false;sky.material.depthWrite=false
 }
 function grid(w,h,func){
  let positions=[],uvs=[],indices=[]
  for(let y=0;y<=h;y++) for(let x=0;x<=w;x++){
   let [p,u,v]=func(x/w,y/h,x,y)
   positions.push(p.x,p.y,p.z);uvs.push(u,v)
   if(x<w&&y<h){
    let i=x+(w+1)*y;indices.push(i,i+1,i+w+1,i+1,i+w+2,i+w+1)
   }
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  g.setIndex(indices);g.computeVertexNormals();return g
 }
 const road=add(grid(22,144,(x,y)=>{
  let s=y*L,u=(x-.5)*5.56
  return [point(s,u),u,s+L*index]
 }),material(shader.solidVS,shader.roadFS,{albedo:tex.pave,nmap:tex.paveN,displace:tex.paveH,litter:tex.dirt,litterNorm:tex.dirtN}),1)
 const bank=solid([.73,.81,.78],.084,1.37,'WALL','bank')
 const height=s=>wallH(s+index*L)
 add(grid(44,284,(x,y)=>{
  let s=y*L,h=x*(height(s)+.22)-.22
  return [point(s,wallX(s,h),h),s/3+.017*sin(h*1.2+s*PI/4),h*.33+.03*sin(s*PI/3)]
 }),bank)
 const floor=solid([.3,.35,.32],.3,.37,'','dirt')
 add(grid(12,88,(x,y)=>{
  let s=y*L;return [point(s,2.67+x*9,-.015-x*7+sin(PI*.5*s)*x),x*7,s*.55]
 }),floor)
 add(grid(12,84,(x,y)=>{
  let s=y*L;return [point(s,wallX(s,height(s))+.04-x*6.5,height(s)-.11+x*5),x*5,s*.5]
 }),floor)
 // Hardware is batched by finish, all bends and fittings are modelled in metres.
 let piles=new Map()
 function put(g,m,p,quaternion){
  if(quaternion)g.applyQuaternion(quaternion)
  if(p)g.translate(p.x,p.y,p.z)
  if(!piles.has(m))piles.set(m,[])
  piles.get(m).push(g)
 }
 function rod(a,b,r,m,r2=r,k=10){
  let d=b.clone().sub(a)
  put(new T.CylinderGeometry(r2,r,d.length(),k,1,false),m,a.clone().lerp(b,.5),qturn(up,d.normalize()))
 }
 function bar(s,u,h,x,y,z,m){
  let g=new T.BoxGeometry(x,y,z);g.rotateY(-heading(s));put(g,m,point(s,u,h))
 }
 function wire(path,rad,mat,steps=20,k=7){
  put(new T.TubeGeometry(new T.CatmullRomCurve3(path),steps,rad,k),mat)
 }
 let steel=solid([.48,.51,.50],.114,1.42,'METAL'),iron=solid([.074,.072,.068],.21,.83,'METAL')
 let orange=solid([.62,.087,.009],.24,.73,'METAL'), black=solid([.018,.017,.015],.32,.35), copper=solid([.33,.13,.03],.19,.63,'METAL')
 let amber=solid([.79,.195,.008],.18,.56,'REFL',null,.052)
 let chrome=solid([.13,.135,.15],.13,.91,'METAL'),post=solid([.16,.15,.11],.29,.57,'METAL')
 let light=solid([1,.39,.068],.21,0,'',null,17)
 const railHeight=s=>.6+.022*sin(s*PI*5/12)+.029*cos(s*PI/6)
 const profile=[[-.02,-.168],[.022,-.15],[-.044,-.11],[-.057,-.067],[.018,-.019],[.018,.014],[-.05,.071],[-.044,.116],[.021,.15],[-.005,.171]]
 add(grid(profile.length-1,196,(x,y,i)=>{
  let [u,h]=profile[i],s=y*L
  return [point(s,2.375+u+.013*sin(s*PI),h+railHeight(s)),s,h]
 }),steel)
 for(let j=0;j<10;j++){
  let s=j*2.4+.6,h=railHeight(s)
  rod(point(s,2.522,-.08),point(s,2.522,h+.153),.066,steel)
  bar(s,2.467,h,.137,.135,.116,iron)
  for(let delta of [-.061,.061]){
   let p=point(s+delta,2.399,h)
   rod(p,p.clone().addScaledVector(right(s),-.022),.016,iron,.015,6)
  }
  if((j%2)===0){
   rod(point(s,2.49,h+.138),point(s,2.49,h+.249),.016,iron)
   rod(point(s+.03,2.49,h+.268),point(s-.01,2.49,h+.268),.07,iron,.07,18)
   rod(point(s-.01,2.49,h+.268),point(s-.021,2.49,h+.268),.06,amber,.06,20)
  }
 }

 const catenary=solid([.018,.017,.015],.32,.35)
 let poles=[-10,A]
 for(let i=1;i<poles.length;i++){
  let s=poles[i],h=6.81,u=2.91
  let p=(y,x=0,z=0)=>point(s+z,u+x,y)
  rod(p(-1.35),p(h),.137,post,.085,16)
  rod(p(0),p(1.27),.144,black,.14,16)
  for(let j=0;j<4;j++)rod(p(.21+j*.29),p(.36+j*.29),.146,copper)
  for(let y of [h-.24,h-1.52]){
   bar(s,u,y,1.54,.076,.078,iron)
   rod(p(y-.58),p(y,.6),.019,iron)
   rod(p(y-.58),p(y,-.6),.019,iron)
   for(let f of [-.68,.64]){
    rod(p(y,f),p(y+.15,f),.054,steel)
    for(let k=0;k<3;k++)rod(p(y+.03+k*.035,f),p(y+.045+k*.035,f),.071,post)
   }
  }
  for(let y of [h-.6,h-1.8,h-2.42,3.11,2.86,2.02])rod(p(y),p(y+.048),.126,iron)
  if(i>0){
   let start=poles[i-1],prev=6.81
   for(let [n,offset,dip,rad] of [[-.09,-.67,1.12,.014],[-.09,.64,1.36,.012],[-1.37,-.68,1.1,.021],[-1.37,.64,.93,.01],[-1.53,-.67,1.17,.009],[-2.42,.11,1.34,.023]]){
    const a=point(start,u+offset,prev+n),b=p(h+n,offset)
    let v=[]
    for(let t=0;t<=1;t+=.125){v.push(a.clone().lerp(b,t).addScaledVector(up,-dip*4*t*(1-t)))}
    wire(v,rad,catenary,28,5)
   }
  }
  if(s===A){
   const lightPos=lamps[s===A?0:1]
   const k=lightPos.y,ex=-1.35
   wire([p(k-.48),p(k-.19,-.14),p(k+.143,-.38),p(k+.232,-.82),p(k+.225,ex+.08),p(k+.171,ex)],.031,iron)
   wire([p(k-.54),p(k+.02,-.56),p(k+.205,ex+.39)],.013,iron)
   for(let r of [-.19,-.51])rod(p(k+r),p(k+r+.066),.136,chrome)
   rod(p(k+.105,ex),p(k+.228,ex),.072,iron,.059,24)
   rod(p(k+.021,ex),p(k+.153,ex),.243,iron,.115,36)
   rod(p(k+.012,ex),p(k+.041,ex),.246,copper,.251,36)
   let bulb=new T.SphereGeometry(.183,32,16);bulb.scale(1,.56,1);put(bulb,light,lightPos)
   rod(p(k+.003,ex),p(k+.014,ex),.213,light,.213,32)
   for(let j=0;j<6;j++)rod(p(k-.068,ex+.058*sin(j*1.047),.058*cos(j*1.047)),p(k+.015,ex+.203*sin(j*1.047),.203*cos(j*1.047)),.005,iron)
  }
 }
 // Spherical safety mirror with a steel rim and deep rain hood.
 let mirror
 if(!index){
  let s=A-.82,u=2.684,h=2.39
  rod(point(s,u,-.45),point(s,u,h+.13),.056,orange,.055,24)
  for(let y of [1.26,1.49,1.72])rod(point(s,u,y),point(s,u,y+.119),.057,steel,.057,24)
  let center=point(s-.125,u-.036,h)
  const axis=right(s).multiplyScalar(-.601).addScaledVector(forward(s),-.79).addScaledVector(up,-.072).normalize()
  const ori=qturn(vec(0,0,1),axis)
  put(new T.TorusGeometry(.466,.028,12,80),orange,center,ori)
  put(new T.TorusGeometry(.44,.013,8,80),black,center,ori)
  let back=new T.SphereGeometry(.467,48,24,0,PI*2,PI/2,PI*.5)
  back.scale(1,.31,1);back.rotateX(PI/2);put(back,orange,center,ori)
  let hood=grid(64,3,(x,y)=>{
    let a=.055+x*(PI-.11)
    return [vec(.485*cos(a),.485*sin(a),-.04+y*(.077+.141*sin(a))),x,y]
  })
  put(hood,orange,center,ori)
  let lens=grid(64,28,(x,y)=>{
   let r=y*.446
   return [vec(cos(x*PI*2)*r,sin(x*PI*2)*r,.114*(1-y*y)),x,y]
  });lens.applyQuaternion(ori);lens.translate(...center)
  mirror=add(lens,material(shader.solidVS,shader.mirrorFS,{center}));mirror.userData.eye=center.clone().addScaledVector(axis,.31)
 }
 for(let [m,parts] of piles){
  let geo=mergeGeometries(parts,false),mesh=add(geo,m)
  if(m===catenary)mesh.userData.span=true
 }
 piles.clear()
 return {road,mirror,add,material,solid,grid,wallH:height,wallX,rod,wire,put,piles,bar,point,meshes}
}


// Deformed intersecting foliage meshes, rooted in timber and bank geometry.
function forest(world,tex,index){
 const {add,solid,material,wallX,wallH,rod,wire,put,piles}=world
 const bark=solid([.92,.87,.78],.24,.32,'','bark')
 const stone=solid([.44,.53,.42],.2,.55,'','rock')
 const patches={}
 function sheet(name,p,width,height,theta,tilt=0,roll=0,amp=.055,luma=1,pivot=.5){
  if(index===1 && name!=='cedar' && p.distanceTo(point(14.12,-2.47,2.26))<2.45)p.addScaledVector(right(14),-1.42)
  let section=0,key=name+':'+section
  const batch=patches[key]??={pos:[],uv:[],idx:[],tint:[],wind:[],name}
  const {pos,uv,idx,tint,wind}=batch
  const start=pos.length/3, nx=name==='cedar'?1:(width>1?5:3),ny=name==='cedar'?2:3
  let q=new T.Quaternion().setFromEuler(new T.Euler(tilt,-theta,roll,'YXZ'))
  let sx=R(.79,1.23)*luma,sy=R(.85,1.16)*luma,sz=R(.86,1.17)*luma
  let bend=R(-.28,.28)*width,arc=R(.09,.33)*height,mirror=rnd()<.5
  if(name==='spray'){mirror=pivot>.5}
  if(name==='cedar'){arc*=.045;bend*=.19}
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   let u=i/nx,v=j/ny
   let pt=vec((u-pivot)*width,v*height,bend*pow(u-.5,2)*2+arc*v*v).applyQuaternion(q).add(p)
   pos.push(...pt);uv.push(mirror?1-u:u,v)
   wind.push(amp*(name==='spray'?abs(u-pivot):v))
   let dim=(.35+.65*v)*R(.89,1.11)
   tint.push(sx*dim,sy*dim,sz*dim)
   if(i<nx&&j<ny){
    let k=start+j*(nx+1)+i;idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)
   }
  }
 }
 function tree(s,u,h,size){
  let p=point(s,u,h),q=p.clone().add(vec(R(-.85,.85),size,R(-.85,.85)))
  let rad=R(.15,.41),dt=q.clone().sub(p)
  const g=new T.CylinderGeometry(.043,rad,size,12,10,true)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.3,uv.getY(i)*size/3.2)
  put(g,bark,p.clone().lerp(q,.5),qturn(up,dt.normalize()))
  for(let i=0;i<11;i++){
   let o=p.clone().lerp(q,R(.26,.92)),a=R(-PI,PI),w=R(1.1,3.4)
   let end=o.clone().add(vec(w*cos(a),R(-.48,.58),w*sin(a)))
   rod(o,end,.039,bark,.006,5)
   if(end.y>3.5&&rnd()>.18){
    let f=R(1.56,3.28)
    sheet('spray',o.clone().addScaledVector(up,-f*.23),f,f*.51,a,R(-.35,.3),R(-.26,.3),.09,.62,0)
   }
  }
  sheet('cedar',p.clone().addScaledVector(up,1.64),size*R(.25,.38),size*1.32,heading(s)+R(-.66,.8),0,0,.13,.73)
 }
 for(let s=.4;s<L;s+=R(1.,2.8)){
  tree(s,R(-7.5,-4.4),.2,R(13,25))
  if(index===1||index===4||s<4||s>20)tree(s,R(4.6,7.5),-3,R(15,24))
 }
 for(let i=0;i<52;i++){
  let s=R(0,L),x=rnd()<.35?-1:1,u=x*R(6,12),size=R(12,27)
  let y=x>0?-u*.87-R(1,4):0
  if(x>0){u+=1;y-=Math.max(0,y+size+3+2.*sin(s))}
  sheet('cedar',point(s,u,y),size*R(.37,.51),size,heading(s)+R(-1.2,.94),0,R(-.045,.045),.16,.56)
 }
 for(let s=.1;s<L;s+=R(.34,.86)){
  let p=point(s,R(3.4,5.14),R(-1.6,-.3)),f=R(1.45,3.98)
  sheet('shrub',p,f,f*R(.43,.72),heading(s)+R(-1.55,.2),R(-.4,.2),R(-.28,.36),.087,R(.5,.98))
  let h=wallH(s)
  for(let i=0;i<2;i++){
   let w=R(1.,3.38)
   sheet('shrub',point(s,wallX(s,h)+R(-.94,.28),h-.34),w,w*R(.44,.9),heading(s)+R(-.33,1.97),R(-.53,.59),R(-.51,.42),.094,.75)
  }
  if(rnd()<.48){
   let w=R(.65,1.7),j=R(.045,h)
   sheet('fern',point(s,wallX(s,j)+.13,j-.2),w,w*.57,heading(s)+R(.31,2.45),R(.09,.84),R(-.61,.6),.035,.58)
  }
  let v=R(.32,.97),r=rnd()<.41?1:-1
  for(let k=0;k<2;k++){
   let w=v*R(.67,1.4)
   sheet('fern',point(s,r*R(2.34,2.62),-.078),w,w*R(.47,.73),heading(s)-r*R(-.4,2.),R(-.4,.86),R(-.46,.46),.021,.75)
  }
  if(rnd()<.59){
   let y=R(-.09,1.8),x=wallX(s,y)
   let g=new T.IcosahedronGeometry(R(.08,.34),1)
   g.scale(.62,R(.58,1.6),R(.63,1.51))
   g.rotateY(-heading(s));put(g,stone,point(s,x-.1,y))
  }
 }
 // Arching hardwood limbs reach out above the lane.
 for(let s of (index===2||index===5?[3,19]:[2,6,11,16,21])){
  for(let side of [-1,1]){
   if(side===1&&(s===6||s===11||s===36||s===42))continue
   let o=point(s,side*R(3.9,5.2),side>0?-1.57:1.7)
   let top=point(s+R(-.4,.48),side*R(3.,4.25),R(4.4,7.3))
   rod(o,top,.16,bark,.096)
   for(let i=0;i<6;i++){
    let a=top.clone().add(vec(R(-.28,.33),R(-1.54,1.49),R(-.4,.36)))
    let b=point(s+R(-2,2),side*R(1.24,3.87),R(3.56,6.85))
    if(side>0&&i<3)b=point(s+R(-2,2),R(2.93,4.1),R(.69,3.1))
    let mid=a.clone().lerp(b,.54).add(vec(.2,.38,.18))
    wire([top,a,mid,b],R(.018,.049),bark,8,5)
    for(let k=0;k<7;k++){
     let f=R(.68,1.9)
     sheet('leaf',b.clone().lerp(mid,rnd()),f,f*R(.54,.88),heading(s)+R(-1.95,1.95),R(-1.2,1.12),R(-1.98,1.94),R(.04,.108),R(.52,1.1))
    }
   }
  }
 }
 // Fine edge growth silhouettes the distant ridge.
 for(let i=0;i<43;i++){
   let s=R(.1,L),height=R(1.14,4.15)
   let p=point(s,R(3.48,5.15),R(-1.48,-.5));if(abs(s-13)<2.11||index===2&&s<13)p.y-=1.33
   let end=p.clone().add(vec(R(-.96,.84),height,R(-.74,.69)))
   rod(p,end,.021,bark,.007,6)
   for(let j=0;j<7;j++){
    let a=end.clone().lerp(p,R(.0,.57)),q=a.clone().add(vec(R(-.55,.55),R(.22,.46),R(-.62,.62)))
    rod(a,q,.011,bark,.003,4)
    let w=R(.74,1.36)
    sheet('leaf',q,w,w*.73,R(-1.26,1.54),R(-.83,.67),R(-1.36,1.51),.081,R(.33,.88))
   }
 }
 for(let s=0;s<L;s+=R(.25,.86)){
  let p=point(s,3.04,R(-.57,-.34))
  let w=R(.71,1.86)
  sheet('fern',p,w,w*.54,heading(s)+R(-2,.02),R(-.63,.4),R(-.36,.36),.038,.75)
 }
 // Tangled runners coming down the retaining wall.
 let vine=solid([.036,.037,.014],.28,.34)
 for(let i=0;i<47;i++){
   let s=R(.1,L)
   if(index===1&&Math.abs(s-14.12)<1.45)continue
   const head=wallH(s)+.069, len=R(.49,Math.min(head,2.37)),phase=R(0,6.28)
   let path=[]
   for(let j=0;j<=8;j++){
    let v=j/8, y=head-v*len, x=wallX(s,y)+.154+.114*sin(PI*v)
    let p=point(s+.093*sin(phase+v*5.),x,y)
    path.push(p)
    if(rnd()<.64){
     let w=R(.184,.51)
     sheet('leaf',p,w,w*.79,heading(s)+R(-.35,1.96),R(-.82,.56),PI+R(-1.18,1.18),.014,R(.44,1.04))
    }
   }
   wire(path,R(.003,.011),vine,10,4)
 }
 for(let i=0;i<48;i++){
   let s=R(0,L),h=wallH(s),w=R(2.7,5.4)
   sheet('shrub',point(s,wallX(s,h)-R(1.98,5.1),h+R(-.1,1.54)),w,w*R(.42,.85),heading(s)+R(-1.,1.55),R(-.34,.29),R(-.31,.54),.074,.68)
 }
 for(let v of Object.values(patches)){
  let g=new T.BufferGeometry()
  for(let [a,b,d] of [['position',v.pos,3],['uv',v.uv,2],['shade',v.tint,3],['wind',v.wind,1]])g.setAttribute(a,new T.Float32BufferAttribute(b,d))
  g.setIndex(v.idx)
  add(g,material(shader.plantVS,shader.plantFS,{leaf:tex[v.name]},['shrub','leaf','spray'].includes(v.name)?{BROADLEAF:1}:{}),v.name==='cedar'?5:3)
 }
 for(let [m,parts] of piles)add(mergeGeometries(parts,false),m)
 piles.clear()
 // Tufts of grass and curled leaf litter have individual silhouettes and normals.
 function groundCover(grass){
  let pos=[],shade=[],idx=[]
  const emit=(v,t,m)=>{pos.push(...v);shade.push(...t.map(x=>x*m))}
  for(let i=0;i<(grass?8200:1540);i++){
   let s=R(0,L),side=rnd()>.54?-1:1,u=side*(grass?R(2.31,2.83):2.48-pow(rnd(),3)*R(.4,2.4))
   if(!grass&&rnd()>.62+.37*sin(s*1.8))continue
   let p=point(s,u,grass?-.01:R(.003,.014))
   let w=grass?R(.002,.008):R(.008,.027),l=grass?R(.065,.346):w*R(2.37,4.5),a=R(0,2*PI)
   let d=vec(cos(a),0,sin(a)),n=vec(-sin(a),0,cos(a))
   let t=grass?[R(.014,.07),R(.026,.092),.006]:[R(.18,.64),R(.056,.21),R(.009,.035)]
   let k=pos.length/3
   if(!grass){
    // Raised leaf midrib with rolled edges
    let nSeg=5
    for(let j=0;j<=nSeg;j++){
     let f=j/nSeg,drift=.008*sin(a*1.8)*f
     let c=p.clone().addScaledVector(d,l*f).addScaledVector(n,drift)
     c.y+=.004*sin(f*PI)+.008*f*f
     for(let b=-1;b<=1;b++){
      let edge=c.clone().addScaledVector(n,w*b*pow(max(0,sin(f*PI)),.73))
      edge.y+=b===0?.0023:.004*b*sin(f*PI+a);emit(edge,t,b===0?.85:.57)
      if(j>0&&b<1){let z=k+(j-1)*3+b+1;idx.push(z,z+1,z+3,z+3,z+1,z+4)}
     }
    }
    continue
   }
   emit(p,t,.28)
   for(let j of [-1,1]){
    let m=p.clone().addScaledVector(n,w*j).addScaledVector(d,l*(grass?.12:.45))
    m.y+=grass?l*.53:R(.001,.014);emit(m,t,1)
   }
   let q=p.clone().addScaledVector(d,grass?l*.54:l);q.y+=grass?l*.87:R(.001,.021);emit(q,t,.6)
   idx.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('shade',new T.Float32BufferAttribute(shade,3));g.setIndex(idx)
  g.computeVertexNormals()
  let mesh=add(g,solid([1,1,1],.23,.48,grass?'COLOR GRASS':'COLOR'))
  if(!grass)world.litter=mesh
 }
 groundCover(true);groundCover(false)
}
