// Stalls, planting islands, parked cars and lot lamps inside paved lots.
import {samples,lengthOf,project} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {isMinor} from '../roads/network.js';

const STALL_W=2.75,DEPTH=5.5,AISLE=7.2;
const ringArea=ring=>Math.abs(ring.reduce((s,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return s+x*b-a*z;},0))/2;

function dominantAngle(ring) {
  const bins=new Float64Array(90);
  ring.forEach(([x,z],i)=>{
    const [a,b]=ring[(i+1)%ring.length],l=Math.hypot(a-x,b-z);
    if (l<1) return;
    let deg=Math.atan2(b-z,a-x)*180/Math.PI;
    deg=((deg%90)+90)%90;
    for (let k=-2;k<=2;k++) bins[(Math.round(deg)+k+90)%90]+=l*(3-Math.abs(k));
  });
  let best=0;
  bins.forEach((v,i)=>{if (v>bins[best]) best=i;});
  // Keep the longer direction as the row direction.
  const t=best*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [x,z] of ring) {
    const u=x*c+z*s,v=-x*s+z*c;
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  return u1-u0>=v1-v0?t:t+Math.PI/2;
}

/** Plans one window. blocked(x,z) is true on through roads, buildings and water. */
export function planParking(tile,network,blocked,paved) {
  const stalls=[],islands=[],lamps=[],handled=new Set();
  const taken=new Set();
  const free=(x,z)=>!taken.has(`${Math.round(x/1.4)},${Math.round(z/1.4)}`);
  const occupy=(cx,cz,fx,fz)=>{
    for (const f of [-1.7,0,1.7]) for (const r of [-.7,.7]) taken.add(`${Math.round((cx+fx*f-fz*r)/1.4)},${Math.round((cz+fz*f+fx*r)/1.4)}`);
  };
  const aisles=network.edges.filter(e=>e.service==='parking_aisle');
  const through=network.edges.filter(e=>isMinor(e) && e.service!=='parking_aisle' && e.service!=='driveway');
  for (const lot of tile.vectors.parking) {
    if (!overlaps(lot.box,tile.padded)) continue;
    const area=ringArea(lot.outer);
    if (area<150) continue;
    const fits=(x,z)=>insidePolygon(x,z,lot) && !blocked(x,z);
    const addStall=(x,z,fx,fz)=>{
      // f points into the stall from its aisle.
      for (const f of [-DEPTH/2+.2,0,DEPTH/2-.15]) for (const r of [-STALL_W/2+.1,STALL_W/2-.1]) {
        const px=x+fx*f-fz*r,pz=z+fz*f+fx*r;
        if (!fits(px,pz) || !free(px,pz)) return false;
      }
      occupy(x,z,fx,fz);
      stalls.push({x,z,fx,fz});
      return true;
    };
    const mapped=aisles.filter(a=>overlaps(a.box,lot.box) && a.points.some(([x,z])=>insidePolygon(x,z,lot)));
    for (const aisle of mapped) {
      handled.add(aisle);
      const list=samples(aisle.points,STALL_W);
      if (lengthOf(aisle.points)<8) continue;
      for (const side of [1,-1]) {
        let run=[];
        const flush=()=>{
          if (run.length>=9) endIsland(run,lot,islands,fits);
          run=[];
        };
        for (const p of list) {
          const fx=-p.dz*side,fz=p.dx*side,d=AISLE/2+DEPTH/2;
          if (addStall(p.x+fx*d,p.z+fz*d,fx,fz)) run.push(stalls.at(-1));else flush();
        }
        flush();
      }
    }
    if (mapped.length && area<mapped.reduce((n,a)=>n+a.length,0)*60) continue;
    const t=dominantAngle(lot.outer),c=Math.cos(t),s=Math.sin(t);
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of lot.outer) {
      const u=x*c+z*s,v=-x*s+z*c;
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    }
    const module=DEPTH*2+AISLE;
    const depth=v1-v0;
    // Perimeter rows first, then double rows between aisles.
    const rows=[];
    if (depth<DEPTH+5) rows.push([(v0+v1)/2,1]);
    else {
      rows.push([v0+.6+DEPTH/2,-1],[v1-.6-DEPTH/2,1]);
      const inner=depth-2*(DEPTH+.6)-AISLE,n=Math.floor(inner/module+.25);
      const pitch=n>0?inner/n:0;
      for (let k=0;k<n;k++) {
        const mid=v0+.6+DEPTH+AISLE+pitch*k+(pitch-AISLE)/2;
        rows.push([mid-DEPTH/2,1],[mid+DEPTH/2,-1]);
      }
    }
    for (const [v,dir] of rows) {
      let run=[];
      const flush=()=>{if (run.length>=9) endIsland(run,lot,islands,fits);run=[];};
      const count=Math.floor((u1-u0-1.2)/STALL_W),start=(u0+u1)/2-count*STALL_W/2;
      for (let k=0;k<count;k++) {
        const u=start+(k+.5)*STALL_W,x=u*c-v*s,z=u*s+v*c;
        // Stalls face away from their aisle.
        if (through.some(e=>overlaps(e.box,[x-6,z-6,x+6,z+6]) && project(e.points,x,z).distance<e.half+2.4)) {flush();continue;}
        if (addStall(x,z,-s*dir,c*dir)) run.push(stalls.at(-1));else flush();
      }
      flush();
    }
  }
  // Aisles outside any mapped lot: stalls wherever real pavement borders them.
  const open=(x,z)=>paved(x,z) && !blocked(x,z);
  for (const aisle of aisles) {
    if (handled.has(aisle) || aisle.length<9 || !overlaps(aisle.box,tile.padded)) continue;
    for (const side of [1,-1]) {
      let run=[];
      const flush=()=>{
        if (run.length<3) stalls.length-=run.length;
        else if (run.length>=9) endIsland(run,null,islands,open);
        run=[];
      };
      for (const p of samples(aisle.points,STALL_W)) {
        const fx=-p.dz*side,fz=p.dx*side,d=AISLE/2+DEPTH/2,x=p.x+fx*d,z=p.z+fz*d;
        let ok=free(x,z);
        for (const f of [-DEPTH/2+.3,0,DEPTH/2-.6]) for (const r of [-STALL_W/2+.2,STALL_W/2-.2]) ok&&=open(x+fx*f-fz*r,z+fz*f+fx*r) && free(x+fx*f-fz*r,z+fz*f+fx*r);
        ok&&=!through.some(e=>overlaps(e.box,[x-6,z-6,x+6,z+6]) && project(e.points,x,z).distance<e.half+2.2);
        ok&&=!aisles.some(e=>e!==aisle && overlaps(e.box,[x-6,z-6,x+6,z+6]) && project(e.points,x,z).distance<5);
        if (!ok) {flush();continue;}
        occupy(x,z,fx,fz);
        stalls.push({x,z,fx,fz});
        run.push(stalls.at(-1));
      }
      flush();
    }
  }
  // Lots with neither outline nor aisles: rows laid off the walls of the buildings
  // they serve, a fire lane first and then back-to-back rows.
  for (const building of tile.vectors.nearBuildings) {
    if (building.area<380 || building.minHeight>2) continue;
    const ring=building.outer,centre=[(building.box[0]+building.box[2])/2,(building.box[1]+building.box[3])/2];
    const walls=ring.map((a,i)=>({a,b:ring[(i+1)%ring.length]})).map(w=>({...w,l:Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])})).filter(w=>w.l>16).sort((p,q)=>q.l-p.l).slice(0,4);
    for (const {a,b,l} of walls) {
      const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
      let nx=-uz,nz=ux;
      if ((centre[0]-a[0])*nx+(centre[1]-a[1])*nz>0) {nx=-nx;nz=-nz;}
      for (let k=0;k<3;k++) for (const [extra,dir] of [[0,1],[DEPTH,-1]]) {
        const off=10.2+k*(DEPTH*2+AISLE)+extra+DEPTH/2,fx=nx*dir,fz=nz*dir;
        let run=[];
        const flush=()=>{
          if (run.length<4) stalls.length-=run.length;
          else if (run.length>=9) endIsland(run,null,islands,open);
          run=[];
        };
        const reach=Math.min(24,off*.6),count=Math.floor((l+reach*2)/STALL_W);
        for (let q=0;q<count;q++) {
          const s=(q+.5)*STALL_W-reach,x=a[0]+ux*s+nx*off,z=a[1]+uz*s+nz*off;
          let ok=free(x,z);
          for (const f of [-DEPTH/2-.6,0,DEPTH/2-.4]) for (const r of [-STALL_W/2+.2,STALL_W/2-.2]) {
            const px=x+fx*f-fz*r,pz=z+fz*f+fx*r;
            ok&&=open(px,pz) && free(px,pz);
          }
          ok&&=!through.some(e=>overlaps(e.box,[x-6,z-6,x+6,z+6]) && project(e.points,x,z).distance<e.half+2.6);
          ok&&=!aisles.some(e=>overlaps(e.box,[x-7,z-7,x+7,z+7]) && project(e.points,x,z).distance<6.2);
          if (!ok) {flush();continue;}
          occupy(x,z,fx,fz);
          stalls.push({x,z,fx,fz});
          run.push(stalls.at(-1));
        }
        flush();
      }
    }
  }
  // One lamp per 30 m cell of the world, at the stall head nearest its middle.
  const cells=new Map();
  for (const p of stalls) {
    const x=p.x+p.fx*DEPTH/2,z=p.z+p.fz*DEPTH/2,ci=Math.floor(x/30),cj=Math.floor(z/30),d=Math.hypot(x-(ci+.5)*30,z-(cj+.5)*30),key=`${ci},${cj}`;
    if (!cells.has(key) || d<cells.get(key).d) cells.set(key,{d,x,z,yaw:Math.atan2(p.fx,p.fz)});
  }
  lamps.push(...cells.values());
  // Islands replace the stalls under them.
  const kept=stalls.filter(p=>!islands.some(i=>Math.hypot(i.x-p.x,i.z-p.z)<STALL_W*.6));
  return {stalls:kept,islands,lamps};
}

function endIsland(run,lot,islands,fits) {
  for (const stall of [run[0],run.at(-1)]) {
    if (!fits(stall.x,stall.z) || islands.some(i=>Math.hypot(i.x-stall.x,i.z-stall.z)<2.2)) continue;
    const {x,z,fx,fz}=stall,ring=[];
    const hw=STALL_W/2-.35,hd=DEPTH/2-.25,r=Math.min(hw,1.05);
    for (const [cx,cz,a0] of [[hd-r,hw-r,0],[-hd+r,hw-r,90],[-hd+r,-hw+r,180],[hd-r,-hw+r,270]]) for (let k=0;k<=4;k++) {
      const a=(a0+k*22.5)*Math.PI/180,f=cx+Math.cos(a)*r,q=cz+Math.sin(a)*r;
      ring.push([x+fx*f-fz*q,z+fz*f+fx*q]);
    }
    islands.push({x,z,ring});
  }
}

export function paintStalls(paint,stalls,color) {
  const seen=new Set();
  for (const {x,z,fx,fz} of stalls) for (const side of [-1,1]) {
    const px=x-fz*side*STALL_W/2,pz=z+fx*side*STALL_W/2,key=`${Math.round(px*2)},${Math.round(pz*2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    paint.polygon([px,pz],fx,fz,[[-DEPTH/2,-.05],[DEPTH/2,-.05],[DEPTH/2,.05],[-DEPTH/2,.05]],color);
  }
}

const PAINTS=[[[.78,.78,.77],22],[[.02,.02,.022],20],[[.2,.205,.21],15],[[.42,.43,.44],14],[[.04,.09,.2],8],[[.25,.02,.02],7],[[.07,.09,.07],3],[[.3,.24,.16],3],[[.02,.12,.2],4]];
// Order is the fleet's: sedan, hatch, suv, pickup, van, truck.
const BODIES=[[0,30],[1,12],[2,36],[3,17],[4,5]];

/** A car on some driveways, clear of the garage door. */
export function drivewayStalls(frontage,onDrive) {
  const out=[];
  for (const site of frontage ?? []) {
    const g=site.garage;
    if (!g) continue;
    const random=rng(hashPoint(g.x,g.z,33));
    const lanes=g.width>4?[-1.35,1.35]:[0];
    for (const lane of lanes) {
      if (random()>.3) continue;
      const d=4.1+random()*1.2,x=g.x+g.dirX*d-g.dirZ*lane,z=g.z+g.dirZ*d+g.dirX*lane;
      if (onDrive(x+g.dirX*2.4,z+g.dirZ*2.4) && onDrive(x-g.dirX*2.2,z-g.dirZ*2.2)) out.push({x,z,fx:-g.dirX,fz:-g.dirZ,occupancy:1});
    }
  }
  return out;
}

/** Cars at the curb on residential and city streets. */
export function curbStalls(edges,bounds,blocked) {
  const out=[];
  for (const edge of edges) {
    if (edge.service || edge.bridge || edge.freeway || !edge.curbed || !/residential|unclassified|living_street/.test(edge.cls) || edge.lanes[0]>1 || edge.half<4.2) continue;
    if (!overlaps(edge.box,bounds,4)) continue;
    const busy=Math.min(.42,Math.max(0,(edge.density-2.2)*.05));
    if (busy<=.01) continue;
    const list=samples(edge.points,6.4);
    list.forEach((p,i)=>{
      const s=p.s;
      if (s<edge.trimA+9 || s>edge.length-edge.trimB-9) return;
      for (const side of [1,-1]) {
        const x=p.x-p.dz*side*(edge.half-1.15),z=p.z+p.dx*side*(edge.half-1.15);
        if (rng(hashPoint(x,z,44))()>busy || blocked(x-p.dz*side*2.6,z+p.dx*side*2.6,x,z)) continue;
        const way=edge.oneway?1:side;
        out.push({x,z,fx:p.dx*way,fz:p.dz*way,occupancy:1,curb:true});
      }
    });
  }
  return out;
}

/** Parked cars as instance rows: x,y,z,yaw,sx,sy,sz,variant,r,g,b,extra. */
export function parkCars(stalls,bounds,height,occupancy) {
  const data=[],colliders=[];
  for (const p of stalls) {
    if (p.x<bounds[0] || p.x>=bounds[2] || p.z<bounds[1] || p.z>=bounds[3]) continue;
    const random=rng(hashPoint(p.x,p.z,21));
    if (random()>(p.occupancy ?? occupancy)) continue;
    const nose=p.curb || random()<.72?1:-1,f=(random()-.5)*.5,r=(random()-.5)*(p.curb?.12:.24);
    const x=p.x+p.fx*f-p.fz*r,z=p.z+p.fz*f+p.fx*r,y=height(x,z);
    const slope=Math.atan2(height(x+p.fx*nose*1.35,z+p.fz*nose*1.35)-height(x-p.fx*nose*1.35,z-p.fz*nose*1.35),2.7);
    data.push(x,y,z,Math.atan2(p.fx*nose,p.fz*nose)+(random()-.5)*.03,1,1,1,weighted(random,BODIES),...weighted(random,PAINTS),-slope);
    colliders.push({type:'prism',kind:'car',y0:y-.2,y1:y+1.5,ring:[[-2.2,-.88],[2.2,-.88],[2.2,.88],[-2.2,.88]].map(([a,b])=>[x+p.fx*a-p.fz*b,z+p.fz*a+p.fx*b])});
  }
  return {instances:data.length?[{kind:'car.parked',count:data.length/12,data:new Float32Array(data)}]:[],colliders};
}
export {STALL_W,DEPTH};
