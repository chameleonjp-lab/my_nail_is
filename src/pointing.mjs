// Screen pixels. Finger contact stays below the visible tip in either view.
export const liftFor=(height,delta=0)=>Math.max(10,Math.min(height*.34,Math.min(56,Math.max(34,Math.round(height*.135)))+delta))
export function pointShift(type,box,lock,previous,x,y,delta=0){
 if(lock)return {dx:previous.u-(x-box.left)/box.width,dy:previous.v-(y-box.top)/box.height}
 return {dx:0,dy:type==='touch'?-liftFor(box.height,delta)/box.height:0}
}
