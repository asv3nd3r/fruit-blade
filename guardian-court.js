import * as T from 'three'
import {sculpture,TAU,blend,gold,ink,lime,jade} from './guardian-art.js'
const {sin,cos,PI}=Math
const lacquer=[.039,.012,.026],ivory=[1.11,.87,.54],teeth=[1.39,1.04,.69]
const ice=[.046,.75,1.48],rime=[.67,1.19,1.49],indigo=[.022,.038,.16]
const red=[.8,.015,.009],ruby=[1.6,.013,.043],blood=[.3,.003,.022]
const plum=[.36,.036,.54],grape=[.19,.023,.43],mint=[.02,1.42,.8]
const shade=[.115,.011,.143],bronze=[.51,.156,.019]
const sides=[-1,1]

export function cast(parent,sculpt,mat){
 const m=new T.Mesh(sculpt.geometry(),mat)
 parent.add(m)
 return m
}

// One pivot per eyelid and one for a tracking iris. All parts share the
// court's opaque HDR material, including their reflections on the road.
export function eyes(group,mat,x,y,z,size,hue,yaw=.37,angle=.36){
 const pair=sides.map(a=>{
  const socket=new T.Group()
  group.add(socket)
  socket.position.set(x*a,y,z)
  socket.rotation.order='YXZ';socket.rotation.y=a*yaw
  socket.scale.setScalar(size)
  const eye=sculpture(),pupil=sculpture()
  eye.oval([0,0,0],[.29,.143,.124],ink)
  eye.oval([0,0,.035],[.244,.111,.117],hue)
  pupil.oval([0,0,0],[.046,.10,.027],ink)
  pupil.oval([-.011,.035,.016],[.019,.019,.022],[4.4,4,2.9])
  const lid=cast(socket,eye,mat),iris=cast(socket,pupil,mat)
  return {socket,a,lid,iris}
 })
 return e=>pair.forEach(({a,socket,lid,iris})=>{
  socket.rotation.z=a*(angle+.14*e.inhale-.23*e.alarm+.044*e.rage)
  lid.scale.y=e.open
  const q=.07*e.irisX-.042*a
  iris.position.set(q,.044*e.irisY,.152-.68*q*q)
  iris.scale.set(1-.61*e.alarm,e.open*.86,1)
  iris.visible=e.open>.28
 })
}

function crownMark(h,y,z,size,stone){
 h.gem([0,y,z],[.139*size,.21*size,.076*size],gold)
 h.gem([0,y,z+.047*size],[.094*size,.14*size,.076*size],stone)
}

function oni(group,mat){
 const h=sculpture()
 // Frost freckles, a short stem and an asymmetric pair of leaves keep
 // the pear silhouette visible between the horns.
 h.ribbon(50,40,(u,v)=>{
  const t=PI*v,w=sin(t)*(.765+.22*cos(t)-.059*sin(3*t)),a=u*TAU
  return [w*sin(a),-.99*cos(t),w*cos(a)]
 },(u,v)=>blend([.18,.48,.028],[.73,.9,.091],v+.13*sin(u*16*PI)))
 for(let i=0;i<36;i++){
  const y=.46+.39*Math.abs(sin(4.156*i)),a=i*2.4,t=Math.acos(-y/.99)
  const w=sin(t)*(.766+.22*cos(t)-.059*sin(3*t))
  h.oval([w*sin(a),y,w*cos(a)],[.014,.015,.013],bronze)
 }
 h.curl([[0,.91,0],[.015,1.125,-.05],[.127,1.24,0]],.057,bronze)
 h.leaf([[.07,1.16,0],[.26,1.27,-.035],[.43,1.23,.04],[.53,1.145,.117]],.118,[0,1,.4],jade,lime)
 h.oval([0,-.18,.505],[.656,.551,.288],indigo)
 for(const a of sides){
  // Gold rings at each horn base and clusters of blue split crystals.
  h.oval([a*.489,.466,.21],[.185,.177,.207],bronze)
  h.curl([[a*.45,.34,.21],[a*.6,.59,.25],[a*.79,.83,.12],[a*.72,1.21,-.028]],.184,ivory)
  h.curl([[a*.46,.31,.35],[a*.6,.58,.391],[a*.795,.816,.192],[a*.727,1.14,.023]],.039,gold)
  h.leaf([[a*.66,-.01,.035],[a*.83,.024,.11],[a*1.04,.24,.2],[a*1.08,.38,.16]],.161,[0,1,.3],indigo,ice)
  for(let i=0;i<8;i++){
   let t=-.9+1.81*i/7
   h.gem([a*(.464+.24*cos(t*1.52)),-.235+.645*t,.265+.058*(i%2)],
     [.16,.38+.085*cos(i*4),.187],i%2?rime:ice,-a*(1.76-1.32*t))
  }
  for(let i=0;i<3;i++){
   const y=.04+.077*i
   h.curl([[a*.075,y,.832],[a*.282,y+.097,.748],[a*.54,y+.233,.534],[a*(.934-i*.12),y+.414,.318]],
    .115-i*.019,i?i===1?ice:rime:indigo)
  }
  h.curl([[a*.085,-.224,.878],[a*.275,-.222,.803],[a*.54,-.11,.63],[a*.765,.029,.52]],.059,ice)
  h.gem([a*.379,-.292,.703],[.126,.083,.116],ice,.37*a)
  h.curl([[a*.302,-.521,.812],[a*.351,-.413,.889],[a*.367,-.288,.90],[a*.336,-.24,.888]],.072,teeth)
  h.oval([a*.09,-.2,.81],[.084,.048,.042],ink,.39*a)
 }
 for(let i=-2;i<=2;i++)h.gem([i*.126,-.703+.059*Math.abs(i),.503],[.09,.276-.044*Math.abs(i),.136],i%2?ice:rime,i*.149)
 h.oval([0,-.155,.819],[.146,.116,.105],[.126,.29,.57])
 h.oval([0,-.415,.769],[.347,.175,.086],ink)
 for(let j=-2;j<=2;j++)h.gem([j*.084,-.335+.018*Math.abs(j),.856],[.049,.055,.053],teeth)
 crownMark(h,.366,.681,1.04,ice)
 cast(group,h,mat)
 const jaw=sculpture()
 jaw.oval([0,-.519,.764],[.316,.088,.11],[.06,.163,.27])
 for(let j=-2;j<=2;j++)jaw.gem([j*.085,-.461,.836],[.041,.046,.044],ivory)
 const lower=cast(group,jaw,mat)
 const animate=eyes(group,mat,.295,-.059,.719,1.04,[.17,2.23,4.92],.43,.38)
 return e=>{animate(e);lower.position.y=.043-.097*e.shout-.03*e.inhale}
}

function shogun(group,mat){
 const h=sculpture()
 const bract=new T.Group()
 group.add(bract)
 const fronds=sculpture()
 // Golden scales sit proud of the skin in staggered spiral rows.
 h.oval([0,-.104,0],[.691,.786,.674],[.672,.23,.011])
 for(let j=-3;j<=2;j++){
  for(let i=0;i<16;i++){
   const a=(i+(j%2)*.5)*TAU/16,z=Math.sqrt(1-.064*j*j)
   const x=sin(a)*.684*z,y=-.10+.198*j,d=cos(a)*.671*z
   h.gem([x,y,d],[.135*z,.168,.071],i%3?gold:[1.33,.462,.012],0,a)
   h.gem([x+.057*sin(a),y+.016,d+.057*cos(a)],[.047,.07,.028],bronze,0,a)
  }
 }
 for(let j=0;j<14;j++){
  const a=j*2.399,w=.29+.37*(j%3)/2
  fronds.leaf([[0,.402,0],[w*.36*sin(a),.65,w*.36*cos(a)],[w*.63*sin(a),1.05,w*.63*cos(a)],
   [w*sin(a),1.39-(j%3)*.165,w*cos(a)]],.177,[cos(a),0,-sin(a)],jade,j%2?[.21,.791,.104]:lime)
 }
 const top=cast(bract,fronds,mat)
 h.oval([0,.244,-.033],[.823,.478,.797],lacquer)
 h.band([0,.566,-.047],.542,.04,gold,PI/2)
 h.oval([0,.263,.076],[.986,.103,.861],red)
 h.oval([0,.226,.03],[.961,.084,.873],ink)
 h.oval([0,-.05,.589],[.635,.362,.233],ink)
 h.oval([0,-.261,.65],[.462,.326,.24],red)
 for(const a of sides){
  // Kabuto crest and shikoro temple guards.
  h.leaf([[0,.319,.896],[a*.37,.476,.787],[a*.703,.751,.605],[a*.826,1.157,.34]],.132,[a*.56,-.74,.31],bronze,gold)
  h.curl([[0,.221,.916],[a*.37,.392,.891],[a*.702,.65,.704],[a*.826,1.157,.34]],.056,gold)
  h.curl([[a*.08,.29,.936],[a*.34,.531,.889],[a*.57,.76,.719],[a*.612,.94,.604]],.048,gold)
  for(let j=0;j<4;j++){
   const y=.197-j*.182,x=.656+j*.091
   h.oval([x*a,y,.001],[.312,.118,.674],j%2?lacquer:[.124,.018,.023],-.2*a)
   h.oval([x*a,y-.063,.024],[.317,.07,.671],j%2?red:bronze,-.2*a)
   for(const dx of [-.08,.056])h.oval([(x+dx)*a,y-.20*dx,.647],[.026,.028,.032],gold)
  }
  h.curl([[a*.052,.02,.856],[a*.171,.061,.849],[a*.43,.146,.774],[a*.655,.153,.615]],.066,gold)
  h.oval([a*.409,-.247,.651],[.212,.107,.128],red,.23*a)
  h.oval([a*.069,-.21,.91],[.069,.039,.06],ink,.27*a)
  h.curl([[a*.02,-.269,.891],[a*.18,-.283,.917],[a*.365,-.319,.881],[a*.559,-.264,.816]],.042,ivory)
  h.oval([a*.192,-.407,.818],[.082,.034,.052],gold,.21*a)
 }
 h.oval([0,.331,.897],[.142,.142,.078],gold)
 h.oval([0,.331,.92],[.106,.106,.078],red)
 h.gem([0,.331,1.003],[.053,.069,.026],gold)
 h.oval([0,-.162,.786],[.159,.146,.192],red)
 for(let i=-3;i<=3;i++)h.oval([i*.039,-.43,.851],[.014,.059,.03],ink)
 cast(group,h,mat)
 const animate=eyes(group,mat,.302,-.061,.716,1.02,[5.37,.64,.021],.44,.29)
 return e=>{animate(e);top.rotation.y=sin(e.t*1.6)*.12+e.shout*.6;top.rotation.x=.15*e.lunge}
}

// Vineyard spirits share their geometry. Each stem sways independently
// and only the head which signalled the move leaves its cluster.
function hydra(group,mat){
 const core=sculpture()
 for(let j=0;j<4;j++){
  const n=[1,4,6,4][j]
  for(let i=0;i<n;i++){
   const a=TAU*i/n+j*.68,d=[0,.225,.392,.28][j]
   core.oval([d*sin(a),-.921+j*.24,d*cos(a)],[.21,.233,.21],j%2?plum:grape)
  }
 }
 for(let i=0;i<8;i++){
  const a=i*PI/4
  core.leaf([[0,0,0],[.277*sin(a),.109,.277*cos(a)],[.52*sin(a),.119,.52*cos(a)],[.82*sin(a),-.098,.82*cos(a)]],.241,[cos(a),0,-sin(a)],jade,mint)
 }
 for(const a of sides){
  core.curl([[0,-.36,.22],[a*.4,-.35,.47],[a*.79,-.54,.23],[a*.929,-.303,.107],[a*.808,-.28,.174],[a*.85,-.37,.221]],.04,mint)
 }
 cast(group,core,mat)
 const head=sculpture()
 head.oval([0,0,0],[.556,.547,.524],(u,v)=>blend(grape,plum,v))
 head.curl([[0,.431,-.061],[0,.57,.006],[.092,.657,.037],[.106,.729,.034]],.064,jade)
 head.oval([0,-.234,.412],[.18,.096,.04],ink)
 for(const a of sides){
  head.leaf([[0,.476,0],[a*.118,.59,.014],[a*.348,.701,.032],[a*.568,.664,.051]],.148,[0,1,.62],jade,lime)
  head.curl([[a*.31,.292,.036],[a*.477,.379,.134],[a*.607,.55,.153],[a*.615,.706,.088]],.119,[.685,.257,.876])
  head.curl([[a*.065,.118,.507],[a*.237,.203,.461],[a*.385,.226,.323],[a*.597,.35,.178]],.05,[1.22,.283,1.68])
  head.gem([a*.123,-.235,.471],[.035,.086,.036],teeth,.22*a)
  for(let j=0;j<3;j++)head.oval([a*(.292+j*.046),-.169+.034*j,.438-.041*j],[.027,.018,.029],mint)
 }
 crownMark(head,.311,.435,.528,mint)
 const shared=head.geometry()
 const heads=[-1,0,1].map(i=>{
  const actor=new T.Group()
  actor.add(new T.Mesh(shared,mat))
  group.add(actor)
  if(i){
   const stem=sculpture()
   stem.curl([[0,0,0],[i*.593,-.132,.073],[i*.834,.135,.017],[i*.764,.32,-.031]],.148,grape)
   cast(group,stem,mat)
  }
  return {i,actor,animate:eyes(actor,mat,.222,.007,.445,.69,mint,.43,.45)}
 })
 return (e,b)=>{
  for(const {i,actor,animate} of heads){
   const lit=b.move==='heads'&&i===-b.dir&&b.phase==='warn'
   const pulse=lit?e.inhale:0
   const scale=(i?.836:1.061)+.17*pulse
   actor.scale.setScalar(scale)
   actor.position.set(i*.777+.071*sin(2*e.t+2*i),i?.156+.112*cos(e.t*2+2*i):.562+.074*cos(e.t*2),i?-.062+.22*pulse:.118)
   actor.rotation.set(.12*sin(e.t*2+i),-i*.251+.122*sin(e.t*2),i*-.17+.134*sin(e.t*2+i))
   animate(e)
  }
 }
}

// Pomegranate husk, cut garnets, gilded court robes and a solar diadem.
function emperor(group,mat){
 const h=sculpture()
 const crown=sculpture()
 const sun=new T.Group()
 group.add(sun)
 h.oval([0,-.086,0],[.824,.826,.748],(u,v)=>blend(blood,red,v+.072*cos(TAU*14*u)))
 h.oval([0,-.056,.553],[.624,.511,.239],ink)
 h.oval([0,-.168,.638],[.519,.31,.201],[.359,.009,.026])
 for(let i=0;i<7;i++){
  const a=TAU*i/7
  h.leaf([[.214*sin(a),.42,.214*cos(a)],[.339*sin(a),.654,.339*cos(a)],
   [.372*sin(a),.891,.372*cos(a)],[.621*sin(a),1.267,.621*cos(a)]],.215,[cos(a),0,-sin(a)],red,gold)
  h.gem([.621*sin(a),1.264,.621*cos(a)],[.039,.054,.042],gold)
 }
 for(let j=0;j<3;j++){
  const n=6-j
  for(let i=-n;i<=n;i++){
   const a=i*.248,d=.693-.124*j
   h.oval([d*sin(a),-.543-j*.129+.069*Math.abs(i),d*cos(a)],[.077,.098,.076],(j+i)%2?ruby:red)
  }
 }
 h.band([0,.477,0],.658,.057,bronze,PI/2)
 h.band([0,.499,0],.656,.025,gold,PI/2)
 crownMark(h,.366,.708,1.405,ruby)
 for(const a of sides){
  h.curl([[a*.047,.086,.825],[a*.271,.162,.814],[a*.552,.213,.575],[a*.881,.435,.353]],.066,gold)
  h.curl([[a*.323,.221,.748],[a*.51,.303,.611],[a*.774,.382,.526],[a*.899,.637,.372]],.046,gold)
  h.curl([[a*.074,-.222,.864],[a*.259,-.246,.844],[a*.538,-.177,.647],[a*.741,.021,.392]],.054,ivory)
  h.curl([[a*.06,-.239,.841],[a*.216,-.352,.836],[a*.32,-.61,.693],[a*.167,-.918,.491]],.056,gold)
  h.leaf([[a*.277,-.357,.663],[a*.584,-.535,.582],[a*.84,-.801,.494],[a*1.342,-.916,.231]],.397,[.44*a,1,.4],blood,red)
  for(let j=0;j<3;j++){
   const d=(.753+j*.117)*a
   h.curl([[a*.29,-.409,.723],[a*.597,-.528+j*.107,.584],[d,-.776+j*.14,.518],[a*(1.195+.061*j),-.94+j*.192,.161]],.047,gold)
  }
  h.gem([a*.718,-.085,.36],[.129,.149,.177],gold)
  h.gem([a*.738,-.086,.454],[.085,.09,.138],ruby)
  for(let i=0;i<5;i++)h.oval([a*.74,-.246-.063*i,.467],[.031,.032,.034],i%2?ruby:gold)
  h.gem([a*.742,-.56,.477],[.055,.119,.054],gold)
 }
 for(let i=0;i<32;i++){
  const t=i*TAU/32,len=i%4?1.37:1.539
  const q=sin(t),r=cos(t)
  crown.gem([1.11*q,1.11*r,-.479],[i%2?.021:.049,len-1.11,.033],i%2?ruby:gold,-t)
 }
 crown.oval([0,0,-.563],[1.106,1.106,.077],(u,v)=>blend(blood,[.73,.003,.018],v))
 crown.band([0,0,-.481],1.10,.026,ruby)
 crown.band([0,0,-.481],1.02,.016,bronze)
 crown.band([0,0,-.481],1.259,.008,bronze)
 cast(sun,crown,mat)
 h.oval([0,-.138,.81],[.09,.12,.09],[.57,.026,.04])
 h.oval([0,-.319,.807],[.112,.042,.036],ink)
 cast(group,h,mat)
 const animate=eyes(group,mat,.276,-.01,.758,.957,[5.2,.457,.101],.39,.28)
 return e=>{
  animate(e)
  sun.rotation.z=e.t*.155+e.shout*.17
  sun.scale.setScalar(1+.06*sin(e.t*1.5)+.1*e.inhale+.17*e.shout)
 }
}

export function court(kind,mat){
 const group=new T.Group()
 const animate=({oni,shogun,hydra,emperor})[kind](group,mat)
 return {group,animate}
}
