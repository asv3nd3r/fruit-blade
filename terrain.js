import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Hand-built festival landmarks. All dimensions use the local strip's axis,
// so their feet follow the same centre line as the kerbs and the player.
export function landmarks(w,index){
 const {add,point,rod,wire,bar,put,piles,solid}=w
 const red=solid([.50,.065,.021],.265,.61,'TIMBER','bark',.048)
 const dark=solid([.037,.028,.024],.18,1.24)
 const gold=solid([.67,.36,.094],.26,1.1,'METAL',null,.095)
 const cord=solid([.47,.25,.088],.38,.14)
 const paper=solid([.88,.81,.62],.5,.15,'',null,.16)
 const light=solid([1,.32,.077],.26,.14,'PAPER',null,2.16)
 const ember=solid([1,.085,.027],.17,.24,'PAPER',null,1.11)
 const moss=solid([.23,.29,.18],.32,.48,'','rock')
 const bamboo=solid([.19,.34,.114],.2,.91)
 const line=(s,u,v,from,to,r,m)=>rod(point(s,u,from),point(s,v,to),r,m)
 const disc=(s,u,h,r,f,m)=>line(s,u,u,h,h+f,r,m)
 function lamp(s,u,h,warm=true,scale=1){
  const p=(x,y)=>point(s,u+x*scale,h+y*scale)
  rod(p(0,.33),p(0,.49),.009*scale,dark)
  const g=new T.SphereGeometry(.195*scale,16,14)
  g.scale(1,1.62,1);put(g,warm?light:ember,p(0,0))
  for(let side of [-1,1]){
   disc(s,u,h+side*.288*scale-.025*scale,.105*scale,.055*scale,dark)
   disc(s,u,h+side*.245*scale,.129*scale,.011*scale,gold)
  }
  for(let j=-4;j<=4;j++){
    let r=.197*Math.sqrt(1-(j*.17)**2)
    disc(s,u,h+j*.053*scale,r*scale,.005*scale,red)
  }
  line(s,u,u,h-.32*scale,h-.48*scale,.017*scale,red)
 }
 function gate(s){
  for(const side of [-1,1]){
   const u=side*2.212
   line(s,u,u,-.14,4.36,.148,red)
   disc(s,u,0,.19,.49,dark)
   disc(s,u,.46,.19,.041,gold)
   disc(s,u,3.98,.192,.079,dark)
   disc(s,u,3.88,.16,.051,gold)
   lamp(s,side*1.74,3.06,true,.98)
  }
  bar(s,0,3.61,5.77,.155,.167,red)
  bar(s,0,3.88,.24,.44,.155,red)
  bar(s-.144,0,3.86,.416,.63,.067,gold)
  bar(s-.185,0,3.86,.365,.57,.034,dark)
  put(new T.TorusGeometry(.148,.012,5,26),gold,point(s-.218,0,3.86))
  for(let i=0;i<5;i++){
   const t=i*2*Math.PI/5,x=.075*Math.sin(t),y=.075*Math.cos(t)
   const petal=new T.SphereGeometry(.042,9,7)
   petal.scale(.82,1.22,.31);petal.rotateZ(-t)
   put(petal,gold,point(s-.22,x,3.86+y))
  }
  put(new T.SphereGeometry(.023,8,6),gold,point(s-.22,0,3.86))
  for(let j=-7;j<=7;j++){
   let x=j*.428,y=4.228+.265*(j/7)**4
   for(let [h,z,m] of [[0,.29,red],[.164,.405,dark],[.217,.47,dark]]){
    let g=new T.BoxGeometry(.448,h?.104:.28,z)
    const a=g.attributes.position
    for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+.265*(((x+a.getX(i))/3)**4-(j/7)**4))
    put(g,m,point(s,x,y+h))
   }
  }
  const curve=[]
  for(let i=0;i<=12;i++)curve.push(point(s-.08,(i-6)*.36,3.10+.32*((i-6)/6)**2))
  wire(curve,.029,cord,22,6)
  for(let i=-2;i<=2;i++){
   const u=i*.53,y=3.1+.32*(u/2.16)**2
   for(let j=0;j<4;j++){
    const k=j%2?1:-1
    const sheet=new T.BoxGeometry(.081,.115,.009);sheet.rotateZ(k*.42)
    put(sheet,paper,point(s-.08,u+.01*k,y-j*.076-.035))
   }
  }
 }
 function stoneLight(s,u){
  bar(s,u,.105,.54,.21,.54,moss)
  disc(s,u,.15,.116,.78,moss)
  bar(s,u,.9,.43,.09,.43,moss)
  bar(s,u,1.1,.277,.32,.277,light)
  for(const i of [-1,1])for(const j of [-1,1])bar(s+i*.15,u+j*.15,1.12,.045,.34,.045,dark)
  const roof=new T.CylinderGeometry(.13,.475,.186,4);roof.rotateY(Math.PI/4);put(roof,moss,point(s,u,1.336))
  put(new T.SphereGeometry(.092,9,7),moss,point(s,u,1.485))
 }
 if(index===0||index===3){
  gate(index===0?10.65:17.75)
  if(index===3){gate(12.6);gate(7.45)}
 }
 if(index===1||index===4){
  const side=index===1?1:-1
  for(let j=0;j<43;j++){
   const s=j*23.6/43+.24,u=side*(3.64+1.64*Math.sin(j*81)**2),y=9+3*Math.sin(j*64.74),v=u+.64*Math.sin(3.7*j)
   line(s,u,v,-2,y,.048+.019*Math.sin(j),bamboo)
   for(let h=0;h<7;h+=.69){
    const a=u+(v-u)*(h+2)/(y+2)
    disc(s,a,h,.06+.019*Math.sin(j),.046,cord)
   }
  }
 }
 if(index===2||index===5){
  for(let j=0;j<3;j++){
   const o=2+j*8,u=index===5?-2.24:2.69
   line(o,u,u,-.4,2.91,.053,dark)
   if(j<2){
    const curve=[]
    for(let i=0;i<=12;i++){
     const s=o+i*(8/12),h=2.82-.39*(1-((i-6)/6)**2)
     curve.push(point(s,u,h))
     if(i%3===1)lamp(s,u,h-.335,(i+j)%2===1,.692)
    }
    wire(curve,.012,dark,22,5)
   }
  }
 }
 if(index===0||index===4)for(let i=0;i<3;i++)stoneLight(4.8+i*6.48,-2.17)
 for(const [m,parts] of piles)add(mergeGeometries(parts,false),m)
 piles.clear()
 if(index===2)pagoda(w,red,dark,gold,light,moss)
}

// The temple stands on a separate rocky spur, across the first overlook.
// One rigid transform keeps the five storeys vertical on hairpin bends.
function pagoda({bar,point,rod,put,piles,add,solid},red,dark,gold,light,moss){
 const s=10,u=17
 const porcelain=solid([.91,.78,.67],.38,.28,'',null,.081)
 const window=solid([1,.39,.083],.34,.29,'',null,1.6)
 const roof=solid([.075,.103,.124],.23,1.12,'METAL')
 const plinth=point(s,u,-10)
 const g=new T.IcosahedronGeometry(1,2)
 g.scale(6.1,7.6,5.94);g.translate(...plinth);add(g,moss).userData.anchor=s
 bar(s,u,-3.54,5.9,.82,5.94,moss)
 for(let j=0;j<5;j++){
  let y=-3.13+2.01*j,r=2.23-j*.196
  bar(s,u,y,r*2+.56,.13,r*2+.56,dark)
  bar(s,u,y+.65,r*2,1.46,r*2,porcelain)
  for(let side of [-1,1]){
   for(let n=-2;n<=2;n++){
    const x=n*r*.40
    bar(s+x,u+side*r,y+.85,.036,.63,r*.35,window)
    bar(s+side*r,u+x,y+.85,r*.35,.63,.036,window)
    for(let z of [-.17,0,.17]){
     bar(s+x+z*r,u+side*r,y+.86,.075,.79,.036,dark)
     bar(s+side*r,u+x+z*r,y+.86,.036,.79,.075,dark)
    }
    bar(s+n*r*.47,u+side*(r+.05),y+.81,.16,1.62,.1,red)
    bar(s+side*(r+.05),u+n*r*.47,y+.81,.1,1.62,.16,red)
   }
   for(let h of [.26,1.29,1.47]){
    bar(s,u+side*r,y+h,.22,.109,r*2+.35,red)
    bar(s+side*r,u,y+h,r*2+.35,.109,.22,red)
   }
  }
  const span=r+.97
  for(let b=0;b<7;b++){
   const f=b/7,a=span-f*1.47
   const z=y+1.44+.75*f*f
   const beam=new T.BoxGeometry(a*2,.13+.37*f,a*2,12,1,12)
   const p=beam.attributes.position
   for(let i=0;i<p.count;i++){
    let tip=Math.abs(p.getX(i)*p.getZ(i))/(a*a)
    p.setY(i,p.getY(i)+.37*tip**4*(1-f))
   }
   beam.computeVertexNormals()
   put(beam,b===0?dark:roof,point(s,u,z))
  }
  for(let x of [-1,1])for(let z of [-1,1]){
   const p=point(s+z*(span-.29),u+x*(span-.29),y+1.31)
   put(new T.SphereGeometry(.111,10,8),light,p)
   rod(p,p.clone().add(new T.Vector3(0,.4,0)),.017,gold)
  }
 }
 rod(point(s,u,6.84),point(s,u,9.51),.098,gold,.019)
 for(let j=0;j<8;j++)put(new T.CylinderGeometry(.3-.02*j,.33-.02*j,.062,16),gold,point(s,u,7.36+j*.213))
 for(const [m,parts] of piles){
  const mesh=add(mergeGeometries(parts,false),m)
  mesh.userData.anchor=s
 }
 piles.clear()
}
