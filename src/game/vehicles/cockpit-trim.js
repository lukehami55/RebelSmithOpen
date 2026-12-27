// What a hand finds in the player's cabin and the model leaves out: an air vent in either wing of the dash, a row of keys under the
// instruments, the coloured keys on the spokes. Two small batches, drawn from inside only. Pure; no three.
import {Shell,M} from './shell.js';

const SATIN=[.20,.206,.215,0,.3,.8],SLAT=[.030,.031,.034,0,.4,.2],HOLE=[.004,.004,.005,0,.9,0];

/** A vent: a rounded satin frame, a dark throat behind it, slats across and a tab to turn them. c centre, n out of the dash. */
function vent(S,c,n,w,h) {
  const l=Math.hypot(...n),N=n.map(v=>v/l),k=Math.hypot(N[0],N[2]),U=[N[2]/k,0,-N[0]/k],V=[N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]];
  const at=(u,v,d)=>[0,1,2].map(q=>c[q]+U[q]*u+V[q]*v+N[q]*(d+.027)),turns=28; // the wing of the dash is not cut out: the vent stands on it in a housing of its own
  // Round the frame: a rectangle whose corners are the quarter of a circle.
  const ring=(grow,d)=>Array.from({length:turns},(_,i)=>{
    const a=i/turns*Math.PI*2,p=v=>Math.sign(v)*Math.abs(v)**.42;
    return at(p(Math.cos(a))*(w/2+grow),p(Math.sin(a))*(h/2+grow),d);
  });
  const T=new Shell();
  T.grid([ring(.017,-.05),ring(.010,-.004),ring(.0068,.001)],[.020,.0205,.022,0,.6,0],{closed:true});
  T.grid([ring(.0068,.001),ring(.0060,.0045),ring(.0040,.0060),ring(.0015,.0060),ring(0,.004),ring(-.0008,-.004)],SATIN,{closed:true});
  T.grid([ring(-.0008,-.004),ring(-.002,-.020)],HOLE,{closed:true});
  T.smooth(0,T.count,.55);S.append(T);
  S.face(ring(-.002,-.020),HOLE);
  // Slats lean down and out, so that from the seat each shows its lit face and a gap under it.
  const slats=4;
  for (let i=0;i<slats;i++) {
    const v=(i+.5)/slats*h-h/2,half=w/2-.002-(i===0||i===slats-1?.003:0);
    const a=at(-half,v-.0045,-.003),b=at(half,v-.0045,-.003),e=at(half,v+.0025,-.017),f=at(-half,v+.0025,-.017),t=.0018;
    const up=p=>p.map((q,j)=>q+V[j]*t);
    S.face([up(a),up(b),up(e),up(f)],SLAT);S.face([a,b,up(b),up(a)],SATIN);
  }
  for (const [u0,u1,v0,v1,d0,d1] of [[-.006,.006,-.004,.004,-.010,.002]]) {
    const q=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],A=q.map(([u,v])=>at(u,v,d1)),B=q.map(([u,v])=>at(u,v,d0));
    S.face(A,SATIN);for (let i=0;i<4;i++) S.face([B[i],B[(i+1)%4],A[(i+1)%4],A[i]],M.black);
  }
}
/** What stands still: the vents. seam: height of the seam over x. */
export function dashTrim(seam) {
  const S=new Shell(),half=new Shell(),x=.640;
  vent(half,[x,seam(x)+.024,1.083],[-.56,.49,-.66],.100,.042);
  S.append(half);S.append(half,[0,0,0],true);
  return S;
}
/** What turns with the wheel, in the wheel's own axes (z away from the driver): a small panel of keys on the spokes at either hand. */
export function wheelKeys() {
  const S=new Shell();
  for (const side of [-1,1]) {
    const T=new Shell(),n=16,ring=(x,y,rx,ry,z,e=1)=>Array.from({length:n},(_,i)=>{
      const a=i/n*Math.PI*2,p=v=>Math.sign(v)*Math.abs(v)**e;
      return [side*(x+p(Math.cos(a))*rx),y+p(Math.sin(a))*ry,z];
    });
    const knob=(x,y,rx,ry,z,m,e)=>{
      const rows=[ring(x,y,rx,ry,z+.012,e),ring(x,y,rx,ry,z,e),ring(x,y,rx*.86,ry*.86,z-.0018,e)],from=T.count;
      T.grid(rows,m,{closed:true,flip:side>0});T.smooth(from,T.count,.5);
      T.face(side>0?rows[2].reverse():rows[2],m);
    };
    knob(.082,.014,.017,.024,.018,M.gloss,.5);
    knob(.082,.026,.0062,.0062,.0135,side>0?[.42,.012,.010,0,.35,0]:[.50,.50,.48,0,.4,0],1);
    knob(.076,.006,.0052,.0052,.0140,[.055,.057,.062,0,.4,.2],1);
    knob(.089,.006,.0052,.0052,.0140,side>0?[.55,.36,.05,0,.4,0]:[.055,.057,.062,0,.4,.2],1);
    S.append(T);
  }
  return S;
}
