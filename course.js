// A long, smooth, unit-speed centre line. Nothing is allocated per metre
// travelled. The integral repeats by translation, so even the far end joins.
import {Vector3} from 'three'
const period=4800, n=period*10, k=2*Math.PI/period
const X=new Float64Array(n+1), Z=new Float64Array(n+1)
export function heading(s){
 const a=k*s
 return .61*Math.cos(77*a+.52)-.43*Math.cos(39*a-.37)+.146*Math.sin(135*a-.67)+.175*Math.sin(11*a)
}
export const forward=s=>new Vector3(Math.sin(heading(s)),0,-Math.cos(heading(s)))
export const right=s=>new Vector3(Math.cos(heading(s)),0,Math.sin(heading(s)))
for(let i=0;i<n;i++){
 const a=heading((i+.5)*.1)
 X[i+1]=X[i]+.1*Math.sin(a)
 Z[i+1]=Z[i]-.1*Math.cos(a)
}
export function point(s,u=0,h=0){
 const r=Math.floor(s/period),j=(s-period*r)*10,i=Math.min(n-1,Math.floor(j)),t=j-i, a=heading(s)
 return new Vector3(X[n]*r+X[i]+(X[i+1]-X[i])*t+u*Math.cos(a),h,Z[n]*r+Z[i]+(Z[i+1]-Z[i])*t+u*Math.sin(a))
}
export const length=24
export const lampStart=14
export const lampAt=i=>point(lampStart+i*length,1.56,3.93)
export const lamps=[lampAt(0),lampAt(1)]
// Bend a reusable strip of geometry along the current stretch of the pass.
// Keep all original coordinates so that backtracking never accumulates error.
export function stream(batches){
 const table=new Float64Array(2048*4)
 const state=batches.map((b,i)=>({
  index:NaN, objects:b.map(mesh=>{
   const g=mesh.geometry, p=g.attributes.position, norm=g.attributes.normal
   const raw=new Float32Array(p.array),orig=norm&&new Float32Array(norm.array)
   return {g,p,norm,raw,orig,anchor:mesh.userData.anchor}
  })
 }))
 function place(group,index){
   group.index=index
   const s0=index*length-12
   for(let i=0;i<2048;i++){
    const s=s0+i*.025,p=point(s),a=heading(s)
    table[4*i]=p.x;table[4*i+1]=p.z;table[4*i+2]=Math.cos(a);table[4*i+3]=Math.sin(a)
   }
   for(const {g,p,norm,raw,orig,anchor} of group.objects){
    const out=p.array, nor=norm?.array
    for(let i=0;i<raw.length;i+=3){
     const t=(12+(anchor??-raw[i+2]))*40, j=Math.min(2046,Math.max(0,Math.floor(t))), a=j*4, f=t-j
     const x=table[a]+f*(table[a+4]-table[a]), z=table[a+1]+f*(table[a+5]-table[a+1])
     const c=table[a+2]+f*(table[a+6]-table[a+2]), d=table[a+3]+f*(table[a+7]-table[a+3])
     const dz=anchor===undefined?0:raw[i+2]+anchor
     out[i]=x+raw[i]*c-dz*d;out[i+2]=z+raw[i]*d+dz*c
     if(nor){
      nor[i]=orig[i]*c-orig[i+2]*d
      nor[i+2]=orig[i]*d+orig[i+2]*c
     }
    }
    p.needsUpdate=true
    if(norm)norm.needsUpdate=true
    g.computeBoundingSphere()
   }
 }
 let first=null,lit=null
 return s=>{
  const i=Math.floor(s/length)-2
  if(i!==first){
   first=i
   for(let j=i;j<i+state.length;j++){
    const group=state[(j%state.length+state.length)%state.length]
    if(group.index!==j)place(group,j)
   }
  }
  const l=Math.floor((s-lampStart)/length)
  if(l!==lit){
   lit=l
   lamps[0].copy(lampAt(l));lamps[1].copy(lampAt(l+1))
   return true
  }
  return false
 }
}

// A wide lay-by opens towards the valley every third strip. This curve is
// shared by the shoulder mesh, fruit launch sites and movement limits.
export function shoulder(s){
 const a=((s%72)+72)%72-48
 if(a<0||a>14)return 0
 return (Math.floor(s/72)%2===0?3.84:2.95)*Math.sin(a*Math.PI/14)**2
}
