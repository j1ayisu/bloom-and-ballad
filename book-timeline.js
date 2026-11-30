import {phase,STORY_END} from './card-flight.js';
import {steadyEase,pacedStoryTime} from './motion-pace.js?v=steady-motion-1';

export const OPENING_DISTANCE=.9;
export const INTRO_AT=STORY_END+.65;
export const INTRO_LENGTH=4.8;
export const SCROLL_END=OPENING_DISTANCE+INTRO_AT+INTRO_LENGTH;
export const storyPosition=(s,mobile=false)=>OPENING_DISTANCE+pacedStoryTime(s,mobile,true);

// Browse all twenty cards first. Then lift the fan away and return to the
// landed paper spread for the overview, which remains open at the end.
export function bookTimeline(position,mobile=false,reduced=false){
 const local=Math.max(0,position-OPENING_DISTANCE),story=Math.min(local,STORY_END);
 const reading=local-INTRO_AT;
 return {
  story:reduced?story:pacedStoryTime(story,mobile),
  opening:steadyEase(position/OPENING_DISTANCE),
  overview:phase(local,STORY_END+.1,INTRO_AT+.65),
  introduction:phase(reading,0,.65),
  reading:Math.max(0,Math.min(1,reading/INTRO_LENGTH))
 };
}
