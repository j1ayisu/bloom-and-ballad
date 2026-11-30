import {motionPace} from './motion-pace-data.js?v=steady-motion-1';
const clamp=t=>Math.max(0,Math.min(1,t));

// Constant speed through the middle, with brief, smooth starts and stops.
// The old quintic curve reached 1.875 times its mean speed; this peaks at 1.163.
export function steadyEase(t,ramp=.14){
 t=clamp(t);
 if(t>1-ramp)return 1-steadyEase(1-t,ramp);
 if(t<ramp){const u=t/ramp;return ramp*(u*u*u-.5*u*u*u*u)/(1-ramp);}
 return (t-ramp*.5)/(1-ramp);
}
function invert(fn,value){
 let lo=0,hi=1;
 for(let n=0;n<42;n++){const mid=(lo+hi)*.5;if(fn(mid)<value)lo=mid;else hi=mid;}
 return (lo+hi)*.5;
}
function sample(values,t){
 const at=clamp(t)*(values.length-1),i=Math.min(values.length-2,Math.floor(at));
 return values[i]+(values[i+1]-values[i])*(at-i);
}
function inverseSample(values,value){
 let lo=0,hi=values.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(values[mid]<value)lo=mid;else hi=mid;}
 return (lo+(value-values[lo])/(values[hi]-values[lo]))/(values.length-1);
}
export function pacedStoryTime(s,mobile=false,inverse=false){
 for(const track of [motionPace.turn,motionPace[mobile?'mobile':'desktop']]){
  if(s<=track.start||s>=track.end)continue;
  const t=(s-track.start)/(track.end-track.start);
  const next=inverse?invert(steadyEase,sample(track.values,t)):inverseSample(track.values,steadyEase(t));
  return track.start+(track.end-track.start)*next;
 }
 return s;
}
