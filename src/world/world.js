import {regionAt} from '../core/region.js';
// Streams tiles around the player, installs their packets and answers physics
// and navigation queries. Tiles arrive complete, beyond the visible limit.
import {roadLookParam} from '../core/roadlook.js';
import * as THREE from 'three';
import {coverTexture} from '../render/textures.js';
import {grassGround,sampleSurface} from './surface-index.js';
import {createWaterQuery} from './water-query.js';
import {NearDetail} from './near.js';
import {FarIndex} from './far-index.js';
import {Stages,STAGED} from './stages.js';
import {Mender} from './mend.js';
import {Reveal} from './reveal.js';
import {foldedBytes} from '../core/fold.js';
import {boxed,cell,refiled} from './collider-grid.js';
import {UNSHOWN} from './arrival.js';
import {SLOW,atHand,blockOf,chooseWorker,etaTo,gapTo,installingKeys,nextSheet,overfull,rememberRecent,restAfter,sched,scoutSquares,sideWait,wantedTiles,worstJob} from './scheduler.js';
import {gapToAnchors,Shelf,STAND,tilesAbout} from './anchors.js';
import {GenerationPool} from './generation.js';
import {roadAhead} from './road-ahead.js';
import {paceTowards} from './leash.js';
import {StreamStats,coverage} from './stream-stats.js';
import {syncMoorings} from '../render/water-occupancy.js';
import {installRides} from '../gen/recreation/ride-view.js';

export const TILE=256;
/** What a loading screen says while `world.broken`. */
export const BROKEN='Part of the game could not be downloaded. Check your internet connection, then try again.';
const GROUND=new Set(['ground','street','deck','lot','driveAsphalt','driveConcrete','sidewalk','gutter','curb','trail','bed','concrete','ballast','apron','gravelYard','dirtYard']);

export const GROUND_KINDS=[...GROUND];

// What the player feels underfoot, from the material drawn there.
const SURFACE={street:'road',deck:'road',gutter:'road',lot:'parking',driveAsphalt:'driveway',driveConcrete:'driveway',trail:'path',bed:'water',bedDeep:'water',poolShell:'water',waterDock:'path',curb:'sidewalk',recSurface:'sidewalk',apron:'parking',gravelYard:'gravel',dirtYard:'dirt'};

// Courts, infields and turf by the pattern code their surface carries (recreation/palette.js).
const FINISH={6:'dirt',7:'dirt',9:'sand',10:'grass',11:'grass',12:'gravel',13:'deck',15:'grass',16:'grass',17:'grass',18:'grass'};

// Hit points of things that can be knocked down.
const TOUGHNESS={'sign.stop':30,'sign.street':30,'sign.speed':30,'sign.bus':30,mailbox:25,hydrant:60,'lamp.residential':90,bin:20,bench:40};

const STAGES={sent:'waiting',fetch:'arriving',evidence:'reading',build:'building'},SHARE={waiting:0,arriving:.08,reading:.4,building:.55,ready:.95,done:1,failed:0};
const SERVICES=[[/imagery/,'aerial photographs'],[/elevation|prd-tnm|elevation-tiles/,'elevation'],[/overture|openfree/,'maps'],[/s3-us-west-2/,'laser survey'],[/basemap/,'photo mosaic']];

// Tiles lately left: a city's weigh five times a suburb's, so it is their weight that counts.
const PLAN=60; // ms
const OVERLAP=5000; // ms the worker a tile is taken from keeps it (handOn)
// The tile workers read the laser survey themselves; the scout reads the crowns (below). With both, the scout's one thread (it also decodes
// every photograph) fell behind at 80 m/s on four cores (perfaudit A3). `?lidar=scout` gives the survey to the scout too (for A/B).
const FARTHEST=460; // metres within which ground that is still to be made may hold a driver back
const FAR=Number(new URLSearchParams(globalThis.location?.search ?? '').get('far')) || 0; // workers for the far country (A/B)
const LIDAR_SCOUT=new URLSearchParams(globalThis.location?.search ?? '').get('lidar')==='scout';
// The scout reads the crowns too (remote-canopy.js), with the same code and the same answer: fewer late tiles at speed (timed on the
// Mac, 6 of 6 paired runs at 58 and 80 m/s). `?crowns=tile` keeps the reading on the tile workers (for A/B).
const CANOPY_SCOUT=new URLSearchParams(globalThis.location?.search ?? '').get('crowns')!=='tile';
// ?ease=0: the workers never go at half time (perf audit).
const EASE=new URLSearchParams(globalThis.location?.search ?? '').get('ease')!=='0';
const SHELF=28,SHELF_BYTES=130e6,LIMIT=45000,RUSH=24;
const ORDER={water:1,waterDeep:1,recPaint:1,paint:2,wear:2,recFabric:2};

export class World {
  /** options: {scene, renderer, ground (materials), materials (other), instancer, radius, crew (tile workers)} */
  constructor(options) {
    Object.assign(this,options);
    // For tools: the scout's load (scout-stats.js), updated every second; read as world.scoutLoad or world.stats().scout.
    this.scoutLoad=null;
    this.tiles=new Map();
    this.pending=new Map();
    this.failed=new Map();
    this.listeners=new Set();
    this.restorers=new Set();
    this.epoch=0;
    this.stream=new StreamStats();
    this.latency=7;
    this.making=6; // seconds of work in a tile, here and now
    this.toil=3; // the same without its reading, much of which is waiting for a service
    this.easy=false;
    this.planned=0;
    this.root=new THREE.Group();
    this.root.matrixAutoUpdate=false;
    this.scene.add(this.root);
    this.openLanes=new Map(); // tile key -> lanes and walks with points there, whose ground has not arrived
    this.joints=new Map(); // junction links by id
    this.ends=new Map(); // lane id -> the ids of the links that begin or end there
    this.linked=0;
    this.network={lanes:[],links:[],walks:[],byId:new Map(),version:0};
    // One worker speaks to the services for all the others: src/data/net.js.
    this.netTries=0;
    this.startNet();
    const cores=navigator.hardwareConcurrency || 4;
    // Six keep ahead of the fastest flight as well as eight did (tools/look/route.mjs), and each holds a quarter of a gigabyte. A machine
    // that is busy or slow is better off with three (generation.js up).
    const most=this.crew || Math.max(2,Math.min(navigator.deviceMemory<=4?3:6,Math.floor(cores/2))),far=FAR || (cores>7?2:1);
    if (typeof __TILE_VERSION__==='string' && __TILE_VERSION__) {
      try {this.writer=new Worker(new URL('./tile-writer.js',import.meta.url),{type:'module'});}
      catch { /* a cache is optional */ }
    }
    this.generation=new GenerationPool({net:this.net,receive:(data,slot)=>this.receive(data,slot),
      tiles:this.crew || Math.min(3,most),distance:FAR || 1,most:{tiles:most,distance:far},lidar:LIDAR_SCOUT,canopy:CANOPY_SCOUT,split:cores>=8,writer:this.writer});
    this.workers=this.generation.tiles;
    this.distance=this.generation.distance;
    this.scoutWorker=this.generation.scout;
    this.scouts=this.generation.scouts;
    this.depth=3; // tiles one worker has in hand: two arriving while one is built
    this.homes=new Map(); // 512 m block -> the worker that holds its sources
    this.beyond=new Set();
    // Tiles lately left, as the workers made them; those about a place the player left behind have a budget of their own.
    this.shelf=new Shelf({bytes:SHELF_BYTES,count:SHELF,home:navigator.deviceMemory<=4?150e6:300e6});
    this.anchors=[]; // where the player left their car, or themselves: [{x,z}]
    this.summoned=null; // the player is about to be here: {x,z,at,ready}
    this.scouted=new Set(); // 512 m squares whose sources were sent for
    this.scouting=0;
    this.scoutAt=0;
    this.sheets=new Set(); // elevation sheets read while standing
    this.sheeting=0;
    this.queue=[];
    this.castersDirty=false;
    this.near=new NearDetail(this);
    this.farIndex=new FarIndex();
    this.stages=new Stages(this);
    this.mend=new Mender(this);
    this.quick=false; // nobody is looking: tiles are put in as fast as they come
    this.look=null; // someone is about to arrive, and this is their first view (entry.js lookOf): what it shows is made first
    this.patching=false; // some of the far country the first view shows is still to come (horizon.js)
    this.awaited=null; // the tiles the player waits for before they are let in: nothing goes before these
    this.moved=null; // awaited tiles handed from a worker with many to one with few
    this.leaving=[]; // [{key, worker, at}]: the workers they were taken from, who hold on to their requests for a moment
    this.late=new Set(); // tiles that were not standing when the player came in, or came near: they are put in unnoticed (reveal.js)
    this.reveal=new Reveal(this);
    this.water=createWaterQuery(this);
    this.destroyed=new Set(); // ids of things the player has brought down
    this.told=null;
    this.spill=new Map(); // tile key -> colliders of other tiles that reach into it
    // For the tools: when each tile was first wanted with no worker for it, what was given up, what was decoded where.
    this.wantedAt=new Map();
    this.cancels=[];
    this.decodes=[];
    this.lags=[]; // [worker, epoch ms, ms its timer has been late in all]: how busy each worker was
  }

  startNet() {
    const net=this.net=new Worker(new URL('../data/net-worker.js',import.meta.url),{type:'module'});
    this.netFault=0;
    net.onmessage=({data})=>{
      this.netFault=this.netTries=0;
      if (data.type==='log') this.netLog?.(data.log);else {this.wire=data;this.idles=data.idle?(this.idles ?? 0)+1:0;}
    };
    net.onerror=event=>{
      console.warn('Network worker:',event.message ?? 'did not load');
      this.netFault=performance.now();
    };
  }
  /** After an error it may well go on, and then it answers within the second (update asks for its stats). One that has not in four, or
   *  never came, is replaced; the others start again on lines to the new one, with what they still owe. */
  checkNet(now) {
    if (!this.netFault || now-this.netFault<4000) return;
    this.netTries++;
    this.net.terminate();
    this.startNet();
    if (this.origin) this.net.postMessage({type:'open',origin:this.origin});
    this.generation.renew(this.net);
    this.told=null;
  }
  /** The workers' own files do not arrive: nothing will ever stand. For the loading screens; open() has them tried again. */
  get broken() {return this.netTries>2 || this.generation.broken;}

  /** home: the address in the frame, {x,z}. */
  open(origin,{markets=false,home=null}={}) {
    this.netTries=0;
    this.generation.retry();
    this.stream=new StreamStats();
    this.road=this.heading=null;
    this.reserved=null;
    this.origin=origin;
    this.epoch++;
    this.planned=0;
    this.region=null;
    const assetBase=new URL(`${import.meta.env.BASE_URL}assets/`,document.baseURI).href;
    // The visit's name: what a worker settles for it (imagery-store.js) is kept under it, so no worker's reset can undo another's.
    const visit=`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
    const settings={type:'reset',assetBase,visit,markets,home,streets:new URLSearchParams(location.search).get('streets'),roadlook:roadLookParam()};
    for (const worker of [...this.workers,...this.distance,...this.scouts]) worker.postMessage(settings);
    this.net.postMessage({type:'open',origin});
    this.homes.clear();
    this.leaving=[];
    this.shelf.clear();
    this.stages.reset();
    this.mend.reset();
    this.anchors=[];
    this.summoned=this.look=this.awaited=null;this.patching=false;
    this.late.clear();
    this.scouted.clear();
    this.scouting=0;
    this.scoutAt=0;
    this.sheets.clear();
    this.sheeting=0;
    this.told=null;
    for (const key of [...this.tiles.keys()]) this.drop(key);
    this.pending.clear();
    this.failed.clear();
    this.queue.length=0;
    this.fresh=null;
    this.reveal.staging=null;
    this.destroyed.clear();
    this.wantedAt.clear();
  }

  /** Opened before the page can take tiles in (its textures are still being read): the first are asked for, and wait in the queue. */
  begin(origin,options) {
    this.open(origin,options);
    this.quick=true;
    const {x,z}=options.home,player={x,z,vx:0,vz:0,turn:0,view:this.radius+70,road:null,waited:true};
    this.tell(player);
    this.plan(player);
    this.firstLanes(this.about(x,z));
  }
  /** The tiles within r metres of a place: from their streets the start is chosen. */
  about(x,z,r=70) {return [...this.needed(x,z)].filter(k=>gapTo(x,z,...k.split(',').map(Number))<r);}
  /** The lanes of these tiles from the map alone, seconds before the tiles: {lanes: [{id, points [[x,y,z]]…}], walks}, y nought on these tiles and unknown beyond. */
  firstLanes(keys) {
    const on=new Set(keys),asked=`${this.epoch} ${keys.join(' ')}`;
    if (this.lanesOf?.asked===asked) return this.lanesOf.lanes; // begun while the page was still being made
    const lanes=new Promise(done=>{
      this.laned=done;
      this.workers[0].postMessage({type:'lanes',key:'lanes',keys,origin:this.origin,epoch:this.epoch});
    }).then(({lanes,walks})=>({walks,lanes:lanes.map(l=>({...l,points:l.points.map(([x,z])=>[x,on.has(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`)?0:NaN,z])}))}));
    this.lanesOf={asked,lanes};
    return lanes;
  }
  /** Workers' files are read through the page's own thread: busy, it keeps them all asleep. Resolves once the first survey request is out. */
  async awake(most=900) {
    for (const until=performance.now()+most;performance.now()<until && !this.wire?.asked;) {
      this.net.postMessage({type:'stats'});
      await new Promise(done=>setTimeout(done,25));
    }
  }

  /** callback(tile,packet): close detail was brought out; what is gone from it must go again. */
  onNear(callback) {this.near.hooks.add(callback);return ()=>this.near.hooks.delete(callback);}
  onTile(callback) {this.listeners.add(callback);return ()=>this.listeners.delete(callback);}
  /** Replay session edits before any instance, ground grid or shadow can see the tile. */
  onRestore(callback) {this.restorers.add(callback);return ()=>this.restorers.delete(callback);}
  markPlayable(startedAt) {this.stream.start(this,startedAt);}

  /** Requests what the player will reach first, gives up what is no longer wanted, installs what is ready. */
  update(x,z,vx=0,vz=0,road=null) {
    const start=performance.now();
    syncMoorings(this);
    this.focus=[x,z];
    // Someone who is held back (pace) is still going there: work is ordered by where they want to be, not by how slowly they get on.
    if (this.wish && start-this.wish.at<1000 && Math.hypot(vx,vz)<Math.hypot(this.wish.vx,this.wish.vz)) ({vx,vz}=this.wish);
    // The player is in, and off, or all of it has come: from here on the way they go orders the work.
    if (this.look && !this.quick && (Math.hypot(vx,vz)>3 || !this.late.size)) this.look=null;
    const player=this.player={x,z,vx,vz,turn:this.turning(vx,vz),view:this.radius+70,tight:!this.quick && this.toil>=SLOW,look:this.look,waited:this.quick,road:road ?? this.ahead(x,z,vx,vz)},s=this.summoned;
    // Where the player is about to be is where work is ordered from; what stands here stays until they have gone.
    const ahead=s?{x:s.x,z:s.z,vx:0,vz:0,turn:0}:player;
    // Keep the same deadlines when a job moves from the page to a worker,
    // waits for its survey, or comes back for installation.
    if (this.forecast!==this.also) {
      this.forecast=this.also;
      this.deadlines=this.also?.some(a=>a.key)?new Map(this.also.filter(a=>a.key).map(a=>[a.key,a.eta])):null;
      this.told=null;
    }
    if (this.awaited && !this.quick) this.awaited=this.told=null;
    if (this.awaited) player.deadlines=this.first(x,z);
    else if (!s && this.deadlines) player.deadlines=this.deadlines;
    if (s && (performance.now()-s.at>12000 || s.ready && Math.hypot(x-s.x,z-s.z)<80)) this.summoned=null;
    this.tell(ahead);
    if (!this.askedWire || performance.now()-this.askedWire>(this.awaited?300:1000)) {
      this.askedWire=performance.now();
      this.checkNet(this.askedWire);
      this.generation.check(this.askedWire);
      this.net.postMessage({type:'stats'});
    }
    // What to make next hardly changes from one frame to the next: it is thought about again when something came, or after a moment.
    if (performance.now()-this.planned>PLAN) this.plan(ahead,player);
    for (const tile of this.tiles.values()) if (tile.colliders.length!==tile.known) this.spillOver(tile,true);
    this.near.update(x,z,this.eye ?? {x,y:0,z});
    this.farIndex.update(this.eye ?? {x,y:0,z});
    this.stages.update(this.eye ?? {x,y:0,z});
    // During play keep installation and listeners on separate frames.
    const idle=!this.fresh && !this.queue.length;
    if (this.rushing(x,z)) this.rush(ahead);
    else if (!idle) this.drain(player,this.quick?6:0);
    if (!s) this.mend.update();
    this.reveal.update(x,z,idle);
    this.stream.frame(start,performance.now(),this.renderer);
  }
  /** Is any tile the player waits for still to be made? Until then nothing is made that they do not wait for: on a busy machine twenty
   *  such tiles took the cores, the memory and the scout's time from the last three. */
  get owed() {
    if (!this.quick || !this.awaited) return false;
    for (const k of this.awaited) if (!this.tiles.has(k) && this.pending.get(k)?.stage!=='done' && !((this.failed.get(k)?.count ?? 0)>1)) return true;
    return false;
  }
  /** Has every tile the player waits for all that it is made of? */
  get sourced() {
    for (const k of this.awaited) if (!this.tiles.has(k) && !/build|done/.test(this.pending.get(k)?.stage)) return false;
    return true;
  }
  /** Deadlines (arrival.js) that put the awaited tiles before all others, nearest first. */
  first(x,z) {
    if (this.firstOf!==this.awaited) {
      this.firstOf=this.awaited;
      this.firsts=new Map([...this.awaited].map(key=>[key,gapTo(x,z,...key.split(',').map(Number))/20-UNSHOWN]));
      this.told=null;
    }
    return this.firsts;
  }
  plan(player,here=player) {
    const {x,z}=player,{list,beyond}=wantedTiles(player,this.radius,this.latency),keep=this.radius+TILE*1.2,now=performance.now(),anchors=this.anchors;
    // The ground about a place left behind is made again when nothing else is wanted, should it ever have gone.
    const listed=new Map();
    for (const t of list) listed.set(t.key,t);
    // A scripted drive can reserve exact cells in travel order. Fill the starting
    // view first, then the road. Resident cells need no extra scheduling.
    if (this.reserved) for (const [key,{tx,tz}] of this.reserved) {
      if (this.tiles.has(key) || listed.has(key)) continue;
      beyond.add(key);
      const entry={key,tx,tz,gap:gapTo(x,z,tx,tz),eta:etaTo(tx,tz,player),way:true};
      listed.set(key,entry);
      list.push(entry);
    }
    for (const t of tilesAbout(anchors,STAND)) if (!listed.has(t.key)) {
      const entry={...t,eta:60+t.gap/10};
      listed.set(t.key,entry);
      list.push(entry);
    }
    this.planned=now;
    // Places known to be wanted soon besides the player's own, [{x,z,r,eta}] (where a ball in flight comes down and runs on to):
    // wanted in that order before anything else, and kept while asked for.
    for (const a of this.also ?? []) for (let tz=Math.floor((a.z-a.r)/TILE);tz<=Math.floor((a.z+a.r)/TILE);tz++) for (let tx=Math.floor((a.x-a.r)/TILE);tx<=Math.floor((a.x+a.r)/TILE);tx++) {
      const key=`${tx},${tz}`,off=gapTo(a.x,a.z,tx,tz);
      if (off>a.r) continue;
      beyond.add(key);
      const t=listed.get(key),eta=(a.eta ?? 0)+off*.002;
      if (t) t.eta=Math.min(t.eta,eta);
      else {
        const entry={key,tx,tz,gap:gapTo(x,z,tx,tz),eta};
        listed.set(key,entry);
        list.push(entry);
      }
    }
    if (this.also?.length) list.sort((a,b)=>a.eta-b.eta || a.gap-b.gap);
    this.beyond=beyond;
    for (const key of this.wantedAt.keys()) if (!listed.has(key) && !this.pending.has(key)) this.wantedAt.delete(key);
    for (const [key,f] of this.failed) if (!listed.has(key) && now-f.at>LIMIT) this.failed.delete(key);
    const only=this.quick && this.awaited;
    // All that the line and the workers can do is done for the tiles the player waits for, until the last of these is made
    // and the far country of the first view stands.
    // Once the sources of all of these are here the line is free, long before the last is built: what the player will want next is sent for
    // then, so that it is at hand when they set off. It is not worked on yet (turns.js).
    const held=only && (this.patching || this.owed) && !this.sourced;
    if (held) for (const p of [...this.pending.values()]) if (!only.has(p.key) && !/build|done/.test(p.stage)) this.cancel(p,'not awaited',player);
    // Only what the player waits for is under way now: spread evenly, before its sources are here.
    if (!held) this.moved=null;
    else if ([...only].every(k=>this.tiles.has(k) || this.pending.has(k))) {
      const next=overfull([...this.pending.values()].filter(p=>only.has(p.key)),this.workers.length,this.moved ??= new Set());
      if (next) {this.moved.add(next.race?`race ${next.job.key}`:next.job.key);this.handOn(next.job,next.worker,now,next.race);}
    }
    if (this.leaving?.length) this.leaving=this.leaving.filter(l=>l.race || now-l.at<OVERLAP || void this.workers[l.worker].postMessage({type:'cancel',key:l.key}));
    const open=list.filter(t=>{
      if (this.tiles.has(t.key) || this.pending.has(t.key) || held && !only.has(t.key)) return false;
      if (!this.wantedAt.has(t.key)) this.wantedAt.set(t.key,now);
      const fail=this.failed.get(t.key);
      return !fail || now-fail.at>restAfter(fail.count);
    });
    const loads=this.workers.map(()=>0),most=held?Math.max(this.depth,Math.ceil(only.size/this.workers.length)):this.depth; // all the awaited may ask at once
    const installing=installingKeys(this.queue,this.quick,most*loads.length);
    for (const p of this.pending.values()) if (p.worker>=0 && !installing?.has(p.key) && (!held || only.has(p.key))) loads[p.worker]++;
    // Workers and the picture share one memory and slow each other: while nothing is wanted within four times the work of a tile,
    // here and now, all of them go at half time (turns.js), with what they already have in hand too.
    let easy=false;
    if (EASE && !this.quick && this.workers.length>3) {
      let soonest=open[0]?.eta ?? Infinity;
      for (const p of this.pending.values()) if (p.stage!=='done') soonest=Math.min(soonest,etaTo(p.tx,p.tz,player));
      easy=soonest>4+this.making*4;
    }
    // On the move, and what lies on the way will be reached before three tiles are made: the far country waits for it (horizon.js).
    const soon=this.toil*3;
    this.pressed=!this.quick && (open.some(t=>t.way && t.eta<soon) || [...this.pending.values()].some(p=>p.way && p.stage!=='done' && etaTo(p.tx,p.tz,player)<soon));
    if (easy!==Boolean(this.easy)) {this.easy=easy;for (const worker of this.workers) worker.postMessage({type:'ease',on:easy});}
    // A tile that is wanted sooner takes the place of one under way far off; at speed the last place in each worker is kept for the way.
    // Not more places at speed, and no tile beside the way given up for one on it: on a two-core laptop both only had workers read and
    // decode sources for tiles they then dropped (drone at 58 m/s: 61-64 tiles given up, 8-9 of 20 late within 150 m; without: 2-4, 2-3).
    const fast=sideWait(Math.hypot(player.vx,player.vz))>0,way=fast?open.find(t=>t.way):null;
    const wide=most;
    if (open.length && loads.every(n=>n>=most)) {
      const worst=worstJob(this.pending.values(),player,(sched('margin')?open[0]:way ?? open[0]).eta,sched('margin')?8:12,false);
      if (worst && !this.reserved?.has(worst.key)) {this.cancel(worst,'worst',player);loads[worst.worker]--;}
    }
    for (const next of open) {
      const kept=this.shelf.take(next.key);
      if (kept) {
        this.pending.set(next.key,{...next,worker:-1,at:now,stage:'build'});
        this.queue.push(kept);
        continue;
      }
      const worker=chooseWorker(next.tx,next.tz,loads,this.homes,fast && !sched('last')?next.way?wide:most-1:most,this.quick?0:1);
      if (worker<0) continue;
      loads[worker]++;
      rememberRecent(this.homes,blockOf(next.tx,next.tz),worker,256);
      this.pending.set(next.key,{...next,worker,at:now,stage:'sent'});
      this.workers[worker].postMessage({type:'load',key:next.key,tx:next.tx,tz:next.tz,way:next.way,origin:this.origin,epoch:this.epoch,allow:this.resigned(next.key,now),stages:STAGED?2:0,arriving:this.quick});
    }
    // What the first view shows has the line to itself until its sources are here, or while a slow service is all that it waits for.
    const spare=held && this.idles>2;
    if (spare || !held && (!this.quick && !this.look || !list.some(t=>t.eta<UNSHOWN && !this.tiles.has(t.key) && !/evidence|build|done/.test(this.pending.get(t.key)?.stage)))) this.scout(player,now,spare?4:20);
    // Letting go costs a little too: one tile a frame, unless they pile up.
    const away=(tx,tz)=>Math.min(gapTo(x,z,tx,tz),gapTo(here.x,here.z,tx,tz));
    const stale=[],resting=[];
    for (const t of this.tiles.values()) {
      const gap=away(t.tx,t.tz),home=gapToAnchors(anchors,t.tx,t.tz)<STAND;
      if (this.reserved?.has(t.key)) {
        if (!this.quick && gap>keep && t.shown) resting.push(t);
      } else if (home && gap>keep) {if (t.shown) resting.push(t);}
      else if (!beyond.has(t.key) && gap>keep || !home && t.degraded.length && gap>this.radius+40) stale.push(t);
    }
    for (const t of stale.slice(0,Math.ceil(stale.length/12))) this.drop(t.key);
    for (const t of resting) this.reveal.hide(t);
    // What is not wanted any more is given up unless it is being built. (Giving up what is still wanted, even behind, only
    // has it asked for again: measured, that churn cost more than it saved.)
    for (const p of [...this.pending.values()]) if (p.stage!=='build' && !(gapToAnchors(anchors,p.tx,p.tz)<STAND) && !beyond.has(p.key) && away(p.tx,p.tz)>keep && etaTo(p.tx,p.tz,player)>40) this.cancel(p,'stale',player);
  }
  /** Sends for the sources of the country ahead, before its tiles are begun. */
  /** most: squares sent for at a time. */
  scout(player,now,most=20) {
    if (now-this.scoutAt<400) return;
    this.scoutAt=now;
    // Standing (arriving too), the heights of the country about are read one sheet at a time, behind all that is wanted sooner: a new
    // sheet takes seconds to read, and the first past the arrival would otherwise be asked for only as the player sets off at speed.
    if (Math.hypot(player.vx,player.vz)<3 && !this.sheeting) {
      const sheet=nextSheet(player,this.radius+1100,this.sheets);
      if (sheet) {rememberRecent(this.sheets,sheet.key,null,128);this.sheeting++;this.scouts.at(-1).postMessage({type:'sheet',sx:sheet.sx,sz:sheet.sz,origin:this.origin,epoch:this.epoch});}
    }
    // Where a ball comes down is sent for first: its squares (512 m, as scoutSquares) before the country about the player.
    const asked=[];
    for (const a of this.also ?? []) for (let bz=Math.floor((a.z-a.r)/512);bz<=Math.floor((a.z+a.r)/512);bz++) for (let bx=Math.floor((a.x-a.r)/512);bx<=Math.floor((a.x+a.r)/512);bx++) asked.push({key:`${bx},${bz}`,bx,bz});
    for (const next of [...asked,...scoutSquares(player,this.radius,this.pending.size?64:400)]) {
      if (this.scouting>=most*this.scouts.length) return;
      if (this.scouted.has(next.key)) continue;
      rememberRecent(this.scouted,next.key,null,256);
      this.scouting+=this.scouts.length;
      this.scouts.forEach((worker,i)=>worker.postMessage({type:'scout',part:this.scouts.length===1?'all':i?'land':'photos',
        bx:next.bx,bz:next.bz,origin:this.origin,epoch:this.epoch}));
    }
  }
  /** The road the player is driving, ahead of them ([[x,z],...] for arrival.js), thought about a few times a second. lanesNear: the game's lane index. */
  ahead(x,z,vx,vz) {
    const now=performance.now(),held=this.road;
    if (held && now-held.at<300 && Math.hypot(x-held.x,z-held.z)<30) return held.line;
    const speed=Math.hypot(vx,vz),line=this.lanesNear?roadAhead({nearest:this.lanesNear,byId:this.network.byId},{x,z,y:this.eye?.y ?? null,vx,vz},Math.min(2000,speed*36)):null;
    this.road={at:now,x,z,line};
    return line;
  }
  /** The most metres a second to go towards (dx,dz) from here, so that nothing has yet to appear close by (leash.js); Infinity nearly always.
   *  want: how fast they would go, if let. */
  pace(x,z,dx,dz,want=0) {
    if (this.quick || !this.stream?.active) return Infinity;
    const now=performance.now(),held=this.missing;
    if (!held || now-held.at>150 || Math.hypot(x-held.x,z-held.z)>8) {
      const list=[],reach=Math.min(this.radius,FARTHEST),n=v=>Math.floor(v/TILE);
      for (let tz=n(z-reach);tz<=n(z+reach);tz++) for (let tx=n(x-reach);tx<=n(x+reach);tx++) {
        const key=`${tx},${tz}`;
        // What a service does not give may never come, and what is being put in is as good as there.
        if (this.tiles.has(key) || this.failed.has(key) || gapTo(x,z,tx,tz)>=reach) continue;
        const p=this.pending.get(key);
        if (p?.stage==='done') continue;
        const left=p?.stage==='build' && p.build?Math.max(1,this.making-(now-p.build)/1000):undefined;
        list.push([tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE,left]);
      }
      this.missing={at:now,x,z,list};
    }
    const most=this.missing.list.length?paceTowards(x,z,dx,dz,this.missing.list,{every:this.making/this.workers.length,want}):Infinity;
    if (most<want) this.wish={at:now,vx:dx*want,vz:dz*want};
    return most;
  }
  /** Radians a second the line of travel is turning, smoothed. */
  turning(vx,vz) {
    const now=performance.now(),dt=(now-(this.heading?.at ?? now))/1000,speed=Math.hypot(vx,vz),angle=Math.atan2(vz,vx);
    const last=this.heading;
    let rate=last?.rate ?? 0;
    if (last && dt>.001 && dt<1 && speed>6 && last.speed>6) {
      let d=angle-last.angle;
      d-=Math.round(d/(2*Math.PI))*2*Math.PI;
      rate+=(Math.max(-.8,Math.min(.8,d/dt))-rate)*Math.min(1,dt*1.6);
    } else if (speed<=6) rate=0;
    this.heading={at:now,angle,speed,rate};
    return rate;
  }
  /**
   * Has a tile waited long enough for a source that does not answer? Then it is made of what is known, and marked.
   * A service that is known to be down need not be waited for again, tile by tile.
   */
  resigned(key,now) {
    const fail=this.failed.get(key),{vx=0,vz=0}=this.player ?? {};
    // Photographs never hold a tile (tile-source.js): their being down is no reason to give up waiting for the ground or the map.
    if (this.wire?.down?.some(host=>!/^(imagery|basemap)\./.test(host)) && (fail || Math.hypot(vx,vz)>26)) return true;
    return Boolean(fail && now-fail.since>LIMIT);
  }
  /** An awaited tile goes from its worker to another. The first gives it up only a moment later: by then the other
   *  has asked for the same photographs, or these requests would be broken off and begun again. race: it keeps it until one
   *  of the two begins to build. */
  handOn(job,worker,now,race=false) {
    const {key,tx,tz,way}=job;
    this.leaving.push({key,worker:job.worker,at:now,race});
    this.pending.set(key,{...job,worker,stage:'sent'});
    this.workers[worker].postMessage({type:'load',key,tx,tz,way,origin:this.origin,epoch:this.epoch,allow:this.resigned(key,now),stages:STAGED?2:0,arriving:this.quick});
  }
  /** Is this word of a tile from the worker it was taken from? Had that one made it meanwhile after all, the other can stop. */
  fromLeft(data,slot) {
    const i=this.leaving?.findIndex(l=>l.key===data.key && this.workers[l.worker]===slot) ?? -1;
    if (i<0 || !/^(stage|failed|tile)$/.test(data.type)) return false;
    const [left]=this.leaving.slice(i),other=this.pending.get(data.key);
    if (data.type==='stage' && !(left.race && data.stage==='build' && other?.worker>=0)) return true;
    this.leaving.splice(i,1);
    if (data.type==='failed') return true;
    if (data.type==='stage') { // it had its turn first after all
      this.workers[other.worker].postMessage({type:'cancel',key:data.key});
      other.worker=left.worker;
      return false;
    }
    if (other?.worker>=0) this.workers[other.worker].postMessage({type:'cancel',key:data.key});
    return false;
  }
  cancel(job,why='',player=null) {
    this.pending.delete(job.key);
    if (this.leaving?.length) this.leaving=this.leaving.filter(l=>l.key!==job.key || void this.workers[l.worker].postMessage({type:'cancel',key:l.key}));
    if (this.cancels.length<2000) this.cancels.push({key:job.key,stage:job.stage,way:job.way,ms:Math.round(performance.now()-job.at),why,
      gap:player?Math.round(gapTo(player.x,player.z,job.tx,job.tz)):null,eta:player?+etaTo(job.tx,job.tz,player).toFixed(1):null,at:Math.round(performance.now())});
    this.wasted=(this.wasted ?? 0)+1;
    this.workers[job.worker]?.postMessage({type:'cancel',key:job.key});
  }
  /** Where the player is and is going, for everyone that orders work by it. */
  tell(player) {
    const t=this.told,now=performance.now();
    player.owed=this.owed || Boolean(this.quick && this.awaited && this.patching);
    player.limit=this.quick?Infinity:atHand(this.pending.values(),player,this.toil);
    const same=t && (t.limit===player.limit || t.limit<Infinity && player.limit<Infinity && now-t.at<500) && Boolean(t.owed)===player.owed && (t.look ?? null)===(player.look ?? null) && Boolean(t.waited)===Boolean(player.waited);
    if (same && now-t.at<150 && Math.hypot(player.x-t.x,player.z-t.z)<40 && Math.hypot(player.vx-t.vx,player.vz-t.vz)<6 && Math.abs(player.turn-(t.turn ?? 0))<.05) return;
    if (same && now-t.at<2000 && Math.hypot(player.x-t.x,player.z-t.z)<12 && Math.hypot(player.vx-t.vx,player.vz-t.vz)<3) return;
    this.told={...player,at:now};
    for (const worker of [...this.workers,...this.distance,...this.scouts,this.net]) worker.postMessage({type:'player',player:{x:player.x,z:player.z,vx:player.vx,vz:player.vz,turn:player.turn,view:player.view,tight:player.tight,look:player.look ?? null,waited:Boolean(player.waited),owed:player.owed,limit:player.limit,road:player.road ?? null,deadlines:player.deadlines}});
  }

  receive(data,slot=null) {
    // For the tools: the scout's load (scout-stats.js), read as world.scoutLoad (world.stats() is the QA method).
    if (data.type==='scoutStats') {this.scoutLoad=data.stats;return;}
    // For the tools: what each worker decoded ([worker, kind, key, ms]).
    if (data.work?.decodes.length && this.decodes.length<40000) for (const d of data.work.decodes) this.decodes.push([data.work.worker,...d]);
    if (data.work && this.lags.length<20000) this.lags.push([data.work.worker,data.work.at,data.work.lag,data.type]);
    if (data.epoch!==this.epoch) return;
    if (data.mend) {this.mend.receive(data);return;}
    if (this.stages.receive(data)) return;
    if (data.type==='horizon') {this.onHorizon?.(data);return;}
    if (data.type==='sketch') {this.distant?.sketched?.(data);return;}
    if (data.type==='lanes') {this.laned?.(data);this.laned=null;return;}
    if (data.type==='scouted') {this.scouting--;return;}
    if (data.type==='sheeted') {this.sheeting--;return;}
    if (slot && this.fromLeft(data,slot)) return;
    const left=this.leaving?.findIndex(l=>l.race && l.key===data.key) ?? -1;
    if (left>=0 && (data.type!=='stage' || data.stage==='build')) { // the second worker has begun, or can not
      const [{worker}]=this.leaving.splice(left,1),p=this.pending.get(data.key);
      if (data.type==='failed' && p) {Object.assign(p,{worker,stage:'evidence'});return;}
      this.workers[worker].postMessage({type:'cancel',key:data.key});
    }
    if (data.type==='stage') {const p=this.pending.get(data.key);if (p) {p.stage=data.stage;p[data.stage]=performance.now();}return;}
    if (data.type==='failed') {
      if ((this.failedLog ??=[]).length<500) this.failedLog.push({key:data.key,at:Math.round(performance.now()),message:String(data.message).slice(0,200)});
      this.planned=0;
      this.pending.delete(data.key);
      const fail=this.failed.get(data.key) ?? {count:0};
      this.failed.set(data.key,{count:fail.count+1,at:performance.now(),since:fail.since ?? performance.now(),message:data.message});
      if (fail.count>2) console.warn('Tile failed',data.key,data.message);
      return;
    }
    if (data.type==='tile') {this.planned=0;this.queue.push(data);}
  }

  install(data) {
    const job=this.pending.get(data.key),began=performance.now(),lap=[];
    if (!job) return;
    this.pending.delete(data.key);
    // How long a tile takes here and now; the corridor is sized from it.
    if (job.worker>=0) this.latency+=(Math.min(20,(performance.now()-job.at)/1000)-this.latency)*.12;
    const {trace,meta}=data;
    if (job.worker>=0 && trace?.evidence && meta?.timing) this.making+=(Math.min(20,(trace.done-trace.evidence-(meta.timing.wait ?? 0))/1000)-this.making)*.12;
    if (job.worker>=0 && meta?.timing?.toil) this.toil+=(Math.min(20,meta.timing.toil/1000)-this.toil)*.25;
    this.failed.delete(data.key);
    if (this.focus) {
      (this.arrivals ??=[]).push(Math.round(gapTo(this.focus[0],this.focus[1],data.tx,data.tz)));
      if (this.arrivals.length>4096) this.arrivals.splice(0,1024);
    }
    if (!this.region) {
      this.region=data.region;
      this.ground.setRegion(data.region.epa?regionAt(this.origin.centerLat,this.origin.centerLon):data.region.biome);
    }
    const source={key:data.key,bounds:data.cover.bounds,cover:coverTexture(data.cover.data,data.cover.size)},group=new THREE.Group();
    group.matrixAutoUpdate=false;
    group.visible=false;
    for (const packet of data.meshes) {
      if (packet.folded && !packet.open) continue;
      const mesh=this.mesh(packet,source);
      if (mesh) group.add(mesh);
    }
    if (data.meta?.recreation?.rides?.length) installRides(group,data.meta.recreation.rides,this.materials.recBuild);
    const tile={...data,made:data,degraded:data.degraded ?? [],packets:data.meshes,group,source,shown:false};
    tile.fading=this.near.entries(tile);
    for (const id of this.destroyed) this.raze(tile,id);
    this.tiles.set(data.key,tile);
    syncMoorings(this,tile);
    for (const restore of this.restorers) restore(tile);
    this.stages.installed(tile,job);
    this.spillOver(tile,true);
    this.root.add(group);
    lap.push(performance.now());
    this.mergeLanes(tile);
    lap.push(performance.now());
    tile.trace={...data.trace,wanted:Math.round(performance.timeOrigin+(this.wantedAt.get(data.key) ?? job.at)),asked:Math.round(performance.timeOrigin+job.at),standing:Math.round(performance.timeOrigin+began),here:[]};
    this.wantedAt.delete(data.key);
    this.fresh=tile;
    const gap=this.focus?gapTo(this.focus[0],this.focus[1],tile.tx,tile.tz):0;
    if (!this.quick && gap<this.radius) this.late?.add(tile.key);
    if (!tile.waiting && (this.quick || this.reveal.at(tile,gap))) this.reveal.show(tile);
    // Where this tile's time went: in the worker (epoch ms) and here (ms: meshes, lanes, listeners).
    tile.trace.here.push(...lap.map((t,i)=>+(t-(i?lap[i-1]:began)).toFixed(1)));
    if (this.stream.firstControlMs!==null && this.stream.active) this.stream.installs.add(performance.now()-began);
  }

  mesh(packet,source) {
    const material=packet.material==='paint'?this.ground.paint:packet.material==='wear'?this.ground.wear:GROUND.has(packet.material)?this.ground.get(packet.material,source):this.materials[packet.material];
    if (!material) {
      this.missing ??=new Set();
      if (!this.missing.has(packet.material)) {this.missing.add(packet.material);console.warn('No material for',packet.material);}
      return null;
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(packet.position,3));
    if (packet.normal) g.setAttribute('normal',new THREE.BufferAttribute(packet.normal,3,packet.normal instanceof Int16Array || packet.normal instanceof Int8Array));
    if (packet.uv) g.setAttribute('uv',new THREE.BufferAttribute(packet.uv,2));
    if (packet.color) g.setAttribute('color',new THREE.BufferAttribute(packet.color,packet.colorSize ?? 3,!(packet.color instanceof Float32Array)));
    for (const [name,a] of Object.entries(packet.extra ?? {})) g.setAttribute(name,new THREE.BufferAttribute(a.array,a.itemSize,Boolean(a.normalized)));
    g.setIndex(new THREE.BufferAttribute(packet.far?FarIndex.of(packet):packet.index,1));
    const [x0,y0,z0,x1,y1,z1]=packet.bounds;
    g.boundingBox=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
    g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh=new THREE.Mesh(g,material);
    mesh.castShadow=Boolean(packet.castShadow);
    mesh.receiveShadow=packet.receiveShadow!==false;
    mesh.matrixAutoUpdate=false;
    g.attributes.position.onUpload(()=>{mesh.userData.sent=true;});
    mesh.userData.lod=packet.lod;
    mesh.userData.packet=packet;
    if (packet.far) this.farIndex.join(mesh,packet);
    mesh.renderOrder=ORDER[packet.material] ?? 0;
    this.together?.join(mesh);
    return mesh;
  }

  drop(key) {
    const tile=this.tiles.get(key);
    if (!tile) return;
    this.tiles.delete(key);
    this.late?.delete(key);
    this.spillOver(tile,false);
    this.root.remove(tile.group);
    tile.group.traverse(o=>o.geometry?.dispose());
    this.near.leave(tile);
    this.instancer?.remove(key);
    this.unmergeLanes(tile);
    // Ground just left is often wanted again: it is kept as it was made for a while.
    this.stages.dropped(tile);
    if (tile.epoch===this.epoch && !tile.degraded.length && this.stages.shelvable(tile)) {
      this.shelf.put(key,tile.tx,tile.tz,tile.made,weightOf(tile.made));
    }
    for (const f of this.listeners) f('remove',tile);
    this.ground.release(tile.source);
    tile.source.cover.dispose();
  }

  /** A better tile in the place of one that stands, within one frame (mend.js sees to it that nobody is looking). */
  exchange(tile,data) {
    const {key,tx,tz,shown}=tile;
    this.drop(key);
    this.pending.set(key,{key,tx,tz,worker:-1,at:performance.now(),stage:'build'});
    this.install(data);
    const fresh=this.tiles.get(key);
    if (shown && !fresh.shown) this.reveal.show(fresh);
  }
  /** A finished tile that is not wanted now, kept for when it is. */
  keep(data) {this.shelf.put(data.key,data.tx,data.tz,data,weightOf(data));}

  /** These tiles are made again from the start: a source they went without may have come back. */
  remake(keys) {
    for (const key of keys) {this.drop(key);this.failed.delete(key);}
    this.planned=0;
  }

  /** Where the player left things they may come back to at a key press: [{x,z}]. */
  setAnchors(list) {
    const old=this.anchors;
    if (list.length===old.length && list.every((a,i)=>Math.hypot(a.x-old[i].x,a.z-old[i].z)<40)) return;
    this.anchors=list.map(({x,z})=>({x,z}));
    this.shelf.settle(this.anchors,this.radius);
  }
  /** The player is about to be at x,z (a switch, a teleport): its ground is made ready first, all at once once nobody is looking. */
  summon(x,z) {
    this.summoned={x,z,at:performance.now(),ready:false};
    this.planned=0;
  }
  /** Is the ground about x,z still being made ready? Whoever hides the leap waits for it. */
  arriving(x,z) {
    const s=this.summoned;
    return Boolean(s && !s.ready && Math.hypot(s.x-x,s.z-z)<80);
  }
  rushing(x,z) {
    const s=this.summoned;
    return Boolean(s && !s.ready && Math.hypot(x-s.x,z-s.z)<80);
  }
  /** Behind the loading screen a burst of small packets can fit in one frame. */
  drain(player,budget) {
    const began=performance.now();
    do {
      if (this.fresh) {
        const tile=this.fresh,at=performance.now();
        this.fresh=null;
        if (this.tiles.get(tile.key)===tile) for (const f of this.listeners) f('add',tile);
        tile.trace.here.push(+(performance.now()-at).toFixed(1));
      } else if (this.queue.length) {
        let first=0,least=Infinity;
        for (let i=0;i<this.queue.length;i++) {
          const q=this.queue[i],eta=etaTo(q.tx,q.tz,player);
          if (eta<least) {first=i;least=eta;}
        }
        this.install(this.queue.splice(first,1)[0]);
      } else break;
    } while (performance.now()-began<budget);
  }
  /** Behind the cover of a leap: install and show what is at hand, as much as a frame allows. */
  rush(player) {
    const s=this.summoned;
    this.drain(player,RUSH);
    for (const tile of this.tiles.values()) if (!tile.shown && gapTo(s.x,s.z,tile.tx,tile.tz)<this.radius+70) this.reveal.show(tile);
    // Ready: nothing at hand is left to put in, and what could not be is not near.
    const near=[...this.needed(s.x,s.z)].filter(k=>{const [tx,tz]=k.split(',').map(Number);return gapTo(s.x,s.z,tx,tz)<150;});
    s.ready=!this.fresh && !this.queue.some(q=>gapTo(s.x,s.z,q.tx,q.tz)<this.radius) && ![...this.pending.values()].some(p=>p.worker<0) && !this.near.wanted &&
      near.every(k=>this.tiles.get(k)?.shown || (this.failed.get(k)?.count ?? 0)>2);
  }

  mergeLanes(tile) {
    const {lanes=[],links=[]}=tile.meta,{byId}=this.network,open=this.openLanes,own=[...lanes,...links];
    for (const lane of own) {
      lane.drawn ??=lane.points; // as made: a tile may come back from the shelf
      lane.points=lane.drawn.map(([x,z,y])=>[x,y ?? NaN,z]);
      lane.next=[];
      lane.control ??='none';
      lane.tile=tile.key;
      lane.gone=false;
      byId.set(lane.id,lane);
      if (lane.from) this.hook(lane);
    }
    tile.laneIds=own.map(l=>l.id);
    // Links may arrive before or after the lanes they join.
    const met=new Set();
    for (const id of tile.laneIds) {if (this.joints.has(id)) met.add(id);for (const k of this.ends.get(id) ?? []) met.add(k);}
    for (const link of [...met].map(id=>this.joints.get(id)).sort((a,b)=>a.nth-b.nth)) {
      const from=byId.get(link.from);
      if (from && !from.next.includes(link.id)) from.next.push(link.id);
      link.next=byId.has(link.to)?[link.to]:[];
    }
    tile.walks=(tile.meta.walks ?? []).map(line=>({points:line.map(([x,z])=>[x,NaN,z])})).filter(q=>q.points.length>1);
    this.network.walks=[...this.network.walks,...tile.walks];
    this.network.lanes=[...byId.values()];
    this.network.version++;
    // Heights come from whichever tile covers each point; only a bridge's own lanes use its deck. What lies in a tile
    // that is not here is done when it comes: the whole network need not be gone through for each tile.
    for (const line of [...own,...tile.walks]) for (const p of line.points) if (Number.isNaN(p[1])) {
      const key=`${Math.floor(p[0]/TILE)},${Math.floor(p[2]/TILE)}`,there=this.tiles.get(key);
      if (there) {
        const hit=sampleSurface(there,p[0],p[2],Infinity,.6,line.level?null:'deck');
        if (hit) p[1]=hit.y;
      } else if (open.has(key)) open.get(key).add(line);
      else open.set(key,new Set([line]));
    }
    for (const line of open.get(tile.key) ?? []) if (!line.gone) for (const p of line.points) if (Number.isNaN(p[1]) && Math.floor(p[0]/TILE)===tile.tx && Math.floor(p[2]/TILE)===tile.tz) {
      const hit=sampleSurface(tile,p[0],p[2],Infinity,.6,line.level?null:'deck');
      if (hit) p[1]=hit.y;
    }
    open.delete(tile.key);
  }

  /** A link is found by its own id and by the lanes it joins; nth: its turn among all of them. */
  hook(link) {
    link.nth=this.joints.get(link.id)?.nth ?? ++this.linked;
    this.unhook(link.id);
    this.joints.set(link.id,link);
    for (const id of [link.from,link.to]) {const set=this.ends.get(id);if (set) set.add(link.id);else this.ends.set(id,new Set([link.id]));}
  }
  unhook(link) {
    const l=this.joints.get(link);
    if (!l) return;
    this.joints.delete(link);
    for (const id of [l.from,l.to]) {const set=this.ends.get(id);if (set?.delete(link) && !set.size) this.ends.delete(id);}
  }
  /** A line that has gone waits for no ground. */
  forget(line) {
    line.gone=true;
    for (const p of line.points) if (Number.isNaN(p[1])) {
      const key=`${Math.floor(p[0]/TILE)},${Math.floor(p[2]/TILE)}`,set=this.openLanes.get(key);
      if (set?.delete(line) && !set.size) this.openLanes.delete(key);
    }
  }
  unmergeLanes(tile) {
    const {byId}=this.network,gone=new Set(tile.laneIds ?? []),led=new Set();
    for (const id of gone) {
      const lane=byId.get(id);
      if (!lane || lane.tile!==tile.key) {gone.delete(id);continue;}
      this.forget(lane);
      // Who led there: the lane a link began at, and the links that ended at a lane.
      const link=this.joints.get(id);
      if (link) led.add(link.from);
      for (const k of this.ends.get(id) ?? []) led.add(k);
      byId.delete(id);
      this.unhook(id);
    }
    for (const id of led) {const lane=byId.get(id);if (lane?.next.some(n=>gone.has(n))) lane.next=lane.next.filter(n=>!gone.has(n));}
    const walks=new Set(tile.walks);
    for (const walk of walks) this.forget(walk);
    this.network.walks=this.network.walks.filter(w=>!walks.has(w));
    this.network.lanes=[...byId.values()];
    this.network.version++;
  }

  /** Keys of every tile that belongs around a point. */
  needed(x,z) {
    const keys=new Set(),r=this.radius;
    for (let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++) for (let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++) if (gapTo(x,z,tx,tz)<=r) keys.add(`${tx},${tz}`);
    return keys;
  }

  /**
   * What is really happening to the tiles around a point. share runs 0..1 and never overstates: waiting 0,
   * sources arriving, sources here, being built, standing. slow names services that are keeping it waiting.
   */
  progress(x=0,z=0,keys=null) {
    const now=performance.now(),tiles=[];
    let sum=0,done=0,failed=0;
    for (const key of keys ?? this.needed(x,z)) {
      const [tx,tz]=key.split(',').map(Number),p=this.pending.get(key),ready=p && this.queue.some(q=>q.key===key),lost=(this.failed.get(key)?.count ?? 0)>3;
      const stage=this.tiles.has(key)?'done':ready?'ready':p?STAGES[p.stage] ?? 'waiting':lost?'failed':'waiting';
      const share=SHARE[stage]+(p?.[p.stage] && stage==='arriving'?Math.min(.25,(now-p[p.stage])/1000*.04):0);
      sum+=share;done+=stage==='done';failed+=stage==='failed';
      tiles.push({key,tx,tz,stage,share});
    }
    const slow=(this.wire?.waiting ?? []).filter(([,,,rest])=>rest>0).map(([host])=>SERVICES.find(([test])=>test.test(host))?.[1] ?? host);
    return {tiles,total:tiles.length,done,failed,share:tiles.length?sum/tiles.length:0,slow:[...new Set(slow)],bytes:this.wire?.bytes ?? 0};
  }

  /** Water here: {y, depth, kind, flowX, flowZ, pool} or null. */
  waterAt(x,z) {return this.water.waterAt(x,z);}
  tileAt(x,z) {return this.tiles.get(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`) ?? null;}
  /** Something to stand on is known here, whether or not its tile is finished. */
  ready(x,z) {return Boolean(this.tileAt(x,z) || this.distant?.heightAt(x,z)!=null);}
  grassGround(x,z) {
    const tile=this.tileAt(x,z);
    return tile?grassGround(tile,x,z):this.distantGround(x,z)?.surface==='ground';
  }
  groundAt(x,z,yHint) {
    const tile=this.tileAt(x,z);
    if (!tile) return this.distantGround(x,z);
    const hit=sampleSurface(tile,x,z,yHint);
    if (hit) hit.surface=FINISH[Math.round(hit.finish)] ?? SURFACE[hit.surface] ?? hit.surface;
    return hit;
  }
  /** The surface as meshed, by its material: for tools/look. */
  rawSurface(tile,x,z,yHint) {return sampleSurface(tile,x,z,yHint);}
  /** The far terrain, where the tile is still being made. */
  distantGround(x,z) {
    const y=this.distant?.heightAt(x,z);
    if (y==null) return null;
    const a=this.distant.heightAt(x+4,z) ?? y,b=this.distant.heightAt(x,z+4) ?? y,l=Math.hypot(a-y,4,b-y);
    return {y,nx:(y-a)/l,ny:4/l,nz:(y-b)/l,surface:'ground',provisional:true};
  }

  /** Casters changed only inside a sphere: the outer shadow maps are redrawn for it only where they are read (render/sun.js). */
  castersNear(x,y,z,r) {if (this.castersDirty!==true) (this.castersDirty ||= []).push(x,y,z,r);}

  /** Takes a destructible thing out of the world: its triangles, colliders and fittings. */
  destroy(id) {
    if (!id || this.destroyed.has(id)) return false;
    this.destroyed.add(id);
    if (this.destroyed.size>8192) this.destroyed.delete(this.destroyed.values().next().value);
    let hit=false;
    for (const tile of this.tiles.values()) hit=this.raze(tile,id) || hit;
    // A felled tree may already be falling: hiding what is gone changes nothing.
    if (id.startsWith('t:')) hit=this.plants?.hide(id) || hit;
    this.castersDirty=true;
    return hit;
  }
  raze(tile,id) {
    if (!tile.parts) {
      tile.parts=new Map();
      const add=(key,item)=>{if (!tile.parts.has(key)) tile.parts.set(key,[]);tile.parts.get(key).push(item);};
      for (const packet of tile.packets) for (const p of packet.parts ?? []) add(p.id,{packet,start:p.start,count:p.count});
      for (const collider of tile.colliders) if (collider.id) add(collider.id,{collider});
    }
    const list=tile.parts.get(id);
    if (!list) return false;
    const meshes=new Map(tile.group.children.map(m=>[m.userData.packet,m]));
    for (const {packet,start,count,collider} of list) {
      if (packet) packet.touched=true;
      if (collider) {
        collider.gone=true;
        if (collider.type==='prism') this.instancer?.hideWithin(tile.key,collider);
        continue;
      }
      packet.index.fill(packet.index[start],start,start+count);
      const attribute=meshes.get(packet)?.geometry.index;
      if (attribute) {attribute.addUpdateRange(start,count);attribute.needsUpdate=true;}
    }
    return true;
  }

  /** Fine grass samples have their own class lattice, independent of the coarser tint. */
  grassClass(x,z) {
    const tile=this.tileAt(x,z);
    return tile?this.ground.coverAt(tile.cover,x,z,this.region?.arid,true) ?? 0:0;
  }

  /** What grows at a point: {tint:[r,g,b] linear, class} in the grass kit's classes, or null off open ground. */
  coverAt(x,z) {
    const tile=this.tileAt(x,z);
    if (!tile) return null;
    return this.ground.coverAt(tile.cover,x,z,this.region?.arid);
  }

  /** Colliders that overhang their tile are known to every tile they reach. */
  spillOver(tile,add) {
    const [w,n,e,s]=tile.bounds;
    if (add) {
      tile.known=tile.colliders.length;
      tile.over=tile.colliders.filter(c=>{const b=boxed(c);return b[0]<w || b[1]<n || b[2]>e || b[3]>s;});
    }
    for (const c of tile.over) for (let tz=Math.floor(c.box[1]/TILE);tz<=Math.floor(c.box[3]/TILE);tz++) for (let tx=Math.floor(c.box[0]/TILE);tx<=Math.floor(c.box[2]/TILE);tx++) {
      if (tx===tile.tx && tz===tile.tz) continue;
      const key=`${tx},${tz}`,set=this.spill.get(key),there=this.tiles.get(key);
      if (Boolean(set?.has(c))===add) continue;
      if (there) there.grid=null;
      if (add) {if (set) set.add(c);else this.spill.set(key,new Set([c]));}
      else {set.delete(c);if (!set.size) this.spill.delete(key);}
    }
  }
  /** Colliders whose boxes meet the square of half-side r about x,z. tight: look only in the cells that square covers (each
   *  collider is filed in every cell its box covers, so the same set is found, in another order); for callers to whom the
   *  order is nothing, as many as a parking deck holds in the cells about. tight 'car': of a made tile only its cars, from the
   *  grid's cars filed again in cells of 4 m (the same cars, where a deck stacks a hundred to a cell of the grid); where no
   *  tile is made yet, everything, as without. */
  colliders(x,z,r,tight=false) {
    const out=[],x0=x-r,x1=x+r,z0=z-r,z1=z+r,mark=++marks;
    const take=list=>{
      for (const c of list) {
        if (c.mark===mark) continue;
        c.mark=mark;
        const b=c.box;
        if (b[0]<x1 && b[2]>x0 && b[1]<z1 && b[3]>z0) out.push(c);
      }
    };
    for (let tz=Math.floor(z0/TILE);tz<=Math.floor(z1/TILE);tz++) for (let tx=Math.floor(x0/TILE);tx<=Math.floor(x1/TILE);tx++) {
      const key=`${tx},${tz}`,tile=this.tiles.get(key);
      if (!tile) {
        const spill=this.spill.get(key);
        if (spill) take(spill);
        const far=this.distant?.collidersIn(tx,tz);
        if (far) take(far);
        continue;
      }
      // What was put there since it was installed (rubble) may reach over the edge too.
      if (tile.colliders.length!==tile.known) this.spillOver(tile,true);
      const grid=tile.grid ??=tile.filed=refiled(tile.filed,tile.colliders,this.spill.get(key),tile.bounds),[w,n]=tile.bounds;
      if (tight==='car') {
        const cars=grid.cars ??=carGrid(grid,tile.bounds);
        for (let j=fine(z0-n);j<=fine(z1-n);j++) for (let i=fine(x0-w);i<=fine(x1-w);i++) {const bin=cars.get(j*FINE_N+i);if (bin) take(bin);}
        continue;
      }
      const j0=tight?cell(z0-n):Math.max(0,Math.floor((z0-n)/16)-1),j1=tight?cell(z1-n):Math.min(15,Math.floor((z1-n)/16)+1),
        i0=tight?cell(x0-w):Math.max(0,Math.floor((x0-w)/16)-1),i1=tight?cell(x1-w):Math.min(15,Math.floor((x1-w)/16)+1);
      for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {const bin=grid[j*16+i];if (bin) take(bin);}
    }
    return out;
  }

  /** A hit that may destroy something. Props and parked cars fall; buildings and trees hold. */
  damage(hit) {
    const c=hit.collider;
    if (!c || c.gone || !(c.kind in TOUGHNESS)) return false;
    c.health=(c.health ?? TOUGHNESS[c.kind])-(hit.amount ?? 1);
    if (c.health>0) return false;
    c.gone=true;
    if (c.instance) this.instancer?.hide(c.instance.kind,c.x,c.z);
    return true;
  }

  mapData() {
    return {water:[...this.tiles.values()].flatMap(t=>t.map.water),buildings:[...this.tiles.values()].flatMap(t=>t.map.buildings),lanes:this.network.lanes};
  }

  stats() {
    const timing={};
    for (const t of this.tiles.values()) for (const [k,v] of Object.entries(t.meta.timing)) (timing[k] ??=[]).push(v);
    return {stream:{...this.stream.report(),current:this.focus?coverage(this):null},scout:this.scoutLoad,restarts:this.generation.restarts,tiles:this.tiles.size,pending:this.pending.size,failed:[...this.failed].map(([k,f])=>[k,f.message]),
      timing:Object.fromEntries(Object.entries(timing).map(([k,v])=>[k,typeof v[0]==='number'?Math.round(v.reduce((a,b)=>a+b,0)/v.length):v.slice(0,2)])),
      lanes:this.network.lanes.length};
  }
}

/** Bytes of a tile's arrays. */
function weightOf({meshes,instances,index,solid,cover}) {
  const size=a=>a?.byteLength ?? 0;
  let n=size(index?.starts)+size(index?.data)+size(solid?.starts)+size(solid?.data)+size(cover?.data);
  for (const m of meshes) {
    n+=size(m.position)+size(m.normal)+size(m.uv)+size(m.color)+size(m.index)+size(m.far);
    for (const a of Object.values(m.extra ?? {})) n+=size(a.array);
    if (m.folded) n+=foldedBytes(m.folded);
  }
  for (const p of instances) n+=size(p.data);
  return n;
}
/** A grid's cars filed again by cells of FINE m (FINE_N a side), made from the grid's own bins: it is thrown away with them. */
const FINE=4,FINE_N=64,fine=v=>Math.max(0,Math.min(FINE_N-1,Math.floor(v/FINE)));
function carGrid(grid,[w,n]) {
  const out=new Map(),seen=new Set();
  for (const bin of grid) if (bin) for (const c of bin) {
    if (c.kind!=='car' || seen.has(c)) continue;
    seen.add(c);
    const b=c.box;
    for (let j=fine(b[1]-n);j<=fine(b[3]-n);j++) for (let i=fine(b[0]-w);i<=fine(b[2]-w);i++) {const k=j*FINE_N+i,list=out.get(k);if (list) list.push(c);else out.set(k,[c]);}
  }
  return out;
}
let marks=0;
