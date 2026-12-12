// One setting is saved. A phone chooses a smaller render target and lower
// fill costs than a desktop even at the same CSS viewport or pixel ratio.
export function profile(touch,mode,step=0){
 const caps=touch?[964000,1570000,524000]:[1890000,3250000,832000]
 const budget=mode===0?[caps[0],touch?708000:1260000,caps[2]][step]:caps[mode]
 const low=mode===2||mode===0&&step===2
 const reduced=mode===0&&(step>0||touch)
 return {
  budget,
  samples:low||reduced?0:touch?2:4,
  quality:low?.06:reduced?.34:touch?.61:.88,
  fog:low?.29:reduced?.38:.5,
  reflection:low?.28:reduced?.36:.47,
  drops:low?(touch?.29:.42):reduced?.61:touch?.78:1
 }
}
