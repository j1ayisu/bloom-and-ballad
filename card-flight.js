import * as THREE from './vendor/three.module.js';
export const FLIGHT_OFFSET=.72, GALLERY_START=3.6+FLIGHT_OFFSET, CARD_INTERVAL=.55, CARD_COUNT=20;
export const STORY_END=GALLERY_START+(CARD_COUNT-1)*CARD_INTERVAL;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=THREE.MathUtils.lerp;
export const phase=(s,a,b)=>{const t=clamp((s-a)/(b-a));return clamp(t*t*t*(t*(t*6-15)+10));};
export function storyState(s){return {turn:phase(s,.18,1.16),fold:phase(s,.12,.7),retreat:phase(s,.9+FLIGHT_OFFSET,GALLERY_START),fadeTitle:phase(s,.24,1.9+FLIGHT_OFFSET),active:clamp((s-GALLERY_START)/CARD_INTERVAL,0,CARD_COUNT-1)};}
export function flightPoint(i,t,origin,mobile,out=new THREE.Vector3()){
 const angle=i*2.39996323,spread=Math.sqrt((i+.5)/CARD_COUNT),compression=mobile?.36:1,l=Math.sin(Math.PI*t);
 out.set(Math.cos(angle)*(2+spread*4.1)*compression,(Math.sin(angle)*(1.5+spread*1.4)+.6)*(mobile?.9:1),Math.sin(i*1.7)*2).lerp(origin,1-t);
 out.y+=l*(1.6+(i%3)*.32);out.x+=Math.sin(t*Math.PI*2+i*.7)*l*.40*compression;return out;
}
// Original choreography, kept separately from the contact corrections.
export function cardPose(i,s,origin,mobile=false,reduced=false,velocity=0){
 const flight=s-FLIGHT_OFFSET,delay=(i%5)*.042+Math.floor(i/5)*.021;
 const launch=phase(flight,.55+delay,1.75+delay),gather=phase(flight,1.88+delay*.45,3.6);
 const d=i-storyState(s).active,a=Math.abs(d),sign=Math.sign(d),focus=1-phase(a,0,1.1);
 // On narrow screens, make a little room while two large cards exchange focus.
 // Exact gallery stops keep their original spacing.
 const spacing=mobile?1.75+.55*Math.sin(Math.PI*storyState(s).active)**2:2.60;
 const target=new THREE.Vector3(sign*(spacing*Math.min(a,1)+Math.max(0,a-1)*(mobile?.40:.70)),.30-Math.min(a,7)*.22,-Math.min(a,12)*.67);
 const position=flightPoint(i,launch,origin,mobile).lerp(target,gather);
 const flick=Math.sin(launch*Math.PI),settle=1-gather;
 const rx=mix(-Math.PI*.32,Math.sin(i*1.13)*1.25,launch)+flick*Math.sin(i)*1.4;
 const ry=Math.cos(i*1.71)*1.8*launch+flick*(i%2?1:-1)*Math.PI*.65;
 const rz=Math.sin(i*2.1)*1.1*launch+flick*Math.sin(i*.9)*.8;
 const euler=new THREE.Euler(mix(rx,.035*focus,gather),mix(ry,-sign*Math.min(a,3)*.13,gather),mix(rz,-sign*Math.min(a,4)*.055,gather)-velocity*.018*gather);
 if(reduced){position.lerpVectors(origin,target,phase(flight,.55,3.6));euler.set(0,0,0);}
 return {position,quaternion:new THREE.Quaternion().setFromEuler(euler),scale:mix(mix(.17,.80+((i*7)%5)*.055,launch),mix(.90,1.24,focus),gather),
  bend:reduced?0:Math.sin(launch*Math.PI*2+i)*flick*settle*.20,twist:reduced?0:Math.cos(launch*Math.PI+i)*flick*settle*.10,
  visible:flight>.55+delay&&(gather<.99||a<11),launch,gather,flick,target,index:i};
}
const viewRotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(0,11.5,19),new THREE.Vector3(0,1.67,0),new THREE.Vector3(0,1,0))).invert();
export function flightOrigin(s,mobile=false,yaw=-.035,pitch=0){
 const retreat=storyState(s).retreat;
 return new THREE.Vector3(.12,.78,.7).multiplyScalar(mix(1,mobile?.27:.60,retreat)).applyEuler(new THREE.Euler(pitch*(1-retreat),yaw*(1-retreat),0))
  .add(new THREE.Vector3(0,-.02-1.65*retreat,0)).sub(new THREE.Vector3(0,2.8,1.5)).applyQuaternion(viewRotation);
}
