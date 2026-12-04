// Where the player has left something they may return to at a key press: the ground about it stays, and the rest of its
// country waits on a shelf of its own. Pure.
import {gapTo} from './scheduler.js';

/** Tiles this near a place left behind stay standing (ground, colliders, buffers); only their drawing stops. */
export const STAND=230;

/** Metres from a tile to the nearest of the places. */
export function gapToAnchors(anchors,tx,tz) {
  let least=Infinity;
  for (const a of anchors) least=Math.min(least,gapTo(a.x,a.z,tx,tz));
  return least;
}

/** Keys of the tiles within `reach` of the places, nearest first: [{key,tx,tz,gap}] */
export function tilesAbout(anchors,reach,size=256) {
  const out=new Map();
  for (const {x,z} of anchors) for (let tz=Math.floor((z-reach)/size);tz<=Math.floor((z+reach)/size);tz++) for (let tx=Math.floor((x-reach)/size);tx<=Math.floor((x+reach)/size);tx++) {
    const gap=gapTo(x,z,tx,tz),key=`${tx},${tz}`;
    if (gap<=reach && !(out.get(key)?.gap<=gap)) out.set(key,{key,tx,tz,gap});
  }
  return [...out.values()].sort((a,b)=>a.gap-b.gap);
}

/**
 * Tiles as the workers made them, by weight. Two budgets: what was lately passed goes oldest first, what belongs to a
 * place left behind goes farthest from it first, and never for the sake of what was merely passed.
 */
export class Shelf {
  constructor({bytes=130e6,count=28,home=260e6}={}) {
    Object.assign(this,{bytes,count,home});
    this.map=new Map(); // key -> {made,weight,away,tx,tz}
    this.reach=0;
    this.anchors=[];
  }
  get size() {return this.map.size;}
  has(key) {return this.map.has(key);}
  values() {return [...this.map.values()].map(e=>e.made);}
  clear() {this.map.clear();}
  put(key,tx,tz,made,weight) {
    this.map.delete(key);
    this.map.set(key,{made,weight,tx,tz,away:this.away(tx,tz)});
    this.trim();
  }
  take(key) {
    const e=this.map.get(key);
    this.map.delete(key);
    return e?.made ?? null;
  }
  away(tx,tz) {
    const gap=gapToAnchors(this.anchors,tx,tz);
    return gap<=this.reach?gap:Infinity;
  }
  /** The places have moved. */
  settle(anchors,reach) {
    this.anchors=anchors.map(({x,z})=>({x,z}));
    this.reach=reach;
    for (const e of this.map.values()) e.away=this.away(e.tx,e.tz);
    this.trim();
  }
  trim() {
    const held=[...this.map].filter(([,e])=>e.away<Infinity).sort((a,b)=>a[1].away-b[1].away);
    let sum=0;
    const over=new Set();
    for (const [key,e] of held) if ((sum+=e.weight)>this.home) over.add(key);
    sum=0;
    const passed=[...this.map].filter(([key,e])=>e.away===Infinity || over.has(key)).reverse();
    for (const [k,[key,e]] of passed.entries()) if ((sum+=e.weight)>this.bytes || k>=this.count) this.map.delete(key);
  }
  /** Bytes held: {home,passed}. */
  get weight() {
    const out={home:0,passed:0};
    for (const e of this.map.values()) out[e.away<Infinity?'home':'passed']+=e.weight;
    return out;
  }
}
