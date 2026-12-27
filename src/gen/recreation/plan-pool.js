// Plan: swimming pools, public and private. Also used by the yard kit for pools found in imagery.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {areaOf,boxCorners,boxesOverlap,cut,depthInside,grow,insideShape,makeFrame,rectFrame,ringArea,segmentMeetsBox,yawZ} from './geometry.js';
import {runFence} from './fence.js';
import {thin} from './read-playground.js';

/** Round a coarse free-form outline. Rectangles keep their corners. */
export function poolOutline(ring) {
  const f=rectFrame(ring),fill=Math.abs(ringArea(ring))/(f.hu*f.hv*4);
  let r=ring.slice();
  if (fill>.9 || ring.length<5) return {ring:fill>.82?f.rect(-f.hu,-f.hv,f.hu,f.hv):r,frame:f,box:fill>.82};
  for (let pass=0;pass<2 && r.length<60;pass++) r=r.flatMap((p,i)=>{const q=r[(i+1)%r.length];return [[p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]];});
  return {ring:thin(r,.02),frame:f,box:false};
}

/** Read: how wide is the paved apron round a pool, and what tone? */
export function readApron(tile,ring,limit=7) {
  const out={width:null,l:150,cls:'grey'};
  if (!tile.imagery) return out;
  const shape={outer:ring,holes:[]},c=[0,0,0];
  let width=0;
  const tones=[];
  for (let d=.8;d<=limit;d+=.6) {
    const edge=grow(shape,d)[0]?.outer;
    if (!edge) break;
    let paved=0,n=0;
    for (let i=0;i<edge.length;i++) {
      const a=edge[i],b=edge[(i+1)%edge.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(l/1.2));
      for (let j=0;j<k;j++) {
        const x=a[0]+(b[0]-a[0])*j/k,z=a[1]+(b[1]-a[1])*j/k,v=tile.imagery.ndvi(x,z);
        if (v==null || !tile.imagery.color(x,z,c)) continue;
        n++;
        if (v<.1) {paved++;if (d<3) tones.push(c[0]*.21+c[1]*.72+c[2]*.07);}
      }
    }
    if (!n || paved/n<.6) break;
    width=d;
  }
  out.width=width;
  if (tones.length) out.l=tones.sort((a,b)=>a-b)[tones.length>>1];
  return out;
}

/** input: {id, ring, public, apron:{width,l}, avoid:[shapes], region, cage} */
export function planPool({id,ring:source,isPublic,apron,avoid=[],region,fence=true,furnish=true,swim={},neighbours=[],barriers=[],deck=null,seen=false,origin=null}) {
  // A basin read from the picture is already its own shape; a mapped one is rounded or squared as pools are built.
  const {ring,frame:f,box}=seen?{ring:source,frame:rectFrame(source),box:areaOf({outer:source,holes:[]})/(rectFrame(source).hu*rectFrame(source).hv*4)>.97}:poolOutline(source),shape={outer:ring,holes:[]},area=areaOf(shape),random=rng(hashPoint(...fixedOf(f.x,f.z,origin),71)),pieces=[],paint=[],fences=[];
  const width=Math.max(isPublic?2.4:1.1,Math.min(isPublic?7:2.6,apron?.width ?? (isPublic?3.5:1.8)));
  const tone=apron?.l ?? 150,finish=isPublic?'concrete':tone>172?'cooldeck':random()<(region?.warm?.5:.3)?'pavers':'concrete';
  let deckShape=grow(shape,width,{round:!box})[0] ?? shape;
  if (isPublic && !box) deckShape={outer:boxCorners(f,width),holes:[]};
  // A deck shared by several basins is its own recipe (planPoolDeck); here it only says where things may stand.
  const decks=deck?[deck]:cut(deckShape,shape,...avoid).filter(s=>areaOf(s)>1.5);
  const regions=[{kind:'pool',outer:ring,holes:[],finish:'pool'},...(deck?[]:decks.map(s=>({kind:'poolDeck',...s,finish})))];
  const onDeck=(x,z,m=.3)=>decks.some(s=>depthInside(x,z,s)>m) && (!deck ||
    depthInside(x,z,shape)<-m && !neighbours.some(p=>depthInside(x,z,p)>-m) && !avoid.some(p=>depthInside(x,z,p)>-m));
  const edgeAt=(u,v)=>{
    // Walk outward from inside the pool to its edge.
    let last=0;
    for (let t=0;t<=1.3;t+=.02) {const [x,z]=f.at(u*f.hu*t,v*f.hv*t);if (insideShape(x,z,shape)) last=t;}
    return f.at(u*f.hu*last,v*f.hv*last);
  };
  const toward=(x,z,px,pz)=>{const l=Math.hypot(px-x,pz-z) || 1;return yawZ((px-x)/l,(pz-z)/l);};
  const ladder=(u,v,kind='site.poolLadder')=>{const [x,z]=edgeAt(u,v),[cx,cz]=f.at(u*f.hu*.4,0);void cx;void cz;const yaw=toward(x,z,...f.at(u*f.hu*.75,v*f.hv*.2));pieces.push({kind,x,z,yaw,r:0});};
  if (area>18) {
    ladder(.62,1);
    if (isPublic && f.hu>8) {ladder(-.62,1);ladder(.62,-1);}
    else ladder(-.9,.15,'site.handRail');
  }
  // Lap lanes: tiles on the floor, floats on top.
  const observed=swim.lanes,g=observed?makeFrame(observed.x,observed.z,observed.ux,observed.uz,observed.hu,observed.hv):f;
  const lanes=observed?.count ?? (isPublic && box && f.hu>10.5 && f.hv>4.5?Math.floor(f.hv*2/2.2):0);
  const stripes=observed ?? (lanes?{x:f.x,z:f.z,ux:f.ux,uz:f.uz,hu:f.hu,pitch:2*f.hv/lanes,first:-f.hv+f.hv/lanes,count:lanes,width:.22}:null);
  // The black tile stripes are permanent. Float ropes are often stored
  // between sessions, so choose one stable state for each basin.
  const ropes=lanes && (hashPoint(...fixedOf(f.x,f.z,origin),73)&1);
  const lap=[];
  for (let k=0;ropes && k<lanes;k++) {
    const v=observed?observed.first+k*observed.pitch:-g.hv+(k+.5)*g.hv*2/lanes;
    lap.push({points:[g.at(-g.hu+1.6,v),g.at(g.hu-1.6,v)],width:observed?.width ?? .25,color:observed?'black':'blue'});
  }
  for (const block of swim.blocks ?? []) if (onDeck(block.x,block.z,.2)) pieces.push({...block,kind:'aquatic.block',box:[.34,.36],h:.6});
  for (const board of swim.boards ?? []) if (onDeck(board.x,board.z,.1)) pieces.push({...board,kind:'site.diveBoard',r:.3,h:.7});
  for (const q of swim.slides ?? []) {
    if (avoid.some(s=>insideShape(q.x,q.z,s))) continue;
    pieces.push({...q,kind:'aquatic.'+q.form,sx:q.width/1.32,sy:q.height/4.5,sz:q.length/10,r:.13,h:q.height},
      {...q,x:q.x-Math.sin(q.yaw)*.9,z:q.z-Math.cos(q.yaw)*.9,kind:'aquatic.tower',sy:q.height/4.5,box:[.93,.93],h:q.height});
  }
  const freeRim=!swim.slides?.length && !swim.boards?.length;
  if (freeRim && !isPublic && box && f.hu>5 && random()<.22) {const [x,z]=f.at(-f.hu-1.1,0);if (onDeck(x,z,.1)) pieces.push({kind:'site.diveBoard',x,z,yaw:yawZ(f.ux,f.uz),r:.3,h:.7});}
  else if (freeRim && (!isPublic || !seen) && f.hu>4.5 && random()<(isPublic?.45:.1)) {const [x,z]=f.at(f.hu*.2,-f.hv-.9);if (onDeck(x,z,.1)) pieces.push({kind:'site.poolSlide',x,z,yaw:toward(x,z,...f.at(f.hu*.2,0)),r:.5,h:2});}
  if (furnish && isPublic) {
    // Leave a walk along the coping, and an unobstructed way out from every ladder.
    // A mapped fence sometimes divides the apron from a path of the
    // same colour. Check the whole approach from the chair to the water.
    const panels=barriers.flatMap(line=>{
      const local=line.map(p=>f.local(...p));
      return local.slice(1).map(([u,v],i)=>{
        const [a,b]=local[i];
        return [a,b,u-a,v-b];
      });
    });
    const clear=(x,z,r)=>{
      if (!onDeck(x,z,r)) return false;
      const [a,b]=f.local(x,z),edge=Math.sign(b)*f.hv;
      if (panels.some(p=>segmentMeetsBox(...p,a-r,Math.min(edge,b)-r,a+r,Math.max(edge,b)+r))) return false;
      return pieces.every(p=>{
        if (p.kind==='site.poolLadder') {
          const [u,v]=f.local(p.x,p.z);
          if (b*v>0 && Math.abs(u-a)<1.45) return false;
        }
        return Math.hypot(p.x-x,p.z-z)>r+(p.r ?? .65);
      });
    };
    const watch=swim.well?(swim.well[0]+swim.well[2])/2:swim.boards?.length?f.local(swim.boards[0].x,swim.boards[0].z)[0]*.7:0;
    guard: for (const du of f.hu>8?[0,1.8,-1.8,3.6,-3.6]:[]) for (const s of [-1,1]) {
      const u=watch+du,[x,z]=f.at(u,s*(f.hv+1.4));
      if (Math.abs(u)<f.hu && clear(x,z,.92)) {
        pieces.push({kind:'site.guardChair',x,z,yaw:toward(x,z,...f.at(watch,0)),r:.65,h:2});
        break guard;
      }
    }
    const want=Math.min(14,Math.round(area/20));
    let count=0;
    for (const s of [1,-1]) for (let u=-f.hu*.85;u<=f.hu*.85 && count<want;u+=1.45) {
      for (let d=deck?6:width-1.2;d>=2;d-=.5) {
        const [x,z]=f.at(u,s*(f.hv+d));
        if (!clear(x,z,1.18)) continue;
        const variant=pickScheme(f,origin),yaw=toward(x,z,...f.at(u,0));
        if (++count%5===3) pieces.push({kind:'site.umbrella',x,z,yaw,variant,r:.12,h:2.4});
        else pieces.push({kind:'site.lounger',x,z,yaw,variant,box:[.35,.95],h:.5,open:true});
        break;
      }
    }
  } else if (furnish) {
    // Loungers along the deck look at the water; an umbrella and a table break the row.
    const spots=[],placed=[],want=2+Math.floor(random()*2);
    for (const s of [1,-1]) for (let u=-f.hu*.85;u<=f.hu*.85;u+=1.1) spots.push([u,s]);
    for (const [u,s] of spots) {
      if (placed.length>=want) break;
      const back=Math.min(width-1,2.4),[x,z]=f.at(u,s*(f.hv+back));
      if (!onDeck(x,z,.35) || back<.9) continue;
      const body={x,z,ux:f.ux,uz:f.uz,hu:.4,hv:1.1};
      if (depthInside(x,z,shape)>-1.1 || placed.some(p=>boxesOverlap(p,body))) continue;
      placed.push(body);
      const k=placed.length;
      if (k%5===3) pieces.push({kind:'site.umbrella',x,z,yaw:random()*6,variant:pickScheme(f,origin),r:.1,h:2.4});
      else pieces.push({kind:'site.lounger',x,z,yaw:toward(x,z,...f.at(u,0))+Math.PI+Math.PI,variant:pickScheme(f,origin),box:[.35,.95],h:.5,open:true});
    }
  }
  if (isPublic && fence && !deck) {
    const g=makeFrame(f.x,f.z,f.ux,f.uz,f.hu+width+.2,f.hv+width+.2),r=g.rect(-g.hu,-g.hv,g.hu,g.hv),skips=avoid.flatMap(a=>grow(a,.3));
    for (let k=0;k<4;k++) fences.push(runFence({points:[r[k],r[(k+1)%4]],style:'iron',height:1.5,colour:'black',gate:k===0?{at:.5,width:1.2}:null,skip:(x,z)=>skips.some(a=>insideShape(x,z,a))}));
  }
  return {kind:'pool',id:String(id),regions,paint,pieces,fences:fences.filter(Boolean),pools:[{ring,depth:swim.boards?.length?3.6:observed?2:isPublic?1.7:1.5,lap,observed,stripes,well:swim.well,rail:isPublic && fence?(deck?deck.outer:deckShape.outer):null}],level:!deck,outline:deck?shape:deckShape,deckFinish:finish};
}
const pickScheme=(f,origin)=>[0,2,6,7][hashPoint(...fixedOf(f.x,f.z,origin),9)%4];

/** The deck several basins share, read from the picture: one paved surface, one plane, one fence round it with a gate toward the bath house. */
export function planPoolDeck({id,deck,pools,avoid=[],gateToward=null}) {
  const shape={outer:deck.outer,holes:[]},water=pools.map(p=>({outer:p.ring,holes:[]}));
  const regions=cut(shape,...water,...avoid).filter(s=>areaOf(s)>1.5).map(s=>({kind:'poolDeck',...s,finish:'concrete'}));
  const ring=grow(shape,.4,{round:false}).sort((a,b)=>areaOf(b)-areaOf(a))[0]?.outer ?? deck.outer;
  let at=.1;
  if (gateToward) {
    let best=Infinity,total=0,where=0;
    const lengths=ring.map((p,i)=>{const q=ring[(i+1)%ring.length];return Math.hypot(q[0]-p[0],q[1]-p[1]);}),sum=lengths.reduce((a,b)=>a+b,0);
    ring.forEach((p,i)=>{const d=Math.hypot(p[0]-gateToward[0],p[1]-gateToward[1]);if (d<best) {best=d;where=total;}total+=lengths[i];});
    at=Math.max(.02,Math.min(.98,where/sum));
  }
  const skips=avoid.flatMap(a=>grow(a,.3)),run=runFence({points:[...ring,ring[0]],style:'iron',height:1.8,colour:'black',gate:{at,width:1.4},skip:(x,z)=>skips.some(a=>insideShape(x,z,a))});
  return {kind:'pool',id:`deck ${id}`,regions,paint:[],pieces:[],fences:run?[run]:[],pools:[],pads:[{outline:shape,lift:0,maxSlope:.004,ease:3}],outline:shape,deckFinish:'concrete'};
}
