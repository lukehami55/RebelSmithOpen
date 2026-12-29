// The houses of fraternities and sororities: a large house of brick or white boards near a university, white trim, shutters, a porch of columns
// and the letters over the door; one no larger than a home stays the home it was, with the letters on it (house.js). Four kinds of porch, by the roof and the ground: a temple front, thin posts under a flat roof (the fifties and
// sixties), a gallery over the whole front (the south), a small one at the door. campus-kit.js lays out the walls and the doors with it.
import {box,polygon} from './mesh.js';
import {pane,OPEN} from './openings.js';
import {column} from './parts-emit.js';
import {pediment} from './sanctuary.js';
import {FADE} from './shell.js';
import {FINISH,WALL,biomeGroup,rgb,scale} from './style.js';
import {WALLS} from './palette.js';
import {pick} from '../../core/rng.js';

// How far the roof of a porch goes past its outer posts, m.
const REACH=.55,WHITE=[.80,.79,.75],SHUTTERS=['#16181a','#1d3328','#1f2b45','#4a1f1f'].map(rgb),X=[FINISH.concrete,0],PAINT=[FINISH.paint,0];
// Strokes on a grid of five by five: x and y of each corner in turn, + between the strokes.
const LETTERS=Object.fromEntries(('alpha002440+1232 beta0004343202+32424000 gamma000444 delta00244000 epsilon40000444+0232 zeta04440040 eta0004+4044+0242 '+
  'theta100103143443413010+1232 iota2024 kappa0004+440240 lambda002440 mu0004224440 nu00044044 xi0444+1232+0040 '+
  'omicron100103143443413010 pi00044440 rho0004444202 sigma4404220040 tau0444+2024 upsilon042244+2220 '+
  'phi2024+11021333423111 chi0044+0440 psi04024244+2024 omega001011020314344342313040').split(' ').map(q=>[q.replace(/\d.*/,''),q.replace(/^\D+/,'').split('+')]));
export const isLetter=w=>Object.hasOwn(LETTERS,w);

/** What sets such a house apart from the halls about it. pitched: the survey or the map gives it a steep roof. */
export function chapterLook(p,{letters,pitched},random) {
  const south=/^(south|texas|florida)$/.test(biomeGroup(p.f.region?.biome)),k=random(),u=random(),year=p.f.year;
  const late=year?year>1948 && year<1980:!pitched && u<.6,small=p.f.area<330;
  const porch=late?'posts':south && u>.5 && p.f.len>15?'gallery':small || u<.22?'entry':'temple';
  const white=k<(south?.3:.16),wall=white?{code:WALL.stucco,colour:[.74,.73,.69]}:{code:WALL.brick,colour:pick(random,WALLS.brick)};
  return {letters,porch,late,wall,white,shutter:random()<.78?SHUTTERS[random()*(white?3:4)|0]:null};
}

/** The dress of one wall, for campusWall: a white eave, shutters beside the windows of the walls that are seen. grid: {a, b, lo, hi, bay, fh}. */
export function chapterTrim(look,w,grid,out) {
  const {len,y1,role}=w,c=look.chapter;
  if (w.crown && len>.6) {
    const [x,lo,hi,o]=w.pitched?[0,.4,.02,.12]:c.late?[.5,.36,-.05,.5]:[.3,.98,.7,.32];
    out.trims.push({a:-x,b:len+x,lo:y1-lo,hi:y1-hi,o,colour:WHITE});
  }
  if (!c.shutter || !grid || role==='rear') return;
  const n=Math.max(1,Math.round((grid.b-grid.a)/grid.bay)),bay=(grid.b-grid.a)/n,rows=Math.round((grid.hi-grid.lo)/grid.fh),half=bay>2.5?1.02:.6;
  if (bay<half*2+.9) return;
  out.shutters=[];
  for (let i=0;i<n;i++) for (let k=0;k<rows;k++) for (const d of [-1,1]) {
    const s=grid.a+bay*(i+.5)+d*(half+.24),y=grid.lo+k*grid.fh;
    if (k || w.door==null || Math.abs(s-w.door)>1.5) out.shutters.push({s,lo:y+.8,hi:y+Math.min(2.32,grid.fh-.1),colour:c.shutter});
  }
}
export function drawShutters(sink,e,s0,floor,list) {
  for (const {s,lo,hi,colour} of list) polygon(sink.near('bldgTrim',FADE.trim),[[-.2,lo],[.2,lo],[.2,hi],[-.2,hi]].map(([a,y])=>e.F(s0+s+a,floor+y,.045)),colour,null,[FINISH.wood,FADE.trim]);
}

/** Letters of wood or metal, h high, about s; at most w wide. */
export function greekLetters(sink,F,s,y,h,letters,colour,w,o) {
  const n=letters.length;
  h=Math.min(h,w/(n*1.05-.25));
  if (h<.2) return 0;
  const T=sink.near('bldgTrim',FADE.trim),t=h*.075;
  letters.forEach((l,i)=>{
    const x0=s+((i-(n-1)/2)*1.05-.4)*h;
    for (const line of LETTERS[l]) for (let k=2;k<line.length;k+=2) {
      const [a,b,c,d]=[line[k-2],line[k-1],line[k],line[k+1]].map(v=>v/4*h),x=(c-a)*.8,z=d-b,q=Math.hypot(x,z),ux=x/q*t,uy=z/q*t,p=[x0+a*.8-ux,y+b-uy],r=[x0+c*.8+ux,y+d+uy];
      polygon(T,[[p,1],[r,1],[r,-1],[p,-1]].map(([q,k])=>F(q[0]+k*uy,q[1]-k*ux,o)),colour,null,[FINISH.metal,FADE.trim]);
    }
  });
  return h;
}

/** A rail before the wall from a to b: a hand rail on thin balusters. */
function rail(sink,F,a,b,y,o) {
  const T=sink.near('bldgTrim',FADE.trim),put=(a,b,lo,hi)=>polygon(T,[F(a,lo,o),F(b,lo,o),F(b,hi,o),F(a,hi,o)],WHITE,null,[FINISH.paint,FADE.trim]);
  put(a,b,y+.84,y+.94);
  for (let i=0,n=Math.round((b-a)/.32);i<=n;i++) {const s=a+(b-a)*i/n;put(s-.03,s+.03,y,y+.88);}
}

/** The highest a porch of posts or a gallery stands, m: two floors. */
export const TWO=6.6;
/** The porch such a house has on a wall H high: over two floors real columns or none at the great height. */
export const porchOf=(c,H,seed)=>c.porch==='posts' && H>TWO+.8?seed%2?'temple':'entry':c.porch;
/** Half as thick as a post is that carries a roof `high` over its foot. */
const postHalf=high=>Math.max(.15,high*.027),columnHalf=high=>Math.max(.28,high/21);
/** The way in: door, porch, letters. f: the face of the wall; s: the door; lo, hi: the stretch of it that is seen; main: the one front door, the others have a gable and no
 *  letters; fh: the height of a storey; H: height of the wall over the floor; clear(hw, deep): open ground; up(face, half):
 *  the sill, after steps to it where the ground lies lower. */
export function chapterDoor(sink,f,s,{look,floor,H,lo=0,hi,main=true,fh=2.95,clear,tile,shifted,up,seed}) {
  const c=look.chapter,T=sink.buf('bldgTrim'),ink=SHUTTERS[0],h=2.55,paint=[WHITE,ink,SHUTTERS[3]][c.white?1:seed%3],wide=Math.min(s-lo,hi-s)-REACH-.05,tall=H>5,want=porchOf(c,H,seed);
  const spots=k=>(k==='entry'?[[1.9,1.9],[1.75,1.5]]:[[k==='gallery'?wide:4.5,2.8],[3.4,2.3],[2.7,1.8]]).map(([w,deep])=>({kind:k,hw:Math.min(w,wide),deep}));
  const porch=main && [...tall && wide>2.6?spots(want):[],...spots('entry')].find(q=>q.hw>=1.7 && clear(q.hw+REACH,q.deep+REACH)),y=up(porch?shifted(f,porch.deep-.75):f,porch?Math.min(1.6,porch.hw):1.2);
  const slab=(a,b,lo,hi,o1,colour=WHITE)=>box(T,f.F,a,b,lo,hi,0,o1,colour,X,'b'),write=(at,size,w,o,colour=ink)=>greekLetters(sink,f.F,s,at,size,c.letters,colour,w,o);
  // The door in a white frame.
  pane(sink,f.F,s,y,1.9,h,OPEN.entrance,paint,seed,.18);
  for (const k of [-1,1]) box(T,f.F,s+k*1.14-.17,s+k*1.14+.17,y-.1,y+h+.12,0,.14,WHITE,PAINT,'bd');
  slab(s-1.4,s+1.4,y+h+.04,y+h+.34,.2);
  if (!porch) {
    // No room before it: a small gable, and the letters on the wall.
    pediment(T,f.F,s,y+h+.34,1.5,.2,WHITE,.7);
    if (tall && main) write(Math.min(floor+H-1.5,y+h+1.2),.6,3,.05,c.white?ink:WHITE);
  } else {
    const {kind,hw,deep}=porch,low=Math.min(...[-1,0,1].map(k=>tile.height(...f.at(s+k*hw,deep))))-.2;
    slab(s-hw-.45,s+hw+.45,low,y-.02,deep+.42,[.4,.4,.4]);
    // Posts, the beam on them with the letters, and over it a gable or, on a small porch, sometimes a railed balcony.
    const small=kind==='entry',temple=kind==='temple',gallery=kind==='gallery',ent=small?.52:temple?.72:.6,ex=small?.3:.53,high=Math.min(H-(look.pitched?.5:c.late?.36:.98)-(small?.52:temple?.72:.6)+(temple?0:.3),temple?9.4:gallery?Math.min(TWO,fh*2+.1):TWO),n=small?2:gallery?Math.max(4,Math.round(hw/1.55)+1):temple || hw>3?4:3;
    const cap=small?y+h+.42:floor+high;
    for (let i=0;i<n;i++) {
      const at=-hw+2*hw*i/(n-1);
      if (Math.abs(at)<.95) continue;
      const [x,z]=f.at(s+at,deep),r=small?.13:temple?columnHalf(cap-y):postHalf(cap-y);
      if (small || temple) column(sink,x,z,y,cap,r,WHITE,10);else box(T,f.F,s+at-r,s+at+r,y,cap,deep-r,deep+r,WHITE,PAINT,'ud');
      sink.colliders.push({type:'cylinder',x,z,r:r+.03,y0:y-.3,y1:cap,kind:'post'});
    }
    slab(s-hw-ex,s+hw+ex,cap,cap+ent,deep+ex);
    if (temple || small && (seed%2 || !tall)) pediment(T,f.F,s,cap+ent,hw+ex,deep+ex,WHITE,temple?1.75:1.1,scale(WHITE,.88));
    else if (small) rail(sink,f.F,s-hw-.24,s+hw+.24,cap+ent,deep+.2);
    if (gallery && H>5.6) {
      // The upper walk.
      const at=floor+3;
      slab(s-hw-.2,s+hw+.2,at-.2,at,deep+.16);
      rail(sink,f.F,s-hw-.2,s+hw+.2,at,deep+.06);
    }
    if (!(temple && write(cap+ent+.2,.72,hw*.95,deep+.56))) write(cap+.1,ent-.18,hw*1.8,deep+ex+.03);
  }
  return [s-1.5,s+1.5,y+2.95-floor];
}
