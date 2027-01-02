// The order of requests. Pure: net-worker.js supplies the sending.
import {gapToBox,needOf,STANDIN,UNSHOWN} from '../world/arrival.js';
import {TILE} from '../world/scheduler.js';

// Connections per service. Object stores allow six; the photograph and elevation services slow
// sharply when asked for more at once, whoever is asking.
const LANES=[[/^imagery\.nationalmap/,6],[/^elevation\.nationalmap/,5],[/^basemap\.nationalmap/,14],[/^tnmaccess/,3],[/^s3-us-west-2\.amazonaws/,18],[/amazonaws\.com/,6],[/overturemaps|openfreemap/,14],[/./,6]];
/** One line per service: a map server that hangs must not hold up its sister on the same host. */
export function laneOf(url) {
  const u=new URL(url),service=/^imagery\./.test(u.host)?u.pathname.match(/services\/([^/]+)/)?.[1]:null;
  return service?`${u.host}/${service}`:u.host;
}
/**
 * A bucket answers to several names, and a browser opens six connections to each. The same file always goes by the same name; of the
 * street map, a few files of a hundred gigabytes, the same piece (range). Asked again (tries) it goes by the next: one name may be out of order.
 */
export function byName(url,range='',tries=0) {
  const names=NAMES.find(([first])=>url.startsWith(first));
  if (!names) return url;
  const what=url.slice(names[0].length)+range;
  let h=0;
  for (let i=0;i<what.length;i++) h=h*31+what.charCodeAt(i)|0;
  return url.replace(names[0],names[((h>>>0)+tries)%names.length]);
}
const NAMES=[
  ['https://s3-us-west-2.amazonaws.com/usgs-lidar-public/','https://usgs-lidar-public.s3.us-west-2.amazonaws.com/','https://s3.us-west-2.amazonaws.com/usgs-lidar-public/'],
  ['https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/','https://overturemaps-extras-us-west-2.s3.amazonaws.com/'],
];
export const laneLimit=host=>LANES.find(([test])=>test.test(host))[1];
// While someone waits to be let in: twice as many. On a busy evening one picture takes these from two to forty seconds, however many or
// large they are, and six at a time meant three quarters of a minute before the first tile. Nothing more is asked for, only sooner.
const DRAWN=/^(imagery|elevation)\./,EAGER=2;
// The photographs of the first view all at once: measured (December 2026, a slow evening), one takes as long with sixteen open as with
// one, and what stands in line behind twelve others waits twice.
const PHOTO=/^imagery\./,ALL=36;
// How long an answer the player waits for may take before the same is asked once more, ms: which of the two is served first is chance.
// A photograph is asked for a third time: its service answers one in five after twenty seconds or more, the same picture asked again in two.
const SLOW=[[/^imagery\./,[4000,9000]],[DRAWN,[6000]],[/^tnmaccess/,[2500]]];
// Who gives up sooner than this has learned nothing about the service: the photo services' catalogue, asked for a year and given 3.5 s, used to
// count as a service that fails, and every photo waiting for it was sent elsewhere.
const HASTY=5000;
export const failed=(error,limit)=>!(error.name==='TimeoutError' && limit<HASTY);
export const slowAfter=host=>SLOW.find(([test])=>test.test(host))?.[1] ?? [];

// Longest a request waits for a resting service, ms.
const HELD=40000;
/**
 * A service that answers almost nothing is left alone for a while, a little longer each time it still does not.
 * One that only refuses now and then is not: those requests are asked again.
 */
export class Breaker {
  constructor({after=6,share=.75,first=2000,most=12000}={}) {Object.assign(this,{after,share,first,most,last:[],until:0,wait:0});}
  note(value) {this.last.push(value);if (this.last.length>12) this.last.shift();}
  ok() {this.note(0);this.wait=0;this.until=0;}
  bad(now) {
    this.note(1);
    if (this.wait) {
      // Several may have been under way when it went down: one rest covers them.
      if (now<this.until) return;
      this.wait=Math.min(this.most,this.wait*2);
    } else if (this.last.length>=this.after && this.last.reduce((a,b)=>a+b,0)>=this.last.length*this.share) this.wait=this.first;
    else return;
    this.until=now+this.wait;
  }
  resting(now) {return now<this.until;}
}

/**
 * Whether a service is down: asked again and again for a good while and not one answer. Slow is not down, nor is refusing now and then.
 * What waits for a service that is down is told so at once, and one request is let through now and then to see.
 */
export class Health {
  constructor({after=4,span=25000,forget=150000,probe=6000}={}) {Object.assign(this,{after,span,forget,probe,okAt:-Infinity,since:null,last:0,fails:0,probed:0});}
  ok(now) {this.okAt=now;this.since=null;this.fails=0;}
  /** began: when the request that failed was sent. */
  bad(now,began) {
    if (began<this.okAt) began=this.okAt;
    this.since=Math.min(this.since ?? began,began);
    this.fails++;this.last=now;
  }
  down(now) {return this.fails>=this.after && now-this.since>this.span && now-this.last<this.forget;}
  /** Is it time to see whether it is back? */
  due(now) {
    if (now-this.probed<this.probe) return false;
    this.probed=now;
    return true;
  }
}

// Files off a shelf: their time is the line's. The other services take their own time over an answer and leave the line idle meanwhile.
const SHELVED=/amazonaws\.com|overturemaps|openfreemap|^basemap\.|source\.coop/;
/**
 * How many shelved files are fetched at once while someone waits to be let in. With all lanes full (sixty), a slow line hands every
 * file out in crumbs, and the ground under the player's feet comes no sooner than a wood a kilometre off. So: as many as arrive
 * within the second, those wanted first before the others, whichever service they lie at.
 */
export class Share {
  constructor({least=8,most=48,start=16}={}) {Object.assign(this,{least,most,at:start,open:0,far:0});}
  /** One has come: bytes in ms. Small ones say more of the way than of the line. */
  came(bytes,ms) {
    if (bytes<120000) return;
    if (ms<450) this.at=Math.min(this.most,this.at+1);
    else if (ms>1100) this.at=Math.max(this.least,this.at-.5);
  }
  get full() {return this.open>=this.at;}
  /** A quarter of it is the far country's (gen/horizon.js), which others make meanwhile: neither waits for the other to end. */
  get forFar() {return this.far<this.at/4;}
}


const APRON=28; // metres: under that of a height sheet, over that of a photo
const hintKey=([w,s])=>`${w.toFixed(4)},${s.toFixed(4)}`;
export class NetQueue {
  /** send(job) starts a job; the owner calls done(job) when it has ended. */
  constructor(send,{now=()=>performance.now(),refuse=null,later=setTimeout}={}) {
    Object.assign(this,{send,now,refuse,later:(f,ms)=>later(f,ms)});
    this.lanes=new Map();
    this.player={x:0,z:0,vx:0,vz:0};
    this.origin=null;
    this.hints=new Map(); // ground -> other ground it is wanted for
    this.share=new Share();
  }
  hint(geo,forGeo) {
    const key=hintKey(geo),list=this.hints.get(key) ?? [];
    // Several spans and adjacent workers often send the same dependency.
    if (!list.some(box=>box.every((v,i)=>v===forGeo[i]))) {
      if (list.length===24) list.shift();
      list.push(forGeo);
    }
    this.hints.delete(key);
    this.hints.set(key,list);
    if (this.hints.size>500) this.hints.delete(this.hints.keys().next().value);
  }
  lane(host) {
    if (!this.lanes.has(host)) this.lanes.set(host,{shelved:SHELVED.test(host),drawn:DRAWN.test(host),photo:PHOTO.test(host),waiting:[],active:0,second:0,limit:laneLimit(host),breaker:new Breaker(),health:new Health()});
    return this.lanes.get(host);
  }
  // A pump may compare the same block hundreds of times between player updates.
  // Cache only the geometry score, so a new hint or caller takes effect at once.
  need(geo) {
    if (this.scoredPlayer!==this.player || this.scoredOrigin!==this.origin) {
      this.scoredPlayer=this.player;this.scoredOrigin=this.origin;this.scores=new WeakMap();
    }
    const held=this.scores.get(geo);
    if (held!==undefined) return held;
    const box=this.metres(geo);
    let eta=needOf(box,this.player);
    const deadlines=this.player.deadlines;
    if (deadlines?.size) {
      // One photo covers four tile centres and a height sheet covers sixteen.
      // Ignore the narrow sampling apron. Small reads use their own centre.
      const [w,n,e,s]=box;
      let left=Math.ceil(w/TILE-.5),right=Math.floor(e/TILE-.5);
      let top=Math.ceil(n/TILE-.5),bottom=Math.floor(s/TILE-.5);
      if (this.player.waited && right>left && bottom>top) {
        // Someone waits: a height sheet is wanted for the tiles along its edge too, which are not made without its apron (DEM_PAD).
        left=Math.floor((w+APRON)/TILE);right=Math.ceil((e-APRON)/TILE)-1;
        top=Math.floor((n+APRON)/TILE);bottom=Math.ceil((s-APRON)/TILE)-1;
      }
      if (right<left || bottom<top) {
        eta=Math.min(eta,deadlines.get(`${Math.floor((w+e)/(2*TILE))},${Math.floor((n+s)/(2*TILE))}`) ?? Infinity);
      } else if ((right-left+1)*(bottom-top+1)<=deadlines.size) {
        for (let z=top;z<=bottom;z++) for (let x=left;x<=right;x++)
          eta=Math.min(eta,deadlines.get(`${x},${z}`) ?? Infinity);
      } else {
        // Large geographic extents: only visit the bounded flight forecast.
        for (const [key,t] of deadlines) {
          if (t>=eta) continue;
          const [x,z]=key.split(',').map(Number);
          if (x>=left && x<=right && z>=top && z<=bottom) eta=t;
        }
      }
    }
    this.scores.set(geo,eta);
    return eta;
  }
  /** Seconds until a job matters. Jobs with no place are wanted by everyone. */
  score(job) {
    let best=Infinity;
    for (const {geo,rank} of job.wants) best=Math.min(best,(geo && this.origin?this.soon(geo,rank):-30)+rank);
    return best;
  }
  /** The need of a place, or of the most urgent of those it is read for. */
  soon(geo,rank) {
    let best=this.about(geo,rank)?-UNSHOWN:this.need(geo);
    for (const other of this.hints.get(hintKey(geo)) ?? []) best=Math.min(best,this.about(other,rank)?-UNSHOWN:this.need(other));
    return best;
  }
  /** While the player waits: far country close about them (world/entry.js), which says what they will see at all. */
  about(geo,rank) {
    const {waited,look}=this.player;
    return Boolean(waited && look) && rank<-5 && gapToBox(look.x,look.z,this.metres(geo))<STANDIN;
  }
  /** Is there room on the line, and no file waiting for it? What is asked for now takes nobody's place. */
  get idle() {return this.share.open<4 && ![...this.lanes.values()].some(l=>l.shelved && l.waiting.length>0);}
  metres([west,south,east,north]) {
    const o=this.origin,x=lon=>(lon-o.centerLon)*o.mPerDegLon,z=lat=>(o.centerLat-lat)*o.mPerDegLat;
    return [x(west),z(north),x(east),z(south)];
  }
  add(job) {
    const lane=this.lane(job.host);
    job.at=this.now();
    lane.waiting.push(job);
    this.pump(lane);
  }
  drop(job) {
    const lane=this.lane(job.host),i=lane.waiting.indexOf(job);
    if (i<0) return false;
    lane.waiting.splice(i,1);
    return true;
  }
  /** bytes, ms: what it brought and how long it took, if it came. */
  done(job,bytes=0,ms=0) {
    const lane=this.lane(job.host);
    lane.active--;
    if (lane.shelved) {this.share.open--;this.share.came(bytes,ms);if (job.far) this.share.far--;}
    this.pump(lane);
  }
  /** Where the player is (the world's tell()). waited: they are not in yet. */
  tell(player) {
    const was=this.player.waited;
    this.player=player;
    if (Boolean(was)!==Boolean(player.waited)) for (const lane of this.lanes.values()) this.pump(lane);
  }
  pump(lane) {
    const now=this.now();
    if (lane.health.down(now)) {
      const one=lane.waiting.length && lane.health.due(now)?this.best(lane):null;
      for (const job of lane.waiting.splice(0)) this.refuse?.(job);
      if (one) this.start(lane,one);
      return;
    }
    if (lane.breaker.resting(now)) {
      // Whoever has somewhere else to ask goes there now, or once the rest is longer than it cares to wait (elsewhere: ms). The others
      // wait: a service that rests is not one that has nothing.
      const tired=j=>typeof j.elsewhere==='number'?lane.breaker.until-j.at>j.elsewhere:j.elsewhere || now-j.at>HELD;
      for (const job of lane.waiting.filter(tired)) {this.drop(job);this.refuse?.(job);}
      if (lane.waiting.length && !lane.alarm) lane.alarm=this.later(()=>{lane.alarm=null;this.pump(lane);},Math.min(4000,lane.breaker.until-now+20));
      return;
    }
    if (this.player.waited && lane.shelved) {this.deal(now);return;}
    while (this.room(lane)) this.start(lane,this.best(lane));
  }
  // After a rest a few go first, to see.
  room(lane) {return lane.waiting.length>0 && lane.active<(lane.breaker.wait?Math.min(3,lane.limit):this.most(lane));}
  most(lane) {return !this.player.waited || !lane.drawn?lane.limit:lane.photo?ALL:lane.limit*EAGER;}
  /** Is a request under way finished though nobody wants it just now? */
  keeps(job) {return Boolean(this.player.waited) && this.lane(job.host).photo;}
  /** May a request under way be sent once more? Only what the player waits for, and wants sooner than all that is still in line; a few at a time. */
  twice(job) {
    const lane=this.lane(job.host),score=this.score(job);
    return Boolean(this.player.waited) && !lane.breaker.wait && lane.second<(lane.photo?16:4) && score<0 && !(this.soonest(lane)?.score<=score);
  }
  start(lane,job) {
    lane.active++;
    if (lane.shelved) {
      this.share.open++;
      if (job.far=this.forFar(job)) this.share.far++;
    }
    this.send(job);
  }
  /** Does only the far country ask for it (net.js RANK.near, RANK.far), and for ground of its own? */
  forFar(job) {return job.wants.length>0 && job.wants.every(w=>(w.rank<-5 || w.rank>10) && !(w.geo && this.origin && this.soon(w.geo,w.rank)<0));}
  /** The files wanted soonest of all shelves, as many as the line carries. */
  deal(now) {
    while (!this.share.full) {
      let near=null,far=null;
      for (const lane of this.lanes.values()) {
        if (!lane.shelved || !this.room(lane) || lane.breaker.resting(now) || lane.health.down(now)) continue;
        const a=this.soonest(lane,job=>!this.forFar(job)),b=this.soonest(lane,job=>this.forFar(job));
        if (a && !(a.score>=near?.score)) near={...a,lane};
        if (b && !(b.score>=far?.score)) far={...b,lane};
      }
      // Below nought are the tiles the player waits for (world.js first()): what nobody waits for goes after the far country.
      const next=far && (this.share.forFar || !(near?.score<0))?far:near;
      if (!next) return;
      this.start(next.lane,next.lane.waiting.splice(next.at,1)[0]);
    }
  }
  /** Takes the job wanted soonest out of the line. */
  best(lane) {return lane.waiting.splice(this.soonest(lane).at,1)[0];}
  soonest(lane,which=null) {
    let best=-1,least=Infinity,most=0;
    for (let i=0;i<lane.waiting.length;i++) {
      const job=lane.waiting[i];
      if (which && !which(job)) continue;
      const s=this.score(job);
      if (s>least) continue;
      // At equal urgency, unblock the most survey readers first.
      const readers=job.wants.length+(job.geo?this.hints.get(hintKey(job.geo))?.length ?? 0:0);
      if (s<least || readers>most) {least=s;best=i;most=readers;}
    }
    return best<0?null:{at:best,score:least};
  }
}
