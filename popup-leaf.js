import * as THREE from './vendor/three.module.js';

const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=t=>{t=clamp(t);return clamp(t*t*t*(t*(t*6-15)+10));};
const phase=(s,a,b)=>smooth((s-a)/(b-a));
export const LEAF_WIDTH=5.82,LEAF_SEGMENTS=48;
export const MEADOW_COLOR='#b1c493';
const STEP=LEAF_WIDTH/LEAF_SEGMENTS;

// One resting profile is shared by the page block, turning paper and artwork.
// The gutter dips into the binding instead of sitting on a rectangular platform.
export function pageRestHeight(x){
 const r=Math.min(LEAF_WIDTH,Math.abs(x)),t=clamp(r/.70);
 return .15+.34*(1-(1-t)*(1-t))+.016*Math.sin(Math.PI*r/LEAF_WIDTH);
}
export function pageTurnState(s){
 const turn=phase(s,.18,1.16);
 return {fold:phase(s,.12,.70),turn,angle:Math.PI*turn};
}
// Keep every input path active throughout the unfolded garden's resting interval.
export function gardenInteractive(opening,story){
 return opening>.94&&pageTurnState(story).fold===0;
}

// Inextensible strips: each section retains its resting arc length, with the
// outer sections trailing the spine. The same field deforms the attached art.
// Inspired by the curved-sheet / resting-profile approach in LeafThrough;
// this implementation is specific to our physical pop-up layers.
export function buildLeafCurve(s){
 const state=pageTurnState(s),curve=[];
 let x=0,y=pageRestHeight(0)+.022*state.turn;
 const curl=.90*Math.sin(state.angle);
 for(let i=0;i<=LEAF_SEGMENTS;i++){
  const u=i/LEAF_SEGMENTS,frame=state.angle-curl*Math.pow(u,1.15);
  if(i){
   const r0=(i-1)*STEP,r1=i*STEP,dy=pageRestHeight(r1)-pageRestHeight(r0);
   const middle=(i-.5)/LEAF_SEGMENTS;
   const angle=state.angle-curl*Math.pow(middle,1.15)+Math.atan2(dy,STEP)*Math.cos(state.angle);
   const length=Math.hypot(STEP,dy);x+=Math.cos(angle)*length;y+=Math.sin(angle)*length;
  }
  curve.push(new THREE.Vector4(x,y,frame,0));
 }
 // The old left-page paper settles into the existing page block only as the
 // moving leaf comes down over it. No added block, scene swap or floating lid.
 for(let i=0;i<=LEAF_SEGMENTS;i++){
  const target=-i*STEP;let height=Infinity;
  for(let k=1;k<curve.length;k++){
   const a=curve[k-1],b=curve[k];
   if(a.x>=target-1e-7&&b.x<=target+1e-7&&a.x>b.x){
    const t=clamp((a.x-target)/(a.x-b.x));height=Math.min(height,THREE.MathUtils.lerp(a.y,b.y,t));
   }
  }
  const gap=height-pageRestHeight(i*STEP);
  curve[i].w=phase(.36-gap,0,.30)*phase(state.turn,.52,.82);
 }
 return {state,curve};
}

export function sampleLeafPoint(point,side,s,out=new THREE.Vector3(),prepared=buildLeafCurve(s)){
 const r=Math.max(0,Math.min(LEAF_WIDTH,(side<0?Math.abs(point.x):point.x))),f=r/STEP,i=Math.min(LEAF_SEGMENTS-1,Math.floor(f)),t=f-i;
 const a=prepared.curve[i],b=prepared.curve[i+1],v=a.clone().lerp(b,t);
 if(side<0)return out.set(point.x,point.y+pageRestHeight(r)-.49-.26*v.w,point.z);
 const h=point.y-.49,twist=.13*Math.sin(prepared.state.angle)*(r/LEAF_WIDTH)**2*point.z/3.34;
 const extra=point.x-r;
 return out.set(v.x+Math.cos(v.z)*extra-Math.sin(v.z)*(h+twist),v.y+Math.sin(v.z)*extra+Math.cos(v.z)*(h+twist),point.z);
}

const deformGLSL=`
 uniform mat4 leafWorldToPage;
 uniform mat4 leafPageToWorld;
 uniform vec4 leafCurve[49];
 uniform float leafSide;
 uniform float leafAngle;
 float restingHeight(float r){
  float t=clamp(r/.70,0.0,1.0);
  return .15+.34*(1.0-(1.0-t)*(1.0-t))+.016*sin(3.14159265359*r/5.82);
 }
 vec3 deformLeaf(vec3 p){
  float r=clamp(leafSide<0.0?abs(p.x):p.x,0.0,5.82),f=r/5.82*48.0;
  int i=min(47,int(f));vec4 section=mix(leafCurve[i],leafCurve[i+1],f-float(i));
  if(leafSide<0.0)return vec3(p.x,p.y+restingHeight(r)-.49-.26*section.w,p.z);
  float h=p.y-.49+.13*sin(leafAngle)*pow(r/5.82,2.0)*p.z/3.34;
  float extra=p.x-r;
  return vec3(section.x+cos(section.z)*extra-sin(section.z)*h,section.y+sin(section.z)*extra+cos(section.z)*h,p.z);
 }
 vec3 leafObjectPosition(vec3 p){
  vec3 page=(leafWorldToPage*modelMatrix*vec4(p,1.0)).xyz;
  return (inverse(modelMatrix)*leafPageToWorld*vec4(deformLeaf(page),1.0)).xyz;
 }
`;

export function createGardenPages(halves){
 const contents=[new THREE.Group(),new THREE.Group()];
 contents[0].name='left-garden-on-page';contents[1].name='right-garden-on-turning-page';
 const hinge=new THREE.Group();hinge.name='flexible-illustrated-leaf';halves[1].add(hinge);
 halves[0].add(contents[0]);hinge.add(contents[1]);
 const stateUniforms=halves.map((_,side)=>({
  leafWorldToPage:{value:new THREE.Matrix4()},leafPageToWorld:{value:new THREE.Matrix4()},
  leafCurve:{value:Array.from({length:49},()=>new THREE.Vector4())},
  leafSide:{value:side?1:-1},leafAngle:{value:0}
 }));
 const materialCaches=[new Map(),new Map()];
 function materialFor(material,side){
  if(materialCaches[side].has(material))return materialCaches[side].get(material);
  const copy=material.clone();
  copy.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,stateUniforms[side]);
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+deformGLSL)
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=leafObjectPosition(transformed);');
   if(copy.isMeshStandardMaterial){
    shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
     vec3 basis=abs(objectNormal.y)<.9?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0);
     vec3 tangent=normalize(cross(basis,objectNormal));vec3 bitangent=cross(objectNormal,tangent);
     vec3 point=leafObjectPosition(position);
     vec3 dx=leafObjectPosition(position+tangent*.003)-point;
     vec3 dy=leafObjectPosition(position+bitangent*.003)-point;
     transformedNormal=normalize(normalMatrix*cross(dx,dy));
     #ifdef FLIP_SIDED
      transformedNormal=-transformedNormal;
     #endif
    `);
   }
  };
  copy.customProgramCacheKey=()=>`popup-flexible-page-${side}-v1`;
  materialCaches[side].set(material,copy);return copy;
 }
 function bindMesh(mesh,side){
  if(!mesh.isMesh||mesh.userData.leafBound)return;
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>materialFor(m,side)):materialFor(mesh.material,side);
  const depth=mesh.customDepthMaterial??new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  mesh.customDepthMaterial=materialFor(depth,side);mesh.frustumCulled=false;mesh.userData.leafBound=true;
 }
 const geo=new THREE.BoxGeometry(LEAF_WIDTH,.008,6.68,48,1,12);
 geo.translate(LEAF_WIDTH/2,.496,0);
 const cream=new THREE.MeshStandardMaterial({color:'#f5ecd8',roughness:1});
 const edge=new THREE.MeshStandardMaterial({color:'#daccb2',roughness:1});
 const leaf=new THREE.Mesh(geo,[edge,edge,cream,cream,edge,edge]);
 leaf.name='flexible-illustrated-paper';leaf.castShadow=leaf.receiveShadow=true;hinge.add(leaf);bindMesh(leaf,1);
 // The next spread has only two solid printed fields, inset like the garden lawn.
 // Its left field is printed on this leaf's reverse, so it bends with the page.
 const fieldMaterial=new THREE.MeshStandardMaterial({color:MEADOW_COLOR,roughness:1});
 // Match the paper's strip boundaries exactly. A differently subdivided overlay
 // would cut through the curved gutter and leave narrow cream seams.
 function printedFieldGeometry(reverse){
  const xs=[.35],zs=[-2.85],vertices=[],indices=[];
  for(let i=1;i<LEAF_SEGMENTS;i++){const x=i*STEP;if(x>.35&&x<5.48)xs.push(x);}xs.push(5.48);
  for(let j=1;j<12;j++){const z=-3.34+j*6.68/12;if(z>-2.85&&z<2.88)zs.push(z);}zs.push(2.88);
  for(const z of zs)for(const x of xs){
   const i=Math.floor(x/STEP),t=x/STEP-i;
   const rest=THREE.MathUtils.lerp(pageRestHeight(i*STEP),pageRestHeight((i+1)*STEP),t);
   vertices.push(x,reverse?.490:rest+.001,z);
  }
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
   const a=j*xs.length+i,b=a+1,c=a+xs.length,d=c+1;
   if(reverse)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
 }
 const reverseGeometry=printedFieldGeometry(true);
 const reverseField=new THREE.Mesh(reverseGeometry,fieldMaterial);
 reverseField.name='next-spread-left-green';reverseField.receiveShadow=true;
 hinge.add(reverseField);bindMesh(reverseField,1);
 // The right field rests on the newly revealed page, beneath the turning leaf.
 const nextGeometry=printedFieldGeometry(false);
 const nextField=new THREE.Mesh(nextGeometry,fieldMaterial);
 nextField.name='next-spread-right-green';nextField.receiveShadow=true;halves[1].add(nextField);
 function bindArtwork(){contents.forEach((g,side)=>g.traverse(m=>bindMesh(m,side)));}
 function syncWorld(){halves.forEach((half,i)=>{half.updateWorldMatrix(true,false);stateUniforms[i].leafPageToWorld.value.copy(half.matrixWorld);stateUniforms[i].leafWorldToPage.value.copy(half.matrixWorld).invert();});}
 function update(s){const prepared=buildLeafCurve(s);for(const u of stateUniforms){u.leafAngle.value=prepared.state.angle;prepared.curve.forEach((p,i)=>u.leafCurve.value[i].copy(p));}return {...prepared.state,curve:prepared.curve};}
 const meadowInk=new THREE.Color(MEADOW_COLOR),readingPaper=new THREE.Color('#f5ecd8');
 function setIntroduction(amount){fieldMaterial.color.copy(meadowInk).lerp(readingPaper,amount);reverseField.material.color.copy(fieldMaterial.color);}
 update(0);syncWorld();
 return {contents,hinge,leaf,update,bindArtwork,syncWorld,setIntroduction};
}

export function updatePopupFold(g,open,fold,layer,lift=0){
 const t=clamp((open-.27-g.userData.phase*.2)/(.73-g.userData.phase*.2)),unfolded=t*t*(3-2*t);
 const direction=g.position.z<0?1:-1;
 g.rotation.order='YXZ';g.rotation.x=-(1-unfolded)*Math.PI*.48+direction*fold*Math.PI*.5;
 g.scale.y=.015+.985*unfolded;
 g.position.y=g.userData.baseY+fold*(.070+layer*.004)+lift*(1-fold);
 g.visible=open>.08;
}
const mountMaterial=new THREE.MeshStandardMaterial({color:'#ece1c7',roughness:1});
const footGeometry=new THREE.BoxGeometry(.16,.035,.27),flapGeometry=new THREE.BoxGeometry(.16,.22,.035);
export function addFoldMount(g){
 const anchor=new THREE.Group();anchor.position.copy(g.position);anchor.rotation.y=g.rotation.y;g.parent.add(anchor);
 const foot=new THREE.Mesh(footGeometry,mountMaterial);foot.position.set(0,.025,.12);
 const flap=new THREE.Mesh(flapGeometry,mountMaterial);flap.position.set(0,.11,-.04);
 foot.castShadow=flap.castShadow=true;foot.receiveShadow=flap.receiveShadow=true;
 anchor.add(foot);g.add(flap);return {anchor,foot,flap};
}
