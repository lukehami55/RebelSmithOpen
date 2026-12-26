// Roof and silhouette slots shared by the close shell, distant shell and horizon.
import {edgeDistance,inside} from './poly.js';
import {WALL} from './style.js';
import {decompose} from './wings.js';
import {solid,ridgeOf} from './roof.js';
import {measuredPitch,tintedPitch,roofLevels,wallTop} from './massroof.js';
import {worshipStyle,spireEvidence,towerPart} from './worship.js';
import {ringEdges} from './flat.js';
import {mainFront} from './frontage.js';

// Drum height and crown rise in radii. Only the mosque kit has side towers.
const crowns={
  dome:{width:.25,drum:.32,rise:1},onion:{width:.18,drum:.32,rise:1.65},
  cone:{width:.18,drum:.95,rise:1.3},saucer:{width:.25,drum:.32,rise:.45},
};
const snap=(n,min,max,step)=>Math.max(min,Math.min(max,Math.round(n/step)*step));

/** Largest safe seat sampled on a small fixed grid. Never bridge an open court. */
function seat(ring,holes,box) {
  const [w,n,e,s]=box;
  let best=null;
  for (let i=0;i<9;i++) for (let j=0;j<9;j++) {
    const x=w+(i+.5)*(e-w)/9,z=n+(j+.5)*(s-n)/9;
    if (!inside(x,z,ring) || holes.some(h=>inside(x,z,h))) continue;
    const room=Math.min(edgeDistance(x,z,ring),...holes.map(h=>edgeDistance(x,z,h)));
    const score=room-.015*Math.hypot(x-(w+e)/2,z-(n+s)/2);
    if (!best || score>best.score) best={x,z,room,score};
  }
  return best;
}

/** Metres above floor. Prefer the survey, then mapped towers, then the
 * entrance wall used by the hall itself when placing a minaret pair. */
export function topPieces(top,b,deck,solids=[],p=null,floor=0) {
  if (!top || top==='none' || top==='flat') return [];
  const ring=b.outer,span=Math.sqrt(b.area),spire=top==='cross' || top==='spire' || top==='onion';
  if (spire && !spireEvidence(b,p?.obs)) return [];
  const slot=seat(ring,b.holes ?? [],b.box);
  if (!slot || slot.room<1.5) return [];
  const {x,z,room}=slot,peak=Math.max(deck,...solids.map(ridgeOf));
  const parts=(b.parts ?? []).filter(towerPart).map(({box:[w,n,e,s],height})=>({x:(w+e)/2,z:(n+s)/2,y:floor+height,width:Math.min(6,e-w,s-n)}));
  const peaks=p?.obs?.peaks ?? [],towers=peaks.length && (spire || peaks.length>=parts.length)?peaks:parts;
  if (spire) {
    // A pointed roof tag alone says nothing about a separate tower. Each
    // measured top includes its finial, even for the shorter of two towers.
    const pieces=[];
    for (const t of towers) {
      const tip=t.y-floor-(top==='cross'?1.7:0),height=tip-peak;
      if (!(height>=2) || !Number.isFinite(t.x+t.z) || pieces.some(a=>Math.hypot(a.x-t.x,a.z-t.z)<a.r*2)) continue;
      const r=t.width?Math.min(3,Math.max(.5,t.width/2)):snap(Math.min(room*.65,span*.075),.75,2,.25);
      if (t.unresolved) {
        const rise=Math.min(snap(r*5,5,10,.5),height*.76);
        pieces.push({kind:top==='onion'?'spire':top,form:'pyramid',x:t.x,z:t.z,r,base:-.5,y:tip-rise,rise});
        continue;
      }
      const band=t.bands ?? [],step=t.shoulder-floor;
      const masonry=[WALL.brick,WALL.stone].includes(p?.finish?.church?.code);
      const bulb=top==='onion' && band[2]>band[0]*1.06 && band[3]>band[4];
      const taper=band[4]!=null && band[4]<r*.7;
      const form=bulb?'onion':r<1.05?'spike':
        height<r*2.2 || band[4]>1.48*r?'cote':
        r>2.2 || masonry && !taper && r>1.8?'broach':'lantern';
      const fraction={onion:.5,spike:.88,cote:.26,broach:.58,lantern:.57}[form];
      const rise=Math.max(.65,Math.min(height*.87,form==='spike' || form==='cote' || !(step>peak)?
        height*fraction:Math.max(height*.26,tip-step)));
      const y=tip-rise,base=form==='spike'?Math.max(deck-.7,peak-2):-.5;
      // A lantern on the ridge must not punch through the gable below
      // it. Cornice returns belong to the survey width, not the shaft.
      const seat=form==='lantern' && inside(t.x,t.z,ring)?Math.max(r*.65,Math.min(r*.86,edgeDistance(t.x,t.z,ring)-.25)):r;
      pieces.push({kind:bulb?'onion':top==='onion'?'spire':top,form,x:t.x,z:t.z,r:seat,base,y,rise});
      if (pieces.length===2) break;
    }
    return pieces;
  }
  const {width,drum,rise:ratio}=crowns[top];
  const r=snap(Math.min(room*.8,span*width),1,10,.5);
  const pieces=[{kind:top,x,z,r,base:deck-.8,y:peak+snap(r*drum,1,top==='cone'?9:3,.5),rise:snap(r*ratio,.5,15,.5)}];
  if (top!=='dome' || b.area<240) return pieces;
  const radius=snap(span*.045,.75,1.75,.25);
  const y=peak+snap(span*.38,6,18,.5),rise=snap(radius*3,2,5,.5);
  for (const q of towers) {
    if (Math.hypot(q.x-x,q.z-z)<=r+radius*1.5 || pieces.length>=3) continue;
    pieces.push({kind:'minaret',x:q.x,z:q.z,r:radius,y:q.y>floor+peak+rise?q.y-floor-rise:y,rise});
  }
  if (pieces.length>1) return pieces;
  const front=p && mainFront(ringEdges(p.reg.ring,p));
  let length=front?.len ?? 0,a=front?.a,c=front?.b;
  if (!front) ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if (d>length) {length=d;a=p;c=q;}
  });
  if (length<8*radius) return pieces;
  for (const t of b.area>=1400 && length>14*radius?[.14,.86]:[.14]) {
    const u=a[0]+t*(c[0]-a[0]),v=a[1]+t*(c[1]-a[1]);
    if (Math.hypot(u-x,v-z)>r+radius*1.5) pieces.push({kind:'minaret',x:u,z:v,r:radius,y,rise});
  }
  return pieces;
}

// Flat classroom wings can outvote the sanctuary. Give the ordinary roof
// fitter just the nave footprint where two sizeable slopes share a ridge.
// Keep the level deck elsewhere, including the aisles and the apse.
function sanctuaryPitch(p,floor) {
  const {obs,reg,b}=p;
  if (!obs?.good || !obs.flat || b.holes?.length || !reg.orthogonal) return null;
  const planes=obs.planes.filter(q=>q.area>=Math.max(24,b.area*.04) && q.pitch>=18);
  for (const a of planes) for (const c of planes) {
    const k=Math.abs(a.a)>Math.abs(a.b)?0:1,j=1-k;
    const slope=k?a.b:a.a,down=k?c.b:c.a;
    if (slope<=0 || down>=0 || Math.abs(slope+down)>.23 || Math.max(Math.abs(k?a.a:a.b),Math.abs(k?c.a:c.b))>.15) continue;
    const min=(q,i)=>Math.min(...q.poly.map(t=>t[i])),max=(q,i)=>Math.max(...q.poly.map(t=>t[i]));
    let lo=Math.max(min(a,j),min(c,j)),hi=Math.min(max(a,j),max(c,j));
    const mid=(lo+hi)/2,origin=a.c+mid*(k?a.a:a.b);
    const ridge=(c.c+mid*(k?c.a:c.b)-origin)/(slope-down),height=origin+ridge*slope;
    if (hi-lo<6 || Math.abs(height-obs.ridge)>2 || Math.abs(max(a,k)-ridge)>2 || Math.abs(min(c,k)-ridge)>2) continue;
    let half=Math.min((height-obs.eave)*2/(slope-down),ridge-min(a,k)+1.6,max(c,k)-ridge+1.6);
    const at=(u,v)=>k?[u,v]:[v,u],inRing=(u,v)=>inside(...at(u,v),reg.local);
    // Stop at the end walls or the first notch across either eave.
    const fits=t=>[-1,0,1].every(m=>inRing(t,ridge+m*(half-.12)));
    while (half>2.7 && ![lo,mid,hi].every(fits)) half-=.25;
    if (half<=2.7 || hi-lo<half*1.4) continue;
    for (let i=0;i<16 && fits(lo-.25);i++) lo-=.25;
    for (let i=0;i<16 && fits(hi+.25);i++) hi+=.25;
    if (reg.local.some(q=>q[j]>lo+.2 && q[j]<hi-.2 && Math.abs(q[k]-ridge)<half-.3)) continue;
    const local=[at(lo,ridge-half),at(hi,ridge-half),at(hi,ridge+half),at(lo,ridge+half)];
    const seen={...obs,flat:false,planes:[a,c],pitch:a.pitch,eave:height-half*(slope-down)/2,axis:k?'u':'v'};
    const fit=measuredPitch({...p,reg:{...reg,local},obs:seen},floor,{over:.36,least:3});
    if (fit && Math.abs(Math.max(...fit.solids.map(ridgeOf))+floor-obs.ground-height)<1.5)
      return {...fit,partial:true,eave:Math.min(fit.eave,Math.max(3,obs.eave+obs.ground-floor))};
  }
  return null;
}

// A modest ridge lantern on a traditional gabled nave. A well sampled
// bare roof, an explicit tower or even a low measured peak takes priority.
function ridgeLantern(p,solids) {
  // A congregation can predate nearby homes. Only the hall's own
  // construction year justifies applying the modern pitch threshold.
  const {b,obs,reg}=p,year=p.f.year || p.built?.year;
  if (!solids?.length || b.holes?.length || spireEvidence(b,obs) ||
      !p.worship?.parish && !(year && year<1945) || obs?.density>=.7 && !obs.uncertainTip) return;
  const s=solids[0];
  if (s.type!=='gable' || s.rot || s.slope<(p.f.year>=1980?.65:.43)) return;
  const k=s.axis==='u'?0:1,j=1-k,a=s.rect,len=a[k+2]-a[k],width=a[j+2]-a[j];
  if (width<7 || width>24 || len<1.12*width) return;
  // The generic gable is deliberately steep, even on a low meeting
  // house. Only a surveyed slope can overrule a long, one-storey hall.
  const wall=obs?.good?obs.eave:b.height;
  if (wall>0 && wall<3.6 && len>=1.6*width && !(obs?.good && obs.pitch>=32)) return;
  const r=Math.min(1.6,Math.max(.8,width*.095)),c=[(a[0]+a[2])/2,(a[1]+a[3])/2];
  const front=p.front%2===k?p.front:p.score[k]>=p.score[k+2]?k:k+2;
  c[k]+=(front<2?1:-1)*(len/2-r*2.6);
  const [x,z]=reg.frame.world(...c);
  if (!inside(x,z,b.outer) || edgeDistance(x,z,b.outer)<r*1.5) return;
  if (obs?.density>=.7 && Math.hypot(x-obs.uncertainTip.x,z-obs.uncertainTip.z)>4) return;
  const peak=ridgeOf(s);
  if (solids.some(q=>ridgeOf(q)>peak+.5)) return;
  return {kind:'cross',form:'lantern',x,z,r,base:peak-r*1.65,y:peak+1.65*r,rise:2.9*r,inferred:true};
}

export function worshipHall(p,g) {
  const {reg,b}=p,top=(p.worship ?? worshipStyle(b)).top,floor=Math.max(g.mean+.3,g.hi-.5);
  const gabled=top!=='flat' && !crowns[top] && !(p.obs?.good && p.obs.flat) && b.roofShape!=='flat';
  const dec=gabled && reg.orthogonal && !b.holes?.length && p.f.area<=2200?decompose(reg.local):null;
  const nave=dec?.coverage>=.9;
  let pitch=measuredPitch(p,floor,{over:.4,least:3});
  if (!pitch && (top==='cross' || top==='spire' || top==='none')) pitch=sanctuaryPitch(p,floor);
  if (nave && !pitch) {
    const eave=Math.max(4.2,Math.min(8,p.massing.height*.62));
    const solids=dec.wings.map(({rect},i)=>{
      const u=rect[2]-rect[0],v=rect[3]-rect[1],slope=Math.min(.95,(i?4.2:7)/(Math.min(u,v)/2));
      return solid({rect:rect.slice(),eave:i?Math.max(3,eave*.66):eave,slope,axis:u>=v?'u':'v',type:'gable',over:[.35,.45,.35,.45],storeys:i?1:2});
    });
    pitch={solids,eave};
  }
  // On a campus outside the survey a projecting nave can still have
  // both long side walls and a street-facing end. Keep the rest level
  // unless the ordinary civic metal roof plan covers those wings.
  if (!pitch && gabled && !p.obs?.good && top==='cross' && Number.isInteger(p.portalEdge) &&
      reg.orthogonal && !b.holes?.length) {
    const edges=ringEdges(reg.ring,p),i=p.portalEdge,e=edges[i],n=edges.length;
    const projecting=e.len>=12 && e.len<=24 && [edges[(i+n-1)%n],edges[(i+1)%n]].every(q=>
      q.len>e.len && Math.abs(q.nx*e.nx+q.nz*e.nz)<.12);
    const metal=tintedPitch(p,Math.max(7,p.massing.height));
    if (projecting || metal) {
      const point=reg.frame.local(...e.at(e.len*.5,-.5)),eave=metal?.eave ?? Math.max(6,p.massing.height);
      const solids=[];
      for (const s of metal?.solids ?? decompose(reg.local)?.wings ?? []) {
        const [u,v,x,z]=s.rect,axis=s.axis ?? (x-u>z-v?'u':'v');
        if (point[0]<u || point[0]>x || point[1]<v || point[1]>z ||
            Math.abs((axis==='u'?z-v:x-u)-e.len)>1.5) {
          if (metal) solids.push(s);
          continue;
        }
        solids.push(solid({rect:s.rect.slice(),axis,eave,type:'gable',slope:Math.min(.68,5/(e.len*.5)),
          over:[.42,.42,.42,.42],storeys:1}));
      }
      if (solids.length) pitch={solids,eave,partial:!metal || metal.partial};
    }
  }
  const height=pitch?.eave ?? wallTop(p,floor)-floor;
  const pieces=topPieces(top,b,height,pitch?.solids,p,floor);
  if (top==='cross' && !pieces.length) {
    const q=ridgeLantern(p,pitch?.solids);
    if (q) pieces.push(q);
  }
  // A raised sanctuary can occupy just one wing. Seat the dome on that
  // measured deck if it overlaps the drum, keeping its full skirt visible.
  const crown=pieces[0];
  if (!pitch && crown && crowns[top] && !crown.form) {
    const [u,v]=reg.frame.local(crown.x,crown.z);
    const deck=roofLevels(p)?.raised.find(d=>Math.min(d.w,d.d)>crown.r*1.6 &&
      Math.abs(d.u-u)<d.w/2+crown.r && Math.abs(d.v-v)<d.d/2+crown.r && p.obs.ground+d.y>floor+height+.25);
    if (deck) {
      [crown.x,crown.z]=reg.frame.world(deck.u,deck.v);
      crown.y+=p.obs.ground+deck.y-floor-height;
      crown.r=Math.min(crown.r,Math.floor(Math.min(deck.w,deck.d)*.9)/2);
    }
  }
  return {floor,nave,pitch,height,pieces};
}
