import * as THREE from './vendor/three.module.js';
import {createBookFraming} from './book-framing.js?v=front-layer-1';
import {createPlantNote} from './plant-note.js?v=plant-note-1';
import {atlasOrder,atlasSprite,atlasCell} from './illustrated-garden.js?v=parts-1';

import {paperAssets} from './paper-assets.js?v=parts-1';
import {registerPaper,makePaperCard,opaqueAt} from './paper-cutouts.js?v=soft-leaf-1';
import {createCardMotion,storyState} from './card-motion.js?v=plants-label-1';
import {createBookIntroduction} from './book-introduction.js?v=plant-selection';
import {createGardenPages,updatePopupFold,addFoldMount,pageRestHeight,MEADOW_COLOR,gardenInteractive} from './popup-leaf.js?v=garden-hover-1';

// A hinged book and real, spaced paper planes. No pre-rendered book image.
export async function createPopupBook(container,plants,onOpen){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(24,1,.1,100);
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 const canvas=renderer.domElement;canvas.className='book-canvas';canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interactive pop-up botanical book. Scroll down to open the book. Keep scrolling to turn the page, browse twenty illustrated plant cards, then explore the project overview. Hover over a garden plant for its name and corpus counts. Scroll back to return. Drag horizontally to rotate the book. In the card gallery, click a card to open its plant profile, or use Left and Right to browse and Enter to open. Home returns to the book.');container.prepend(canvas);
 const interaction=document.createElement('div');interaction.className='book-interaction';interaction.setAttribute('aria-hidden','true');canvas.after(interaction);
 const book=new THREE.Group();scene.add(book);
 scene.add(new THREE.HemisphereLight(0xfffcf0,0x8caaa1,2.2));
 const sun=new THREE.DirectionalLight(0xfff4df,1.65);sun.position.set(-4,11,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-9,near:.5,far:35});sun.shadow.bias=-.0005;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun);
 const fill=new THREE.DirectionalLight(0xc5e5da,1.0);fill.position.set(7,5,-5);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.10}));floor.rotation.x=-Math.PI/2;floor.position.y=-.45;floor.receiveShadow=true;scene.add(floor);
 const materials=new Map();function mat(color){if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:1,metalness:0,flatShading:true}));return materials.get(color)}
 function box(parent,w,h,d,x,y,z,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 function line(parent,points,color){const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.55}));parent.add(m);return m}
 const halves=[new THREE.Group(),new THREE.Group()];halves.forEach(h=>book.add(h));
 const fitBookFrame=createBookFraming(camera,halves,renderer,container);
 // Faceted cream page blocks dip at the binding and rise at the outer edge.
 function pages(parent,sign){
  const shape=new THREE.Shape();shape.moveTo(0,-.07);shape.lineTo(.26,.11);shape.lineTo(.62,.20);shape.lineTo(5.78,.20);shape.lineTo(5.94,.36);shape.lineTo(5.82,pageRestHeight(5.82));for(let i=47;i>=0;i--){const x=5.82*i/48;shape.lineTo(x,pageRestHeight(x));}shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:6.72,bevelEnabled:false,steps:1,curveSegments:1});geo.translate(0,0,-3.36);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,[mat('#f5ecd8'),mat('#daccb2')]);m.scale.x=sign;m.castShadow=m.receiveShadow=true;parent.add(m);
  box(parent,6.16,.19,7.12,sign*3.08,-.12,0,'#466c59');
  box(parent,6.10,.05,7.04,sign*3.05,-.005,0,'#749176');
  for(let i=0;i<7;i++){const y=.05+i*.048;line(parent,[[sign*.64,y,3.37],[sign*5.79,y,3.37],[sign*5.90,y+.14,3.37]],'#b7a98d');line(parent,[[sign*5.9,y+.1,-3.31],[sign*5.9,y+.1,3.31]],'#b8aa91');}
  // Outer cover has a shallow, embossed botanical motif, visible when shut.
  box(parent,.035,.014,2.8,sign*3.0,-.224,0,'#b9b899');
  for(let j=0;j<6;j++){const leaf=new THREE.Mesh(new THREE.CircleGeometry(.35,5),mat('#b9b899'));leaf.rotation.x=Math.PI/2;leaf.rotation.z=j%2?.6:-.6;leaf.scale.set(.6,1.3,1);leaf.position.set(sign*3.0+(j%2?.25:-.25),-.23,-1+j*.4);parent.add(leaf)}
 }
 pages(halves[0],-1);pages(halves[1],1);
 const gardenPages=createGardenPages(halves);
 const spine=box(book,.23,.19,7.17,0,-.12,0,'#3d5f4d');
 const creasemat=new THREE.MeshStandardMaterial({color:'#d2c4a9',roughness:1});
 const crease=new THREE.Mesh(new THREE.BoxGeometry(.045,.035,6.76),creasemat);crease.position.set(0,.16,0);book.add(crease);
 // Printed meadows and a narrow winding path leave a quiet cream page margin.
 function patch(parent,points,color,y=.505){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0,48,12),mat(color));
  m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,y,(z0+z1)/2);m.receiveShadow=true;parent.add(m);return m;
 }
 for(const sign of [-1,1])patch(gardenPages.contents[sign<0?0:1],[[.35,-2.85],[5.48,-2.85],[5.48,2.88],[.38,2.88]].map(([x,z])=>[x*sign,z]),MEADOW_COLOR);
 // Show the physical closed cover while the independent, full-resolution PNGs load.
 const initialWidth=container.clientWidth,initialHeight=container.clientHeight,initialAspect=initialWidth/initialHeight;
 fitBookFrame.resize(initialWidth,initialHeight);camera.position.set(0,11.5,19);
 const initialTarget=new THREE.Vector3(0,1.67,0),initialView=Math.max(9.1,(initialWidth<700?14.7:15.2)/initialAspect);
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(initialView/(2*camera.position.distanceTo(initialTarget))));camera.aspect=initialAspect;camera.lookAt(initialTarget);camera.updateProjectionMatrix();
 halves[0].rotation.z=-Math.PI/2;halves[1].rotation.z=Math.PI/2;halves[0].position.x=-.98;spine.scale.x=5.25;spine.position.x=-.49;crease.visible=false;book.rotation.z=-Math.PI/2;book.position.x=-3;fitBookFrame(initialView,camera.position.distanceTo(initialTarget));gardenPages.syncWorld();renderer.render(scene,camera);

 const folds=[],pickables=[],specimens=[],assets=new Map();
 function fold(parent,x,z,phase=0,y=.51){const g=new THREE.Group();g.position.set(x,y,z);g.userData.phase=phase;g.userData.baseY=y;parent.add(g);folds.push(g);return g}
 const loadImage=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(`Cannot load paper component: ${src}`));i.src=src});
 await Promise.all(paperAssets.map(async part=>{const image=await loadImage(part.file);assets.set(part.key,registerPaper(image,part.bounds,renderer));}));
 const atlas=await loadImage('assets/botanical-flat-atlas.png');
 const replaced=new Set(['willow','rose','lily','violet']);
 for(const name of atlasOrder){if(replaced.has(name))continue;const c=atlasCell(name);assets.set('legacy-'+name,registerPaper(atlas,[Math.floor(c.x),Math.floor(c.y),Math.floor(c.x+c.width),Math.floor(c.y+c.height)],renderer));}
 function cutout(key,x,z,width,{height,plant=null,angle=0,phase=.25,y=.51,thickness=.07,tabs=true,mirror=false}={}){
  const asset=assets.get(key),h=height??width/asset.ratio,g=fold(gardenPages.contents[x<0?0:1],x,z,phase,y);
  g.rotation.y=angle;if(mirror)g.scale.x=-1;
  const {group,face}=makePaperCard(asset,width,h,thickness);g.add(group);
  face.userData={plant,asset:key};pickables.push(face);
  if(plant)specimens.push({name:plant,g,mesh:face});
  if(tabs)addFoldMount(g);
  return g;
 }
 // Use the supplied path on the page, with its far end gently offset toward the trellis.
 const path=makePaperCard(assets.get('11-winding-path'),2.65,5.45,.014,1.18).group;
 path.rotation.x=-Math.PI/2;path.position.set(.83,.53,3.15);gardenPages.contents[1].add(path);path.children.forEach(m=>m.castShadow=false);
 // Rear scenery: the supplied wooded silhouettes replace the generated cloud shapes.
 cutout('04-distant-hills',-2.85,-2.90,5.7,{phase:0,tabs:false});
 cutout('04-distant-hills',2.85,-2.90,5.7,{phase:0,tabs:false,mirror:true});
 cutout('05-back-left-woodland',-2.85,-2.57,5.7,{phase:.04,thickness:.09});
 cutout('06-back-right-woodland',2.85,-2.56,5.7,{phase:.06,thickness:.09});
 cutout('07-mid-shrub-strip',-2.95,-1.15,5.2,{phase:.14});
 cutout('07-mid-shrub-strip',3.00,-1.12,5.3,{phase:.14,mirror:true});
 cutout('07-mid-shrub-strip',-2.70,.35,4.9,{phase:.29});
 cutout('07-mid-shrub-strip',4.00,.20,3.2,{phase:.28,mirror:true});
 // Ivory trellis and flowering vine are separate physical cards.
 cutout('09-ivory-trellis',2.32,-1.35,3.12,{phase:.18,thickness:.10});
 cutout('10-arch-flowering-vine',2.32,-1.21,2.07,{height:2.31,y:.62,phase:.20,thickness:.075,tabs:false});
 // Ground-cover strips overlap rather than forming isolated little rows.
 for(const [x,z,w] of [[-4.55,.7,2.5],[-1.15,.7,2.2],[4.6,.9,2.3],[-4.05,2.70,3.4],[-1.65,2.74,2.9],[2.8,2.72,3.0],[4.65,2.7,1.8]])
  cutout('21-low-foliage-strip',x,z,w,{phase:.42,tabs:false,mirror:x>0});
 for(const [x,z,w] of [[-4.5,-.15,2.25],[-2.1,.70,2.6],[-.70,1.55,1.5],[3.6,.78,3.4],[4.9,1.75,1.5]])
  cutout('20-broad-leaf-clump',x,z,w,{phase:.32,tabs:false,angle:x*.015});
 // Decorative sprigs retain their generic identity: they are not relabeled as database species.
 cutout('18-pink-bud-sprig',-1.28,.30,.77,{phase:.31});
 cutout('18-pink-bud-sprig',1.36,-.45,.67,{phase:.26,mirror:true});
 cutout('19-yellow-leaf-spray',-4.55,.12,1.0,{phase:.30});
 cutout('19-yellow-leaf-spray',4.5,.18,.85,{phase:.30,mirror:true});
 cutout('15-palmate-leaves',-4.46,2.38,2.35,{phase:.48});
 cutout('16-purple-flower-spikes',-2.60,2.07,1.17,{phase:.45});
 cutout('16-purple-flower-spikes',-.70,-.15,.80,{phase:.33,mirror:true});
 cutout('17-white-small-flowers',-1.00,2.73,1.70,{phase:.50});
 cutout('17-white-small-flowers',2.00,.57,1.25,{phase:.36});
 // Principal botanical subjects use the user's larger independent PNG originals.
 cutout('08-willow-tree',-3.35,-1.66,4.16,{plant:'willow',phase:.12,thickness:.09,angle:-.025});
 cutout('12-rose-cluster',-4.37,-.05,1.97,{plant:'rose',phase:.29,mirror:true});
 cutout('12-rose-cluster',-3.15,.88,2.78,{plant:'rose',phase:.36,thickness:.08,angle:-.025});
 cutout('13-lily-cluster',3.68,1.32,2.68,{plant:'lily',phase:.39,thickness:.08,angle:.025});
 cutout('14-violet-cluster',3.18,2.70,1.37,{plant:'violet',phase:.52});
 cutout('14-violet-cluster',4.27,2.43,.91,{plant:'violet',phase:.49,mirror:true});
 // Keep the remaining plant categories discoverable, alongside the supplied scenic parts.
 const supporting=[
 ['oak',4.65,-.9,1.65],['laurel',-.75,-1.42,1.55],['holly',.73,-1.70,1.40],
 ['apple',-5.0,-.45,1.45],['barley',4.90,-.1,1.85],['wheat',3.70,-.10,1.65],['vine',5.03,1.25,1.50],
 ['tobacco',-1.30,.60,1.42],['hemp',-5.0,1.55,1.26],['myrtle',1.10,-.2,1.25],['oat',4.90,2.32,1.10],
 ['marigold',1.83,1.68,1.0],['carnation',-2.60,2.63,.85],['ivy',-3.70,2.62,.9],['primrose',-.45,2.25,.87],['rosemary',-1.65,2.19,1.05]
 ];
 for(const [name,x,z,h] of supporting)cutout('legacy-'+name,x,z,h*assets.get('legacy-'+name).ratio,{height:h,plant:name,phase:.4+(z+1)*.025,thickness:.055,angle:x*.012});
 // A thin ribbon bookmark falls over the front page edge.
 box(halves[1],.23,.014,1.2,4.8,.027,3.55,'#b88888');
 gardenPages.bindArtwork();
 let visible=true,progress=0,target=0,last=0,yaw=-.035,pitch=0,targetYaw=-.035,targetPitch=0,hovered=null,drag=null,zoom=1;
 const story=createCardMotion({scene,book,camera,renderer,container,reduced,plants,onOpen});
 const introduction=createBookIntroduction({container,book,camera,renderer,assets,reduced});
 const note=createPlantNote(container,plants);let hoverAnchor=null;
 const notePoint=new THREE.Vector3();
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function pick(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);for(const hit of raycaster.intersectObjects(pickables)){if(!hit.object.parent.parent.visible)continue;if(opaqueAt(assets.get(hit.object.userData.asset),hit.uv))return hit.object.userData.plant?{name:hit.object.userData.plant,mesh:hit.object,point:hit.object.worldToLocal(hit.point.clone())}:null;}return null;}
 function setHover(hit,keyboard=false){
  const name=typeof hit==='string'?hit:hit?.name;
  if(!name){hovered=null;hoverAnchor=null;note.hide();canvas.removeAttribute('aria-describedby');return;}
  if(name!==hovered||keyboard){
   if(typeof hit==='string'){const specimen=specimens.find(s=>s.name===name);if(!specimen)return;specimen.mesh.geometry.computeBoundingBox();hoverAnchor={mesh:specimen.mesh,point:specimen.mesh.geometry.boundingBox.getCenter(new THREE.Vector3())};}
   else hoverAnchor=hit;
  }
  hovered=name;note.show(name,{keyboard});canvas.setAttribute('aria-describedby','garden-plant-note');
 }
 function updateNote(){if(!hoverAnchor)return;notePoint.copy(hoverAnchor.point);hoverAnchor.mesh.localToWorld(notePoint);notePoint.project(camera);note.position((notePoint.x+1)*container.clientWidth/2,(1-notePoint.y)*canvas.clientHeight/2+canvas.offsetTop);}
 const openButton=document.querySelector('#book-toggle'),resetButton=document.querySelector('#book-reset');
 function updateControl(){openButton.setAttribute('aria-label',target?'Close the book':'Open the book');openButton.setAttribute('aria-expanded',String(!!target));openButton.dataset.open=target?'true':'false';container.dataset.state=target?'open':'closed';}
 function toggle(){setHover(null);if(target||story.progress>.1)story.reset();else story.openBook();}
 function reset(){setHover(null);targetYaw=-.035;targetPitch=0;zoom=1;story.reset();resize()}
 openButton.onclick=toggle;resetButton.onclick=reset;updateControl();
 interaction.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});setHover(null);drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:0};interaction.setPointerCapture(e.pointerId);interaction.style.cursor=story.progress<.1?'grabbing':'default';});
 interaction.addEventListener('pointermove',e=>{
  if(drag){const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));if(story.progress<.1){targetYaw=Math.max(-.65,Math.min(.65,targetYaw+dx*.005));if(e.pointerType!=='touch')targetPitch=Math.max(-.20,Math.min(.35,targetPitch+dy*.003));}drag.lastX=e.clientX;drag.lastY=e.clientY;}
  else if(e.pointerType!=='touch'){setHover(gardenInteractive(progress,story.progress)?pick(e):null);interaction.style.cursor=story.pick(e)?'pointer':story.progress<.1?'grab':'default';}
 });
 interaction.addEventListener('pointerup',e=>{
  if(!drag)return;const click=drag.moved<7;drag=null;interaction.releasePointerCapture(e.pointerId);
  if(click){if(gardenInteractive(progress,story.progress))setHover(pick(e));else if(story.progress<.1&&progress<.1)toggle();else story.openAt(e);}
  interaction.style.cursor=story.progress<.1?'grab':story.pick(e)?'pointer':'default';
 });
 interaction.addEventListener('pointercancel',()=>{drag=null;setHover(null)});
 interaction.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&!drag&&!note.contains(e.relatedTarget))setHover(null)});
 note.element.addEventListener('pointerleave',()=>setHover(null));
 canvas.addEventListener('keydown',e=>{if(story.key(e))return;if(e.key==='Escape'){setHover(null);return;}if(['ArrowLeft','ArrowRight','Enter','Home'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft')targetYaw=Math.max(-.65,targetYaw-.12);if(e.key==='ArrowRight')targetYaw=Math.min(.65,targetYaw+.12);if(e.key==='Enter')toggle();if(e.key==='Home')reset()});
 interaction.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoom=Math.max(.82,Math.min(1.3,zoom-e.deltaY*.001));resize()},{passive:false});
 const access=document.querySelector('#book-access');access.innerHTML=plants.map(p=>`<button data-book-plant="${p.plant}" aria-describedby="garden-plant-note">About ${p.plant}, ${p.occurrences} occurrences in ${p.records} records</button>`).join('');
 access.querySelectorAll('button').forEach(b=>{
  const show=()=>{if(gardenInteractive(progress,story.progress))setHover(b.dataset.bookPlant,true);};
  b.addEventListener('focus',show);b.addEventListener('click',show);b.addEventListener('blur',()=>setHover(null));
  b.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setHover(null);}});
 });

 let baseView=9.1;
 function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;fitBookFrame.resize(w,h);const aspect=w/h; baseView=Math.max(9.1,(w<700?14.7:15.2)/aspect)/zoom;camera.position.set(0,11.5,19);const target=new THREE.Vector3(0,1.67,0);camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(baseView/(2*camera.position.distanceTo(target))));camera.aspect=aspect;camera.lookAt(target);camera.updateProjectionMatrix();}
 new ResizeObserver(resize).observe(container);resize();
 function frame(now){requestAnimationFrame(frame);if(!visible||document.hidden)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  const scroll=story.step(dt),motion=storyState(scroll),mobile=container.clientWidth<700;
  const page= gardenPages.update(scroll);
  motion.retreat*=1-story.overview;
  progress=story.opening;
  const open=Number(progress>.001);if(target!==open){target=open;updateControl()}
  if(!gardenInteractive(progress,scroll))setHover(null);
  const closed=1-progress;halves[0].rotation.z=-closed*Math.PI*.5;halves[1].rotation.z=closed*Math.PI*.5;halves[0].position.x=-closed*.98;spine.scale.x=1+closed*4.25;spine.position.x=-closed*.49;crease.visible=progress>.1;
  folds.forEach((g,i)=>updatePopupFold(g,progress,page.fold,i%24));
  specimens.forEach(s=>{if(hovered===s.name)s.g.position.y+=.065*(1-page.fold);s.mesh.material.color.set(hovered===s.name?'#fff5dc':'#ffffff');});
  const reading=story.introduction,readingCamera=mobile?0:reading;
  yaw+=(targetYaw-yaw)*.14;pitch+=(targetPitch-pitch)*.14;book.rotation.set(pitch*(1-motion.retreat)*(1-reading),THREE.MathUtils.lerp(yaw,-.02,reading)*(1-motion.retreat)+closed*.12,-closed*Math.PI*.5);book.position.y=-.02-1.65*motion.retreat;book.position.x=-3*closed;
  book.scale.setScalar(THREE.MathUtils.lerp(1,mobile?.27:.60,motion.retreat));
  const cameraTarget=new THREE.Vector3(0,THREE.MathUtils.lerp(1.67,.25,readingCamera),0);
  camera.position.set(0,THREE.MathUtils.lerp(11.5,20,readingCamera),THREE.MathUtils.lerp(19,11,readingCamera));camera.lookAt(cameraTarget);
  const view=THREE.MathUtils.lerp(baseView,Math.min(baseView,9.4),motion.retreat)*(1-.12*readingCamera);
  fitBookFrame(view,camera.position.distanceTo(cameraTarget),page.curve);
  gardenPages.syncWorld();
  gardenPages.setIntroduction(reading);
  story.render(scroll);
  introduction.render(reading,story.introductionProgress,dt);
  if(reading>0){document.querySelector('.book-heading').style.opacity=(1-storyState(scroll).fadeTitle)*(1-reading);container.dataset.story='introduction';}
  updateNote();renderer.render(scene,camera);
 }
 requestAnimationFrame(frame);container.classList.add('is-ready');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false;showFallback()});
 function showFallback(){createBookFallback(container,plants,onOpen)}
 return {setVisible(v){visible=v;story.setEnabled(v);if(!v)setHover(null);if(v)last=performance.now()},toggle,reset};
}

export function createBookFallback(container,plants,onOpen){
 container.classList.add('book-fallback');const fallback=container.querySelector('.book-static');fallback.hidden=false;
 const supplied={willow:'08-willow-tree',rose:'12-rose-cluster',lily:'13-lily-cluster',violet:'14-violet-cluster'};
 fallback.innerHTML=plants.map(p=>{
  const part=paperAssets.find(a=>a.key===supplied[p.plant]);
  const art=part?`<svg viewBox="${part.bounds[0]} ${part.bounds[1]} ${part.bounds[2]-part.bounds[0]} ${part.bounds[3]-part.bounds[1]}"><image href="${part.file}" width="${part.size[0]}" height="${part.size[1]}"/></svg>`:`<svg viewBox="0 0 280 280">${atlasSprite(p.plant,0,0,280,280,'meet')}</svg>`;
  return `<button aria-label="About ${p.plant}" data-fallback-plant="${p.plant}">${art}</button>`;
 }).join('');
 const note=createPlantNote(container,plants);
 fallback.querySelectorAll('button').forEach(b=>{const show=()=>{note.show(b.dataset.fallbackPlant,{keyboard:b.matches(':focus-visible')});const r=b.getBoundingClientRect(),c=container.getBoundingClientRect();note.position(r.left+r.width/2-c.left,r.top+r.height/2-c.top);};b.onclick=show;b.onpointerenter=show;b.onpointerleave=e=>{if(e.pointerType!=='touch')note.hide();};b.onfocus=show;b.onblur=()=>note.hide();b.setAttribute('aria-describedby','garden-plant-note');});
 const browse=document.createElement('a');browse.className='fallback-browse';browse.href='#collection';browse.textContent='Browse plants';container.append(browse);document.querySelector('#book-toggle').hidden=true;document.querySelector('#book-reset').hidden=true;
}
