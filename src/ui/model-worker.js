// The arriving model on a canvas of its own, away from the page: it keeps its pace however busy the page is.
import {createModelScene} from './model-scene.js';

let model=null,last=0;
// Thirty frames a second: measured, drawing it at sixty cost the graphics process a whole core through the arrival, which the
// world being built under it needs on a two-core laptop.
const STEP=1000/30-4;
const tick=now=>{
  if (!model) return;
  if (now-last<STEP) {requestAnimationFrame(tick);return;}
  // By the clock also where only a few frames a second are drawn: the way down is waited for (main.js settle), and by twentieths of a
  // second it took eight seconds there instead of under three.
  const dt=Math.min(.3,Math.max(0,(now-last)/1000));
  last=now;
  model.draw(dt);
  postMessage({type:'frame',there:model.there});
  requestAnimationFrame(tick);
};
self.onmessage=({data})=>{
  if (data.type==='begin') {
    model=createModelScene(data.canvas,{reduced:data.reduced});
    model.resize(data.w,data.h,data.dpr);model.fov=data.fov;
    last=performance.now();
    requestAnimationFrame(tick);
  } else if (!model) return;
  else if (data.type==='size') model.resize(data.w,data.h,data.dpr);
  else if (data.type==='patch') model.patch(data.patch);
  else if (data.type==='tile') model.tile(data.tile);
  else if (data.type==='pending') model.pending(data.list);
  else if (data.type==='arrive') model.arrive(data.pose);
  else if (data.type==='descend') model.descend();
  else if (data.type==='streets') model.streets(data.lines);
  else if (data.type==='end') {model.end();model=null;close();}
};
