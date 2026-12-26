// Ornament follows a dated building or a surveyed tower. Broad religion
// alone says little about the age or shape of a sanctuary.
import {FINISH,rgb,mix} from './style.js';
import {box,polygon} from './mesh.js';
import {pane,OPEN} from './openings.js';

const pale=rgb('#e1dccc'),shadow=rgb('#394047'),stone=[FINISH.concrete,0];

export function archStyle(p) {
  if (p.worship?.top!=='cross') return '';
  const year=p.f.year || p.built?.year;
  const old=year?year<=1945:p.era==='old';
  const tower=p.obs?.peaks?.some(q=>q.y-p.obs.ground>17) || p.b.parts?.some(q=>q.height>17 && /tower|steeple/.test(q.kind));
  if (!old && !tower) return '';
  const form=p.b.denomination ?? '';
  if (year>=1960 && !tower) return '';
  if (/baptist|congregational|presbyterian/i.test(form)) return old?'round':'';
  if (tower || /anglican|episcopal|lutheran/i.test(form)) return 'pointed';
  return 'round';
}

// The door and walk need the same end as the gabled shell. Prefer the
// street or car park over a stronger signal from the long side of the lot.
export function naveEnd(p,sides) {
  if (p.worship?.top!=='cross' || !p.reg.orthogonal || p.b.holes?.length ||
      p.b.roofShape==='flat' || p.obs?.good && p.obs.flat) return p.front;
  const [a,b,c,d]=p.reg.box,axis=p.obs?.axis ?? (c-a>=d-b?'u':'v'),k=axis==='u'?0:1;
  const usable=i=>!sides[i] || sides[i].party<sides[i].len*.25;
  const end=i=>usable(i)?p.score[i]+(p.lots?.[i] || 0):0;
  const left=end(k),right=end(k+2);
  if (Math.max(left,right)<.035) return p.front;
  return left===right && p.front%2===k?p.front:left>=right?k:k+2;
}

// Choose the exposed wall by the church tower or a short end facing a
// public road. A driveway or an interior courtyard cannot win this vote.
export function churchEnd(p,edges,sides) {
  if (p.worship?.top!=='cross' || p.parts) return null;
  const peak=p.obs?.peaks?.[0];
  let best=null,score=-Infinity;
  for (const e of edges) {
    const side=sides[e.side],road=side?.street;
    if (e.len<8 || e.facing<.85 || !road || road.weight<.55 || road.d>34 || side.party>side.len*.25) continue;
    const [x,z]=e.at(e.len*.5);
    // The bounding rectangle can hide a setback on an indented wall.
    const back=(side.x-x)*e.nx+(side.z-z)*e.nz;
    if (back>7) continue;
    const tower=peak?Math.max(0,1-Math.hypot(x-peak.x,z-peak.z)/17):0;
    const s=3*tower+road.weight+(e.len<=25?.8:0)+(e.side===p.front?.3:0)-(road.d+back)/30;
    if (s>score) {best=e;score=s;}
  }
  return best;
}

// Use the same sash and reveal as the rest of the wall. A short fanlight
// and a projecting stone archivolt finish the opening within its lintel.
export function churchLight(sink,F,s,y,w,h,seed,light,style) {
  const T=sink.buf('bldgTrim'),r=w/2,head=y+h;
  const rise=style && h>2.05?Math.min(h*.35,r*(style==='pointed'?1.5:1)):0;
  pane(sink,F,s,y,w,h-rise,OPEN.casement+32,light,seed,.2);
  box(T,F,s-r-.09,s+r+.09,y-.13,y,0,.14,light,stone,'bdlr');
  if (!rise) {
    box(T,F,s-r-.08,s+r+.08,head,head+.13,0,.09,light,stone,'bulr');
    return;
  }
  const base=head-rise;
  const path=style==='pointed'?[[-1,0],[-.68,.55],[0,1],[.68,.55],[1,0]]:
    [[-1,0],[-.86,.5],[-.5,.866],[0,1],[.5,.866],[.86,.5],[1,0]];
  const at=([a,b],d)=>F(s+a*(r+d),base+b*(rise+d),d?.078:.033);
  for (let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i];
    polygon(T,[at(a,0),F(s,base,.033),at(b,0)],shadow,null,stone);
    polygon(T,[at(a,.115),at(a,0),at(b,0),at(b,.115)],light,null,stone);
  }
  box(T,F,s-.034,s+.034,base,head,.03,.07,light,stone,'bldru');
}

export function churchLights(sink,e,a,b,floor,levels,fh,seed,trim,style,front) {
  const n=Math.max(1,Math.round((b-a)/3.85)),step=(b-a)/n,w=Math.min(1.55,step*.46);
  const T=sink.buf('bldgTrim'),light=mix(trim,pale,.65);
  for (let i=0;i<n;i++) {
    const s=a+(i+.5)*step;
    for (let k=0;k<levels;k++) {
      const y=floor+fh*k+1.08,h=Math.min(fh-1.65,5.5);
      churchLight(sink,e.F,s,y,w,h,(seed+i*7+k*13)&255,light,style && k===levels-1?style:'');
    }
    if (i && fh*levels>5.4) {
      const x=s-step/2,deep=front && style==='pointed',cap=floor+levels*fh;
      box(T,e.F,x-.18,x+.18,floor+.79,cap,0,deep?.32:.16,light,stone,'bud');
      if (deep) {
        box(T,e.F,x-.29,x+.29,floor-.12,floor+1.25,0,.51,trim,stone,'bd');
        box(T,e.F,x-.22,x+.22,cap-.2,cap+.02,0,.36,trim,stone,'bd');
      }
    }
  }
}

// A gable on the porch only. The roof of the main hall remains measured.
export function pediment(T,F,s,y,w,d,light,clearance=1.45,rake=pale) {
  const apex=y+Math.min(clearance,1.45,w*.44),P=(u,h,o=d)=>F(s+u,h,o);
  polygon(T,[P(-w,y),P(w,y),P(0,apex)],light,null,stone);
  for (const [l,r,a,b] of [[-w,0,y,apex],[0,w,apex,y]]) {
    polygon(T,[P(l,a),P(r,b),P(r,b,.01),P(l,a,.01)],shadow,null,[FINISH.metal,0]);
    polygon(T,[P(l,a-.11,d+.04),P(r,b-.11,d+.04),P(r,b+.03,d+.04),P(l,a+.03,d+.04)],rake,null,stone);
  }
}

export function churchSteps(T,e,s,floor,depth,tile) {
  if (depth<2) return;
  const x=depth+.15,fall=floor-tile.height(...e.at(s,x));
  if (fall<.22 || fall>.78) return;
  const n=Math.ceil(fall/.17);
  for (const k of [-1.48,0,1.48]) for (const d of [.6,x,x+n*.3]) {
    const pt=e.at(s+k,d);
    if (Math.abs(tile.height(...pt)-(floor-fall))>.24 || /road|building|parking|water|driveway/.test(tile.surfaceAt?.(...pt))) return;
  }
  for (let i=0;i<n;i++) box(T,e.F,s-1.48,s+1.48,floor-fall-.26,floor-i*fall/n,i?x+(i-1)*.3:0,x+i*.3,pale,stone,'bd');
}
