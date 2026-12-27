// One rim and two courses of knotted cord for both residential and park hoops.
// Dimensions in metres. The support meets the rear face of the board at z = -.015.
import {METAL,PLASTIC} from './model.js';

const WHITE={c:'#e8e8e4',m:PLASTIC},ORANGE={c:'#d2541c',m:METAL};

export function backboard(m,home=false) {
  const w=home?.65:.915,h=home?.43:.535,y=home?3.36:3.425,t=home?.029:.048;
  m.box(w*2,h*2,.03,0,y,0,WHITE);
  const marks=[];
  for (const [r,lo,hi] of [[w-.006,y-h+.006,y+h-.006],[.305,3.05,3.505]]) {
    for (const [l,b,u,v] of [[-r,lo,r,lo+t],[-r,hi-t,r,hi],[-r,lo+t,-r+t,hi-t],[r-t,lo+t,r,hi-t]]) {
      marks.push([[l,b,.018],[u,b,.018],[u,v,.018],[l,v,.018]]);
    }
  }
  m.faces(marks,home?{s:3,m:PLASTIC}:{c:'#b0302a',m:PLASTIC});
  m.torus(0,3.05,.38,.2286,.014,ORANGE,{n:5,m:home?16:20});
  m.box(.16,.1,.17,0,3.025,.09,ORANGE);
  const n=home?8:10;
  const point=(i,y,r)=>{
    const a=i*Math.PI*2/n;
    // Worn park cord gathers on one side below the knots. The rim and
    // every attachment point stay fixed, as do the shorter driveway nets.
    const slack=home?0:Math.max(0,3.04-y);
    return [Math.cos(a)*r+slack*.078,y+slack*.068*Math.sin(3*a+.5),.38+Math.sin(a)*r-slack*.043];
  };
  for (let k=0;k<n;k++) {
    const knot=point(k+.5,2.83,.147);
    for (const j of [k,k+1]) {
      m.bar(point(j,3.04,.226),knot,.005,WHITE,3);
      m.bar(knot,point(j,2.635,.127),.005,WHITE,3);
    }
  }
}
