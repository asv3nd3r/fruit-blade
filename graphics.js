// Keep the original three IDs in saved settings. Ultra is opt-in on desktop.
export const qualityModes=touch=>touch?[2,0,1]:[2,0,1,3]
export function qualityMode(touch,saved){
 return qualityModes(touch).includes(saved)?saved:touch?0:1
}

export function profile(touch,mode,step=0){
 mode=qualityMode(touch,mode)
 const caps=touch?[964000,1570000,524000]:[1890000,3250000,832000,3840*2160]
 const budget=mode===0?[caps[0],touch?708000:1260000,caps[2]][step]:caps[mode]
 const ultra=mode===3
 const low=mode===2||mode===0&&step===2
 const reduced=mode===0&&(step>0||touch)
 return {
  budget,
  samples:low||reduced?0:touch?2:4,
  quality:low?.06:reduced?.34:touch?.61:ultra?1:.88,
  fog:low?.29:reduced?.38:ultra?.625:.5,
  reflection:low?.28:reduced?.36:ultra?.625:.47,
  drops:low?(touch?.29:.42):reduced?.61:touch?.78:1
 }
}

// Preserve the viewport aspect ratio even on devices with small GPU limits.
export function renderSize(plan,width,height,dpr,maxWidth,maxHeight){
 const x=Math.max(1,width),y=Math.max(1,height)
 const k=Math.min(dpr,Math.sqrt(plan.budget/(x*y)),maxWidth/x,maxHeight/y)
 const even=(v,limit)=>Math.min(limit,Math.max(64,2*Math.round(k*v*.5)))
 return [even(x,maxWidth),even(y,maxHeight)]
}
