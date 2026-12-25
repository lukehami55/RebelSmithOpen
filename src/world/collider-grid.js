// A tile's colliders filed by cells of 16 m. A blast adds rubble and takes parts away many times a second, and a tile holds thousands:
// a grid that is asked for again is brought up to date where something changed instead of being made anew.
const boxOf=c=>c.type==='cylinder'?[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]:c.ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
export const boxed=c=>c.box ??=boxOf(c);
/** The cell of a grid at an offset into its tile, kept on the grid. */
export const cell=v=>Math.max(0,Math.min(15,Math.floor(v/16)));

const MANY=200;
const cellsOf=(b,[w,n],visit)=>{const i1=cell(b[2]-w),j1=cell(b[3]-n);for (let j=cell(b[1]-n);j<=j1;j++) for (let i=cell(b[0]-w);i<=i1;i++) visit(j*16+i);};

/** 256 bins (or null): in each the tile's own colliders in their order, then those of other tiles that reach in. */
export function colliderGrid(colliders,spill,bounds) {
  const grid=new Array(256).fill(null),own=grid.own=new Uint16Array(256);
  for (const c of colliders) cellsOf(boxed(c),bounds,k=>{(grid[k] ??=[]).push(c);own[k]++;});
  grid.list=colliders.slice();grid.boxes=colliders.map(c=>c.box);
  spread(grid,spill,bounds);
  return grid;
}
function spread(grid,spill,bounds) {
  grid.spill=spill?[...spill]:[];
  for (const c of grid.spill) cellsOf(boxed(c),bounds,k=>(grid[k] ??=[]).push(c));
}
/** The grid as colliderGrid would make it now, from the one made before for this tile (used up), or null. */
export function refiled(old,colliders,spill,bounds) {
  if (!old) return colliderGrid(colliders,spill,bounds);
  const {list,boxes,own}=old,gone=[],still=[];
  let at=0;
  for (let i=0;i<list.length;i++) {
    if (list[i]!==colliders[at]) {gone.push(i);if (gone.length>MANY) break;continue;}
    // One whose box was made again stands elsewhere.
    if (boxes[i]!==list[i].box) return colliderGrid(colliders,spill,bounds);
    at++;
  }
  if (gone.length>MANY || colliders.length-at>MANY) return colliderGrid(colliders,spill,bounds);
  let same=old.spill.length===(spill?.size ?? 0),q=0;
  if (same && spill) for (const c of spill) if (old.spill[q++]!==c) {same=false;break;}
  if (!same) for (const c of old.spill) cellsOf(c.box,bounds,k=>{if (old[k].length>own[k]) old[k].length=own[k];});
  for (const i of gone) cellsOf(boxes[i],bounds,k=>{old[k].splice(old[k].indexOf(list[i]),1);own[k]--;});
  for (let i=at;i<colliders.length;i++) {const c=colliders[i];cellsOf(boxed(c),bounds,k=>{(old[k] ??=[]).splice(own[k]++,0,c);});}
  if (!same) spread(old,spill,bounds);
  if (gone.length || at<colliders.length) {old.list=colliders.slice();old.boxes=colliders.map(c=>c.box);}
  old.cars=null;
  return old;
}
