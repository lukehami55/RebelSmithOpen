import {pane,OPEN} from './openings.js';
import {box} from './mesh.js';
import {FINISH,rgb} from './style.js';

// Libraries and civic halls can share this kit. Only a mapped school
// gets classrooms. Keep the taller gym and its clerestory separate.
export const isSchool=p=>p.kind==='school' && (p.b.kind==='school' ||
  /\b(elementary|middle|high|grade|primary|secondary) school\b/i.test(p.b.name || p.biz?.anchor?.place?.name || ''));

const sash=rgb('#c2c1b7'),stone=rgb('#d5cdbb'),trim=[FINISH.concrete,0];

export function classrooms(sink,e,a,b,floor,levels,fh,p) {
  const year=p.f.year || p.built?.year,early=year && year<1948;
  const band=!early && b-a>=12 && fh<=4.6;
  const n=Math.max(1,Math.round((b-a)/(band?4.1:4.8))),step=(b-a)/n;
  const width=Math.min(step-(band?.32:1),band?4.5:3.8),T=sink.buf('bldgTrim');
  const h=Math.min(fh-1.27,band?1.93:2.55);
  for (let k=0;k<levels;k++) {
    const y=floor+k*fh+Math.min(1.1,fh*.28);
    for (let i=0;i<n;i++) {
      const s=a+(i+.5)*step,l=s-width/2,r=s+width/2;
      pane(sink,e.F,s,y,width,h,OPEN.triple,sash,(p.seed+i*13+k*41)&255,.13);
      if (!band) box(T,e.F,l-.08,r+.08,y-.12,y+.01,0,.12,stone,trim,'bdlr');
      if (early) box(T,e.F,l-.08,r+.08,y+h,y+h+.14,0,.075,stone,trim,'bulr');
    }
    if (band) box(T,e.F,a+.08,b-.08,y-.12,y+.01,0,.12,stone,trim,'bdlr');
  }
}
