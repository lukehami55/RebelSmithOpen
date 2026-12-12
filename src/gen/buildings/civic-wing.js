// A formal wing has a rusticated basement, a principal floor and a lighter
// attic. Project the bays and their windows together, including the returns.
import {classicalWall,cornice} from './parts-dress.js';
import {panel,trim,STONE} from './parts-emit.js';
import {pane,OPEN} from './openings.js';
import {box} from './mesh.js';
import {FINISH,scale,mix} from './style.js';
import {FADE} from './shell.js';

export function wingOrder(len,H) {
  const n=Math.max(3,Math.round(len/4.35)),base=Math.min(5.2,H*.21),ent=Math.min(2.1,H*.09);
  const rows=Math.max(2,Math.round((H-base-ent)/6.1)),floor=(H-base-ent)/rows;
  return {n,base,ent,rows,floor,bay:len/n};
}
export function civicWing(sink,v) {
  const {e,s0,s1,y0,y1,wall,fin,seed}=v,H=y1-y0,len=s1-s0;
  if (!v.ground || !v.crown || v.temple || v.doors?.length || len<11 || H<13 || H>42) return classicalWall(sink,v);
  const {n,base,ent,rows,floor,bay}=wingOrder(len,H);
  const stone=fin.brick?fin.trim:mix(wall.colour,[.79,.76,.68],.36),shade=scale(stone,.69);
  const plinth=y0+base,head=y1-ent;
  panel(sink,e,s0,s1,y0,y0,plinth,plinth,{code:STONE,colour:scale(stone,.78)},v);
  panel(sink,e,s0,s1,plinth,plinth,y1,y1,wall,v);
  trim(sink,e,s0,s1,y0-.5,y0+.78,0,.27,shade);
  trim(sink,e,s0,s1,plinth-.55,plinth-.24,0,.29,shade);
  trim(sink,e,s0,s1,plinth-.24,plinth+.15,0,.5,stone,{shadow:true});
  trim(sink,e,s0,s1,head-.38,head,0,.23,shade);
  cornice(sink,e,s0,s1,y1,ent,stone);
  const near=sink.near('bldgTrim',FADE.trim);
  for (let i=0;i<n;i++) {
    const mid=s0+(i+.5)*bay,project=n>=5?Math.abs(i-(n-1)/2)<1.1:i===0 || i===n-1;
    const out=project?.43:0,F=(s,y,o=0)=>e.F(s,y,out+o),half=bay*.46;
    if (project) {
      trim(sink,e,mid-half,mid+half,plinth+.15,head,0,out,stone,{shadow:true});
      trim(sink,e,mid-half-.1,mid+half+.1,head-.46,head+.18,0,out+.19,stone,{shadow:true});
      trim(sink,e,mid-half,mid+half,plinth-.3,plinth+.28,0,out+.15,stone);
    }
    for (let k=0;k<=rows;k++) {
      const main=k===1,w=Math.min(bay*.53,main?2.12:k?1.74:1.5);
      const h=k?Math.min(floor*(main?.71:.55),main?4.8:3.4):Math.min(1.8,base*.38);
      const y=k?plinth+(k-1)*floor+(floor-h)*.44:y0+(base-h)*.48;
      if (v.grade && k===0 && v.grade(mid)>y-.2 || v.budget.panes--<=0) continue;
      const face=k?F:e.F,l=mid-w/2,r=mid+w/2,t=y+h;
      pane(sink,face,mid,y,w,h,OPEN.punched,fin.frame,(seed+i*13+k*41)&255,.28);
      const sill=k?stone:shade,extra=[FINISH.concrete,0],b=sink.buf('bldgTrim','all',false);
      box(b,face,l-.22,r+.22,y-.16,y,0,.22,sill,extra,'b');
      box(b,face,l-.24,r+.24,t,t+(main?.33:.21),0,main?.29:.15,sill,extra,'b');
      if (!k) continue;
      for (const a of [l-.15,r]) box(near,face,a,a+.15,y,t,0,.125,stone,[FINISH.concrete,FADE.trim],'bdu');
      if (main) {
        box(b,face,l-.36,r+.36,t+.33,t+.5,0,.4,stone,extra,'b');
        box(near,face,mid-.19,mid+.19,t-.04,t+.38,.29,.39,shade,[FINISH.concrete,FADE.trim],'b');
      }
    }
  }
}
