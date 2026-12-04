// The arriving model on a canvas of its own, away from the page: it keeps its pace however busy the page is.
import {createModelScene} from './model-scene.js';

let model=null,last=0;
const tick=now=>{
  if (!model) return;
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));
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
