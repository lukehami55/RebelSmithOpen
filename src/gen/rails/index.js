// Track kit: ballast, ties and rails along a plan; level crossings; rail bridges.
import {MeshBuilder} from '../../core/packets.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {lengthOf,pointAt,project} from '../../core/line.js';
import {isMinor} from '../roads/network.js';
import {laneOffsets} from '../roads/offsets.js';
import {centreLine} from '../roads/marking-rules.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {BED,HEAD,TOE,stretches} from './plan.js';
import {planForm,readBridge} from '../roads/spans.js';
import {SpanKit} from '../roads/span-kit.js';
import {railGirders} from './girders.js';
import {wetTest} from './water.js';

export {planRails,railLayers} from './plan.js';
const TIE=.56,PANEL=4; // tie spacing, ties in one instanced panel
const DEEP=1.5;
// Across an embedded rail, from the groove on the gauge side to the
// outer jacket. The running head stays centred at the original gauge.
const GROOVE=[[[1,1],[0,1],[0,1],[1,1]],[[0,1],[1,1],[1,1],[0,1]]];

export function generateRails(tile,rails,field,standing={roads:[]}) {
  const none={meshes:[],instances:[],colliders:[]};
  if (!rails) return none;
  tile.industryTracks=rails.tracks;
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s;
  const embedded=rails.tracks.some(t=>/^(tram|light_rail)$/.test(t.kind));
  const bed=new MeshBuilder('ballast'),steel=new MeshBuilder('railSteel',{uv:embedded}),panel=new MeshBuilder('railPanel'),girder=new MeshBuilder('bridge',{castShadow:true});
  const railOps={runs:[],crossings:[],gates:[]};
  const rows=new Map(),colliders=[],add=(kind,...v)=>{if (!rows.has(kind)) rows.set(kind,[]);rows.get(kind).push(...v);};
  const paved=(x,z)=>/road|parking|driveway|sidewalk|path/.test(tile.surfaceAt(x,z));
  const at=(p,o,y)=>[p.x-p.dz*o,y,p.z+p.dx*o];
  // The finished slab interpolates between four-metre grid vertices.
  // At lowered kerbs it can stand above the sampled height field.
  // Bucket its triangles once, only for a tile drawing reserved rail.
  const {trackBeds}=standing;
  let slab;
  const slabHeight=(x,z)=>{
    slab??={bounds:tile.bounds,packets:trackBeds,index:buildSurfaceIndex(trackBeds,tile.bounds)};
    return sampleSurface(slab,x,z)?.y;
  };
  const drawn=[],kit=new SpanKit(own,(x,z)=>field.base(x,z),{...standing,built:(x,z)=>tile.surfaceAt(x,z)==='building'});
  for (const path of rails.bridges ?? []) path.plan=planForm(path,readBridge(path,tile.vectors.bridges));
  const planned=p=>p.path?.plan && p.path.plan.form!=='girder',wet=wetTest(tile.evidence?.around?.water ?? tile.vectors.water);
  // Tracks that all stop round one place meet a turntable or a gate: no buffers there.
  const stops=rails.tracks.flatMap(t=>[t.loose?.[0] && t.list[0],t.loose?.[1] && t.list.at(-1)].filter(Boolean));
  for (const track of rails.tracks) {
    // Each segment has one owner. The game joins the resulting runs only
    // while their tiles are resident, using the same grade as the rails.
    if (track.freight) {
      let run=null;
      for (let i=1;i<track.list.length;i++) {
        const a=track.list[i-1],b=track.list[i];
        if (a.street || b.street || !own((a.x+b.x)/2,(a.z+b.z)/2)) {run=null;continue;}
        if (!run) railOps.runs.push(run=[[a.x,a.y,a.z]]);
        run.push([b.x,b.y,b.z]);
      }
    }
    const {gauge}=track,{list,sunk}=crossingStations(track,tile.bounds,paved),toes=toesOf(track,rails.tracks,list);
    const railY=(p,k,o)=>{
      if (!sunk[k]) return p.y+HEAD;
      const x=p.x-p.dz*o,z=p.z+p.dx*o;
      // The reservation is a flat surface on the raised side of the
      // kerb. Seat the embedded head on it, not under its concrete.
      const fitted=p.reserved && trackBeds?.length;
      const y=(fitted?slabHeight(x,z):null) ??
        (p.street && tile.surfaceAt(x,z)==='court'?tile.height(x,z):field.base(x,z));
      // Allow for crossfall across the 20 cm jacket and for the
      // chord between adjacent stations, including the slab seam.
      if (fitted) return y+.021;
      // A side path may cross without having been graded up to the track.
      return p.street?y+.012:p.cross>.5?y+.027:Math.max(y+.027,p.y+HEAD-.06);
    };
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,l=b.s-a.s;
      const buried=sunk[i-1] && sunk[i];
      // The bed is walked on, so each side of a seam holds the piece that lies across it.
      if (own(mx,mz) || nearBounds({x:mx,z:mz},tile.bounds,TOE+l)) {
        if (!sunk[i-1] || !sunk[i]) {
          const over=a.bridge || b.bridge,low=over?.06:BED;
          const shape=q=>[[-(over?2.2:toes[q][0]),over?-low:-low*fall(toes[q][0])],[-1.62,0],[1.62,0],[over?2.2:toes[q][1],over?-low:-low*fall(toes[q][1])]],A=shape(i-1),B=shape(i);
          for (let k=1;k<4;k++) bed.quad(at(a,A[k-1][0],a.y+A[k-1][1]),at(a,A[k][0],a.y+A[k][1]),at(b,B[k][0],b.y+B[k][1]),at(b,B[k-1][0],b.y+B[k-1][1]));
        }
      }
      if (own(mx,mz)) {
        for (const side of [-1,1]) {
          const c=side*gauge/2,ya=railY(a,i-1,c),yb=railY(b,i,c),h=.036,foot=buried?.01:HEAD;
          if (buried && /^(tram|light_rail)$/.test(track.kind)) {
            const lo=c-(side<0?.07:.13),hi=c+(side<0?.13:.07),uv=GROOVE[side<0?0:1];
            // A flared boarding edge can crest between the regular
            // three-metre stations. Split only where the head would sink.
            if ((a.reserved || b.reserved) && l>1) {
              const mid={x:mx,z:mz,dx:(a.dx+b.dx)/2,dz:(a.dz+b.dz)/2,street:true,reserved:true};
              const ym=railY(mid,i,c);
              if (ym>(ya+yb)/2+.008) {
                steel.quad(at(a,lo,ya),at(a,hi,ya),at(mid,hi,ym),at(mid,lo,ym),uv);
                steel.quad(at(mid,lo,ym),at(mid,hi,ym),at(b,hi,yb),at(b,lo,yb),uv);
                continue;
              }
            }
            steel.quad(at(a,lo,ya),at(a,hi,ya),at(b,hi,yb),at(b,lo,yb),uv);
          } else steel.quad(at(a,c-h,ya),at(a,c+h,ya),at(b,c+h,yb),at(b,c-h,yb));
          if (!buried) {
            steel.quad(at(a,c+h,ya),at(a,c+h,ya-foot),at(b,c+h,yb-foot),at(b,c+h,yb));
            steel.quad(at(b,c-h,yb),at(b,c-h,yb-foot),at(a,c-h,ya-foot),at(a,c-h,ya));
          }
        }
        // Crossing panels where a railway is sunk in paving; a tram in paving is simply set in it.
        if (buried && !a.street && !/^(tram|light_rail)$/.test(track.kind ?? '')) for (const [o0,o1] of [[-1.5,-gauge/2-.1],[-gauge/2+.1,gauge/2-.1],[gauge/2+.1,1.5]]) {
          const lift=.022,y=(p,o)=>{const q=at(p,o,0);return field.base(q[0],q[2])+lift;};
          const strip=(p,q,mat)=>mat.quad(at(p,o0,y(p,o0)),at(p,o1,y(p,o1)),at(q,o1,y(q,o1)),at(q,o0,y(q,o0)));
          // A dark compression strip between concrete units. Keep the end
          // panel flush with paving even where the last unit is cut short.
          if (l>.45 && sunk[i-2]) {
            const t=.055/l,q={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,dx:a.dx,dz:a.dz};
            strip(a,q,steel);strip(q,b,panel);
          } else strip(a,b,panel);
        }
      }
      // Ties in panels of four.
      for (let d=TIE*PANEL*Math.ceil(a.s/(TIE*PANEL));d<b.s;d+=TIE*PANEL) {
        const t=(d-a.s)/(l || 1),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
        if (!own(x,z) || a.street || !a.bridge && (paved(x,z) || paved(x+a.dx*1.4,z+a.dz*1.4) || paved(x-a.dx*1.4,z-a.dz*1.4))) continue;
        if (drawn.some(o=>x>o.box[0]-2 && x<o.box[2]+2 && z>o.box[1]-2 && z<o.box[3]+2 && project(o.points,x,z).distance<1.3)) continue;
        const y=a.y+(b.y-a.y)*t;
        const old=hashPoint(...fixedOf(x,z,tile.origin),3)%100/100;
        add('rail.ties',x,y,z,Math.atan2(a.dx+(b.dx-a.dx)*t,a.dz+(b.dz-a.dz)*t),1,1,1,0,.85+old*.3,.85+old*.26,.85+old*.24,0);
      }
    }
    for (const [k,end] of [[0,list[0]],[1,list.at(-1)]]) if (track.loose?.[k] && !end.street && !end.bridge && track.kind!=='tram' && stops.filter(q=>Math.hypot(q.x-end.x,q.z-end.z)<34).length<4 && own(end.x,end.z) && !paved(end.x,end.z)) bumper(end,k?1:-1);
    // Rails laid in a street's own bridge need no second one.
    const spans=(tile.structures?.edges ?? []).filter(e=>!e.foot),carried=p=>spans.some(e=>p.x>e.box[0]-e.half && p.x<e.box[2]+e.half && p.z>e.box[1]-e.half && p.z<e.box[3]+e.half && project(e.points,p.x,p.z).distance<e.half-.5);
    for (const run of stretches(list,p=>p.bridge)) if (!spans.length || run.filter(carried).length<run.length*.7) {
      const path=run.find(planned)?.path,plain=path?null:run.find(p=>p.path)?.path ?? lone(run);
      railBridge(run,Boolean(plain));
      if (path && !path.built) {path.built=true;kit.build(path,path.plan,DEEP);}
      if (plain && !plain.built) {plain.built=true;railGirders(kit,plain,{wet,colliders,depth:DEEP});}
    }
    drawn.push(track);
  }
  for (const crossing of rails.crossings) furnish(crossing);
  return {railOps,meshes:[...[bed,steel,panel,girder].map(m=>m.packet()),...kit.packets()].filter(Boolean),colliders:[...colliders,...kit.colliders],
    instances:[...rows].map(([kind,d])=>({kind,count:d.length/12,data:new Float32Array(d)}))};

  // Where a siding stops: posts and a beam across the rails.
  function bumper(p,sign) {
    const q={...p,x:p.x-p.dx*sign*.8,z:p.z-p.dz*sign*.8},F=(f,o,h)=>[q.x+q.dx*f*sign-q.dz*o,q.y+h,q.z+q.dz*f*sign+q.dx*o],iron=[.13,.12,.115],red=[.42,.05,.04];
    for (const o of [-.75,.75]) {kit.beam(F(0,o,-.1),F(0,o,1.05),.16,.16,iron);kit.beam(F(1.1,o,0),F(0,o,.95),.14,.14,iron);}
    kit.beam(F(-.1,-1.15,.98),F(-.1,1.15,.98),.22,.3,red);
    const c=[[-.25,-1.2],[.2,-1.2],[.2,1.2],[-.25,1.2]].map(([f,o])=>F(f,o,0));
    colliders.push({type:'prism',kind:'post',material:'metal',y0:q.y-.2,y1:q.y+1.15,ring:c.map(v=>[v[0],v[2]])});
  }
  function railBridge(run,plain) {
    // On girders the deck is a shallow ballast trough with a curb; the girders and their bents are railGirders'.
    const deep=plain?.6:DEEP,wall=plain?.3:.55;
    for (let i=1;i<run.length;i++) {
      const a=run[i-1],b=run[i];
      if (!own((a.x+b.x)/2,(a.z+b.z)/2)) continue;
      const r=TOE+.15,t=.3;
      for (const side of [-1,1]) {
        const o=side*r,q=side*(r+t),face=(p1,p2,p3,p4)=>side>0?girder.quad(p1,p2,p3,p4):girder.quad(p4,p3,p2,p1);
        face(at(a,o,a.y-.1),at(a,o,a.y+wall),at(b,o,b.y+wall),at(b,o,b.y-.1));
        face(at(a,o,a.y+wall),at(a,q,a.y+wall),at(b,q,b.y+wall),at(b,o,b.y+wall));
        face(at(a,q,a.y+wall),at(a,q,a.y-deep),at(b,q,b.y-deep),at(b,q,b.y+wall));
        colliders.push({type:'prism',kind:'wall',material:'metal',y0:Math.min(a.y,b.y)-deep,y1:Math.max(a.y,b.y)+wall,
          ring:[[a.x-a.dz*o,a.z+a.dx*o],[b.x-b.dz*o,b.z+b.dx*o],[b.x-b.dz*q,b.z+b.dx*q],[a.x-a.dz*q,a.z+a.dx*q]]});
      }
      girder.quad(at(a,r+t,a.y-deep),at(a,-r-t,a.y-deep),at(b,-r-t,b.y-deep),at(b,r+t,b.y-deep));
      colliders.push({type:'prism',kind:'deck',material:'metal',y0:Math.min(a.y,b.y)-deep,y1:Math.min(a.y,b.y)-.2,
        ring:[[a.x+a.dz*r,a.z-a.dx*r],[b.x+b.dz*r,b.z-b.dx*r],[b.x-b.dz*r,b.z+b.dx*r],[a.x-a.dz*r,a.z+a.dx*r]]});
    }
    // Solid abutments, and a pier wall where the span is long.
    const stands=[[run[0],1],[run.at(-1),-1]],total=run.at(-1).s-run[0].s,piers=plain || run.some(planned)?0:Math.floor(total/26);
    for (let k=1;k<=piers;k++) {
      const want=run[0].s+total*k/(piers+1);
      for (const shift of [0,3,-3,6,-6,9,-9]) {
        const p=run.reduce((u,v)=>Math.abs(v.s-want-shift)<Math.abs(u.s-want-shift)?v:u);
        if (p.y-DEEP-field.base(p.x,p.z)<2 || standing.roads.some(o=>project(o.points,p.x,p.z).distance<o.half+3.4)) continue;
        stands.push([p,0]);
        break;
      }
    }
    for (const [p,sign] of stands) {
      if (!own(p.x,p.z)) continue;
      const t=.55,r=TOE+.4,top=p.y-DEEP+(sign?DEEP-.5:.02),q={...p,x:p.x+p.dx*sign*-.4,z:p.z+p.dz*sign*-.4};
      const base=Math.min(...[-r,0,r].flatMap(o=>[-2,2].map(f=>{const c=at(q,o,0);return field.base(c[0]+q.dx*f,c[2]+q.dz*f);})))-.8;
      if (top-base<.8) continue;
      const c=(f,o,y)=>[q.x+q.dx*f-q.dz*o,y,q.z+q.dz*f+q.dx*o];
      for (const [A,B] of [[[-t,-r],[-t,r]],[[t,r],[t,-r]],[[-t,r],[t,r]],[[t,-r],[-t,-r]]]) girder.quad(c(...A,top),c(...A,base),c(...B,base),c(...B,top));
      girder.quad(c(-t,r,top),c(t,r,top),c(t,-r,top),c(-t,-r,top));
      colliders.push({type:'prism',kind:'pier',material:'concrete',y0:base,y1:top,ring:[c(-t,-r,0),c(t,-r,0),c(t,r,0),c(-t,r,0)].map(v=>[v[0],v[2]])});
    }
  }
  // Signals or crossbucks to the right of each approach, clear of the curb.
  function furnish(crossing) {
    const {edge,from,to,at:list}=crossing;
    if (edge.cls==='track' || list[0].track.kind==='tram') return;
    const major=edge.rank>=4,first=list[0],id=Math.round(first.x*10)+','+Math.round(first.z*10);
    const approaches=railApproaches(crossing);
    if (own(first.x,first.z) && list.some(c=>c.track.freight)) {
      const lines=approaches.map(({street,stop,sign,lo,hi})=>{
        const p=pointAt(street.points,street.at+stop),r=sign*(hi+lo)/2;
        return {x:p.x-p.dz*r,z:p.z+p.dx*r,y:field.base(p.x,p.z),dx:p.dx*sign,dz:p.dz*sign,width:(hi-lo)/2+.6,
          span:Math.abs((sign>0?to:from)-stop)+5/Math.max(.25,Math.min(...list.map(c=>c.sin)))};
      });
      railOps.crossings.push({id,major,lines,points:list.map(c=>({x:c.x,z:c.z,reach:(edge.half+2)/c.sin}))});
    }
    for (const [s0,sign] of [[from,1],[to,-1]]) {
      if (edge.oneway && sign<0) continue;
      const c=sign>0?list[0]:list.at(-1),u=pointAt(edge.points,s0),dot=c.dx*u.dx+c.dz*u.dz,cross=c.dz*u.dx-c.dx*u.dz;
      const skew=Math.abs(cross)>.2?(edge.half+.9)*dot/cross:0;
      const approach=approaches.find(a=>a.sign===sign);
      const station=major && approach?approach.stop+sign*1.1:s0+sign*(skew-4.2/Math.max(.25,c.sin));
      const p=pointAt(edge.points,Math.max(0,Math.min(edge.length,station)));
      const rx=-p.dz*sign,rz=p.dx*sign;
      let spot=null;
      for (let o=edge.half+.9;o<edge.half+4 && !spot;o+=.3) {
        const x=p.x+rx*o,z=p.z+rz*o;
        if (list.some(q=>project(q.track.points,x,z).distance<3.1)) continue;
        if ([-.32,0,.32].every(d=>/^(ground|ballast|hard|gravel|dirt)$/.test(tile.surfaceAt(x+rx*d,z+rz*d)))) spot=[x,z];
      }
      if (!spot || !own(...spot)) continue;
      const y=tile.height(...spot),yaw=Math.atan2(-p.dx*sign,-p.dz*sign);
      if (major) railOps.gates.push({id,x:spot[0],y,z:spot[1],yaw,length:Math.min(11,Math.hypot(spot[0]-p.x,spot[1]-p.z)-(approach?.lo ?? 0)+.15)});
      add(major?'rail.gate':'rail.crossbuck',spot[0],y,spot[1],yaw,1,1,1,0,1,1,1,0);
      colliders.push({type:'cylinder',kind:'pole',material:'metal',x:spot[0],z:spot[1],r:major?.3:.08,y0:y-.2,y1:y+3.4});
    }
  }
}
/** A span the map did not draw (a track lifted over a freeway): its own path, named by its ends. */
function lone(run) {
  const s0=run[0].s,key=p=>`${Math.round(p.x)},${Math.round(p.z)}`;
  return {id:[key(run[0]),key(run.at(-1))].sort().join('>'),rail:true,foot:false,left:2.85,right:2.85,length:run.at(-1).s-s0,
    pts:run.map(p=>({x:p.x,z:p.z,y:p.y,dx:p.dx,dz:p.dz,s:p.s-s0}))};
}
const fall=toe=>Math.max(0,Math.min(1,(toe-1.62)/(TOE-1.62)));
/** Per sample [left, right]: how far the shoulder reaches; beds side by side meet halfway. */
function toesOf(track,tracks,list) {
  const others=tracks.filter(o=>o!==track && o.box[0]<track.box[2]+6 && o.box[2]>track.box[0]-6 && o.box[1]<track.box[3]+6 && o.box[3]>track.box[1]-6);
  return list.map(p=>{
    const out=[TOE,TOE];
    for (const o of others) {
      if (p.x<o.box[0]-6 || p.x>o.box[2]+6 || p.z<o.box[1]-6 || p.z>o.box[3]+6) continue;
      const q=project(o.points,p.x,p.z),side=-(q.x-p.x)*p.dz+(q.z-p.z)*p.dx;
      if (q.distance<2.4 || q.distance>TOE*2 || Math.abs(q.dx*p.dx+q.dz*p.dz)<.9) continue;
      const k=side<0?0:1;
      out[k]=Math.min(out[k],Math.max(1.7,q.distance/2+.06));
    }
    return out;
  });
}
const nearBounds=(p,[w,n,e,s],pad)=>p.x>w-pad && p.x<e+pad && p.z>n-pad && p.z<s+pad;

// Place the end of the panel at the paving boundary, not up to a whole
// survey interval short of it. Insert only local stations, keeping chainage
// (and therefore tie phase) and the shared train profile unchanged.
function crossingStations(track,bounds,paved) {
  const list=[],sunk=[];
  for (const b of track.list) {
    const a=list.at(-1),inset=nearBounds(b,bounds,9) && Boolean(b.street || !b.bridge && paved(b.x,b.z));
    if (a && !a.bridge && !b.bridge && !a.street && !b.street && inset!==sunk.at(-1) && nearBounds(a,bounds,6) && nearBounds(b,bounds,6)) {
      let lo=0,hi=1;
      const at=(k,t)=>a[k]+(b[k]-a[k])*t;
      for (let i=0;i<7;i++) {
        const t=(lo+hi)/2;
        if (paved(at('x',t),at('z',t))===inset) hi=t;else lo=t;
      }
      const t=inset?hi:lo;
      if (t>.01 && t<.99) {
        list.push({x:at('x',t),z:at('z',t),y:at('y',t),s:at('s',t),dx:at('dx',t),dz:at('dz',t),cross:at('cross',t)});
        sunk.push(true);
      }
    }
    list.push(b);sunk.push(inset);
  }
  return {list,sunk};
}

// The street through a crossing, carried on past the lot entrances that divide it and through junctions by its name. `at` is where the edge begins on it; `nodes` the nodes on it
// with where they stand along it.
function streetLine(edge,reach=60) {
  let points=edge.points,at=0;
  const reached=[],line=new Set([edge]);
  for (const ahead of [true,false]) {
    let last=edge,node=ahead?edge.b:edge.a,gone=0;
    reached.push({node,gone,ahead});
    for (let k=0;k<5 && gone<reach;k++) {
      let on=node.edges.filter(({edge:o})=>o!==last && o.cls===edge.cls && o.oneway===edge.oneway && !o.bridge);
      // Through a junction: the street of the same name.
      if (on.length>1 && edge.name) on=on.filter(({edge:o})=>o.name===edge.name);
      if (on.length!==1) break;
      const more=(on[0].out?on[0].edge.points:on[0].edge.points.toReversed()).slice(1);
      if (ahead) points=[...points,...more];
      else {points=[...more.toReversed(),...points];at+=on[0].edge.length;}
      gone+=on[0].edge.length;last=on[0].edge;line.add(last);node=on[0].out?last.b:last.a;
      reached.push({node,gone,ahead});
    }
  }
  return {points,at,line,nodes:reached.map(({node,gone,ahead})=>({node,s:ahead?at+edge.length+gone:at-gone}))};
}

/**
 * The no-passing lead-in at a level crossing (MUTCD 8B.27 with 3B.02): on a two-way street the marking rules leave without a centre line
 * (a quiet local street), a double yellow centre line from just outside the crossing to LEAD metres back on each approach, as the road kit
 * draws it (kit/area.js). Painted before the road kit's paint filter, so inside the kit's zone the kit's own lead-in stands instead.
 */
const LEAD=30;
export function paintRailLeadIns(paint,rails,yellow) {
  for (const {edge,from,to} of rails?.crossings ?? []) {
    if (edge.oneway || isMinor(edge) || edge.half<2.6) continue;
    const {forward,backward,width}=laneOffsets(edge);
    if (!forward.length || !backward.length || centreLine(edge,width*(forward.length+backward.length),Math.max(forward.length,backward.length))) continue;
    // The line between the two directions, right of the edge's own line: halfway between the innermost lanes (backward offsets lie left).
    const street=streetLine(edge),total=lengthOf(street.points),c=(Math.min(...forward)-Math.min(...backward))/2,mouths=mouthsOf(street);
    for (const [s0,sign] of [[from,-1],[to,1]]) {
      // From just outside the crossing (3.5 m from the outermost track's centre, past its panel) to LEAD back.
      for (let d=3.5;d<LEAD;d+=3) {
        const a=s0+sign*d+street.at,b=s0+sign*Math.min(LEAD,d+3)+street.at;
        if (Math.min(a,b)<1 || Math.max(a,b)>total-1 || mouths.some(([u,v])=>u+street.at<Math.max(a,b) && v+street.at>Math.min(a,b))) continue;
        const p=pointAt(street.points,Math.min(a,b)),l=Math.abs(b-a);
        for (const o of [-.13,.13]) paint.polygon([p.x,p.z],p.dx,p.dz,[[0,c+o-.05],[l,c+o-.05],[l,c+o+.05],[0,c+o+.05]],yellow);
      }
    }
  }
}
// The mouth of a way meeting the street at a node: its half-width and a kerb return (AASHTO urban returns 15-25 ft).
const RETURN=6;
/** Junction mouths on a street line, as [from, to] in its edge's own s. */
function mouthsOf(street) {
  return street.nodes.map(({node,s})=>{
    const w=Math.max(0,...node.edges.filter(({edge:o})=>!street.line.has(o) && o.service!=='driveway').map(({edge:o})=>(o.half ?? 3)+RETURN));
    return w>0?[s-street.at-w,s-street.at+w]:null;
  }).filter(Boolean);
}
/**
 * Each approach of a level crossing (MUTCD 8B.27-28), in the crossing edge's own s: {sign, lanes, width, lo, hi, stop, mark, street}.
 * The stop line stands 4.6 m (15 ft) short of the nearest rail across every lane it spans, however skewed the track; the RXR warning 24 m
 * short of the stop line, but never in the mouth of a way that meets the street: there it goes on the street before that junction, where
 * a driver meets it before the last turn onto the approach (int3 audit: Central south of Camelback, ahead of its side street).
 */
export function railApproaches({edge,from,to,at}) {
  if (isMinor(edge) || edge.half<2.6 || at[0].track.kind==='tram') return [];
  const {forward,backward,width}=laneOffsets(edge),street=streetLine(edge),total=lengthOf(street.points),out=[];
  const mouths=mouthsOf(street);
  for (const [s0,sign,lanes] of [[from,1,forward],[to,-1,edge.oneway?[]:backward]]) {
    if (!lanes.length) continue;
    const c=sign>0?at[0]:at.at(-1),sin=Math.max(.45,c.sin),lo=Math.min(...lanes)-width/2,hi=Math.max(...lanes)+width/2;
    // Where the track's centre crosses each side of the lanes (edge-frame lateral sign*r), the nearer rail half a gauge before it.
    const p=pointAt(edge.points,Math.max(0,Math.min(edge.length,s0))),dl=c.dx*-p.dz+c.dz*p.dx,dt=c.dx*p.dx+c.dz*p.dz;
    const reach=[lo,hi].map(r=>s0+(Math.abs(dl)>.2?sign*r*dt/dl:0)),near=sign>0?Math.min(...reach):Math.max(...reach);
    const stop0=s0-sign*4.6/sin,stop1=near-sign*(.75/sin+4.6),stop=sign>0?Math.min(stop0,stop1):Math.max(stop0,stop1);
    // The RXR group: its bars 4.4 m before and 4 m past its middle (+ a bar's .5 m), kept 2 m clear of a mouth.
    const span=m=>[Math.min(m-sign*4.9,m+sign*4.5)-2,Math.max(m-sign*4.9,m+sign*4.5)+2];
    let mark=stop-sign*24;
    for (let k=0;k<4;k++) {
      const [a,b]=span(mark),hit=mouths.find(([u,v])=>u<b && v>a);
      if (!hit) break;
      mark=(sign>0?hit[0]:hit[1])-sign*6.5;
    }
    const [a,b]=span(mark);
    if (a+street.at<1 || b+street.at>total-1 || mouths.some(([u,v])=>u<b && v>a)) mark=stop-sign*24;
    out.push({sign,lanes,width,lo,hi,stop,mark,street,total});
  }
  return out;
}
// A pair of light-rail lanes can share two transverse bars instead of
// separate warning boxes. Require full-width paint with darker road on
// both sides, a clear approach and bright strokes between the bars.
export function sharedWarning({street,mark,sign,lo,hi,total,stop},photo) {
  const rgb=[],mouths=mouthsOf(street),bars=[];
  const sample=s=>{
    const p=pointAt(street.points,street.at+s),values=[];
    for (let i=0;i<16;i++) {
      const r=sign*(lo+(hi-lo)*(i+.5)/16);
      const c=photo.color(p.x-p.dz*r,p.z+p.dx*r,rgb);
      if (!c) return;
      values.push((c[0]+c[1]+c[2])/3);
    }
    return values.sort((a,b)=>a-b);
  };
  const rows=[];
  for (let k=-80;k<=80;k++) {
    const s=mark+sign*k*.25;
    rows.push(s+street.at>=1 && s+street.at<total-1 && sign*(stop-s)>6?sample(s):null);
  }
  for (let i=4;i<rows.length-4;i++) {
    const v=rows[i],a=rows[i-4],b=rows[i+4];
    if (!v || !a || !b || v[2]<110) continue;
    const contrast=v[2]-Math.max(a[8],b[8]);
    if (contrast>23) bars.push({i,contrast});
  }
  let best;
  for (const a of bars) for (const b of bars) {
    const length=(b.i-a.i)*.25;
    if (length<12 || length>22) continue;
    const mid=(a.i+b.i)>>1,m=mark+sign*(mid-80)*.25;
    if (mouths.some(([u,v])=>u<m+length/2+1 && v>m-length/2-1)) continue;
    const strokes=rows.slice(mid-10,mid+11).filter(v=>v && v[13]-v[3]>27).length;
    if (strokes<10) continue;
    const score=a.contrast+b.contrast+strokes;
    if (!best || score>best.score) best={score,mark:m,span:length};
  }
  return best;
}

export function railWarnings(rails,imagery) {
  const out=[];
  for (const c of rails?.crossings ?? []) for (const a of railApproaches(c)) {
    if (imagery?.color && c.edge.oneway && a.lanes.length===2 && c.at.some(q=>q.track.kind==='light_rail')) {
      const fit=sharedWarning(a,imagery);
      if (fit) {a.mark=fit.mark;a.span=fit.span;}
    }
    out.push(a);
  }
  return out;
}

/** Stop line, and the X and bars ahead of it, on each approach of a level crossing. */
export function paintCrossings(paint,rails,white,approaches=railWarnings(rails)) {
  for (const {sign,lanes,width,lo,hi,stop,mark:m,street,total,span} of approaches) {
    const put=(s,shape,r=0)=>{
      if (s+street.at<1 || s+street.at>total-1) return;
      const p=pointAt(street.points,s+street.at),dx=p.dx*sign,dz=p.dz*sign;
      paint.polygon([p.x-dz*r,p.z+dx*r],dx,dz,shape,white);
    };
    put(stop,[[-.6,lo],[0,lo],[0,hi],[-.6,hi]]);
    if (span) for (const f of [-span/2,span/2]) {
      // The inner lane includes the shoulder up to the yellow edge.
      // Keep the shared bar clear of both bounding stripes.
      const a=lo+.48,b=hi-.22;
      put(m+sign*f,[[-.25,a],[.25,a],[.25,b],[-.25,b]]);
    }
    for (const o of lanes) {
      const k=Math.min(1.1,width*.33),h=span?Math.min(3.3,span*.18):2.4;
      for (const q of [-1,1]) put(m,[[-h,q*k-.17],[-h,q*k+.17],[h,-q*k+.17],[h,-q*k-.17]],o);
      if (span) continue;
      for (const f of [-4.4,4]) put(m+sign*f,[[0,-k-.2],[.5,-k-.2],[.5,k+.2],[0,k+.2]],o);
    }
  }
}
