import {ornaments} from './band.mjs'

// Recover the actual ink coverage from the same paths, aspect and clipping as
// the visible coat. Never erase the magnet or the powder under a movable line.
export function frontPattern(s,aspect){
 if(!s.weave?.front)return null
 const a=document.createElement('canvas')
 a.width=512;a.height=896
 const c=a.getContext('2d',{willReadFrequently:true})
 const band=s.band&&{...s.band,dots:false,lineWidth:0}
 ornaments(c,{weave:s.weave,band,curves:s.curves},aspect)
 const rgba=c.getImageData(0,0,a.width,a.height).data
 const mask=new Uint8Array(a.width*a.height)
 for(let i=0;i<mask.length;i++)mask[i]=rgba[4*i+3]
 a.width=0
 return mask
}
