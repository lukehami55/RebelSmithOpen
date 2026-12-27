// Contact marks use the final partition of the ground. Do not paint through
// a safety mat, a walk or another piece of ground that cut the play bed.
import {depthInside} from './geometry.js';

export function playWear(recipe,paint) {
  const wear=recipe.wear;
  if (!wear) return;
  for (const p of recipe.pieces) {
    const swing=p.kind.startsWith('play.swing'),steel=p.kind==='play.steelSlide';
    const steps=p.kind==='play.stairs';
    if (!swing && !steel && !steps && !/^play\.slide(Straight|Double|Wave)$/.test(p.kind)) continue;
    const ux=Math.cos(p.yaw),uz=-Math.sin(p.yaw);
    const mark=(u,v,ru,rv,trail=false)=>{
      if (!trail) {u*=p.sx ?? 1;v*=p.sz ?? 1;}
      const x=p.x+ux*u-uz*v,z=p.z+uz*u+ux*v;
      const bed=recipe.regions.find(g=>/^(woodchips|playsand|peagravel)/.test(g.finish) && depthInside(x,z,g)>1.23*Math.max(ru,rv));
      if (!bed) return false;
      const sand=bed.finish.startsWith('playsand');
      paint.worn({x,z,ux,uz,ru,rv,compact:true,strength:trail?.055+.19*wear:.22+.65*wear,color:sand?[.17,.115,.064]:[.083,.053,.032]});
      return true;
    };
    if (steel || steps) {
      // Walk away from the ladder until reaching the first rim, cut or
      // another surface. Short overlapping marks follow the local grade.
      const sign=steel?-1:1,base=(steel?1.59:1.5)*(p.sz ?? 1);
      for (let i=0;i<7;i++) {
        if (!mark(.08*Math.sin(i*1.7),sign*(base+.37+i*.97),.46,.86,true)) break;
      }
      if (steps) continue;
    }
    if (swing) {
      for (const s of [-1,1]) mark(s*.8,.09,.5,1.09);
    } else if (p.kind==='play.slideDouble') {
      for (const s of [-1,1]) mark(s*.31,2.9,.32,.73);
    } else mark(0,steel?4.6:2.88,.54,.79);
  }
}
