// Read: what the laser survey says stands on a playground (data/lidar/play.js), told apart into pieces of the kit: swing rows, deck
// structures, shade canopies, nets, climbers and small things. A swing beam and a roof on posts are plain in it even at two returns
// a square metre; the colour comes from the photograph, which cannot tell the one from the other.
import {overlaps} from '../../data/geography.js';
import {blobHue} from './read-play-pieces.js';
import {boxesOverlap} from './geometry.js';

const BAY=3.4;

/** What to ask the survey of a tile: every playground that touches it. */
export const playAsks=tile=>(tile.vectors.playgrounds ?? []).filter(p=>overlaps(p.box,tile.bounds)).map(p=>({id:String(p.id),ring:p.outer}));

const footprint=(g,more=0)=>({x:g.x,z:g.z,ux:g.ux,uz:g.uz,hu:g.long/2+more,hv:g.short/2+more});

/** One group of returns -> {kind, ...} or null for what is no play equipment (lamp posts, twigs, bits of a fence). */
export function kindOf(g,onEdge=false) {
  if (g.tree>.3 || g.returns<4) return null;
  const box=g.long*g.short,thin=g.short<.5;
  if ((thin && g.long>2.5 || g.short<1.8 && g.long>3*g.short) && onEdge) return null;
  // A pole: high returns over next to no ground.
  if (g.top>2.9 && g.long<1.6) return null;
  // A roof on posts: nearly all of it high. A set with roofs of its own shows its decks and slides too.
  if (g.top>2.9 && g.high>(box>40?.7:.8) && g.low<.2 && box>7) {
    // A crown is as deep as it is wide, a roof is thin; and two sides of a box are the eaves of a shelter drawn as a building.
    return g.spread<1.1 && box>=9 && g.returns>=box*(g.density ?? 1)*.24?{kind:'canopy'}:null;
  }
  if (box>=9 && g.top>=1.7 || g.long>3.4 && g.short>1.5 && g.top>=2) {
    // Nets on a mast come to a point: high in the middle, most of it low, and round.
    if (g.top>4.2 && g.long<7.5 && g.short/g.long>.7 && g.middle<g.top*.5 && g.high<.45) return {kind:'netTower'};
    return {kind:'structure'};
  }
  if (g.top>=1.5) {
    if (g.long>2.2 && g.short<1.3) return g.short<.6?null: g.top>1.9 && g.top<2.8?{kind:'monkeyBars'}:g.top<=1.9?{kind:'structure',small:true}:null;
    if (g.long>=1.6 && g.short>=1.2) return {kind:g.top>2.2?'structure':'dome',small:true};
    return null;
  }
  if (g.long>2.1 && g.short<.8) return {kind:g.top<.7?'balanceBeam':'seesaw'};
  if (g.long>1.4 && g.short>1.1 && g.long<3.2) return {kind:'spinner'};
  return g.long<1.5 && g.top>.5?{kind:'springRider'}:null;
}

/**
 * profile: what the survey found. nearEdge(x,z): on the outline. tint(g): the colour the photograph shows there.
 * -> {wishes:[{kind,x,z,ux,uz,long,short,top,bays,hue}], canopies:[...], shade, fenced} in the order to be placed, or null where it cannot tell
 */
export function readSurvey(profile,{nearEdge=()=>false,tint=()=>null}={}) {
  // Hardly a return on the ground itself: the ground heights are off here (new earthworks), and every height over them with it.
  if (!profile || profile.density<1 || profile.shade>.6 || profile.seen<.25) return null;
  const groups=profile.groups.map(g=>({...g,...kindOf({...g,density:profile.density},nearEdge(g.x,g.z))})).filter(g=>g.kind),structures=groups.filter(g=>g.kind==='structure' && !g.small),canopies=groups.filter(g=>g.kind==='canopy');
  const swings=profile.beams.filter(b=>{
    // One seat hangs from too short a beam to be told from a rail.
    if (b.height<1.9 || b.returns<4 || b.long<4.2 || b.beside>b.returns*.34) return false;
    // The rail of a bridge, the edge of a roof and a row of bars belong to what they hang on.
    const own={x:b.x,z:b.z,ux:b.ux,uz:b.uz,hu:b.long/2,hv:.3};
    if (canopies.some(c=>boxesOverlap(own,footprint(c,.8)))) return false;
    if (b.long<6 && structures.some(s=>boxesOverlap(own,footprint(s,.3)))) return false;
    return !(nearEdge(b.x,b.z) && (b.height<2.1 || profile.fence?.share>.4));
  }).sort((a,b)=>b.returns-a.returns).slice(0,5).map(b=>({kind:'swing',...b,long:b.long+.5,bays:Math.max(1,Math.min(6,Math.round((b.long+.5)/BAY)))}));
  structures.sort((a,b)=>b.long*b.short-a.long*a.short);
  const wishes=[...swings];
  for (const s of structures.slice(0,4)) {
    // What is longer than any one set is two that touch.
    const n=s.long>13?2:1;
    for (let k=0;k<n;k++) {const t=(k-(n-1)/2)*s.long/n;wishes.push({...s,x:s.x+s.ux*t,z:s.z+s.uz*t,long:s.long/n});}
  }
  wishes.push(...groups.filter(g=>g.kind==='netTower'),...groups.filter(g=>g.small || !/structure|canopy|netTower/.test(g.kind)).sort((a,b)=>b.returns-a.returns).slice(0,6));
  // Nobody shades bare ground: under a roof that hides them there are things to climb.
  if (canopies.length && !structures.length) {
    const c=canopies.reduce((a,b)=>b.long*b.short>a.long*a.short?b:a);
    if (c.long*c.short>25) wishes.push({...c,kind:'structure',long:Math.min(8,c.long*.75),short:Math.min(6,c.short*.75),top:2.7});
  }
  // Nothing plain to see: the ground was laid out after the survey, or its things are too slight for it.
  if (!wishes.some(g=>g.kind==='swing' || /structure|netTower/.test(g.kind) && g.returns>=8) && !canopies.length) return null;
  for (const g of [...wishes,...canopies]) g.hue=tint(g);
  const f=profile.fence;
  return {wishes,canopies:canopies.slice(0,5),shade:profile.shade,fenced:f && f.read>=5?f.share>.42?{offset:Math.max(0,f.offset),height:Math.max(.9,Math.min(2,f.height))}:false:null};
}

/** The photograph's own colour over a thing: look (evidence.js patch) and the pad's frame. */
export function tintOver(look,frame,mask) {
  return g=>{
    const cells=[];
    for (let u=-g.long/2-.5;u<=g.long/2+.5;u+=look.step) for (let v=-(g.short ?? 1)/2-.5;v<=(g.short ?? 1)/2+.5;v+=look.step) {
      const o=look.cell(...frame.local(g.x+g.ux*u-g.uz*v,g.z+g.uz*u+g.ux*v));
      if (o>=0 && (!mask || mask[o])) cells.push(o);
    }
    return blobHue(look,cells,null) ?? null;
  };
}
