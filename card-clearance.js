import * as THREE from './vendor/three.module.js';
import {cardPose,flightOrigin,CARD_COUNT,GALLERY_START,FLIGHT_OFFSET,clamp} from './card-flight.js';

// Conservative oriented envelopes include the real bevel and the shader bow.
// Contact correction prefers depth, allowing a little sideways give instead of
// forcing the cards into rows or assigning each one a permanent depth lane.
export function cardEnvelope(p,padding=.065){
 const axes=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)].map(v=>v.applyQuaternion(p.quaternion));
 const h=[.958*p.scale+padding,1.378*p.scale+padding,(.0315+.88*Math.abs(p.bend)+1.321*Math.abs(p.twist))*p.scale+padding];
 return {p:p.position,axes,h,radius:Math.hypot(...h),visible:p.visible,index:p.index};
}
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
function radius(e,n){return Math.abs(dot(e.axes[0],n))*e.h[0]+Math.abs(dot(e.axes[1],n))*e.h[1]+Math.abs(dot(e.axes[2],n))*e.h[2];}
export function contact(a,b){
 if(!a.visible||!b.visible)return null;
 const delta=new THREE.Vector3().subVectors(b.p,a.p);
 if(delta.lengthSq()>(a.radius+b.radius)**2)return null;
 const axes=[...a.axes,...b.axes];for(const x of a.axes)for(const y of b.axes){const v=new THREE.Vector3().crossVectors(x,y);if(v.lengthSq()>1e-10)axes.push(v.normalize());}
 let best=null,cost=Infinity;
 for(const n of axes){
  const distance=dot(delta,n),overlap=radius(a,n)+radius(b,n)-Math.abs(distance);
  if(overlap<=0)return null;
  const weight=.10*(n.x*n.x+n.y*n.y)+n.z*n.z;
  const price=overlap/Math.sqrt(weight);
  if(price<cost){cost=price;const sign=distance>=0?1:-1;best=new THREE.Vector3(.10*n.x,.10*n.y,n.z).multiplyScalar(sign*(overlap+.0001)/weight);}
 }
 return best;
}
export function resolveContacts(poses,iterations=64,padding=.065){
 const envelopes=poses.map(p=>cardEnvelope(p,padding));
 for(let pass=0;pass<iterations;pass++){
  let max=0;
  for(let k=0;k<poses.length;k++)for(let l=k+1;l<poses.length;l++){
   const i=pass%2?poses.length-1-l:k,j=pass%2?poses.length-1-k:l;
   const push=contact(envelopes[i],envelopes[j]);if(!push)continue;
   max=Math.max(max,push.length());push.multiplyScalar(.505);poses[i].position.sub(push);poses[j].position.add(push);
  }
  if(max<.0002)break;
 }
 return poses;
}

export const CLEARANCE_START=.55+FLIGHT_OFFSET, CLEARANCE_END=GALLERY_START;
// Bake a reversible trajectory. Neighbouring poses share their contact offsets,
// so a card anticipates an encounter instead of suddenly jumping on contact.
export function buildClearanceTrack(mobile=false,reduced=false,{step=.006,yaw=-.035,pitch=0}={}){
 const count=Math.ceil((CLEARANCE_END-CLEARANCE_START)/step)+1,dt=(CLEARANCE_END-CLEARANCE_START)/(count-1);
 const base=[],frames=[];
 for(let n=0;n<count;n++){
  const s=CLEARANCE_START+n*dt,origin=flightOrigin(s,mobile,yaw,pitch),poses=Array.from({length:CARD_COUNT},(_,i)=>cardPose(i,s,origin,mobile,reduced));
  base.push(poses.map(p=>p.position.clone()));
  frames.push(poses);
 }
 // Work back from the untouched gallery: cards choose a route that can land
 // naturally, instead of getting trapped behind a neighbour at the end.
 for(let n=count-2;n>=0;n--){
  for(let i=0;i<CARD_COUNT;i++)frames[n][i].position.add(frames[n+1][i].position.clone().sub(base[n+1][i]).multiplyScalar(.95));
  resolveContacts(frames[n]);
 }
 // Alternating passes distribute avoidance before and after each crossing.
 for(let i=0;i<CARD_COUNT;i++)frames[0][i].position.copy(base[0][i]);
 for(let pass=0;pass<8;pass++)for(let k=1;k<count-1;k++){
  const n=pass%2?count-1-k:k;
  for(let i=0;i<CARD_COUNT;i++){
   const offset=frames[Math.max(0,n-1)][i].position.clone().sub(base[Math.max(0,n-1)][i]).add(frames[Math.min(count-1,n+1)][i].position.clone().sub(base[Math.min(count-1,n+1)][i])).multiplyScalar(.5);
   frames[n][i].position.lerp(base[n][i].clone().add(offset),.65);
   frames[n][i].position.lerp(base[n][i],.004);
  }
  resolveContacts(frames[n],48);
 }
 // Fixed endpoints avoid moving the book or changing the established gallery.
 const values=frames.map((ps,n)=>ps.flatMap((p,i)=>p.position.clone().sub(base[n][i]).toArray()));
 return {start:CLEARANCE_START,end:CLEARANCE_END,step:dt,values};
}
export function sampleClearance(track,s,index,out=new THREE.Vector3()){
 if(s<track.start||s>track.end)return out.set(0,0,0);
 const t=clamp((s-track.start)/track.step,0,track.values.length-1),a=Math.floor(t),b=Math.min(a+1,track.values.length-1),f=t-a,k=index*3;
 const av=track.values[a],bv=track.values[b];return out.set(av[k]+(bv[k]-av[k])*f,av[k+1]+(bv[k+1]-av[k+1])*f,av[k+2]+(bv[k+2]-av[k+2])*f);
}
