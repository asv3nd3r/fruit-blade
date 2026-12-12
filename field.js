import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {makeRelics} from './relics.js'

const {PI,cos,sin,min,max,sqrt}=Math
const vec=(...v)=>new T.Vector3(...v)
const sat=x=>min(1,max(0,x))
const step=(l,h,x)=>{const f=sat((x-l)/(h-l));return f*f*(3-2*f)}
const vs=`
attribute vec3 dye;
attribute float kind;
varying vec3 P,N,L,tint;
varying vec2 U;
varying float type;
void main(){
  L=position;type=kind;tint=dye;U=uv;
  N=normalize(transpose(mat3(viewMatrix))*normalMatrix*normal);
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const surface=`
uniform float time,storm,pulse,focus,finish;
uniform vec3 lampA,lampB;
uniform samplerCube panorama;
uniform sampler2D noiseMap;
varying vec3 P,N,L,tint;
varying vec2 U;
varying float type;
float sat(float x){return clamp(x,0.,1.);}
float n2(vec2 p){return texture2D(noiseMap,p/256.).r;}
float sq(float x){return x*x;}
void main(){
  if(type>2.5&&type<3.5){gl_FragColor=vec4(tint*(.84+.12*sin(time*2.)+pulse+.62*focus),1.);return;}
  vec3 v=normalize(cameraPosition-P),n=normalize(N);
  vec2 q=(L.xy+L.z*vec2(.541,.736))*147.;
  vec3 grain=texture2D(noiseMap,q*.026).rgb-.5;
  float fabric=step(1.5,type)*(1.-step(2.5,type));
  float blade=step(3.5,type);
  n=normalize(n+grain*(.041+fabric*.15-blade*.028));
  vec3 r=reflect(-v,n);
  float fresnel=pow(1.-sat(dot(n,v)),3.);
  vec3 key=normalize(vec3(-.31,.63,.37));
  float lit=sat(dot(n,key)*.63+.56);
  vec3 sky=vec3(.53,.76,1.0)*storm;
  vec3 night=textureCube(panorama,r).rgb;
  float gleam=pow(sat(dot(r,key)),19.);
  vec3 lantern=vec3(0.);
  for(int i=0;i<2;i++){
    vec3 d=(i==0?lampA:lampB)-P;
    lantern+=vec3(1.,.34,.083)*(4.7/(1.+dot(d,d)))*(.21*sat(dot(n,normalize(d)))+pow(sat(dot(r,normalize(d))),34.));
  }
  if(blade>.5){
    // The polished facets pick up the pass, drifting clouds and a wave of light.
    float s=U.x,t=U.y;
    float line=n2(vec2(96.*s,.03+t*8.))-.5;
    float mist=.165+.05*sin(46.*t+1.5*cos(13.*t))+.02*sin(83.*t);
    float wave=abs(s-mist);
    float glint=pow(.5+.5*cos(t*14.+r.y*7.+time*1.27),12.);
    float panel=smoothstep(.24,.39,abs(r.y+.14*sin(t*12.)));
    vec3 steel=vec3(.146,.283,.48)*(.31+panel*1.03)+sky*(.041+.94*gleam+.86*glint+.074*fresnel);
    vec3 rgb=tint*(steel+night*.47+lantern+line*.106);
    rgb+=vec3(.029,.272,.453)*exp(-wave*48.)+sky*(.064*exp(-wave*8.));
    float vein=abs(s-.783);
    rgb+=vec3(1.,.43,.088)*(.97+glint)*exp(-vein*94.);
    float edge=1.-smoothstep(.044,.097+fwidth(s)*.36,s);
    float point=smoothstep(.957,1.,t);
    rgb+=vec3(.12,2.19,3.34)*(edge+point)*(.94+focus*.79+pulse*1.2);
    rgb+=vec3(.03,.62,1.09)*exp(-s*12.)*(.77+.33*glint+.63*pulse);
    if(finish>.5){
      float glow=rgb.b;
      vec3 band=finish>1.5?vec3(.1,1.,.52):vec3(1.2,.27,.07);
      rgb=rgb*.31+band*(glow*.9+.085+.1*sin(wave*64.+time));
    }
    gl_FragColor=vec4(rgb,1.);return;
  }
  float brass=1.-step(.5,type);
  vec3 col=tint*(.96+.32*grain.x+.15*grain.y);
  float weave=sin(1950.*L.x+2510.*L.z)*sin(2670.*L.y+1430.*L.z);
  col*=1.+fabric*.14*weave;
  vec3 rgb=col*(vec3(.11,.135,.169)+sky*.74*lit+lantern+brass*.27);
  vec3 spec=mix(sky,mix(vec3(1.),tint,.83),brass);
  rgb+=spec*(.33*night+gleam+lantern+.31*fresnel)*(.22+.85*brass-.18*fabric);
  rgb+=spec*brass*(.63*pow(abs(r.y),4.)+.54*pow(sat(1.-abs(r.y-.17)),19.));
  rgb+=vec3(.026,.25,.43)*(.18+focus*.12+pulse*.48)*sat(.83-abs(L.y)*5.1)*sat(.56+n.y);
  rgb*=.86+.14*sat(n.y+.47);
  gl_FragColor=vec4(rgb,1.);
}`

const ink=[.012,.018,.034],navy=[.027,.058,.106],silk=[.068,.108,.183],
      red=[.57,.037,.032],copper=[.62,.219,.043],gold=[1.,.56,.148],
      aqua=[.07,1.7,2.68],pearl=[.84,.69,.42]
const L=.89,grip=vec(.062,-.188,.051)

// Batch small ornaments, cloth and metal into a single mesh per rigid part.
function craft(){
 const parts=[]
 function add(g,c,k=0,x=0,y=0,z=0,rot){
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
   if(rot)g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))
   g.translate(x,y,z)
   const count=g.attributes.position.count,dye=new Float32Array(count*3)
   for(let i=0;i<count;i++)dye.set(c,3*i)
   g.setAttribute('dye',new T.BufferAttribute(dye,3))
   g.setAttribute('kind',new T.BufferAttribute(new Float32Array(count).fill(k),1))
   parts.push(g)
 }
 const band=(y,r,h,c,k=0,b=r)=>add(new T.CylinderGeometry(r,b,h,32),c,k,0,y)
 const bead=(x,y,z,w,h,d,c,k=2,rot)=>add(new T.SphereGeometry(1,14,10).scale(w,h,d),c,k,x,y,z,rot)
 const box=(x,y,z,w,h,d,c,k=0,rot)=>add(new RoundedBoxGeometry(w,h,d,1,min(.004,w*.24,h*.24,d*.24)),c,k,x,y,z,rot)
 const line=(pts,r,c,k=0,closed=false,steps=pts.length*2)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),steps,r,6,closed),c,k)
 return {add,band,bead,box,line,finish:()=>mergeGeometries(parts,false)}
}
function flowerSword(){
 const {add,band,bead,box,line,finish}=craft()
 // Each strip carries its own face normal. A narrow luminous border follows
 // the curled point all the way around the outermost facet.
 const profile=[[0,0,1.33],[.084,.0016,1.37],[.42,.0044,.84],[.54,.005,.58],[.64,.00445,.075],[.85,.00445,.083],[.945,.0038,.57],[1,0,1.36]]
 const curve=(t,s,d)=>{
   const tip=max(0,(t-.865)/.135),edge=1-tip*tip
   return [-.026*sin(PI*t)+(.058-.016*t)*((s-.5)*edge+.46*(1-edge)),L*t,d*edge]
 }
 for(const face of [-1,1])for(let j=1;j<profile.length;j++){
   const pos=[],uv=[],idx=[]
   for(let i=0;i<=56;i++){
     const t=i/56
     for(const [s,d] of [profile[j-1],profile[j]]){
       pos.push(...curve(t,s,d*face));uv.push(s,t)
     }
     const a=i*2
     if(i)idx.push(...(face===1?[a-2,a-1,a,a-1,a+1,a]:[a-2,a,a-1,a-1,a,a+1]))
   }
   const g=new T.BufferGeometry(),level=profile[j][2]
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeVertexNormals()
   add(g,[level,level,level],4)
 }
 // Inlaid crest, with a dark collar under a scalloped plum blossom.
 box(-.003,.033,0,.062,.051,.021,copper)
 box(-.004,.048,0,.061,.019,.022,gold)
 for(const f of [-1,1]){
   box(-.003,.029,.011*f,.044,.021,.002,ink,1)
   box(-.003,.029,.0125*f,.013,.013,.002,gold,0,[0,0,PI/4])
   bead(-.003,.029,.014*f,.004,.004,.002,aqua,3)
   for(let i=0;i<3;i++)box(-.014-.002*i,.079+i*.017,.0054*f,.008,.008,.0012,i===0?gold:pearl,0,[0,0,PI/4])
 }
 band(.006,.041,.016,gold);band(0,.056,.013,navy,1)
 const petal=(a,r,y)=>vec(r*cos(a),y,r*sin(a))
 const contour=(radius,y)=>Array.from({length:80},(_,j)=>{
   const a=2*PI*j/80
   return petal(a,radius+.009*cos(5*a)+.0018*cos(10*a),y)
 })
 const rim=contour(.076,0)
 const shape=new T.Shape(rim.map(p=>new T.Vector2(p.x,p.z)))
 const guard=new T.ExtrudeGeometry(shape,{depth:.008,bevelSize:.002,bevelThickness:.002,bevelSegments:2}).translate(0,0,-.004).rotateX(-PI/2)
 add(guard,navy,1)
 line(rim,.0043,copper,0,true)
 line(contour(.075,-.005),.0021,gold,0,true)
 line(contour(.07,.005),.0019,gold,0,true)
 for(let j=0;j<5;j++){
   const a=j*PI*.4
   const pts=[[0,.035],[-.32,.05],[-.32,.064],[0,.077],[.32,.064],[.32,.05]].map(([u,r])=>petal(a+u,r,-.0063))
   line(pts,.0013,gold,0,true,24)
   const p=petal(a,.062,-.006)
   bead(p.x,p.y,p.z,.007,.0028,.007,copper,0)
   bead(p.x,p.y-.0018,p.z,.0045,.0022,.0045,aqua,3)
   line([petal(a,.035,-.007),petal(a,.043,-.007),petal(a,.054,-.007)],.0011,gold)
 }
 band(-.012,.037,.012,copper);band(-.019,.032,.006,gold)
 band(-.028,.027,.014,ink,1);band(-.033,.027,.003,aqua,3)
 return finish()
}
function fist(){
 const {band,bead,line,finish}=craft()
 // The same grip and glove connect all three gifts to the sleeve.
 band(-.168,.023,.315,red,2)
 for(let j=0;j<18;j++){
   const y=-.04-j*.016
   for(const f of [-1,1]){
     const helix=Array.from({length:20},(_,i)=>{
       const a=i*2*PI/20,r=.024+.0007*f*cos(a*2)
       return vec(r*sin(a),y+f*.010*sin(a),r*cos(a))
     })
     line(helix,.0032,navy,2,true,28)
   }
   if(j%2===0)bead(0,y-.008,.023,.0035,.004,.0025,gold,0)
 }
 band(-.326,.026,.019,ink,1);band(-.319,.027,.005,gold);band(-.338,.026,.006,copper)
 // The fingers curl behind the grip, with the thumb crossing the palm.
 bead(.037,-.164,.005,.038,.064,.046,navy,2,[0,0,.29])
 bead(.048,-.172,.028,.038,.058,.043,ink,2,[0,0,.12])
 for(let i=0;i<4;i++){
   const y=-.115-.026*i,r=.015-i*.00062
   const path=[vec(.041,y-.01,-.01),vec(.02,y,-.033),vec(-.009,y,-.037),vec(-.034,y,-.02),vec(-.036,y,.01),vec(-.023,y+.001,.029),vec(-.008,y,.035)]
   line(path,r,ink,2,false,20)
   bead(-.035,y,.009,r*1.02,r*.97,.021,navy,2,[.05,.22,0])
   bead(-.016,y,.031,.022,r*.94,.013,navy,2,[.02,-.5,0])
   line([vec(-.047,y-.006,.002),vec(-.043,y-.006,.022),vec(-.033,y-.006,.035)],.0011,i===0?copper:silk,1)
 }
 bead(.032,-.161,.05,.028,.047,.026,navy,2,[.05,.11,-.42])
 line([vec(.039,-.16,.041),vec(.029,-.134,.05),vec(.014,-.115,.048),vec(-.008,-.103,.042)],.0185,navy,2,false,16)
 bead(-.007,-.105,.042,.023,.016,.018,ink,2,[.17,.13,-.42])
 bead(.015,-.12,.064,.013,.026,.005,red,2,[.14,.33,.77])
 line([vec(-.008,-.106,.059),vec(.001,-.117,.066),vec(.018,-.137,.067)],.0015,gold)
 bead(...grip,.043,.044,.044,ink,2)
 return finish()
}
function sleeve(){
 const {band,bead,line,finish}=craft()
 band(.234,.086,.461,navy,2,.039)
 band(.027,.051,.044,red,2,.043)
 band(.01,.048,.006,gold)
 for(let i=0;i<12;i++){
   const a=i*PI/6
   const pins=[[-1,0],[0,1],[1,0],[0,-1]].map(([u,v])=>{
     const r=.047+.002*v
     return vec(r*sin(a+.2*u),.029+.009*v,r*cos(a+.2*u))
   })
   line(pins,.00097,copper,0,true,8)
   bead(.047*sin(a),.029,.047*cos(a),.0026,.0037,.0026,gold,0)
 }
 band(.056,.056,.023,ink,1,.051)
 band(.047,.055,.004,copper);band(.062,.057,.003,gold)
 for(let i=0;i<5;i++){
   const y=.078+.03*i,r=.059+i*.004
   band(y,r,.031,i%2===0?navy:ink,1,r-.003)
   band(y-.012,r+.001,.003,i===0?gold:copper)
   band(y-.006,r,.004,i%2===0?red:silk,2)
 }
 for(let i=0;i<7;i++)band(.235+i*.036,.081+i*.003,.04,silk,2,.073+i*.003)
 return finish()
}

// A strip sampled in swing time keeps the ink trail continuous at low frame rates.
function brush({scene,camera,G},trailTone){
 const count=36,rows=6,geo=new T.PlaneGeometry(1,1,count,rows)
 const pos=geo.attributes.position
 pos.setUsage(T.DynamicDrawUsage)
 const strength={value:0},stamp={value:0},gift={value:1}
 const mat=new T.ShaderMaterial({
   uniforms:{time:G.time,noiseMap:G.noiseMap,strength,stamp,sakura:G.sakura,gift,ribbon:trailTone},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
     varying vec2 U;
     void main(){U=uv;gl_Position=projectionMatrix*vec4(position,1.);}`,
   fragmentShader:`
     varying vec2 U;
     uniform float time,strength,stamp,gift,ribbon;
     uniform vec4 sakura;
     uniform sampler2D noiseMap;
     void main(){
       if(abs(time-stamp)>.0001)discard;
       float age=U.x,dist=1.-U.y;
       vec2 paper=vec2(age*3.+stamp*7.,dist*61.)/256.;
       float grain=texture2D(noiseMap,paper).r;
       float s=dist-.021*grain-.004*sin(age*36.);
       float taper=1.-smoothstep(.52,1.,age);
       float band=1.-smoothstep(.035,.75*taper+.064,s);
       float strands=smoothstep(.4,.89,grain);
       float lines=exp(-142.*abs(s-.015))+.42*exp(-201.*abs(s-.067));
       float sweep=band*(.26+.56*strands)*exp(-s*5.)*(.66+.34*cos(s*76.+age*4.));
       float hairs=texture2D(noiseMap,paper*vec2(1.6,2.7)).g;
       sweep*=.66+.72*hairs;
       vec3 rgb=vec3(.044,.87,1.42)*sweep+vec3(.63,2.07,2.9)*lines;
       rgb+=vec3(.058,.29,.42)*exp(-abs(s)*8.);
       if(sakura.x>-.43&&sakura.x<.2)rgb=rgb.bgr*vec3(1.6,.44,1.)+vec3(.2,.04,.75)*sweep;
       else if(gift>2.5){
         float spark=exp(-120.*abs(s-.19-.04*sin(41.*age)-.071*hairs));
         rgb=vec3(1.57,.48,.024)*sweep+vec3(2.71,1.75,.34)*(lines+spark);
       }else if(gift>1.5){
         float breeze=exp(-63.*abs(s-.13-.05*cos(age*9.)))+.6*exp(-56.*abs(s-.32-.04*cos(age*13.)));
         rgb=vec3(.016,1.23,.54)*sweep+vec3(.42,2.62,1.56)*(lines+.5*breeze);
       }
       if(ribbon>.5)rgb=rgb.b*(ribbon>1.5?vec3(.15,1.,.63):vec3(1.04,.14,.52))+rgb*.13;
       gl_FragColor=vec4(rgb*strength*taper*(1.-.71*age),1.);
     }`
 })
 const ribbon=new T.Mesh(geo,mat)
 // Only the player's camera sees this overlay. Reflections use a separate camera.
 camera.layers.enable(14);ribbon.layers.set(14)
 ribbon.frustumCulled=false;ribbon.renderOrder=48;ribbon.visible=false
 scene.add(ribbon)
 return (t,phase,power,lens,sample,start,end,id)=>{
   ribbon.visible=power>.001
   if(!ribbon.visible)return
   strength.value=power;stamp.value=t;gift.value=id
   const head=min(phase,.535),duration=min(.224,head-.197)
   for(let i=0;i<=count;i++){
     sample(head-duration*i/count)
     for(let j=0;j<=rows;j++){
       const s=j/rows
       pos.setXYZ(i+(count+1)*j,(end.x+(start.x-end.x)*s)*lens,
         (end.y+(start.y-end.y)*s)*lens,end.z+(start.z-end.z)*s)
     }
   }
   pos.needsUpdate=true
 }
}

// Each key poses both ends in screen space. Solving for depth gives a rigid
// sword throughout the stroke, even as the field of view changes during focus.
const right=[
 [0,.48,-.402,.717,.63,.64,-.38],
 [.155,.59,-.273,1.06,.84,.61,-.6],
 [.27,.47,-.248,.27,.96,.664,-.32],
 [.35,.308,-.248,-.535,.615,.702,-.12],
 [.52,.043,-.62,-1.03,-.36,.638,.24],
 [.675,.138,-.758,-.461,-.362,.62,.14],
 [.85,.357,-.582,.506,.46,.635,-.24],
 [1,.48,-.402,.717,.63,.64,-.38]
]
const left=[
 right[0],
 [.103,.26,-.685,-.009,-.018,.625,-.25],
 [.187,-.06,-.588,-.87,-.262,.61,.21],
 [.26,-.262,-.5,-.625,.24,.647,.24],
 [.35,-.196,-.459,.366,.669,.70,.009],
 [.514,.344,-.289,1.19,.73,.64,-.46],
 [.695,.59,-.529,1.057,.226,.599,-.58],
 [.854,.49,-.482,.739,.495,.618,-.412],
 right[0]
]
const up=vec(0,1,0),K=Math.tan(65*PI/360)
export function swordRig(api){
 const {handScene,camera,G}=api
 const finish={value:0},ribbon={value:0}
 const pulse={value:0},focus={value:0}
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:surface,uniforms:{...G,pulse,focus,finish}})
 const rig=new T.Group(),sword=new T.Group(),blade=new T.Mesh(flowerSword(),mat),arm=new T.Mesh(sleeve(),mat)
 const gifts=makeRelics(craft,mat)
 handScene.add(rig);rig.add(sword,arm)
 sword.add(blade,new T.Mesh(fist(),mat),gifts.group)
 const trail=brush(api,ribbon)
 const h=vec(),tip=vec(),along=vec(),across=vec(),normal=vec(),basis=new T.Matrix4()
 const elbow=vec(),target=vec(),worldTip=vec(),key=new Float32Array(7)
 let equipped=1,switched=-1
 return function pose(p,t,movement=1,phase=-1,id=1,charged=true){
   finish.value=id===1?({ember:1,jade:2}[api.style?.blade]||0):0
   ribbon.value=({rose:1,aurora:2}[api.style?.trail]||0)
   const f=focus.value=p.aim||0,r=(p.sprint||0)*movement
   const steps=p.step||0,walk=movement*(1-.83*f)*(p.bob||0)
   const z=Math.tan(camera.fov*PI/360)/K
   const aspect=camera.aspect,narrow=sat((1.64-aspect)/1.21)
   const k=K*min(2.1,aspect),scale=(1-.195*narrow)*(1-.07*f)
   // Combat spends thunder on contact. Let the heavy swing finish before
   // drawing the katana, with electricity extinguished at impact.
   if(equipped===3&&id===1&&!charged&&phase>=.30)id=3
   const path=id===1?(p.side===-1?left:right):gifts.keys(id,p.side)
   if(equipped!==id){switched=t;equipped=id}
   const draw=movement*(id===3&&!charged&&phase>=.30?step(.76,1,phase):
     (1-step(0,.22,t-switched))*(1-step(0,.19,phase)))
   blade.visible=id===1
   const centerBias=path===left?.044*narrow*narrow:-.015*(1-narrow)
   const power=step(.197,.323,phase)*(1-step(.51,.72,phase))
   const amount=1-step(.0,.18,phase)+step(.73,1,phase)
   const dx=(.015*sin(t*1.91)*movement+.021*sin(steps)*walk-.47*(p.driftX||0)*movement)*amount
   const dy=(.012*sin(t*1.68)*movement+.026*cos(steps*2)*walk+.35*(p.driftY||0)*movement-.036*(p.land||0)*movement)*amount
   pulse.value=power*.92+(p.flash||0)*.54
   gifts.update(id,t,phase,narrow,draw,movement,charged)
   rig.position.copy(camera.position);rig.quaternion.copy(camera.quaternion)
   rig.scale.set(.399*z,.399*z,.399)
   function sample(u){
     let i=1
     while(i<path.length-1&&path[i][0]<u)i++
     const a=path[i-1],b=path[i],prev=path[max(i-2,0)],next=path[min(i+1,path.length-1)]
     const x=sat((u-a[0])/(b[0]-a[0])),x2=x*x,s=x2*(3-2*x)
     for(let j=1;j<=6;j++){
       const m=i===1?0:(b[j]-prev[j])*.43,n=i===path.length-1?0:(next[j]-a[j])*.43
       key[j]=a[j]+(b[j]-a[j])*s+x*(1-x)*((1-x)*m-x*n)
     }
     const idle=1-step(0,.18,u)+step(.735,1,u)
     const center=centerBias*(1-step(.0,.134,Math.abs(u-.35)))
     const gx=key[1]+((id===1?.149:-.057)*narrow+.051*f+.025*r)*idle+dx+center+.12*draw
     const gy=key[2]+(.031*narrow-.101*f-.082*r)*idle+dy-.62*draw
     h.set(gx*k,gy*K,-1).multiplyScalar(key[5])
     if(id!==1){
       const a=key[3]+draw*.5+dy*.85,reach=id===2?.39:.42
       along.set(sin(a),cos(a),-key[4]).normalize()
       across.set(cos(a),-sin(a),0).applyAxisAngle(along,key[6])
       tip.copy(h).addScaledVector(along,scale*reach*gifts.group.scale.y)
       return
     }
     const tx=key[3]+(.068*narrow+.056*f+.177*r)*idle+dx*1.59+center
     const ty=key[4]-(.103*narrow+.214*f+.37*r)*idle+dy*1.55-.41*draw
     tip.set(tx*k,ty*K,-1)
     const dot=tip.dot(h),d=tip.lengthSq()
     tip.multiplyScalar((dot+sqrt(max(0,dot*dot+d*((L*scale)**2-h.lengthSq()))))/d)
     along.subVectors(tip,h).normalize()
     across.crossVectors(h,along).normalize().applyAxisAngle(along,key[6])
     tip.addScaledVector(across,.01932*scale)
   }
   sample(max(0,phase))
   normal.crossVectors(across,along)
   sword.quaternion.setFromRotationMatrix(basis.makeBasis(across,along,normal))
   sword.position.copy(h);sword.scale.setScalar(scale)
   arm.position.copy(grip).multiplyScalar(scale).applyQuaternion(sword.quaternion).add(h)
   elbow.set(.463,-.492,-.189)
   target.subVectors(elbow,arm.position)
   arm.scale.set(scale,target.length()/.445,scale)
   arm.quaternion.setFromUnitVectors(up,target.normalize())
   worldTip.copy(tip).multiply(rig.scale).applyQuaternion(rig.quaternion).add(rig.position)
   trail(t,phase,power,z,sample,h,tip,id)
   return worldTip
 }
}
