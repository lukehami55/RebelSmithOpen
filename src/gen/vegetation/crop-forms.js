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
  const count=far?Math.max(1,Math.round(8/fullRows)):(stalk?7:Math.max(8,Math.round(78/fullRows)));
  const step=length/count,tall=name==='corn'||name==='sorghum',vine=name==='vineyard';
  const width=vine?.78:name==='hay'?1.4:space*(tall?1.25:1.03);
  for (let i=0;i<rows;i++) for (let j=0;j<count;j++) {
    const x=(i-(rows-1)/2)*space,z=-length/2+(j+.5)*step;
    const drift=(random()-.5)*width*.18,height=h*(.88+.12*random());
    if(far){
      const span=step*1.01,side=width*.44;
      for(const sign of [-1,1]){
        const left=z-span/2,right=z+span/2;
        const points=[[x+sign*.11*width,-.035],[x+sign*side,height*.70],[x,height*.91]];
        for(let k=0;k<2;k++){
          const layer=LAYER[(k?'cropMass_':'crop_')+name],normal=norm([sign*(k?.36:.67),k?.94:.68,0]);
          const v=(end,top)=>{const [px,py]=points[k+top];return mesh.vertex([px,py,end?right:left],normal,end*Math.max(1,Math.round(span/.9)),top?.02:.98,layer,top||k?.98:.63,.1,1);};
          const a=v(0,0),b=v(1,0),c=v(1,1),d=v(0,1);
          if(sign<0)mesh.quadIndex(a,b,c,d);else mesh.quadIndex(d,c,b,a);
        }
      }
      continue;
    }
    for (const sign of stalk?[(i+j)%2?1:-1]:[-1,1]) {
      // Stagger crowns and tip their faces across each other. From overhead
      // the plant has depth, and from inside the row there are gaps at its feet.
      const theta=sign*(far?.06: .46+random()*.50),dx=Math.sin(theta),dz=Math.cos(theta);
      const depth=width*(tall?.25:.57);
      const y0=vine?h*.30:-.04,span=stalk?Math.min(.95,step*1.18):Math.max(width*.93,step*1.28);
      const extent=stalk?span*.28:span;
      const x0=x+drift-sign*depth*.14,x1=x+drift+sign*depth,z1=z+(far?0:(random()-.5)*step*.32);
      const normal=norm([sign*.57,.85,-dx*.3]);
      const v=(side,top)=>{
        const y=top?height:y0;
        return mesh.vertex([(top?x1:x0)+side*extent*dx,y,(top?z1:z)+side*extent*dz],normal,
          stalk?.475+side*.28:side+.5,top?.015:.985,layer,top?.99:.59,top?.82:.06,1);
      };
      mesh.quadIndex(v(-.5,false),v(.5,false),v(.5,true),v(-.5,true));
      if(stalk) {
        const azimuth=random()*Math.PI*2;
        for(let l=0;l<3;l++){
          const angle=azimuth+l*2.4,ux=Math.cos(angle),uz=Math.sin(angle),base=h*(.27+l*.21),reach=.85-l*.10;
          const normal=norm([-ux*.18,1,-uz*.18]);
          const blade=(t,side,u,v)=>{
            const width=(t<.7?.095:.035)*side,r=t*reach,cy=base+h*(.71*t-.67*t*t);
            return mesh.vertex([x+drift+ux*r-uz*width,cy,z+uz*r+ux*width],normal,u,v,LAYER.cropLeaf,.80+t*.18,.2+.75*t,1);
          };
          const root=blade(0,0,.5,.93),left=blade(.46,-1,.20,.52),right=blade(.46,1,.80,.52);
          mesh.i.push(root,right,left);
          mesh.quadIndex(left,right,blade(1,1,.62,.05),blade(1,-1,.48,.05));
        }
      }
    }
  }
  return mesh.arrays();
}
