// Dry stone walls round old fields and along country roads, laid of what the plough turned up: a broad foot of big stones, smaller ones
// on it, flat ones on top, slumped where frost and trees have been at it. They stand where the map draws one and calls it dry stone. The
// laser's ground cannot say it alone: at half of the mapped walls no ridge shows, and rows of crops, rails and banks show the same.
import {samples} from '../../core/line.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {ROCKS} from './kinds.js';
import {kindAt} from './find.js';

const STEP=.54,CORE=2.16,HIGH=.84;
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};

/** Adds to out {meshes, instances, colliders}. height: the finished ground. */
export function fieldWalls(tile,plan,height,out) {
  const walls=tile.vectors?.stoneWalls;
  if (!walls?.length || !tile.surfaceAt) return;
  const {bounds:[w,n,e,s],origin}=tile,rows=[[],[]],ridge={position:[],color:[],mark:[],index:[]};
  const open=(x,z)=>tile.surfaceAt(x,z)==='ground' && !(tile.openGround?.(x,z)<.7) && !(tile.buildingDistance?.(x,z)<.8);
  for (const wall of walls) {
    const list=samples(wall.points,STEP),[fx,fz]=fixedOf(wall.points[0][0],wall.points[0][1],origin),long=(list.length-1)*STEP,full=Math.min(1.5,wall.height ?? HIGH);
    let core=null;
    list.forEach((p,i)=>{
      const end=Math.min(i,list.length-1-i)*STEP;
      if (p.x<w || p.x>=e || p.z<n || p.z>=s || !open(p.x,p.z)) {core=null;return;}
      const [X,Z]=fixedOf(p.x,p.z,origin),h=k=>hashPoint(Math.round(fx),Math.round(fz)+i*7,1300+k)/4294967296;
      // Whole for a stretch, down to its foot at the next; low at its ends.
      const stands=ramp(Math.sin(X*.047+1.9*Math.sin(Z*.031))+Math.sin(Z*.053+1.3*Math.sin(X*.029)),-1.75,-.45),tall=full*(.5+.5*stands)*(long>4?Math.min(1,.55+end*.3):1),nx=-p.dz,nz=p.dx;
      const rock=ROCKS[plan?.kind?.(p.x,p.z) ?? kindAt(origin,p.x,p.z)] ?? ROCKS.granite,y=height(p.x,p.z);
      const lay=(k,along,off,up,sx,sy,sz)=>{
        const x=p.x+p.dx*along+nx*off,z=p.z+p.dz*along+nz*off,tone=rock.tones[Math.floor(h(k)*Math.min(3,rock.tones.length))],t=(.34+.36*h(k+1))*(up>.4?1.15:.92);
        // Weathered grey, whatever it is: half its own colour, half its lightness.
        const g=(tone[0]+tone[1]+tone[2])/3;
        rows[h(k+2)<.5?0:1].push(x,height(x,z)+up,z,Math.atan2(-p.dz,p.dx)+(h(k+3)-.5)*.7,sx,sy,sz,0,...tone.map(c=>(c*.5+g*.5)*t),0);
      };
      // Two faces of big stones, courses that miss each other's joints, flat ones over both.
      const low=.26+.05*h(1),mid=Math.max(0,Math.min(.26,(tall-low)*.6));
      for (const side of [-1,1]) {
        const k=side>0?10:30;
        lay(k,(h(k+4)-.5)*.16,side*(.2+.05*h(k+5)),-.04,.52+.3*h(k+6),low*(1.2+.5*h(k+7)),.36+.16*h(k+8));
        if (mid>.1 && h(k+9)<.94) lay(k+10,STEP/2+(h(k+14)-.5)*.16,side*(.13+.05*h(k+15)),low*.92,.46+.3*h(k+16),mid*(1.2+.45*h(k+17)),.32+.14*h(k+18));
      }
      if (tall>.6 && h(42)<.9) lay(50,(h(43)-.5)*.2,(h(44)-.5)*.1,low+mid*.95,.5+.4*h(45),.14+.13*h(46),.42+.26*h(47));
      if (h(48)<.05+.16*(1-stands)) lay(60,(h(49)-.5)*.5,(i%2?1:-1)*(.62+.8*h(70)),-.07,.26+.3*h(71),.18+.18*h(72),.26+.24*h(73));
      // The heart of it: what is seen through the gaps, and all there is of it from far off.
      if (i%Math.round(CORE/STEP)===0 || i===list.length-1 || !core) {
        const base=ridge.position.length/3,top=Math.max(.16,tall*.7),c=rock.tones[0].map(v=>Math.round(255*Math.min(1,v*.36)));
        for (const [off,up] of [[-.24,-.25],[-.13,top],[.13,top],[.24,-.25]]) {ridge.position.push(p.x+nx*off,(up<0?height(p.x+nx*off,p.z+nz*off):y)+up,p.z+nz*off);ridge.color.push(...c);ridge.mark.push(0,190,120,204);}
        if (core) {
          for (let k=0;k<3;k++) ridge.index.push(core.base+k,base+k+1,base+k,core.base+k,core.base+k+1,base+k+1);
          const u=core.p,m=Math.max(core.tall,tall);
          if (m>.42) out.colliders.push({type:'prism',kind:'wall',material:'stone',y0:Math.min(core.y,y)-.3,y1:(core.y+y)/2+m*.9,ring:[[u.x+nx*.3,u.z+nz*.3],[p.x+nx*.3,p.z+nz*.3],[p.x-nx*.3,p.z-nz*.3],[u.x-nx*.3,u.z-nz*.3]]});
        }
        core={base,p,y,tall};
      }
    });
  }
  rows.forEach((data,k)=>{if (data.length) out.instances.push({kind:`rock.laid${k}`,count:data.length/12,data:Float32Array.from(data)});});
  if (!ridge.index.length) return;
  const position=Float32Array.from(ridge.position),bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<position.length;k+=3) for (let a=0;a<3;a++) {bounds[a]=Math.min(bounds[a],position[k+a]);bounds[a+3]=Math.max(bounds[a+3],position[k+a]);}
  out.meshes.push({material:'rock',position,color:Uint8Array.from(ridge.color),extra:{aRock:{array:Uint8Array.from(ridge.mark),itemSize:4,normalized:true}},
    index:position.length/3>65535?new Uint32Array(ridge.index):new Uint16Array(ridge.index),castShadow:false,receiveShadow:true,lod:'all',bounds});
}
