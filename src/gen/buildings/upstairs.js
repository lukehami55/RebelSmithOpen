// What hangs on old brick fronts above the shops: iron fire escapes, and air conditioners in the sashes.
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,rgb} from './style.js';

const IRON=['#1f2021','#26312c','#3a2622','#4a4a48'].map(rgb),CASE=['#cfcabd','#b9b5aa','#d9d6cc'].map(rgb);

/** An iron balcony before each upper floor, a raking stair between them and a drop ladder below the lowest. s: its middle; sill(j): sill of floor j. */
export function fireEscape(sink,F,{s,width,floors,sill,foot,seed}) {
  const T=sink.near('bldgTrim',FADE.trim),N=sink.near('bldgTrim',FADE.fine),c=IRON[seed%IRON.length],x=[FINISH.metal,FADE.trim],y=[FINISH.metal,FADE.fine],a=s-width/2,b=s+width/2,d=1.02,flip=seed&1?1:-1;
  for (let j=0;j<floors;j++) {
    const f=sill(j)-.2;
    box(T,F,a,b,f-.05,f,.06,d,c,x,'');
    sink.claims?.stand(F,a,b,d,f);
    for (const h of [.5,.95]) {
      box(T,F,a,b,f+h-.02,f+h+.02,d-.04,d,c,x,'b');
      for (const e of [a,b-.04]) box(T,F,e,e+.04,f+h-.02,f+h+.02,0,d,c,x,'b');
    }
    for (let i=0,n=Math.round(width/.16);i<=n;i++) {const q=a+.01+(width-.04)*i/n;box(N,F,q,q+.018,f,f+.93,d-.03,d-.01,c,y,'bud');}
    for (const e of [a,b-.04]) {
      box(T,F,e,e+.04,f,f+.97,d-.04,d,c,x,'ud');
      // The bracket that carries it.
      polygon(T,[F(e,f-.05,d-.1),F(e+.04,f-.05,d-.1),F(e+.04,f-.75,.02),F(e,f-.75,.02)],c,null,x);
    }
    if (!j) continue;
    // The stair from the balcony below: two strings and its treads.
    const g=sill(j-1)-.2,l=s-flip*width*.34,r=s+flip*width*.3;
    for (const o of [.42,.86]) {
      const p=(t,k)=>F(l+(r-l)*t,g+(f-g)*t+k,o);
      polygon(T,[p(0,-.02),p(1,-.02),p(1,.14),p(0,.14)],c,null,x);
      polygon(T,[p(1,-.02),p(0,-.02),p(0,.14),p(1,.14)],c,null,x);
    }
    for (let i=1,n=Math.round((f-g)/.26);i<n;i++) {const t=i/n,q=l+(r-l)*t;box(N,F,q-.09,q+.09,g+(f-g)*t+.03,g+(f-g)*t+.05,.42,.86,c,y,'');}
  }
  // The ladder is drawn up out of reach.
  const f=sill(0)-.2,low=Math.max(foot,f-1.5),q=s+flip*width*.36;
  if (f-low>.4) for (const o of [q-.2,q+.2]) box(T,F,o-.02,o+.02,low,f+.9,d+.02,d+.05,c,x,'');
  if (f-low>.4) for (let v=low+.15;v<f+.9;v+=.3) box(N,F,q-.2,q+.2,v,v+.025,d+.02,d+.05,c,y,'');
}

/** An air conditioner in the lower sash. */
export function windowUnit(sink,F,{s,y,seed}) {
  const T=sink.near('bldgTrim',FADE.trim),c=CASE[seed%CASE.length],x=[FINISH.metal,FADE.trim],o=.34+.08*(seed%3);
  box(T,F,s-.3,s+.3,y+.02,y+.42,.02,o,c,x,'b');
  box(sink.near('bldgTrim',FADE.fine),F,s-.26,s+.26,y+.06,y+.38,o,o+.012,[.2,.2,.19],[FINISH.dark,FADE.fine],'b');
}
