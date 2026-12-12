// Hand typeset in a single local atlas. No remote images, fonts or trademarks.
import * as T from 'three'
export const menu=[
 // paper, ink, flash, headline, smallprint, silhouette
 ['#153e2a','#f4edbd','#c4b135','濃い茶','石臼挽き　緑茶',1],
 ['#ffe5a8','#3f3316','#51984a','山の茶','香るほうじ茶',1],
 ['#a4e3ed','#12428d','#1799c6','谷川水','奥山の天然水',2],
 ['#dc1c17','#fff6de','#173960','YAMA','強炭酸コーラ',3],
 ['#ef9120','#fff7cb','#9e390c','みかん','果汁 100%',2],
 ['#e2e8cf','#133e46','#5d9baa','しずく','白ぶどうサイダー',1],
 ['#1a2b41','#eee9d0','#b59556','PASS','PREMIUM BLACK',0],
 ['#b5834a','#232027','#fff6cc','珈琲','喫茶店の微糖',0],
 ['#fee8cc','#bf2922','#df9b5c','紅茶','ロイヤルミルク',3],
 ['#b8de3d','#344213','#f5f2b0','ゆず','完熟柚子',3],
 ['#28679b','#fffaf1','#81d3dc','AO','ION WATER',1],
 ['#ece9e0','#384681','#ce2539','ラムネ','しゅわっと爽快',1],
 ['#63283b','#ffe3c4','#df4651','ぶどう','山の果実',3],
 ['#cfb78d','#251914','#fffada','PASS','CAFE AU LAIT',0],
 ['#4a211c','#efc799','#c12c24','珈琲','深煎り 無糖',0],
 ['#f6bfb4','#981635','#dc3775','白桃','とろける果実',2]
]
export const prices=[100,110,120,130,140,150,160,170]
export const marks={
 title:[1028,262,1016,114],logo:[1028,387,508,160],warn:[1544,387,500,160],
 food:[1028,556,192,462],room:[1228,556,192,462],banner:[1428,556,616,162],
 panel:[1428,726,616,164],wood:[1428,898,616,120]
}
export function printShop(){
 const cv=document.createElement('canvas')
 cv.width=2048;cv.height=1024
 const c=cv.getContext('2d',{alpha:false})
 const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const ball=(color,x,y,size)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill()}
 const ink=(s,x,y,size,color,w,italic=false,weight=900)=>{
  c.fillStyle=color;c.font=(italic?'italic ':'')+weight+' '+size+'px "Arial Black",Arial,"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,w)
 }
 const region=([x,y,w,h],paint)=>{
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint(w,h);c.restore()
 }
 for(let i=0;i<16;i++){
  const [paper,color,accent,word,sub,form]=menu[i]
  region([i%4*256,Math.floor(i/4)*256,256,256],()=>{
   fill(paper,0,0,256,256)
   fill(accent,0,8,256,5);fill(accent,0,237,256,5)
   if(!form){
    for(const r of [71,64,57]){c.beginPath();c.arc(128,119,r,0,Math.PI*2);c.strokeStyle=accent;c.lineWidth=2;c.stroke()}
    fill(paper,31,90,196,62)
    ink('MT. 217',128,72,13,color,122)
    ink('珈琲専門',128,163,18,color,90)
   }else if([0,1,8].includes(i)){
    for(let k=0;k<5;k++){
     c.beginPath();c.ellipse(49+k*33,45+Math.abs(2-k)*13,22,6,k%2?-.85:.78,0,Math.PI*2)
     c.fillStyle=accent;c.fill()
    }
    ink('峠の',127,72,21,color,100)
    fill(accent,65,167,117,3)
   }else if([4,5,9,12,15].includes(i)){
    for(let k=0;k<3;k++){
     const x=60+k*63,y=51+k%2*109
     ball(accent,x,y,29);ball(paper,x,y,26);ball(accent,x+1,y,22)
     c.fillStyle='#366526';c.beginPath();c.ellipse(x+18,y-26,15,6,-.5,0,7);c.fill()
    }
   }else{
    c.beginPath();c.moveTo(-6,77);c.lineTo(84,42);c.lineTo(110,62);c.lineTo(161,19);c.lineTo(226,63);c.lineTo(258,38);c.lineTo(258,75);c.lineTo(-6,102);c.fillStyle=accent;c.fill()
    for(let k=0;k<5;k++){
     c.beginPath();c.moveTo(0,165+6*k);c.bezierCurveTo(140,172+6*k,130,136+6*k,256,141+6*k);c.lineWidth=2;c.strokeStyle=color;c.stroke()
    }
   }
   ink(word,128,117,51,color,158,i===3||i===6||i===10)
   ink(sub,128,204,17,color,140)
   ink('奥山飲料   •   '+(form===0?185:form===3?350:500)+' ml',128,224,10,color,164)
   for(let j=0;j<8;j++)fill(color,2+j*3,168,1+j%2,47)
  })
 }
 for(let k=0;k<2;k++)for(let i=0;i<8;i++){
  region([1024+i*128,k*128,128,128],()=>{
   fill('#e4dfcc',0,0,128,128)
   fill(k?'#b71f15':'#045bb5',0,71,128,57)
   ink('¥'+prices[i],64,39,48,'#0f151d',113)
   ink(k?'あったかい':'つめたい',64,97,28,'white',117)
  })
 }
 region(marks.title,(w,h)=>{
  fill('#dbd5be',0,0,w,h)
  fill('#9e0f22',0,0,w,7);fill('#9e0f22',0,h-7,w,7)
  ball('#ce2026',73,57,37);ink('山',73,58,52,'white',70)
  ink('峠の茶屋',311,60,66,'#191e28',311);ink('O K U Y A M A',693,60,45,'#9e0f22',368,true)
  ink('217',943,57,57,'#191e28',122,true)
 })
 region(marks.logo,(w,h)=>{
  fill('#c3141e',0,0,w,h)
  ink('OkuYama',w/2,60,96,'#fffbe9',w*.94,true)
  ink('奥 山 飲 料 株 式 会 社',w/2,128,30,'#ffd5a6',w*.7)
 })
 region(marks.warn,(w,h)=>{
  fill('#e9e2cc',0,0,w,h);fill('#ffc126',0,0,w,44)
  ink('▲　ご 注 意',w/2,23,31,'#1c2023',w*.82)
  ink('商品は取り出し口からお取りください',w/2,79,23,'#262728',w*.9)
  ink('取扱番号  GN – 217 – 46',w/2,123,25,'#a22e23',w*.86)
 })
 for(let j=0;j<2;j++)region(j?marks.room:marks.food,(w,h)=>{
  const bg=j?'#d8c08c':'#8e241c',fg=j?'#281b17':'#f9e8c9'
  fill(bg,0,0,w,h)
  c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(11,11,w-22,h-22)
  const s=j?'山の宿':'そば処'
  for(let k=0;k<3;k++)ink(s[k],w/2,91+k*140,118,fg,w*.78)
 })
 region(marks.banner,(w,h)=>{
  fill('#151c2f',0,0,w,h);ball('#c9bb95',90,80,58)
  ink('峠',90,83,73,'#141828',112)
  ink('手打ち蕎麦',378,84,80,'#eee0bc',407)
 })
 region(marks.panel,(w,h)=>{
  fill('#131725',0,0,w,h)
  ink('¥ 0',144,91,126,'#ff3f1e',215)
  ink('販売中',453,60,76,'#ff872e',240)
  ink('おつり   取出口',459,124,27,'#e4e1d7',235)
 })
 region(marks.wood,(w,h)=>{
  fill('#39271e',0,0,w,h);ink('御食事処　山乃屋',w*.5,65,77,'#f6dbab',530)
 })
 const map=new T.CanvasTexture(cv)
 map.anisotropy=4
 return map
}
