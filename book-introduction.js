import * as THREE from './vendor/three.module.js';
import {pageRestHeight} from './popup-leaf.js?v=chapters-1';
import {createLyricTheatre} from './lyric-theatre.js?v=word-colors-1';
import {overviewSpreads,overviewStops,overviewPage,overviewTheatreProgress} from './project-overview.js?v=plant-selection';
import {OPENING_DISTANCE,INTRO_AT,INTRO_LENGTH} from './book-timeline.js?v=complete-overview-1';
import {theatreSource,theatreNotes,theatreInk} from './theatre-content.js?v=word-colors-1';

export function createBookIntroduction({container,book,camera,renderer,assets,reduced=false}){
 const lyricMarkup=theatreSource.quote.split('\n').map(line=>line.replaceAll('&','&amp;').replaceAll('<','&lt;').replace(/mourn|Willows|wear/g,word=>`<button type="button" data-word="${word}" style="--word-highlight:${theatreInk[word]}" aria-pressed="false">${word}</button>`)).join('<br>');
 const layer=document.createElement('section');layer.className='book-introduction lyric-story';
 layer.setAttribute('aria-label','Project overview: research, evidence and a song');layer.hidden=true;layer.inert=true;
 const panels=side=>overviewSpreads.map((spread,i)=>`<section class="overview-panel overview-summary" data-overview-panel="${i}">${spread[side]}</section>`).join('');
 layer.innerHTML=`<div class="intro-paper intro-paper-left">${panels('left')}<section class="overview-panel overview-example" data-overview-panel="1">
  <header class="lyric-header"><h2>One song,<br> changing meanings.</h2><p>A willow passage shows why a shared association needs a reading in context.</p></header>
  <figure class="lyric-extract"><blockquote>${lyricMarkup}</blockquote><figcaption>The Wandring Maiden · EBBA ${theatreSource.ebbaId}<br>Lines 25–28 · Catalogue date ${theatreSource.date}</figcaption></figure>
  <div class="lyric-note" aria-live="polite" aria-atomic="true"><p></p></div>
  <div class="lyric-source"><button type="button" class="overview-turn" data-overview-turn="0">Project overview</button><a href="#readings?case=willow_worn">Read the full close reading</a><span>AI-assisted interpretation · Printing place unresolved</span></div>
 </section></div><div class="intro-paper intro-paper-right">${panels('right')}<section class="overview-panel overview-example" data-overview-panel="1">
  <span class="theatre-title" aria-hidden="true">Willow</span>
  <div class="theatre-object" role="img" aria-label="A willow illustration unfolds from the page on layered paper hinges. The three words below the tree correspond to the highlighted words in the verse."></div>
  
  <div class="overview-case-insight"><p>A plant becomes a sign through a speaker’s words and actions. The song’s later reunion changes the emotional story.</p></div>
  <a class="theatre-report" href="data/study.pdf#page=${theatreSource.reportPage}" target="_blank" rel="noopener">Final report · p. ${theatreSource.reportPage}</a>
 <div class="overview-page-footer"><a href="#plants-society">Plants &amp; Society</a></div></section></div>`;
 container.append(layer);
 layer.querySelectorAll('[data-overview-turn]').forEach(button=>button.addEventListener('click',()=>window.scrollTo({top:(OPENING_DISTANCE+INTRO_AT+INTRO_LENGTH*overviewStops[Number(button.dataset.overviewTurn)])*innerHeight,behavior:reduced?'instant':'smooth'})));
 const papers=[...layer.querySelectorAll('.intro-paper')],slot=layer.querySelector('.theatre-object');
 const theatre=createLyricTheatre({book,camera,renderer,assets,slot,reduced});
 const buttons=[...layer.querySelectorAll('[data-word]')],note=layer.querySelector('.lyric-note');
 let pinned=null,hovered=null,focused=null,lastWord='',lastChapter='',active=false,lastPage=-1;
 function updateNote(){
  const word=hovered||focused||pinned||'overview';
  buttons.forEach(b=>{b.classList.toggle('is-active',b.dataset.word===word);b.setAttribute('aria-pressed',String(b.dataset.word===pinned));});
  if(word===lastWord)return;lastWord=word;
  const info=theatreNotes[word];note.querySelector('p').textContent=info.text;
  theatre.select(word==='overview'?null:word);
 }
 for(const b of buttons){
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hovered=b.dataset.word;updateNote();}});
  b.addEventListener('pointerleave',()=>{hovered=null;updateNote();});
  b.addEventListener('focus',()=>{focused=b.dataset.word;updateNote();});
  b.addEventListener('blur',()=>{focused=null;updateNote();});
  b.addEventListener('click',()=>{pinned=pinned===b.dataset.word?null:b.dataset.word;hovered=null;focused=null;updateNote();});
 }
 layer.addEventListener('keydown',e=>{if(e.key==='Escape'){pinned=hovered=focused=null;updateNote();}});
 theatre.onWord((word,pin)=>{if(pin)pinned=pinned===word?null:word;hovered=pin?null:word;updateNote();});updateNote();
 const projected=new THREE.Vector3();
 function point(x,z){projected.set(x,pageRestHeight(x)+.055,z);book.localToWorld(projected);projected.project(camera);return [(projected.x+1)*container.clientWidth/2,(1-projected.y)*renderer.domElement.clientHeight/2+renderer.domElement.offsetTop];}
 function render(amount,reading,dt=.016){
  const shown=amount>.025,mobile=container.clientWidth<760;layer.hidden=!shown;layer.inert=amount<.85;layer.style.opacity=String(amount);
  if(!shown){theatre.hide();if(active){pinned=hovered=focused=null;updateNote();}active=false;return;}active=true;
  layer.classList.toggle('is-mobile',mobile);
  const currentPage=overviewPage(reading);
  if(currentPage!==lastPage){
   const moveFocus=layer.contains(document.activeElement);
   layer.querySelectorAll('[data-overview-panel]').forEach(panel=>{panel.hidden=Number(panel.dataset.overviewPanel)!==currentPage;panel.inert=panel.hidden;});
   layer.dataset.overview=String(currentPage);layer.scrollTop=0;lastPage=currentPage;
   if(moveFocus){const heading=layer.querySelector('[data-overview-panel="'+currentPage+'"] h2');heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
  if(mobile)papers.forEach(p=>p.style.transform='');
  else{book.updateWorldMatrix(true,false);papers.forEach((paper,i)=>{const x0=i?.48:-5.43,x1=i?5.43:-.48;paper.style.transform=projectRectangle(600,640,[point(x0,-2.75),point(x1,-2.75),point(x1,2.72),point(x0,2.72)]);});}
  if(currentPage!==1){theatre.hide();return;}
  const state=theatre.render(amount,overviewTheatreProgress(reading),mobile,dt);
  if(state.chapter!==lastChapter){lastChapter=state.chapter;layer.dataset.chapter=lastChapter;}
 }
 return {render,element:layer};
}

// Homography maps the typeset page to its real projected paper corners.
function projectRectangle(w,h,dst){
 const src=[[0,0],[w,0],[w,h],[0,h]],a=[];
 for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=dst[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}
 for(let col=0;col<8;col++){
  let pivot=col;for(let row=col+1;row<8;row++)if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;
  [a[col],a[pivot]]=[a[pivot],a[col]];const scale=a[col][col];
  for(let k=col;k<9;k++)a[col][k]/=scale;
  for(let row=0;row<8;row++)if(row!==col){const factor=a[row][col];for(let k=col;k<9;k++)a[row][k]-=factor*a[col][k];}
 }
 const [A,B,C,D,E,F,G,H]=a.map(row=>row[8]);
 return `matrix3d(${A},${D},0,${G},${B},${E},0,${H},0,0,1,0,${C},${F},0,1)`;
}
