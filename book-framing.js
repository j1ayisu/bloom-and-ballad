import * as THREE from './vendor/three.module.js';

// Extend the render window above the stage. A view offset reveals the extra
// paper without changing its pixel scale or pulling the camera away.
export function createBookFraming(camera,halves,renderer,container){
 const point=new THREE.Vector3(),canvas=renderer.domElement;
 let width=1,height=1,bleed=128;
 const coverCorners=halves.map((_,side)=>{
  const corners=[];
  for(const x of [0,(side?1:-1)*6.16])for(const y of [-.24,.54])for(const z of [-3.6,3.6])corners.push([x,y,z]);
  return corners;
 });
 function frame(view,distance,curve){
  camera.clearViewOffset();camera.aspect=width/height;
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(view/(2*distance)));
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  let top=Infinity;
  const include=(x,y,z,half)=>{
   point.set(x,y,z).applyMatrix4(half.matrixWorld).project(camera);
   top=Math.min(top,(1-point.y)*height/2);
  };
  halves.forEach((half,side)=>{
   half.updateWorldMatrix(true,false);
   for(const p of coverCorners[side])include(...p,half);
  });
  if(curve)for(let i=0;i<curve.length;i++){
   const p=curve[i],u=i/(curve.length-1);
   for(const z of [-3.34,3.34]){
    const offset=.014+.13*Math.sin(curve[0].z)*u*u*z/3.34;
    include(p.x-Math.sin(p.z)*offset,p.y+Math.cos(p.z)*offset,z,halves[1]);
   }
  }
  // Only the physical browser edge is a limit now. If necessary, translate the
  // whole composition down a few pixels; distances and book size stay exact.
  const edge=12-container.getBoundingClientRect().top-top;
  const shift=edge<=-2?0:edge>=2?edge:(edge+2)**2/8;
  camera.setViewOffset(width,height,0,-bleed-shift,width,height+bleed);
  return shift;
 }
 frame.resize=(w,h)=>{
  width=w;height=h;bleed=128;
  renderer.setSize(w,h+bleed,false);
  canvas.style.position='absolute';canvas.style.top=`-${bleed}px`;
  canvas.style.width='100%';canvas.style.height=`${h+bleed}px`;
 };
 return frame;
}
