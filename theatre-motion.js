// Reversible scroll poses. No timers, random motion, or animated scale.
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*t*(t*(t*6-15)+10);};
export function theatrePose(progress,reduced=false){
 const p=clamp(progress),close=smooth(p,.72,.84);
 return {open:reduced?(p<.84?1:0):smooth(p,.10,.43)*(1-close),
  close,card:smooth(p,.84,.90),depart:smooth(p,.94,1),
  chapter:p<.24?'verse':p<.72?'reading':'collection'};
}
// An inextensible strip, integrated in equal-length sections. Both surfaces
// and side walls use these same points; the root always stays glued down.
export function ribbonPoints(length,opening,segments=48){
 const points=[{x:0,y:0}];let x=0,y=0;
 for(let i=0;i<segments;i++){
  const t=(i+.5)/segments;
  const angle=Math.sin(t*Math.PI*2)*opening*.92;
  x+=Math.cos(angle)*length/segments;y+=Math.sin(angle)*length/segments;
  points.push({x,y});
 }
 return points;
}
export const hingeAngle=open=>-Math.PI/2+open*1.20;
export function gussetPose(open,sign=1){
 const a={x:sign*.90,y:.162,z:.78};
 const c={x:sign*.90,y:.162+Math.sin(open*1.2)*.48,z:1.26-Math.cos(open*1.2)*.48};
 const d=Math.hypot(c.y-a.y,c.z-a.z);
 const mid={x:a.x+sign*Math.sqrt(.72**2-(d/2)**2),y:(a.y+c.y)/2,z:(a.z+c.z)/2};
 return {a,mid,c};
}
