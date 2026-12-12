// Parking structures: the common open-deck, two-bay continuous ramp. Each bay's floor rises half a storey along the
// building; the end bays are flat and turn a car onto the other bay, so one lap climbs one storey and every deck
// connects to the street door. Pure: a footprint frame and heights in, a plain recipe out.

export const SPANDREL=1.07,SLAB=.3,PITCH=2.7,DEPTH=5.3;
const END=7,BAY=8.4,MIN_LENGTH=40,MIN_WIDTH=30;

// The stair core occupies the first six metres of the street wall. Let the
// entry slide along that wall and narrow before it clips the core or column.
function streetDoor(u,lo,hi,target) {
  const a=lo+6.4,b=hi-.85,width=Math.min(7,b-a);
  return {u,v:Math.max(a+width/2,Math.min(b-width/2,target)),width,end:0};
}

/**
 * local: footprint ring in a frame (u along, v across); levels: decks under the roof (0 = guess); height: mapped metres (0 unknown).
 * -> null when no ramped deck fits (the building stays a plain shell), else
 * {swap, u0,u1,v0,v1, fh, levels, end, bays:[{v0,v1,up}], cores:[[u0,v0,u1,v1]], columns:[[u,v]], entrance:{u,v,width}}; the door is at u0,
 * the end whose deck is on the ground.
 * Heights are relative to the ground floor: y(bay,k,u).
 */
export function planGarage(local,{levels=0,height=0,floor=0}={}) {
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [u,v] of local) {u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  // Bays run the long way.
  const swap=v1-v0>u1-u0;
  if (swap) [u0,u1,v0,v1]=[v0,v1,-u1,-u0];
  const L=u1-u0,W=v1-v0;
  if (L<MIN_LENGTH || W<MIN_WIDTH) return null;
  const {n,fh:usual}=storeys({levels,height,area:W*L}),fh=floor || usual;
  // Bays across in pairs, each its aisle between two rows: one pair turns into the next at the ends, so every bay climbs.
  const n2=Math.max(2,2*Math.round(W/34)),M=W/n2,bays=Array.from({length:n2},(_,b)=>({v0:v0+b*M,v1:v0+(b+1)*M,up:b%2?-1:1}));
  const end=Math.min(END+1.5,Math.max(6.4,(L-2*END)*.04+END)),run=L-2*end;
  // Half a storey over the sloped run: no steeper than 1 in 15 where cars park.
  if (fh/2/run>.067) return null;
  const cores=[[u0,v0,u0+5,v0+6],[u1-5,v1-6,u1,v1]];
  const columns=[];
  const spans=Math.max(1,Math.round(run/BAY));
  for (let i=0;i<=spans;i++) for (let b=0;b<=n2;b++) columns.push([u0+end+run*i/spans,v0+b*M]);
  for (const u of [u0,u1]) for (let b=1;b<n2;b++) columns.push([u,v0+b*M]);
  const entrance=streetDoor(u0,v0,bays[0].v1,v0+M/2);
  return {swap,u0,u1,v0,v1,L,W,fh,levels:n,end,run,bays,cores,columns,entrance,spans};
}

/**
 * A garage too small or too short for the two-bay ramp: level decks one over another (its ramps are the speed ramps inside,
 * not built). Rows of stalls along the long way, each on an aisle. null where not even one aisle and a row fit.
 * -> {flat:true, swap, u0,u1,v0,v1, fh, levels, rows:[{v,fv}], stalls(k): [{u,v,fv,k}], core:[u0,v0,u1,v1]}
 */
export function planFlat(local,{levels=0,height=0}={}) {
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [u,v] of local) {u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const swap=v1-v0>u1-u0;
  if (swap) [u0,u1,v0,v1]=[v0,v1,-u1,-u0];
  const L=u1-u0,W=v1-v0;
  if (L<FLAT_LENGTH || W<FLAT_WIDTH) return null;
  const {n,fh}=storeys({levels,height,area:W*L});
  // Back-to-back pairs of rows, each row on its aisle; a last single row on its own aisle where room is left.
  const rows=[];
  let v=v0+.2;
  while (v+DEPTH*2+AISLE<=v1-.2+1e-6) {rows.push({v:v+DEPTH/2,fv:-1},{v:v+DEPTH*1.5+AISLE,fv:1});v+=DEPTH*2+AISLE;}
  if (v+DEPTH+AISLE<=v1-.2+1e-6) rows.push({v:v+DEPTH/2,fv:-1});
  const core=[u0,v0,u0+5,v0+6],turn=AISLE+.5;
  const aisles=rows.map(r=>r.v-r.fv*(DEPTH+AISLE)/2),mid=(v0+v1)/2;
  const target=aisles.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0] ?? mid;
  return {flat:true,swap,u0,u1,v0,v1,L,W,fh,levels:n,rows,core,turn,entrance:streetDoor(u0,v0,v1,target)};
}
const FLAT_LENGTH=24,FLAT_WIDTH=12,AISLE=6.2;
/** Stalls of deck k of a flat garage: rows along u, clear of the turning aisles at both ends. */
export function flatStalls(g,k) {
  const a=g.u0+g.turn,z=g.u1-g.turn,count=Math.max(0,Math.floor((z-a)/PITCH)),start=(a+z)/2-count*PITCH/2,out=[];
  for (const r of g.rows) for (let i=0;i<count;i++) {
    const u=start+(i+.5)*PITCH;
    if (u-PITCH/2<g.core[2]+.4 && r.v-DEPTH/2<g.core[3]+.4) continue;
    out.push({u,v:r.v,fu:0,fv:r.fv,k});
  }
  return out;
}

/** Storeys and storey height of a garage: the mapped count, else the height over a usual floor, else the size. */
export function storeys({levels=0,height=0,area=0}) {
  const deck=height>4?height-SPANDREL:0,n=Math.max(2,Math.min(9,levels || (deck?Math.round(deck/3.1):area>2600?4:3)));
  return {n,fh:deck?Math.max(2.9,Math.min(3.5,deck/n)):3.1};
}
/** How tall a garage stands over its floor, as its decks are built: the horizon draws it so too. b: {levels,height,area}. */
export function garageTop(b) {
  const {n,fh}=storeys(b);
  return n*fh+SPANDREL;
}

/** Floor height of bay b on its k-th lap at u (relative to the ground floor). Bay 0 climbs along +u, bay 1 back. */
export function rampY(g,b,k,u) {
  const t=Math.max(0,Math.min(1,(u-g.u0-g.end)/g.run));
  return (k+(b%2?.5+(1-t)*.5:t*.5))*g.fh;
}
/** Flat end bays: at u0 at whole storeys, at u1 at halves. */
export const endY=(g,atEnd,k)=>(k+(atEnd?.5:0))*g.fh;

/** Stalls of one deck strip along a bay edge: [{u,v,fu,fv,b,k}] centres; fv points into the stall (away from the aisle). */
export function bayStalls(g,b,k) {
  const bay=g.bays[b],out=[],a=g.u0+g.end+.4,z=g.u1-g.end-.4,count=Math.floor((z-a)/PITCH),start=(a+z)/2-count*PITCH/2;
  // Under the first lap of the second bay the ground deck is too low to stand in: it is walled off there.
  const reach=b%2 && k<0?groundReach(g):Infinity;
  for (const [side,v] of [[-1,bay.v0+DEPTH/2+.2],[1,bay.v1-DEPTH/2-.2]]) for (let i=0;i<count;i++) {
    const u=start+(i+.5)*PITCH;
    if (u>reach-PITCH/2) continue;
    out.push({u,v,fu:0,fv:side,b,k});
  }
  return out;
}
/** How far along the ground deck of the second bay a car still has headroom under its first lap. */
export function groundReach(g) {
  for (let u=g.u0+g.end;u<g.u1;u+=.5) if (rampY(g,1,0,u)-SLAB<2.4) return u;
  return g.u1;
}
