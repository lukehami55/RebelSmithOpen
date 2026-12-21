// A bridge struck by something its own size: the deck gives way across its whole breadth, what is cut out of it drops to what lies
// below, and its columns stand where they stood. Only what asks for it (api.breach) breaks one; blasts and cars leave decks whole.
import {holeSolids} from '../../world/destruction.js';
import {rng} from '../../core/rng.js';
import {byMaterial} from './buildings.js';
import {panelsIn} from './panels.js';

/** What decks and all that is fixed to them are drawn in, and the paving and paint that go with them and leave nothing. */
const DRAWN=/^(deck|bridge|bridgeSteel|rail[A-Z].*)$/,LAID=/^(deck|bridge|bridgeSteel|rail[A-Z].*|paint.*|street.*|sidewalk|curb|gutter|wear)$/;
/** Metres below and above its top that go: girders, barriers. */
const DEEP=3.4,HIGH=2.2,CELL=2.1,MOST=1100;

export const isDeck=c=>c.kind==='deck' && !c.id && Boolean(c.ring) && /concrete|metal/.test(c.material ?? '');
/** The piece of deck nearest to a point that still stands, of those more than `clear` metres over what is under them, with its middle and half its breadth. */
export function deckAt(colliders,x,z,under,clear=2.5) {
  let best=null,least=Infinity;
  for (const c of colliders) {
    if (c.gone || !isDeck(c)) continue;
    const n=c.ring.length,cx=c.ring.reduce((s,p)=>s+p[0],0)/n,cz=c.ring.reduce((s,p)=>s+p[1],0)/n;
    if (c.y1-under(cx,cz,c.y0-1)<clear) continue;
    const d=Math.hypot(cx-x,cz-z);
    if (d<least) {least=d;best={c,x:cx,z:cz,y:c.y1,clear:c.y1-under(cx,cz,c.y0-1),half:Math.max(...c.ring.map(p=>Math.hypot(p[0]-cx,p[1]-cz)))};}
  }
  return best;
}

export function createBridges({world,source,shells,wreck,ledger,materialFor,ruin,groundCache,groupOf,dirty,effects,events,drop,tileOf}) {
  /** deck: deckAt's; (dx,dz) the way it is pushed. It carries nothing from now on; the long sum returned shows it. */
  function breach(deck,r,push) {
    const {x,z,y}=deck;
    for (const c of world.colliders(x,z,r+4)) if (!c.gone && isDeck(c) && Math.abs(c.y1-y)<3) {
      const n=c.ring.length,cx=c.ring.reduce((s,p)=>s+p[0],0)/n,cz=c.ring.reduce((s,p)=>s+p[1],0)/n;
      if (Math.hypot(cx-x,cz-z)<r) drop(tileOf(c),c);
    }
    return falling(deck,r,push);
  }
  /** Nothing is seen to change before the last of it. */
  function* falling(deck,r,{dx=0,dz=0}={}) {
    const {x,z,y}=deck,seed=Math.round(x*31+z*17)>>>0,random=rng(seed),{solids}=holeSolids(x,y,z,0,1,0,r,r,Math.min(DEEP,deck.clear-.5),random,'concrete',HIGH),cuts=[],fallen=[];
    for (const tile of source.tiles?.values?.() ?? []) {
      const b=tile.bounds;
      if (!tile.group || x<b[0]-r-60 || x>b[2]+r+60 || z<b[1]-r-60 || z>b[3]+r+60) continue;
      const cut=yield* shells.cutting(tile,null,solids,{match:LAID,decks:true,onGone:(packet,list)=>ledger.triangles(tile,packet,list)});
      // The paving goes with the slab it lies on.
      if (cut.fallen.length) {cuts.push(cut);fallen.push(...cut.fallen.filter(p=>DRAWN.test(p.material)));}
    }
    if (!fallen.length) return;
    // The road itself falls as the stuff under it: its own look is painted on the land.
    for (const p of fallen) if (p.material==='deck') p.material='bridge';
    const pieces=(yield* panelsIn(byMaterial(fallen),{cell:CELL,seed,limit:MOST})).slice(0,MOST),ground=groundCache(y-DEEP);
    yield* wreck.addIn(pieces,{materialFor,ruin,ground,random,parent:groupOf(tileOf(deck.c)?.key ?? 'bridge'),core:wreck.core.concrete,stuff:'concrete',extra:60,
      where:k=>[x+(k()-.5)*r*1.5,y-k()*1.5,z+(k()-.5)*r*1.5],
      move:(c,k)=>{const d=Math.hypot(c.c[0]-x,c.c[2]-z);return {x:c.c[0]+dx*(2+7*k())+(k()-.5)*3,z:c.c[2]+dz*(2+7*k())+(k()-.5)*3,start:.03*d+k()*.2,vy:.5+2.5*k(),spin:.35+k()*.5,lean:.6,sink:.2};}});
    for (const cut of cuts) cut.apply();
    const low=ground(x,z);
    effects.masonry(x,y,z,dx,.4,dz,5,'concrete',null,22);
    for (let k=0;k<5;k++) effects.dust(x+(random()-.5)*r*1.6,y-1-random()*(y-low)*.7,z+(random()-.5)*r*1.6,4.5,'concrete',5,dx,dz,1.4,2);
    events.emit('collapse',{x,y:low,z,size:r*1.4,height:y-low,ring:deck.c.ring,material:'concrete',part:true});
    dirty([x,y,z,r+12]);
  }
  return {breach};
}
