import * as T from 'three'

import {common,solidVS} from './shaders.js'

function paint(plate){
 let canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=plate?288:1024
 const c=canvas.getContext('2d')
 c.fillStyle=plate?'#ebdfbe':'#094384';c.fillRect(0,0,canvas.width,canvas.height)
 c.strokeStyle=plate?'#302a22':'#e2e3d6';c.lineWidth=plate?9:25;c.lineJoin='round'
 c.beginPath()
 if(plate)c.roundRect(14,14,996,260,21)
 else for(let i=0;i<6;i++){
  let a=i*Math.PI/3
  c.lineTo(512+482*Math.cos(a),512+552*Math.sin(a))
 }
 c.closePath();c.stroke()
 c.fillStyle=plate?'#211d15':'#ebebe6';c.textAlign='center';c.textBaseline='middle'
 if(plate){
  c.font='900 192px "Hiragino Sans","Noto Sans JP",sans-serif'
  c.fillText('果物注意',512,158)
 }else{
  c.font='800 124px "Hiragino Sans","Noto Sans JP",sans-serif';c.fillText('県 道',512,195);c.fillText('群 馬',512,847)
  c.font='bold 414px "Arial Narrow",Arial,sans-serif';c.fillText('217',512,514)
 }
 c.fillStyle='#383326'
 for(let x of [plate?62:199,plate?962:825])for(let y of (plate?[144]:[160,862])){
  c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill()
 }
 let t=new T.CanvasTexture(canvas);t.anisotropy=4;return t
}
const glaze=common+`
varying vec2 U;
varying vec3 P,N;
uniform sampler2D printMap;
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 vec3 c=texture2D(printMap,U).rgb;
 vec2 f=U*15.;
 float streak=fb(f*vec2(3.,.28));
 float scar=fb(f*4.1);
 float edge=1.-smoothstep(.015,.1,min(U.y,1.-U.y));
 float rust=smoothstep(.64,.72,.27*scar+.43*streak+.3*fb(f)+edge*.13);
 c=mix(c*c*(.38+.78*streak)*(.66+.56*scar),vec3(.16,.044,.007),rust);
 vec3 col=light(P,n,v,c,.27,.24,.68);
 float orient=smoothstep(.38,.95,dot(front,normalize(P-car)));
 col+=c*(1.-rust)*min(.41,heads(P)*20.+beam*orient*12./(dot(P-car,P-car)+25.))*halogen;
 gl_FragColor=vec4(mist(P,col),1.);
}`
export function sign(world){
 const {material,solid,add,point}=world
 const s=14.12, u=-2.248
 const local=new T.Group(),iron=solid([.296,.289,.26],.31,.67,'METAL')
 function mesh(g,m,x,y,z){
  let a=add(g,m);local.add(a);a.position.set(x,y,z);return a
 }
 let post=mesh(new T.CylinderGeometry(.032,.043,2.67,16),iron,0,1.2,0)
 for(let plate of [true,false]){
  let g=plate?new T.BoxGeometry(.831,.234,.032):new T.CylinderGeometry(.47,.47,.033,6)
  if(!plate){g.rotateX(Math.PI/2);g.rotateZ(Math.PI/6);g.scale(1,1.1547,1)}
  let y=plate?1.514:2.162
  mesh(g,iron,0,y,.05)
  let face=plate?new T.PlaneGeometry(.826,.232):new T.CircleGeometry(.467,6)
  if(!plate){face.scale(1,1.1547,1);let uv=face.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)-.5)*1.1547+.5)}
  mesh(face,material(solidVS,glaze,{printMap:paint(plate)}),0,y,.069)
  for(let f of [-.32,.32])mesh(new T.BoxGeometry(.525,.032,.06),iron,0,y+(plate?.21:1)*f,.014)
 }
 local.position.copy(point(s,u));local.rotation.set(-.037,.41,-.062,'YXZ')
 local.updateMatrixWorld(true)
 for(const child of [...local.children]){
  child.geometry.applyMatrix4(child.matrixWorld)
  child.position.set(0,0,0)
  world.road.parent.add(child)
 }
}
