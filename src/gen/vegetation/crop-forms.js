import {rng} from '../../core/rng.js';
import {Shape,norm} from './shape.js';
import {LAYER} from './layers.js';

// Width between rows and height are metres. A separate end form clips one row
// at a headland without squeezing a whole bundle into the width of one plant.
export const CROP_BEDS={
  corn:[2.3,.78,6],sorghum:[1.75,.76,6],soybean:[.76,.64,6],grain:[.92,.38,8],
  cotton:[1.08,.95,6],vegetable:[.35,.8,6],vineyard:[1.65,3,4],hay:[.38,4.8,3],
};
export const bedLength=(crop,space,rows)=>crop==='vineyard'?12:Math.max(8,49/(space*rows));
export function cropForms() {
  const forms={};
  for (const [name,[h,space,n]] of Object.entries(CROP_BEDS)) for (const single of [false,true]) {
    const rows=single?1:n,length=bedLength(name,space,n);
    forms[name+(single?'End':'')]={
      size:[h,Math.hypot(rows*space,length)/2],
      build:()=>({near:bundle(name,h,space,rows,length,false),far:bundle(name,h,space,rows,length,true)}),
    };
  }
  return forms;
}
function bundle(name,h,space,rows,length,far) {
  const mesh=new Shape(),random=rng(731+name.length),layer=LAYER['crop_'+name];
  const stalk=name==='corn'||name==='sorghum';
  const fullRows=CROP_BEDS[name][2];
  // Wider, overlapping vine sprays fill the trellis with fewer cards per bay.
  const count=far?name==='vineyard'?1:Math.max(1,Math.round(8/fullRows)):name==='vineyard'?16:(stalk?26:name==='vegetable'?24:Math.max(8,Math.round(78/fullRows)));
  const step=length/count,tall=name==='corn'||name==='sorghum',vine=name==='vineyard';
  const width=vine?1.22:name==='hay'?1.4:space*(tall?1.25:1.03);
  for (let i=0;i<rows;i++) for (let j=0;j<count;j++) {
    const x=(i-(rows-1)/2)*space,z=-length/2+(j+.5)*step;
    const drift=(random()-.5)*width*.18,height=h*(.88+.12*random());
    if (far && stalk) {
      // From further off a row of tall plants is a wall with a ragged top, and a roof of leaves seen from above.
      for (const [low,normal,points] of [[.5,norm([.2,.95,0]),[[x,-.04,z-step*.505],[x,-.04,z+step*.505],[x,h*.97,z+step*.505],[x,h*.97,z-step*.505]]],
        [.95,[0,1,0],[[x-space*.62,h*.7,z-step*.505],[x-space*.62,h*.7,z+step*.505],[x+space*.62,h*.76,z+step*.505],[x+space*.62,h*.76,z-step*.505]]]]) {
        const top=low>.6,layer=LAYER[(top?'cropMass_':'crop_')+name],n=top?Math.max(1,Math.round(step/.9)):Math.max(1,Math.round(step/1.1));
        const at=(k,u,v)=>mesh.vertex(points[k],normal,u*n,v,layer,v>.5?low:1,.1,1,[x,-.06,points[k][2]],1);
        const [p,q,r,s]=[at(0,0,.98),at(1,1,.98),at(2,1,.02),at(3,0,.02)];
        mesh.quadIndex(p,q,r,s);
        if (!top) mesh.quadIndex(p,s,r,q);
      }
      continue;
    }
    if(far){
      // Overlap the ends and decorrelate the leaf print along adjacent
      // ridges. Identical UV origins made the cross rows look ploughed too.
      const span=step*1.025,side=width*(.44+random()*.045),offset=random(),repeats=span/(.76+random()*.28);
      for(const sign of [-1,1]){
        const left=z-span/2,right=z+span/2;
        const points=[[x+sign*.11*width,-.035],[x+sign*side,height*.70],[x,height*.91]];
        for(let k=0;k<2;k++){
          const layer=LAYER[(k?'cropMass_':'crop_')+name],normal=norm([sign*(k?.36:.67),k?.94:.68,0]);
          // No wind on the far rows. Store the half-width in the flex
          // byte so both edges can meet exactly on the same ridge.
          const v=(end,top)=>{const [px,py]=points[k+top];return mesh.vertex([px,py,end?right:left],normal,offset+end*repeats,top?(vine && k?.14:.02):.98,layer,top||k?.98:.63,vine?side:.1,1,[x,-.06,end?right:left],1);};
          const a=v(0,0),b=v(1,0),c=v(1,1),d=v(0,1);
          if(sign<0)mesh.quadIndex(a,b,c,d);else mesh.quadIndex(d,c,b,a);
        }
      }
      continue;
    }
    if (stalk) {
      // Whole painted plants, two cards crossed, as close as they grow: a wall of leaves from the headland.
      const turn=random()*Math.PI,w=.44+random()*.2,py=height;
      for (const a of [turn,turn+Math.PI/2]) {
        const dx=Math.cos(a)*w,dz=Math.sin(a)*w,px=x+drift*.6,pz=z+(random()-.5)*step*.5,normal=norm([-dz*.35,.9,dx*.35]);
        const v=(side,top)=>mesh.vertex([px+dx*side,top?py:-.04,pz+dz*side],normal,.5+side*.48,top?.015:.985,layer,top?1:.42,top?.85:.06,1,[px,-.06,pz],1);
        mesh.quadIndex(v(-1,false),v(1,false),v(1,true),v(-1,true));
      }
      continue;
    }
    if (name==='vegetable') {
      // Heads of leaves, each a plant of its own.
      const turn=random()*Math.PI,r=.24+random()*.07,px=x+drift*.6,pz=z+(random()-.5)*step*.2;
      for (const a of [turn,turn+Math.PI/2]) {
        const dx=Math.cos(a)*r,dz=Math.sin(a)*r,normal=norm([-dz*.4,.9,dx*.4]);
        const v=(side,top)=>mesh.vertex([px+dx*side,top?height:-.03,pz+dz*side],normal,.5+side*.22,top?.3:.985,layer,top?1:.55,top?.5:.05,1,[px,-.06,pz],1);
        mesh.quadIndex(v(-1,false),v(1,false),v(1,true),v(-1,true));
      }
      continue;
    }
    for (const sign of [-1,1]) {
      // Stagger crowns and tip their faces across each other. From overhead
      // the plant has depth, and from inside the row there are gaps at its feet.
      const theta=sign*(.46+random()*.50),dx=Math.sin(theta),dz=Math.cos(theta),depth=width*.57;
      const y0=vine?h*.24:-.04,span=Math.max(width*.93,step*1.28);
      const x0=x+drift-sign*depth*.14,x1=x+drift+sign*depth,z1=z+(random()-.5)*step*.32;
      const normal=norm([sign*.57,.85,-dx*.3]);
      const v=(side,top)=>mesh.vertex([(top?x1:x0)+side*span*dx,top?height:y0,(top?z1:z)+side*span*dz],normal,
        side+.5,top?.015:.985,layer,top?.99:.59,top?.82:.06,1,[x+drift,-.06,z],1);
      mesh.quadIndex(v(-.5,false),v(.5,false),v(.5,true),v(-.5,true));
    }
  }
  return mesh.arrays();
}
