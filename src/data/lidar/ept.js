// Entwine octree: which nodes overlap a tile, and which of those are worth their bytes.
import {sharedRead} from '../requests.js';
import {netFetch,RANK} from '../net.js';

const MAX_DEPTH=14;
/** Coarsest node worth reading: wider nodes spend nearly all their bytes outside the tile. */
const MAX_NODE=850;
/** A continued subtree this narrow is taken as one node; its size is judged from its parent's, saving a request. */
const LEAF_NODE=140;

export function nodeBox([cx,cy,,width],d,i,j) {
  const side=width/2**d,x=cx+i*side,y=cy+j*side;
  return [x,y,x+side,y+side];
}
const overlaps=(a,b)=>a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];

/** The subtree files to read first: the keys at the project's hierarchy step that can hold this ground. */
export function subtreeGuesses({cube,step},box,zRange) {
  const side=cube[3]/2**step,out=new Set();
  const span=(low,high,start)=>[Math.floor((low-start)/side),Math.floor((high-start)/side)];
  const [i0,i1]=span(box[0],box[2],cube[0]),[j0,j1]=span(box[1],box[3],cube[1]);
  for (const [low,high] of zRange) {
    const [k0,k1]=span(low,high,cube[2]);
    for (let k=k0;k<=k1;k++) for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      if (Math.min(i,j,k)>=0 && Math.max(i,j,k)<2**step) out.add(`${step}-${i}-${j}-${k}`);
    }
  }
  return [...out];
}

/**
 * Nodes overlapping `box` (Mercator) as [{key,depth,count,box}]. `read(key)` resolves to a hierarchy object, or null
 * when that file does not exist. `kx` is Mercator metres per ground metre.
 */
export async function walkHierarchy(project,box,kx,read,{zRange,maxDepth=MAX_DEPTH}={}) {
  const {cube,step}=project,found=[];
  const width=d=>cube[3]/2**d/kx;
  async function descend(hierarchy,d,i,j,k,parent=0) {
    const rect=nodeBox(cube,d,i,j);
    if (!overlaps(rect,box)) return;
    const key=`${d}-${i}-${j}-${k}`,low=cube[2]+k*cube[3]/2**d,z=[low,low+cube[3]/2**d];
    let count=hierarchy[key];
    if (count===undefined) return;
    if (count===-1 && parent>0 && width(d)<=LEAF_NODE) {
      found.push({key,depth:d,count:parent,box:rect,z,guess:true});
      return;
    }
    if (count===-1) {
      hierarchy=await read(key);
      count=hierarchy?.[key];
      if (!(count>=0)) return;
    }
    if (width(d)<=MAX_NODE && count>0) found.push({key,depth:d,count,box:rect,z});
    if (d>=maxDepth) return;
    const jobs=[];
    for (let q=0;q<8;q++) jobs.push(descend(hierarchy,d+1,2*i+(q&1),2*j+(q>>1&1),2*k+(q>>2),count));
    await Promise.all(jobs);
  }
  // Start at the hierarchy step when the nodes above it are too wide to be useful anyway.
  if (step && zRange && width(step-1)>MAX_NODE) {
    const keys=subtreeGuesses(project,box,zRange);
    const files=await Promise.all(keys.map(read));
    await Promise.all(files.map((file,n)=>file && descend(file,...keys[n].split('-').map(Number))));
    if (found.length) return order(found);
  }
  const root=await read('0-0-0-0');
  if (root) await descend(root,0,0,0,0);
  return order(found);
}
const order=nodes=>nodes.sort((a,b)=>a.depth-b.depth || (a.key<b.key?-1:1));

/**
 * Choose nodes by usefulness per byte. The tile is split in cells; point density there has diminishing worth, so a
 * dense project stops early and a sparse one is read in full. Coordinates are Mercator; densities are per ground m2.
 * The choice ignores what is cached, so a tile's result does not depend on which tiles came before it.
 * `ground` gives the bare earth in file units at a Mercator point: on a slope a node fills only part of its square.
 */
export function selectNodes(nodes,box,kx,{maxBytes,bytesPerPoint=8,ground=null,cells=16,gain=.026}) {
  const [w,s,e,n]=box,dx=(e-w)/cells,dy=(n-s)/cells;
  const density=new Float64Array(cells*cells);
  const earth=ground && Float64Array.from(density,(_,c)=>ground(w+(c%cells+.5)*dx,s+(Math.floor(c/cells)+.5)*dy));
  const presence=(node,c)=>{
    if (!earth || !node.z || !Number.isFinite(earth[c])) return 1;
    const [low,high]=node.z,h=earth[c];
    return h>=low-1 && h<high?1:h+20>low && h<high?.2:0;
  };
  const candidates=nodes.map(node=>{
    const [a,b,c,d]=node.box,cover=[];
    for (let j=Math.max(0,Math.floor((b-s)/dy));j<Math.min(cells,(d-s)/dy);j++) {
      for (let i=Math.max(0,Math.floor((a-w)/dx));i<Math.min(cells,(c-w)/dx);i++) {
        const fx=(Math.min(c,w+(i+1)*dx)-Math.max(a,w+i*dx))/dx,fy=(Math.min(d,s+(j+1)*dy)-Math.max(b,s+j*dy))/dy;
        if (fx>0 && fy>0) cover.push(j*cells+i,fx*fy);
      }
    }
    let occupied=0,all=0;
    const seen=cover.map((v,q)=>q%2?v*presence(node,cover[q-1]):v);
    for (let q=1;q<cover.length;q+=2) {all+=cover[q];occupied+=seen[q];}
    // A node none of the sampled ground passes through is in other units, or above it: assume it is even.
    if (occupied>.01) for (let q=0;q<cover.length;q++) cover[q]=seen[q];
    return {node,cover,density:node.count/((c-a)*(d-b)/kx/kx)*(occupied>.01?Math.min(4,all/occupied):1),bytes:node.count*bytesPerPoint};
  });
  // Most of the worth is in having any points at all, the rest in resolving single crowns.
  const worth=d=>.65*Math.exp(-d/.35)+.35*Math.exp(-d/1.3);
  const utility=({cover,density:add})=>{
    let sum=0;
    for (let q=0;q<cover.length;q+=2) sum+=worth(density[cover[q]])-worth(density[cover[q]]+add*cover[q+1]);
    return sum/density.length;
  };
  const take=candidate=>{
    for (let q=0;q<candidate.cover.length;q+=2) density[candidate.cover[q]]+=candidate.density*candidate.cover[q+1];
    chosen.push(candidate.node);
  };
  const chosen=[];
  const rest=candidates;
  let bytes=0;
  while (rest.length) {
    let best=-1,bestRate=0;
    for (let q=0;q<rest.length;q++) {
      const rate=utility(rest[q])/rest[q].bytes;
      if (rate>bestRate) {bestRate=rate;best=q;}
    }
    // Stop when a whole megabyte would improve the tile by less than `gain`.
    if (best<0 || bestRate*1e6<gain) break;
    const [candidate]=rest.splice(best,1);
    if (bytes+candidate.bytes>maxBytes) continue;
    bytes+=candidate.bytes;
    take(candidate);
  }
  let filled=0,sum=0;
  for (const value of density) {sum+=value;filled+=Number(value>.25);}
  return {chosen,bytes,density:sum/density.length,coverage:filled/density.length};
}

/** Fetches and remembers hierarchy files. */
export class HierarchyCache {
  constructor(limit=160) {
    this.limit=limit;
    this.files=new Map();
    this.pending=new Map();
  }

  async read(project,key,signal,count,geo=null,limit) {
    const url=`${project.url}ept-hierarchy/${key}.json`;
    if (this.files.has(url)) return this.files.get(url);
    return sharedRead(this.pending,url,signal,async shared=>{
      const value=await readOptional(url,shared,async response=>{
        const body=await response.arrayBuffer();
        count(body.byteLength);
        return JSON.parse(new TextDecoder().decode(body));
      },geo,limit);
      if (this.files.size>=this.limit) this.files.delete(this.files.keys().next().value);
      this.files.set(url,value);
      return value;
    });
  }
}

/** A missing key is an ordinary answer here; a failed connection is not and is tried again once. */
export async function readOptional(url,signal,use,geo=null,limit=15000) {
  for (let attempt=0;;attempt++) {
    try {
      const response=await netFetch(url,{signal,limit,geo,rank:RANK.points,keep:true});
      if (response.ok) return await use(response);
      if (response.status===403 || response.status===404) return null;
      throw new Error(`LiDAR HTTP ${response.status}`);
    } catch (error) {
      signal.throwIfAborted();
      if (attempt) throw error;
    }
  }
}
