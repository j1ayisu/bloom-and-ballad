// Decorative plants sit over a count-weighted power diagram.
// The underlying planting regions encode area, without gaps or overlaps.
export const atlasOrder=['rose','willow','lily','barley','oak','wheat','tobacco','vine','laurel','apple','myrtle','hemp','violet','holly','oat','marigold','carnation','ivy','primrose','rosemary'];
export const gardenOrder=['willow','rose','lily','violet','myrtle','oak','apple','holly','laurel','barley','wheat','oat','tobacco','hemp','vine','ivy','marigold','carnation','primrose','rosemary'];
let spriteId=0;
export function atlasCell(name){
 const i=atlasOrder.indexOf(name),row=Math.floor(i/4),starts=[0,280,560,825,1097],ends=[274,548,820,1092,1392],insets=[0,8,7,0,0];
 return {x:(i%4)*280.5+2,y:starts[row]+insets[row],width:276.5,height:ends[row]-starts[row]-insets[row]};
}
export function atlasSprite(name,x=0,y=0,w=200,h=160,fit="slice"){
 const cell=atlasCell(name),id=++spriteId;
 return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${cell.x} ${cell.y} ${cell.width} ${cell.height}" preserveAspectRatio="xMidYMid ${fit}" class="atlas-sprite" aria-hidden="true"><defs><clipPath id="sprite-${id}"><rect x="${cell.x}" y="${cell.y}" width="${cell.width}" height="${cell.height}"/></clipPath></defs><image href="assets/botanical-flat-atlas.png" width="1122" height="1402" clip-path="url(#sprite-${id})"/></svg>`;
}
export function polygonArea(poly){return Math.abs(poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1]},0))/2;}
function clip(poly,n,cut,side=1){
 const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[0]*n[0]+a[1]*n[1]-cut)*side,db=(b[0]*n[0]+b[1]*n[1]-cut)*side;
 if(da<=0)out.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
 return out;
}
function bounds(poly){const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};}
function center(poly){const sum=poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length],c=p[0]*q[1]-q[0]*p[1];return [a[0]+(p[0]+q[0])*c,a[1]+(p[1]+q[1])*c,a[2]+c]},[0,0,0]);return [sum[0]/(3*sum[2]),sum[1]/(3*sum[2])];}
export function gardenBoundary(width,height){
 return Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2,r=1+.035*Math.sin(3*a+.5);return [width*(.5+.44*Math.cos(a)*r),height*(.51+.43*Math.sin(a)*r)];});
}
function binaryLayout(items,metric,width=1200,height=560){
 const result=[];
 function divide(list,poly,depth=0){
  if(list.length===1){result.push({plant:list[0],poly,bounds:bounds(poly),center:center(poly),area:polygonArea(poly)});return;}
  const total=list.reduce((s,p)=>s+p[metric],0);let index=1,sum=list[0][metric];
  while(index<list.length-1&&Math.abs(sum+list[index][metric]-total/2)<Math.abs(sum-total/2)){sum+=list[index][metric];index++;}
  const b=bounds(poly),tilt=[.13,-.16,.10,-.09][depth%4],n=b.w>b.h?[1,tilt]:[tilt,1],projections=poly.map(p=>p[0]*n[0]+p[1]*n[1]);let lo=Math.min(...projections),hi=Math.max(...projections);const target=polygonArea(poly)*sum/total;
  for(let i=0;i<48;i++){const mid=(lo+hi)/2;if(polygonArea(clip(poly,n,mid))<target)lo=mid;else hi=mid;}
  const cut=(lo+hi)/2;divide(list.slice(0,index),clip(poly,n,cut),depth+1);divide(list.slice(index),clip(poly,n,cut,-1),depth+1);
 }
 divide(items,gardenBoundary(width,height));return result;
}
// A capacity-constrained power diagram gives the beds natural, compact shapes.
// The numerical solve changes cell boundaries until every area matches its count.
export function gardenLayout(items,metric,width=1200,height=560){
 const boundary=gardenBoundary(width,height),area=polygonArea(boundary),total=items.reduce((s,p)=>s+p[metric],0),target=items.map(p=>p[metric]/total*area),n=items.length;
 let sites=binaryLayout(items,metric,width,height).map(r=>r.center),weights=items.map(()=>0);
 const rectangle=boundary;
 function cells(ws){return sites.map((a,i)=>{let poly=rectangle;for(let j=0;j<n&&poly.length;j++){if(i===j)continue;const b=sites[j],normal=[2*(b[0]-a[0]),2*(b[1]-a[1])],cut=b[0]*b[0]+b[1]*b[1]-a[0]*a[0]-a[1]*a[1]+ws[i]-ws[j];poly=clip(poly,normal,cut);}return poly});}
 function solve(A,b){A=A.map((r,i)=>[...r,b[i]]);const m=b.length;for(let i=0;i<m;i++){let pivot=i;for(let k=i+1;k<m;k++)if(Math.abs(A[k][i])>Math.abs(A[pivot][i]))pivot=k;[A[i],A[pivot]]=[A[pivot],A[i]];if(Math.abs(A[i][i])<1e-12)return null;const d=A[i][i];for(let j=i;j<=m;j++)A[i][j]/=d;for(let k=0;k<m;k++){if(k===i)continue;const f=A[k][i];for(let j=i;j<=m;j++)A[k][j]-=f*A[i][j];}}return A.map(r=>r[m]);}
 let polys;
 for(let relax=0;relax<3;relax++){
  for(let step=0;step<55;step++){
   polys=cells(weights);const areas=polys.map(polygonArea),errors=areas.map((a,i)=>target[i]-a),norm=errors.reduce((s,e)=>s+e*e,0);
   if(Math.max(...errors.map(Math.abs))<width*height*1e-9)break;
   const h=1,J=Array.from({length:n-1},()=>Array(n-1));
   for(let j=0;j<n-1;j++){const ws=[...weights];ws[j]+=h;const changed=cells(ws).map(polygonArea);for(let i=0;i<n-1;i++)J[i][j]=(changed[i]-areas[i])/h;}
   const delta=solve(J,errors.slice(0,n-1));if(!delta)break;
   let accepted=false;for(let scale=1;scale>1/2048;scale/=2){const candidate=weights.map((w,i)=>w+(delta[i]||0)*scale),next=cells(candidate).map(polygonArea),nextNorm=next.reduce((s,a,i)=>s+(target[i]-a)**2,0);if(next.every(a=>a>1)&&nextNorm<norm){weights=candidate;accepted=true;break;}}
   if(!accepted)break;
  }
  polys=cells(weights);if(relax<2)sites=polys.map(center);
 }
 const result=polys.map((poly,i)=>({plant:items[i],poly,bounds:bounds(poly),center:center(poly),area:polygonArea(poly)}));
 // A deterministic exact partition is available if a future dataset is degenerate.
 return result.some((r,i)=>Math.abs(r.area-target[i])>width*height*1e-6)?binaryLayout(items,metric,width,height):result;
}
export function createIllustratedGarden(container,plants,onOpen){
 let metric='occurrences',paused=matchMedia('(prefers-reduced-motion: reduce)').matches,selected=null;
 const mobile=matchMedia('(max-width:640px)'),cap=s=>s[0].toUpperCase()+s.slice(1),fmt=n=>n.toLocaleString('en-US');
 // Spatial order remains stable as the counting lens changes.

 const items=gardenOrder.map(n=>plants.find(p=>p.plant===n));
 const labels={occurrences:'occurrences',records:'plant–record counts',groups:'plant–group counts'};
 function inspect(p){selected=p.plant;const total=plants.reduce((s,p)=>s+p[metric],0);
  container.querySelectorAll('.garden-region').forEach(g=>g.classList.toggle('is-inspected',g.dataset.plant===p.plant));
  container.querySelectorAll('[data-art]').forEach(g=>g.classList.toggle('is-inspected',g.dataset.art===p.plant));
  document.querySelector('#garden-inspection').innerHTML=`<div><strong>${cap(p.plant)} <span lang="zh">${p.zh}</span></strong><span>${fmt(p[metric])} ${labels[metric]} · ${(p[metric]/total*100).toFixed(1)}% of the garden area</span></div><div class="inspection-words">${p.keywords.map(k=>`<span>${k.word}</span>`).join('')}</div><button class="button primary" id="open-inspected">Open ${p.plant}</button>`;
  document.querySelector('#open-inspected').onclick=()=>onOpen(p.plant);
 }
 function render(){
  const width=1000,height=880,total=plants.reduce((s,p)=>s+p[metric],0),layout=gardenLayout(items,metric,width,height),artLayers=[];
  const backdrop=gardenBoundary(width,height).map(p=>p.join(',')).join(' ');
  const ordered=[...layout].sort((a,b)=>a.center[1]-b.center[1]);
  ordered.forEach(r=>{
   const p=r.plant,[cx,cy]=r.center,i=gardenOrder.indexOf(p.plant),size=Math.sqrt(r.area)*1.48,lean=[-4,5,-2,3,-3][i%5];
   artLayers.push(`<g class="illustrated-region" data-art="${p.plant}" style="--delay:${i*28}ms" aria-hidden="true"><g class="patch-foliage" style="transform-origin:${cx}px ${cy+size*.45}px;--sway:${6+i%4}s;--phase:${-i*.47}s"><g transform="rotate(${lean} ${cx} ${cy})">${atlasSprite(p.plant,cx-size/2,cy-size*.55,size,size,'meet')}</g></g></g>`);
  });
  const layers=layout.map(r=>{const p=r.plant,[cx,cy]=r.center,points=r.poly.map(p=>p.join(',')).join(' '),wide=Math.max(74,p.plant.length*10+26);return `<g class="garden-region" data-plant="${p.plant}" data-area="${r.area}" data-value="${p[metric]}" role="button" tabindex="0" aria-label="Open ${p.plant}: ${p[metric]} ${labels[metric]}, ${(p[metric]/total*100).toFixed(1)} percent of garden"><title>${cap(p.plant)} · ${fmt(p[metric])} ${labels[metric]}</title><polygon class="patch-ground" points="${points}"/><polygon class="patch-outline" points="${points}"/><g class="patch-label" transform="translate(${cx} ${cy})"><rect x="${-wide/2}" y="-18" width="${wide}" height="36" rx="18"/><text text-anchor="middle" dominant-baseline="central">${cap(p.plant)}</text></g></g>`;}).join('');
  container.innerHTML=`<svg class="garden-panorama" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" aria-label="An irregular hand-drawn flower garden. Planting areas are proportional to ${labels[metric]}." role="group"><polygon class="garden-backdrop" points="${backdrop}"/>${artLayers.join('')}${layers}</svg>`;
  container.classList.toggle('motion-paused',paused);
  container.querySelectorAll('.garden-region').forEach(g=>{const p=plants.find(p=>p.plant===g.dataset.plant);g.addEventListener('pointerenter',()=>inspect(p));g.addEventListener('focus',()=>inspect(p));g.addEventListener('click',()=>{inspect(p);onOpen(p.plant)});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onOpen(p.plant)}});});
  document.querySelector('#garden-area-note').textContent=metric==='occurrences'?'Area follows 2,054 retained occurrences. Switch on Area map to see the measured regions; stems and petals are illustrative.':`Planting area = share of ${fmt(total)} ${labels[metric]} across the twenty names. Records and groups containing several plants count for each.`;
  if(selected)inspect(plants.find(p=>p.plant===selected));
 }
 document.querySelector('#garden-metric').onchange=e=>{metric=e.target.value;render()};
 document.querySelector('#garden-labels').onchange=e=>container.classList.toggle('show-labels',e.target.checked);
 document.querySelector('#garden-boundaries').onchange=e=>container.classList.toggle('show-boundaries',e.target.checked);
 document.querySelector('#discover-garden').onclick=()=>onOpen('rose');
 const motion=document.querySelector('#garden-motion');function updateMotion(){motion.textContent=paused?'Resume motion':'Pause motion';motion.setAttribute('aria-pressed',String(paused));container.classList.toggle('motion-paused',paused)}
 motion.onclick=()=>{paused=!paused;updateMotion()};
 mobile.addEventListener('change',render);render();updateMotion();
 return {render};
}
