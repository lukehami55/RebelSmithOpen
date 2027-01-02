// What the helicopter and its picture know of the flyer (../figure.js, docs/MONSTER-VIEW.md). Up from its foot, which hangs under its middle
// also when it flies: at.y is how high it is. Pure.
import {figureOf} from '../figure.js';

const FEET=16;
/** air: how high it flies along its road (path.js profile), or null while that is not worked out yet. */
export const FLIGHT=air=>figureOf({
  tall:34,wide:70,middle:.5,
  shows:[[22,0,.34],[16,0,.3],[18,12,.18],[18,-12,.18]],
  watch:[[22,0],[15,0],[18,12],[18,-12]],
  near:64,far:178,best:[108,86],low:30,under:8,roam:38,
  above:s=>(air?.high(s) ?? 44)-FEET,
  aside:s=>air?.aside(s) ?? 0,
  room:{r:50,top:50},
  fall:3.9,length:66,half:20,
  /** Its body where the leap ends, on its way down, and where it strikes; its head weighs most. What is up yet while the houses under it still
   *  stand has to show past them (fight.js shows: the last number). */
  falls({x,y,z},yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw),g=y+1.4,p=(d,h,w,up)=>[x+s*d,g+h,z+c*d,w,undefined,up];
    return [p(0,18,1,true),p(7,44,.9,true),p(18,38,.7,true),p(28,26,.8),p(37,14,1),p(43,7,1.4),p(58,5,2.2),p(26,5,.6)];
  },
  lies({x,y,z},yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw),g=y+1.4;
    return [[62,3.5,2,1],[56,4,1,1],[50,6,.8],[43,7,.9],[35,6,.7],[22,3,.3]].map(([d,h,weight,face])=>({x:x+s*d,y:g+h,z:z+c*d,weight,face:Boolean(face)}));
  },
});
