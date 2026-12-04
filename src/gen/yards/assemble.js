// Assemble: yard recipes to packets. Decks and screen rooms are built here because they follow a
// house wall and a slope; everything else is shared with the recreation kit.
import {assemble} from '../recreation/assemble.js';
import {COLOURS,PATTERN} from '../recreation/builder.js';
import {buildGates} from './gates.js';

export function assembleYards(recipes,tile) {
  for (const r of recipes) if (r.decks?.length || r.cages?.length) r.build=kit=>{
    for (const d of r.decks) buildDeck(d,kit);
    for (const c of r.cages) buildCage(c,kit);
  };
  // Gate leaves stand on their own, after the fences: a leaf is solid where it hangs.
  for (const r of recipes) if (r.fences.some(f=>f.gates.length)) {
    const before=r.build;
    r.build=kit=>{before?.(kit);r.solids=[...(r.solids ?? []),...r.fences.flatMap((f,i)=>buildGates(f,kit,`f:${r.kind}:${r.id}:${i}`))];};
  }
  return assemble(recipes,tile);
}

/** Low timber deck: boards, rim, posts, rail on three sides, steps toward the yard. */
function buildDeck({frame:f,hu,hv,height,stain,pieces=[]},{build,tile,own,put}) {
  if (!own(f.x,f.z)) return;
  const grades=[[0,0],[-hu,-hv],[hu,-hv],[hu,hv],[-hu,hv]].map(([u,v])=>tile.height(...f.at(u,v)));
  const c=COLOURS[stain],top=Math.max(...grades)+height,low=Math.min(...grades)-.25,drop=top-low,fade=360;
  for (const p of pieces) put({...p,y:top});
  const at=(u,v,y)=>{const [x,z]=f.at(u,v);return [x,y,z];};
  // u points at the house; boards run along v.
  build.quad(at(-hu,-hv,top),at(-hu,hv,top),at(hu,hv,top),at(hu,-hv,top),[[0,0],[0,hv*2],[hu*2,hv*2],[hu*2,0]],c,PATTERN.planks,fade);
  const rim=(u0,v0,u1,v1)=>{const l=Math.hypot(u1-u0,v1-v0);build.quad(at(u0,v0,low),at(u1,v1,low),at(u1,v1,top),at(u0,v0,top),[[0,0],[l,0],[l,drop],[0,drop]],c.map(v=>v*.8),PATTERN.boards,fade);};
  rim(-hu,-hv,-hu,hv);rim(hu,-hv,-hu,-hv);rim(-hu,hv,hu,hv);
  const gap=.75,rail=(u0,v0,u1,v1)=>{
    const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(l/1.6));
    if (l<.4) return;
    for (const y of [.12,.92]) build.bar(at(u0,v0,top+y),at(u1,v1,top+y),.03,c,PATTERN.plain,fade);
    for (let k=0;k<=n;k++) {const t=k/n,[x,z]=f.at(u0+(u1-u0)*t,v0+(v1-v0)*t);build.box(x,z,f.ux,f.uz,.045,.045,top,top+.98,c,PATTERN.plain,{fade});}
    const m=Math.round(l/.14);
    for (let k=1;k<m;k++) {const t=k/m,u=u0+(u1-u0)*t,v=v0+(v1-v0)*t,o=.017,du=(u1-u0)/l*o,dv=(v1-v0)/l*o;
      build.quad(at(u-du,v-dv,top+.12),at(u+du,v+dv,top+.12),at(u+du,v+dv,top+.9),at(u-du,v-dv,top+.9),[[0,0],[.03,0],[.03,.8],[0,.8]],c,PATTERN.plain,150);
      build.quad(at(u+du,v+dv,top+.12),at(u-du,v-dv,top+.12),at(u-du,v-dv,top+.9),at(u+du,v+dv,top+.9),[[0,0],[.03,0],[.03,.8],[0,.8]],c,PATTERN.plain,150);}
  };
  if (height>.42) {rail(-hu+.05,hv-.05,-hu+.05,gap);rail(-hu+.05,-gap,-hu+.05,-hv+.05);rail(-hu+.05,-hv+.05,hu,-hv+.05);rail(hu,hv-.05,-hu+.05,hv-.05);}
  const foot=tile.height(...f.at(-hu-.6,0)),fall=Math.max(.15,top-foot),steps=Math.min(12,Math.max(1,Math.round(fall/.19)));
  for (let k=1;k<=steps;k++) {const [x,z]=f.at(-hu-.14-(k-1)*.28,0),y=top-fall*k/(steps+1);build.box(x,z,f.ux,f.uz,.15,gap,low,y,c,PATTERN.plain,{fade});}
}

/** Aluminium screen room: posts and beams with mesh between, a low mansard roof. */
function buildCage({frame:f,u0,u1,v0,v1,attached},{build,fabric,tile,own}) {
  const [cx,cz]=f.at((u0+u1)/2,(v0+v1)/2);
  if (!own(cx,cz) || u1-u0<3 || v1-v0<3) return;
  const g=tile.height(cx,cz),wall=2.6,rise=1.15,inset=Math.min(1.3,(u1-u0)/3,(v1-v0)/3),c=COLOURS.bronze,fade=380,r=.03;
  const at=(u,v,y)=>{const [x,z]=f.at(u,v);return [x,g+y,z];};
  const uIn=attached?u1:u1-inset,corner=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],top=[[u0+inset,v0+inset],[uIn,v0+inset],[uIn,v1-inset],[u0+inset,v1-inset]];
  for (let k=0;k<4;k++) {
    if (attached && k===1) continue;
    const a=corner[k],b=corner[(k+1)%4],p=top[k],q=top[(k+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2.1));
    const mix=(s,t,i)=>[s[0]+(t[0]-s[0])*i/n,s[1]+(t[1]-s[1])*i/n];
    for (const y of [.06,.9,wall]) build.bar(at(...a,y),at(...b,y),r,c,PATTERN.plain,fade);
    build.bar(at(...p,wall+rise),at(...q,wall+rise),r,c,PATTERN.plain,fade);
    for (let i=0;i<=n;i++) {const s=mix(a,b,i),t=mix(p,q,i);build.bar(at(...s,-.2),at(...s,wall),r*1.2,c,PATTERN.plain,fade);build.bar(at(...s,wall),at(...t,wall+rise),r,c,PATTERN.plain,fade);}
    fabric.quad(at(...a,0),at(...b,0),at(...b,wall),at(...a,wall),[[0,0],[l,0],[l,wall],[0,wall]],3);
    fabric.quad(at(...a,wall),at(...b,wall),at(...q,wall+rise),at(...p,wall+rise),[[0,0],[l,0],[l*.8,1.7],[l*.2,1.7]],3);
  }
  const lu=top[1][0]-top[0][0],lv=top[2][1]-top[1][1],n=Math.max(1,Math.round(lv/2.1)),m=Math.max(1,Math.round(lu/2.1));
  for (let k=1;k<n;k++) {const v=top[0][1]+lv*k/n;build.bar(at(top[0][0],v,wall+rise),at(uIn,v,wall+rise),r,c,PATTERN.plain,fade);}
  for (let k=1;k<m;k++) {const u=top[0][0]+lu*k/m;build.bar(at(u,top[0][1],wall+rise),at(u,top[2][1],wall+rise),r,c,PATTERN.plain,fade);}
  fabric.quad(at(...top[0],wall+rise),at(...top[1],wall+rise),at(...top[2],wall+rise),at(...top[3],wall+rise),[[0,0],[lu,0],[lu,lv],[0,lv]],3);
}
