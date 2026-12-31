// Every hall as the game sees its outline, with the guess of campusAge(): node shapes.mjs -> shapes.json, and shapes-dated.json of those with a known year
import {readFileSync,writeFileSync} from 'node:fs';import {registerHooks} from 'node:module';
const REPO=new URL('../../../',import.meta.url);
registerHooks({resolve:(s,c,n)=>n(s,/^[a-z@]/i.test(s) && !/^(node|file|data):/.test(s)?{...c,parentURL:new URL('src/x.js',REPO).href}:c)});
const at=p=>import(new URL('src/gen/buildings/'+p,REPO));const {campusUse,campusAge,mirrored}=await at('campus.js'),{cleanRing,orientedBox,frame}=await at('poly.js');
const all=JSON.parse(readFileSync('halls.json')),out=[];let n=0;
const hb=readFileSync(new URL('public/assets/buildings/homes.bin',REPO)),v=new DataView(hb.buffer,hb.byteOffset,hb.byteLength),rows=v.getUint16(4,true),cols=v.getUint16(6,true),south=v.getInt16(8,true),west=v.getInt16(10,true),start=12+(hb[3]===50?8:4)*(rows*cols+1);
function home(lat,lon) {let best=9,y=0;const j0=Math.floor(lat)-south,i0=Math.floor(lon)-west;for (let j=j0-(lat%1<.1);j<=j0+(lat%1>.9);j++) for (let i=i0-1;i<=i0+1;i++) {if (j<0||i<0||j>=rows||i>=cols) continue;const k=j*cols+i,a=v.getUint32(12+k*4,true),b=v.getUint32(16+k*4,true);
  for (let r=a;r<b;r++) {const o=start+r*10,la=south+j+v.getUint16(o,true)/65536,lo=west+i+v.getUint16(o+2,true)/65536,d=Math.hypot(la-lat,(lo-lon)*Math.cos(lat*Math.PI/180));if (d<best) {best=d;y=1800+hb[o+5];}}}return y;}
for (const h of all) {
  const year=h.year ?? h.wd,k=Math.cos(h.y*Math.PI/180)*111320;
  let ring=h.ring.map(([x,y])=>[(x-h.x)*k,-(y-h.y)*111000]);if (Math.hypot(ring[0][0]-ring.at(-1)[0],ring[0][1]-ring.at(-1)[1])<.01) ring.pop();
  let a=0;for (let i=0;i<ring.length;i++) {const p=ring[i],q=ring[(i+1)%ring.length];a+=p[0]*q[1]-p[1]*q[0];}if (a<0) ring.reverse();a=Math.abs(a)/2;
  let r;try {r=cleanRing(ring,.3);} catch {continue;}if (!r || r.length<3) continue;
  const o=orientedBox(r),fr=frame(o.cx,o.cz,o.angle),local=r.map(p=>fr.local(...p)),lev=parseFloat(h.lev)||0,ht=parseFloat(h.h)||0;
  const b={name:h.name,kind:h.b==='yes'?'':h.b,outer:r,holes:Array(h.holes).fill([]),facadeMaterial:h.mat,roofShape:h.roof},f={area:a,len:Math.max(o.w,o.d),wid:Math.min(o.w,o.d),fill:a/(o.w*o.d),height:ht,levels:lev,zone:{campus:true},year:0};
  const u=campusUse(f,b);if (!u || !/^(hall|class|lab|main|library|union|arts|rec|museum)$/.test(u.use)) continue;
  let per=0,skew=0,short=0,obt=0;const N=local.length;for (let i=0;i<N;i++) {const p=local[i],q=local[(i+1)%N],z=local[(i+2)%N],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),m=Math.hypot(z[0]-q[0],z[1]-q[1]);per+=l;if (Math.min(Math.abs(dx),Math.abs(dy))>l*.09) skew+=l;const c=(dx*(z[0]-q[0])+dy*(z[1]-q[1]))/l/m;if (c>.2 && c<.985) obt++;if (l<3) short++;}
  const cur=campusAge(f,b,u.use,{local,built:home(h.y,h.x),roll:.5});
  out.push({id:h.id,camp:h.camp,x:h.x,y:h.y,name:h.name,use:u.use,greek:!!u.greek,year,src:h.year?'osm':'wd',kind:h.b,area:a,len:f.len,wid:f.wid,fill:f.fill,corners:N,twin:N>7?mirrored(local):0,per,skew:skew/per,obt,short,holes:h.holes,lev,ht,roof:h.roof||'',mat:h.mat||'',home:home(h.y,h.x),cur:cur.age,sure:cur.sure});
}
writeFileSync('shapes.json',JSON.stringify(out));writeFileSync('shapes-dated.json',JSON.stringify(out.filter(o=>o.year)));
const cls=y=>y<1946?'old':y<1986?'mid':'new',m={};let ok=0;for (const o of out) {if (!o.year) continue;const t=cls(o.year);m[t+'>'+o.cur]=(m[t+'>'+o.cur]||0)+1;ok+=t===o.cur;n++;}
console.log(out.length,n,'today right',(ok/n).toFixed(3),m);
