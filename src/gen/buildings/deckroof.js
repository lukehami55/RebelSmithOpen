// A deck roof: tiled or slated slopes of one width all round an outline, and a level deck in the middle behind a low rim.
import {solid,heightAt,within} from './roof.js';
import {edgeDistance,inside,nearestOnLine} from './poly.js';
import {fromRing,offset,polygonRegion,subtract,toPolygons,union} from '../ground/clip.js';
import {cap,ringEdges,rooftopUnits} from './flat.js';
import {box} from './mesh.js';
import {FINISH,ROOF,luminance,roofSample,scale} from './style.js';
import {rng} from '../../core/rng.js';

const middle=ys=>ys.sort((a,b)=>a-b)[ys.length>>1],mean=(l,f)=>l.reduce((t,q)=>t+Math.min(6,Math.abs(f(q))),0)/l.length;
const known=new WeakMap();
/**
 * The deck roof the surveyed heights of a building show: {wide, slope, rise, top: of the level middle, over the sea}, or null. By how far each cell lies in
 * from the walls: level in the middle, falling on every side, and nearer to one slope than to a level roof or to a penthouse, which steps.
 */
export function deckSeen(p) {
  const {obs,b,reg}=p,c=obs?.good && obs.cells;
  if (!c) return null;
  if (known.has(c)) return known.get(c);
  const find=()=>{
    const rings=[b.outer,...(b.holes ?? [])],closed=rings.map(r=>[...r,r[0]]),cells=[];
    for (let n=0;n<c.y.length;n++) {
      const x=c.x0+(n%c.cols+.5)*c.step,z=c.z0+(Math.floor(n/c.cols)+.5)*c.step,y=c.y[n];
      if (!(y-obs.ground>2) || !inside(x,z,b.outer) || rings.some((r,i)=>i && inside(x,z,r))) continue;
      let d=Infinity,to=null;
      for (const r of closed) {const q=nearestOnLine(x,z,r);if (q.d<d) {d=q.d;to=q;}}
      const [u,v]=reg.frame.localDir(to.x-x,to.z-z);
      cells.push({d,y,side:Math.abs(u)>Math.abs(v)?u>0?0:2:v>0?1:3});
    }
    if (cells.length<40) return null;
    // The outermost cells are half wall, half lawn: a level roof is not blamed for them.
    const deep=Math.max(...cells.map(q=>q.d)),clear=cells.filter(q=>q.d>1);
    let best=null;
    for (const wide of [2.6,3.2,4,5,6.2,7.5]) {
      const core=cells.filter(q=>q.d>wide);
      if (wide>deep*.65 || core.length<12 || core.length<cells.length*.15) continue;
      const top=middle(core.map(q=>q.y));
      if (core.filter(q=>Math.abs(q.y-top)<.6).length<core.length*.75) continue;
      for (const slope of [.35,.5,.7,.95,1.25,1.6,2.1]) {
        const rise=slope*wide;
        if (rise<1.4 || rise>7) continue;
        const miss=mean(clear,q=>q.y-top+Math.max(0,wide-q.d)*slope);
        if (!best || miss<best.miss) best={miss,wide,slope,rise,top};
      }
    }
    if (!best) return null;
    const {miss,wide,slope,top}=best,level=mean(clear,q=>q.y-top);
    if (miss>level*.7 || miss>level-.15) return null;
    // A storey set back from the walls: two levels and nothing between them.
    const all=mean(cells,q=>q.y-top+Math.max(0,wide-q.d)*slope);
    for (const at of [1.6,2.3,3,3.8,5,6.5]) {
      const low=cells.filter(q=>q.d<at),hi=cells.filter(q=>q.d>=at);
      if (low.length<8 || hi.length<8) continue;
      const a=middle(low.map(q=>q.y)),h=middle(hi.map(q=>q.y));
      if (mean(cells,q=>q.y-(q.d<at?a:h))<all) return null;
    }
    // The middle lies level: where it goes on rising inwards it is the foot of a ridge.
    const core=cells.filter(q=>q.d>wide && Math.abs(q.y-top)<1.5),d0=core.reduce((t,q)=>t+q.d,0)/core.length,y0=core.reduce((t,q)=>t+q.y,0)/core.length;
    if (core.reduce((t,q)=>t+(q.d-d0)*(q.y-y0),0)>.16*core.reduce((t,q)=>t+(q.d-d0)**2,0)) return null;
    // Every side falls.
    for (let k=0;k<4;k++) {
      const own=clear.filter(q=>q.side===k && q.d<Math.max(2.6,wide*.7)).map(q=>top-q.y);
      if (own.length>3 && middle(own)<Math.min(.6,best.rise*.25)) return null;
    }
    return best;
  },out=find();
  known.set(c,out);
  return out;
}

/** Whether the photograph bears out the deck roof the heights show: its middle clearly lighter or darker than the slopes. Without a photograph, or under trees, it does not. */
export function deckShown(p,tile) {
  const seen=deckSeen(p),{ring}=p.reg;
  if (!seen) return false;
  const tone=at=>roofSample(tile,ring,(x,z)=>inside(x,z,ring) && at(edgeDistance(x,z,ring)),p.b.box),a=tone(d=>d>seen.wide+.6),b=tone(d=>d>.7 && d<seen.wide*.8);
  return Boolean(a && b) && Math.abs(Math.log(luminance(a)/luminance(b)))>.2;
}

/**
 * The pieces of a roof as one deck roof: every piece falls where it is free and runs in under the next one where it is not, as far as the level middle, or to the far
 * side of a narrow one and falls with that. eave: over the floor.
 */
export function decked(solids,{wide,slope,rise},eave) {
  const roofs=solids.filter(s=>s.walls && !s.decor),on=(s,a,b)=>roofs.some(o=>o!==s && within(o,a*s.cos-b*s.sin,a*s.sin+b*s.cos));
  return roofs.map(s=>{
    const r=s.rect,rect=r.slice(),falls=[0,1,2,3].map(side=>{
      const k=side%2,l=1-k,up=side<2,edge=up?r[k+2]:r[k],probe=(t,out)=>{const q=[t,t];q[k]=edge+(up?out:-out);return on(s,...q);};
      const covered=out=>[.08,.3,.5,.7,.92].every(t=>probe(r[l]+(r[l+2]-r[l])*t,out)),far=wide+.05;
      if (!covered(.3)) return true;
      let a=.3,b=.3;
      while (b<far && covered(b)) {a=b;b+=.3;}
      const through=b>=far && covered(far);
      if (!through) for (let i=0;i<9;i++) {const m=(a+b)/2;if (covered(m)) a=m;else b=m;}
      rect[up?k+2:k]+=(up?1:-1)*(through?far:a);
      return !through;
    });
    return solid({...s,rect,inset:undefined,type:'deck',falls,wide,deck:rise,slope,eave,axis:rect[2]-rect[0]>=rect[3]-rect[1]?'u':'v',hip:undefined,hipped:false,rise:null,buried:undefined,joins:undefined});
  });
}

/** The level middle: a membrane as the photograph has it (p.deckTone), or a pale one, behind a low rim, with what stands on such roofs. */
export function emitDeck(sink,p,floor,solids) {
  const decks=solids.filter(s=>s.type==='deck');
  if (!decks.length) return;
  const at=(s,r)=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]].map(([a,b])=>[a*s.cos-b*s.sin,a*s.sin+b*s.cos]);
  let on=null;
  for (const s of decks) {
    const r=s.rect.slice();
    s.falls.forEach((f,k)=>{if (f) r[k<2?k+2:k-2]+=k<2?-s.wide:s.wide;});
    // However narrow: the slopes leave out all that lies level (emitRoof).
    if (r[2]-r[0]<.002 || r[3]-r[1]<.002) continue;
    const q=polygonRegion([{outer:at(s,r),holes:[]}]);
    on=on?union(on,q):q;
  }
  if (!on) return;
  const y=decks[0].eave+decks[0].deck;
  for (const s of solids) if (s.type!=='deck' && s.walls && !s.decor && heightAt(s,...mid(s))>y+.3) on=subtract(on,offset(polygonRegion([{outer:s.poly,holes:[]}]),.1,{round:false}));
  const f=p.reg.frame,world=r=>fromRing(r).map(q=>f.world(...q)),tone=p.deckTone ?? [.66,.65,.62],rim=scale(p.style.roof,.9),T=sink.buf('bldgTrim');
  for (const q of toPolygons(on)) {
    const ring=world(q.outer),holes=q.holes.map(world);
    cap(sink.buf('bldgRoof'),ring,holes,floor+y,tone,[ROOF.membrane*256+p.seed],true,f);
    for (const r of [ring,...holes]) for (const e of ringEdges(r)) box(T,e.F,-.1,e.len+.1,floor+y-.15,floor+y+.32,-.14,.14,rim,[FINISH.metal,0],'d');
    rooftopUnits(sink,p,ring,floor+y,rng((p.seed^0x2d3c)>>>0),{per:330,max:6,size:.8,holes});
  }
}
const mid=s=>{const a=(s.rect[0]+s.rect[2])/2,b=(s.rect[1]+s.rect[3])/2;return [a*s.cos-b*s.sin,a*s.sin+b*s.cos];};
