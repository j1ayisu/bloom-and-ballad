import * as THREE from './vendor/three.module.js';
import {makePaperCard} from './paper-cutouts.js?v=soft-leaf-1';
import {theatrePose,ribbonPoints,hingeAngle,gussetPose} from './theatre-motion.js';
import {theatreInk} from './theatre-content.js?v=word-colors-1';

// One paper construction in the book's own world. Mobile reuses these meshes
// in a framed camera, rather than substituting a flat animation.
export function createLyricTheatre({book,camera,renderer,assets,slot,reduced}){
 const root=new THREE.Group();root.name='lyric-paper-theatre';book.add(root);
 const paper=new THREE.MeshStandardMaterial({color:'#f1e5cb',roughness:1,side:THREE.DoubleSide});
 const sage=new THREE.MeshStandardMaterial({color:'#9db7a0',roughness:1,side:THREE.DoubleSide});
 const edge=new THREE.MeshStandardMaterial({color:'#b6a985',roughness:1});
 function box(parent,w,h,d,x,y,z,mat=paper){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 const base=box(root,4.4,.025,4.6,0,.012,.15,paper);
 // Nested die-cut arches, like a tunnel book; each has a real foot and hinge.
 const frames=[];
 for(let i=0;i<3;i++){
  const w=4.1-i*.30,h=3.45-i*.27;
  const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h*.60);s.bezierCurveTo(w/2,h*1.1,-w/2,h*1.1,-w/2,h*.60);s.closePath();
  const hole=new THREE.Path(),hw=w/2-.17;hole.moveTo(-hw,.22);hole.lineTo(-hw,h*.60);hole.bezierCurveTo(-hw,h-.06,hw,h-.06,hw,h*.60);hole.lineTo(hw,.22);hole.closePath();s.holes.push(hole);
  const pivot=new THREE.Group();pivot.position.set(0,.055+i*.028,.65+i*.34);root.add(pivot);
  const mat=new THREE.MeshStandardMaterial({color:['#779d8d','#bacbb1','#e7d6aa'][i],roughness:1,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.018,bevelEnabled:false,curveSegments:32}),[mat,edge]);mesh.castShadow=mesh.receiveShadow=true;pivot.add(mesh);
  for(const sign of [-1,1])box(root,.32,.012,.20,sign*(w/2-.17),.04+i*.028,.65+i*.34);
  frames.push({pivot,mesh,i});
 }
 const plantPivot=new THREE.Group();plantPivot.position.set(0,.162,1.26);root.add(plantPivot);
 const willow=makePaperCard(assets.get('08-willow-tree'),3.58,3.56,.032);plantPivot.add(willow.group);
 // A second folded botanical layer creates a readable foreground, with the
 // same source art and physical thickness as the garden's original pieces.
 const leaves=[];
 for(const sign of [-1,1]){
  const pivot=new THREE.Group();pivot.position.set(sign*1.48,.195,1.54);root.add(pivot);
  const art=makePaperCard(assets.get('21-low-foliage')||assets.get('07-mid-shrub-strip'),1.55,.68,.024);pivot.add(art.group);leaves.push(pivot);
 }
 // The folded support is a two-panel paper gusset with both feet on the base.
 const supports=[];
 for(const sign of [-1,1]){
  const group=new THREE.Group();root.add(group);
  const a=box(group,.16,.72,.015,0,0,0),b=box(group,.16,.72,.015,0,0,0);supports.push({a,b,sign});
 }
 function canvasTexture(canvas){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
 function textTexture(word,color){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle=color;ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#667e6555';ctx.lineWidth=2;ctx.strokeRect(12,12,1000,232);
  ctx.fillStyle='#294e40';ctx.font='italic 110px Georgia';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(word,512,135);return canvasTexture(c);
 }
 // Real curved paper ribbons. Their ink remains on the same bending surface.
 const ribbons=['mourn','Willows','wear'].map((word,i)=>{
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(48*6*3*2+48*12*3),3));
  // Build a closed, thin strip from a single inextensible centreline.
  const uv=[];for(let side=0;side<2;side++)for(let k=0;k<48;k++){const a=k/48,b=(k+1)/48;uv.push(a,0,b,0,b,1,a,0,b,1,a,1);}for(let k=0;k<48;k++)for(let j=0;j<12;j++)uv.push(k/48,j%2);
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv.map((v,i)=>i%2?1-v:v),2));
  const tex=textTexture(word,theatreInk[word]);const mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geom,mat);mesh.castShadow=true;root.add(mesh);
  const group=new THREE.Group();group.add(mesh);root.add(group);group.position.set(-1.92+i*.12,.05,1.25+i*.40);group.rotation.y=[.03,0,-.03][i];
  return {word,mesh,geom,group,i,mat,focus:0};
 });
 function bendRibbon(r,open,highlight){
  const pts=ribbonPoints(3.68,open*(.42+highlight*.46)),p=r.geom.attributes.position;let n=0;
  const width=.36,thickness=.012;
  function vertex(q,z,offset){p.setXYZ(n++,q.x,q.y+offset,z);}
  function tri(a,b,c,off){vertex(a[0],a[1],off);vertex(b[0],b[1],off);vertex(c[0],c[1],off);}
  for(const side of [1,-1])for(let k=0;k<48;k++){
   const a=pts[k],b=pts[k+1],off=side*thickness/2;
   tri([a,0],[b,0],[b,width],off);tri([a,0],[b,width],[a,width],off);
  }
  for(let k=0;k<48;k++)for(const z of [0,width]){
   const a=pts[k],b=pts[k+1];vertex(a,z,-thickness/2);vertex(b,z,-thickness/2);vertex(b,z,thickness/2);vertex(a,z,-thickness/2);vertex(b,z,thickness/2);vertex(a,z,thickness/2);
  }
  p.needsUpdate=true;r.geom.computeVertexNormals();r.geom.computeBoundingSphere();
 }
 // A printed specimen is revealed only after all folded layers have landed.
 const cardGroup=new THREE.Group();root.add(cardGroup);
 const card=box(cardGroup,1.88,.035,2.72,0,0,0,paper);
 const art=new THREE.TextureLoader().load(new URL('./assets/botanical-cards/06-willow.png',import.meta.url).href);art.colorSpace=THREE.SRGBColorSpace;art.offset.set(.042,.037);art.repeat.set(.916,.926);art.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const face=new THREE.Mesh(new THREE.PlaneGeometry(1.85,2.69),new THREE.MeshBasicMaterial({map:art,toneMapped:false,transparent:true}));face.rotation.x=-Math.PI/2;face.position.y=.02;cardGroup.add(face);
 let mobileScene=null,selected='',visible=false,lastOpen=-1;
 const target=new THREE.Vector3(),ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
 function mobileView(){
  if(mobileScene)return mobileScene;
  const r=new THREE.WebGLRenderer({alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  r.domElement.className='theatre-canvas';r.domElement.setAttribute('aria-hidden','true');slot.append(r.domElement);
  const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xfff9e8,0x799080,2.3));const l=new THREE.DirectionalLight(0xfff4df,2);l.position.set(-3,8,6);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:.1,far:20});l.shadow.normalBias=.025;s.add(l);
  const cam=new THREE.PerspectiveCamera(35,1,.1,50);cam.position.set(0,6.8,9);cam.lookAt(0,1,0);
  mobileScene={renderer:r,scene:s,camera:cam};return mobileScene;
 }
 const clickHandlers=[];
 function hit(e){
  if(!visible)return null;const m=mobileScene?.renderer.domElement,r=(m&&!m.hidden?m:renderer.domElement).getBoundingClientRect();
  mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(mouse,m&&!m.hidden?mobileScene.camera:camera);root.updateWorldMatrix(true,true);
  const hits=ray.intersectObjects(ribbons.map(r=>r.mesh));return hits.length?ribbons.find(r=>r.mesh===hits[0].object)?.word:null;
 }
 slot.addEventListener('pointermove',e=>{const word=hit(e);slot.style.cursor=word?'pointer':'';clickHandlers.forEach(fn=>fn(word,false));});
 slot.addEventListener('pointerleave',()=>clickHandlers.forEach(fn=>fn(null,false)));
 slot.addEventListener('click',e=>{const word=hit(e);if(word)clickHandlers.forEach(fn=>fn(word,true));});
 function render(amount,progress,mobile,dt){
  const state=theatrePose(progress,reduced);visible=amount>.8;root.visible=amount>.02;
  if(mobile){const m=mobileView();m.renderer.domElement.hidden=false;if(root.parent!==m.scene)m.scene.add(root);root.position.set(0,0,0);root.scale.setScalar(1);root.rotation.set(0,0,0);const w=slot.clientWidth,h=slot.clientHeight;
   if(w!==m.w||h!==m.h){m.w=w;m.h=h;m.renderer.setSize(w,h,false);m.camera.aspect=w/h;const view=Math.max(4.8,5.4/m.camera.aspect);m.camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(view/(2*m.camera.position.distanceTo(new THREE.Vector3(0,1,0)))));m.camera.updateProjectionMatrix();}
  }else{if(mobileScene)mobileScene.renderer.domElement.hidden=true;if(root.parent!==book)book.add(root);root.position.set(2.94,.56,-.85);root.scale.setScalar(.82);root.rotation.set(0,0,0);}
  const q=state.open;
  frames.forEach(f=>{const opening=Math.max(0,Math.min(1,(q-f.i*.035)/(1-f.i*.035)));f.pivot.rotation.x=hingeAngle(opening);});
  plantPivot.rotation.x=hingeAngle(q);leaves.forEach((p,i)=>p.rotation.x=hingeAngle(q)*(1-i*.02));
  for(const s of supports){
   const pose=gussetPose(q,s.sign),a=new THREE.Vector3(...Object.values(pose.a)),c=new THREE.Vector3(...Object.values(pose.c)),mid=new THREE.Vector3(...Object.values(pose.mid));
   for(const [mesh,start,end] of [[s.a,a,mid],[s.b,mid,c]]){mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().sub(start).normalize());}
  }
  for(const r of ribbons){const t=selected===r.word?1:0;r.focus+=(t-r.focus)*(reduced?1:1-Math.exp(-dt*10));if(lastOpen!==q||Math.abs(r.focus-t)>.0001)bendRibbon(r,q,r.focus);r.mat.color.set(selected&&selected!==r.word?'#c8cbbd':'#ffffff');}
  lastOpen=q;
  // All paper is underneath the specimen before this cover slides across it.
  cardGroup.visible=state.card>.001;cardGroup.position.set((1-state.card)*2.9-state.depart*2.7,.38+state.card*.06,1.1-state.card*.95);cardGroup.rotation.y=(1-state.card)*-.28;cardGroup.rotation.z=0;
  if(mobile)mobileScene.renderer.render(mobileScene.scene,mobileScene.camera);
  return state;
 }
 return {render,select(word){selected=word||'';},onWord(fn){clickHandlers.push(fn);},hide(){visible=false;root.visible=false;if(mobileScene)mobileScene.renderer.domElement.hidden=true;}};
}
