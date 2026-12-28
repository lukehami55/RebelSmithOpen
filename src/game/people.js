// Pedestrians: walk the sidewalks, turn corners, dodge cars, flee gunfire, get knocked down.
import * as THREE from 'three';
import {createCrowd,clipRow,CLIPS,STEPS,STRIDE} from './character/crowd.js';
import {accompany,appear,behave,company} from './character/manner.js';
import {BODIES} from './character/wardrobe.js';
import {landing} from './character/tumble.js';
import {BRISK,clearSide,clearStep,waitAtCurb} from './character/sidewalk.js';
import {createVisits,visitStep} from './character/visits.js';
import {discOverlap} from './physics/shapes.js';
import {rng} from '../core/rng.js';
import {clamp,damp,dampAngle,hypot2,hypot3,wrap} from './core/math.js';
import {settingOf,weekendNow} from './traffic/demand.js';
import {doorsOf,footfall} from './traffic/footfall.js';
import {env} from '../render/environment.js';

// People a metre of walk, by setting (rural, suburb, urban, downtown), at the busiest hour; and the hours, 0..23.
const ON_FOOT=[.00025,.0007,.008,.035],HOURS=[.2,.1,.05,.05,.05,.2,.6,1.4,1.6,1.3,1.4,1.9,2.4,2.0,1.6,1.7,2.0,2.1,1.7,1.3,1.0,.7,.5,.3];
const PEAK=Math.max(...HOURS);

const hit={depth:0,nx:0,nz:0,px:0,pz:0},pt={x:0,y:0,z:0,dx:0,dz:0,i:0};
// Seconds of a natural loop of the clips not driven by distance; clipRow's rows, written in place.
const LOOPS={idle:4.6,rest:6.4,talk:5,chat:6.2,sit:5,cower:1.4},ROW=[0,0,0];

export function createPeople({scene,world,assets,effects,events,camera,traffic,density=1,hour=()=>12}) {
  const crowd=createCrowd(scene,assets),people=[],R=rng(777),looks=rng(779),paths=new Map();
  const visits=createVisits({world,traffic,people,make,measure,R:rng(778)});
  // Fuel hoses, from the dispenser to the hand at the filler: two pieces of rubber tube each, one instanced mesh.
  const hoses=new THREE.InstancedMesh(new THREE.CylinderGeometry(.022,.022,1,6,1,true).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x080808,roughness:.8}),32);
  hoses.frustumCulled=false;hoses.castShadow=false;hoses.count=0;hoses.visible=false;scene?.add(hoses);
  const hm=new THREE.Matrix4(),hq=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),hv=new THREE.Vector3(),hs=new THREE.Vector3(),ha=new THREE.Vector3();
  // Per-frame work below makes nothing it does not keep (perf audit B11: garbage collection): helpers at this scope, not closures a frame.
  let hn=0;
  const piece=(a,b)=>{if (hn>=32) return;hv.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=hv.length() || 1e-3;hq.setFromUnitVectors(up,hv.multiplyScalar(1/l));hm.compose(ha.set(a[0],a[1],a[2]),hq,hs.set(1,l,1));hoses.setMatrixAt(hn++,hm);};
  function drawHoses() {
    hn=0;
    for (let i=0;i<people.length;i++) {
      const p=people[i];
      if (p.state!=='pump' || !p.hose) continue;
      const a=p.hose,b=p.hand,m=[(a[0]+b[0])/2,Math.min(a[1],b[1])-.35,(a[2]+b[2])/2];
      piece(a,m);piece(m,b);
    }
    hoses.count=hn;hoses.visible=hn>0;
    if (hn) hoses.instanceMatrix.needsUpdate=true;
  }
  let seeded=false,id=0,frame=0;
  let want=0,weights=[],weighted=[],total=0,visitors=0;
  const target=()=>Math.min(Math.round(60*density),Math.round(want*density+.35));
  /** Of every walk near: how many walk it at this hour; and the total wanted about the eye. */
  // Walks not worked out yet (a lane's, a mapped one's ground): in play a few a frame (work()), so a refresh never holds a frame up; each
  // joins the reckoning when its turn has come. Before play, all at once.
  const owed=[],owing=new Set(),AHEAD=240,WORK=.6,PLAN=1; // set-up reach ahead of the reckoning's, ms a frame for it and for the reckoning
  const owe=(key,job)=>{if (!owing.has(key)) {owing.add(key);owed.push([key,job]);}};
  function work(budget) {
    if (!owed.length) return;
    const began=performance.now();
    // A job not done in time (a long walk) keeps its place and goes on next frame.
    while (owed.length && performance.now()-began<budget) {const o=owed[0],key=o[0],job=o[1];if (job(began+budget)===false) break;owed.shift();owing.delete(key);}
    if (!owed.length) reckon(camera.position.x,camera.position.z,true,false);
  }
  const unready=w=>w.setting===undefined || w.road===undefined || w.road<=.25 && w.part===undefined;
  const walkJob=w=>until=>{
    const m=w.points[w.points.length>>1];
    w.setting??=(()=>{const n=traffic.index.nearest(m[0],m[2],70,l=>!l.isLink && !l.minor);return n?settingOf(n.lane):1;})();
    w.road??=roadShare(w);
    if (w.road<=.25 && w.part===undefined) {const part=offRoad(w,until);if (part===undefined) return false;w.part=part;}
    return true;
  };
  // Set-up asked for ahead of need: the lanes and mapped walks a little past the reckoning's reach (190 m, 200 m), where their ground has
  // come, queued for work() so each is ready before anyone could walk it; the reckoning itself is unchanged.
  function prefetch(cx,cz) {
    for (const lane of traffic.index.nearby(cx,cz,AHEAD)) {
      if (lane.isLink || paths.has(lane.id)) continue;
      const p=lane.points[lane.points.length>>1];
      if (world.ready?.(p[0],p[2]) ?? true) owe('l'+lane.id,()=>pathFor(lane));
    }
    for (const w of mapped() ?? []) {
      const m=w.points[w.points.length>>1],d=hypot2(m[0]-cx,m[2]-cz);
      if (d<=200 || d>AHEAD+10 || !unready(w) || !(world.ready?.(m[0],m[2]) ?? true)) continue;
      owe(w,walkJob(w));
    }
  }
  // The reckoning of who walks where. In play it goes on a piece a frame (carry()) and what it found stands only when it is whole: till
  // then the last one does. Before play, all at once.
  let plan=null,next=null;
  function reckon(cx,cz,later=seeded,queue=true) {
    if (later && plan) {next={queue:queue || next?.queue===true};return;} // the one begun is finished first, however fast the eye goes
    next=null;
    plan=reckoning(cx,cz,later,queue);
    if (!later) carry(Infinity);
  }
  function carry(budget) {
    const began=performance.now();
    while (plan && performance.now()-began<budget) if (plan.next().done) {plan=null;if (next) reckon(camera.position.x,camera.position.z,true,next.queue);}
  }
  function* reckoning(cx,cz,later,queue) {
    const h=hour(),k=HOURS[((Math.floor(h)%24)+24)%24]/PEAK*(1-.55*(env.uSnow?.value ?? 0))*(1-.3*(env.uWet?.value ?? 0)),list=[];
    for (const lane of near) {
      if (later && !paths.has(lane.id)) {if (queue) owe('l'+lane.id,()=>pathFor(lane));continue;}
      const p=pathFor(lane);if (p) list.push([p,settingOf(lane)]);
    }
    for (const w of mapped() ?? []) {
      const m=w.points[w.points.length>>1];
      if (hypot2(m[0]-cx,m[2]-cz)>200) continue;
      if (later && unready(w)) {if (queue) owe(w,walkJob(w));continue;}
      w.setting??=(()=>{const n=traffic.index.nearest(m[0],m[2],70,l=>!l.isLink && !l.minor);return n?settingOf(n.lane):1;})();
      // A mapped walk that lies along the carriageway (not across it at a crossing) is nobody's footway.
      w.road??=roadShare(w);
      if (!(w.road<=.25)) continue; // unknown until its ground has come
      if (w.part===undefined) w.part=offRoad(w);
      if (w.part) list.push([w.part,w.setting]);
    }
    // What the walk is beside (school, shops, work, homes, a bus stop, a park) and the hour decide how busy it is.
    const weekend=weekendNow(),doors=doorsNear(cx,cz);
    // Budget by neighbourhood. Bias placement toward the actual entrances
    // at this hour without adding people to the crowd.
    let demand=0;
    const found=[];
    for (const [p,s] of list) {
      const known=p.usesKey===doorKey,base=ON_FOOT[s]*k*p.length*footfall(usesOf(p,doors),h,weekend);
      demand+=base;
      found.push(p.frontage?base*Math.min(1.65,.78+.22*footfall(p.frontage,h,weekend)):base);
      if (!known) yield; // what a walk is beside is the long part, and kept
    }
    yield;
    weighted=list;weights=found;
    total=weights.reduce((a,b)=>a+b,0);
    // Only part of a path lies within reach: about half.
    visitors=visits.survey(cx,cz,h,weekend,env,weighted);
    // Reserve space inside the same crowd cap. A furnished, car-free park
    // can support its own visitors without miles of adjoining traffic lanes.
    want=Math.max(demand*.55,visitors+demand*.28);
  }

  /** Share of a walk's length that lies on the road surface. */
  /** The longest piece of a mapped walk that leaves the road only to cross it (no road at its ends, no road run longer than a street is wide). */
  // until: in play the samples stop at that time and go on at the next call (undefined meanwhile); the walk keeps where they were.
  function offRoad(w,until=Infinity) {
    const n=Math.max(2,Math.ceil(w.length/1.5)),o=w.offRoad ??={i:0,on:[],at:[]},{on,at}=o;
    for (;o.i<=n;o.i++) {
      if ((o.i&7)===7 && performance.now()>until) return undefined;
      along(w,w.length*o.i/n,pt);at.push([pt.x,pt.y,pt.z]);on.push(world.groundAt(pt.x,pt.z,pt.y+1)?.surface==='road');
    }
    w.offRoad=null;
    let best=null,from=-1;
    const close=end=>{if (from>=0 && (!best || end-from>best[1]-best[0])) best=[from,end];from=-1;};
    for (let i=0;i<=n;) {
      if (!on[i]) {if (from<0) from=i;i++;continue;}
      let j=i;while (j<=n && on[j]) j++;
      // A crossing: road between walk on both sides, no longer than 22 m.
      // Over the lanes there, that is, and not along one.
      if (from>=0 && j<=n && (j-i)*w.length/n<=22) {
        const m=at[(i+j-1)>>1],lane=traffic.index.nearest(m[0],m[2],6,l=>!l.isLink),dx=at[j][0]-at[i-1][0],dz=at[j][2]-at[i-1][2];
        if (!lane || Math.abs(dx*lane.dx+dz*lane.dz)<.75*hypot2(dx,dz)) {i=j;continue;}
      }
      close(i-1);i=j;
    }
    close(n);
    if (!best || (best[1]-best[0])*w.length/n<8) return null;
    return best[0]===0 && best[1]===n?w:measure(at.slice(best[0],best[1]+1));
  }
  function roadShare(w) {
    let on=0,n=0;
    for (let s=1;s<w.length;s+=4) {
      along(w,s,pt);
      const g=world.groundAt(pt.x,pt.z,pt.y+1);
      if (!g) continue;
      n++;
      if (g.surface!=='road') continue;
      // A short mapped crossing can be mostly asphalt. Keep it if it cuts
      // across the lane. offRoad still checks both banks and the span.
      const lane=traffic.index.nearest(pt.x,pt.z,6,l=>!l.freeway);
      if (!lane || Math.abs(pt.dx*lane.dx+pt.dz*lane.dz)>.56) on++;
    }
    return n?on/n:undefined; // no ground yet: asked again
  }
  /** The walk beside a lane: {points,cum,length,lane} or null. */
  function pathFor(lane) {
    if (paths.has(lane.id)) return paths.get(lane.id);
    let out=null;
    if (!lane.isLink && !lane.right && lane.speed<19 && lane.length>18 && !lane.minor) {
      const n=Math.max(2,Math.ceil(lane.length/9)),mid=[.2,.5,.8].map(k=>traffic.index.at(lane,lane.length*k,{}));
      let best=null,score=0;
      for (let o=lane.width/2+.9;o<lane.width/2+7;o+=.45) {
        let k=0;
        for (const p of mid) {const g=world.groundAt(p.x-p.dz*o,p.z+p.dx*o,p.y+1);if (g && (g.surface==='sidewalk' || g.surface==='path')) k++;}
        if (k>score) {score=k;best=o;}
      }
      if (score>=2) {
        // Centre on the walk.
        let wide=best;
        for (let o=best;o<best+3;o+=.3) {const p=mid[1],g=world.groundAt(p.x-p.dz*o,p.z+p.dx*o,p.y+1);if (g && (g.surface==='sidewalk' || g.surface==='path')) wide=o; else break;}
        const offset=(best+wide)/2,points=[];
        for (let i=0;i<=n;i++) {traffic.index.at(lane,lane.length*i/n,pt);points.push([pt.x-pt.dz*offset,pt.y,pt.z+pt.dx*offset]);}
        // Only the longest stretch off the carriageway: at a corner or a side street the line beside a lane runs onto the road.
        let from=0,run=[0,-1];
        for (let i=0;i<=points.length;i++) {
          const g=i<points.length?world.groundAt(points[i][0],points[i][2],points[i][1]+1):null,on=i===points.length || g?.surface==='road';
          if (on) {if (i-1-from>run[1]-run[0]) run=[from,i-1];from=i+1;}
        }
        const keep=points.slice(run[0],run[1]+1);
        if (keep.length>1) {const m=measure(keep,lane);if (m.length>12) {out=m;out.half=Math.max(.3,(wide-best)/2+.2);}}
      }
    }
    paths.set(lane.id,out);
    return out;
  }
  function measure(points,lane=null) {
    const cum=[0];
    for (let i=1;i<points.length;i++) cum.push(cum[i-1]+hypot2(points[i][0]-points[i-1][0],points[i][2]-points[i-1][2]));
    return {points,cum,length:cum.at(-1),lane};
  }
  function along(path,s,out) {
    const {cum,points}=path;
    let i=1;
    while (i<cum.length-1 && cum[i]<s) i++;
    const a=points[i-1],b=points[i],d=cum[i]-cum[i-1] || 1,t=clamp((s-cum[i-1])/d,0,1);
    out.x=a[0]+(b[0]-a[0])*t;out.y=a[1]+(b[1]-a[1])*t;out.z=a[2]+(b[2]-a[2])*t;out.dx=(b[0]-a[0])/d;out.dz=(b[2]-a[2])/d;
    return out;
  }
  /** Doors of the buildings about the eye, with what they are for. */
  let doorCache=[],doorKey=0,doorTiles=[],doorCell='';
  function doorsNear(cx,cz) {
    const tiles=[...(world.source?.tiles?.values?.() ?? [])],key=tiles.length+':'+Math.round(cx/100)+','+Math.round(cz/100);
    if (key===doorCell && tiles.every((t,i)=>doorTiles[i]===t && t.footFrom===t.meta?.buildings)) return doorCache;
    doorCell=key;doorTiles=tiles;doorKey++;doorCache=[];
    for (const t of tiles) for (const d of (t.footFrom===t.meta?.buildings && t.footDoors || (t.footFrom=t.meta?.buildings,t.footDoors=doorsOf(t)))) if (Math.abs(d.x-cx)<300 && Math.abs(d.z-cz)<300) doorCache.push(d);
    return doorCache;
  }
  /** Counts of what lies within 70 m of a walk's middle; kept on the walk. */
  function usesOf(path,doors) {
    if (path.usesKey===doorKey) return path.uses;
    const {x,z}=along(path,path.length*.5,pt),c={};
    let nearby=false,local=null;
    for (const d of doors) {
      const dx=Math.abs(d.x-x),dz=Math.abs(d.z-z);
      if (dx>=70 || dz>=70) continue;
      c[d.use]=(c[d.use] ?? 0)+1;
      if (dx<45 && dz<45) nearby=true;
      if (dx*dx+dz*dz<18*18) {
        local??={};local[d.use]=(local[d.use] ?? 0)+1;
      }
    }
    for (const col of world.colliders?.(x,z,45) ?? []) {
      if (col.gone || col.kind!=='shelter' && col.kind!=='sign.bus' || Math.abs(col.y0-pt.y)>2) continue;
      const d2=(col.x-x)**2+(col.z-z)**2;
      if (d2<=45**2) c.stop=1;
      if (d2<18**2) {(local??={}).stop=1;break;}
    }
    path.frontage=local;
    // A walk away from every street, with no door near, is a path in a park.
    if (!path.lane && !nearby && !traffic.index.nearest(x,z,22,l=>!l.isLink)) c.park=1;
    path.uses=c;path.usesKey=doorKey;
    return c;
  }
  let walkList=null,walkSource=null;
  const mapped=()=>{
    const w=world.network?.walks;
    if (!w?.length) return null;
    if (w!==walkSource || walkList.length!==w.length) {walkSource=w;walkList=w.filter(q=>q.points?.length>1).map(q=>measure(q.points));}
    return walkList;
  };
  let near=[],nearAt=-1;
  function randomPath() {
    if (!total) return null;
    let r=R()*total;
    for (let i=0;i<weights.length;i++) if ((r-=weights[i])<=0) return weighted[i][0];
    return weighted.at(-1)?.[0] ?? null;
  }
  const today=setting=>({temp:env.season.tempC,wet:env.uWet?.value ?? 0,snow:env.uSnow?.value ?? 0,hour:hour(),weekend:weekendNow(),setting});
  // as: what is known of them already (a child, somebody's company, what the place is: character/manner.js).
  function make(path,s,as={}) {
    const U=undefined;
    const setting=path.lane?settingOf(path.lane):path.setting ?? 1,jog=!path.brief && !as.use && !as.child && !as.with && R()<(setting<2?.16:.04);
    const p={id:++id,type:null,path,s,dir:R()<.5?1:-1,pace:1.3,speed:0,state:'walk',t:R()*10,phase:R(),side:(R()-.5)*.8,
      x:0,y:0,z:0,yaw:0,vx:0,vz:0,scale:1,anim:[0,0,0,0],clip:'walk',prev:'walk',prevPhase:0,fade:1,timer:0,r:.32,down:false,fallT:0,joint:null,hp:2,fear:0,pause:0,gender:0,
      // Named from the start, so that all people have one shape and every loop over them (here, traffic, zombies) stays quick.
      dress:U,wide:U,gait:U,stance:U,word:U,busy:U,carry:U,phone:U,fold:U,pack:U,reading:U,gaze:U,arms:U,hold:U,arm0:U,arm1:U,transition:U,vanish:U,
      brute:U,lead:U,with:U,friend:U,beside:U,roomAt:U,abreast:U,gapX:U,gapZ:U,off:U,toward:U,watch:U,waiting:U,intent:U,crossing:U,curb:U,curbAt:U,
      onRoad:U,gy:U,visit:U,nextVisit:U,seated:U,talking:U,clipPhase:U,gaitSpeed:U,delay:U,scan:U,turn:U,bend:U,fromX:U,fromZ:U,dodgeYaw:U,startle:U,
      faced:U,turned:U,hurt:U,rising:U,riseT:U,fallYaw:U,fallClip:U,bumped:U,tx:U,tz:U,boardLift:U,clearIn:U,blockTime:U,wallX:U,verge:U,driver:U,away:U,wallZ:U,wallUntil:U,walls:U,face:U,pump:U,hose:U,hand:U,
      // What others hang on them: traffic (stops for whoever walks), and the body everything else bumps into.
      walks:true,body:U};
    along(path,s,pt);
    p.x=pt.x-pt.dz*p.side;p.z=pt.z+pt.dx*p.side;p.y=world.groundAt(p.x,p.z,pt.y+1)?.y ?? pt.y;
    p.yaw=Math.atan2(pt.dx*p.dir,pt.dz*p.dir);
    appear(p,people,crowd.strides,looks,today(setting),{...as,jog});
    p.clip=p.prev=p.gait;p.speed=p.pace;
    people.push(p);
    return p;
  }
  function trySpawn(cx,cz,free) {
    const path=randomPath();
    if (!path) return;
    const s=R()*path.length;
    along(path,s,pt);
    const d=hypot2(pt.x-cx,pt.z-cz);
    if (d<(free?9:26) || d>(free?170:205) || !(world.ready?.(pt.x,pt.z) ?? true)) return;
    // The cheap refusals first, the sight line last (each test is pure: the same people appear, with fewer sight lines cast).
    for (let i=0;i<people.length;i++) if (hypot2(people[i].x-pt.x,people[i].z-pt.z)<2.5) return;
    const cars=traffic.cars;
    for (let i=0;i<cars.length;i++) if (Math.abs(cars[i].x-pt.x)<4 && Math.abs(cars[i].z-pt.z)<4) return;
    // Nobody appears in a wall, a trunk, a car, the lake or the road.
    if (world.waterAt?.(pt.x,pt.z)?.depth>.2) return;
    const ground=world.groundAt(pt.x,pt.z,pt.y+1);
    if (ground?.surface==='road') return;
    const y=ground?.y ?? pt.y,cs=world.colliders(pt.x,pt.z,1.2);
    if (cs) for (let i=0;i<cs.length;i++) {const c=cs[i];if (!c.gone && c.y1>y+.3 && c.y0<y+1.7 && discOverlap(c,pt.x,pt.z,.75,hit)) return;}
    if (!free && traffic.visible(pt.x,pt.y,pt.z)) return;
    const p=make(path,s);
    // Couples, friends, a parent and child: they set out together and keep together.
    let n=0;
    for (const as of company(p,looks,today(path.lane?settingOf(path.lane):path.setting ?? 1))) {
      if (people.length>=target()) break;
      const o=make(path,s,as),beside=n%2?-1:1;n++;
      Object.assign(o,{lead:p,with:p,dir:p.dir,yaw:p.yaw,beside:n>2?beside*2:beside,x:p.x+Math.cos(p.yaw)*beside*.6,z:p.z-Math.sin(p.yaw)*beside*.6});
      if (as.child) p.pace=Math.min(p.pace,1.12);
      p.pace=Math.min(p.pace,o.pace*1.12);o.speed=p.speed=p.pace;
      p.friend ??= o;
    }
  }
  /** A driver leaves a car at (x,z), makes for the verge and stands there looking at (fromX,fromZ). */
  function eject(x,y,z,yaw,fromX,fromZ) {
    const g=world.groundAt(x,z,y+1),p=make({points:[[x,y,z],[x+Math.sin(yaw)*4,y,z+Math.cos(yaw)*4]],cum:[0,4],length:4,lane:null,brief:true},0);
    Object.assign(p,{x,z,y:g?g.y:y,yaw,speed:.4,hp:2});
    flee(p,fromX,fromZ,14);
    p.state='flee';p.delay=.45;p.onRoad=g?.surface==='road';p.driver=true;p.startle=1;
    return p;
  }
  function nextPath(p) {
    const lane=p.path.lane,end=p.dir>0?p.path.points.at(-1):p.path.points[0];
    const options=[];
    if (lane) {
      const around=p.dir>0?lane.nextLanes.filter(l=>l.turn==='r').flatMap(l=>l.nextLanes):lane.prevLanes.filter(l=>l.turn==='r').flatMap(l=>l.prevLanes);
      for (const l of around) {const q=pathFor(l);if (q) options.push(q);}
    } else for (const q of mapped() ?? []) if (q.part && q.part!==p.path) options.push(q.part);
    for (const q of options) {
      const a=q.points[0],b=q.points.at(-1),da=hypot2(a[0]-end[0],a[2]-end[2]),db=hypot2(b[0]-end[0],b[2]-end[2]),near=Math.min(da,db);
      if (near>(lane?16:4)) continue;
      const start=da<=db?a:b;
      if (Math.abs(start[1]-end[1])>1.2) continue;
      p.joint=near>.6?{x:start[0],z:start[2],from:p.path,s:p.s,dir:p.dir}:null;
      p.path=q;p.dir=da<=db?1:-1;p.s=da<=db?0:q.length;
      return;
    }
    p.dir=-p.dir;
  }
  function setClip(p,clip) {
    if (p.clip===clip) return;
    p.prev=p.clip;p.prevPhase=p.clipPhase ?? 0;p.clip=clip;p.fade=0;
  }
  function knock(p,vx,vz,power) {
    if (world.kidsMode || p.state==='down') return;
    p.state='down';p.down=true;p.fallT=0;p.timer=0;p.vx=vx*.7;p.vz=vz*.7;p.hp-=power;p.fear=10;p.rising=null;p.lead=null;
    // The fall goes the way of the push, whichever way they were facing; the body swings the rest of the way into it.
    const push=Math.atan2(vx,vz),off=wrap(push-p.yaw),[clip,way]=Math.abs(off)<.8?['fallF',0]:Math.abs(off)>2.35?['fallB',Math.PI]:off>0?['fallL',Math.PI/2]:['fallR',-Math.PI/2];
    p.fallYaw=push-way;p.fallClip=clip;
    setClip(p,clip);
    events.emit('person',{x:p.x,y:p.y,z:p.z,power});
  }
  function flee(p,x,z,t=9) {
    if (p.state==='down') return;
    p.fear=Math.max(p.fear,t);p.fromX=x;p.fromZ=z;
    // A start first: shoulders up, head down. Then they run. Who is on the run already runs on: blow after blow would bring everybody to their knees.
    if (p.state!=='cower' && p.state!=='flee') {p.startle=0;p.state=R()<.14 && !p.onRoad?'cower':'flee';}
    p.verge=undefined;p.delay=.16+R()*.4;
  }
  /** The last blast, for as long as people keep away from it and look: {x,y,z,left}. A person who looks has it as p.watch (state 'watch'). */
  let site=null;
  /** Nobody runs into the lake or off a wall, whatever is behind them: is there footing at a distance ahead? */
  function refused(p,ahead,yaw=p.yaw) {
    const x=p.x+Math.sin(yaw)*ahead,z=p.z+Math.cos(yaw)*ahead,w=world.waterAt?.(x,z);
    if (w && w.depth>.45 && Math.abs(w.y-p.y)<3) return true;
    const g=world.groundAt(x,z,p.y+.8);
    // Who is off the carriageway stays off it, however frightened.
    if (g?.surface==='road' && !p.onRoad) return true;
    return Boolean(g && !g.provisional && g.y<p.y-1.3);
  }
  /** The heading of the nearest ground off the carriageway, rather away from (x,z) than toward it; null: none within 24 m. */
  function verge(p,x,z) {
    const ax=p.x-x,az=p.z-z,n=hypot2(ax,az) || 1;
    let best=null,cost=Infinity;
    for (let k=0;k<16;k++) {
      const yaw=k*Math.PI/8,s=Math.sin(yaw),c=Math.cos(yaw),lean=-3*(s*ax+c*az)/n;
      for (let d=.8;d<24 && d+lean<cost;d+=.8) {
        const g=world.groundAt(p.x+s*d,p.z+c*d,p.y+.8);
        if (!g || Math.abs(g.y-p.y)>2) break;
        if (g.surface==='road') continue;
        cost=d+lean;best=yaw;break;
      }
    }
    return best;
  }
  /** Can they walk straight there without a carriageway between? */
  function dry(p,x,z) {
    const dx=x-p.x,dz=z-p.z,n=Math.ceil(hypot2(dx,dz)/1.2);
    let off=!p.onRoad;
    for (let i=1;i<=n;i++) {
      const road=world.groundAt(p.x+dx*i/n,p.z+dz*i/n,p.y+1)?.surface==='road';
      if (road && off) return false;
      off ||=!road;
    }
    return true;
  }
  /** The nearest heading with footing, the way one was already turning first. */
  function aside(p) {
    for (let k=1;k<=6;k++) for (const s of p.id%2?[1,-1]:[-1,1]) if (!refused(p,1.8,p.yaw+s*k*.5)) return p.yaw+s*k*.5;
    return p.yaw+Math.PI;
  }
  function moveFree(p,dt,speed,wantYaw) {
    p.yaw=dampAngle(p.yaw,p.turn ?? wantYaw,p.turn==null?7:12,dt);
    p.speed=damp(p.speed,speed,6,dt);
    if ((p.scan=(p.scan ?? 0)-dt)<0) {p.scan=.16;p.turn=refused(p,1.6)?aside(p):null;}
    if (p.turn==null || !refused(p,.55)) {p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;}
    const cs=world.colliders(p.x,p.z,1);
    if (cs) for (let i=0;i<cs.length;i++) {
      const c=cs[i];
      if (c.gone || c.y1<p.y+.4 || c.y0>p.y+1.7 || !discOverlap(c,p.x,p.z,.3,hit)) continue;
      p.x+=hit.nx*hit.depth;p.z+=hit.nz*hit.depth;
      // Slide along the wall.
      const t=Math.atan2(-hit.nz,hit.nx);
      p.yaw=dampAngle(p.yaw,Math.abs(wrap(t-p.yaw))<Math.PI/2?t:t+Math.PI,6,dt);
      p.bend=(p.bend ?? 0)+dt;
    }
  }

  function update(dt,{vehicles,walker,playerDriving,hazards=[],aim=null}) {
    frame++;
    if (site && (site.left-=dt)<=0) site=null;
    const cx=camera.position.x,cz=camera.position.z;
    if (frame-nearAt>40 || nearAt<0 || !seeded) {nearAt=frame;near=[...traffic.index.nearby(cx,cz,190)].filter(l=>!l.isLink);reckon(cx,cz);if (seeded) prefetch(cx,cz);}
    else {carry(PLAN);work(WORK);}
    if (visitors && people.length<target()) visits.populate(Math.round(visitors*density+.35),target()-people.length,!seeded);
    if (!seeded && (traffic.index.list.length || visitors || total)) {seeded=true;for (let k=0;k<700 && total && people.length<target();k++) trySpawn(cx,cz,true);}
    for (let k=0;k<2 && people.length<target();k++) trySpawn(cx,cz,false);
    for (let i=people.length-1;i>=0;i--) {
      const p=people[i],d=hypot2(p.x-cx,p.z-cz);
      p.t+=dt;p.fade=Math.min(1,p.fade+dt/(p.prev==='sit'?.48:p.state==='down'?.12:.28));
      const spare=people.length>target()+2 && (p.state==='walk' || p.state==='visit');
      // A driver at a pump stays with the car (fuel.js lets both go together, out of sight).
      const held=p.state==='pump' || p.state==='board' || p.state==='bus';
      if (d>400 || !held && (d>225 && frame%12===i%12 && !traffic.visible(p.x,p.y,p.z) || frame%12===i%12 && (d>(p.state==='down'?60:130) || spare && d>35) && !traffic.visible(p.x,p.y,p.z)) || !(world.ready?.(p.x,p.z) ?? true)
        || frame%12===i%12 && p.with && BODIES[p.type].child && d>12 && !people.includes(p.with) && !traffic.visible(p.x,p.y,p.z)) {people.splice(i,1);continue;}
      threats(p,vehicles,dt);
      if (frame%10===i%10 && p.state!=='down') {
        for (let j=0;j<hazards.length;j++) {const h=hazards[j];if (hypot2(h.x-p.x,h.z-p.z)<h.r+5 && Math.abs(h.y-p.y)<8) {flee(p,h.x,h.z,4);break;}}
        if (site && p.state==='walk' && hypot2(site.x-p.x,site.z-p.z)<20) flee(p,site.x,site.z,6);
        // A rifle pointed this way.
        if (aim && p.state!=='flee' && p.state!=='cower') {const dx=p.x-aim.x,dz=p.z-aim.z,dd=hypot2(dx,dz);if (dd<22 && (dx*aim.dx+dz*aim.dz)/(dd || 1)>.965) flee(p,aim.x,aim.z,6);}
      }
      const x0=p.x,z0=p.z;
      if (p.state!=='visit') {p.seated=false;p.visit=null;p.talking=false;}
      if (p.state!=='walk') {p.crossing=p.intent=p.waiting=null;p.curb=false;}
      if (p.state==='walk' && visitors && !p.with && !p.friend && i===frame%people.length) visits.detour(p);
      if (p.state==='walk') {
        const s=p.s,path=p.path,dir=p.dir;
        walk(p,dt,walker,vehicles);
        if (clearStep(p,world,x0,z0,dt) && path===p.path && dir===p.dir) p.s=s;
      }
      else if (p.state==='visit') visitStep(p,dt,walker,people);
      else if (p.state==='bus' || p.state==='parkWalk') {
        const dx=p.tx-p.x,dz=p.tz-p.z,d=hypot2(dx,dz);
        if (d<.15) {people.splice(i,1);continue;}
        p.yaw=dampAngle(p.yaw,Math.atan2(dx,dz),10,dt);
        p.delay-=dt;
        p.speed=damp(p.speed,p.delay>0?0:p.pace,8,dt);
        const step=Math.min(d,p.speed*dt);
        p.x+=dx/d*step;p.z+=dz/d*step;
        p.boardLift=p.state==='bus'?.28*clamp(1-d/.7,0,1):0;
      }
      else if (p.state==='flee') {
        p.fear-=dt;
        if (p.delay>0) p.delay-=dt;
        else {
          // Off the carriageway first, by the shortest way.
          if (p.onRoad && p.verge===undefined) p.verge=verge(p,p.fromX,p.fromZ);
          else if (!p.onRoad) p.verge=undefined;
          moveFree(p,dt,p.hurt?p.pace*.75:p.driver?2.4:4.55+(p.id%5)*.16,p.onRoad && p.verge!=null?p.verge:Math.atan2(p.x-p.fromX,p.z-p.fromZ)+Math.sin(p.t*.7+p.id)*.3);
          // A driver goes no further than that, and looks back at the car.
          if (p.driver && !p.onRoad && (p.away=(p.away ?? 0)+dt)>.7) {p.driver=false;p.away=0;p.state='watch';p.watch={x:p.fromX,z:p.fromZ};p.timer=25+R()*30;p.fear=0;}
        }
        const seen=site && (p.fromX-site.x)**2+(p.fromZ-site.z)**2<36?hypot2(p.x-site.x,p.z-site.z):0;
        if (seen>28+p.id%7*3 && p.fear<8.5 && site.left>8) gaze(p,Math.min(site.left,7+p.id%9*1.6));
        else if (p.fear<=0) {p.hurt=false;settle(p);}
      } else if (p.state==='watch') {
        p.speed=damp(p.speed,0,6,dt);p.yaw=dampAngle(p.yaw,Math.atan2(p.watch.x-p.x,p.watch.z-p.z),4,dt);
        if ((p.timer-=dt)<=0) settle(p);
      } else if (p.state==='pump') {p.speed=damp(p.speed,0,9,dt);p.yaw=dampAngle(p.yaw,p.face,6,dt);}
      else if (p.state==='board') {
        const dx=p.tx-p.x,dz=p.tz-p.z,l=hypot2(dx,dz);
        if (l<.35) {people.splice(i,1);continue;} // in, and the door shut
        p.speed=damp(p.speed,1.25,5,dt);p.yaw=dampAngle(p.yaw,Math.atan2(dx,dz),8,dt);
        p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;
      } else if (p.state==='cower') {p.speed=damp(p.speed,0,9,dt);p.fear-=dt;if (p.fear<=0) settle(p);}
      else if (p.state==='dodge') {
        p.timer-=dt;moveFree(p,dt,4.8,p.dodgeYaw);
        if (p.timer<=0) {
          if (world.kidsMode) settle(p);
          else flee(p,p.fromX,p.fromZ,3);
        }
      }
      else if (p.state==='return') {
        along(p.path,p.s,pt);
        const dx=pt.x-p.x,dz=pt.z-p.z;
        moveFree(p,dt,p.pace,Math.atan2(dx,dz));
        p.timer-=dt;
        if (hypot2(dx,dz)<1) p.state='walk';
        else if (p.timer<0) {p.s=clamp(p.s+3,0,p.path.length);p.timer=8;}
      } else if (p.state==='down') {
        if (p.rising) p.riseT=Math.min(1,p.riseT+dt/CLIPS[p.rising][1]);
        else {p.fallT=Math.min(1,p.fallT+dt/CLIPS[p.fallClip][1]);p.yaw=dampAngle(p.yaw,p.fallYaw,9,dt);}
        const k=Math.exp(-3.4*dt);
        p.vx*=k;p.vz*=k;p.x+=p.vx*dt;p.z+=p.vz*dt;
        const cs=world.colliders(p.x,p.z,1);
        if (cs) for (let j=0;j<cs.length;j++) {const c=cs[j];if (!c.gone && c.y1>p.y+.3 && c.y0<p.y+1 && discOverlap(c,p.x,p.z,.35,hit)) {p.x+=hit.nx*hit.depth;p.z+=hit.nz*hit.depth;p.vx*=.3;p.vz*=.3;}}
        p.timer+=dt;
        if (p.hp>0 && p.timer>3.1+p.id%4*.5 && !p.rising) {p.rising='rise'+p.fallClip[4];p.riseT=0;setClip(p,p.rising);}
        if (p.rising && p.riseT>=1) {
          // On their feet where the clip has put them, which is where the body now stands.
          const to=landing(p.rising),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
          p.x+=(to.x*c+to.z*s)*p.scale;p.z+=(to.z*c-to.x*s)*p.scale;p.yaw=wrap(p.yaw+to.yaw);
          p.rising=null;p.down=false;p.fallT=0;p.clip='idle';p.clipPhase=0;p.t=0;p.fade=1;
          p.hurt=p.id%3>0;p.state='walk';flee(p,p.x-Math.sin(p.yaw),p.z-Math.cos(p.yaw),p.hurt?14:8);p.state='flee';p.delay=.3;p.startle=1;
          animate(p,dt,0);continue;
        }
      }
      if (d<70 || frame%4===i%4) {
        const g=world.groundAt(p.x,p.z,p.y+.8);
        if (g) {p.gy=g.y;p.onRoad=g.surface==='road';}
      }
      p.y=damp(p.y,p.seated?p.visit.site.y:p.gy ?? p.y,12,dt);
      const travel=hypot2(p.x-x0,p.z-z0);
      if (p.state!=='down' && dt>0) {p.vx=(p.x-x0)/dt;p.vz=(p.z-z0)/dt;}
      animate(p,dt,travel);
      if (d<46) behave(p,dt,{walker,face:p.state==='walk' && !p.lead?p.toward:null,friend:p.talking || p.lead || p.friend?companion(p):null});
    }
    crowd.draw(people,camera);drawHoses();
    void playerDriving;
  }
  /** Far enough from what went up, they stop, turn and look at it for a while. */
  function gaze(p,left) {p.state='watch';p.watch=site;p.timer=left;p.fear=0;}
  function settle(p) {
    if (p.path.brief) { // no walk of their own: join the nearest one
      let best=null,d=90;
      for (const w of mapped() ?? []) {const q=w.part;if (!q) continue;const m=q.points[q.points.length>>1],e=hypot2(m[0]-p.x,m[2]-p.z);if (e<d) {d=e;best=q;}}
      if (best) p.path=best;
    }
    if (!p.path.brief) nearestOnPath(p);
    // Their walk is over a road from here: the nearest one on this side; with none, they stay where they are.
    if (p.path.brief || !dry(p,along(p.path,p.s,pt).x,pt.z)) {
      const was=p.path;
      let best=null,d=70,s=0;
      for (const [q] of weighted) {
        if (q===was) continue;
        p.path=q;const e=nearestOnPath(p);
        if (e<d && dry(p,along(q,p.s,pt).x,pt.z)) {d=e;best=q;s=p.s;}
      }
      p.path=best ?? was;p.s=best?s:0;
      if (!best) {if (p.state!=='watch') p.watch={x:p.x+Math.sin(p.yaw)*9,z:p.z+Math.cos(p.yaw)*9};p.state='watch';p.timer=12+R()*12;p.fear=0;return;}
    }
    p.state='return';p.timer=9;p.fear=0;}
  function nearestOnPath(p) {
    let best=Infinity;
    for (let k=0;k<=16;k++) {const s=p.path.length*k/16;along(p.path,s,pt);const d=hypot2(pt.x-p.x,pt.z-p.z);if (d<best) {best=d;p.s=s;}}
    return best;
  }
  function threats(p,vehicles,dt) {
    if (p.state==='down') return;
    for (let i=0;i<vehicles.length;i++) {
      const v=vehicles[i],dx=p.x-v.x,dz=p.z-v.z,d2=dx*dx+dz*dz;
      if (d2>20*20 || Math.abs(v.y-p.y)>2) continue;
      if (p.state==='bus' && v.type==='bus' && hypot2(v.vx,v.vz)<.3) continue;
      const sp=hypot2(v.vx,v.vz),c=Math.cos(v.yaw),s=Math.sin(v.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;
      if (Math.abs(lx)<v.width/2+.28 && Math.abs(lz)<v.length/2+.25 && Math.abs(v.y-p.y)<1.5) {
        if (!world.kidsMode && sp>2.6) {
          knock(p,v.vx*.75+(lx>0?c:-c)*1.2,v.vz*.75,sp>13?3:1);
          if (v.isPlayer) events.emit('bump',{x:p.x,y:p.y,z:p.z,speed:sp});
        } else { // nudged aside
          const out=v.width/2+.3-Math.abs(lx),g=lx>0?1:-1;
          p.x+=c*g*out;p.z+=-s*g*out;
        }
        return;
      }
      // Coming this way fast?
      if (sp>5 && p.state!=='dodge' && (!world.kidsMode || p.state==='walk') && !(p.state==='walk' && p.curb && !p.onRoad)) {
        const t=((p.x-v.x)*v.vx+(p.z-v.z)*v.vz)/(sp*sp);
        if (t>.05 && t<1.5) {
          const mx=p.x-v.x-v.vx*t,mz=p.z-v.z-v.vz*t;
          const reach=p.state==='walk' && !p.onRoad?v.width/2+.45:2.1;
          if (mx*mx+mz*mz<reach*reach) {
            p.state='dodge';p.timer=.9;p.fromX=v.x;p.fromZ=v.z;p.fear=3;
            p.dodgeYaw=mx*mx+mz*mz<.01?Math.atan2(-v.vz,v.vx):Math.atan2(mx,mz);
          }
        }
      }
    }
    void dt;
  }
  // walk()'s give-way: where to step and how slow, summed over whoever is just ahead.
  let giveSide=0,giveWant=0;
  function giveWay(p,o) {
    const dx=o.x-p.x,dz=o.z-p.z,f=Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz,r=-Math.cos(p.yaw)*dx+Math.sin(p.yaw)*dz;
    if (f>-.2 && f<2.4 && Math.abs(r)<.75 && Math.abs(o.y-p.y)<1.8) {giveSide+=(r>0?-1:1)*.75*p.dir;if (f<.7 && Math.abs(r)<.45) giveWant=Math.min(giveWant,.35);}
  }
  // Stop a stride behind a closed crossing rather than sidestepping the
  // waiting line into the landing. Leave the other half of the walk free.
  function behind(p,o,dx,dz) {
    const q=o.waiting;
    if (!q || q.permitted || q.dx*dx+q.dz*dz<.9 || Math.abs(p.y-o.y)>1) return false;
    const x=o.x-p.x,z=o.z-p.z,f=x*dx+z*dz;
    if (f<=0 || f>1.16 || Math.abs(z*dx-x*dz)>.66) return false;
    p.waiting=q;
    return true;
  }
  function walk(p,dt,walker,vehicles) {
    // Parted by a scare or a crowd, they come together again.
    if (!p.lead && p.with && p.with.state==='walk' && hypot2(p.with.x-p.x,p.with.z-p.z)<6 && people.includes(p.with)) {p.lead=p.with;p.gapX=p.gapZ=undefined;}
    if (p.lead) {
      if (accompany(p,dt,world,people)) return;
      // On alone, from where they stand and not from the middle of the walk.
      nearestOnPath(p);along(p.path,p.s,pt);
      p.off=clamp((p.z-pt.z)*pt.dx-(p.x-pt.x)*pt.dz,-2,2);p.side=clamp(p.off,-.6,.6);
    }
    along(p.path,p.s,pt);
    const ax=p.joint?p.joint.x-p.x:pt.dx*p.dir,az=p.joint?p.joint.z-p.z:pt.dz*p.dir,n=hypot2(ax,az) || 1;
    let wait=waitAtCurb(p,world,traffic,vehicles,dt,ax/n,az/n);
    p.waiting=wait && !p.intent?.permitted?p.intent:null;
    if (p.joint && !p.onRoad && !wait) for (const o of people) {
      if (o!==p && o.lead!==p && behind(p,o,ax/n,az/n)) {wait=true;break;}
    }
    if (wait && p.speed<.25) {
      // The head follows the traffic (manner.js); the shoulders only a little.
      const yaw=Math.atan2(ax,az),look=p.watch==null?Math.sin(p.t*.5+p.id)*.12:clamp(wrap(p.watch-yaw),-1,1)*.3;
      p.yaw=dampAngle(p.yaw,yaw+look,3.5,dt);p.speed=0;
      return;
    }
    if (p.joint) {
      const dx=p.joint.x-p.x,dz=p.joint.z-p.z,d=hypot2(dx,dz);
      p.yaw=dampAngle(p.yaw,Math.atan2(dx,dz),5,dt);
      p.speed=damp(p.speed,wait?0:p.onRoad || p.crossing?Math.max(BRISK,p.pace):p.pace*.9,wait?10:4,dt);
      p.x+=dx/n*p.speed*dt;p.z+=dz/n*p.speed*dt;
      if (d<.9) p.joint=null;
      return;
    }
    let want=p.pace;
    if (p.onRoad || p.curb) {p.pause=0;if (p.onRoad || p.crossing) want=Math.max(BRISK,p.pace);}
    else if (p.pause>0) {p.pause-=dt;want=0;} else if (R()<dt*.004) p.pause=2+R()*5;
    // Give way to the player and to each other.
    giveSide=p.side;giveWant=want;
    if (walker) giveWay(p,walker);
    for (let i=0;i<people.length;i++) {
      const o=people[i];
      if (o===p || o.lead===p || Math.abs(o.x-p.x)>=3 || Math.abs(o.z-p.z)>=3) continue;
      // A walker following at the same pace has no reason to overtake.
      // They can still pass a slower stroller or someone pausing mid-block.
      if (o.path===p.path && o.dir===p.dir && (o.s-p.s)*p.dir>1.15 &&
          (o.waiting || o.speed>=p.pace-.08)) continue;
      if (!p.onRoad && !wait && o.waiting && behind(p,o,ax/n,az/n)) wait=true;
      else giveWay(p,o);
    }
    if (wait && p.waiting && !p.curb) giveSide=p.off ?? p.side;
    let side=giveSide;want=giveWant;
    // Stepping aside never takes anyone off the walk onto the road: on it, back to the walk's middle.
    if (p.onRoad) {side=0;p.side=damp(p.side,0,3,dt);}
    else if (p.path.half) side=clamp(side,-p.path.half,p.path.half);
    p.speed=damp(p.speed,wait?0:want,wait?10:4,dt);
    p.s+=p.dir*p.speed*dt;
    if (p.s>p.path.length || p.s<0) {p.s=clamp(p.s,0,p.path.length);nextPath(p);return;}
    along(p.path,p.s,pt);
    side=clearSide(p,world,pt,side);
    p.off=damp(p.off ?? p.side,side,2.4,dt);
    const x=pt.x-pt.dz*p.off,z=pt.z+pt.dx*p.off,mx=x-p.x,mz=z-p.z;
    p.x=damp(p.x,x,9,dt);p.z=damp(p.z,z,9,dt);
    const face=p.speed>.15?Math.atan2(pt.dx*p.dir+mx*.4,pt.dz*p.dir+mz*.4):p.yaw;
    p.toward=face;
    p.yaw=dampAngle(p.yaw,face,6,dt);
  }
  /** Pushed by a body: a walker steps aside and gives way a moment; a hard knock or a drone sends them off. */
  function nudge(p,dx,dz,dvx,dvz,scare=false) {
    if (p.state==='down') return;
    const hard=hypot2(dvx,dvz);
    p.x+=dx;p.z+=dz;
    if (!world.kidsMode && (scare || hard>2.2)) {if (hard>2.6) knock(p,dvx*1.2,dvz*1.2,.4); else flee(p,p.x-dvx,p.z-dvz,4);return;}
    if (p.state==='walk' && !p.joint) {
      along(p.path,p.s,pt);
      const aside=-pt.dz*dx+pt.dx*dz;
      p.off=(p.off ?? p.side)+aside;p.side=clamp(p.side+aside*.6,-1.4,1.4);
      p.pause=Math.max(p.pause,.5);p.bumped=1.2;
    }
  }
  /** Whom they are talking to or walking with, if still by them. */
  function companion(p) {
    let o=p.lead ?? p.friend;
    if (p.visit?.group.length>1) {const id=p.visit.group[1-p.visit.slot];o=null;for (const q of people) if (q.id===id) {o=q;break;}}
    if (!o || o.state!==p.state || hypot2(o.x-p.x,o.z-p.z)>2.6) return null;
    return o;
  }
  function animate(p,dt,travel) {
    const s=p.gaitSpeed=damp(p.gaitSpeed ?? p.speed,dt>0?travel/dt:0,14,dt),round=Math.abs(wrap(p.yaw-(p.faced ?? p.yaw)));
    p.faced=p.yaw;
    if (p.state==='down') setClip(p,p.rising ?? p.fallClip ?? 'fallB');
    else if (p.state==='cower' && s<.6) setClip(p,'cower');
    else if (p.seated) setClip(p,'sit');
    else if (p.state==='flee' && p.startle<1 && s<1) setClip(p,'flinch');
    // Turning where they stand, the feet step round; a step begun is ended.
    else if (s<.3 && dt>0 && (round/dt>.7 || p.turned>0)) {
      const was=p.turned || 0;
      setClip(p,'turn');p.turned=was+Math.max(round/1.5,dt*.9);
      if (round/dt<=.7 && Math.floor(p.turned*2)>Math.floor(was*2)) p.turned=0;
    }
    else if (s<.3 || p.visit?.stage==='pause') setClip(p,p.talking?p.word ?? 'talk':p.stance ?? 'idle');
    else setClip(p,s>3.9?'run':s>2.1?'jog':p.hurt?'hobble':p.gait==='jog'?'walk':p.gait ?? 'walk');
    if (p.clip!=='turn') p.turned=0;
    if (p.startle<1) p.startle+=dt/CLIPS.flinch[1];
    const clip=p.clip;
    let phase;
    if (STEPS.has(clip)) {
      p.phase+=travel/((crowd.strides[p.type]?.[clip] ?? STRIDE[clip])*p.scale);
      phase=p.phase-Math.floor(p.phase);
    } else if (clip==='flinch') phase=p.startle;
    else if (clip==='turn') phase=p.turned%1;
    else if (p.state==='down') phase=p.rising?p.riseT:p.fallT;
    else phase=(p.t/LOOPS[clip])%1;
    p.clipPhase=phase;
    clipRow(clip,phase,ROW);
    const a=ROW[0],b=ROW[1],k=ROW[2];
    if (p.fade<1) {const o=clipRow(p.prev,p.prevPhase,ROW)[0];p.anim[0]=o;p.anim[1]=a;p.anim[2]=p.fade*p.fade*(3-2*p.fade);}
    else {p.anim[0]=a;p.anim[1]=b;p.anim[2]=k;}
  }
  return {
    people,update,knock,eject,nudge,busBoard:visits.busBoard,
    drawSurvivors(bodies) {crowd.draw(bodies,camera);drawHoses();},
    parkWalk({x,y,z,tx,tz}) {
      const path=measure([[x,y,z],[tx,y,tz]]);
      if (path.length<.15) return;
      const p=make(path,0,{use:'car'});
      Object.assign(p,{state:'parkWalk',x,y,z,tx,tz,delay:0,yaw:Math.atan2(tx-x,tz-z),speed:0});
    },
    /** A driver at a pump, and back to the car when it is full. */
    pump({key,x,y,z,yaw,hose,hand}) {const p=make({points:[[x,y,z],[x+Math.sin(yaw),y,z+Math.cos(yaw)]],cum:[0,1],length:1,lane:null,brief:true},0);Object.assign(p,{x,y,z,yaw,face:yaw,state:'pump',speed:0,pump:key,side:0,hose,hand});},
    pumpBoard({key,x,z}) {for (const p of people) if (p.pump===key && p.state==='pump') {p.state='board';p.tx=x;p.tz=z;}},
    pumped(key) {for (let i=people.length-1;i>=0;i--) if (people[i].pump===key && people[i].state==='pump') people.splice(i,1);},
    hit(p,{dx,dz,power}) {
      knock(p,dx*(1.2+power),dz*(1.2+power),power>1?3:2);
      for (const o of people) if (o!==p && hypot2(o.x-p.x,o.z-p.z)<45) flee(o,p.x,p.z,10);
    },
    scare(x,z,r,t=9) {for (const p of people) {const d=hypot2(p.x-x,p.z-z);if (d<r) {flee(p,x,z,t+R()*3);p.delay+=d/343;}}},
    /** A blast: who runs from it stops to look once well away; who walks further off stops where they are. */
    witness(x,y,z) {
      if (world.kidsMode) return;
      site={x,y,z,left:50};
      for (const p of people) if (p.state==='walk' && !p.crossing && !p.onRoad && p.id%5<3 && hypot2(p.x-x,p.z-z)<210) gaze(p,5+p.id%8*1.3);
    },
    /** People off the sidewalk, for traffic to avoid. */
    onRoad:()=>people.filter(p=>p.state==='walk'?p.onRoad || p.crossing || p.joint && !p.curb:p.state!=='visit' && p.state!=='bus'),
    near:(x,z,r)=>people.filter(p=>(p.x-x)**2+(p.z-z)**2<r*r),
    reset() {site=null;people.length=0;seeded=false;plan=next=null;paths.clear();},
    clearPaths() {paths.clear();},
    set density(v) {density=v;},
    get ready() {return crowd.ready;},
    dispose() {crowd.dispose();people.length=0;scene?.remove(hoses);hoses.dispose();hoses.geometry.dispose();hoses.material.dispose();},
  };
}
