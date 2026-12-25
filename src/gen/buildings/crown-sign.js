// The name high on a building of several masses: offices, hospitals and hotels wear theirs on a plain band under the
// parapet, on the wall most people see. Only a name the records give is written.
import {box} from './mesh.js';
import {Face,band} from '../brands/fit.js';
import {recipeById} from '../brands/catalogue.js';
import {ownName} from './signs.js';
import {putSign} from './shopfront.js';
import {FINISH,mix,scale} from './style.js';

const WEAR=/^(office|highrise|hotel|hospital|civic)$/;
/** The stretch of wall for it: {e,len,y1} or null. spans: [{e (own frame, role), len, y0, y1}] in world heights. */
export function crownSpan(spans,floor) {
  let best=null;
  for (const v of spans) {
    const H=v.y1-floor;
    if (H<12.5 || v.y1-v.y0<3.4 || v.len<11 || v.e.role==='rear') continue;
    const score=Math.min(v.len,42)*H*(v.e.role==='front'?1.35:v.e.role==='side'?1:.7);
    if (!(score<=best?.score)) best={...v,score};
  }
  return best;
}
export function crownSign(sink,p,spans,floor,colour) {
  if (!WEAR.test(p.kind) || p.b.part) return;
  const name=ownName(p),brand=p.brand?recipeById(p.brand):null,v=(brand || name) && crownSpan(spans,floor);
  if (!v) return;
  const k=Math.min(2.6,Math.max(1.1,(v.y1-floor)*.055)),tall=k*1.75,wall=mix(colour,[.62,.6,.56],.25),o=.3,top=v.y1-.3;
  const q=putSign(sink,new Face(v.e),{text:brand?.text || name,brand:brand?.id ?? ''},[band(.8,v.len-.8,top-tall,top,{o:o+.02,wall,panel:null,margin:.14,at:.2,maxW:v.len*.7})],{h:k,min:.7,seed:p.seed});
  if (!q) return;
  const hw=q.plate.hw+.7;
  box(sink.buf('bldgTrim'),v.e.F,Math.max(.2,q.s-hw),Math.min(v.len-.2,q.s+hw),top-tall-.1,v.y1-.02,-.05,o,scale(wall,.96),[FINISH.paint,0],'b');
}
