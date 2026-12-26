// A light parapet in front of a measured pitched roof. The ends step
// down to the eaves. Its crest follows the ridge, never an extra storey.
import {ridgeOf} from './roof.js';
import {polygon} from './mesh.js';
import {FINISH,scale} from './style.js';

export function falseFront(sink,p,e,floor,pitch,colour,far=false) {
  if (!p.frontScreen || !pitch || !e || e.len<7 || e.len>24 || !p.obs?.good || p.obs.flat) return null;
  // A higher wing behind the street wall need not disqualify the entire
  // front. Limit the step by the street span as well as the measured ridge.
  const top=floor+pitch.eave,rise=Math.min(e.len*.2,Math.max(...pitch.solids.map(ridgeOf))-pitch.eave);
  if (rise<.65 || pitch.eave>8.5) return null;
  const w=e.len,base=top-.23,shoulder=top+rise*.6,step=top+rise*.83,peak=top+rise+.07;
  const x=w*.29,d=p.station?.43:.62;
  const profile=[[0,shoulder],[x,shoulder],[x,step],[w/2,peak],[w-x,step],[w-x,shoulder],[w,shoulder]];
  const buf=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim');
  const sheet=[FINISH.paint,0],trim=scale(colour,1.55);
  const P=(s,y,o=d)=>e.F(s,y,o);
  for (let i=1;i<profile.length;i++) {
    const [a,h]=profile[i-1],[b,k]=profile[i];
    if (b>a) {
      const pts=[P(a,base),P(b,base),P(b,k),P(a,h)];
      if (far) polygon(buf,pts,colour,()=>[0,0],[0,0,0,0]);
      else {
        polygon(buf,pts,colour,null,sheet);
        polygon(buf,[P(b,base,0),P(a,base,0),P(a,h,0),P(b,k,0)],colour,null,sheet);
        polygon(buf,[P(a,h-.105,d+.015),P(b,k-.105,d+.015),P(b,k,d+.015),P(a,h,d+.015)],trim,null,sheet);
      }
    }
    if (!far) polygon(buf,[P(a,h),P(b,k),P(b,k,0),P(a,h,0)],trim,null,sheet);
  }
  if (!far) {
    for (const s of [0,w]) {
      const side=[P(s,base,0),P(s,base),P(s,shoulder),P(s,shoulder,0)];
      polygon(buf,s?side.reverse():side,colour,null,sheet);
    }
    polygon(buf,[P(0,base,0),P(w,base,0),P(w,base),P(0,base)],colour,null,sheet);
  }
  return {bottom:base+.09,top:shoulder-.1,o:d+.035};
}
