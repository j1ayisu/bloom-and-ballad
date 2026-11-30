import * as THREE from './vendor/three.module.js';

import {FLIGHT_OFFSET,GALLERY_START,CARD_INTERVAL,CARD_COUNT,STORY_END,clamp,phase,storyState,cardPose,flightPoint} from './card-flight.js';
import {sampleClearance} from './card-clearance.js';
import {clearanceTracks} from './card-clearance-data.js';
import {OPENING_DISTANCE,SCROLL_END,storyPosition,bookTimeline} from './book-timeline.js?v=complete-overview-1';
import {createBookChapters} from './book-chapters.js?v=plants-label-1';
import {gardenInteractive} from './popup-leaf.js?v=garden-hover-1';
export {FLIGHT_OFFSET,GALLERY_START,CARD_INTERVAL,CARD_COUNT,STORY_END,phase,storyState} from './card-flight.js';
const mix=THREE.MathUtils.lerp;
// Resolve by plant name, so changing catalogue order cannot swap the illustrations.
const cardArt=new Map(['rose','lily','barley','oak','wheat','willow','tobacco','vine','laurel','apple','myrtle','hemp','violet','holly','oat','marigold','carnation','ivy','primrose','rosemary'].map((name,i)=>[name,new URL(`./assets/botanical-cards/${String(i+1).padStart(2,'0')}-${name}.png`,import.meta.url).href]));

function roundedShape(w,h,r) {
 const s=new THREE.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
 s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}

export function createCardMotion({scene,book,camera,renderer,container,reduced,plants,onOpen}) {
 const stage=new THREE.Group();scene.add(stage);
 const geometry=new THREE.ExtrudeGeometry(roundedShape(1.88,2.72,.11),{depth:.035,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.014,curveSegments:8});
 geometry.translate(0,0,-.0175);
 // Print onto the existing front cap, with no extra plane to flicker or intersect.
 // The rear and bevel retain their paper materials and the original thickness.
 const positions=geometry.attributes.position,normals=geometry.attributes.normal,uv=geometry.attributes.uv;
 for(let i=0;i<positions.count;i++)uv.setXY(i,positions.getX(i)/1.88+.5,positions.getY(i)/2.72+.5);
 const oldGroups=geometry.groups.slice();geometry.clearGroups();
 for(const part of oldGroups){
  if(part.materialIndex!==0){geometry.addGroup(part.start,part.count,1);continue;}
  let start=part.start,material=normals.getZ(start)>0?2:0;
  for(let i=start+3;i<=part.start+part.count;i+=3){const next=i<part.start+part.count?(normals.getZ(i)>0?2:0):-1;if(next!==material){geometry.addGroup(start,i-start,material);start=i;material=next;}}
 }
 const textureLoader=new THREE.TextureLoader();
 const cards=plants.slice(0,CARD_COUNT).map((plant,i)=>{
  const bend={value:0},twist={value:0};
  const artwork=textureLoader.load(cardArt.get(plant.plant),texture=>renderer?.initTexture(texture),undefined,error=>console.warn(`Could not load ${plant.plant} card artwork`,error));
  artwork.colorSpace=THREE.SRGBColorSpace;artwork.anisotropy=Math.min(8,renderer?.capabilities.getMaxAnisotropy()??1);
  // Exclude the transparent scanning margin using UVs; original PNGs stay intact.
  artwork.offset.set(.042,.037);artwork.repeat.set(.916,.926);
  function paperMaterial(color,map=null){
   // Printed fronts should reproduce the supplied sRGB artwork. Scene lighting
   // and ACES are useful for paper edges, but flatten the ink colours.
   const material=map
    ?new THREE.MeshBasicMaterial({color,map,toneMapped:false})
    :new THREE.MeshStandardMaterial({color,roughness:.82,metalness:0});
   material.onBeforeCompile=shader=>{
   shader.uniforms.paperBend=bend;shader.uniforms.paperTwist=twist;
   shader.vertexShader='uniform float paperBend; uniform float paperTwist;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.xy -= vec2(2.0 * paperBend * position.x + paperTwist * position.y, paperTwist * position.x) * objectNormal.z;');
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z += paperBend * (position.x * position.x - 0.88) + paperTwist * position.x * position.y;');
   if(map)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','vec4 cardInk = texture2D(map, vMapUv); diffuseColor.rgb *= mix(vec3(1.0), cardInk.rgb, cardInk.a);');
  };material.customProgramCacheKey=()=> map?'printed-paper-srgb-v2':'paper-bow-v1';return material;}
  const group=new THREE.Group(),mesh=new THREE.Mesh(geometry,[paperMaterial('#fffaf0'),paperMaterial('#d6cbb5'),paperMaterial('#ffffff',artwork)]);
  mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);stage.add(group);
  // A soft contact shadow follows each card, then recedes when it enters the ordered fan.
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.35,3.2),new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false,opacity:.12}));
  shadow.position.set(.1,-.13,-.07);group.add(shadow);
  const trailGeometry=new THREE.BufferGeometry();trailGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(24*3),3));
  const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:i%2?'#a6b9ad':'#c4b276',transparent:true,opacity:0,depthWrite:false}));stage.add(trail);
  return {group,mesh,shadow,trail,bend,twist,index:i,plant:plant.plant};
 });
 const heading=document.querySelector('.book-heading'),controls=document.querySelector('.book-controls');
 const chapters=createBookChapters(container,reduced);
 const cue=document.createElement('div');cue.className='scroll-cue';cue.setAttribute('aria-hidden','true');cue.innerHTML='<span></span>';container.parentElement.append(cue);
 const meter=document.createElement('div');meter.className='card-progress';meter.setAttribute('role','group');meter.setAttribute('aria-label','Browse twenty plant cards');
 meter.innerHTML=cards.map((c,i)=>`<button aria-label="Preview ${c.plant} card, ${i+1} of 20" data-card-step="${i}"><span></span></button>`).join('');container.parentElement.append(meter);
 const status=document.createElement('div');status.className='motion-status';status.setAttribute('aria-live','polite');container.parentElement.append(status);
 const activeLink=document.createElement('button');activeLink.className='card-open-access';activeLink.type='button';activeLink.textContent='Open plant profile';activeLink.inert=true;activeLink.hidden=true;container.parentElement.append(activeLink);
 const picker=new THREE.Raycaster(),pointer=new THREE.Vector2(),canvas=container.querySelector('canvas');
 function pick(e){if(!enabled||scroll<GALLERY_START||bookTimeline(position).overview>0)return null;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);picker.setFromCamera(pointer,camera);stage.updateMatrixWorld(true);const hit=picker.intersectObjects(cards.filter(c=>c.group.visible).map(c=>c.mesh))[0];return hit?cards.find(c=>c.mesh===hit.object):null;}
 function openCard(card){if(!card||scroll<GALLERY_START||bookTimeline(position).overview>0)return false;canvas.focus({preventScroll:true});onOpen?.(card.plant);return true;}
 activeLink.onclick=()=>openCard(cards[active]);
 // Reserve the first scroll segment for opening the cover. The page-turn and
 // card choreography keep their original timeline after this offset.
 const openingDistance=OPENING_DISTANCE;
 let position=0,scroll=0,previous=0,velocity=0,active=-1,announced=-1,enabled=true,viewport=innerHeight;
 const origin=new THREE.Vector3(),offset=new THREE.Vector3();
 function measure(){const previousHeight=viewport;viewport=innerHeight;document.body.style.setProperty('--book-scroll-length',`${Math.ceil(SCROLL_END*viewport)}px`);if(previousHeight!==viewport&&document.body.classList.contains('home-view'))window.scrollTo({top:position*viewport,behavior:'instant'});}
 measure();addEventListener('resize',measure,{passive:true});
 function go(index){window.scrollTo({top:storyPosition(GALLERY_START+clamp(index,0,CARD_COUNT-1)*CARD_INTERVAL)*viewport,behavior:reduced?'instant':'smooth'});}
 meter.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>go(i));
 function step(dt){
  if(!enabled)return scroll;
  const target=clamp(window.scrollY/viewport,0,SCROLL_END);
  previous=scroll;position=reduced?target:mix(position,target,1-Math.exp(-dt*12));
  if(Math.abs(position-target)<.0001)position=target;
  scroll=bookTimeline(position,container.clientWidth<700,reduced).story;
  velocity=mix(velocity,clamp((scroll-previous)/Math.max(dt,.001),-5,5),1-Math.exp(-dt*7));
  return scroll;
 }
 function render(s){
  chapters.render(position,s);
  const state=storyState(s),mobile=container.clientWidth<700;
  const labelIndex=Math.round(state.active);
  if(labelIndex!==active){active=labelIndex;meter.querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===active);b.setAttribute('aria-current',i===active?'step':'false');});}
  if(s>=GALLERY_START&&announced!==active){announced=active;status.textContent=`${cards[active].plant}, card ${active+1} of 20. Press Enter to open plant profile.`;}
  if(s<.12&&announced!==-1){announced=-1;status.textContent='';}
  const overview=bookTimeline(position).overview,inGallery=s>GALLERY_START-.1&&overview===0;
  const handoff=document.querySelector('.research-handoff');if(handoff)handoff.hidden=position<SCROLL_END-.08;
  activeLink.hidden=!inGallery;activeLink.inert=!inGallery;activeLink.textContent=`Open ${cards[active].plant} profile`;
  document.querySelector('#book-access').inert=!gardenInteractive(bookTimeline(position).opening,s);
  meter.classList.toggle('is-visible',inGallery);meter.inert=!inGallery;meter.setAttribute('aria-hidden',String(!inGallery));
  heading.style.opacity=1-state.fadeTitle;heading.style.translate=`0 ${-state.fadeTitle*35}px`;
  cue.style.opacity=String(1-phase(s,.02,.3));controls.classList.toggle('in-card-story',s>.12);
  container.dataset.story=s<.12?'garden':s<1.16?'page-turn':s<2.55+FLIGHT_OFFSET?'flight':s<GALLERY_START?'settling':'gallery';
  container.dataset.card=String(active+1);
  stage.position.set(0,2.8+overview*8,1.5);stage.visible=overview<.99;stage.quaternion.copy(camera.quaternion);stage.updateMatrixWorld(true);book.updateMatrixWorld(true);
  origin.set(.12,.78,.7);book.localToWorld(origin);stage.worldToLocal(origin);
  const track=clearanceTracks[(mobile?'mobile':'desktop')+(reduced?'Reduced':'')];
  for(const card of cards){
   const i=card.index,pose=cardPose(i,s,origin,mobile,reduced,velocity);
   sampleClearance(track,s,i,offset);
   card.group.position.copy(pose.position).add(offset);
   card.group.quaternion.copy(pose.quaternion);
   card.group.scale.setScalar(pose.scale);card.group.visible=pose.visible;
   card.shadow.material.opacity=.12*pose.gather;
   card.bend.value=pose.bend;card.twist.value=pose.twist;
   const showTrail=!reduced&&i%3===0&&pose.launch>.06&&pose.launch<.96&&pose.gather<.9;
   card.trail.visible=showTrail;
   if(showTrail){
    const attr=card.trail.geometry.attributes.position,temp=new THREE.Vector3();
    for(let k=0;k<24;k++){
     flightPoint(i,Math.max(0,pose.launch-.085*(1-k/23)),origin,mobile,temp);
     temp.lerp(pose.target,pose.gather).add(offset);attr.setXYZ(k,temp.x,temp.y,temp.z);
    }
    attr.needsUpdate=true;card.trail.geometry.computeBoundingSphere();card.trail.material.opacity=.19*pose.flick*(1-pose.gather);
   }
  }
 }
 return {step,render,get opening(){return bookTimeline(position).opening},get overview(){return bookTimeline(position).overview},get introduction(){return bookTimeline(position).introduction},get introductionProgress(){return bookTimeline(position).reading},get progress(){return scroll},get active(){return active},go,pick,openAt(e){return openCard(pick(e));},
  openBook(){window.scrollTo({top:openingDistance*viewport,behavior:reduced?'instant':'smooth'});},
  setEnabled(v){enabled=v;},reset(){window.scrollTo({top:0,behavior:reduced?'instant':'smooth'});},
  key(e){if(e.key==='Enter'&&scroll>.1&&bookTimeline(position).overview===0){e.preventDefault();openCard(cards[active]);return true;}if(e.key==='ArrowRight'&&scroll>=GALLERY_START&&bookTimeline(position).overview===0){e.preventDefault();go(active+1);return true;}if(e.key==='ArrowLeft'&&scroll>=GALLERY_START&&bookTimeline(position).overview===0){e.preventDefault();go(active-1);return true;}return false;}};
}

let sharedShadow;
function shadowTexture(){
 if(sharedShadow)return sharedShadow;
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=160;const ctx=canvas.getContext('2d');
 const gradient=ctx.createRadialGradient(64,80,12,64,80,78);gradient.addColorStop(0,'rgba(48,59,49,.8)');gradient.addColorStop(.65,'rgba(48,59,49,.32)');gradient.addColorStop(1,'rgba(48,59,49,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,160);sharedShadow=new THREE.CanvasTexture(canvas);return sharedShadow;
}
