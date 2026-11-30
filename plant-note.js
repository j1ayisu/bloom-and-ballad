// A small botanical label, using the corpus counts rather than inferred taxonomy.
export function createPlantNote(container,plants){
 const existing=container.querySelector('.plant-note-layer');existing?.remove();
 const layer=document.createElement('div');layer.className='plant-note-layer';layer.hidden=true;
 layer.innerHTML='<svg class="plant-note-leader" aria-hidden="true"><path/><circle r="4"/></svg><div id="garden-plant-note" class="plant-note" role="tooltip"><strong></strong><span></span></div>';
 container.append(layer);
 const card=layer.querySelector('.plant-note'),title=card.querySelector('strong'),summary=card.querySelector('span'),line=layer.querySelector('path'),dot=layer.querySelector('circle');
 const byName=new Map(plants.map(p=>[p.plant,p]));let current=null;
 return {element:card,
  show(name,{keyboard=false}={}){const p=byName.get(name);if(!p){this.hide();return;}
   if(current!==name){title.textContent=p.plant.toUpperCase();summary.textContent=`${p.occurrences.toLocaleString('en-US')} occurrences · ${p.records.toLocaleString('en-US')} records`;current=name;}
   layer.hidden=false;card.classList.toggle('is-keyboard',keyboard);
  },
  position(x,y){if(layer.hidden)return;const w=container.clientWidth,h=container.clientHeight,cw=card.offsetWidth,ch=card.offsetHeight,m=16,gap=44;
   x=Math.max(m,Math.min(w-m,x));y=Math.max(m,Math.min(h-m,y));
   let left=x-cw-gap,top=y-ch*.65;
   if(left<m){left=x+gap;if(left+cw>w-m){left=x-cw/2;top=y-ch-40;}}
   left=Math.max(m,Math.min(w-cw-m,left));top=Math.max(m,Math.min(h-ch-m,top));
   card.style.transform=`translate(${left}px,${top}px)`;
   const sx=Math.max(left+10,Math.min(left+cw-10,x)),sy=Math.max(top+10,Math.min(top+ch-10,y));
   line.setAttribute('d',`M${sx} ${sy} L${x} ${y}`);dot.setAttribute('cx',x);dot.setAttribute('cy',y);
  },
  hide(){layer.hidden=true;current=null;card.classList.remove('is-keyboard');},
  contains(element){return card.contains(element);}
 };
}
