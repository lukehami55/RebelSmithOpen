// What stands round a school's football field: the home stand with the press box on top, a smaller one for the visitors,
// tall lamp masts, the board at one end and the coloured end zones. The map seldom has any of it. The photo says which side is
// built on and how far; where it says nothing the field gets the usual small set.
import {yawZ} from './geometry.js';
import {standPieces} from '../streetscape/forms.js';
import {lightness} from './palette.js';

const DEAD=.13,ROWS=[5,10,15],DEEP=.76;
const linear=v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;};

/** How much of the ground beside the field is built on: {rows deep, u0, u1 along, share}. v0 is the near edge, side +-1. */
export function sideRead(tile,f,side,v0) {
  if (!tile.imagery) return null;
  const bare=(u,v)=>{const n=tile.imagery.ndvi(...f.at(u,side*v));return n!=null && n<DEAD?1:0;};
  const span=[];
  let first=null;
  for (let v=v0;v<v0+17;v+=1) {
    let n=0;
    for (let u=-12;u<=12;u+=2) n+=bare(u,v);
    if (n>=8) {first??=v;span.push(v);} else if (first!==null || v>v0+6) break;
  }
  if (span.length<3) return {deep:0,u0:0,u1:0,share:0,from:v0};
  const mid=(first+span.at(-1))/2,ends=[-1,1].map(s=>{let u=12;while (u<Math.min(46,f.hu) && [-1.5,0,1.5].filter(d=>bare(s*u,mid+d)).length>1) u+=2;return s*u;});
  return {deep:span.length,u0:ends[0],u1:ends[1],share:span.length*(ends[1]-ends[0]),from:first};
}

/** The two end zones of a carpet field in the school's colour, where both show one that is not the field's. */
export function endZones(tile,f) {
  if (!tile.imagery) return null;
  const mean=(a,b)=>{const c=[0,0,0],s=[0,0,0];let n=0;for (let u=a;u<=b;u+=1) for (let v=-f.hv+4;v<=f.hv-4;v+=2) if (tile.imagery.color(...f.at(u,v),c)) {for (let k=0;k<3;k++) s[k]+=c[k];n++;}return n>40?s.map(x=>x/n):null;};
  const k=9.144*f.hu/54.865,a=mean(-f.hu+1.5,-f.hu+k-1.5),b=mean(f.hu-k+1.5,f.hu-1.5),m=mean(-f.hu*.5,f.hu*.5);
  if (!a || !b || !m) return null;
  const far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  if (far(a,b)>46 || Math.min(far(a,m),far(b,m))<26) return null;
  // Yard lines and numbers brighten the middle: plain turf at the ends is darker than it, but of the same hue.
  const c=a.map((v,i)=>(v+b[i])/2),l=lightness(c),lm=lightness(m);
  if (far(c.map(v=>v-l),m.map(v=>v-lm))<16) return null;
  // The letters painted in them wash the photo out.
  return {deep:k,colour:c.map(v=>linear(Math.max(6,Math.min(245,l+(v-l)*1.45)))*.8)};
}

export function paintZones(field,tile,f) {
  const zone=endZones(tile,f);
  if (zone) field.paint.unshift(...[-1,1].map(s=>({shape:f.rect(...(s<0?[-f.hu,-f.hv,-f.hu+zone.deep,f.hv]:[f.hu-zone.deep,-f.hv,f.hu,f.hv])),color:zone.colour,wear:0})));
}

/**
 * The ground round a planned football field, as a recipe of its own, or null; the field gives up its small stands and masts for it.
 * o: {obs, track (or null), clear(x,z): nothing may stand there}. It is built by the tile that holds the middle of the field, which
 * alone is sure to have the photo of both sides.
 */
export function schoolGround(field,tile,{obs,track=null,clear=()=>false}) {
  const recipe={kind:'schoolGround',id:field.id,regions:[],paint:[],pieces:[],fences:[],outline:field.outline,home:[obs.frame.x,obs.frame.z],homeSide:field.homeSide,scheme:field.scheme};
  const f=obs.frame,turned=track && Math.abs(track.ux*f.uz-track.uz*f.ux)>.3;
  if (turned || f.hu<48) return null;
  const v0=(track?Math.max(track.outer,f.hv+3):f.hv)+(track?2.2:6),end=track?track.straight+track.outer:f.hu;
  const known=(tile.streetPlan?.stands ?? []).map(s=>{const [u,v]=f.local(s.x,s.z);return {s,u,v};}).filter(q=>Math.abs(q.u)<f.hu && Math.abs(q.v)>f.hv && Math.abs(q.v)<v0+26);
  const mapped=(tile.vectors.nearBuildings ?? []).filter(b=>/grandstand|stadium|bleachers/.test(b.kind ?? '')).map(b=>f.local((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2)).filter(([u,v])=>Math.abs(u)<f.hu*1.6 && Math.abs(v)<v0+40);
  const sides=[-1,1].map(side=>({side,held:known.filter(q=>q.v*side>0).sort((a,b)=>b.s.width*b.s.depth-a.s.width*a.s.depth)[0],built:mapped.some(([,v])=>v*side>f.hv*.6),read:sideRead(tile,f,side,v0)}));
  const weight=q=>q.held?1e4+q.held.s.width*q.held.s.depth:q.built?2e4:q.read?.share ?? 0;
  const lit=obs.lit || Boolean(track);
  const home=weight(sides[1])===weight(sides[0])?sides[recipe.homeSide>0?1:0]:sides.reduce((a,b)=>weight(b)>weight(a)?b:a),away=sides.find(q=>q!==home);
  const back={};
  const stand=(q,main)=>{
    back[q.side]=v0+3;
    if (q.built) {back[q.side]=v0+16;return;}
    let width,depth,rows,u=0,v;
    if (q.held) ({width,depth,rows}={...q.held.s});
    else {
      const r=q.read,built=r && r.deep>=4;
      // An unlit field with grass on both sides has a bench or two and no more.
      if (!built && !(main && (lit || obs.turf))) return;
      rows=built?ROWS.reduce((a,b)=>Math.abs(b*DEEP-r.deep*.85)<Math.abs(a*DEEP-r.deep*.85)?b:a):5;
      if (!main) rows=Math.min(rows,10);
      depth=rows*DEEP;
      width=built?Math.max(18,Math.min(main?74:54,(r.u1-r.u0)*.86)):main?36:24;
      u=built?(r.u0+r.u1)/2:0;v=(built?r.from:v0)+depth/2+.4;
      // Shorter until nothing mapped is in the way.
      for (;width>=12;width-=6) {
        let ok=true;
        for (let a=-width/2;a<=width/2 && ok;a+=3) for (const b of [-depth/2,0,depth/2]) if (clear(...f.at(u+a,q.side*(v+b)))) {ok=false;break;}
        if (ok) break;
      }
      if (width<12) return;
      const [x,z]=f.at(u,q.side*v),ux=-f.ux*q.side,uz=-f.uz*q.side;
      // Rows look along their +z, at the field.
      recipe.pieces.push(...standPieces({x,z,width,depth,rows,ux,uz,ramp:width>20,variant:11}).map((p,i)=>({...p,loose:true,group:`${field.id}${q.side}`,id:`stand${q.side}${i}`})));
      back[q.side]=v+depth/2+2;
    }
    if (q.held) {u=q.held.u;v=Math.abs(q.held.v);back[q.side]=v+depth/2+2;}
    if (!main || rows<10 || width<26) return;
    const wide=width>48?1.25:1,at=v+depth/2+.9,[x,z]=f.at(u,q.side*at);
    recipe.pieces.push({kind:'sport.pressBox',x,z,yaw:yawZ(q.side*f.uz,-q.side*f.ux),sx:wide,dy:rows*.285+.6,variant:recipe.scheme ?? 5,box:[6*wide,1.3],h:rows*.285+3.4,id:'press'});
  };
  stand(home,true);
  if (track || obs.lit || obs.turf || weight(away)>60) stand(away,false);
  if (lit) for (const q of [home,away]) for (const u of [-.56,.56]) {
    const [x,z]=f.at(u*f.hu,q.side*Math.max(back[q.side] ?? 0,v0+2));
    recipe.pieces.push({kind:'sport.lightPole',x,z,yaw:yawZ(q.side*f.uz,-q.side*f.ux),sx:1.35,sy:1.36,sz:1.35,box:[.42,.42],h:24.5,loose:true});
  }
  // The board stands behind one end, where the ground is free.
  if (lit || obs.turf) for (const [s,v] of [[1,0],[-1,0],[1,.6],[-1,.6],[1,-.6],[-1,-.6]]) {
    const [x,z]=f.at(s*(end+7),v*f.hv);
    if ([-5,-2.5,0,2.5,5].some(d=>clear(...f.at(s*(end+7),v*f.hv+d)))) continue;
    recipe.pieces.push({kind:'sport.gridBoard',x,z,yaw:yawZ(-s*f.ux,-s*f.uz),variant:recipe.scheme ?? 5,box:[4.6,.35],h:8,loose:true,id:'board'});
    break;
  }
  if (obs.turf) paintZones(field,tile,f);
  if (!recipe.pieces.length) return null;
  field.pieces=field.pieces.filter(p=>!/^sport\.(bleacher|lightPole)$/.test(p.kind));
  return recipe;
}
