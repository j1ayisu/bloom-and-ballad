import {OPENING_DISTANCE,INTRO_AT,INTRO_LENGTH,storyPosition} from './book-timeline.js?v=complete-overview-1';
import {GALLERY_START} from './card-flight.js';

// Chapter stops use the same scroll timeline as the book; no second animator
// can race the page curl or change the original twenty-card choreography.
export const chapterStops=[OPENING_DISTANCE,storyPosition(GALLERY_START),OPENING_DISTANCE+INTRO_AT+INTRO_LENGTH*.18];
export function createBookChapters(container,reduced){
 const dock=document.createElement('nav');dock.className='book-chapters';dock.setAttribute('aria-label','Book chapters');
 dock.innerHTML='<div class="book-chapter-tabs"><button type="button">The garden</button><button type="button">Plants</button><button type="button">Project overview</button></div>';
 container.parentElement.append(dock);container.parentElement.classList.add('has-book-chapters');
 const buttons=[...dock.querySelectorAll('button')];
 buttons.forEach((button,i)=>button.onclick=()=>window.scrollTo({top:chapterStops[i]*innerHeight,behavior:reduced?'instant':'smooth'}));
 let last='';
 return {render(position,story){
  const active=position>=OPENING_DISTANCE+INTRO_AT?2:story<GALLERY_START-.1?0:1;
  const key=String(active);if(key===last)return;last=key;
  buttons.forEach((b,i)=>b.setAttribute('aria-current',i===active?'step':'false'));
  const away=active===1;dock.classList.toggle('is-away',away);dock.inert=away;
 }};
}
