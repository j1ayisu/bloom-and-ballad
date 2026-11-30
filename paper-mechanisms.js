import * as THREE from './vendor/three.module.js';
import {makePaperCard} from './paper-cutouts.js?v=soft-leaf-1';

const clamp=v=>Math.max(0,Math.min(1,v));
const TAU=Math.PI*2,STEP=TAU/3;
export const LINK_LENGTH=.42;
// Four-bar paper support: both feet stay glued down; the two links retain
// their length and keep the small upper bridge parallel to the page.
export function supportPose(amount){
 const angle=.10+clamp(amount)*.96;
 return {angle,height:LINK_LENGTH*Math.sin(angle),travel:-LINK_LENGTH*Math.cos(angle)};
}
export function updateSupport(f,amount){
 const p=supportPose(amount);
 f.links.forEach(l=>l.rotation.x=p.angle-Math.PI/2);
 f.moving.position.set(f.x,.035+p.height,f.z+p.travel);f.moving.rotation.x=p.angle-Math.PI/2;
 f.bridge.position.set(f.x,.04+p.height,f.z-.125+p.travel);
}
export const wheelIndex=angle=>((Math.round(angle/STEP)%3)+3)%3;

export function createPaperMechanisms({book,camera,renderer,assets,slots,reduced}){
 const cream=new THREE.MeshStandardMaterial({color:'#f3e7ce',roughness:1,side:THREE.DoubleSide});
 const edge=new THREE.MeshStandardMaterial({color:'#c7b898',roughness:1});
 function block(parent,w,h,d,x,y,z,material=cream){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function sheet(parent,w,d,x,y,z,material=cream){return block(parent,w,.012,d,x,y,z,material);}
 const garden=new THREE.Group();garden.name='linked-paper-garden';
 sheet(garden,2.9,1.98,0,.008,0,new THREE.MeshStandardMaterial({color:'#c4d3ac',roughness:1}));
 const flowers=[];
 for(const [i,key,x,z,w,h] of [[0,'08-willow-tree',-.63,.15,1.12,1.18],[1,'13-lily-cluster',.63,.39,1.03,1.16],[2,'12-rose-cluster',0,.79,1.2,1.34]]){
  const moving=new THREE.Group();garden.add(moving);
  const art=makePaperCard(assets.get(key),w*1.16,h*1.16,.022);moving.add(art.group);
  const links=[];
  for(const dz of [0,-.25]){
   const pivot=new THREE.Group();pivot.position.set(x,.035,z+dz);garden.add(pivot);
   const strip=new THREE.Mesh(new THREE.BoxGeometry(.23,LINK_LENGTH,.014),cream);strip.position.y=LINK_LENGTH/2;strip.castShadow=strip.receiveShadow=true;pivot.add(strip);links.push(pivot);
   sheet(garden,.28,.15,x,.032,z+dz+.035);
  }
  const bridge=sheet(garden,.25,.27,x,.05,z-.125);
  flowers.push({moving,links,bridge,x,z,i});
 }
 // A leaf-shaped paper tongue, joined to the front flower, is the part you hold.
 const tongueShape=new THREE.Shape();tongueShape.moveTo(-.19,0);tongueShape.bezierCurveTo(-.35,-.22,-.22,-.48,0,-.55);tongueShape.bezierCurveTo(.22,-.48,.35,-.22,.19,0);tongueShape.closePath();
 const tongue=new THREE.Mesh(new THREE.ExtrudeGeometry(tongueShape,{depth:.012,bevelEnabled:false,curveSegments:12}),new THREE.MeshStandardMaterial({color:'#eee1bc',roughness:1}));tongue.rotation.x=-Math.PI/2;garden.add(tongue);tongue.castShadow=true;

 const dial=new THREE.Group();dial.name='paper-volvelle';
 const wheel=new THREE.Group();dial.add(wheel);
 const disc=new THREE.Mesh(new THREE.CylinderGeometry(1.08,1.08,.024,96),edge);disc.position.y=.043;wheel.add(disc);disc.castShadow=disc.receiveShadow=true;
 const ink=document.createElement('canvas');ink.width=ink.height=2048;const ctx=ink.getContext('2d');ctx.fillStyle='#eee4ca';ctx.fillRect(0,0,2048,2048);
 const names=['rose','lily','willow'],keys=['12-rose-cluster','13-lily-cluster','08-willow-tree'];
 for(let i=0;i<3;i++){
  ctx.save();ctx.translate(1024,1024);ctx.rotate(i*STEP);
  ctx.fillStyle=['#ead6bf','#d8dfc3','#c8d9c6'][i];ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,990,-Math.PI/2-STEP/2,-Math.PI/2+STEP/2);ctx.closePath();ctx.fill();
  const a=assets.get(keys[i]),h=690,w=h*a.ratio;ctx.drawImage(a.texture.image,-w/2,-820,w,h);
  ctx.fillStyle='#42644c';ctx.textAlign='center';ctx.font='54px Georgia';ctx.fillText(names[i].toUpperCase(),0,-900);
  ctx.restore();
 }
 // Fine radial score marks belong to the wheel itself, not an HTML slider.
 ctx.strokeStyle='#6b8266';ctx.lineWidth=4;for(let i=0;i<72;i++){const a=i*TAU/72;ctx.beginPath();ctx.moveTo(1024+Math.sin(a)*935,1024+Math.cos(a)*935);ctx.lineTo(1024+Math.sin(a)*985,1024+Math.cos(a)*985);ctx.stroke();}
 const texture=new THREE.CanvasTexture(ink);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const print=new THREE.Mesh(new THREE.CircleGeometry(1.078,96),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));print.rotation.x=-Math.PI/2;print.position.y=.057;wheel.add(print);
 const cover=new THREE.Shape();cover.moveTo(-1.19,-.54);cover.lineTo(1.19,-.54);cover.lineTo(1.19,1.11);cover.quadraticCurveTo(0,1.35,-1.19,1.11);cover.closePath();
 const windowHole=new THREE.Path();windowHole.absarc(0,.57,.49,0,TAU,true);cover.holes.push(windowHole);
 const frame=new THREE.Mesh(new THREE.ExtrudeGeometry(cover,{depth:.025,bevelEnabled:true,bevelSize:.008,bevelThickness:.004,bevelSegments:1,curveSegments:48}),[cream,edge]);frame.rotation.x=-Math.PI/2;frame.position.y=.086;frame.castShadow=frame.receiveShadow=true;dial.add(frame);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.495,.009,4,64),new THREE.MeshStandardMaterial({color:'#9dad8c',roughness:1}));rim.rotation.x=-Math.PI/2;rim.position.set(0,.12,-.57);dial.add(rim);
 const pin=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.022,16),new THREE.MeshStandardMaterial({color:'#a8945f',roughness:.8}));pin.position.set(0,.124,0);pin.castShadow=true;dial.add(pin);
 const items=[{root:garden,slot:slots[0],value:.66,target:.66,kind:'garden'},{root:dial,slot:slots[1],value:0,target:0,kind:'wheel'}];
 let mobile=false,visible=false;
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.06),point=new THREE.Vector3();
 function localPoint(e,item){
  const c=item.mobile?.renderer.domElement;
  const r=mobile?c.getBoundingClientRect():renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pointer,mobile?item.mobile.camera:camera);
  item.root.updateWorldMatrix(true,false);const localRay=ray.ray.clone().applyMatrix4(item.root.matrixWorld.clone().invert());
  return localRay.intersectPlane(plane,point)?point.clone():null;
 }
 const pointerAngle=p=>Math.atan2(-p.x,-p.z);
 for(const item of items){
  const slot=item.slot;let drag=null;
  slot.addEventListener('pointerdown',e=>{
   if(e.button!==0||!visible)return;e.preventDefault();e.stopPropagation();slot.focus({preventScroll:true});slot.setPointerCapture(e.pointerId);
   const p=localPoint(e,item);drag={y:e.clientY,x:e.clientX,start:item.target,last:p?pointerAngle(p):0,moved:0};slot.classList.add('is-held');
  });
  slot.addEventListener('pointermove',e=>{
   if(!drag)return;e.preventDefault();drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));
   if(item.kind==='garden')item.target=clamp(drag.start+(drag.y-e.clientY)/Math.max(120,slot.getBoundingClientRect().height)*1.4);
   else{const p=localPoint(e,item);if(p){const next=pointerAngle(p),delta=Math.atan2(Math.sin(next-drag.last),Math.cos(next-drag.last));item.target+=delta;drag.last=next;}}
   item.dragging=true;
  });
  function release(e,cancelled=false){
   if(!drag)return;
   if(cancelled)item.target=drag.start;
   else if(drag.moved<5)item.target=item.kind==='garden'?(item.target>.5?0:1):Math.round(item.target/STEP)*STEP+STEP;
   else if(item.kind==='wheel')item.target=Math.round(item.target/STEP)*STEP;
   drag=null;item.dragging=false;slot.classList.remove('is-held');if(slot.hasPointerCapture(e.pointerId))slot.releasePointerCapture(e.pointerId);
  }
  slot.addEventListener('pointerup',e=>release(e));slot.addEventListener('pointercancel',e=>release(e,true));
  slot.addEventListener('keydown',e=>{
   const direction=['ArrowUp','ArrowRight'].includes(e.key)?1:['ArrowDown','ArrowLeft'].includes(e.key)?-1:0;
   if(!direction&&!['Enter',' ','Home','End'].includes(e.key))return;e.preventDefault();
   if(item.kind==='garden')item.target=e.key==='Home'?0:e.key==='End'?1:direction?clamp(item.target+direction*.15):item.target>.5?0:1;
   else item.target=e.key==='Home'?0:e.key==='End'?STEP*2:Math.round(item.target/STEP)*STEP+(direction||1)*STEP;
  });
  item.cancel=()=>{drag=null;item.dragging=false;slot.classList.remove('is-held');};
 }
 function mobileScene(item){
  if(item.mobile)return item.mobile;
  const r=new THREE.WebGLRenderer({alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  r.domElement.className='mechanism-canvas';r.domElement.setAttribute('aria-hidden','true');item.slot.prepend(r.domElement);
  const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xfff9e8,0x809787,2.5));const light=new THREE.DirectionalLight(0xffffff,2.3);light.position.set(-2,6,3);light.castShadow=true;light.shadow.mapSize.set(512,512);Object.assign(light.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:15});light.shadow.normalBias=.02;s.add(light);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.ShadowMaterial({opacity:.14}));ground.rotation.x=-Math.PI/2;ground.position.y=-.025;ground.receiveShadow=true;s.add(ground);
  const cam=new THREE.PerspectiveCamera(34,1,.1,30);cam.position.set(0,4.3,4.4);cam.lookAt(0,.4,0);
  item.mobile={renderer:r,scene:s,camera:cam};return item.mobile;
 }
 function positionOnBook(item){
  const paper=item.slot.closest('.intro-paper'),right=paper.classList.contains('intro-paper-right');let el=item.slot,x=0,y=0;
  while(el&&el!==paper){x+=el.offsetLeft;y+=el.offsetTop;el=el.offsetParent;}
  const w=item.slot.clientWidth,h=item.slot.clientHeight;
  const scale=Math.min(w/600*4.95/(item.kind==='wheel'?2.45:3.1),h/640*5.47/(item.kind==='wheel'?2.35:2.7));
  item.root.position.set((right?.48:-5.43)+(x+w/2)/600*4.95,.56,-2.75+(y+h*.61)/640*5.47);
  item.root.scale.setScalar(scale);item.root.rotation.set(0,0,0);
 }
 function render(amount,isMobile,dt){
  visible=amount>.8;mobile=isMobile;
  for(const item of items){
   const displayed=item.slot.clientWidth>0;
   item.root.visible=amount>.12&&displayed;
   if(!item.root.visible){item.cancel();item.target=item.kind==='garden'?.66:0;item.value=item.target;if(item.mobile)item.mobile.renderer.domElement.hidden=true;continue;}
   item.value=item.dragging||reduced?item.target:THREE.MathUtils.lerp(item.value,item.target,1-Math.exp(-dt*11));
   if(mobile){const m=mobileScene(item);m.renderer.domElement.hidden=false;if(item.root.parent!==m.scene)m.scene.add(item.root);item.root.position.set(0,0,0);item.root.scale.setScalar(1);item.root.rotation.set(0,0,0);const w=item.slot.clientWidth,h=item.slot.clientHeight;if(m.width!==w||m.height!==h){m.width=w;m.height=h;m.renderer.setSize(w,h,false);m.camera.aspect=w/h;const view=Math.max(2.8,3.15/m.camera.aspect);m.camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(view/(2*m.camera.position.distanceTo(new THREE.Vector3(0,.4,0)))));m.camera.updateProjectionMatrix();}}
   else{if(item.mobile)item.mobile.renderer.domElement.hidden=true;if(item.root.parent!==book)book.add(item.root);positionOnBook(item);}
  }
  const opening=clamp(amount)*items[0].value;
  for(const f of flowers)updateSupport(f,opening);
  const p=supportPose(opening);tongue.position.set(0,.045+p.height,.79+p.travel);tongue.rotation.x=-Math.PI/2;
  wheel.rotation.y=items[1].value;
  slots[0].setAttribute('aria-valuenow',String(Math.round(items[0].value*100)));slots[0].setAttribute('aria-valuetext',items[0].value>.5?'Paper garden unfolded':'Paper garden folded');
  const index=wheelIndex(items[1].value);slots[1].setAttribute('aria-valuenow',String(index));slots[1].setAttribute('aria-valuetext',names[index]);slots[1].querySelector('.wheel-specimen').textContent=names[index];
  if(mobile)for(const item of items)if(item.root.visible&&item.mobile)item.mobile.renderer.render(item.mobile.scene,item.mobile.camera);
 }
 return {render,hide(){visible=false;for(const item of items){item.root.visible=false;item.cancel();item.target=item.kind==='garden'?.66:0;item.value=item.target;}},dispose(){for(const item of items){item.root.removeFromParent();item.mobile?.renderer.dispose();}}};
}
